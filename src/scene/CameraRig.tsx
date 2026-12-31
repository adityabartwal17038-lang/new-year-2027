import { useEffect, useRef, type RefObject } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  CINEMATIC_DURATION_SEC,
  TIMING,
  getCameraPreset,
} from '@/src/config/experienceConfig';
import type {
  CameraPresetId,
  ExperiencePhase,
  PointerParallax,
  SurprisePhase,
} from '@/src/types/experience';
import type { CoupleControlState } from '@/src/scene/characters/types';
import type { CruiseDeckPose } from '@/src/scene/attractions/LuxuryCruiseShip';
import { ISLAND_ATTRACTIONS, type AttractionId } from '@/src/config/attractions';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';
import { buildDronePathCurves, sampleCurveScalar } from './cinematicPath';

interface CameraRigProps {
  phase: ExperiencePhase;
  activePreset: Exclude<CameraPresetId, 'opening'>;
  isMobile: boolean;
  skipRequestId: number;
  finaleBurstId: number;
  surprisePhase: SurprisePhase;
  activeAttraction: AttractionId | null;
  pointerRef: RefObject<PointerParallax>;
  coupleControlRef: RefObject<CoupleControlState>;
  cruiseDeckPoseRef: RefObject<CruiseDeckPose>;
  onCinematicProgress: (normalizedProgress: number, elapsedSec: number) => void;
  onCinematicComplete: () => void;
}

// Reusable module-scope math objects (zero allocations per frame)
const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _rollQuat = new THREE.Quaternion();
const _entryStartPos = new THREE.Vector3();
const _entryStartLook = new THREE.Vector3();
const _curveStartPos = new THREE.Vector3();
const _curveStartLook = new THREE.Vector3();

/**
 * Professional drone-style camera rig orchestrated with GSAP timelines:
 * 1. Opening sky shot with gentle pointer parallax
 * 2. Smooth 1.25s descent seamlessly blending into the 5-scene spline flyover
 * 3. Synchronized position, lookAt, FOV & pure line-of-sight banking roll
 * 4. Smooth Skip Intro tween directly to the elevated 3/4 Plaza final shot
 * 5. Automatic camera stops cleanly on arrival; OrbitControls enables limited exploration
 */
export function CameraRig({
  phase,
  activePreset,
  isMobile,
  skipRequestId,
  finaleBurstId,
  surprisePhase,
  activeAttraction,
  pointerRef,
  coupleControlRef,
  cruiseDeckPoseRef,
  onCinematicProgress,
  onCinematicComplete,
}: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const tweenRef = useRef<gsap.core.Timeline | null>(null);
  const isAnimatingRef = useRef(false);
  const currentRollRef = useRef(0);
  const parallaxRef = useRef({ x: 0, y: 0 });
  const prevPhaseRef = useRef<ExperiencePhase>(phase);
  const prevSkipRef = useRef<number>(skipRequestId);
  const prevFinaleBurstRef = useRef<number>(finaleBurstId);
  const prevSurpriseRef = useRef<SurprisePhase>(surprisePhase);
  const prevAttractionRef = useRef<AttractionId | null>(activeAttraction);
  const prevCouplePosRef = useRef<{ x: number; y: number; z: number; initialized: boolean }>({
    x: 0,
    y: 0,
    z: 0,
    initialized: false,
  });
  const prevShipPosRef = useRef<{ x: number; y: number; z: number; initialized: boolean }>({
    x: 0,
    y: 0,
    z: 0,
    initialized: false,
  });
  const isMobileRef = useRef(isMobile);
  const onProgressRef = useRef(onCinematicProgress);
  const onCompleteRef = useRef(onCinematicComplete);

  isMobileRef.current = isMobile;
  onProgressRef.current = onCinematicProgress;
  onCompleteRef.current = onCinematicComplete;

  const killActiveTween = () => {
    if (tweenRef.current) {
      tweenRef.current.kill();
      tweenRef.current = null;
    }
    isAnimatingRef.current = false;
  };

  // Master phase transition + 5-scene cinematic drone choreography
  useEffect(() => {
    const prevPhase = prevPhaseRef.current;
    prevPhaseRef.current = phase;

    // 1. Entering the 5-scene drone sequence
    if (phase === 'entering' && prevPhase !== 'entering') {
      killActiveTween();

      const curves = buildDronePathCurves(isMobileRef.current);
      const opening = getCameraPreset('opening', isMobileRef.current);
      const startRoll = 0;

      // Capture exact camera start pose so entry glide never snaps
      _entryStartPos.copy(camera.position);
      if (controlsRef.current) {
        _entryStartLook.copy(controlsRef.current.target);
      } else {
        _entryStartLook.set(opening.lookAt[0], opening.lookAt[1], opening.lookAt[2]);
      }

      curves.positionCurve.getPoint(0, _curveStartPos);
      curves.lookAtCurve.getPoint(0, _curveStartLook);

      const startFov = camera instanceof THREE.PerspectiveCamera ? camera.fov : opening.fov;
      const targetStartFov = curves.fovSamples[0];

      const blendState = { introBlend: 0, splineT: 0 };

      isAnimatingRef.current = true;
      onProgressRef.current(0, 0);

      const applyCameraPose = (
        pos: THREE.Vector3,
        look: THREE.Vector3,
        fov: number,
        roll: number,
      ) => {
        camera.position.copy(pos);
        camera.lookAt(look);
        currentRollRef.current = roll;
        if (Math.abs(roll) > 0.0001) {
          _forward.subVectors(look, pos).normalize();
          _rollQuat.setFromAxisAngle(_forward, roll);
          camera.quaternion.premultiply(_rollQuat);
        }
        if (controlsRef.current) {
          controlsRef.current.target.copy(look);
        }
        if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }
      };

      const tl = gsap.timeline({
        onComplete: () => {
          // Ensure roll is zero and OrbitControls starts cleanly on final Plaza target
          const finalPlaza = getCameraPreset('plaza', isMobileRef.current);
          _pos.set(...finalPlaza.position);
          _look.set(...finalPlaza.lookAt);
          applyCameraPose(_pos, _look, finalPlaza.fov, 0);
          if (controlsRef.current) {
            controlsRef.current.target.copy(_look);
            controlsRef.current.update();
          }
          isAnimatingRef.current = false;
          tweenRef.current = null;
          onProgressRef.current(1, CINEMATIC_DURATION_SEC);
          onCompleteRef.current();
        },
      });

      // Phase A: Smooth 1.25s descent from starry opening sky directly into Ocean Introduction
      tl.to(blendState, {
        introBlend: 1,
        duration: 1.25,
        ease: 'power2.inOut',
        onUpdate: () => {
          _pos.lerpVectors(_entryStartPos, _curveStartPos, blendState.introBlend);
          _look.lerpVectors(_entryStartLook, _curveStartLook, blendState.introBlend);
          const fov = THREE.MathUtils.lerp(startFov, targetStartFov, blendState.introBlend);
          applyCameraPose(_pos, _look, fov, startRoll);
        },
      });

      // Phase B: Continuous 5-scene spline drone journey across the ocean, island & plaza
      tl.to(blendState, {
        splineT: 1,
        duration: CINEMATIC_DURATION_SEC,
        ease: 'sine.inOut',
        onUpdate: () => {
          const t = blendState.splineT;
          curves.positionCurve.getPoint(t, _pos);
          curves.lookAtCurve.getPoint(t, _look);
          const fov = sampleCurveScalar(curves.fovSamples, t);
          const roll = sampleCurveScalar(curves.rollSamples, t);
          applyCameraPose(_pos, _look, fov, roll);
          onProgressRef.current(t, t * CINEMATIC_DURATION_SEC);
        },
      });

      tweenRef.current = tl;
      return () => {
        killActiveTween();
      };
    }

    // 2. Arriving at 'world' cleanly after cinematic or skip finishes (zero extra jump)
    if (phase === 'world' && prevPhase === 'entering') {
      const finalPlaza = getCameraPreset('plaza', isMobileRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.set(...finalPlaza.lookAt);
        controlsRef.current.update();
      }
      return;
    }

    // 3. Returning cleanly to Stage 1 opening starry sky
    if (phase === 'intro' && prevPhase !== 'intro') {
      killActiveTween();
      const opening = getCameraPreset('opening', isMobileRef.current);
      const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
      const startLook = controlsRef.current
        ? {
            x: controlsRef.current.target.x,
            y: controlsRef.current.target.y,
            z: controlsRef.current.target.z,
          }
        : { x: 0, y: 3, z: 0 };
      const fovState = { value: camera instanceof THREE.PerspectiveCamera ? camera.fov : 48 };

      isAnimatingRef.current = true;
      const tl = gsap.timeline({
        onComplete: () => {
          isAnimatingRef.current = false;
          tweenRef.current = null;
        },
      });

      tl.to(
        startPos,
        {
          x: opening.position[0],
          y: opening.position[1],
          z: opening.position[2],
          duration: 1.35,
          ease: 'power2.inOut',
          onUpdate: () => {
            camera.position.set(startPos.x, startPos.y, startPos.z);
          },
        },
        0,
      )
        .to(
          startLook,
          {
            x: opening.lookAt[0],
            y: opening.lookAt[1],
            z: opening.lookAt[2],
            duration: 1.35,
            ease: 'power2.inOut',
            onUpdate: () => {
              camera.lookAt(startLook.x, startLook.y, startLook.z);
              if (controlsRef.current) {
                controlsRef.current.target.set(startLook.x, startLook.y, startLook.z);
              }
            },
          },
          0,
        )
        .to(
          fovState,
          {
            value: opening.fov,
            duration: 1.35,
            ease: 'power2.inOut',
            onUpdate: () => {
              if (camera instanceof THREE.PerspectiveCamera) {
                camera.fov = fovState.value;
                camera.updateProjectionMatrix();
              }
            },
          },
          0,
        );

      tweenRef.current = tl;
      return () => {
        killActiveTween();
      };
    }
  }, [phase, camera]);

  // Smooth Skip Intro handler: glides gracefully from current drone pose to Final Plaza view
  useEffect(() => {
    if (skipRequestId === prevSkipRef.current) return;
    prevSkipRef.current = skipRequestId;
    if (phase !== 'entering') return;

    killActiveTween();

    const finalPlaza = getCameraPreset('plaza', isMobileRef.current);
    const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const startLook = controlsRef.current
      ? {
          x: controlsRef.current.target.x,
          y: controlsRef.current.target.y,
          z: controlsRef.current.target.z,
        }
      : { x: 0, y: 3, z: 0 };
    const fovState = { value: camera instanceof THREE.PerspectiveCamera ? camera.fov : 48 };
    const rollState = { value: currentRollRef.current };

    isAnimatingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        currentRollRef.current = 0;
        camera.position.set(...finalPlaza.position);
        camera.lookAt(...finalPlaza.lookAt);
        if (controlsRef.current) {
          controlsRef.current.target.set(...finalPlaza.lookAt);
          controlsRef.current.update();
        }
        isAnimatingRef.current = false;
        tweenRef.current = null;
        onProgressRef.current(1, CINEMATIC_DURATION_SEC);
        onCompleteRef.current();
      },
    });

    tl.to(
      startPos,
      {
        x: finalPlaza.position[0],
        y: finalPlaza.position[1],
        z: finalPlaza.position[2],
        duration: TIMING.skipTransitionSec,
        ease: 'power3.out',
        onUpdate: () => {
          camera.position.set(startPos.x, startPos.y, startPos.z);
        },
      },
      0,
    )
      .to(
        startLook,
        {
          x: finalPlaza.lookAt[0],
          y: finalPlaza.lookAt[1],
          z: finalPlaza.lookAt[2],
          duration: TIMING.skipTransitionSec,
          ease: 'power3.out',
          onUpdate: () => {
            camera.lookAt(startLook.x, startLook.y, startLook.z);
            if (controlsRef.current) {
              controlsRef.current.target.set(startLook.x, startLook.y, startLook.z);
            }
          },
        },
        0,
      )
      .to(
        fovState,
        {
          value: finalPlaza.fov,
          duration: TIMING.skipTransitionSec,
          ease: 'power3.out',
          onUpdate: () => {
            if (camera instanceof THREE.PerspectiveCamera) {
              camera.fov = fovState.value;
              camera.updateProjectionMatrix();
            }
          },
        },
        0,
      )
      .to(
        rollState,
        {
          value: 0,
          duration: TIMING.skipTransitionSec * 0.7,
          ease: 'power2.out',
          onUpdate: () => {
            currentRollRef.current = rollState.value;
            if (Math.abs(rollState.value) > 0.0001) {
              _forward.set(
                startLook.x - startPos.x,
                startLook.y - startPos.y,
                startLook.z - startPos.z,
              ).normalize();
              _rollQuat.setFromAxisAngle(_forward, rollState.value);
              camera.quaternion.premultiply(_rollQuat);
            }
          },
        },
        0,
      );

    tweenRef.current = tl;
  }, [skipRequestId, phase, camera]);

  // User-selected camera preset transitions while exploring in 'world' mode
  useEffect(() => {
    if (phase !== 'world') return;

    const targetPreset = getCameraPreset(activePreset, isMobileRef.current);
    const dist = camera.position.distanceTo(_pos.set(...targetPreset.position));
    // Skip redundant glide when already settled at the selected angle
    if (dist < 0.35) return;

    killActiveTween();

    const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const startLook = controlsRef.current
      ? {
          x: controlsRef.current.target.x,
          y: controlsRef.current.target.y,
          z: controlsRef.current.target.z,
        }
      : { x: 0, y: 3, z: 0 };
    const fovState = { value: camera instanceof THREE.PerspectiveCamera ? camera.fov : 48 };

    isAnimatingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        isAnimatingRef.current = false;
        tweenRef.current = null;
      },
    });

    tl.to(
      startPos,
      {
        x: targetPreset.position[0],
        y: targetPreset.position[1],
        z: targetPreset.position[2],
        duration: 1.4,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.set(startPos.x, startPos.y, startPos.z);
        },
      },
      0,
    )
      .to(
        startLook,
        {
          x: targetPreset.lookAt[0],
          y: targetPreset.lookAt[1],
          z: targetPreset.lookAt[2],
          duration: 1.4,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (controlsRef.current) {
              controlsRef.current.target.set(startLook.x, startLook.y, startLook.z);
              controlsRef.current.update();
            }
          },
        },
        0,
      )
      .to(
        fovState,
        {
          value: targetPreset.fov,
          duration: 1.4,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (camera instanceof THREE.PerspectiveCamera) {
              camera.fov = fovState.value;
              camera.updateProjectionMatrix();
            }
          },
        },
        0,
      );

    tweenRef.current = tl;
    return () => {
      killActiveTween();
    };
  }, [activePreset, phase, camera]);

  // Dramatic celebratory camera pullback right at "HAPPY NEW YEAR 2027" finale burst
  useEffect(() => {
    if (finaleBurstId === prevFinaleBurstRef.current) return;
    prevFinaleBurstRef.current = finaleBurstId;
    if (phase !== 'world') return;

    killActiveTween();

    const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const startLook = controlsRef.current
      ? {
          x: controlsRef.current.target.x,
          y: controlsRef.current.target.y,
          z: controlsRef.current.target.z,
        }
      : { x: 0, y: 3.5, z: 0 };
    const fovState = { value: camera instanceof THREE.PerspectiveCamera ? camera.fov : 48 };

    const mobile = isMobileRef.current;
    const finalePos = mobile ? { x: -10.5, y: 12.2, z: 27.5 } : { x: -8.8, y: 10.2, z: 21.8 };
    const finaleLook = { x: 0, y: 6.4, z: -3.2 };
    const finaleFov = mobile ? 56 : 52;

    isAnimatingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        isAnimatingRef.current = false;
        tweenRef.current = null;
      },
    });

    tl.to(
      startPos,
      {
        x: finalePos.x,
        y: finalePos.y,
        z: finalePos.z,
        duration: 2.8,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.set(startPos.x, startPos.y, startPos.z);
        },
      },
      0,
    )
      .to(
        startLook,
        {
          x: finaleLook.x,
          y: finaleLook.y,
          z: finaleLook.z,
          duration: 2.8,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (controlsRef.current) {
              controlsRef.current.target.set(startLook.x, startLook.y, startLook.z);
              controlsRef.current.update();
            }
          },
        },
        0,
      )
      .to(
        fovState,
        {
          value: finaleFov,
          duration: 2.8,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (camera instanceof THREE.PerspectiveCamera) {
              camera.fov = fovState.value;
              camera.updateProjectionMatrix();
            }
          },
        },
        0,
      );

    tweenRef.current = tl;
  }, [finaleBurstId, phase, camera]);

  // Smooth intimate camera moves for Stage 6 Magical Gift Box & Floating Photo Gallery
  useEffect(() => {
    const prev = prevSurpriseRef.current;
    prevSurpriseRef.current = surprisePhase;
    if (phase !== 'world' || prev === surprisePhase) return;
    if (surprisePhase !== 'opening' && surprisePhase !== 'gallery') return;

    killActiveTween();

    const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const startLook = controlsRef.current
      ? {
          x: controlsRef.current.target.x,
          y: controlsRef.current.target.y,
          z: controlsRef.current.target.z,
        }
      : { x: 0, y: 3.5, z: 0 };
    const fovState = { value: camera instanceof THREE.PerspectiveCamera ? camera.fov : 48 };
    const mobile = isMobileRef.current;

    const targetPos =
      surprisePhase === 'opening'
        ? mobile
          ? { x: 1.4, y: 5.0, z: 8.8 }
          : { x: 1.25, y: 4.55, z: 7.25 }
        : mobile
          ? { x: 0.4, y: 6.4, z: 14.5 }
          : { x: 0.35, y: 5.8, z: 10.6 };

    const targetLook =
      surprisePhase === 'opening'
        ? { x: 0, y: 3.5, z: 1.2 }
        : { x: 0, y: 4.95, z: -1.6 };

    const targetFov = surprisePhase === 'opening' ? (mobile ? 50 : 44) : mobile ? 54 : 48;

    isAnimatingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        isAnimatingRef.current = false;
        tweenRef.current = null;
      },
    });

    tl.to(
      startPos,
      {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 1.35,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.set(startPos.x, startPos.y, startPos.z);
        },
      },
      0,
    )
      .to(
        startLook,
        {
          x: targetLook.x,
          y: targetLook.y,
          z: targetLook.z,
          duration: 1.35,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (controlsRef.current) {
              controlsRef.current.target.set(startLook.x, startLook.y, startLook.z);
              controlsRef.current.update();
            }
          },
        },
        0,
      )
      .to(
        fovState,
        {
          value: targetFov,
          duration: 1.35,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (camera instanceof THREE.PerspectiveCamera) {
              camera.fov = fovState.value;
              camera.updateProjectionMatrix();
            }
          },
        },
        0,
      );

    tweenRef.current = tl;
  }, [surprisePhase, phase, camera]);

  // Smooth consistent camera glide when entering OR leaving ANY attraction (same cozy zoom effect!)
  useEffect(() => {
    const prev = prevAttractionRef.current;
    prevAttractionRef.current = activeAttraction;
    if (phase !== 'world' || prev === activeAttraction) return;

    const isExitingAny = prev !== null && activeAttraction === null;
    const isModalAttraction = activeAttraction === 'gallery';
    if (!isExitingAny && isModalAttraction) {
      return;
    }

    killActiveTween();

    const startPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const startLook = controlsRef.current
      ? {
          x: controlsRef.current.target.x,
          y: controlsRef.current.target.y,
          z: controlsRef.current.target.z,
        }
      : { x: 0, y: 3, z: 0 };
    const fovState = { value: camera instanceof THREE.PerspectiveCamera ? camera.fov : 48 };
    const mobile = isMobileRef.current;
    const baseFov = mobile ? 52 : 48;

    let targetPos = { x: 0, y: 6, z: 10 };
    let targetLook = { x: 0, y: 2, z: 0 };
    let targetFov = baseFov;

    if (isExitingAny && prev) {
      // Exact same cozy follow-zoom framing & pivot lock used outside Our House, applied to ALL exits!
      let exitX = coupleControlRef.current.worldX;
      let exitZ = coupleControlRef.current.worldZ;
      let exitYaw = 0;

      if (prev === 'wheel') {
        const def = ISLAND_ATTRACTIONS.wheel;
        exitX = def.x + Math.sin(def.rotationY) * 5.4;
        exitZ = def.z + Math.cos(def.rotationY) * 5.4;
        exitYaw = def.rotationY;
      } else if (prev === 'house') {
        const def = ISLAND_ATTRACTIONS.house;
        exitX = def.x + Math.sin(def.rotationY) * 5.2;
        exitZ = def.z + Math.cos(def.rotationY) * 5.2;
        exitYaw = def.rotationY;
      } else if (prev === 'cruise') {
        const def = ISLAND_ATTRACTIONS.cruise;
        exitX = def.x;
        exitZ = def.z;
        exitYaw = def.rotationY;
      } else if (prev === 'bonfire') {
        const def = ISLAND_ATTRACTIONS.bonfire;
        exitX = def.x + Math.sin(def.rotationY) * 2.15;
        exitZ = def.z + Math.cos(def.rotationY) * 2.15;
        exitYaw = def.rotationY;
      } else if (prev === 'theatre') {
        const def = ISLAND_ATTRACTIONS.theatre;
        exitX = def.x + Math.sin(def.rotationY) * 2.1;
        exitZ = def.z + Math.cos(def.rotationY) * 2.1;
        exitYaw = def.rotationY;
      } else if (prev === 'gallery') {
        const def = ISLAND_ATTRACTIONS.gallery;
        exitX = def.x + Math.sin(def.rotationY) * 3.2;
        exitZ = def.z + Math.cos(def.rotationY) * 3.2;
        exitYaw = def.rotationY;
      } else if (prev === 'heart_hug') {
        const def = ISLAND_ATTRACTIONS.heart_hug;
        exitX = def.x;
        exitZ = def.z;
        exitYaw = def.rotationY;
      } else if (prev === 'dance_floor') {
        const def = ISLAND_ATTRACTIONS.dance_floor;
        exitX = def.x;
        exitZ = def.z;
        exitYaw = def.rotationY;
      }

      const exitY = terrainHeightAt(exitX, exitZ);
      const followDist = mobile ? 13.4 : 10.6;
      const followHeight = mobile ? 5.6 : 4.7;
      // Place camera neatly behind/front-3/4 facing the couple cleanly centered at eye level
      targetPos = {
        x: exitX + Math.sin(exitYaw) * followDist + Math.cos(exitYaw) * 1.4,
        y: exitY + followHeight,
        z: exitZ + Math.cos(exitYaw) * followDist - Math.sin(exitYaw) * 1.4,
      };
      targetLook = {
        x: exitX,
        y: exitY + 1.35,
        z: exitZ,
      };
      prevShipPosRef.current.initialized = false;
      prevCouplePosRef.current.x = exitX;
      prevCouplePosRef.current.y = exitY;
      prevCouplePosRef.current.z = exitZ;
      prevCouplePosRef.current.initialized = true;
    } else if (activeAttraction === 'bonfire') {
      const bf = ISLAND_ATTRACTIONS.bonfire;
      targetPos = { x: bf.x - 4.2, y: 4.5, z: bf.z + 5.8 };
      targetLook = { x: bf.x, y: 2.35, z: bf.z };
    } else if (activeAttraction === 'theatre') {
      const th = ISLAND_ATTRACTIONS.theatre;
      targetPos = { x: th.x + 8.6, y: 5.4, z: th.z + 6.4 };
      targetLook = { x: th.x - 1.2, y: 3.1, z: th.z };
    } else if (activeAttraction === 'heart_hug') {
      const hf = ISLAND_ATTRACTIONS.heart_hug;
      targetPos = { x: hf.x + 3.4, y: 3.8, z: hf.z + 6.2 };
      targetLook = { x: hf.x, y: 2.35, z: hf.z };
    } else if (activeAttraction === 'dance_floor') {
      const df = ISLAND_ATTRACTIONS.dance_floor;
      targetPos = { x: df.x + 4.8, y: 4.8, z: df.z + 7.2 };
      targetLook = { x: df.x, y: 2.55, z: df.z };
    } else if (activeAttraction === 'wheel') {
      const wh = ISLAND_ATTRACTIONS.wheel;
      targetPos = { x: wh.x + 9.2, y: 14.5, z: wh.z + 15.8 };
      targetLook = { x: 0, y: 19.5, z: -24 };
      targetFov = mobile ? 56 : 52;
    } else if (activeAttraction === 'cruise') {
      const ship = cruiseDeckPoseRef.current;
      const sx = ship.shipX;
      const sz = ship.shipZ;
      const rad = Math.hypot(sx, sz) || 1;
      const outX = sx / rad;
      const outZ = sz / rad;
      // Frame the kneeling proposal on the open golden bow deck + ship fireworks overhead!
      const cruiseDist = mobile ? 12.8 : 10.6;
      targetPos = { x: ship.x + outX * cruiseDist, y: 6.4, z: ship.z + outZ * cruiseDist };
      targetLook = { x: ship.x - outX * 0.6, y: 4.4, z: ship.z - outZ * 0.6 };
      prevShipPosRef.current.x = ship.shipX;
      prevShipPosRef.current.y = ship.shipY;
      prevShipPosRef.current.z = ship.shipZ;
      prevShipPosRef.current.initialized = true;
    } else if (activeAttraction === 'house') {
      const h = ISLAND_ATTRACTIONS.house;
      const baseH = terrainHeightAt(h.x, h.z);
      const cosR = Math.cos(h.rotationY);
      const sinR = Math.sin(h.rotationY);
      const toWorld = (lx: number, ly: number, lz: number) => ({
        x: h.x + lx * cosR + lz * sinR,
        y: baseH + ly,
        z: h.z - lx * sinR + lz * cosR,
      });
      targetPos = toWorld(1.0, 6.2, 10.2);
      targetLook = toWorld(0.0, 1.35, -0.8);
    }

    isAnimatingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        if (controlsRef.current) {
          controlsRef.current.target.set(targetLook.x, targetLook.y, targetLook.z);
          controlsRef.current.update();
        }
        if (activeAttraction === 'cruise') {
          const ship = cruiseDeckPoseRef.current;
          prevShipPosRef.current.x = ship.shipX;
          prevShipPosRef.current.y = ship.shipY;
          prevShipPosRef.current.z = ship.shipZ;
          prevShipPosRef.current.initialized = true;
        }
        prevCouplePosRef.current.x = coupleControlRef.current.worldX;
        prevCouplePosRef.current.y = coupleControlRef.current.worldY;
        prevCouplePosRef.current.z = coupleControlRef.current.worldZ;
        prevCouplePosRef.current.initialized = true;
        isAnimatingRef.current = false;
        tweenRef.current = null;
      },
    });

    const duration = isExitingAny ? 1.18 : 1.45;
    tl.to(
      startPos,
      {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration,
        ease: 'power2.inOut',
        onUpdate: () => {
          camera.position.set(startPos.x, startPos.y, startPos.z);
        },
      },
      0,
    )
      .to(
        startLook,
        {
          x: targetLook.x,
          y: targetLook.y,
          z: targetLook.z,
          duration,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (controlsRef.current) {
              controlsRef.current.target.set(startLook.x, startLook.y, startLook.z);
              controlsRef.current.update();
            }
          },
        },
        0,
      )
      .to(
        fovState,
        {
          value: targetFov,
          duration,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (camera instanceof THREE.PerspectiveCamera) {
              camera.fov = fovState.value;
              camera.updateProjectionMatrix();
            }
          },
        },
        0,
      );

    tweenRef.current = tl;
  }, [activeAttraction, phase, camera]);

  // Subtle ambient parallax strictly on Stage 1 intro screen + smooth couple & cruise delta follow in 'world'
  useFrame((state, rawDelta) => {
    if (phase === 'world') {
      // On the Cruise Ship: shift camera + target strictly by ship's frame-to-frame delta so zoom-in/out works smoothly!
      if (activeAttraction === 'cruise') {
        const ship = cruiseDeckPoseRef.current;
        const prevS = prevShipPosRef.current;
        if (!prevS.initialized) {
          prevS.x = ship.shipX;
          prevS.y = ship.shipY;
          prevS.z = ship.shipZ;
          prevS.initialized = true;
        } else if (!isAnimatingRef.current) {
          const dx = ship.shipX - prevS.x;
          const dy = ship.shipY - prevS.y;
          const dz = ship.shipZ - prevS.z;
          const jumpSq = dx * dx + dy * dy + dz * dz;
          if (jumpSq > 1e-8 && jumpSq < 16.0) {
            camera.position.x += dx;
            camera.position.y += dy;
            camera.position.z += dz;
            if (controlsRef.current) {
              controlsRef.current.target.x += dx;
              controlsRef.current.target.y += dy;
              controlsRef.current.target.z += dz;
            }
          }
          prevS.x = ship.shipX;
          prevS.y = ship.shipY;
          prevS.z = ship.shipZ;
        } else {
          prevS.x = ship.shipX;
          prevS.y = ship.shipY;
          prevS.z = ship.shipZ;
        }
        prevCouplePosRef.current.x = coupleControlRef.current.worldX;
        prevCouplePosRef.current.y = coupleControlRef.current.worldY;
        prevCouplePosRef.current.z = coupleControlRef.current.worldZ;
        prevCouplePosRef.current.initialized = true;
        return;
      }

      prevShipPosRef.current.initialized = false;

      const ctrl = coupleControlRef.current;
      const prev = prevCouplePosRef.current;
      if (!prev.initialized) {
        prev.x = ctrl.worldX;
        prev.y = ctrl.worldY;
        prev.z = ctrl.worldZ;
        prev.initialized = true;
      } else {
        const dx = ctrl.worldX - prev.x;
        const dy = ctrl.worldY - prev.y;
        const dz = ctrl.worldZ - prev.z;
        const jumpSq = dx * dx + dy * dy + dz * dz;

        if (!isAnimatingRef.current && activeAttraction !== 'wheel' && jumpSq > 1e-8 && jumpSq < 4.0) {
          camera.position.x += dx;
          camera.position.y += dy;
          camera.position.z += dz;
          if (controlsRef.current) {
            controlsRef.current.target.x += dx;
            controlsRef.current.target.y += dy;
            controlsRef.current.target.z += dz;
          }
        }
        prev.x = ctrl.worldX;
        prev.y = ctrl.worldY;
        prev.z = ctrl.worldZ;
      }
      return;
    }

    prevCouplePosRef.current.initialized = false;
    prevShipPosRef.current.initialized = false;

    if (phase !== 'intro' || isAnimatingRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const pointer = pointerRef.current;

    parallaxRef.current.x = THREE.MathUtils.damp(
      parallaxRef.current.x,
      (pointer?.x ?? 0) * 1.4,
      2.6,
      delta,
    );
    parallaxRef.current.y = THREE.MathUtils.damp(
      parallaxRef.current.y,
      -(pointer?.y ?? 0) * 0.9,
      2.6,
      delta,
    );

    const open = getCameraPreset('opening', isMobileRef.current);
    camera.position.set(
      open.position[0] + parallaxRef.current.x + Math.sin(t * 0.16) * 0.35,
      open.position[1] + parallaxRef.current.y + Math.cos(t * 0.21) * 0.22,
      open.position[2],
    );
    _look.set(
      open.lookAt[0] + parallaxRef.current.x * 0.5,
      open.lookAt[1] + parallaxRef.current.y * 0.5,
      open.lookAt[2],
    );
    camera.lookAt(_look);
  });

  const handleControlsStart = () => {
    killActiveTween();
  };

  const defaultPlaza = getCameraPreset('plaza', isMobile);

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={phase === 'world'}
      enableDamping
      dampingFactor={0.055}
      enablePan={false}
      minDistance={isMobile ? 6.5 : 5.5}
      maxDistance={isMobile ? 42 : 34}
      minPolarAngle={0.32}
      maxPolarAngle={Math.PI * 0.445}
      rotateSpeed={isMobile ? 0.55 : 0.62}
      zoomSpeed={isMobile ? 0.65 : 0.78}
      target={defaultPlaza.lookAt}
      onStart={handleControlsStart}
    />
  );
}

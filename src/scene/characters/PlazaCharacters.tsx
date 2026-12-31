import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ATTRACTION_LIST,
  ISLAND_ATTRACTIONS,
  type AttractionId,
  type HouseActivity,
} from '@/src/config/attractions';
import {
  BUILDING_SITES,
  DOCK_ANGLE,
  PLAZA_HEIGHT,
  PLAZA_RADIUS,
  islandRadiusAt,
  terrainHeightAt,
} from '@/src/scene/island/terrainMath';
import { buildStylizedCharacter } from './buildCharacter';
import { createCharacterClips } from './characterClips';
import type { CruiseDeckPose } from '@/src/scene/attractions/LuxuryCruiseShip';
import type { CharacterAnimState, CharacterRig, CoupleControlState } from './types';

interface PlazaCharactersProps {
  /** Active whenever the experience is inside the live 3D island world. */
  isActive: boolean;
  /** Incrementing this counter resets the couple back to the plaza holding hands with a wave. */
  replayId: number;
  /** Live mutable joystick/WASD/action ref (zero 60fps React re-renders). */
  coupleControlRef: RefObject<CoupleControlState>;
  /** Currently entered attraction (e.g. sitting at bonfire, riding giant wheel, inside house) */
  activeAttraction: AttractionId | null;
  /** Activity inside the Cozy House: sleep together in bed or guitar serenade by chair */
  houseActivity: HouseActivity;
  /** Live world position of Giant Wheel Cabin #0 while riding */
  wheelSeatWorldPosRef: RefObject<THREE.Vector3>;
  /** Live world position & heading of the Cruise Ship bow observation deck while sailing */
  cruiseDeckPoseRef: RefObject<CruiseDeckPose>;
  /** Notifies parent ONLY when nearest proximity attraction changes */
  onNearbyAttractionChange?: (id: AttractionId | null) => void;
  /** Called if player starts moving away while seated at an attraction */
  onRequestExitAttraction?: () => void;
  onPhaseChange?: (animState: CharacterAnimState) => void;
}

export const PLAZA_FLOOR_Y = PLAZA_HEIGHT + 0.115;

// Starting center behind the Magical Gift Box (which sits at z = 1.85)
const COUPLE_START_X = 0;
const COUPLE_START_Z = 0.2;

// Gift box soft collision center on the plaza
const GIFT_BOX_X = 0;
const GIFT_BOX_Z = 1.85;
const GIFT_BOX_RADIUS = 0.72;

// Side-by-side spacing inside coupleGroup (keeps chibi heads clear while inner hands clasp)
const HOLD_HANDS_HALF_SPAN = 0.51;
const HUG_HALF_SPAN = 0.37;

const WALK_SPEED = 2.9;
const RUN_SPEED = 5.4;

// Module-scope reusable math vectors (zero GC per frame)
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

/** Generates a soft radial dark-indigo contact shadow texture */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 4, half, half, half);
  grad.addColorStop(0, 'rgba(7, 6, 22, 0.68)');
  grad.addColorStop(0.55, 'rgba(9, 8, 28, 0.34)');
  grad.addColorStop(1, 'rgba(9, 8, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Creates a crisp little heart CanvasTexture for cozy hug floating hearts */
function createHeartTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(size / 2, size / 2 + 6);
  ctx.scale(2.8, 2.8);
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.bezierCurveTo(-18, -2, -18, -16, -9, -16);
  ctx.bezierCurveTo(-3, -16, 0, -11, 0, -8);
  ctx.bezierCurveTo(0, -11, 3, -16, 9, -16);
  ctx.bezierCurveTo(18, -16, 18, -2, 0, 10);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -16, 0, 12);
  grad.addColorStop(0, '#ffd4e6');
  grad.addColorStop(0.5, '#ff7ab3');
  grad.addColorStop(1, '#f44b8f');
  ctx.fillStyle = grad;
  ctx.shadowColor = 'rgba(255, 130, 185, 0.85)';
  ctx.shadowBlur = 10;
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Checks whether world (x, z) lies on the wooden SE harbor pier walkway */
function isOnHarborPier(x: number, z: number): boolean {
  const dockDirX = Math.cos(DOCK_ANGLE);
  const dockDirZ = Math.sin(DOCK_ANGLE);
  const shoreR = islandRadiusAt(DOCK_ANGLE) - 1.6;
  const proj = x * dockDirX + z * dockDirZ;
  const perp = Math.abs(-x * dockDirZ + z * dockDirX);
  return proj >= shoreR - 1.5 && proj <= shoreR + 6.9 && perp <= 1.15;
}

/** Blends flat plaza elevation smoothly into rolling island terrain heights & harbor pier deck */
function sampleGroundY(x: number, z: number): number {
  if (isOnHarborPier(x, z)) {
    return 0.53;
  }
  const r = Math.hypot(x, z);
  if (r <= PLAZA_RADIUS - 0.15) {
    return PLAZA_FLOOR_Y;
  }
  const t = THREE.MathUtils.smoothstep(r, PLAZA_RADIUS - 0.15, PLAZA_RADIUS + 1.15);
  return THREE.MathUtils.lerp(PLAZA_FLOOR_Y, terrainHeightAt(x, z), t);
}

/** Smoothly crossfades an AnimationMixer between clips with zero overlap leaks */
function crossfadeTo(
  actions: Record<CharacterAnimState, THREE.AnimationAction>,
  current: CharacterAnimState | null,
  next: CharacterAnimState,
  fadeDuration = 0.28,
) {
  const nextAction = actions[next];
  if (!nextAction) return;

  if (next === 'entrance') {
    nextAction.setLoop(THREE.LoopOnce, 1);
    nextAction.clampWhenFinished = true;
  } else {
    nextAction.setLoop(THREE.LoopRepeat, Infinity);
    nextAction.clampWhenFinished = false;
  }

  nextAction.reset();
  nextAction.setEffectiveWeight(1);
  nextAction.setEffectiveTimeScale(1);

  if (current && current !== next && actions[current]) {
    const prevAction = actions[current];
    nextAction.play();
    prevAction.crossFadeTo(nextAction, fadeDuration, false);
  } else {
    nextAction.fadeIn(0.24).play();
  }
}

function angleLerp(a: number, b: number, t: number): number {
  const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + delta * t;
}

const HEART_COUNT = 5;

/**
 * Hosts Leo & Maya hand-in-hand inside a unified movable coupleGroup:
 * - Immediate hand-in-hand stance the moment the island opens
 * - Camera-relative roaming across the entire island (virtual joystick + WASD/Arrows)
 * - Smooth island shoreline clamping, building collision slide-out & terrain grounding
 * - Expressive toggled poses: Hug (with floating hearts), Dance, Sit, and Run
 * - Clean contact shadows & golden arrival shimmer rings
 */
export function PlazaCharacters({
  isActive,
  replayId,
  coupleControlRef,
  activeAttraction,
  houseActivity,
  wheelSeatWorldPosRef,
  cruiseDeckPoseRef,
  onNearbyAttractionChange,
  onRequestExitAttraction,
  onPhaseChange,
}: PlazaCharactersProps) {
  const { camera } = useThree();
  const coupleGroupRef = useRef<THREE.Group | null>(null);
  const leoShadowRef = useRef<THREE.Mesh | null>(null);
  const mayaShadowRef = useRef<THREE.Mesh | null>(null);
  const leoRingRef = useRef<THREE.Mesh | null>(null);
  const mayaRingRef = useRef<THREE.Mesh | null>(null);
  const heartsRef = useRef<(THREE.Sprite | null)[]>([]);

  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const heartTex = useMemo(() => createHeartTexture(), []);
  const heartMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: heartTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    [heartTex],
  );

  // Build articulated rigs, all 8 clips, mixers, and cached actions once
  const actors = useMemo(() => {
    const leoRig: CharacterRig = buildStylizedCharacter('male');
    const mayaRig: CharacterRig = buildStylizedCharacter('female');

    const leoClips = createCharacterClips('male', leoRig.hipRestY);
    const mayaClips = createCharacterClips('female', mayaRig.hipRestY);

    const leoMixer = new THREE.AnimationMixer(leoRig.root);
    const mayaMixer = new THREE.AnimationMixer(mayaRig.root);

    const leoActions: Record<CharacterAnimState, THREE.AnimationAction> = {
      entrance: leoMixer.clipAction(leoClips.entrance),
      idle: leoMixer.clipAction(leoClips.idle),
      walk: leoMixer.clipAction(leoClips.walk),
      run: leoMixer.clipAction(leoClips.run),
      hug: leoMixer.clipAction(leoClips.hug),
      sit: leoMixer.clipAction(leoClips.sit),
      sleep: leoMixer.clipAction(leoClips.sleep),
      guitar: leoMixer.clipAction(leoClips.guitar),
      propose: leoMixer.clipAction(leoClips.propose),
      receive_ring: leoMixer.clipAction(leoClips.receive_ring),
      interact: leoMixer.clipAction(leoClips.interact),
      dance: leoMixer.clipAction(leoClips.dance),
      couple_dance: leoMixer.clipAction(leoClips.couple_dance),
    };

    const mayaActions: Record<CharacterAnimState, THREE.AnimationAction> = {
      entrance: mayaMixer.clipAction(mayaClips.entrance),
      idle: mayaMixer.clipAction(mayaClips.idle),
      walk: mayaMixer.clipAction(mayaClips.walk),
      run: mayaMixer.clipAction(mayaClips.run),
      hug: mayaMixer.clipAction(mayaClips.hug),
      sit: mayaMixer.clipAction(mayaClips.sit),
      sleep: mayaMixer.clipAction(mayaClips.sleep),
      guitar: mayaMixer.clipAction(mayaClips.guitar),
      propose: mayaMixer.clipAction(mayaClips.propose),
      receive_ring: mayaMixer.clipAction(mayaClips.receive_ring),
      interact: mayaMixer.clipAction(mayaClips.interact),
      dance: mayaMixer.clipAction(mayaClips.dance),
      couple_dance: mayaMixer.clipAction(mayaClips.couple_dance),
    };

    // Cute 3D acoustic guitar attached directly to Leo's chest (visible only during guitar serenade!)
    const guitarGroup = new THREE.Group();
    guitarGroup.name = 'leo-acoustic-guitar';
    guitarGroup.visible = false;
    guitarGroup.position.set(0.02, 0.78, 0.28);
    guitarGroup.rotation.set(0.18, 0.14, -0.45);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#cf823f', roughness: 0.42 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#4d2b1c', roughness: 0.6 });
    const bodyLow = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.08, 16), woodMat);
    bodyLow.rotation.x = Math.PI / 2;
    const bodyUp = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.08, 16), woodMat);
    bodyUp.rotation.x = Math.PI / 2;
    bodyUp.position.set(0, 0.19, 0);
    const hole = new THREE.Mesh(
      new THREE.CircleGeometry(0.055, 16),
      new THREE.MeshBasicMaterial({ color: '#21130e' }),
    );
    hole.position.set(0, 0.1, 0.045);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.045), darkWoodMat);
    neck.position.set(0, 0.52, 0);
    guitarGroup.add(bodyLow, bodyUp, hole, neck);
    leoRig.root.add(guitarGroup);

    // Sparkling 3D ring box + diamond ring held in Leo's right hand (visible while proposing on cruise!)
    const ringBoxGroup = new THREE.Group();
    ringBoxGroup.name = 'leo-proposal-ring-box';
    ringBoxGroup.visible = false;
    ringBoxGroup.position.set(0, -0.02, 0.14);
    ringBoxGroup.rotation.set(0.18, 0, 0);
    const velvetMat = new THREE.MeshStandardMaterial({ color: '#7a1638', roughness: 0.72 });
    const boxBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), velvetMat);
    const boxLid = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), velvetMat);
    boxLid.position.set(0, 0.075, -0.065);
    boxLid.rotation.x = -0.35;
    const bandMat = new THREE.MeshStandardMaterial({
      color: '#ffdf85',
      metalness: 0.92,
      roughness: 0.16,
      emissive: '#cfa03a',
      emissiveIntensity: 0.4,
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0085, 8, 18), bandMat);
    band.position.set(0, 0.055, 0.008);
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.028, 0),
      new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    );
    diamond.position.set(0, 0.095, 0.008);
    const sparkleHalo = new THREE.PointLight('#ffe8a6', 5, 3.2, 2);
    sparkleHalo.position.set(0, 0.14, 0.02);
    ringBoxGroup.add(boxBase, boxLid, band, diamond, sparkleHalo);
    leoRig.rightHand.add(ringBoxGroup);

    // Place side-by-side inside shared coupleGroup holding inner hands
    leoRig.root.position.set(-HOLD_HANDS_HALF_SPAN, 0, 0);
    leoRig.root.rotation.y = 0.08;

    mayaRig.root.position.set(HOLD_HANDS_HALF_SPAN, 0, 0);
    mayaRig.root.rotation.y = -0.08;

    return {
      leoRig,
      mayaRig,
      leoMixer,
      mayaMixer,
      leoActions,
      mayaActions,
      guitarGroup,
      ringBoxGroup,
      diamond,
    };
  }, []);

  const currentStateRef = useRef<CharacterAnimState | null>(null);
  const currentMayaStateRef = useRef<CharacterAnimState | null>(null);
  const shimmerTimerRef = useRef(0);
  const greetingTimerRef = useRef(0);
  const halfSpanRef = useRef(HOLD_HANDS_HALF_SPAN);
  const hugClockRef = useRef(0);
  const blinkTimerRef = useRef({ leo: 2.2, maya: 3.1 });
  const prevActiveRef = useRef(false);
  const prevReplayRef = useRef(replayId);
  const prevAttractionRef = useRef<AttractionId | null>(activeAttraction);
  const lastNearbyRef = useRef<AttractionId | null>(null);
  const onPhaseChangeRef = useRef(onPhaseChange);
  const onNearbyRef = useRef(onNearbyAttractionChange);
  const onExitAttractionRef = useRef(onRequestExitAttraction);
  onPhaseChangeRef.current = onPhaseChange;
  onNearbyRef.current = onNearbyAttractionChange;
  onExitAttractionRef.current = onRequestExitAttraction;

  const resetCoupleToPlaza = (withWave: boolean) => {
    const startY = sampleGroundY(COUPLE_START_X, COUPLE_START_Z);
    shimmerTimerRef.current = 0;
    greetingTimerRef.current = withWave ? 2.8 : 0;
    halfSpanRef.current = HOLD_HANDS_HALF_SPAN;

    if (coupleGroupRef.current) {
      coupleGroupRef.current.position.set(COUPLE_START_X, startY, COUPLE_START_Z);
      coupleGroupRef.current.rotation.y = 0;
    }

    coupleControlRef.current.worldX = COUPLE_START_X;
    coupleControlRef.current.worldY = startY;
    coupleControlRef.current.worldZ = COUPLE_START_Z;
    coupleControlRef.current.isMoving = false;
    coupleControlRef.current.action = 'none';

    actors.leoMixer.stopAllAction();
    actors.mayaMixer.stopAllAction();

    actors.leoRig.root.position.set(-HOLD_HANDS_HALF_SPAN, 0, 0);
    actors.leoRig.root.rotation.y = 0.08;
    actors.leoRig.root.visible = true;

    actors.mayaRig.root.position.set(HOLD_HANDS_HALF_SPAN, 0, 0);
    actors.mayaRig.root.rotation.y = -0.08;
    actors.mayaRig.root.visible = true;

    const initialState: CharacterAnimState = withWave ? 'interact' : 'idle';
    crossfadeTo(actors.leoActions, null, initialState, 0.25);
    crossfadeTo(actors.mayaActions, null, initialState, 0.25);
    currentStateRef.current = initialState;
    currentMayaStateRef.current = initialState;
    onPhaseChangeRef.current?.(initialState);
  };

  // Start immediately hand-in-hand when the island opens; wave + shimmer on manual replay
  useEffect(() => {
    const justEntered = isActive && !prevActiveRef.current;
    const replayed = isActive && replayId !== prevReplayRef.current;
    prevActiveRef.current = isActive;
    prevReplayRef.current = replayId;

    if (justEntered) {
      resetCoupleToPlaza(false);
    } else if (replayed) {
      resetCoupleToPlaza(true);
    } else if (!isActive) {
      actors.leoRig.root.visible = false;
      actors.mayaRig.root.visible = false;
      coupleControlRef.current.isMoving = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, replayId]);

  // Smoothly return couple to porch when exiting House or deck when exiting Giant Ferris Wheel
  useEffect(() => {
    const prev = prevAttractionRef.current;
    prevAttractionRef.current = activeAttraction;
    if (!coupleGroupRef.current) return;

    if (prev === 'wheel' && activeAttraction === null) {
      const def = ISLAND_ATTRACTIONS.wheel;
      const exitX = def.x + Math.sin(def.rotationY) * 2.5;
      const exitZ = def.z + Math.cos(def.rotationY) * 2.5;
      const exitY = sampleGroundY(exitX, exitZ);
      coupleGroupRef.current.position.set(exitX, exitY, exitZ);
      coupleGroupRef.current.rotation.y = def.rotationY;
      coupleControlRef.current.worldX = exitX;
      coupleControlRef.current.worldY = exitY;
      coupleControlRef.current.worldZ = exitZ;
    } else if (prev === 'house' && activeAttraction === null) {
      const def = ISLAND_ATTRACTIONS.house;
      const exitX = def.x + Math.sin(def.rotationY) * 5.2;
      const exitZ = def.z + Math.cos(def.rotationY) * 5.2;
      const exitY = sampleGroundY(exitX, exitZ);
      coupleGroupRef.current.position.set(exitX, exitY, exitZ);
      coupleGroupRef.current.rotation.y = def.rotationY;
      coupleControlRef.current.worldX = exitX;
      coupleControlRef.current.worldY = exitY;
      coupleControlRef.current.worldZ = exitZ;
    } else if (prev === 'cruise' && activeAttraction === null) {
      const def = ISLAND_ATTRACTIONS.cruise;
      const exitX = def.x;
      const exitZ = def.z;
      const exitY = sampleGroundY(exitX, exitZ);
      coupleGroupRef.current.position.set(exitX, exitY, exitZ);
      coupleGroupRef.current.rotation.y = def.rotationY;
      coupleControlRef.current.worldX = exitX;
      coupleControlRef.current.worldY = exitY;
      coupleControlRef.current.worldZ = exitZ;
    }
  }, [activeAttraction, coupleControlRef]);

  // Clean GPU resource disposal on unmount
  useEffect(() => {
    return () => {
      actors.leoMixer.stopAllAction();
      actors.mayaMixer.stopAllAction();
      actors.leoRig.dispose();
      actors.mayaRig.dispose();
      shadowTex.dispose();
      heartTex.dispose();
      heartMat.dispose();
    };
  }, [actors, shadowTex, heartTex, heartMat]);

  useFrame((_, rawDelta) => {
    if (!isActive || !coupleGroupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const ctrl = coupleControlRef.current;

    shimmerTimerRef.current += delta;
    if (greetingTimerRef.current > 0) {
      greetingTimerRef.current = Math.max(0, greetingTimerRef.current - delta);
    }

    // 1. Read joystick / WASD vector & move camera-relative across the island
    const mag = Math.hypot(ctrl.moveX, ctrl.moveY);
    const isMoving = mag > 0.08;

    let posX = coupleGroupRef.current.position.x;
    let posZ = coupleGroupRef.current.position.z;
    let smoothY = coupleGroupRef.current.position.y;
    let overrideLeoState: CharacterAnimState | null = null;
    let overrideMayaState: CharacterAnimState | null = null;

    // Show cute acoustic guitar on Leo strictly during the House Guitar Serenade!
    actors.guitarGroup.visible = activeAttraction === 'house' && houseActivity === 'guitar';
    // Show sparkling velvet ring box & diamond ring strictly while kneeling to propose on the cruise!
    const isProposing = activeAttraction === 'cruise';
    actors.ringBoxGroup.visible = isProposing;
    if (isProposing) {
      actors.diamond.rotation.y += delta * 2.8;
    }

    // Special attraction overrides (Cruise proposal deck, Wheel facing fireworks, Bonfire, Sound Theatre cushions, Cozy House!)
    if (activeAttraction === 'cruise' && cruiseDeckPoseRef.current) {
      const deck = cruiseDeckPoseRef.current;
      posX = deck.x;
      smoothY = deck.y;
      posZ = deck.z;
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
      // Orient side-profile toward the seaward camera so Leo kneels offering Maya the ring cleanly!
      const targetHeading = deck.rotY + Math.PI;
      coupleGroupRef.current.rotation.y = angleLerp(
        coupleGroupRef.current.rotation.y,
        targetHeading,
        Math.min(1, delta * 7.5),
      );
      overrideLeoState = 'propose';
      overrideMayaState = 'receive_ring';
    } else if (activeAttraction === 'wheel' && wheelSeatWorldPosRef.current) {
      const seat = wheelSeatWorldPosRef.current;
      posX = seat.x;
      smoothY = seat.y;
      posZ = seat.z;
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
      // Turn Leo & Maya's faces directly toward the crackling sky fireworks & "LOVE U MY PANDA"!
      const yawToFireworks = Math.atan2(0 - posX, -26 - posZ);
      coupleGroupRef.current.rotation.y = angleLerp(
        coupleGroupRef.current.rotation.y,
        yawToFireworks,
        Math.min(1, delta * 5.0),
      );
      overrideLeoState = 'sit';
      overrideMayaState = 'sit';
    } else if (activeAttraction === 'theatre') {
      // Sit peacefully side-by-side on the enlarged Sound Theatre viewing poufs listening to "Tum Ho Toh"!
      const th = ISLAND_ATTRACTIONS.theatre;
      const seatX = th.x + Math.sin(th.rotationY) * 1.95;
      const seatZ = th.z + Math.cos(th.rotationY) * 1.95;
      const seatY = sampleGroundY(seatX, seatZ) + 0.16;
      posX = THREE.MathUtils.lerp(posX, seatX, Math.min(1, delta * 6.5));
      posZ = THREE.MathUtils.lerp(posZ, seatZ, Math.min(1, delta * 6.5));
      smoothY = THREE.MathUtils.lerp(smoothY, seatY, Math.min(1, delta * 6.5));
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
      coupleGroupRef.current.rotation.y = angleLerp(
        coupleGroupRef.current.rotation.y,
        th.rotationY + Math.PI,
        Math.min(1, delta * 6.5),
      );
      overrideLeoState = 'sit';
      overrideMayaState = 'sit';
    } else if (activeAttraction === 'heart_hug' && !isMoving) {
      // Embrace tenderly right inside the center of the Glowing Pink Pearl-Bulb Heart Floor!
      const hf = ISLAND_ATTRACTIONS.heart_hug;
      const hy = sampleGroundY(hf.x, hf.z) + 0.04;
      posX = THREE.MathUtils.lerp(posX, hf.x, Math.min(1, delta * 6.5));
      posZ = THREE.MathUtils.lerp(posZ, hf.z, Math.min(1, delta * 6.5));
      smoothY = THREE.MathUtils.lerp(smoothY, hy, Math.min(1, delta * 6.5));
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
      coupleGroupRef.current.rotation.y = angleLerp(
        coupleGroupRef.current.rotation.y,
        hf.rotationY,
        Math.min(1, delta * 5.0),
      );
      overrideLeoState = 'hug';
      overrideMayaState = 'hug';
    } else if (activeAttraction === 'dance_floor' && !isMoving) {
      // Only starts AFTER pressing "Dance Together": slow romantic rotating couple dance holding hands!
      const df = ISLAND_ATTRACTIONS.dance_floor;
      const dy = sampleGroundY(df.x, df.z) + 0.19;
      posX = THREE.MathUtils.lerp(posX, df.x, Math.min(1, delta * 6.5));
      posZ = THREE.MathUtils.lerp(posZ, df.z, Math.min(1, delta * 6.5));
      smoothY = THREE.MathUtils.lerp(smoothY, dy, Math.min(1, delta * 6.5));
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
      coupleGroupRef.current.rotation.y += delta * 0.72;
      overrideLeoState = 'couple_dance';
      overrideMayaState = 'couple_dance';
    } else if (activeAttraction === 'house') {
      const h = ISLAND_ATTRACTIONS.house;
      const baseH = terrainHeightAt(h.x, h.z);
      const cosR = Math.cos(h.rotationY);
      const sinR = Math.sin(h.rotationY);
      const houseToWorld = (lx: number, ly: number, lz: number) => ({
        x: h.x + lx * cosR + lz * sinR,
        y: baseH + ly,
        z: h.z - lx * sinR + lz * cosR,
      });

      if (houseActivity === 'sleep') {
        const bed = houseToWorld(-2.25, 0.96, -1.75);
        posX = THREE.MathUtils.lerp(posX, bed.x, Math.min(1, delta * 6.5));
        smoothY = THREE.MathUtils.lerp(smoothY, bed.y, Math.min(1, delta * 6.5));
        posZ = THREE.MathUtils.lerp(posZ, bed.z, Math.min(1, delta * 6.5));
        coupleGroupRef.current.position.set(posX, smoothY, posZ);
        coupleGroupRef.current.rotation.y = angleLerp(
          coupleGroupRef.current.rotation.y,
          h.rotationY,
          Math.min(1, delta * 6.5),
        );
        overrideLeoState = 'sleep';
        overrideMayaState = 'sleep';
      } else if (houseActivity === 'guitar') {
        // Place couple center at chair corner so Maya sits in the rose chair while Leo serenades her!
        const corner = houseToWorld(1.92, 0.24, -0.35);
        posX = THREE.MathUtils.lerp(posX, corner.x, Math.min(1, delta * 6.5));
        smoothY = THREE.MathUtils.lerp(smoothY, corner.y, Math.min(1, delta * 6.5));
        posZ = THREE.MathUtils.lerp(posZ, corner.z, Math.min(1, delta * 6.5));
        coupleGroupRef.current.position.set(posX, smoothY, posZ);
        coupleGroupRef.current.rotation.y = angleLerp(
          coupleGroupRef.current.rotation.y,
          h.rotationY - 0.35,
          Math.min(1, delta * 6.5),
        );
        overrideLeoState = 'guitar';
        overrideMayaState = 'sit';
      } else {
        // Cozy standing together on the living room rug inside the house
        const rug = houseToWorld(0.2, 0.25, 0.5);
        posX = THREE.MathUtils.lerp(posX, rug.x, Math.min(1, delta * 6.5));
        smoothY = THREE.MathUtils.lerp(smoothY, rug.y, Math.min(1, delta * 6.5));
        posZ = THREE.MathUtils.lerp(posZ, rug.z, Math.min(1, delta * 6.5));
        coupleGroupRef.current.position.set(posX, smoothY, posZ);
        coupleGroupRef.current.rotation.y = angleLerp(
          coupleGroupRef.current.rotation.y,
          h.rotationY,
          Math.min(1, delta * 6.5),
        );
      }
    } else if (activeAttraction === 'bonfire' && !isMoving) {
      const def = ISLAND_ATTRACTIONS.bonfire;
      const seatX = def.x + Math.sin(def.rotationY) * 2.02;
      const seatZ = def.z + Math.cos(def.rotationY) * 2.02;
      const seatY = sampleGroundY(seatX, seatZ) + 0.24;
      posX = THREE.MathUtils.lerp(posX, seatX, Math.min(1, delta * 6.5));
      posZ = THREE.MathUtils.lerp(posZ, seatZ, Math.min(1, delta * 6.5));
      smoothY = THREE.MathUtils.lerp(smoothY, seatY, Math.min(1, delta * 6.5));
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
      coupleGroupRef.current.rotation.y = angleLerp(
        coupleGroupRef.current.rotation.y,
        def.rotationY + Math.PI,
        Math.min(1, delta * 6.5),
      );
      overrideLeoState = 'sit';
      overrideMayaState = 'sit';
    } else {
      if (
        isMoving &&
        (activeAttraction === 'bonfire' ||
          activeAttraction === 'heart_hug' ||
          activeAttraction === 'dance_floor')
      ) {
        onExitAttractionRef.current?.();
      }

      if (isMoving && activeAttraction !== 'gallery') {
        greetingTimerRef.current = 0;

        // Cancel stationary pose actions automatically as soon as player moves
        if (ctrl.action === 'hug' || ctrl.action === 'sit' || ctrl.action === 'dance') {
          ctrl.action = 'none';
        }

        // Compute camera-relative horizontal basis vectors
        camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() < 1e-5) {
          _camForward.set(0, 0, -1);
        } else {
          _camForward.normalize();
        }
        _camRight.crossVectors(_camForward, _up).normalize();

        const clampedMag = Math.min(1, mag);
        const nx = ctrl.moveX / mag;
        const ny = ctrl.moveY / mag;

        _moveDir
          .set(0, 0, 0)
          .addScaledVector(_camRight, nx)
          .addScaledVector(_camForward, ny);

        if (_moveDir.lengthSq() > 1e-5) {
          _moveDir.normalize();
          const isRunning = ctrl.action === 'run';
          const speed = (isRunning ? RUN_SPEED : WALK_SPEED) * (0.45 + clampedMag * 0.55);

          posX += _moveDir.x * speed * delta;
          posZ += _moveDir.z * speed * delta;

          // Keep couple safely away from the deep ocean drop-off (unless walking on the SE Cruise Pier!)
          if (!isOnHarborPier(posX, posZ)) {
            const angle = Math.atan2(posZ, posX);
            const maxR = Math.max(4, islandRadiusAt(angle) - 1.55);
            const distFromCenter = Math.hypot(posX, posZ);
            if (distFromCenter > maxR) {
              const clampScale = maxR / distFromCenter;
              posX *= clampScale;
              posZ *= clampScale;
            }
          }

          // Smooth slide-out collision against island buildings
          for (let i = 0; i < BUILDING_SITES.length; i++) {
            const site = BUILDING_SITES[i];
            const minDist = site.padRadius * 0.72 + 0.55;
            const dx = posX - site.x;
            const dz = posZ - site.z;
            const d = Math.hypot(dx, dz);
            if (d < minDist && d > 1e-4) {
              posX = site.x + (dx / d) * minDist;
              posZ = site.z + (dz / d) * minDist;
            }
          }

          // Keep couple out of the center fire flames when walking near the Bonfire
          const bf = ISLAND_ATTRACTIONS.bonfire;
          const bdx = posX - bf.x;
          const bdz = posZ - bf.z;
          const bd = Math.hypot(bdx, bdz);
          if (bd < 1.35 && bd > 1e-4) {
            posX = bf.x + (bdx / bd) * 1.35;
            posZ = bf.z + (bdz / bd) * 1.35;
          }

          // Gentle slide-out around the magical gift box on the plaza
          const gdx = posX - GIFT_BOX_X;
          const gdz = posZ - GIFT_BOX_Z;
          const gd = Math.hypot(gdx, gdz);
          if (gd < GIFT_BOX_RADIUS && gd > 1e-4) {
            posX = GIFT_BOX_X + (gdx / gd) * GIFT_BOX_RADIUS;
            posZ = GIFT_BOX_Z + (gdz / gd) * GIFT_BOX_RADIUS;
          }

          // Smoothly rotate coupleGroup toward travel heading so they stay side-by-side holding hands
          const targetHeading = Math.atan2(_moveDir.x, _moveDir.z);
          coupleGroupRef.current.rotation.y = angleLerp(
            coupleGroupRef.current.rotation.y,
            targetHeading,
            Math.min(1, delta * 9.5),
          );
        }
      }

      // Ground smoothly on plaza floor, wooden pier, or rolling hills/beaches outside plaza
      const targetGroundY = sampleGroundY(posX, posZ);
      smoothY = THREE.MathUtils.lerp(smoothY, targetGroundY, Math.min(1, delta * 14));
      coupleGroupRef.current.position.set(posX, smoothY, posZ);
    }

    ctrl.worldX = posX;
    ctrl.worldY = smoothY;
    ctrl.worldZ = posZ;
    ctrl.isMoving = isMoving && activeAttraction !== 'wheel' && activeAttraction !== 'cruise';

    // Check proximity to the 6 interactive island attractions (zero extra React re-renders!)
    let nearest: AttractionId | null = null;
    let bestDist = Infinity;
    for (let i = 0; i < ATTRACTION_LIST.length; i++) {
      const a = ATTRACTION_LIST[i];
      const d = Math.hypot(posX - a.x, posZ - a.z);
      if (d <= a.interactRadius && d < bestDist) {
        bestDist = d;
        nearest = a.id;
      }
    }
    if (nearest !== lastNearbyRef.current) {
      lastNearbyRef.current = nearest;
      onNearbyRef.current?.(nearest);
    }

    // 2. Determine target animation state (Leo & Maya can perform paired poses like guitar+sit!)
    let fallbackState: CharacterAnimState = 'idle';
    if (
      isMoving &&
      activeAttraction !== 'house' &&
      activeAttraction !== 'theatre' &&
      activeAttraction !== 'wheel' &&
      activeAttraction !== 'cruise'
    ) {
      fallbackState = ctrl.action === 'run' ? 'run' : 'walk';
    } else if (ctrl.action === 'hug') {
      fallbackState = 'hug';
    } else if (ctrl.action === 'dance') {
      fallbackState = 'dance';
    } else if (ctrl.action === 'sit') {
      fallbackState = 'sit';
    } else if (greetingTimerRef.current > 0) {
      fallbackState = 'interact';
    }

    const targetLeoState = overrideLeoState ?? fallbackState;
    const targetMayaState = overrideMayaState ?? fallbackState;

    if (currentStateRef.current !== targetLeoState) {
      const fade = targetLeoState === 'walk' || targetLeoState === 'run' ? 0.2 : 0.34;
      crossfadeTo(actors.leoActions, currentStateRef.current, targetLeoState, fade);
      currentStateRef.current = targetLeoState;
      onPhaseChangeRef.current?.(targetLeoState);
    }
    if (currentMayaStateRef.current !== targetMayaState) {
      const fade = targetMayaState === 'walk' || targetMayaState === 'run' ? 0.2 : 0.34;
      crossfadeTo(actors.mayaActions, currentMayaStateRef.current, targetMayaState, fade);
      currentMayaStateRef.current = targetMayaState;
    }

    // 3. Smoothly adjust side-by-side spacing & subtle individual yaw per pose
    const isHugging = targetLeoState === 'hug';
    const isCoupleDancing = targetLeoState === 'couple_dance';
    const isSleeping = activeAttraction === 'house' && houseActivity === 'sleep';
    const isGuitarSerenade = activeAttraction === 'house' && houseActivity === 'guitar';
    const isDancing = targetLeoState === 'dance';
    const targetHalfSpan = isHugging
      ? HUG_HALF_SPAN
      : isCoupleDancing
        ? 0.54
        : isProposing
          ? 0.66
          : isGuitarSerenade
            ? 0.68
            : isSleeping
              ? 0.56
              : HOLD_HANDS_HALF_SPAN;
    halfSpanRef.current = THREE.MathUtils.lerp(
      halfSpanRef.current,
      targetHalfSpan,
      Math.min(1, delta * 7.5),
    );

    const leoYawTarget = isProposing
      ? 1.48
      : isHugging
        ? 0.34
        : isCoupleDancing
          ? 0.48
          : isGuitarSerenade
            ? 1.15
            : isDancing
              ? 0.14
              : 0.08;
    const mayaYawTarget = isProposing
      ? -1.48
      : isHugging
        ? -0.34
        : isCoupleDancing
          ? -0.48
          : isGuitarSerenade
            ? -0.25
            : isDancing
              ? -0.14
              : -0.08;

    actors.leoRig.root.position.set(-halfSpanRef.current, 0, 0);
    actors.mayaRig.root.position.set(
      halfSpanRef.current,
      isGuitarSerenade ? 0.24 : 0,
      isGuitarSerenade ? -0.18 : 0,
    );
    actors.leoRig.root.rotation.y = angleLerp(
      actors.leoRig.root.rotation.y,
      leoYawTarget,
      Math.min(1, delta * 8),
    );
    actors.mayaRig.root.rotation.y = angleLerp(
      actors.mayaRig.root.rotation.y,
      mayaYawTarget,
      Math.min(1, delta * 8),
    );

    // Subtle upward joyful head gaze while watching the crackling Giant Wheel fireworks!
    if (activeAttraction === 'wheel') {
      actors.leoRig.head.rotation.x = THREE.MathUtils.lerp(actors.leoRig.head.rotation.x, -0.32, delta * 5);
      actors.mayaRig.head.rotation.x = THREE.MathUtils.lerp(actors.mayaRig.head.rotation.x, -0.32, delta * 5);
    }

    // 4. Cozy floating hearts drifting gently upward during Hug, Couple Dance, Guitar Serenade, Sleeping, or Proposal!
    const showHearts = isHugging || isCoupleDancing || isGuitarSerenade || isSleeping || isProposing;
    if (showHearts) {
      hugClockRef.current += delta;
    } else {
      hugClockRef.current = 0;
    }
    for (let i = 0; i < HEART_COUNT; i++) {
      const sprite = heartsRef.current[i];
      if (!sprite) continue;
      if (!showHearts) {
        sprite.visible = false;
        continue;
      }
      sprite.visible = true;
      const cycle = ((hugClockRef.current * 0.55 + i / HEART_COUNT) % 1);
      const swayX = Math.sin(cycle * Math.PI * 2 + i * 1.4) * (0.16 + i * 0.05);
      const swayZ = Math.cos(cycle * Math.PI * 2 + i * 0.9) * 0.1;
      sprite.position.set(swayX, (isSleeping ? 0.65 : 1.38) + cycle * 1.15, swayZ);
      const sc = (0.16 + Math.sin(cycle * Math.PI) * 0.14) * (i % 2 === 0 ? 1 : 0.82);
      sprite.scale.set(sc, sc, 1);
      sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.92;
    }

    // 5. Soft golden arrival shimmer rings during entry / replay (fades cleanly to 0)
    const shimmerT = shimmerTimerRef.current;
    const showShimmer = shimmerT < 1.95;
    const ringProgress = Math.min(1, shimmerT / 1.9);
    const ringOpacity = Math.sin(ringProgress * Math.PI) * 0.65 * (showShimmer ? 1 : 0);
    const ringScale = 0.6 + ringProgress * 1.45;
    if (leoRingRef.current) {
      leoRingRef.current.position.set(-halfSpanRef.current, 0.02, 0);
      leoRingRef.current.scale.setScalar(ringScale);
      (leoRingRef.current.material as THREE.MeshBasicMaterial).opacity = ringOpacity;
      leoRingRef.current.visible = showShimmer;
    }
    if (mayaRingRef.current) {
      mayaRingRef.current.position.set(halfSpanRef.current, 0.02, 0);
      mayaRingRef.current.scale.setScalar(ringScale);
      (mayaRingRef.current.material as THREE.MeshBasicMaterial).opacity = ringOpacity;
      mayaRingRef.current.visible = showShimmer;
    }

    // 6. Pin contact shadows cleanly under each character's local feet
    if (leoShadowRef.current) {
      leoShadowRef.current.position.set(-halfSpanRef.current, 0.015, 0);
    }
    if (mayaShadowRef.current) {
      mayaShadowRef.current.position.set(halfSpanRef.current, 0.015, 0);
    }

    // 7. Gentle staggered eye blinking for animated-film liveliness
    const updateBlink = (rig: CharacterRig, key: 'leo' | 'maya') => {
      blinkTimerRef.current[key] -= delta;
      const bt = blinkTimerRef.current[key];
      let scaleY = 1;
      if (isHugging || isSleeping) {
        // Sweet happy closed eyes while hugging or sleeping together
        scaleY = 0.14;
      } else if (bt <= 0 && bt > -0.14) {
        const phase = Math.abs(bt + 0.07) / 0.07;
        scaleY = 0.12 + phase * 0.88;
      } else if (bt <= -0.14) {
        blinkTimerRef.current[key] = key === 'leo' ? 3.8 : 4.4;
      }
      for (let i = 0; i < rig.eyes.length; i++) {
        rig.eyes[i].scale.y = scaleY;
      }
    };
    updateBlink(actors.leoRig, 'leo');
    updateBlink(actors.mayaRig, 'maya');

    // 8. Step skeletal AnimationMixers synchronously
    actors.leoMixer.update(delta);
    actors.mayaMixer.update(delta);
  });

  return (
    <group
      ref={coupleGroupRef}
      name="plaza-characters"
      position={[COUPLE_START_X, PLAZA_FLOOR_Y, COUPLE_START_Z]}
      visible={isActive}
    >
      {/* Articulated rigged hand-in-hand couple */}
      <primitive object={actors.leoRig.root} />
      <primitive object={actors.mayaRig.root} />

      {/* Grounded radial contact shadows tracking spacing */}
      <mesh
        ref={leoShadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-HOLD_HANDS_HALF_SPAN, 0.015, 0]}
      >
        <planeGeometry args={[1.22, 1.22]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
      </mesh>
      <mesh
        ref={mayaShadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[HOLD_HANDS_HALF_SPAN, 0.015, 0]}
      >
        <planeGeometry args={[1.18, 1.18]} />
        <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
      </mesh>

      {/* Cozy rising heart sprites while hugging */}
      {Array.from({ length: HEART_COUNT }).map((_, i) => (
        <sprite
          key={i}
          ref={(el) => {
            heartsRef.current[i] = el;
          }}
          visible={false}
          material={heartMat}
          renderOrder={10}
        />
      ))}

      {/* Subtle golden arrival shimmer rings fading out on entry or replay */}
      <mesh ref={leoRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.42, 0.56, 32]} />
        <meshBasicMaterial
          color="#f7da92"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={mayaRingRef} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.42, 0.56, 32]} />
        <meshBasicMaterial
          color="#b79cff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Soft traveling front fill + cool rim lights keeping chibi faces warm everywhere on the island */}
      <pointLight position={[0.35, 2.35, 4.1]} color="#ffe9c8" intensity={9.5} distance={11} decay={2} />
      <pointLight position={[0, 2.6, -2.5]} color="#b4a2ff" intensity={5.2} distance={9} decay={2} />
    </group>
  );
}

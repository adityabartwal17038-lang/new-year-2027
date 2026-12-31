import { useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DOCK_ANGLE, islandRadiusAt } from '@/src/scene/island/terrainMath';

export interface CruiseDeckPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  /** Live ship center position (used by camera rig to track the ship smoothly) */
  shipX: number;
  shipY: number;
  shipZ: number;
  isSailing: boolean;
}

interface LuxuryCruiseShipProps {
  /** True when the couple has boarded the cruise to sail a full round around the island */
  isSailing: boolean;
  /** Live mutable ref giving PlazaCharacters & CameraRig the exact moving bow deck pose */
  deckPoseRef: RefObject<CruiseDeckPose>;
}

const SAIL_SPEED_RAD_PER_SEC = (Math.PI * 2) / 36; // Graceful 36-second 360° island cruise
const BASE_SAIL_RADIUS = 54.5;
const DECK_LOCAL_X = 4.18;
const DECK_LOCAL_Y = 3.16;

function normalizeAngleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Multi-deck illuminated midnight Luxury Cruise Ship:
 * - Gracefully docked beside the SE harbor pier while exploring on foot
 * - When boarded, Leo & Maya stand hand-in-hand on the open golden bow deck
 *   as the ship sails smoothly around the entire 360° perimeter of the island!
 */
export function LuxuryCruiseShip({ isSailing, deckPoseRef }: LuxuryCruiseShipProps) {
  const shipRef = useRef<THREE.Group | null>(null);
  const wakeRef = useRef<THREE.Mesh | null>(null);

  const dockPose = useMemo(() => {
    const shoreR = islandRadiusAt(DOCK_ANGLE) - 1.6;
    const dockTipR = shoreR + 9.2;
    const perpX = -Math.sin(DOCK_ANGLE) * 3.8;
    const perpZ = Math.cos(DOCK_ANGLE) * 3.8;
    const x = Math.cos(DOCK_ANGLE) * dockTipR + perpX;
    const z = Math.sin(DOCK_ANGLE) * dockTipR + perpZ;
    return {
      x,
      z,
      angle: Math.atan2(z, x),
      radius: Math.hypot(x, z),
      rotY: -DOCK_ANGLE,
    };
  }, []);

  const sailAngleRef = useRef(dockPose.angle);
  const sailBlendRef = useRef(0);
  const currentPosRef = useRef({ x: dockPose.x, y: 0.05, z: dockPose.z, rotY: dockPose.rotY });

  useFrame((state, rawDelta) => {
    if (!shipRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    const targetBlend = isSailing ? 1 : 0;
    sailBlendRef.current = THREE.MathUtils.lerp(
      sailBlendRef.current,
      targetBlend,
      Math.min(1, delta * (isSailing ? 1.4 : 2.2)),
    );

    if (isSailing) {
      sailAngleRef.current += SAIL_SPEED_RAD_PER_SEC * delta;
      const theta = sailAngleRef.current;
      // Smoothly expand from dock radius out to safe clear-water ring around the entire island
      const r = THREE.MathUtils.lerp(dockPose.radius, BASE_SAIL_RADIUS, sailBlendRef.current);
      const targetX = Math.cos(theta) * r;
      const targetZ = Math.sin(theta) * r;

      // Forward tangent direction as theta increases counter-clockwise around the island
      const vx = -Math.sin(theta);
      const vz = Math.cos(theta);
      const tangentRotY = Math.atan2(-vz, vx);

      currentPosRef.current.x = THREE.MathUtils.lerp(
        currentPosRef.current.x,
        targetX,
        Math.min(1, delta * 3.5),
      );
      currentPosRef.current.z = THREE.MathUtils.lerp(
        currentPosRef.current.z,
        targetZ,
        Math.min(1, delta * 3.5),
      );
      const rotDiff = normalizeAngleDiff(tangentRotY, currentPosRef.current.rotY);
      currentPosRef.current.rotY += rotDiff * Math.min(1, delta * 2.2);
    } else {
      // Smoothly glide back home to the harbor pier when disembarking
      sailAngleRef.current = dockPose.angle;
      currentPosRef.current.x = THREE.MathUtils.lerp(
        currentPosRef.current.x,
        dockPose.x,
        Math.min(1, delta * 2.5),
      );
      currentPosRef.current.z = THREE.MathUtils.lerp(
        currentPosRef.current.z,
        dockPose.z,
        Math.min(1, delta * 2.5),
      );
      const rotDiff = normalizeAngleDiff(dockPose.rotY, currentPosRef.current.rotY);
      currentPosRef.current.rotY += rotDiff * Math.min(1, delta * 2.5);
    }

    const bobAmp = isSailing ? 0.16 : 0.12;
    const shipY = 0.05 + Math.sin(t * 0.85) * bobAmp;
    currentPosRef.current.y = shipY;

    const { x: sx, z: sz, rotY } = currentPosRef.current;
    shipRef.current.position.set(sx, shipY, sz);
    shipRef.current.rotation.y = rotY;
    shipRef.current.rotation.z = Math.sin(t * 0.65) * (isSailing ? 0.022 : 0.015);
    shipRef.current.rotation.x = Math.cos(t * 0.52) * 0.012;

    if (wakeRef.current) {
      const wMat = wakeRef.current.material as THREE.MeshBasicMaterial;
      wMat.opacity = sailBlendRef.current * (0.28 + Math.sin(t * 4.5) * 0.08);
      wakeRef.current.scale.x = 0.85 + Math.sin(t * 3.2) * 0.12;
    }

    // Export exact world-space bow observation deck pose for Leo & Maya
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    deckPoseRef.current.x = sx + DECK_LOCAL_X * cosR;
    deckPoseRef.current.y = shipY + DECK_LOCAL_Y;
    deckPoseRef.current.z = sz - DECK_LOCAL_X * sinR;
    deckPoseRef.current.rotY = rotY;
    deckPoseRef.current.shipX = sx;
    deckPoseRef.current.shipY = shipY;
    deckPoseRef.current.shipZ = sz;
    deckPoseRef.current.isSailing = isSailing;
  });

  return (
    <group
      ref={shipRef}
      name="luxury-cruise-ship"
      position={[dockPose.x, 0.05, dockPose.z]}
      rotation={[0, dockPose.rotY, 0]}
    >
      {/* Sleek deep-navy lower hull */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[12.8, 1.45, 3.6]} />
        <meshStandardMaterial color="#181f42" roughness={0.42} metalness={0.38} />
      </mesh>
      {/* Tapered bow */}
      <mesh position={[7.0, 0.52, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[2.55, 1.48, 2.55]} />
        <meshStandardMaterial color="#1d2652" roughness={0.4} metalness={0.42} />
      </mesh>
      {/* Golden waterline stripe */}
      <mesh position={[0.2, 0.92, 0]}>
        <boxGeometry args={[13.2, 0.14, 3.68]} />
        <meshStandardMaterial color="#e0b861" roughness={0.3} metalness={0.85} />
      </mesh>

      {/* Main white passenger deck */}
      <mesh position={[-0.3, 1.65, 0]}>
        <boxGeometry args={[10.8, 1.15, 3.15]} />
        <meshStandardMaterial color="#e6e4f2" roughness={0.5} metalness={0.18} />
      </mesh>
      {/* Upper observation deck extended slightly forward as open panoramic balcony */}
      <mesh position={[0.2, 2.68, 0]}>
        <boxGeometry args={[9.6, 0.96, 2.75]} />
        <meshStandardMaterial color="#f0eef8" roughness={0.45} metalness={0.2} />
      </mesh>
      {/* Golden railings around the open bow deck where Leo & Maya stand */}
      <mesh position={[4.95, 3.44, 0]}>
        <boxGeometry args={[0.08, 0.08, 2.7]} />
        <meshStandardMaterial color="#f0c869" metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[4.15, 3.44, 1.32]}>
        <boxGeometry args={[1.65, 0.08, 0.08]} />
        <meshStandardMaterial color="#f0c869" metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[4.15, 3.44, -1.32]}>
        <boxGeometry args={[1.65, 0.08, 0.08]} />
        <meshStandardMaterial color="#f0c869" metalness={0.86} roughness={0.26} />
      </mesh>
      {/* Soft warm deck beacon lights beside couple */}
      {[-1.25, 1.25].map((lz) => (
        <mesh key={lz} position={[4.9, 3.55, lz]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshBasicMaterial color="#ffe8a8" toneMapped={false} />
        </mesh>
      ))}

      {/* Bridge & rooftop skylight lounge */}
      <mesh position={[1.1, 3.52, 0]}>
        <boxGeometry args={[3.4, 0.78, 2.25]} />
        <meshStandardMaterial color="#f6f4ff" roughness={0.4} metalness={0.25} />
      </mesh>

      {/* Twin signature glowing midnight-gold cruise funnels */}
      {[-2.4, -0.85].map((fx) => (
        <group key={fx} position={[fx, 3.65, 0]}>
          <mesh>
            <cylinderGeometry args={[0.42, 0.54, 1.35, 12]} />
            <meshStandardMaterial color="#2a1d54" roughness={0.38} metalness={0.48} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.45, 0.45, 0.24, 12]} />
            <meshStandardMaterial color="#f0c869" emissive="#d8a241" emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}

      {/* Rows of warm glowing cabin windows along both sides */}
      {[-1.6, 1.6].map((zOff) =>
        Array.from({ length: 8 }).map((_, i) => {
          const x = -4.2 + i * 1.12;
          return (
            <group key={`${zOff}-${i}`}>
              <mesh position={[x, 1.66, zOff]}>
                <boxGeometry args={[0.62, 0.4, 0.08]} />
                <meshBasicMaterial color="#ffe5a3" toneMapped={false} />
              </mesh>
              {i < 6 && (
                <mesh position={[x + 0.55, 2.68, zOff * 0.88]}>
                  <boxGeometry args={[0.56, 0.34, 0.08]} />
                  <meshBasicMaterial color="#ffdf94" toneMapped={false} />
                </mesh>
              )}
            </group>
          );
        }),
      )}

      {/* Upper promenade deck neon string strip */}
      <mesh position={[0.1, 3.22, 1.38]}>
        <boxGeometry args={[9.4, 0.08, 0.08]} />
        <meshBasicMaterial color="#8ae0ff" toneMapped={false} />
      </mesh>
      <mesh position={[0.1, 3.22, -1.38]}>
        <boxGeometry args={[9.4, 0.08, 0.08]} />
        <meshBasicMaterial color="#8ae0ff" toneMapped={false} />
      </mesh>

      {/* Luminous ocean wake ribbon trailing behind stern while sailing */}
      <mesh
        ref={wakeRef}
        position={[-11.8, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[12.5, 3.2]} />
        <meshBasicMaterial
          color="#a8e6ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Warm cruise reflection across the bay water & soft bow spotlight for Leo & Maya */}
      <pointLight position={[0, 2.8, 3.2]} color="#ffe09e" intensity={14} distance={18} decay={2} />
      <pointLight position={[0, 2.8, -3.2]} color="#8fd8ff" intensity={10} distance={16} decay={2} />
      <pointLight position={[4.5, 4.8, 0]} color="#fff0c8" intensity={12} distance={10} decay={2} />
    </group>
  );
}

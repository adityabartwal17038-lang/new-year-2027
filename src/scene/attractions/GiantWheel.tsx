import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS } from '@/src/config/attractions';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';

interface GiantWheelProps {
  /** True while Leo & Maya are riding inside the glowing Ferris wheel cabin */
  isRiding: boolean;
  /** Mutable world seat position updated every frame so PlazaCharacters locks inside Cabin #0 */
  seatWorldPosRef: RefObject<THREE.Vector3>;
}

const WHEEL_RADIUS = 8.0;
const HUB_HEIGHT = 10.2;
const CABIN_COUNT = 8;

const _localSeat = new THREE.Vector3();

/**
 * Towering enlarged illuminated Giant Ferris Wheel Swing overlooking the island.
 * When the couple sits inside Cabin #0, the wheel turns smoothly and exposes
 * the cabin's live world position while celebratory crackers burst overhead!
 */
export function GiantWheel({ isRiding, seatWorldPosRef }: GiantWheelProps) {
  const def = ISLAND_ATTRACTIONS.wheel;
  const groundY = useMemo(() => terrainHeightAt(def.x, def.z), [def.x, def.z]);

  const rotorRef = useRef<THREE.Group | null>(null);
  const cabinRefs = useRef<(THREE.Group | null)[]>([]);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const angleRef = useRef(0);

  const cabinAngles = useMemo(
    () => Array.from({ length: CABIN_COUNT }, (_, i) => (i / CABIN_COUNT) * Math.PI * 2),
    [],
  );

  // Stop spinning gently if exiting near the ground or rotate steadily while riding
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speed = isRiding ? 0.38 : 0.16;
    angleRef.current += speed * dt;

    if (rotorRef.current) {
      rotorRef.current.rotation.z = angleRef.current;
    }

    // Keep all gondolas upright horizontally as the wheel turns
    for (let i = 0; i < cabinRefs.current.length; i++) {
      const cabin = cabinRefs.current[i];
      if (!cabin) continue;
      cabin.rotation.z = -angleRef.current;
    }

    // Export Cabin #0 seat world coordinates so Leo & Maya sit flush inside
    const primaryCabin = cabinRefs.current[0];
    if (primaryCabin && seatWorldPosRef.current) {
      primaryCabin.updateWorldMatrix(true, false);
      _localSeat.set(0, -0.72, 0);
      primaryCabin.localToWorld(_localSeat);
      seatWorldPosRef.current.copy(_localSeat);
    }

    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isRiding
        ? 0.78 + Math.sin(state.clock.elapsedTime * 4.5) * 0.14
        : 0.36 + Math.sin(state.clock.elapsedTime * 2.0) * 0.08;
    }
  });

  useEffect(() => {
    // Initialize seat position cleanly on mount
    if (seatWorldPosRef.current) {
      seatWorldPosRef.current.set(def.x, groundY + 1.4, def.z);
    }
  }, [def.x, def.z, groundY, seatWorldPosRef]);

  return (
    <group
      name="giant-ferris-wheel"
      position={[def.x, groundY, def.z]}
      rotation={[0, def.rotationY, 0]}
    >
      {/* Enlarged ground boarding deck platform */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[4.95, 5.35, 0.18, 42]} />
        <meshStandardMaterial color="#2f235a" roughness={0.6} metalness={0.22} />
      </mesh>

      {/* Proximity glow ring */}
      <mesh ref={ringRef} position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.62, 4.88, 56]} />
        <meshBasicMaterial
          color="#ffe08a"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Sturdy towering twin A-frame support legs */}
      {[-1.58, 1.58].map((zOff) => (
        <group key={zOff} position={[0, 0, zOff]}>
          <mesh position={[-2.9, HUB_HEIGHT * 0.5, 0]} rotation={[0, 0, -0.28]}>
            <boxGeometry args={[0.42, HUB_HEIGHT * 1.1, 0.42]} />
            <meshStandardMaterial color="#4c3e7d" roughness={0.42} metalness={0.68} />
          </mesh>
          <mesh position={[2.9, HUB_HEIGHT * 0.5, 0]} rotation={[0, 0, 0.28]}>
            <boxGeometry args={[0.42, HUB_HEIGHT * 1.1, 0.42]} />
            <meshStandardMaterial color="#4c3e7d" roughness={0.42} metalness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Central glowing hub axle */}
      <mesh position={[0, HUB_HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.82, 0.82, 3.6, 18]} />
        <meshStandardMaterial color="#e0b862" roughness={0.3} metalness={0.86} />
      </mesh>

      {/* Rotating illuminated Giant Ferris wheel rotor */}
      <group ref={rotorRef} position={[0, HUB_HEIGHT, 0]}>
        {/* Outer dual glowing neon rims */}
        {[-1.08, 1.08].map((zOff, idx) => (
          <group key={zOff} position={[0, 0, zOff]}>
            <mesh>
              <torusGeometry args={[WHEEL_RADIUS, 0.19, 14, 60]} />
              <meshStandardMaterial
                color={idx === 0 ? '#a8b5ff' : '#ff9bd4'}
                emissive={idx === 0 ? '#7998ff' : '#ff62ba'}
                emissiveIntensity={isRiding ? 2.2 : 1.45}
                toneMapped={false}
              />
            </mesh>
            <mesh>
              <torusGeometry args={[WHEEL_RADIUS * 0.62, 0.11, 10, 44]} />
              <meshStandardMaterial
                color="#e5c16a"
                emissive="#c4943a"
                emissiveIntensity={0.45}
                roughness={0.3}
                metalness={0.82}
              />
            </mesh>
          </group>
        ))}

        {/* Radial spokes & illuminated starlight rim bulbs */}
        {cabinAngles.map((a, idx) => (
          <group key={idx} rotation={[0, 0, a]}>
            {[-1.08, 1.08].map((zOff) => (
              <mesh key={zOff} position={[0, WHEEL_RADIUS * 0.5, zOff]}>
                <boxGeometry args={[0.12, WHEEL_RADIUS, 0.12]} />
                <meshStandardMaterial color="#dfd6fa" roughness={0.38} metalness={0.72} />
              </mesh>
            ))}
            {/* Rim cross-bar */}
            <mesh position={[0, WHEEL_RADIUS, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 2.28, 8]} />
              <meshStandardMaterial color="#f5d582" roughness={0.3} metalness={0.85} />
            </mesh>
            {/* Glowing rim bulb */}
            <mesh position={[0, WHEEL_RADIUS, 1.24]}>
              <sphereGeometry args={[0.2, 10, 10]} />
              <meshStandardMaterial
                color="#fff6d4"
                emissive={idx % 2 === 0 ? '#ffe082' : '#ff8ec8'}
                emissiveIntensity={2.3}
                toneMapped={false}
              />
            </mesh>

            {/* Self-leveling roomier gondola cabin swing */}
            <group
              ref={(el) => {
                cabinRefs.current[idx] = el;
              }}
              position={[0, WHEEL_RADIUS, 0]}
            >
              {/* Swing hanger rods */}
              <mesh position={[0, -0.45, -0.78]}>
                <boxGeometry args={[0.075, 0.92, 0.075]} />
                <meshStandardMaterial color="#d8b262" metalness={0.82} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.45, 0.78]}>
                <boxGeometry args={[0.075, 0.92, 0.075]} />
                <meshStandardMaterial color="#d8b262" metalness={0.82} roughness={0.3} />
              </mesh>
              {/* Gondola cabin floor + cozy bench walls */}
              <mesh position={[0, -0.96, 0]}>
                <boxGeometry args={[1.82, 0.18, 1.56]} />
                <meshStandardMaterial color="#422872" roughness={0.5} metalness={0.35} />
              </mesh>
              <mesh position={[0, -0.66, -0.68]}>
                <boxGeometry args={[1.82, 0.56, 0.12]} />
                <meshStandardMaterial
                  color={idx === 0 ? '#ff7ab8' : '#7b68ff'}
                  emissive={idx === 0 ? '#ff4f9e' : '#5844d8'}
                  emissiveIntensity={idx === 0 ? 0.75 : 0.42}
                />
              </mesh>
              <mesh position={[0, -0.66, 0.68]}>
                <boxGeometry args={[1.82, 0.56, 0.12]} />
                <meshStandardMaterial
                  color={idx === 0 ? '#ff7ab8' : '#7b68ff'}
                  emissive={idx === 0 ? '#ff4f9e' : '#5844d8'}
                  emissiveIntensity={idx === 0 ? 0.75 : 0.42}
                />
              </mesh>
              {/* Canopy top */}
              <mesh position={[0, 0.08, 0]}>
                <boxGeometry args={[1.88, 0.12, 1.62]} />
                <meshStandardMaterial color="#f0c869" roughness={0.32} metalness={0.78} />
              </mesh>
              {/* Warm cabin spotlight */}
              {idx === 0 && (
                <pointLight
                  position={[0, -0.25, 0]}
                  color="#ffe4ad"
                  intensity={isRiding ? 14 : 6}
                  distance={8}
                  decay={2}
                />
              )}
            </group>
          </group>
        ))}
      </group>

      {/* Wheel base illumination */}
      <pointLight position={[0, 8.2, 6.2]} color="#ffc8ef" intensity={16} distance={24} decay={2} />
    </group>
  );
}

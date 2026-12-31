import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS } from '@/src/config/attractions';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';
import { createGlowSpriteTexture } from '@/src/scene/island/textures';

interface BonfireAreaProps {
  /** True when the couple is sitting warmly around the bonfire */
  isActive: boolean;
}

const EMBER_COUNT = 18;

/**
 * Cozy SW Bonfire Place with carved stone fire ring, crossed firewood logs,
 * layered flickering animated flames, rising glowing embers, warm hearth light,
 * and wooden log benches framing the circle.
 */
export function BonfireArea({ isActive }: BonfireAreaProps) {
  const def = ISLAND_ATTRACTIONS.bonfire;
  const groundY = useMemo(() => terrainHeightAt(def.x, def.z), [def.x, def.z]);
  const glowTex = useMemo(() => createGlowSpriteTexture(), []);

  const flameRefs = useRef<(THREE.Mesh | null)[]>([]);
  const emberRefs = useRef<(THREE.Mesh | null)[]>([]);
  const lightRef = useRef<THREE.PointLight | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);

  const stones = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return {
          x: Math.cos(a) * 0.92,
          z: Math.sin(a) * 0.92,
          rotY: a + 0.3,
          sx: 0.24 + (i % 3) * 0.04,
          sy: 0.17 + (i % 2) * 0.05,
        };
      }),
    [],
  );

  useEffect(() => {
    return () => {
      glowTex.dispose();
    };
  }, [glowTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const boost = isActive ? 1.25 : 1.0;

    for (let i = 0; i < flameRefs.current.length; i++) {
      const f = flameRefs.current[i];
      if (!f) continue;
      const flicker = Math.sin(t * (7.2 + i * 1.9) + i * 2.1) * 0.16;
      const stretch = 0.88 + Math.cos(t * (6.1 + i * 1.3) + i) * 0.22;
      f.scale.set((0.92 + flicker * 0.6) * boost, stretch * boost, (0.92 + flicker * 0.6) * boost);
      f.rotation.y = t * (i % 2 === 0 ? 1.1 : -0.9) + i;
    }

    for (let i = 0; i < EMBER_COUNT; i++) {
      const e = emberRefs.current[i];
      if (!e) continue;
      const cycle = (t * (0.42 + (i % 4) * 0.08) + i / EMBER_COUNT) % 1;
      const angle = i * 2.399 + t * 0.7;
      const radius = 0.12 + cycle * 0.52;
      e.position.set(Math.cos(angle) * radius, 0.45 + cycle * 2.6, Math.sin(angle) * radius);
      const s = (1 - cycle) * 0.055;
      e.scale.setScalar(Math.max(0.001, s));
    }

    if (lightRef.current) {
      lightRef.current.intensity =
        (isActive ? 18 : 13) + Math.sin(t * 9.5) * 1.8 + Math.cos(t * 14.3) * 1.1;
    }

    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isActive ? 0.62 + Math.sin(t * 3.0) * 0.12 : 0.34 + Math.sin(t * 2.0) * 0.08;
    }
  });

  return (
    <group name="bonfire-place" position={[def.x, groundY, def.z]} rotation={[0, def.rotationY, 0]}>
      {/* Soft warm rose-pink glow hearth clearing under the bonfire */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[3.05, 32]} />
        <meshStandardMaterial color="#8d5672" roughness={0.94} metalness={0.02} />
      </mesh>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.8, 32]} />
        <meshBasicMaterial
          color="#ff8cc2"
          transparent
          opacity={0.28}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Subtle golden-pink ground proximity ring */}
      <mesh ref={ringRef} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.82, 2.98, 48]} />
        <meshBasicMaterial
          color="#ffaa5c"
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Stone fire pit ring */}
      {stones.map((s, idx) => (
        <mesh key={idx} position={[s.x, 0.1, s.z]} rotation={[0.1, s.rotY, 0]} scale={[s.sx, s.sy, 0.22]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#5b5369' : '#4a435a'} roughness={0.88} />
        </mesh>
      ))}

      {/* Glowing charcoal ash bed */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.72, 0.84, 0.1, 16]} />
        <meshStandardMaterial color="#2b1615" emissive="#ff5c1c" emissiveIntensity={1.1} roughness={0.9} />
      </mesh>

      {/* Crossed wooden logs */}
      {[0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI * 0.16, Math.PI * 0.84].map((rot, idx) => (
        <mesh
          key={idx}
          position={[Math.cos(rot) * 0.2, 0.26, Math.sin(rot) * 0.2]}
          rotation={[0.72, rot, 0]}
        >
          <cylinderGeometry args={[0.075, 0.095, 1.05, 7]} />
          <meshStandardMaterial color="#4e3026" roughness={0.92} />
        </mesh>
      ))}

      {/* Layered animated flame tongues */}
      <mesh ref={(el) => { flameRefs.current[0] = el; }} position={[0, 0.62, 0]}>
        <coneGeometry args={[0.42, 1.15, 7]} />
        <meshBasicMaterial color="#ff6a24" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={(el) => { flameRefs.current[1] = el; }} position={[0.08, 0.56, -0.04]}>
        <coneGeometry args={[0.3, 0.92, 6]} />
        <meshBasicMaterial color="#ffaa3c" transparent opacity={0.92} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={(el) => { flameRefs.current[2] = el; }} position={[-0.07, 0.5, 0.06]}>
        <coneGeometry args={[0.2, 0.68, 6]} />
        <meshBasicMaterial color="#fff1a6" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Soft additive fire aura */}
      <sprite position={[0, 0.72, 0]} scale={[3.4, 3.4, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#ff9442"
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Rising glowing embers */}
      {Array.from({ length: EMBER_COUNT }).map((_, i) => (
        <mesh key={i} ref={(el) => { emberRefs.current[i] = el; }}>
          <sphereGeometry args={[1, 6, 6]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#ffd87a' : '#ff7b36'} toneMapped={false} />
        </mesh>
      ))}

      {/* Curved timber seating logs around the bonfire circle */}
      {[0.0, 2.09, -2.09].map((angle, idx) => {
        const bx = Math.sin(angle) * 2.18;
        const bz = Math.cos(angle) * 2.18;
        return (
          <group key={idx} position={[bx, 0, bz]} rotation={[0, angle, 0]}>
            <mesh position={[0, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.21, 0.22, 1.85, 9]} />
              <meshStandardMaterial color="#5d3f34" roughness={0.86} />
            </mesh>
            <mesh position={[-0.72, 0.14, 0]}>
              <boxGeometry args={[0.18, 0.28, 0.34]} />
              <meshStandardMaterial color="#3c2620" roughness={0.9} />
            </mesh>
            <mesh position={[0.72, 0.14, 0]}>
              <boxGeometry args={[0.18, 0.28, 0.34]} />
              <meshStandardMaterial color="#3c2620" roughness={0.9} />
            </mesh>
          </group>
        );
      })}

      {/* Flickering warm hearth illumination */}
      <pointLight ref={lightRef} position={[0, 1.35, 0]} color="#ff9d4a" intensity={13} distance={14} decay={2} />
    </group>
  );
}

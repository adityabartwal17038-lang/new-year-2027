import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MOON_WORLD_POSITION } from './Ocean';
import { createGlowSpriteTexture, createMoonTexture } from './textures';

interface CloudClusterDef {
  position: [number, number, number];
  scale: number;
  speed: number;
  seed: number;
  tint: string;
}

const CLOUD_CLUSTERS: CloudClusterDef[] = [
  { position: [-42, 22, -62], scale: 1.55, speed: 0.32, seed: 1.1, tint: '#383068' },
  { position: [24, 24, -68], scale: 1.75, speed: 0.24, seed: 2.3, tint: '#312b5e' },
  { position: [-18, 17, -56], scale: 1.1, speed: 0.38, seed: 3.7, tint: '#463875' },
  { position: [44, 19, -52], scale: 1.35, speed: 0.28, seed: 4.5, tint: '#2e2958' },
  { position: [-54, 20, -34], scale: 1.25, speed: 0.22, seed: 5.2, tint: '#2a2452' },
  { position: [4, 30, -82], scale: 2.0, speed: 0.18, seed: 6.4, tint: '#352f64' },
  { position: [56, 26, -18], scale: 1.4, speed: 0.2, seed: 7.8, tint: '#26214c' },
  { position: [-48, 25, 10], scale: 1.2, speed: 0.21, seed: 8.6, tint: '#241e47' },
];

const PUFF_OFFSETS: [number, number, number, number][] = [
  [0, 0.2, 0, 2.9],
  [-2.6, -0.25, 0.4, 2.2],
  [2.7, -0.15, -0.25, 2.35],
  [-1.2, 0.85, -0.45, 2.0],
  [1.45, 0.72, 0.5, 1.9],
  [-4.4, -0.55, 0.1, 1.45],
  [4.6, -0.48, 0.15, 1.55],
];

export function MoonAndClouds() {
  const cloudGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const baseCloudX = useMemo(() => CLOUD_CLUSTERS.map((c) => c.position[0]), []);

  const moonTexture = useMemo(() => createMoonTexture(), []);
  const glowTexture = useMemo(() => createGlowSpriteTexture(), []);
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(1, 2), []);

  const cloudMaterials = useMemo(
    () =>
      CLOUD_CLUSTERS.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: c.tint,
            emissive: '#352d70',
            emissiveIntensity: 0.35,
            roughness: 0.96,
            metalness: 0,
            transparent: true,
            opacity: 0.62,
            depthWrite: false,
          }),
      ),
    [],
  );

  useEffect(() => {
    return () => {
      moonTexture.dispose();
      glowTexture.dispose();
      puffGeo.dispose();
      cloudMaterials.forEach((m) => m.dispose());
    };
  }, [moonTexture, glowTexture, puffGeo, cloudMaterials]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < CLOUD_CLUSTERS.length; i++) {
      const group = cloudGroupRefs.current[i];
      if (!group) continue;
      const cfg = CLOUD_CLUSTERS[i];
      const drift = Math.sin(t * 0.045 * cfg.speed + cfg.seed) * 6.5;
      group.position.x = baseCloudX[i] + drift;
      group.position.y = cfg.position[1] + Math.sin(t * 0.18 + cfg.seed) * 0.35;
    }
  });

  return (
    <group name="moon-and-clouds">
      {/* Large luminous midnight moon */}
      <group position={MOON_WORLD_POSITION}>
        <mesh name="luminous-moon">
          <sphereGeometry args={[7.4, 48, 36]} />
          <meshBasicMaterial map={moonTexture} fog={false} />
        </mesh>

        {/* Inner crisp silver-blue corona */}
        <sprite scale={[24, 24, 1]} renderOrder={-2}>
          <spriteMaterial
            map={glowTexture}
            color="#d8e0ff"
            transparent
            opacity={0.55}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>

        {/* Wide atmospheric violet-indigo halo */}
        <sprite scale={[48, 48, 1]} renderOrder={-3}>
          <spriteMaterial
            map={glowTexture}
            color="#7d6bff"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </sprite>
      </group>

      {/* Soft drifting atmospheric cloud banks */}
      {CLOUD_CLUSTERS.map((cluster, idx) => (
        <group
          key={idx}
          ref={(el) => {
            cloudGroupRefs.current[idx] = el;
          }}
          position={cluster.position}
          scale={[cluster.scale * 1.45, cluster.scale * 0.58, cluster.scale * 0.92]}
        >
          {PUFF_OFFSETS.map(([px, py, pz, ps], pIdx) => (
            <mesh
              key={pIdx}
              geometry={puffGeo}
              material={cloudMaterials[idx]}
              position={[px, py, pz]}
              scale={ps}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

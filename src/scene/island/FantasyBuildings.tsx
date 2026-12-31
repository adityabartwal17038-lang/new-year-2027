import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_SITES, terrainHeightAt } from './terrainMath';
import { createGlowSpriteTexture } from './textures';

/** Shared cohesive PBR material palette across all fantasy island buildings */
function useBuildingMaterials() {
  const mats = useMemo(
    () => ({
      plaster: new THREE.MeshStandardMaterial({
        color: '#9c92ad',
        roughness: 0.84,
        metalness: 0.04,
      }),
      plasterWarm: new THREE.MeshStandardMaterial({
        color: '#b3a3ad',
        roughness: 0.82,
        metalness: 0.04,
      }),
      stoneDark: new THREE.MeshStandardMaterial({
        color: '#342f52',
        roughness: 0.86,
        metalness: 0.1,
      }),
      timber: new THREE.MeshStandardMaterial({
        color: '#423047',
        roughness: 0.8,
        metalness: 0.05,
      }),
      roofIndigo: new THREE.MeshStandardMaterial({
        color: '#2b2556',
        roughness: 0.62,
        metalness: 0.18,
      }),
      roofPlum: new THREE.MeshStandardMaterial({
        color: '#422658',
        roughness: 0.6,
        metalness: 0.16,
      }),
      roofTeal: new THREE.MeshStandardMaterial({
        color: '#1e3a59',
        roughness: 0.56,
        metalness: 0.2,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: '#d4aa5a',
        roughness: 0.34,
        metalness: 0.85,
      }),
      windowWarm: new THREE.MeshStandardMaterial({
        color: '#fff1c9',
        emissive: '#ffbe55',
        emissiveIntensity: 2.0,
        roughness: 0.2,
        toneMapped: false,
      }),
      windowViolet: new THREE.MeshStandardMaterial({
        color: '#efe7ff',
        emissive: '#9b7aff',
        emissiveIntensity: 1.5,
        roughness: 0.22,
        toneMapped: false,
      }),
      domeGlass: new THREE.MeshStandardMaterial({
        color: '#8f7fff',
        emissive: '#5d47d9',
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.2,
        transparent: true,
        opacity: 0.72,
      }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  return mats;
}

/** Shared arched glowing window assembly */
function GlowingWindow({
  position,
  rotation = [0, 0, 0],
  scale = 1,
  mats,
  variant = 'warm',
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  mats: ReturnType<typeof useBuildingMaterials>;
  variant?: 'warm' | 'violet';
}) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh material={mats.timber} position={[0, 0, -0.02]}>
        <boxGeometry args={[0.72, 0.92, 0.08]} />
      </mesh>
      <mesh material={variant === 'warm' ? mats.windowWarm : mats.windowViolet} position={[0, 0, 0.03]}>
        <boxGeometry args={[0.56, 0.74, 0.05]} />
      </mesh>
      {/* Mullion cross */}
      <mesh material={mats.timber} position={[0, 0, 0.06]}>
        <boxGeometry args={[0.05, 0.76, 0.04]} />
      </mesh>
      <mesh material={mats.timber} position={[0, 0.06, 0.06]}>
        <boxGeometry args={[0.58, 0.05, 0.04]} />
      </mesh>
      {/* Brass windowsill */}
      <mesh material={mats.brass} position={[0, -0.46, 0.06]}>
        <boxGeometry args={[0.8, 0.08, 0.16]} />
      </mesh>
    </group>
  );
}

/** Hanging eave lantern with soft additive halo */
function EaveLantern({
  position,
  mats,
  glowTex,
  color = '#ffc96d',
}: {
  position: [number, number, number];
  mats: ReturnType<typeof useBuildingMaterials>;
  glowTex: THREE.CanvasTexture;
  color?: string;
}) {
  return (
    <group position={position}>
      <mesh material={mats.brass} position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.32, 6]} />
      </mesh>
      <mesh material={mats.windowWarm}>
        <octahedronGeometry args={[0.14, 0]} />
      </mesh>
      <mesh material={mats.brass} position={[0, 0.12, 0]}>
        <coneGeometry args={[0.14, 0.1, 6]} />
      </mesh>
      <sprite scale={[1.45, 1.45, 1]}>
        <spriteMaterial
          map={glowTex}
          color={color}
          transparent
          opacity={0.52}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
    </group>
  );
}

export function FantasyBuildings() {
  const mats = useBuildingMaterials();
  const glowTex = useMemo(() => createGlowSpriteTexture(), []);
  const vaneRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    return () => {
      glowTex.dispose();
    };
  }, [glowTex]);

  useFrame((_, rawDelta) => {
    if (vaneRef.current) {
      vaneRef.current.rotation.y += Math.min(rawDelta, 0.05) * 0.45;
    }
  });

  const positions = useMemo(
    () =>
      BUILDING_SITES.reduce(
        (acc, site) => {
          acc[site.id] = {
            ...site,
            y: site.targetHeight ?? terrainHeightAt(site.x, site.z),
          };
          return acc;
        },
        {} as Record<string, (typeof BUILDING_SITES)[number] & { y: number }>,
      ),
    [],
  );

  const obs = positions['observatory'];
  const pav = positions['pavilion'];
  const cot = positions['cottage-west'];
  const shr = positions['shrine-east'];
  const har = positions['harbor-house'];

  return (
    <group name="fantasy-buildings">
      {/* 1. MIDNIGHT OBSERVATORY TOWER (North ridge hero silhouette) */}
      <group position={[obs.x, obs.y, obs.z]} rotation={[0, obs.rotationY, 0]}>
        {/* Deep stone plinth */}
        <mesh material={mats.stoneDark} position={[0, -0.5, 0]}>
          <cylinderGeometry args={[2.35, 2.85, 2.4, 12]} />
        </mesh>
        {/* Main tapered tower shaft */}
        <mesh material={mats.plaster} position={[0, 3.0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.55, 2.05, 5.2, 12]} />
        </mesh>
        {/* Decorative stone mid-band & upper cornice */}
        <mesh material={mats.stoneDark} position={[0, 2.6, 0]}>
          <cylinderGeometry args={[1.92, 1.98, 0.28, 12]} />
        </mesh>
        <mesh material={mats.stoneDark} position={[0, 5.65, 0]}>
          <cylinderGeometry args={[2.18, 1.65, 0.55, 12]} />
        </mesh>
        {/* Brass wrap-around observatory balcony ring */}
        <mesh material={mats.brass} position={[0, 6.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.1, 0.06, 8, 24]} />
        </mesh>
        {/* Upper cylindrical lantern room */}
        <mesh material={mats.plasterWarm} position={[0, 6.65, 0]}>
          <cylinderGeometry args={[1.38, 1.48, 1.5, 12]} />
        </mesh>
        {/* Tall glowing observatory windows around the upper drum */}
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <GlowingWindow
              key={i}
              position={[Math.sin(a) * 1.42, 6.65, Math.cos(a) * 1.42]}
              rotation={[0, a, 0]}
              scale={0.78}
              mats={mats}
              variant={i % 2 === 0 ? 'warm' : 'violet'}
            />
          );
        })}
        {/* Tall conical indigo shingled spire roof */}
        <mesh material={mats.roofIndigo} position={[0, 9.25, 0]} castShadow>
          <coneGeometry args={[2.05, 4.1, 12]} />
        </mesh>
        {/* Gold eaves trim ring */}
        <mesh material={mats.brass} position={[0, 7.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.0, 0.065, 8, 24]} />
        </mesh>
        {/* Spinning celestial armillary finial at the peak */}
        <group ref={vaneRef} position={[0, 11.75, 0]}>
          <mesh material={mats.brass}>
            <cylinderGeometry args={[0.04, 0.07, 1.15, 8]} />
          </mesh>
          <mesh material={mats.brass} rotation={[0.5, 0, 0.4]}>
            <torusGeometry args={[0.42, 0.035, 8, 24]} />
          </mesh>
          <mesh material={mats.brass} rotation={[-0.4, 0.8, 0.2]}>
            <torusGeometry args={[0.28, 0.03, 8, 20]} />
          </mesh>
          <mesh material={mats.windowWarm}>
            <octahedronGeometry args={[0.13, 0]} />
          </mesh>
        </group>
        {/* Lower entrance & windows */}
        <GlowingWindow position={[0, 3.8, 1.72]} rotation={[-0.08, 0, 0]} scale={0.9} mats={mats} />
        <GlowingWindow position={[-1.55, 2.0, 1.0]} rotation={[0, -0.95, 0]} scale={0.78} mats={mats} />
        <GlowingWindow position={[1.55, 2.0, 1.0]} rotation={[0, 0.95, 0]} scale={0.78} mats={mats} />
        {/* Arched front doorway */}
        <mesh material={mats.timber} position={[0, 1.15, 1.98]}>
          <boxGeometry args={[1.08, 1.5, 0.28]} />
        </mesh>
        <mesh material={mats.roofIndigo} position={[0, 2.05, 2.2]}>
          <boxGeometry args={[1.65, 0.24, 0.9]} />
        </mesh>
        <EaveLantern position={[-0.65, 1.55, 2.48]} mats={mats} glowTex={glowTex} />
        <EaveLantern position={[0.65, 1.55, 2.48]} mats={mats} glowTex={glowTex} />
        {/* Soft architectural warm bounce light */}
        <pointLight position={[0, 2.5, 3.6]} color="#ffc870" intensity={7} distance={14} decay={2} />
      </group>

      {/* 2. STARLIGHT PAVILION / CONSERVATORY GAZEBO (NW terrace) */}
      <group position={[pav.x, pav.y, pav.z]} rotation={[0, pav.rotationY, 0]}>
        <mesh material={mats.stoneDark} position={[0, -0.45, 0]}>
          <cylinderGeometry args={[2.55, 2.95, 1.6, 8]} />
        </mesh>
        <mesh material={mats.plaster} position={[0, 0.35, 0]}>
          <cylinderGeometry args={[2.4, 2.55, 0.22, 8]} />
        </mesh>
        {/* 8 slender gazebo columns */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 2.0, 1.65, Math.sin(a) * 2.0]}>
              <mesh material={mats.plasterWarm}>
                <cylinderGeometry args={[0.1, 0.13, 2.5, 8]} />
              </mesh>
              <mesh material={mats.brass} position={[0, 1.28, 0]}>
                <cylinderGeometry args={[0.16, 0.12, 0.14, 8]} />
              </mesh>
            </group>
          );
        })}
        {/* Upper eaves ring */}
        <mesh material={mats.brass} position={[0, 2.96, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.12, 0.08, 8, 8]} />
        </mesh>
        {/* Luminous translucent violet dome */}
        <mesh material={mats.domeGlass} position={[0, 3.0, 0]}>
          <sphereGeometry args={[2.06, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {/* Golden dome ribs */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            material={mats.brass}
            position={[0, 3.0, 0]}
            rotation={[0, (i / 4) * Math.PI, 0]}
          >
            <torusGeometry args={[2.08, 0.04, 6, 24, Math.PI]} />
          </mesh>
        ))}
        {/* Finial glowing star crystal */}
        <mesh material={mats.windowViolet} position={[0, 5.25, 0]}>
          <octahedronGeometry args={[0.24, 0]} />
        </mesh>
        {/* Central warm lantern pedestal */}
        <mesh material={mats.stoneDark} position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.26, 0.34, 0.85, 6]} />
        </mesh>
        <mesh material={mats.windowWarm} position={[0, 1.48, 0]}>
          <octahedronGeometry args={[0.28, 0]} />
        </mesh>
        <sprite position={[0, 1.48, 0]} scale={[2.8, 2.8, 1]}>
          <spriteMaterial
            map={glowTex}
            color="#a98cff"
            transparent
            opacity={0.48}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <pointLight position={[0, 1.8, 0]} color="#b49aff" intensity={6.5} distance={12} decay={2} />
      </group>

      {/* 3. LANTERN COTTAGE (West hillside) */}
      <group position={[cot.x, cot.y, cot.z]} rotation={[0, cot.rotationY, 0]}>
        <mesh material={mats.stoneDark} position={[0, -0.5, 0]}>
          <boxGeometry args={[4.4, 1.8, 3.5]} />
        </mesh>
        {/* Main cozy stucco body */}
        <mesh material={mats.plasterWarm} position={[0, 1.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.9, 2.3, 3.1]} />
        </mesh>
        {/* Half-timber corner posts */}
        {[-1.92, 1.92].map((px) =>
          [-1.52, 1.52].map((pz) => (
            <mesh key={`${px}-${pz}`} material={mats.timber} position={[px, 1.45, pz]}>
              <boxGeometry args={[0.18, 2.38, 0.18]} />
            </mesh>
          )),
        )}
        {/* Steep storybook plum shingled roof */}
        <mesh
          material={mats.roofPlum}
          position={[0, 3.35, 0]}
          rotation={[0, Math.PI / 4, 0]}
          scale={[1.15, 1, 0.94]}
          castShadow
        >
          <coneGeometry args={[2.95, 2.25, 4]} />
        </mesh>
        {/* Ridge beam brass accent */}
        <mesh material={mats.brass} position={[0, 4.48, 0]}>
          <sphereGeometry args={[0.14, 10, 8]} />
        </mesh>
        {/* Stone chimney */}
        <mesh material={mats.stoneDark} position={[1.25, 3.85, -0.7]}>
          <boxGeometry args={[0.62, 1.85, 0.62]} />
        </mesh>
        {/* Cozy glowing windows & timber door */}
        <GlowingWindow position={[-1.05, 1.55, 1.58]} mats={mats} />
        <GlowingWindow position={[1.05, 1.55, 1.58]} mats={mats} />
        <GlowingWindow position={[0, 1.55, -1.58]} rotation={[0, Math.PI, 0]} mats={mats} />
        <GlowingWindow position={[1.98, 1.55, 0]} rotation={[0, Math.PI / 2, 0]} mats={mats} />
        <mesh material={mats.timber} position={[0, 1.0, 1.58]}>
          <boxGeometry args={[0.92, 1.4, 0.16]} />
        </mesh>
        <EaveLantern position={[-0.7, 2.25, 1.92]} mats={mats} glowTex={glowTex} />
        <EaveLantern position={[0.7, 2.25, 1.92]} mats={mats} glowTex={glowTex} />
        <pointLight position={[0, 2.0, 2.8]} color="#ffbe68" intensity={6} distance={11} decay={2} />
      </group>

      {/* 4. GARDEN SHRINE / VILLA (NE terrace) */}
      <group position={[shr.x, shr.y, shr.z]} rotation={[0, shr.rotationY, 0]}>
        <mesh material={mats.stoneDark} position={[0, -0.5, 0]}>
          <boxGeometry args={[4.6, 1.9, 4.0]} />
        </mesh>
        {/* Lower tier */}
        <mesh material={mats.plaster} position={[0, 1.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 2.1, 3.2]} />
        </mesh>
        {/* Sweeping lower eave */}
        <mesh material={mats.roofTeal} position={[0, 2.55, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.6, 0.95, 4]} />
        </mesh>
        {/* Upper tier */}
        <mesh material={mats.plasterWarm} position={[0, 3.45, 0]}>
          <boxGeometry args={[2.3, 1.45, 2.0]} />
        </mesh>
        {/* Upper curved-feel pagoda roof */}
        <mesh material={mats.roofIndigo} position={[0, 4.65, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.45, 1.45, 4]} />
        </mesh>
        <mesh material={mats.brass} position={[0, 5.45, 0]}>
          <octahedronGeometry args={[0.18, 0]} />
        </mesh>
        {/* Warm + violet glowing windows */}
        <GlowingWindow position={[0, 1.4, 1.63]} mats={mats} />
        <GlowingWindow position={[-1.25, 1.4, 1.63]} scale={0.72} mats={mats} variant="violet" />
        <GlowingWindow position={[1.25, 1.4, 1.63]} scale={0.72} mats={mats} variant="violet" />
        <GlowingWindow position={[0, 3.45, 1.03]} scale={0.76} mats={mats} />
        <EaveLantern position={[-1.85, 2.05, 1.95]} mats={mats} glowTex={glowTex} />
        <EaveLantern position={[1.85, 2.05, 1.95]} mats={mats} glowTex={glowTex} />
        <pointLight position={[0, 2.4, 3.0]} color="#9d85ff" intensity={5.5} distance={11} decay={2} />
      </group>

      {/* 5. HARBOR TEA HOUSE (SE overlooking the dock & moonlit bay) */}
      <group position={[har.x, har.y, har.z]} rotation={[0, har.rotationY, 0]}>
        {/* Timber deck stilts rooted cleanly into beach shelf */}
        <mesh material={mats.stoneDark} position={[0, -0.55, 0]}>
          <boxGeometry args={[4.4, 1.8, 3.8]} />
        </mesh>
        <mesh material={mats.timber} position={[0, 0.36, 0]}>
          <boxGeometry args={[4.6, 0.22, 4.0]} />
        </mesh>
        {/* Veranda corner posts */}
        {[-1.95, 1.95].map((px) =>
          [-1.65, 1.65].map((pz) => (
            <mesh key={`${px}-${pz}`} material={mats.timber} position={[px, 1.48, pz]}>
              <cylinderGeometry args={[0.1, 0.12, 2.15, 8]} />
            </mesh>
          )),
        )}
        {/* Cozy glowing lattice walls */}
        <mesh material={mats.plasterWarm} position={[0, 1.45, 0]}>
          <boxGeometry args={[2.95, 2.0, 2.55]} />
        </mesh>
        <GlowingWindow position={[-0.75, 1.45, 1.3]} scale={0.9} mats={mats} />
        <GlowingWindow position={[0.75, 1.45, 1.3]} scale={0.9} mats={mats} />
        <GlowingWindow position={[1.5, 1.45, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.9} mats={mats} />
        <GlowingWindow position={[0, 1.45, -1.3]} rotation={[0, Math.PI, 0]} scale={0.9} mats={mats} />
        {/* Deep overhanging dual-tier roof */}
        <mesh material={mats.roofTeal} position={[0, 2.95, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.95, 1.35, 4]} />
        </mesh>
        <mesh material={mats.roofPlum} position={[0, 3.72, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[2.35, 1.05, 4]} />
        </mesh>
        <mesh material={mats.brass} position={[0, 4.3, 0]}>
          <sphereGeometry args={[0.14, 8, 8]} />
        </mesh>
        <EaveLantern position={[-1.95, 2.12, 1.95]} mats={mats} glowTex={glowTex} />
        <EaveLantern position={[1.95, 2.12, 1.95]} mats={mats} glowTex={glowTex} />
        <pointLight position={[0, 2.0, 2.8]} color="#ffc975" intensity={6.5} distance={12} decay={2} />
      </group>
    </group>
  );
}

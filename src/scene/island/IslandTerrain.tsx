import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createSeededRandom } from '@/src/utils/webgl';
import {
  DOCK_ANGLE,
  createPathwayPoints,
  islandRadiusAt,
  terrainHeightAt,
} from './terrainMath';
import { createGlowSpriteTexture } from './textures';

interface SteppingStone {
  x: number;
  y: number;
  z: number;
  rotY: number;
  sx: number;
  sz: number;
}

/**
 * High-resolution organically shaped island terrain with vertex-colored
 * biomes (submerged rock -> wet sand -> moonlit beach -> lush midnight grass
 * -> mossy ridge -> slate rock), stone pathways, harbor wooden dock, and
 * offshore sea-stack islets.
 */
export function IslandTerrain() {
  const glowTex = useMemo(() => createGlowSpriteTexture(), []);

  const terrainGeometry = useMemo(() => {
    const angularSegs = 128;
    const radialSegs = 46;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const cDeepRock = new THREE.Color('#322c62');
    const cWetSand = new THREE.Color('#927ca2');
    const cBeachSand = new THREE.Color('#cba7c0');
    const cShoreGrass = new THREE.Color('#d4b1c6');
    const cLushGrass = new THREE.Color('#c29ebc');
    const cRidgeMoss = new THREE.Color('#a488b8');
    const cCliffSlate = new THREE.Color('#53447c');
    const tmpColor = new THREE.Color();

    // Center vertex (index 0)
    const centerY = terrainHeightAt(0, 0);
    positions.push(0, centerY, 0);
    colors.push(cLushGrass.r, cLushGrass.g, cLushGrass.b);

    // Concentric rings conforming strictly to the organic shoreline contour
    for (let rIdx = 1; rIdx <= radialSegs; rIdx++) {
      const frac = rIdx / radialSegs;
      // Nonlinear ring spacing puts denser geometry across the beach & cliff rim
      const u = frac <= 0.85 ? frac * 1.08 : 0.918 + (frac - 0.85) * 2.15;

      for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
        const angle = (aIdx / angularSegs) * Math.PI * 2;
        const shoreR = islandRadiusAt(angle);
        const radius = shoreR * u;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = terrainHeightAt(x, z);

        positions.push(x, y, z);

        // Biome blending driven by elevation & normalized radial distance
        if (y < -0.5) {
          tmpColor.copy(cDeepRock);
        } else if (y < 0.28) {
          const t = THREE.MathUtils.clamp((y + 0.5) / 0.78, 0, 1);
          tmpColor.copy(cDeepRock).lerp(cWetSand, t);
        } else if (y < 0.92) {
          const t = THREE.MathUtils.clamp((y - 0.28) / 0.64, 0, 1);
          tmpColor.copy(cWetSand).lerp(cBeachSand, t);
        } else if (y < 1.85) {
          const t = THREE.MathUtils.clamp((y - 0.92) / 0.93, 0, 1);
          tmpColor.copy(cBeachSand).lerp(cShoreGrass, Math.pow(t, 0.72));
        } else if (y < 3.45) {
          const t = THREE.MathUtils.clamp((y - 1.85) / 1.6, 0, 1);
          tmpColor.copy(cShoreGrass).lerp(cLushGrass, t);
        } else {
          const t = THREE.MathUtils.clamp((y - 3.45) / 1.5, 0, 1);
          tmpColor.copy(cLushGrass).lerp(cRidgeMoss, t * 0.85);
        }

        // Subtle organic patchiness & cliff tinting on steeper slopes
        const patch = Math.sin(x * 0.35 + z * 0.28) * 0.04;
        tmpColor.offsetHSL(patch * 0.15, 0, patch * 0.5);
        if (u > 0.72 && u < 0.97 && y > 1.75) {
          tmpColor.lerp(cCliffSlate, 0.38);
        }

        colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
      }
    }

    // Center fan triangles
    for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
      const next = (aIdx + 1) % angularSegs;
      indices.push(0, 1 + next, 1 + aIdx);
    }

    // Ring quad strips
    for (let rIdx = 1; rIdx < radialSegs; rIdx++) {
      const ringStart = 1 + (rIdx - 1) * angularSegs;
      const nextRingStart = 1 + rIdx * angularSegs;
      for (let aIdx = 0; aIdx < angularSegs; aIdx++) {
        const next = (aIdx + 1) % angularSegs;
        const a = ringStart + aIdx;
        const b = ringStart + next;
        const c = nextRingStart + next;
        const d = nextRingStart + aIdx;
        indices.push(a, b, c, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Curved stepping stone pathways connecting the central plaza to buildings & harbor
  const steppingStones = useMemo<SteppingStone[]>(() => {
    const rng = createSeededRandom(3102027);
    const stones: SteppingStone[] = [];
    const paths = createPathwayPoints();

    for (const rawPts of paths) {
      const curve = new THREE.CatmullRomCurve3(rawPts.map((p) => new THREE.Vector3(p.x, 0, p.z)));
      const length = curve.getLength();
      const count = Math.max(4, Math.floor(length / 0.95));

      for (let i = 0; i <= count; i++) {
        const t = i / count;
        const pt = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        const lateral = (rng() - 0.5) * 0.42;
        const nx = -tangent.z * lateral;
        const nz = tangent.x * lateral;
        const x = pt.x + nx;
        const z = pt.z + nz;
        const y = terrainHeightAt(x, z);
        if (y < 0.12) continue;

        stones.push({
          x,
          y: y + 0.03,
          z,
          rotY: Math.atan2(tangent.x, tangent.z) + (rng() - 0.5) * 0.3,
          sx: 0.52 + rng() * 0.28,
          sz: 0.42 + rng() * 0.24,
        });
      }
    }

    return stones;
  }, []);

  // Subtle offshore rocky sea-stacks framing the island silhouette
  const seaStacks = useMemo(
    () => [
      { pos: [-26.5, -0.35, -14.5] as [number, number, number], scale: [3.4, 2.8, 2.9] as [number, number, number], rot: 0.4 },
      { pos: [-29.2, -0.5, -10.8] as [number, number, number], scale: [2.1, 1.5, 1.9] as [number, number, number], rot: 1.7 },
      { pos: [27.5, -0.45, -11.2] as [number, number, number], scale: [3.2, 2.3, 2.6] as [number, number, number], rot: -0.6 },
      { pos: [24.2, -0.55, 19.6] as [number, number, number], scale: [2.5, 1.6, 2.2] as [number, number, number], rot: 2.1 },
      { pos: [-20.8, -0.55, 19.8] as [number, number, number], scale: [2.9, 1.9, 2.4] as [number, number, number], rot: 0.9 },
    ],
    [],
  );

  // Compute SE harbor dock placement aligned with the sheltered bay contour
  const dockTransform = useMemo(() => {
    const r = islandRadiusAt(DOCK_ANGLE) - 1.6;
    return {
      x: Math.cos(DOCK_ANGLE) * r,
      z: Math.sin(DOCK_ANGLE) * r,
      rotY: -DOCK_ANGLE + Math.PI / 2,
    };
  }, []);

  useEffect(() => {
    return () => {
      terrainGeometry.dispose();
      glowTex.dispose();
    };
  }, [terrainGeometry, glowTex]);

  return (
    <group name="island-terrain-group">
      {/* Main organic sculpted terrain mesh */}
      <mesh name="island-terrain" geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.92}
          metalness={0.02}
          flatShading={false}
        />
      </mesh>

      {/* Curved stone pathways connecting plaza, buildings, and shore */}
      <group name="stone-pathways">
        {steppingStones.map((stone, i) => (
          <mesh
            key={i}
            position={[stone.x, stone.y, stone.z]}
            rotation={[0, stone.rotY, 0]}
            scale={[stone.sx, 0.14, stone.sz]}
          >
            <cylinderGeometry args={[0.92, 1.0, 1, 7]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? '#5b5678' : '#4a4668'}
              roughness={0.84}
              metalness={0.08}
            />
          </mesh>
        ))}
      </group>

      {/* Charming multi-part wooden harbor dock extending into the moonlit cove */}
      <group
        name="harbor-dock"
        position={[dockTransform.x, 0.42, dockTransform.z]}
        rotation={[0, dockTransform.rotY, 0]}
      >
        {/* Deck support stringers */}
        <mesh position={[-0.9, -0.08, 3.6]}>
          <boxGeometry args={[0.22, 0.22, 7.6]} />
          <meshStandardMaterial color="#3c2f3f" roughness={0.85} />
        </mesh>
        <mesh position={[0.9, -0.08, 3.6]}>
          <boxGeometry args={[0.22, 0.22, 7.6]} />
          <meshStandardMaterial color="#3c2f3f" roughness={0.85} />
        </mesh>

        {/* Individual weathered wood planks */}
        {Array.from({ length: 18 }, (_, i) => (
          <mesh key={i} position={[0, 0.06, 0.2 + i * 0.41]}>
            <boxGeometry args={[2.35, 0.09, 0.34]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#695163' : '#5b4557'}
              roughness={0.82}
              metalness={0.04}
            />
          </mesh>
        ))}

        {/* Mooring posts reaching cleanly below waterline + warm end-pier lanterns */}
        {[-1.08, 1.08].map((px) =>
          [1.2, 4.1, 7.1].map((pz, pIdx) => (
            <group key={`${px}-${pz}`} position={[px, 0, pz]}>
              <mesh position={[0, -0.15, 0]}>
                <cylinderGeometry args={[0.13, 0.16, 2.35, 8]} />
                <meshStandardMaterial color="#433344" roughness={0.9} />
              </mesh>
              <mesh position={[0, 1.06, 0]}>
                <cylinderGeometry args={[0.15, 0.13, 0.12, 8]} />
                <meshStandardMaterial color="#c89b4c" roughness={0.42} metalness={0.75} />
              </mesh>
              {pIdx === 2 && (
                <group position={[0, 1.32, 0]}>
                  <mesh>
                    <cylinderGeometry args={[0.14, 0.11, 0.26, 6]} />
                    <meshStandardMaterial
                      color="#ffe9b0"
                      emissive="#ffca68"
                      emissiveIntensity={2.0}
                      toneMapped={false}
                    />
                  </mesh>
                  <mesh position={[0, 0.18, 0]}>
                    <coneGeometry args={[0.2, 0.16, 6]} />
                    <meshStandardMaterial color="#2a2448" roughness={0.5} metalness={0.6} />
                  </mesh>
                  <sprite scale={[1.8, 1.8, 1]}>
                    <spriteMaterial
                      map={glowTex}
                      color="#ffcf78"
                      transparent
                      opacity={0.55}
                      depthWrite={false}
                      blending={THREE.AdditiveBlending}
                    />
                  </sprite>
                </group>
              )}
            </group>
          )),
        )}

        {/* Warm subtle light bouncing on the dock planks and bay water */}
        <pointLight position={[0, 1.8, 7.0]} color="#ffc873" intensity={5.5} distance={12} decay={2} />
      </group>

      {/* Offshore coastal sea-stack rock islets framing the silhouette */}
      <group name="offshore-rocks">
        {seaStacks.map((rock, idx) => (
          <mesh key={idx} position={rock.pos} rotation={[0.12, rock.rot, -0.08]} scale={rock.scale}>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#232442" roughness={0.92} metalness={0.05} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}

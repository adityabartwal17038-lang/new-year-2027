import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRandom } from '@/src/utils/webgl';
import {
  islandRadiusAt,
  isInsideClearZone,
  terrainHeightAt,
} from './terrainMath';
import { createGlowSpriteTexture } from './textures';

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
  leanX: number;
  leanZ: number;
  tint: THREE.Color;
}

interface SimplePlacement {
  x: number;
  y: number;
  z: number;
  rotY: number;
  sx: number;
  sy: number;
  sz: number;
  tint: THREE.Color;
}

// Reusable module-scope math helpers (zero allocations inside loops)
const _dummy = new THREE.Object3D();
const _frondDummy = new THREE.Object3D();

/**
 * Generates an arched stylized tropical palm frond geometry with gentle taper
 * and downward droop so palm crowns read crisply from aerial & close angles.
 */
function createPalmFrondGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.05);
  shape.quadraticCurveTo(0.45, 0.28, 1.25, 0.2);
  shape.quadraticCurveTo(2.0, 0.08, 2.45, 0);
  shape.quadraticCurveTo(2.0, -0.08, 1.25, -0.2);
  shape.quadraticCurveTo(0.45, -0.28, 0, 0.05);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: false,
    curveSegments: 6,
    steps: 6,
  });

  // Arch each frond gracefully downward along its length
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const droop = -Math.pow(x / 2.45, 1.85) * 1.15 + Math.sin((x / 2.45) * Math.PI) * 0.22;
    const vFold = -Math.abs(y) * 0.3;
    pos.setXYZ(i, x, z + droop + vFold, y);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a gracefully curved tapered palm trunk via TubeGeometry
 * pivoted at (0, 0, 0) bottom-center.
 */
function createPalmTrunkGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18, 1.4, 0),
    new THREE.Vector3(0.52, 2.8, 0.08),
    new THREE.Vector3(0.92, 4.15, 0.14),
  ]);
  return new THREE.TubeGeometry(curve, 12, 0.2, 7, false);
}

/**
 * High-performance InstancedMesh nature ecosystem: curved palm trees, lush
 * tropical canopy trees, glowing blossom trees, boulders, bushes, grass tufts,
 * emissive fantasy plants, and softly drifting fireflies.
 */
export function NatureFlora() {
  const palmTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const palmFrondRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const canopyCrownRef = useRef<THREE.InstancedMesh | null>(null);
  const blossomTrunkRef = useRef<THREE.InstancedMesh | null>(null);
  const blossomCrownRef = useRef<THREE.InstancedMesh | null>(null);
  const rockRef = useRef<THREE.InstancedMesh | null>(null);
  const bushRef = useRef<THREE.InstancedMesh | null>(null);
  const bushFlowerRef = useRef<THREE.InstancedMesh | null>(null);
  const grassRef = useRef<THREE.InstancedMesh | null>(null);
  const glowPlantRef = useRef<THREE.InstancedMesh | null>(null);
  const fireflyGroupRef = useRef<THREE.Group | null>(null);

  const glowTex = useMemo(() => createGlowSpriteTexture(), []);
  const palmTrunkGeo = useMemo(() => createPalmTrunkGeometry(), []);
  const palmFrondGeo = useMemo(() => createPalmFrondGeometry(), []);
  const canopyTrunkGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.14, 0.28, 2.6, 6);
    g.translate(0, 1.3, 0);
    return g;
  }, []);
  const crownGeo = useMemo(() => new THREE.IcosahedronGeometry(1.15, 1), []);
  const rockGeo = useMemo(() => new THREE.DodecahedronGeometry(0.75, 1), []);
  const bushGeo = useMemo(() => new THREE.IcosahedronGeometry(0.55, 1), []);
  const flowerGeo = useMemo(() => new THREE.IcosahedronGeometry(0.065, 0), []);
  const grassGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.18, 0.62, 4);
    g.translate(0, 0.28, 0);
    return g;
  }, []);
  const glowPlantGeo = useMemo(() => {
    const g = new THREE.OctahedronGeometry(0.22, 0);
    g.translate(0, 0.24, 0);
    return g;
  }, []);

  // Deterministic ecological distribution across the island
  const floraData = useMemo(() => {
    const rng = createSeededRandom(202742);

    const palms: TreePlacement[] = [];
    const canopy: TreePlacement[] = [];
    const blossoms: TreePlacement[] = [];
    const rocks: SimplePlacement[] = [];
    const bushes: SimplePlacement[] = [];
    const grass: SimplePlacement[] = [];
    const glowPlants: SimplePlacement[] = [];

    const palmTints = ['#2a6b62', '#317665', '#235e5c', '#3d7d69'];
    const canopyTints = ['#1a4b56', '#215862', '#174252', '#266168', '#1d4f5c'];
    const blossomTints = ['#d47cf0', '#f08fd2', '#9e8cff', '#f2a4df'];
    const rockTints = ['#b042ad', '#8e4ee0', '#cf5fc2', '#7357d6', '#a44ab8'];
    const bushTints = ['#164452', '#1d5460', '#133d4a', '#205966'];
    const glowTints = ['#ff9be0', '#b28cff', '#ffd87a', '#7feaff'];
    const flowerTints = ['#ff85c8', '#ffe18c', '#c7a4ff', '#ffb0a4'];

    // 1. Coastal Palm Trees leaning gently toward the moonlit ocean
    for (let i = 0; i < 180 && palms.length < 26; i++) {
      const angle = rng() * Math.PI * 2;
      const shoreR = islandRadiusAt(angle);
      const r = shoreR * (0.72 + rng() * 0.21);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < 0.25 || y > 2.3 || isInsideClearZone(x, z, 0.9)) continue;
      if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 2.6)) continue;

      palms.push({
        x,
        y: y - 0.18,
        z,
        // Face outward toward ocean breeze
        rotY: Math.atan2(x, z) - Math.PI / 2 + (rng() - 0.5) * 0.9,
        scale: 0.78 + rng() * 0.52,
        leanX: (rng() - 0.5) * 0.12,
        leanZ: (rng() - 0.5) * 0.12,
        tint: new THREE.Color(palmTints[Math.floor(rng() * palmTints.length)]),
      });
    }

    // 2. Lush Tropical Canopy Trees on elevated mid/outer slopes
    for (let i = 0; i < 220 && canopy.length < 24; i++) {
      const angle = rng() * Math.PI * 2;
      const shoreR = islandRadiusAt(angle);
      const r = shoreR * (0.4 + rng() * 0.36);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < 1.2 || isInsideClearZone(x, z, 1.1)) continue;
      if (canopy.some((p) => Math.hypot(p.x - x, p.z - z) < 2.8)) continue;
      if (palms.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2)) continue;

      canopy.push({
        x,
        y: y - 0.16,
        z,
        rotY: rng() * Math.PI * 2,
        scale: 0.85 + rng() * 0.65,
        leanX: (rng() - 0.5) * 0.08,
        leanZ: (rng() - 0.5) * 0.08,
        tint: new THREE.Color(canopyTints[Math.floor(rng() * canopyTints.length)]),
      });
    }

    // 3. Fantasy Glowing Blossom Trees framing the plaza & northern amphitheater
    for (let i = 0; i < 160 && blossoms.length < 11; i++) {
      const angle = rng() * Math.PI * 2;
      const r = 9.0 + rng() * 6.8;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < 1.4 || isInsideClearZone(x, z, 0.5)) continue;
      if (blossoms.some((p) => Math.hypot(p.x - x, p.z - z) < 4.2)) continue;

      blossoms.push({
        x,
        y: y - 0.15,
        z,
        rotY: rng() * Math.PI * 2,
        scale: 0.85 + rng() * 0.42,
        leanX: (rng() - 0.5) * 0.1,
        leanZ: (rng() - 0.5) * 0.1,
        tint: new THREE.Color(blossomTints[Math.floor(rng() * blossomTints.length)]),
      });
    }

    // 4. Sculpted Coastal & Terrace Rocks
    for (let i = 0; i < 220 && rocks.length < 44; i++) {
      const angle = rng() * Math.PI * 2;
      const shoreR = islandRadiusAt(angle);
      const r = shoreR * (0.45 + rng() * 0.52);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < -0.25 || isInsideClearZone(x, z, 0.2)) continue;

      const s = 0.45 + rng() * 0.95;
      rocks.push({
        x,
        y: y - s * 0.18,
        z,
        rotY: rng() * Math.PI * 2,
        sx: s * (0.9 + rng() * 0.5),
        sy: s * (0.55 + rng() * 0.45),
        sz: s * (0.85 + rng() * 0.5),
        tint: new THREE.Color(rockTints[Math.floor(rng() * rockTints.length)]),
      });
    }

    // 5. Lush Shrubs & Tropical Bushes dotted with tiny pastel flower buds
    const bushFlowers: SimplePlacement[] = [];
    for (let i = 0; i < 260 && bushes.length < 56; i++) {
      const angle = rng() * Math.PI * 2;
      const shoreR = islandRadiusAt(angle);
      const r = shoreR * (0.36 + rng() * 0.44);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < 0.75 || isInsideClearZone(x, z, 0.05)) continue;

      const s = 0.6 + rng() * 0.68;
      const sx = s * (1.0 + rng() * 0.35);
      const sy = s * (0.7 + rng() * 0.28);
      const sz = s * (1.0 + rng() * 0.35);
      bushes.push({
        x,
        y: y - 0.06,
        z,
        rotY: rng() * Math.PI * 2,
        sx,
        sy,
        sz,
        tint: new THREE.Color(bushTints[Math.floor(rng() * bushTints.length)]),
      });

      // Add 4 tiny colorful blossom dots on top/front slopes of each bush!
      for (let f = 0; f < 4; f++) {
        const fa = rng() * Math.PI * 2;
        const elev = 0.32 + rng() * 0.48;
        const rad = 0.53;
        const fx = x + Math.cos(fa) * rad * sx * Math.sqrt(1 - elev * elev * 0.6);
        const fy = y - 0.04 + elev * rad * sy * 1.15;
        const fz = z + Math.sin(fa) * rad * sz * Math.sqrt(1 - elev * elev * 0.6);
        const fs = 0.75 + rng() * 0.65;
        bushFlowers.push({
          x: fx,
          y: fy,
          z: fz,
          rotY: rng() * Math.PI * 2,
          sx: fs,
          sy: fs,
          sz: fs,
          tint: new THREE.Color(flowerTints[Math.floor(rng() * flowerTints.length)]),
        });
      }
    }

    // 6. Stylized Grass Tufts
    for (let i = 0; i < 420 && grass.length < 150; i++) {
      const angle = rng() * Math.PI * 2;
      const shoreR = islandRadiusAt(angle);
      const r = shoreR * (0.35 + rng() * 0.46);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < 0.9 || isInsideClearZone(x, z, -0.35)) continue;

      const s = 0.55 + rng() * 0.7;
      grass.push({
        x,
        y: y - 0.04,
        z,
        rotY: rng() * Math.PI * 2,
        sx: s,
        sy: s * (0.8 + rng() * 0.75),
        sz: s,
        tint: new THREE.Color(palmTints[Math.floor(rng() * palmTints.length)]),
      });
    }

    // 7. Small Glowing Fantasy Plants / Crystal Blooms
    for (let i = 0; i < 240 && glowPlants.length < 48; i++) {
      const angle = rng() * Math.PI * 2;
      const shoreR = islandRadiusAt(angle);
      const r = shoreR * (0.35 + rng() * 0.46);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = terrainHeightAt(x, z);
      if (y < 0.8 || isInsideClearZone(x, z, -0.4)) continue;

      const s = 0.55 + rng() * 0.65;
      glowPlants.push({
        x,
        y: y - 0.03,
        z,
        rotY: rng() * Math.PI * 2,
        sx: s,
        sy: s * (0.9 + rng() * 0.8),
        sz: s,
        tint: new THREE.Color(glowTints[Math.floor(rng() * glowTints.length)]),
      });
    }

    return { palms, canopy, blossoms, rocks, bushes, bushFlowers, grass, glowPlants };
  }, []);

  // Floating gentle firefly sprites above the gardens & plaza perimeter
  const fireflies = useMemo(() => {
    const rng = createSeededRandom(882027);
    return Array.from({ length: 28 }, (_, i) => {
      const a = rng() * Math.PI * 2;
      const r = 4.5 + rng() * 14;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = terrainHeightAt(x, z) + 0.9 + rng() * 2.6;
      return {
        x,
        y,
        z,
        phase: rng() * Math.PI * 2,
        color: i % 3 === 0 ? '#a98cff' : '#ffd884',
        scale: 0.45 + rng() * 0.42,
      };
    });
  }, []);

  // Populate all InstancedMeshes once
  useEffect(() => {
    const FRONDS_PER_PALM = 7;

    // Palms (trunks + arched frond crowns)
    if (palmTrunkRef.current && palmFrondRef.current) {
      floraData.palms.forEach((p, idx) => {
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.leanX, p.rotY, p.leanZ);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        palmTrunkRef.current!.setMatrixAt(idx, _dummy.matrix);

        // Anchor crown at tip of the curved trunk (0.92, 4.15, 0.14)
        for (let f = 0; f < FRONDS_PER_PALM; f++) {
          const fAngle = (f / FRONDS_PER_PALM) * Math.PI * 2 + idx * 0.5;
          const tilt = -0.18 + (f % 2 === 0 ? 0.28 : -0.12);
          _frondDummy.position.set(0.92, 4.15, 0.14);
          _frondDummy.rotation.set(0, fAngle, tilt);
          _frondDummy.scale.set(0.85 + (f % 3) * 0.12, 1, 0.95);
          _frondDummy.updateMatrix();
          _frondDummy.matrix.premultiply(_dummy.matrix);

          const outIdx = idx * FRONDS_PER_PALM + f;
          palmFrondRef.current!.setMatrixAt(outIdx, _frondDummy.matrix);
          palmFrondRef.current!.setColorAt(outIdx, p.tint);
        }
      });
      palmTrunkRef.current.instanceMatrix.needsUpdate = true;
      palmTrunkRef.current.computeBoundingSphere();
      palmFrondRef.current.instanceMatrix.needsUpdate = true;
      if (palmFrondRef.current.instanceColor) {
        palmFrondRef.current.instanceColor.needsUpdate = true;
      }
      palmFrondRef.current.computeBoundingSphere();
    }

    // Lush Tropical Canopy Trees (2 layered lobes per tree for organic silhouette)
    if (canopyTrunkRef.current && canopyCrownRef.current) {
      floraData.canopy.forEach((p, idx) => {
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.leanX, p.rotY, p.leanZ);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        canopyTrunkRef.current!.setMatrixAt(idx, _dummy.matrix);

        const lobes: [number, number, number, number][] = [
          [0, 3.05, 0, 1.35],
          [0.75, 2.55, 0.42, 0.92],
          [-0.68, 2.65, -0.35, 0.88],
        ];
        lobes.forEach(([lx, ly, lz, ls], lIdx) => {
          _frondDummy.position.set(lx, ly, lz);
          _frondDummy.rotation.set(lIdx * 0.5, lIdx * 1.1, 0);
          _frondDummy.scale.set(ls, ls * 0.82, ls);
          _frondDummy.updateMatrix();
          _frondDummy.matrix.premultiply(_dummy.matrix);
          const outIdx = idx * 3 + lIdx;
          canopyCrownRef.current!.setMatrixAt(outIdx, _frondDummy.matrix);
          canopyCrownRef.current!.setColorAt(outIdx, p.tint);
        });
      });
      canopyTrunkRef.current.instanceMatrix.needsUpdate = true;
      canopyTrunkRef.current.computeBoundingSphere();
      canopyCrownRef.current.instanceMatrix.needsUpdate = true;
      if (canopyCrownRef.current.instanceColor) {
        canopyCrownRef.current.instanceColor.needsUpdate = true;
      }
      canopyCrownRef.current.computeBoundingSphere();
    }

    // Glowing Fantasy Blossom Trees
    if (blossomTrunkRef.current && blossomCrownRef.current) {
      floraData.blossoms.forEach((p, idx) => {
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.leanX, p.rotY, p.leanZ);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        blossomTrunkRef.current!.setMatrixAt(idx, _dummy.matrix);

        const lobes: [number, number, number, number][] = [
          [0, 3.05, 0, 1.25],
          [0.65, 2.65, -0.38, 0.86],
          [-0.62, 2.7, 0.42, 0.82],
        ];
        lobes.forEach(([lx, ly, lz, ls], lIdx) => {
          _frondDummy.position.set(lx, ly, lz);
          _frondDummy.rotation.set(lIdx * 0.4, lIdx * 0.9, 0);
          _frondDummy.scale.set(ls * 1.15, ls * 0.72, ls * 1.15);
          _frondDummy.updateMatrix();
          _frondDummy.matrix.premultiply(_dummy.matrix);
          const outIdx = idx * 3 + lIdx;
          blossomCrownRef.current!.setMatrixAt(outIdx, _frondDummy.matrix);
          blossomCrownRef.current!.setColorAt(outIdx, p.tint);
        });
      });
      blossomTrunkRef.current.instanceMatrix.needsUpdate = true;
      blossomTrunkRef.current.computeBoundingSphere();
      blossomCrownRef.current.instanceMatrix.needsUpdate = true;
      if (blossomCrownRef.current.instanceColor) {
        blossomCrownRef.current.instanceColor.needsUpdate = true;
      }
      blossomCrownRef.current.computeBoundingSphere();
    }

    const populateSimple = (
      mesh: THREE.InstancedMesh | null,
      items: SimplePlacement[],
    ) => {
      if (!mesh) return;
      items.forEach((item, idx) => {
        _dummy.position.set(item.x, item.y, item.z);
        _dummy.rotation.set(0, item.rotY, 0);
        _dummy.scale.set(item.sx, item.sy, item.sz);
        _dummy.updateMatrix();
        mesh.setMatrixAt(idx, _dummy.matrix);
        mesh.setColorAt(idx, item.tint);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    };

    populateSimple(rockRef.current, floraData.rocks);
    populateSimple(bushRef.current, floraData.bushes);
    populateSimple(bushFlowerRef.current, floraData.bushFlowers);
    populateSimple(grassRef.current, floraData.grass);
    populateSimple(glowPlantRef.current, floraData.glowPlants);
  }, [floraData]);

  // Clean up procedural geometries & textures on unmount
  useEffect(() => {
    return () => {
      glowTex.dispose();
      palmTrunkGeo.dispose();
      palmFrondGeo.dispose();
      canopyTrunkGeo.dispose();
      crownGeo.dispose();
      rockGeo.dispose();
      bushGeo.dispose();
      flowerGeo.dispose();
      grassGeo.dispose();
      glowPlantGeo.dispose();
    };
  }, [glowTex, palmTrunkGeo, palmFrondGeo, canopyTrunkGeo, crownGeo, rockGeo, bushGeo, flowerGeo, grassGeo, glowPlantGeo]);

  // Gentle firefly bobbing motion
  useFrame((state) => {
    const grp = fireflyGroupRef.current;
    if (!grp) return;
    const t = state.clock.elapsedTime;
    const children = grp.children;
    for (let i = 0; i < children.length; i++) {
      const f = fireflies[i];
      if (!f) continue;
      children[i].position.y = f.y + Math.sin(t * 1.15 + f.phase) * 0.35;
      children[i].position.x = f.x + Math.cos(t * 0.65 + f.phase) * 0.25;
    }
  });

  return (
    <group name="island-nature-flora">
      {/* Stylized Palm Trees */}
      <instancedMesh
        ref={palmTrunkRef}
        args={[palmTrunkGeo, undefined, floraData.palms.length]}
      >
        <meshStandardMaterial color="#59424f" roughness={0.9} metalness={0.02} />
      </instancedMesh>
      <instancedMesh
        ref={palmFrondRef}
        args={[palmFrondGeo, undefined, floraData.palms.length * 7]}
      >
        <meshStandardMaterial roughness={0.74} metalness={0.05} />
      </instancedMesh>

      {/* Lush Tropical Canopy Trees */}
      <instancedMesh
        ref={canopyTrunkRef}
        args={[canopyTrunkGeo, undefined, floraData.canopy.length]}
      >
        <meshStandardMaterial color="#463448" roughness={0.92} metalness={0.02} />
      </instancedMesh>
      <instancedMesh
        ref={canopyCrownRef}
        args={[crownGeo, undefined, floraData.canopy.length * 3]}
      >
        <meshStandardMaterial roughness={0.82} metalness={0.04} flatShading />
      </instancedMesh>

      {/* Glowing Twilight Blossom Trees */}
      <instancedMesh
        ref={blossomTrunkRef}
        args={[canopyTrunkGeo, undefined, floraData.blossoms.length]}
      >
        <meshStandardMaterial color="#4a385a" roughness={0.88} metalness={0.05} />
      </instancedMesh>
      <instancedMesh
        ref={blossomCrownRef}
        args={[crownGeo, undefined, floraData.blossoms.length * 3]}
      >
        <meshStandardMaterial
          emissive="#6f4be0"
          emissiveIntensity={0.42}
          roughness={0.76}
          metalness={0.05}
          flatShading
        />
      </instancedMesh>

      {/* Vibrant Violet & Orchid Faceted Rocks & Boulders */}
      <instancedMesh ref={rockRef} args={[rockGeo, undefined, floraData.rocks.length]}>
        <meshStandardMaterial roughness={0.62} metalness={0.08} flatShading />
      </instancedMesh>

      {/* Deep Teal Faceted Bushes & Shrubs */}
      <instancedMesh ref={bushRef} args={[bushGeo, undefined, floraData.bushes.length]}>
        <meshStandardMaterial roughness={0.84} metalness={0.04} flatShading />
      </instancedMesh>

      {/* Tiny Pastel Flower Buds Dotting Every Bush */}
      <instancedMesh ref={bushFlowerRef} args={[flowerGeo, undefined, floraData.bushFlowers.length]}>
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* Stylized Grass Tufts */}
      <instancedMesh ref={grassRef} args={[grassGeo, undefined, floraData.grass.length]}>
        <meshStandardMaterial roughness={0.88} metalness={0.02} flatShading />
      </instancedMesh>

      {/* Small Glowing Fantasy Crystal Plants */}
      <instancedMesh
        ref={glowPlantRef}
        args={[glowPlantGeo, undefined, floraData.glowPlants.length]}
      >
        <meshStandardMaterial
          emissive="#9c80ff"
          emissiveIntensity={1.25}
          roughness={0.25}
          metalness={0.15}
        />
      </instancedMesh>

      {/* Gently drifting twilight firefly wisps */}
      <group ref={fireflyGroupRef} name="island-fireflies">
        {fireflies.map((f, idx) => (
          <sprite key={idx} position={[f.x, f.y, f.z]} scale={[f.scale, f.scale, 1]}>
            <spriteMaterial
              map={glowTex}
              color={f.color}
              transparent
              opacity={0.78}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        ))}
      </group>
    </group>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS } from '@/src/config/attractions';
import { createPathwayPoints, terrainHeightAt } from '@/src/scene/island/terrainMath';
import { createGlowSpriteTexture } from '@/src/scene/island/textures';

interface RomanticIslandDecorProps {
  isHeartActive?: boolean;
  isDanceActive?: boolean;
}

const HEART_BULBS = 40;
const DANCE_RING_BULBS = 28;
const _dummy = new THREE.Object3D();

function createSign2027Texture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 148px Georgia, serif';
  ctx.shadowColor = '#ff8ed4';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#fff5fb';
  ctx.fillText('2027', 256, 102);

  ctx.shadowColor = '#ffe4a6';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = '#ffdaea';
  ctx.lineWidth = 4;
  ctx.strokeText('2027', 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDanceLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 44px Georgia, serif';
  ctx.shadowColor = '#ff72c0';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff6dc';
  ctx.fillText('Dance With Me ♥', 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Romantic signature decor & interactive glowing floors matching the dreamy low-poly mauve-sand island:
 * - Interactive Glowing Pink Pearl-Bulb Heart Floor (hug inside the heart!)
 * - Interactive Glowing Pastel Dance Together Floor with overhead fairy string lights
 * - Double-row square timber & golden-glass path lanterns lining every walkway
 * - Overhead pastel string lights draping across the romantic meadow
 * - Swinging pastel rose-pink bench, plush magenta/violet bonfire beanbags & glowing "2027" sign
 */
export function RomanticIslandDecor({
  isHeartActive = false,
  isDanceActive = false,
}: RomanticIslandDecorProps) {
  const capRef = useRef<THREE.InstancedMesh | null>(null);
  const glassRef = useRef<THREE.InstancedMesh | null>(null);
  const heartBulbsRef = useRef<(THREE.Mesh | null)[]>([]);
  const heartGlowRef = useRef<THREE.Mesh | null>(null);
  const danceBulbsRef = useRef<(THREE.Mesh | null)[]>([]);
  const danceTileRefs = useRef<(THREE.Mesh | null)[]>([]);
  const danceGlowRef = useRef<THREE.Mesh | null>(null);
  const swingSeatRef = useRef<THREE.Group | null>(null);

  const glowTex = useMemo(() => createGlowSpriteTexture(), []);
  const sign2027Tex = useMemo(() => createSign2027Texture(), []);
  const danceLabelTex = useMemo(() => createDanceLabelTexture(), []);

  // Heart Floor aligned strictly with ISLAND_ATTRACTIONS.heart_hug
  const heartDef = ISLAND_ATTRACTIONS.heart_hug;
  const heartY = useMemo(
    () => terrainHeightAt(heartDef.x, heartDef.z) + 0.08,
    [heartDef.x, heartDef.z],
  );
  const heartPoints = useMemo(() => {
    const pts: { x: number; z: number }[] = [];
    for (let i = 0; i < HEART_BULBS; i++) {
      const t = (i / HEART_BULBS) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.175;
      const hz =
        -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.175;
      pts.push({ x: hx, z: hz });
    }
    return pts;
  }, []);

  // Dance Together Floor aligned strictly with ISLAND_ATTRACTIONS.dance_floor
  const danceDef = ISLAND_ATTRACTIONS.dance_floor;
  const danceY = useMemo(
    () => terrainHeightAt(danceDef.x, danceDef.z) + 0.06,
    [danceDef.x, danceDef.z],
  );
  const danceTiles = useMemo(() => {
    const arr: { x: number; z: number; idx: number }[] = [];
    const size = 1.05;
    let idx = 0;
    for (let gx = -2; gx <= 2; gx++) {
      for (let gz = -2; gz <= 2; gz++) {
        if (Math.hypot(gx, gz) > 2.45) continue;
        arr.push({ x: gx * size, z: gz * size, idx: idx++ });
      }
    }
    return arr;
  }, []);

  const danceRingBulbs = useMemo(() => {
    return Array.from({ length: DANCE_RING_BULBS }, (_, i) => {
      const a = (i / DANCE_RING_BULBS) * Math.PI * 2;
      return { x: Math.cos(a) * 3.25, z: Math.sin(a) * 3.25 };
    });
  }, []);

  // Draping pastel fairy string light arches across the romantic meadow
  const stringSpans = useMemo(() => {
    const defs = [
      { ax: -0.8, az: 12.2, bx: 11.4, bz: 9.6, h: 4.5, sag: 1.05 },
      { ax: 11.4, az: 9.6, bx: 15.2, bz: 2.8, h: 4.8, sag: 1.15 },
      { ax: -2.4, az: 19.6, bx: 6.0, bz: 19.6, h: 4.3, sag: 0.9 },
      { ax: -2.4, az: 21.8, bx: 6.0, bz: 21.8, h: 4.3, sag: 0.9 },
    ];
    return defs.map((s) => {
      const ay = terrainHeightAt(s.ax, s.az) + s.h;
      const by = terrainHeightAt(s.bx, s.bz) + s.h;
      const bulbs: { x: number; y: number; z: number; color: string }[] = [];
      const n = 11;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const sagAmt = Math.sin(u * Math.PI) * s.sag;
        bulbs.push({
          x: THREE.MathUtils.lerp(s.ax, s.bx, u),
          y: THREE.MathUtils.lerp(ay, by, u) - sagAmt,
          z: THREE.MathUtils.lerp(s.az, s.bz, u),
          color: i % 3 === 0 ? '#ffe7a0' : i % 3 === 1 ? '#ff94cf' : '#85e6ff',
        });
      }
      return bulbs;
    });
  }, []);

  // Double-row cute square path lanterns lining every walkway across the island
  const lanterns = useMemo(() => {
    const items: { x: number; y: number; z: number; rotY: number }[] = [];
    const paths = createPathwayPoints();

    for (const rawPts of paths) {
      const curve = new THREE.CatmullRomCurve3(rawPts.map((p) => new THREE.Vector3(p.x, 0, p.z)));
      const len = curve.getLength();
      const count = Math.max(2, Math.floor(len / 3.8));
      for (let i = 1; i <= count; i++) {
        const t = i / (count + 0.4);
        const pt = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        const nx = -tangent.z;
        const nz = tangent.x;
        const rotY = Math.atan2(tangent.x, tangent.z);

        for (const side of [-1, 1]) {
          const lx = pt.x + nx * side * 1.48;
          const lz = pt.z + nz * side * 1.48;
          const ly = terrainHeightAt(lx, lz);
          if (ly < 0.25) continue;
          if (Math.hypot(lx, lz) < 7.2) continue;
          // Keep Heart & Dance floors completely uncluttered inside their glowing borders
          if (Math.hypot(lx - heartDef.x, lz - heartDef.z) < 3.6) continue;
          if (Math.hypot(lx - danceDef.x, lz - danceDef.z) < 4.2) continue;
          if (items.some((it) => Math.hypot(it.x - lx, it.z - lz) < 1.65)) continue;
          items.push({ x: lx, y: ly, z: lz, rotY });
        }
      }
    }
    return items;
  }, [heartDef.x, heartDef.z, danceDef.x, danceDef.z]);

  // Populate instanced lantern caps/bases and golden glass cores once
  useEffect(() => {
    if (!capRef.current || !glassRef.current) return;
    lanterns.forEach((l, idx) => {
      _dummy.position.set(l.x, l.y + 0.08, l.z);
      _dummy.rotation.set(0, l.rotY, 0);
      _dummy.scale.set(0.36, 0.14, 0.36);
      _dummy.updateMatrix();
      capRef.current!.setMatrixAt(idx * 2, _dummy.matrix);

      _dummy.position.set(l.x, l.y + 0.56, l.z);
      _dummy.scale.set(0.4, 0.12, 0.4);
      _dummy.updateMatrix();
      capRef.current!.setMatrixAt(idx * 2 + 1, _dummy.matrix);

      _dummy.position.set(l.x, l.y + 0.32, l.z);
      _dummy.scale.set(0.24, 0.34, 0.24);
      _dummy.updateMatrix();
      glassRef.current!.setMatrixAt(idx, _dummy.matrix);
    });
    capRef.current.instanceMatrix.needsUpdate = true;
    capRef.current.computeBoundingSphere();
    glassRef.current.instanceMatrix.needsUpdate = true;
    glassRef.current.computeBoundingSphere();
  }, [lanterns]);

  const swingPos = useMemo(() => ({ x: 1.5, z: 11.4 }), []);
  const swingY = useMemo(() => terrainHeightAt(swingPos.x, swingPos.z), [swingPos.x, swingPos.z]);

  const monumentPos = useMemo(() => ({ x: -0.4, z: -10.8 }), []);
  const monumentY = useMemo(
    () => terrainHeightAt(monumentPos.x, monumentPos.z),
    [monumentPos.x, monumentPos.z],
  );

  // Cozy giant magenta & violet beanbags framing the bonfire ring
  const bonfireDef = ISLAND_ATTRACTIONS.bonfire;
  const poufs = useMemo(
    () => [
      { ox: -2.4, oz: -1.4, color: '#d458b2', rot: 0.5 },
      { ox: 2.3, oz: -1.5, color: '#7544d6', rot: -0.7 },
    ],
    [],
  );
  const bonfireY = useMemo(
    () => terrainHeightAt(bonfireDef.x, bonfireDef.z),
    [bonfireDef.x, bonfireDef.z],
  );

  useEffect(() => {
    return () => {
      glowTex.dispose();
      sign2027Tex.dispose();
      danceLabelTex.dispose();
    };
  }, [glowTex, sign2027Tex, danceLabelTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // 1. Radiant chasing pearl-bulb shimmer around the Glowing Heart Floor
    const heartSpeed = isHeartActive ? 4.8 : 2.8;
    for (let i = 0; i < HEART_BULBS; i++) {
      const bulb = heartBulbsRef.current[i];
      if (!bulb) continue;
      const wave = (isHeartActive ? 1.02 : 0.88) + Math.sin(t * heartSpeed - i * 0.42) * 0.24;
      bulb.scale.setScalar(wave);
    }
    if (heartGlowRef.current) {
      const mat = heartGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (isHeartActive ? 0.82 : 0.58) + Math.sin(t * 2.2) * 0.14;
    }

    // 2. Animated neon pastel tiles & chasing rim bulbs on the Dance Together Floor
    for (let i = 0; i < DANCE_RING_BULBS; i++) {
      const b = danceBulbsRef.current[i];
      if (!b) continue;
      const s = (isDanceActive ? 1.15 : 0.9) + Math.sin(t * 5.0 - i * 0.5) * 0.25;
      b.scale.setScalar(s);
    }
    for (let i = 0; i < danceTiles.length; i++) {
      const tile = danceTileRefs.current[i];
      if (!tile) continue;
      const mat = tile.material as THREE.MeshStandardMaterial;
      const beat = 0.5 + 0.5 * Math.sin(t * (isDanceActive ? 6.2 : 2.6) + i * 0.7);
      mat.emissiveIntensity = isDanceActive ? 0.75 + beat * 1.15 : 0.28 + beat * 0.42;
    }
    if (danceGlowRef.current) {
      const mat = danceGlowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (isDanceActive ? 0.55 : 0.28) + Math.sin(t * 3.1) * 0.1;
    }

    if (swingSeatRef.current) {
      swingSeatRef.current.rotation.x = Math.sin(t * 1.15) * 0.11;
    }
  });

  return (
    <group name="romantic-island-decor">
      {/* 1. Double-row square timber & golden-glow path lanterns */}
      {lanterns.length > 0 && (
        <>
          <instancedMesh ref={capRef} args={[undefined, undefined, lanterns.length * 2]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#2c1d3d" roughness={0.78} metalness={0.14} />
          </instancedMesh>
          <instancedMesh ref={glassRef} args={[undefined, undefined, lanterns.length]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#ffe085" toneMapped={false} />
          </instancedMesh>
        </>
      )}

      {/* 2. Interactive Glowing Pink Pearl-Bulb Heart Floor ("Hug in Heart"!) */}
      <group
        name="heart-hug-floor"
        position={[heartDef.x, heartY, heartDef.z]}
        rotation={[0, heartDef.rotationY, 0]}
      >
        {/* Soft luminous rose-pink inner floor pool */}
        <mesh ref={heartGlowRef} position={[0, 0.015, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.35, 36]} />
          <meshBasicMaterial
            map={glowTex}
            color="#ff90cd"
            transparent
            opacity={0.58}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* 40 glowing pulsing pearl bulbs outlining the large romantic heart */}
        {heartPoints.map((pt, i) => (
          <mesh
            key={i}
            ref={(el) => {
              heartBulbsRef.current[i] = el;
            }}
            position={[pt.x, 0.11, pt.z]}
          >
            <sphereGeometry args={[0.125, 10, 10]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? '#fff0f8' : '#ff9bd4'}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* Warm blush pink radiance lighting the surrounding mauve sand & couple */}
        <pointLight
          position={[0, 1.15, 0]}
          color="#ff8fd0"
          intensity={isHeartActive ? 18 : 11}
          distance={12}
          decay={2}
        />
      </group>

      {/* 3. Interactive Glowing "Dance Together" Floor (button appears first -> then couple dance!) */}
      <group name="dance-together-floor" position={[danceDef.x, danceY, danceDef.z]}>
        {/* Elevated sleek velvet-navy circular dance platform */}
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <cylinderGeometry args={[3.45, 3.65, 0.14, 42]} />
          <meshStandardMaterial color="#2a1d4f" roughness={0.48} metalness={0.32} />
        </mesh>

        {/* Additive soft neon glow halo beneath platform */}
        <mesh ref={danceGlowRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.4, 36]} />
          <meshBasicMaterial
            map={glowTex}
            color="#df8cff"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Animated glowing pastel mosaic dance tiles */}
        {danceTiles.map((tile, i) => {
          const tileColor =
            i % 4 === 0
              ? '#ff82c8'
              : i % 4 === 1
                ? '#a78bfa'
                : i % 4 === 2
                  ? '#67e8f9'
                  : '#fcd34d';
          return (
            <mesh
              key={i}
              ref={(el) => {
                danceTileRefs.current[i] = el;
              }}
              position={[tile.x, 0.12, tile.z]}
            >
              <boxGeometry args={[0.92, 0.035, 0.92]} />
              <meshStandardMaterial
                color={tileColor}
                emissive={tileColor}
                emissiveIntensity={0.4}
                roughness={0.3}
                metalness={0.25}
                toneMapped={false}
              />
            </mesh>
          );
        })}

        {/* 28 chasing rim pearl bulbs encircling the dance floor */}
        {danceRingBulbs.map((b, i) => (
          <mesh
            key={i}
            ref={(el) => {
              danceBulbsRef.current[i] = el;
            }}
            position={[b.x, 0.16, b.z]}
          >
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshBasicMaterial
              color={i % 2 === 0 ? '#ffe9a8' : '#ff9bd4'}
              toneMapped={false}
            />
          </mesh>
        ))}

        {/* Four corner timber string-light posts framing the dance floor */}
        {[
          [-3.2, -2.2],
          [3.2, -2.2],
          [-3.2, 2.2],
          [3.2, 2.2],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 1.95, pz]}>
            <cylinderGeometry args={[0.08, 0.1, 3.9, 8]} />
            <meshStandardMaterial color="#59323e" roughness={0.82} />
          </mesh>
        ))}

        {/* Glowing "Dance With Me ♥" sign floating above back edge */}
        <mesh position={[0, 3.85, -2.2]}>
          <planeGeometry args={[3.9, 0.98]} />
          <meshBasicMaterial
            map={danceLabelTex}
            transparent
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Overhead stage glow */}
        <pointLight
          position={[0, 3.4, 0]}
          color={isDanceActive ? '#ff9ee0' : '#cfa8ff'}
          intensity={isDanceActive ? 20 : 12}
          distance={14}
          decay={2}
        />
      </group>

      {/* 4. Overhead Pastel Fairy String Lights draped softly across the meadow */}
      {stringSpans.map((span, sIdx) => (
        <group key={sIdx}>
          {span.map((b, bIdx) => (
            <mesh key={bIdx} position={[b.x, b.y, b.z]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshBasicMaterial color={b.color} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 5. Cute Pastel Rose-Pink Wooden Swing Bench */}
      <group position={[swingPos.x, swingY, swingPos.z]} rotation={[0, -0.58, 0]}>
        {[-1.08, 1.08].map((lx) => (
          <group key={lx} position={[lx, 0, 0]}>
            <mesh position={[0, 1.15, -0.32]} rotation={[0.22, 0, 0]}>
              <cylinderGeometry args={[0.065, 0.08, 2.45, 7]} />
              <meshStandardMaterial color="#6e4444" roughness={0.82} />
            </mesh>
            <mesh position={[0, 1.15, 0.32]} rotation={[-0.22, 0, 0]}>
              <cylinderGeometry args={[0.065, 0.08, 2.45, 7]} />
              <meshStandardMaterial color="#6e4444" roughness={0.82} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2.28, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.075, 0.075, 2.45, 8]} />
          <meshStandardMaterial color="#5c383a" roughness={0.8} />
        </mesh>
        <group ref={swingSeatRef} position={[0, 2.25, 0]}>
          {[-0.78, 0.78].map((cx) => (
            <mesh key={cx} position={[cx, -0.82, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 1.64, 5]} />
              <meshStandardMaterial color="#d8bfd0" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, -1.62, 0]}>
            <boxGeometry args={[1.65, 0.1, 0.62]} />
            <meshStandardMaterial color="#ef9fc8" roughness={0.65} />
          </mesh>
          <mesh position={[0, -1.26, -0.26]} rotation={[-0.12, 0, 0]}>
            <boxGeometry args={[1.65, 0.56, 0.09]} />
            <meshStandardMaterial color="#e887b8" roughness={0.68} />
          </mesh>
        </group>
      </group>

      {/* 6. Cozy Oversized Magenta & Violet Beanbag Poufs framing the Bonfire */}
      <group
        position={[bonfireDef.x, bonfireY, bonfireDef.z]}
        rotation={[0, bonfireDef.rotationY, 0]}
      >
        {poufs.map((p, i) => (
          <group key={i} position={[p.ox, 0.42, p.oz]} rotation={[0, p.rot, 0]}>
            <mesh scale={[1.05, 0.72, 1.0]}>
              <sphereGeometry args={[0.62, 14, 12]} />
              <meshStandardMaterial color={p.color} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.25, -0.26]} scale={[0.92, 0.78, 0.62]}>
              <sphereGeometry args={[0.46, 12, 10]} />
              <meshStandardMaterial color={p.color} roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 7. Soft Glowing Lavender-Pink "2027" Monument Sign overlooking the plaza */}
      <group position={[monumentPos.x, monumentY + 1.55, monumentPos.z]}>
        <mesh>
          <planeGeometry args={[6.2, 2.3]} />
          <meshBasicMaterial
            map={sign2027Tex}
            transparent
            depthWrite={false}
            toneMapped={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <pointLight position={[0, 0.3, 1.5]} color="#f7c8eb" intensity={9} distance={14} decay={2} />
      </group>
    </group>
  );
}

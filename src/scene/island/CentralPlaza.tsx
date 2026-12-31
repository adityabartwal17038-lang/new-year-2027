import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAZA_HEIGHT, PLAZA_RADIUS } from './terrainMath';
import { createGlowSpriteTexture, createPlazaTextures } from './textures';

function createGatePlaqueTexture(label: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Dark rounded badge background
  const r = 46;
  ctx.fillStyle = 'rgba(16, 13, 42, 0.92)';
  ctx.beginPath();
  ctx.roundRect(10, 14, 492, 100, r);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(10, 14, 492, 100, r);
  ctx.stroke();

  ctx.font = '600 42px Georgia, serif';
  ctx.fillStyle = '#fff5d9';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = accent;
  ctx.shadowBlur = 12;
  ctx.fillText(label, 256, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ARCH_DESTINATIONS: { angle: number; label: string; accent: string }[] = [
  { angle: 0.46, label: 'CRUISE & GALLERY', accent: '#75d6ff' },
  { angle: 2.08, label: 'BONFIRE', accent: '#ff9d52' },
  { angle: 3.68, label: 'SOUND THEATRE', accent: '#d18cff' },
  { angle: 5.18, label: 'GIANT WHEEL', accent: '#ffe08a' },
];

/**
 * Ornate circular Central Celebration Plaza with illuminated celestial floor,
 * carved perimeter curb, 8 brass-and-crystal lantern bollards, and 4 sweeping
 * decorative entry arches leading to Bonfire, Sound Theatre, Gallery, Wheel & Cruise.
 */
export function CentralPlaza() {
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const archOrbRefs = useRef<(THREE.Mesh | null)[]>([]);

  const textures = useMemo(() => createPlazaTextures(), []);
  const glowTex = useMemo(() => createGlowSpriteTexture(), []);
  const archTextures = useMemo(
    () => ARCH_DESTINATIONS.map((d) => createGatePlaqueTexture(d.label, d.accent)),
    [],
  );

  // Sweeping golden filigree archway geometry
  const archGeometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.55, 0, 0),
      new THREE.Vector3(-1.42, 2.2, 0),
      new THREE.Vector3(-0.78, 3.28, 0),
      new THREE.Vector3(0, 3.62, 0),
      new THREE.Vector3(0.78, 3.28, 0),
      new THREE.Vector3(1.42, 2.2, 0),
      new THREE.Vector3(1.55, 0, 0),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.085, 8, false);
  }, []);

  const innerArchGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.32, 0.4, 0),
      new THREE.Vector3(-1.18, 2.0, 0),
      new THREE.Vector3(0, 3.22, 0),
      new THREE.Vector3(1.18, 2.0, 0),
      new THREE.Vector3(1.32, 0.4, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.038, 6, false);
  }, []);

  useEffect(() => {
    return () => {
      textures.dispose();
      glowTex.dispose();
      archTextures.forEach((t) => t.dispose());
      archGeometry.dispose();
      innerArchGeo.dispose();
    };
  }, [textures, glowTex, archTextures, archGeometry, innerArchGeo]);

  // Subtle breathing illumination across the inlaid celestial medallion
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floorMatRef.current) {
      floorMatRef.current.emissiveIntensity = 1.05 + Math.sin(t * 0.9) * 0.16;
    }
    for (let i = 0; i < archOrbRefs.current.length; i++) {
      const orb = archOrbRefs.current[i];
      if (!orb) continue;
      orb.position.y = 3.12 + Math.sin(t * 1.4 + i * 1.57) * 0.08;
    }
  });

  const lanternAngles = useMemo(
    () => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.PI / 8),
    [],
  );

  return (
    <group name="central-celebration-plaza" position={[0, PLAZA_HEIGHT, 0]}>
      {/* Deep stone foundation plinth sunk into terrain so zero gaps ever appear */}
      <mesh position={[0, -0.62, 0]} receiveShadow>
        <cylinderGeometry args={[PLAZA_RADIUS + 0.55, PLAZA_RADIUS + 1.25, 1.28, 48]} />
        <meshStandardMaterial color="#272446" roughness={0.85} metalness={0.08} />
      </mesh>

      {/* Stepped outer stone apron rim */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[PLAZA_RADIUS + 0.18, PLAZA_RADIUS + 0.42, 0.16, 48]} />
        <meshStandardMaterial color="#3c3761" roughness={0.68} metalness={0.18} />
      </mesh>

      {/* Brushed brass beveled trim collar framing the medallion floor */}
      <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[PLAZA_RADIUS - 0.12, 0.075, 12, 64]} />
        <meshStandardMaterial color="#d4ab5c" roughness={0.32} metalness={0.86} />
      </mesh>

      {/* Illuminated Celestial Medallion Floor (100% open center for Stage 3 dancers!) */}
      <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[PLAZA_RADIUS - 0.16, 64]} />
        <meshStandardMaterial
          ref={floorMatRef}
          map={textures.map}
          emissive="#ffffff"
          emissiveMap={textures.emissiveMap}
          emissiveIntensity={1.1}
          roughnessMap={textures.roughnessMap}
          roughness={0.58}
          metalness={0.22}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Perimeter glowing violet-blue rim accent ring */}
      <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[PLAZA_RADIUS + 0.24, 0.045, 8, 64]} />
        <meshStandardMaterial
          color="#9a7dff"
          emissive="#7c5cff"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>

      {/* 8 composite carved stone & brass perimeter lantern bollards */}
      {lanternAngles.map((angle, idx) => {
        const r = PLAZA_RADIUS - 0.12;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const isWarm = idx % 2 === 0;
        const orbColor = isWarm ? '#ffcf74' : '#9c86ff';
        const spriteColor = isWarm ? '#ffd280' : '#8b6eff';

        return (
          <group key={idx} position={[x, 0.08, z]}>
            {/* Carved base */}
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.24, 0.3, 0.28, 6]} />
              <meshStandardMaterial color="#353156" roughness={0.76} metalness={0.14} />
            </mesh>
            {/* Tapered shaft */}
            <mesh position={[0, 0.72, 0]}>
              <cylinderGeometry args={[0.1, 0.16, 0.92, 6]} />
              <meshStandardMaterial color="#2b264a" roughness={0.62} metalness={0.25} />
            </mesh>
            {/* Brass collar */}
            <mesh position={[0, 1.18, 0]}>
              <cylinderGeometry args={[0.2, 0.14, 0.12, 6]} />
              <meshStandardMaterial color="#d9b162" roughness={0.34} metalness={0.85} />
            </mesh>
            {/* Luminous crystal lantern core */}
            <mesh position={[0, 1.44, 0]}>
              <octahedronGeometry args={[0.17, 0]} />
              <meshStandardMaterial
                color="#fff6dc"
                emissive={orbColor}
                emissiveIntensity={2.0}
                roughness={0.15}
                toneMapped={false}
              />
            </mesh>
            {/* Lantern cap */}
            <mesh position={[0, 1.66, 0]}>
              <coneGeometry args={[0.22, 0.22, 6]} />
              <meshStandardMaterial color="#2c264a" roughness={0.45} metalness={0.72} />
            </mesh>
            {/* Soft additive light halo */}
            <sprite position={[0, 1.44, 0]} scale={[1.85, 1.85, 1]}>
              <spriteMaterial
                map={glowTex}
                color={spriteColor}
                transparent
                opacity={0.48}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          </group>
        );
      })}

      {/* 4 delicate sweeping entry arches framing the main pathways */}
      {ARCH_DESTINATIONS.map((dest, idx) => {
        const r = PLAZA_RADIUS - 0.08;
        const x = Math.cos(dest.angle) * r;
        const z = Math.sin(dest.angle) * r;

        return (
          <group key={dest.label} position={[x, 0.08, z]} rotation={[0, -dest.angle + Math.PI / 2, 0]}>
            {/* Left and right carved stone plinths */}
            {[-1.55, 1.55].map((px) => (
              <group key={px} position={[px, 0, 0]}>
                <mesh position={[0, 0.35, 0]}>
                  <boxGeometry args={[0.48, 0.7, 0.48]} />
                  <meshStandardMaterial color="#3c3762" roughness={0.74} metalness={0.15} />
                </mesh>
                <mesh position={[0, 0.74, 0]}>
                  <boxGeometry args={[0.56, 0.1, 0.56]} />
                  <meshStandardMaterial color="#cfa555" roughness={0.34} metalness={0.82} />
                </mesh>
              </group>
            ))}

            {/* Outer & inner sweeping brushed-gold filigree arches */}
            <mesh geometry={archGeometry}>
              <meshStandardMaterial color="#cfa658" roughness={0.3} metalness={0.85} />
            </mesh>
            <mesh geometry={innerArchGeo}>
              <meshStandardMaterial
                color="#b39eff"
                emissive={dest.accent}
                emissiveIntensity={1.15}
              />
            </mesh>

            {/* Double-sided glowing destination plaque */}
            <mesh position={[0, 3.85, 0]}>
              <planeGeometry args={[2.15, 0.54]} />
              <meshBasicMaterial map={archTextures[idx]} transparent side={THREE.DoubleSide} />
            </mesh>

            {/* Suspended floating crystal orb under the apex */}
            <mesh
              ref={(el) => {
                archOrbRefs.current[idx] = el;
              }}
              position={[0, 3.12, 0]}
            >
              <octahedronGeometry args={[0.18, 0]} />
              <meshStandardMaterial
                color="#fff6dc"
                emissive={dest.accent}
                emissiveIntensity={2.0}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Balanced celebration plaza light pools (violet-blue rim + gentle gold warmth) */}
      <pointLight position={[0, 2.8, 0]} color="#9d83ff" intensity={10} distance={18} decay={2} />
      <pointLight position={[4.2, 2.4, 4.2]} color="#ffd080" intensity={7} distance={15} decay={2} />
      <pointLight position={[-4.2, 2.4, -4.2]} color="#68a2ff" intensity={6.5} distance={15} decay={2} />
    </group>
  );
}

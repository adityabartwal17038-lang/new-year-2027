import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CelebrationPhase } from '@/src/types/experience';
import { createSeededRandom } from '@/src/utils/webgl';

interface ConfettiSystemProps {
  active: boolean;
  celebrationPhase: CelebrationPhase;
  finaleBurstId: number;
  isMobile: boolean;
}

const CONFETTI_COLORS = [
  '#ffe28a', // bright gold
  '#f4b942', // warm metallic gold
  '#a97bff', // glowing violet
  '#64c4ff', // electric blue
  '#ff6db4', // vibrant rose pink
  '#ffffff', // pure starlight white
  '#ffdfba', // soft champagne
];

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * InstancedMesh confetti particle system rendering up to 1,400 colorful
 * fluttering confetti pieces (rectangles, streamers, diamonds via scale ratios)
 * with gravity, gentle wind sway, 3D tumbling, and a massive golden finale burst.
 */
export function ConfettiSystem({
  active,
  celebrationPhase,
  finaleBurstId,
  isMobile,
}: ConfettiSystemProps) {
  const count = isMobile ? 650 : 1400;
  const meshRef = useRef<THREE.InstancedMesh | null>(null);
  const burstBoostRef = useRef(0);
  const prevBurstIdRef = useRef(finaleBurstId);

  const state = useMemo(() => {
    const rng = createSeededRandom(202705);
    const x = new Float32Array(count);
    const y = new Float32Array(count);
    const z = new Float32Array(count);
    const vx = new Float32Array(count);
    const vy = new Float32Array(count);
    const vz = new Float32Array(count);
    const rx = new Float32Array(count);
    const ry = new Float32Array(count);
    const rz = new Float32Array(count);
    const spinX = new Float32Array(count);
    const spinY = new Float32Array(count);
    const spinZ = new Float32Array(count);
    const swayPhase = new Float32Array(count);
    const swayAmp = new Float32Array(count);
    const sx = new Float32Array(count);
    const sy = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = 1.5 + rng() * 14.5;
      const a = rng() * Math.PI * 2;
      x[i] = Math.cos(a) * r;
      y[i] = 4 + rng() * 24;
      z[i] = Math.sin(a) * r;
      vx[i] = (rng() - 0.5) * 0.4;
      vy[i] = -(1.4 + rng() * 1.9);
      vz[i] = (rng() - 0.5) * 0.4;
      rx[i] = rng() * Math.PI * 2;
      ry[i] = rng() * Math.PI * 2;
      rz[i] = rng() * Math.PI * 2;
      spinX[i] = (rng() - 0.5) * 4.5;
      spinY[i] = (rng() - 0.5) * 4.8;
      spinZ[i] = (rng() - 0.5) * 3.8;
      swayPhase[i] = rng() * Math.PI * 2;
      swayAmp[i] = 0.45 + rng() * 0.95;

      // Mix of rectangles, slender streamers, and crisp square flakes
      const shapeRoll = rng();
      if (shapeRoll < 0.35) {
        // Streamer ribbon
        sx[i] = 0.055 + rng() * 0.03;
        sy[i] = 0.24 + rng() * 0.14;
      } else if (shapeRoll < 0.72) {
        // Classic rectangle confetti
        sx[i] = 0.095 + rng() * 0.06;
        sy[i] = 0.14 + rng() * 0.08;
      } else {
        // Square sparkle flake
        const sz = 0.1 + rng() * 0.07;
        sx[i] = sz;
        sy[i] = sz;
      }
    }

    return { x, y, z, vx, vy, vz, rx, ry, rz, spinX, spinY, spinZ, swayPhase, swayAmp, sx, sy };
  }, [count]);

  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
      }),
    [],
  );

  // Assign vibrant festive colors (weighted with shimmering gold)
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const rng = createSeededRandom(202709);
    for (let i = 0; i < count; i++) {
      const hex =
        rng() < 0.36
          ? i % 2 === 0
            ? '#ffe48f'
            : '#f5be4a'
          : CONFETTI_COLORS[Math.floor(rng() * CONFETTI_COLORS.length)];
      _color.set(hex);
      mesh.setColorAt(i, _color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count]);

  // Trigger dramatic golden fountain burst overhead at finale!
  useEffect(() => {
    if (!active || finaleBurstId === prevBurstIdRef.current) return;
    prevBurstIdRef.current = finaleBurstId;
    burstBoostRef.current = 1.0;

    const mesh = meshRef.current;
    for (let i = 0; i < count; i++) {
      const isBurstPiece = i < count * 0.65;
      if (isBurstPiece) {
        const a = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 8.2;
        state.x[i] = (Math.random() - 0.5) * 3.5;
        state.y[i] = 6.5 + Math.random() * 6.5;
        state.z[i] = (Math.random() - 0.5) * 3.5;
        state.vx[i] = Math.cos(a) * speed;
        state.vy[i] = 3.2 + Math.random() * 6.8;
        state.vz[i] = Math.sin(a) * speed;
        // Enrich burst wave with bright shimmering gold
        if (mesh && Math.random() < 0.58) {
          _color.set(Math.random() < 0.5 ? '#ffe79c' : '#ffcf5d');
          mesh.setColorAt(i, _color);
        }
      }
    }
    if (mesh?.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [finaleBurstId, active, count, state]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((clockState, rawDelta) => {
    const mesh = meshRef.current;
    if (!mesh || !active) return;

    const dt = Math.min(rawDelta, 0.05);
    const t = clockState.clock.elapsedTime;
    const isFinale = celebrationPhase === 'finale';
    const isCountdown = celebrationPhase === 'countdown';

    // Keep gentle opacity in ambient mode, full vivid shower in finale!
    const targetOpacity = isFinale ? 0.96 : isCountdown ? 0.72 : 0.24;
    material.opacity = THREE.MathUtils.lerp(material.opacity, targetOpacity, dt * 3);

    burstBoostRef.current = Math.max(0, burstBoostRef.current - dt * 0.28);

    // Subtle shifting midnight ocean breeze
    const windX = Math.sin(t * 0.42) * 0.65;
    const windZ = Math.cos(t * 0.34) * 0.45;
    const activeCount = isFinale ? count : isCountdown ? Math.round(count * 0.55) : Math.round(count * 0.2);

    for (let i = 0; i < count; i++) {
      if (i >= activeCount) {
        _dummy.position.set(0, -999, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      // Gravity + aerodynamic flutter drag
      state.vy[i] = Math.max(state.vy[i] - 3.6 * dt, -2.2 - (i % 5) * 0.22);
      state.vx[i] *= Math.pow(0.965, dt * 60);
      state.vz[i] *= Math.pow(0.965, dt * 60);

      const flutterX = Math.sin(t * 2.1 + state.swayPhase[i]) * state.swayAmp[i];
      const flutterZ = Math.cos(t * 1.85 + state.swayPhase[i] * 1.3) * state.swayAmp[i] * 0.75;

      state.x[i] += (state.vx[i] + windX + flutterX) * dt;
      state.y[i] += state.vy[i] * dt;
      state.z[i] += (state.vz[i] + windZ + flutterZ) * dt;

      state.rx[i] += state.spinX[i] * dt;
      state.ry[i] += state.spinY[i] * dt;
      state.rz[i] += state.spinZ[i] * dt;

      // Recycle seamlessly overhead once below plaza water/floor height
      if (state.y[i] < 1.2) {
        const r = Math.random() * 14.5;
        const a = Math.random() * Math.PI * 2;
        state.x[i] = Math.cos(a) * r;
        state.y[i] = 19 + Math.random() * 12;
        state.z[i] = Math.sin(a) * r;
        state.vx[i] = (Math.random() - 0.5) * 0.5;
        state.vy[i] = -(1.4 + Math.random() * 1.5);
        state.vz[i] = (Math.random() - 0.5) * 0.5;
      }

      _dummy.position.set(state.x[i], state.y[i], state.z[i]);
      _dummy.rotation.set(state.rx[i], state.ry[i], state.rz[i]);
      _dummy.scale.set(state.sx[i], state.sy[i], 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      name="new-year-confetti"
      args={[geometry, material, count]}
      frustumCulled={false}
      renderOrder={7}
      visible={active}
    />
  );
}

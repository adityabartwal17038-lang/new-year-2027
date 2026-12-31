import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { celebrationAudio } from '@/src/audio/celebrationAudio';
import type { CruiseDeckPose } from '@/src/scene/attractions/LuxuryCruiseShip';
import type { CelebrationPhase } from '@/src/types/experience';

interface FireworksSystemProps {
  active: boolean;
  celebrationPhase: CelebrationPhase;
  finaleBurstId: number;
  crackerBurstId?: number;
  isWheelRiding?: boolean;
  isCruising?: boolean;
  cruiseDeckPoseRef?: RefObject<CruiseDeckPose>;
  isMobile: boolean;
  pixelRatio: number;
}

type BurstPattern = 'peony' | 'ring' | 'willow' | 'chrysanthemum' | 'heart';

interface Rocket {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  fuse: number;
  color: THREE.Color;
  secondaryColor: THREE.Color;
  pattern: BurstPattern;
  scale: number;
  trailTimer: number;
}

// Launch pads spaced naturally around the island perimeter & harbor cove
const LAUNCH_SITES: readonly [number, number, number][] = [
  [-15, 2.2, -14],
  [14, 2.4, -15],
  [-18, 1.8, 3],
  [18, 1.9, 1],
  [-4, 3.2, -20],
  [6, 3.0, -21],
  [-11, 2.0, -9],
  [12, 2.0, -10],
];

const PALETTE_HEX = [
  '#ffe39a', // warm celebration gold
  '#b48cff', // vibrant violet
  '#6bc8ff', // electric midnight blue
  '#ff78b8', // rose magenta pink
  '#fff8ea', // crisp starlight white
  '#ffd06b', // deep champagne gold
  '#9e6bff', // royal amethyst
];

const PATTERNS: readonly BurstPattern[] = ['peony', 'ring', 'willow', 'chrysanthemum', 'heart'];

/**
 * Performant BufferGeometry + GLSL ShaderMaterial 3D Fireworks System:
 * - Rockets climb upward from 8 island sites leaving glowing golden trails
 * - 5 explosion patterns (peony, dual-ring, golden willow, chrysanthemum, heart)
 * - Gravity, atmospheric drag, organic fading, random sizes & colors
 * - Zero allocations inside useFrame via ring-buffered particle arrays
 */
export function FireworksSystem({
  active,
  celebrationPhase,
  finaleBurstId,
  crackerBurstId = 0,
  isWheelRiding = false,
  isCruising = false,
  cruiseDeckPoseRef,
  isMobile,
  pixelRatio,
}: FireworksSystemProps) {
  const maxParticles = isMobile ? 2200 : 4400;
  const maxRockets = isMobile ? 10 : 16;

  // Pre-allocated flat typed arrays (zero per-frame GC)
  const sim = useMemo(() => {
    const positions = new Float32Array(maxParticles * 3);
    const colors = new Float32Array(maxParticles * 3);
    const sizes = new Float32Array(maxParticles);
    const alphas = new Float32Array(maxParticles);

    const vx = new Float32Array(maxParticles);
    const vy = new Float32Array(maxParticles);
    const vz = new Float32Array(maxParticles);
    const age = new Float32Array(maxParticles);
    const life = new Float32Array(maxParticles);
    const drag = new Float32Array(maxParticles);
    const gravScale = new Float32Array(maxParticles);
    const baseSize = new Float32Array(maxParticles);
    const isTrail = new Uint8Array(maxParticles);

    // Park unused particles safely off-camera
    for (let i = 0; i < maxParticles; i++) {
      positions[i * 3 + 1] = -999;
      age[i] = 10;
      life[i] = 1;
      alphas[i] = 0;
    }

    const rockets: Rocket[] = Array.from({ length: maxRockets }, () => ({
      active: false,
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      fuse: 1,
      color: new THREE.Color('#ffe39a'),
      secondaryColor: new THREE.Color('#ffffff'),
      pattern: 'peony',
      scale: 1,
      trailTimer: 0,
    }));

    return {
      positions,
      colors,
      sizes,
      alphas,
      vx,
      vy,
      vz,
      age,
      life,
      drag,
      gravScale,
      baseSize,
      isTrail,
      rockets,
      cursor: 0,
    };
  }, [maxParticles, maxRockets]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sim.positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(sim.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sim.sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(sim.alphas, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 18, -10), 110);
    return geo;
  }, [sim]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uPixelRatio: { value: Math.min(pixelRatio, 2) },
        },
        vertexShader: /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aAlpha;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = aColor;
            vAlpha = aAlpha;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float dist = max(-mvPosition.z, 2.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (195.0 / dist), 1.0, 56.0);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            if (vAlpha <= 0.01) discard;
            vec2 c = gl_PointCoord - vec2(0.5);
            float d = length(c);
            if (d > 0.5) discard;
            float core = smoothstep(0.5, 0.0, d);
            float hot = smoothstep(0.22, 0.0, d);
            vec3 finalColor = mix(vColor, vec3(1.0, 0.99, 0.95), hot * 0.68) * 1.45;
            gl_FragColor = vec4(finalColor, pow(core, 1.55) * vAlpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [pixelRatio],
  );

  useEffect(() => {
    material.uniforms.uPixelRatio.value = Math.min(pixelRatio, 2);
  }, [material, pixelRatio]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  const spawnParticle = (
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    r: number,
    g: number,
    b: number,
    life: number,
    size: number,
    drag: number,
    gravScale: number,
    isTrail: number,
  ) => {
    const idx = sim.cursor;
    sim.cursor = (sim.cursor + 1) % maxParticles;

    sim.positions[idx * 3] = x;
    sim.positions[idx * 3 + 1] = y;
    sim.positions[idx * 3 + 2] = z;
    sim.colors[idx * 3] = r;
    sim.colors[idx * 3 + 1] = g;
    sim.colors[idx * 3 + 2] = b;
    sim.vx[idx] = vx;
    sim.vy[idx] = vy;
    sim.vz[idx] = vz;
    sim.age[idx] = 0;
    sim.life[idx] = life;
    sim.baseSize[idx] = size;
    sim.sizes[idx] = size;
    sim.alphas[idx] = 1;
    sim.drag[idx] = drag;
    sim.gravScale[idx] = gravScale;
    sim.isTrail[idx] = isTrail;
  };

  const launchRocket = (
    forcedSiteIdx?: number,
    forcedPattern?: BurstPattern,
    forcedScale?: number,
    forcedColorHex?: string,
  ) => {
    const slot = sim.rockets.find((r) => !r.active);
    if (!slot) return;

    const siteIdx =
      forcedSiteIdx !== undefined
        ? forcedSiteIdx % LAUNCH_SITES.length
        : Math.floor(Math.random() * LAUNCH_SITES.length);
    const [sx, sy, sz] = LAUNCH_SITES[siteIdx];

    const c1Hex = forcedColorHex ?? PALETTE_HEX[Math.floor(Math.random() * PALETTE_HEX.length)];
    const c2Hex = PALETTE_HEX[Math.floor(Math.random() * PALETTE_HEX.length)];

    slot.active = true;
    slot.x = sx + (Math.random() - 0.5) * 3.2;
    slot.y = sy;
    slot.z = sz + (Math.random() - 0.5) * 2.8;
    // Slight inward arc toward the dramatic sky above the island plaza
    slot.vx = -slot.x * (0.06 + Math.random() * 0.08) + (Math.random() - 0.5) * 2.6;
    slot.vy = 18.5 + Math.random() * 6.5;
    slot.vz = -slot.z * (0.05 + Math.random() * 0.06) + (Math.random() - 0.5) * 2.2;
    slot.age = 0;
    slot.fuse = 0.88 + Math.random() * 0.42;
    slot.color.set(c1Hex);
    slot.secondaryColor.set(c2Hex);
    slot.pattern = forcedPattern ?? PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    slot.scale = forcedScale ?? 0.85 + Math.random() * 0.52;
    slot.trailTimer = 0;
  };

  const launchShipRocket = (
    forcedPattern?: BurstPattern,
    forcedScale?: number,
    forcedColorHex?: string,
  ) => {
    const slot = sim.rockets.find((r) => !r.active);
    const ship = cruiseDeckPoseRef?.current;
    if (!slot || !ship) return;

    // Launch from alternating flanks & stern of the moving luxury cruise ship
    const cosR = Math.cos(ship.rotY);
    const sinR = Math.sin(ship.rotY);
    const localX = -4.2 + Math.random() * 2.5;
    const localZ = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 0.6);
    const sx = ship.shipX + localX * cosR + localZ * sinR;
    const sz = ship.shipZ - localX * sinR + localZ * cosR;

    const c1Hex = forcedColorHex ?? PALETTE_HEX[Math.floor(Math.random() * PALETTE_HEX.length)];
    const c2Hex = PALETTE_HEX[Math.floor(Math.random() * PALETTE_HEX.length)];

    slot.active = true;
    slot.x = sx;
    slot.y = ship.shipY + 3.4;
    slot.z = sz;
    // Slight inward fan toward the moonlit sky right above the proposal bow!
    const rad = Math.hypot(ship.shipX, ship.shipZ) || 1;
    const inX = -ship.shipX / rad;
    const inZ = -ship.shipZ / rad;
    slot.vx = inX * (1.2 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.0;
    slot.vy = 17.5 + Math.random() * 4.5;
    slot.vz = inZ * (1.2 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.0;
    slot.age = 0;
    slot.fuse = 0.85 + Math.random() * 0.35;
    slot.color.set(c1Hex);
    slot.secondaryColor.set(c2Hex);
    slot.pattern = forcedPattern ?? PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    slot.scale = forcedScale ?? 1.15 + Math.random() * 0.3;
    slot.trailTimer = 0;
  };

  const explodeRocket = (rocket: Rocket) => {
    const { x, y, z, color, secondaryColor, pattern, scale } = rocket;
    const densityMult = isMobile ? 0.58 : 1.0;

    // Trigger subtle audio pop synchronized to actual burst
    celebrationAudio.triggerFireworkBurst(Math.min(1, scale * 0.72));

    // Bright central flash core
    for (let i = 0; i < Math.round(14 * densityMult); i++) {
      spawnParticle(
        x + (Math.random() - 0.5) * 0.3,
        y + (Math.random() - 0.5) * 0.3,
        z + (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 2.6,
        (Math.random() - 0.5) * 2.6,
        (Math.random() - 0.5) * 2.6,
        1.0,
        0.97,
        0.9,
        0.28 + Math.random() * 0.16,
        4.6 * scale,
        0.9,
        0.1,
        0,
      );
    }

    if (pattern === 'peony') {
      const count = Math.round(130 * densityMult * Math.min(scale, 1.35));
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (6.8 + Math.random() * 3.8) * scale;
        const useSecond = i % 5 === 0;
        const c = useSecond ? secondaryColor : color;
        spawnParticle(
          x,
          y,
          z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          c.r,
          c.g,
          c.b,
          1.45 + Math.random() * 0.75,
          1.95 + Math.random() * 1.15,
          0.952,
          0.55,
          0,
        );
      }
    } else if (pattern === 'ring') {
      const ringCount = Math.round(92 * densityMult);
      const tiltX = (Math.random() - 0.5) * 0.8;
      const tiltZ = (Math.random() - 0.5) * 0.8;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ));
      const v = new THREE.Vector3();

      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const speed = (8.8 + (Math.random() - 0.5) * 0.9) * scale;
        v.set(Math.cos(a) * speed, 0, Math.sin(a) * speed).applyQuaternion(q);
        spawnParticle(
          x,
          y,
          z,
          v.x,
          v.y,
          v.z,
          color.r,
          color.g,
          color.b,
          1.55 + Math.random() * 0.45,
          2.2 + Math.random() * 0.8,
          0.955,
          0.42,
          0,
        );
        // Inner accent ring in secondary color
        if (i % 2 === 0) {
          v.set(Math.cos(a) * speed * 0.54, 0, Math.sin(a) * speed * 0.54).applyQuaternion(q);
          spawnParticle(
            x,
            y,
            z,
            v.x,
            v.y,
            v.z,
            secondaryColor.r,
            secondaryColor.g,
            secondaryColor.b,
            1.25 + Math.random() * 0.4,
            1.9,
            0.948,
            0.46,
            0,
          );
        }
      }
    } else if (pattern === 'willow') {
      const count = Math.round(145 * densityMult);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = (5.2 + Math.random() * 4.2) * scale;
        spawnParticle(
          x,
          y,
          z,
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 1.4,
          Math.sin(phi) * Math.sin(theta) * speed,
          1.0,
          0.84 + Math.random() * 0.14,
          0.46 + Math.random() * 0.25,
          2.1 + Math.random() * 0.9,
          1.85 + Math.random() * 0.9,
          0.94,
          0.95,
          0,
        );
      }
    } else if (pattern === 'chrysanthemum') {
      const rays = isMobile ? 16 : 24;
      const perRay = isMobile ? 5 : 7;
      for (let r = 0; r < rays; r++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const dx = Math.sin(phi) * Math.cos(theta);
        const dy = Math.cos(phi);
        const dz = Math.sin(phi) * Math.sin(theta);
        for (let k = 0; k < perRay; k++) {
          const speed = (4.0 + k * 1.45) * scale;
          const tip = k === perRay - 1;
          const cr = tip ? 1.0 : color.r;
          const cg = tip ? 0.98 : color.g;
          const cb = tip ? 0.95 : color.b;
          spawnParticle(
            x,
            y,
            z,
            dx * speed,
            dy * speed,
            dz * speed,
            cr,
            cg,
            cb,
            1.4 + k * 0.1,
            tip ? 2.6 : 1.7,
            0.956,
            0.52,
            0,
          );
        }
      }
    } else {
      // Adorable New Year heart silhouette burst in rose-pink / warm gold!
      const count = Math.round(98 * densityMult);
      const yaw = (Math.random() - 0.5) * 0.7;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) * 0.45 * scale;
        const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.45 * scale;
        const rx = hx * cosY;
        const rz = hx * sinY + (Math.random() - 0.5) * 0.8;
        spawnParticle(
          x,
          y,
          z,
          rx,
          hy,
          rz,
          color.r,
          color.g,
          color.b,
          1.75 + Math.random() * 0.35,
          2.4,
          0.96,
          0.32,
          0,
        );
      }
    }
  };

  const launchCooldownRef = useRef(0.6);
  const prevFinaleBurstRef = useRef(finaleBurstId);
  const prevCrackerBurstRef = useRef(crackerBurstId);

  // Trigger massive synchronized multi-rocket grand finale volley right at 0!
  useEffect(() => {
    if (!active || finaleBurstId === prevFinaleBurstRef.current) return;
    prevFinaleBurstRef.current = finaleBurstId;

    launchRocket(0, 'willow', 1.48, '#ffe39a');
    launchRocket(1, 'peony', 1.42, '#ff78b8');
    launchRocket(4, 'heart', 1.38, '#ff78b8');
    launchRocket(5, 'ring', 1.45, '#b48cff');
    launchRocket(2, 'chrysanthemum', 1.35, '#6bc8ff');
    launchRocket(3, 'willow', 1.48, '#fff6dc');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finaleBurstId, active]);

  // Burst joyful crackers right over the Giant Wheel the instant couple sits inside!
  useEffect(() => {
    if (!active || crackerBurstId === prevCrackerBurstRef.current) return;
    prevCrackerBurstRef.current = crackerBurstId;

    launchRocket(1, 'chrysanthemum', 1.32, '#ffe39a');
    launchRocket(5, 'heart', 1.28, '#ff78b8');
    launchRocket(7, 'ring', 1.3, '#b48cff');
    launchRocket(4, 'willow', 1.26, '#fff6dc');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crackerBurstId, active]);

  const prevCruisingRef = useRef(isCruising);

  // Instant romantic firecracker volley launched straight from the ship on boarding!
  useEffect(() => {
    const prev = prevCruisingRef.current;
    prevCruisingRef.current = isCruising;
    if (!active || !isCruising || prev === isCruising) return;

    launchShipRocket('heart', 1.32, '#ff78b8');
    launchShipRocket('willow', 1.28, '#ffe39a');
    launchShipRocket('ring', 1.25, '#b48cff');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCruising, active]);

  useFrame((_, rawDelta) => {
    if (!active) return;
    const dt = Math.min(rawDelta, 0.05);

    // 1. Paced automatic rocket launches matched to celebration phase, Giant Wheel, or Cruise Voyage
    launchCooldownRef.current -= dt;
    if (launchCooldownRef.current <= 0) {
      if (celebrationPhase === 'finale') {
        launchRocket();
        if (Math.random() < 0.72) launchRocket();
        launchCooldownRef.current = isMobile ? 0.52 + Math.random() * 0.35 : 0.34 + Math.random() * 0.28;
      } else if (isCruising && cruiseDeckPoseRef?.current) {
        launchShipRocket(Math.random() < 0.35 ? 'heart' : undefined, 1.22);
        if (!isMobile || Math.random() < 0.55) {
          launchShipRocket(undefined, 1.15);
        }
        launchCooldownRef.current = isMobile ? 1.35 + Math.random() * 0.45 : 0.95 + Math.random() * 0.4;
      } else if (isWheelRiding) {
        launchRocket(1, undefined, 1.22);
        launchRocket(Math.random() < 0.5 ? 5 : 7, undefined, 1.18);
        launchCooldownRef.current = isMobile ? 1.45 + Math.random() * 0.55 : 1.05 + Math.random() * 0.45;
      } else if (celebrationPhase === 'countdown') {
        launchRocket();
        launchCooldownRef.current = 0.72 + Math.random() * 0.45;
      } else {
        // Gentle magical ambient sky fireworks while exploring the island
        launchRocket();
        launchCooldownRef.current = isMobile ? 2.6 + Math.random() * 1.8 : 1.9 + Math.random() * 1.4;
      }
    }

    // 2. Step climbing rockets & emit glowing tail spark trails
    for (let i = 0; i < sim.rockets.length; i++) {
      const r = sim.rockets[i];
      if (!r.active) continue;

      r.age += dt;
      r.vy -= 9.2 * dt; // Gravity pull
      r.vx *= 0.992;
      r.vz *= 0.992;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      r.trailTimer -= dt;
      if (r.trailTimer <= 0) {
        r.trailTimer = 0.022;
        spawnParticle(
          r.x + (Math.random() - 0.5) * 0.14,
          r.y,
          r.z + (Math.random() - 0.5) * 0.14,
          (Math.random() - 0.5) * 0.65,
          -1.8 - Math.random() * 1.1,
          (Math.random() - 0.5) * 0.65,
          1.0,
          0.86,
          0.54,
          0.36 + Math.random() * 0.18,
          1.55,
          0.92,
          0.3,
          1,
        );
      }

      if (r.age >= r.fuse || r.vy <= 1.2) {
        r.active = false;
        explodeRocket(r);
      }
    }

    // 3. Step all burst & trail sparks in-place
    const gravity = 4.6;
    for (let i = 0; i < maxParticles; i++) {
      if (sim.age[i] >= sim.life[i]) {
        if (sim.alphas[i] !== 0) {
          sim.alphas[i] = 0;
          sim.positions[i * 3 + 1] = -999;
        }
        continue;
      }

      sim.age[i] += dt;
      const t = sim.age[i] / sim.life[i];
      if (t >= 1) {
        sim.alphas[i] = 0;
        sim.positions[i * 3 + 1] = -999;
        continue;
      }

      const d = Math.pow(sim.drag[i], dt * 60);
      sim.vx[i] *= d;
      sim.vy[i] = sim.vy[i] * d - gravity * sim.gravScale[i] * dt;
      sim.vz[i] *= d;

      sim.positions[i * 3] += sim.vx[i] * dt;
      sim.positions[i * 3 + 1] += sim.vy[i] * dt;
      sim.positions[i * 3 + 2] += sim.vz[i] * dt;

      // Subtle late-life sparkle twinkle
      const twinkle = sim.isTrail[i] === 0 && t > 0.55 ? 0.72 + Math.sin(i * 12.7 + sim.age[i] * 26) * 0.28 : 1;
      sim.alphas[i] = Math.pow(1 - t, 1.45) * twinkle;
      sim.sizes[i] = sim.baseSize[i] * (sim.isTrail[i] === 1 ? 1 - t * 0.7 : 1 - t * 0.32);
    }

    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aColor.needsUpdate = true;
    geometry.attributes.aSize.needsUpdate = true;
    geometry.attributes.aAlpha.needsUpdate = true;
  });

  return (
    <points
      name="new-year-fireworks"
      geometry={geometry}
      material={material}
      frustumCulled={false}
      renderOrder={8}
      visible={active}
    />
  );
}

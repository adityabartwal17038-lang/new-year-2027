import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createSeededRandom } from '@/src/utils/webgl';

interface StreakState {
  active: boolean;
  progress: number;
  cooldown: number;
  duration: number;
  start: THREE.Vector3;
  direction: THREE.Vector3;
  length: number;
}

const STREAK_COUNT = 3;

const TRAIL_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    // Taper from sharp bright head (x = 1) to soft vanished tail (x = 0)
    float along = pow(vUv.x, 2.2);
    float across = exp(-pow((vUv.y - 0.5) * 4.5, 2.0));
    float headBoost = smoothstep(0.84, 1.0, vUv.x) * 0.9;
    float alpha = (along * 0.72 + headBoost) * across * uOpacity;
    vec3 col = mix(uColor, vec3(1.0, 0.98, 0.92), smoothstep(0.65, 1.0, vUv.x));
    gl_FragColor = vec4(col, alpha);
  }
`;

// Reusable module-scope math objects (zero allocations inside useFrame)
const _headPos = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _unitX = new THREE.Vector3(1, 0, 0);

export function ShootingStars() {
  const meshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const rngRef = useRef<() => number>(createSeededRandom(4202027));

  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 0.14), []);

  const materials = useMemo(
    () =>
      Array.from({ length: STREAK_COUNT }, () =>
        new THREE.ShaderMaterial({
          uniforms: {
            uOpacity: { value: 0 },
            uColor: { value: new THREE.Color('#f6df9d') },
          },
          vertexShader: TRAIL_VERTEX_SHADER,
          fragmentShader: TRAIL_FRAGMENT_SHADER,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
        }),
      ),
    [],
  );

  const statesRef = useRef<StreakState[]>(
    Array.from({ length: STREAK_COUNT }, (_, idx) => ({
      active: false,
      progress: 0,
      cooldown: 1.8 + idx * 3.1,
      duration: 1.2,
      start: new THREE.Vector3(),
      direction: new THREE.Vector3(-0.92, -0.35, 0.12).normalize(),
      length: 5.5,
    })),
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      materials.forEach((m) => m.dispose());
    };
  }, [geometry, materials]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const rng = rngRef.current;

    for (let i = 0; i < STREAK_COUNT; i++) {
      const state = statesRef.current[i];
      const mesh = meshRefs.current[i];
      const material = materials[i];
      if (!mesh || !material) continue;

      if (!state.active) {
        state.cooldown -= delta;
        if (state.cooldown <= 0) {
          state.active = true;
          state.progress = 0;
          state.duration = 0.95 + rng() * 0.7;
          state.length = 4.2 + rng() * 3.4;

          // Spawn across upper distant midnight horizon
          state.start.set(
            (rng() - 0.15) * 90,
            28 + rng() * 34,
            -68 - rng() * 44,
          );
          const dirX = -0.82 - rng() * 0.25;
          const dirY = -0.28 - rng() * 0.24;
          const dirZ = (rng() - 0.5) * 0.12;
          state.direction.set(dirX, dirY, dirZ).normalize();

          _targetQuat.setFromUnitVectors(_unitX, state.direction);
          mesh.quaternion.copy(_targetQuat);
          mesh.scale.set(state.length, 1, 1);
        } else {
          material.uniforms.uOpacity.value = 0;
          mesh.visible = false;
          continue;
        }
      }

      mesh.visible = true;
      state.progress += delta / state.duration;
      if (state.progress >= 1) {
        state.active = false;
        state.cooldown = 3.2 + rng() * 5.2;
        material.uniforms.uOpacity.value = 0;
        mesh.visible = false;
        continue;
      }

      const travel = state.progress * 26;
      _headPos.copy(state.start).addScaledVector(state.direction, travel);
      mesh.position.copy(_headPos);

      // Smooth fade-in and fade-out envelope
      const envelope = Math.sin(state.progress * Math.PI);
      material.uniforms.uOpacity.value = envelope * 0.85;
    }
  });

  return (
    <group name="shooting-stars">
      {materials.map((mat, index) => (
        <mesh
          key={index}
          ref={(el) => {
            meshRefs.current[index] = el;
          }}
          geometry={geometry}
          material={mat}
          visible={false}
          frustumCulled={false}
        />
      ))}
    </group>
  );
}

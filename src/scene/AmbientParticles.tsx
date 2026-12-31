import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '@/src/config/experienceConfig';
import { createSeededRandom } from '@/src/utils/webgl';

const DUST_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aDrift;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;

    // Gentle vertical rise wrapping continuously in a midnight volume
    float heightSpan = 24.0;
    float yOffset = mod(position.y + uTime * aSpeed * 0.42 + heightSpan * 0.5, heightSpan) - heightSpan * 0.5;
    float xSway = sin(uTime * 0.35 + aPhase) * aDrift;
    float zSway = cos(uTime * 0.28 + aPhase * 1.3) * aDrift * 0.65;

    vec3 animatedPos = vec3(position.x + xSway, yOffset, position.z + zSway);

    // Smooth fade near top and bottom boundaries so particles never pop
    float edgeFade = smoothstep(-12.0, -7.5, yOffset) * (1.0 - smoothstep(7.5, 12.0, yOffset));
    float pulse = 0.58 + 0.42 * sin(uTime * (0.9 + aSpeed * 0.7) + aPhase);
    vAlpha = edgeFade * pulse;

    vec4 mvPosition = modelViewMatrix * vec4(animatedPos, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * (52.0 / max(-mvPosition.z, 2.0)), 1.5, 36.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const DUST_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Soft glowing bokeh orb with warm bright center
    float core = exp(-d * d * 18.0);
    float soft = pow(max(0.0, 1.0 - d * 2.0), 2.4);
    float alpha = (core * 0.75 + soft * 0.42) * vAlpha;

    gl_FragColor = vec4(vColor, alpha);
  }
`;

interface AmbientParticlesProps {
  count: number;
  pixelRatio: number;
}

export function AmbientParticles({ count, pixelRatio }: AmbientParticlesProps) {
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  const geometry = useMemo(() => {
    const rng = createSeededRandom(9002027);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);

    const palette = [
      new THREE.Color(SCENE_PALETTE.goldCore),
      new THREE.Color(SCENE_PALETTE.goldWarm),
      new THREE.Color(SCENE_PALETTE.goldSoft),
      new THREE.Color(SCENE_PALETTE.auroraViolet),
      new THREE.Color('#c7b8ff'),
    ];

    for (let i = 0; i < count; i++) {
      // Spread throughout foreground-to-midground sky & island volume
      positions[i * 3] = (rng() - 0.5) * 68;
      positions[i * 3 + 1] = rng() * 54;
      positions[i * 3 + 2] = -36 + rng() * 82;

      const pick = rng();
      const color =
        pick < 0.36
          ? palette[0]
          : pick < 0.62
            ? palette[1]
            : pick < 0.78
              ? palette[2]
              : pick < 0.9
                ? palette[3]
                : palette[4];

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      sizes[i] = 1.6 + rng() * 3.8;
      phases[i] = rng() * Math.PI * 2;
      speeds[i] = 0.28 + rng() * 0.65;
      drifts[i] = 0.35 + rng() * 1.15;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: pixelRatio },
        },
        vertexShader: DUST_VERTEX_SHADER,
        fragmentShader: DUST_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    material.uniforms.uPixelRatio.value = pixelRatio;
  }, [material, pixelRatio]);

  useEffect(() => {
    materialRef.current = material;
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, rawDelta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += Math.min(rawDelta, 0.05);
    }
  });

  return <points name="ambient-golden-dust" geometry={geometry} material={material} />;
}

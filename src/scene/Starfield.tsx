import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '@/src/config/experienceConfig';
import { createSeededRandom } from '@/src/utils/webgl';

const STAR_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;

    // Gentle multi-harmonic twinkling
    float wave = sin(uTime * aSpeed + aPhase) * 0.5 + 0.5;
    float shimmer = sin(uTime * (aSpeed * 2.13) + aPhase * 1.7) * 0.5 + 0.5;
    vTwinkle = 0.35 + 0.65 * (wave * 0.72 + shimmer * 0.28);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float distScale = 210.0 / max(-mvPosition.z, 1.0);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale * (0.85 + 0.25 * vTwinkle), 1.0, 22.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // Crisp luminous core + soft atmospheric halo
    float core = exp(-dist * dist * 34.0);
    float halo = pow(max(0.0, 1.0 - dist * 2.0), 3.0) * 0.55;
    float alpha = (core + halo) * vTwinkle;

    gl_FragColor = vec4(vColor * (0.85 + core * 0.55), alpha);
  }
`;

interface StarfieldProps {
  count: number;
  pixelRatio: number;
  isWarping: boolean;
}

export function Starfield({ count, pixelRatio, isWarping }: StarfieldProps) {
  const pointsRef = useRef<THREE.Points | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  const geometry = useMemo(() => {
    const rng = createSeededRandom(20270101);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);

    const palette = [
      new THREE.Color(SCENE_PALETTE.starCool),
      new THREE.Color('#ffffff'),
      new THREE.Color(SCENE_PALETTE.starViolet),
      new THREE.Color(SCENE_PALETTE.goldCore),
      new THREE.Color('#b6c8ff'),
    ];

    for (let i = 0; i < count; i++) {
      // Distribute stars evenly on a deep spherical shell surrounding the camera
      const u = rng();
      const v = rng();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const radius = 96 + rng() * 84;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.85 + 6;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      // Weighted color palette: mostly cool/white, accents of violet & warm gold
      const pick = rng();
      let color: THREE.Color;
      if (pick < 0.42) color = palette[0];
      else if (pick < 0.72) color = palette[1];
      else if (pick < 0.86) color = palette[2];
      else if (pick < 0.96) color = palette[3];
      else color = palette[4];

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      // Occasional brighter hero stars
      const isBright = rng() > 0.91;
      sizes[i] = isBright ? 1.85 + rng() * 1.45 : 0.45 + rng() * 0.95;
      phases[i] = rng() * Math.PI * 2;
      speeds[i] = 0.65 + rng() * 1.85;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    return geo;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: pixelRatio },
        },
        vertexShader: STAR_VERTEX_SHADER,
        fragmentShader: STAR_FRAGMENT_SHADER,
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
    const delta = Math.min(rawDelta, 0.05);
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta;
    }
    if (pointsRef.current) {
      const spinMultiplier = isWarping ? 2.4 : 1;
      pointsRef.current.rotation.y += delta * 0.009 * spinMultiplier;
      pointsRef.current.rotation.x += delta * 0.002 * spinMultiplier;
    }
  });

  return <points ref={pointsRef} name="celestial-starfield" geometry={geometry} material={material} />;
}

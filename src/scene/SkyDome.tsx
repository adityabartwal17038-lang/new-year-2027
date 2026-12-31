import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SCENE_PALETTE } from '@/src/config/experienceConfig';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDirection;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDirection = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uMidSky;
  uniform vec3 uHorizonViolet;
  uniform vec3 uHorizonIndigo;
  uniform vec3 uAuroraViolet;
  uniform vec3 uAuroraIndigo;
  uniform vec3 uGoldGlow;

  varying vec3 vWorldDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      value += amp * noise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 dir = normalize(vWorldDirection);
    float elev = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

    // Base midnight vertical gradient
    float lowerBand = smoothstep(0.0, 0.48, elev);
    float upperBand = smoothstep(0.42, 0.96, elev);

    vec3 horizonMix = mix(uHorizonIndigo, uHorizonViolet, 0.52 + 0.3 * sin(dir.x * 2.1 + uTime * 0.03));
    vec3 col = mix(horizonMix, uMidSky, lowerBand);
    col = mix(col, uZenith, upperBand);

    // Gentle ethereal nebula / aurora wisps across the mid-upper dome
    vec2 skyUv = vec2(dir.x * 2.1 + dir.z * 0.8, dir.y * 2.6);
    float n1 = fbm(skyUv + vec2(uTime * 0.018, -uTime * 0.01));
    float n2 = fbm(skyUv * 1.65 - vec2(uTime * 0.012, uTime * 0.008));

    float bandMask = smoothstep(0.18, 0.52, elev) * (1.0 - smoothstep(0.62, 0.98, elev));
    float ribbon = smoothstep(0.38, 0.78, n1 * 0.65 + n2 * 0.45);
    col += uAuroraViolet * ribbon * bandMask * 0.24;
    col += uAuroraIndigo * smoothstep(0.45, 0.82, n2) * bandMask * 0.16;

    // Subtle warm golden glow rising near the center-low horizon (where Stage 2's world rests)
    vec3 goldAnchor = normalize(vec3(0.0, -0.04, -1.0));
    float angularDist = max(0.0, dot(dir, goldAnchor));
    float horizonHalo = pow(angularDist, 7.0) * smoothstep(0.68, 0.28, elev);
    float coreWarmth = pow(angularDist, 24.0) * smoothstep(0.58, 0.42, abs(dir.y + 0.04));

    col += uGoldGlow * horizonHalo * 0.17;
    col += uGoldGlow * coreWarmth * 0.22;

    // Fine anti-banding dither
    float dither = (hash(gl_FragCoord.xy) - 0.5) * 0.008;
    col += dither;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function SkyDome() {
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);

  const geometry = useMemo(() => new THREE.SphereGeometry(210, 48, 32), []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uZenith: { value: new THREE.Color(SCENE_PALETTE.zenith) },
          uMidSky: { value: new THREE.Color(SCENE_PALETTE.midSky) },
          uHorizonViolet: { value: new THREE.Color(SCENE_PALETTE.horizonViolet) },
          uHorizonIndigo: { value: new THREE.Color(SCENE_PALETTE.horizonIndigo) },
          uAuroraViolet: { value: new THREE.Color(SCENE_PALETTE.auroraViolet) },
          uAuroraIndigo: { value: new THREE.Color(SCENE_PALETTE.auroraIndigo) },
          uGoldGlow: { value: new THREE.Color(SCENE_PALETTE.goldWarm) },
        },
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    materialRef.current = material;
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return (
    <mesh
      name="midnight-sky-dome"
      geometry={geometry}
      material={material}
      renderOrder={-10}
      frustumCulled={false}
    />
  );
}

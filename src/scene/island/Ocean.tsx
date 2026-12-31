import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export const MOON_WORLD_POSITION: [number, number, number] = [-10, 27, -76];

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vWaveHeight;

  // Efficient multi-directional Gerstner-inspired wave displacement
  float waveAt(vec2 p, float t) {
    float w1 = sin(p.x * 0.14 + p.y * 0.08 + t * 0.85) * 0.22;
    float w2 = cos(p.x * -0.09 + p.y * 0.16 + t * 0.72) * 0.17;
    float w3 = sin(p.x * 0.27 - p.y * 0.21 + t * 1.15) * 0.08;
    float w4 = cos(p.x * 0.42 + p.y * 0.37 - t * 1.45) * 0.045;
    return w1 + w2 + w3 + w4;
  }

  void main() {
    vec4 worldBase = modelMatrix * vec4(position, 1.0);
    vec2 p = worldBase.xz;

    // Calm waves slightly near the sheltered expanded island shoreline
    float dist = length(p);
    float shoreDamp = smoothstep(32.0, 50.0, dist);
    float amp = mix(0.32, 1.0, shoreDamp);

    float h = waveAt(p, uTime) * amp;
    float eps = 0.35;
    float hx = waveAt(p + vec2(eps, 0.0), uTime) * amp;
    float hz = waveAt(p + vec2(0.0, eps), uTime) * amp;

    vec3 n = normalize(vec3(h - hx, eps, h - hz));

    vec3 displaced = position;
    displaced.y += h;

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPos.xyz;
    vWaveNormal = n;
    vWaveHeight = h;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uMidColor;
  uniform vec3 uShallowColor;
  uniform vec3 uMoonDir;
  uniform vec3 uMoonTint;
  uniform vec3 uVioletReflect;
  uniform vec3 uGoldReflect;
  uniform vec3 uFogColor;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vWaveHeight;

  // Approximate organic island shoreline radius inside shader for shallow teal-indigo ring
  float approxIslandR(float angle) {
    float base = 39.5;
    float w1 = sin(angle * 2.0 + 0.5) * 2.6;
    float w2 = cos(angle * 3.0 - 0.8) * 1.85;
    float w3 = sin(angle * 5.0 + 1.9) * 0.9;
    float w4 = cos(angle * 7.0 - 0.3) * 0.45;
    float dA = atan(sin(angle - 0.8796), cos(angle - 0.8796));
    float bay = -2.4 * exp(-(dA * dA) / 0.26);
    return base + w1 + w2 + w3 + w4 + bay;
  }

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float rippleNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    vec2 p = vWorldPos.xz;
    float dist = length(p);
    float angle = atan(p.y, p.x);
    float shoreR = approxIslandR(angle);
    float shoreDelta = dist - shoreR;

    // Fine animated surface capillary ripples for crisp moonlight glitter
    float r1 = rippleNoise(p * 0.34 + vec2(uTime * 0.16, -uTime * 0.11));
    float r2 = rippleNoise(p * 0.78 - vec2(uTime * 0.12, uTime * 0.19));
    vec3 N = normalize(vWaveNormal + vec3((r1 - 0.5) * 0.18, 0.0, (r2 - 0.5) * 0.18));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uMoonDir);
    vec3 H = normalize(L + V);

    // Bright luminous turquoise-cyan shallow glow -> cobalt teal -> deep midnight sapphire
    float depthFactor = clamp(shoreDelta / 18.0, 0.0, 1.0);
    vec3 baseWater = mix(uShallowColor, uMidColor, smoothstep(0.0, 0.36, depthFactor));
    baseWater = mix(baseWater, uDeepColor, smoothstep(0.3, 1.0, depthFactor));

    // Wave crest subtle lift
    float crest = smoothstep(-0.08, 0.32, vWaveHeight);
    baseWater += vec3(0.04, 0.09, 0.16) * crest;

    // Fresnel atmospheric sky bounce
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 skyBounce = mix(uVioletReflect, uMoonTint * 0.65, 0.45);
    vec3 col = mix(baseWater, skyBounce, fresnel * 0.52);

    // Shimmering moonlight specular reflection ribbon across the ocean
    float specTight = pow(max(dot(N, H), 0.0), 110.0);
    float specSoft = pow(max(dot(N, H), 0.0), 16.0);
    col += uMoonTint * (specTight * 1.35 + specSoft * 0.24);

    // Subtle warm golden & orchid reflection radiating softly off the island shoreline
    float islandGlow = exp(-max(shoreDelta, 0.0) * 0.08) * smoothstep(-2.0, 2.0, shoreDelta);
    col += uGoldReflect * islandGlow * (0.14 + 0.08 * r1);
    col += uVioletReflect * islandGlow * 0.14;

    // Crisp luminous coastal foam surf line right at the waterline
    float foamBand = exp(-pow((shoreDelta - 0.35) * 0.85, 2.0));
    float foamBreakup = smoothstep(0.22, 0.76, r1 * 0.6 + r2 * 0.5 + sin(uTime * 1.15 - shoreDelta * 2.2) * 0.18);
    float outerRipple = exp(-pow((shoreDelta - (1.85 + sin(uTime * 0.9 + angle * 4.0) * 0.55)) * 1.05, 2.0)) * 0.48;
    float foam = clamp((foamBand * foamBreakup + outerRipple * r2) * 0.9, 0.0, 1.0);
    col = mix(col, vec3(0.84, 0.96, 1.0), foam * 0.78);

    // Horizon exponential fog blend into the midnight sky dome
    float fogFactor = 1.0 - exp(-pow(dist * 0.0086, 2.15));
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function Ocean() {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(480, 480, 128, 128);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeepColor: { value: new THREE.Color('#09194a') },
          uMidColor: { value: new THREE.Color('#11619c') },
          uShallowColor: { value: new THREE.Color('#34d5e0') },
          uMoonDir: { value: new THREE.Vector3(...MOON_WORLD_POSITION).normalize() },
          uMoonTint: { value: new THREE.Color('#dff2ff') },
          uVioletReflect: { value: new THREE.Color('#7450c2') },
          uGoldReflect: { value: new THREE.Color('#f7cf86') },
          uFogColor: { value: new THREE.Color('#100e30') },
        },
        vertexShader: OCEAN_VERTEX_SHADER,
        fragmentShader: OCEAN_FRAGMENT_SHADER,
      }),
    [],
  );

  useEffect(() => {
    matRef.current = material;
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, rawDelta) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value += Math.min(rawDelta, 0.05);
    }
  });

  return <mesh name="midnight-ocean" geometry={geometry} material={material} position={[0, 0, 0]} />;
}

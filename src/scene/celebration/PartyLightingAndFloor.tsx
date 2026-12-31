import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { celebrationAudio } from '@/src/audio/celebrationAudio';
import { PLAZA_HEIGHT, PLAZA_RADIUS } from '@/src/scene/island/terrainMath';
import type { CelebrationPhase } from '@/src/types/experience';

interface PartyLightingAndFloorProps {
  active: boolean;
  celebrationPhase: CelebrationPhase;
  isMobile: boolean;
}

const BEAM_COUNT = 6;
const BEAM_COLORS = ['#8f6bff', '#4dc3ff', '#ff74b8', '#ffd878', '#8f6bff', '#4dc3ff'];

/**
 * Transforms the Central Celebration Plaza into a radiant New Year stage while
 * keeping Leo & Maya clearly visible:
 * - Animated neon floor pattern shader with pulsating rings & moving reflections
 * - 6 volumetric moving party spotlight beams around the plaza perimeter
 * - 3 beat-synced colored dynamic point lights
 * - Subtle golden sparkle ring drifting gently around the dancing couple
 * - Soft overhead golden-violet bloom glow aura during the grand finale
 */
export function PartyLightingAndFloor({
  active,
  celebrationPhase,
  isMobile,
}: PartyLightingAndFloorProps) {
  const beamGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const dynamicLightsRef = useRef<(THREE.PointLight | null)[]>([]);
  const finaleGlowRef = useRef<THREE.Mesh | null>(null);

  // 1. Animated neon celebration dance floor shader overlay (zero z-fighting)
  const floorGeo = useMemo(() => new THREE.CircleGeometry(PLAZA_RADIUS - 0.18, 64), []);
  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBeat: { value: 0.2 },
          uIntensity: { value: 0.35 },
          uFinale: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uBeat;
          uniform float uIntensity;
          uniform float uFinale;
          varying vec2 vUv;

          void main() {
            vec2 p = vUv * 2.0 - 1.0;
            float r = length(p);
            if (r > 1.0) discard;
            float angle = atan(p.y, p.x);

            // Expanding neon pulse rings synced to music beat
            float pulseRing1 = smoothstep(0.055, 0.0, abs(fract(r * 2.2 - uTime * 0.42) - 0.5) - 0.02);
            float pulseRing2 = smoothstep(0.04, 0.0, abs(r - (0.34 + 0.06 * uBeat)));
            float outerRim = smoothstep(0.08, 0.0, abs(r - 0.89));

            // Rotating geometric starlight spokes / dance stage rays
            float spokes = pow(abs(cos(angle * 6.0 + uTime * 0.35)), 8.0) * smoothstep(0.18, 0.9, r) * (1.0 - smoothstep(0.88, 1.0, r));

            // Soft moving dual-color reflection sweeps across the floor
            float sweep1 = 0.5 + 0.5 * sin(angle * 2.0 - uTime * 1.15);
            float sweep2 = 0.5 + 0.5 * cos(angle * 3.0 + uTime * 0.92);

            vec3 violet = vec3(0.56, 0.38, 1.0);
            vec3 blue = vec3(0.32, 0.72, 1.0);
            vec3 pink = vec3(1.0, 0.44, 0.74);
            vec3 gold = vec3(1.0, 0.85, 0.48);

            vec3 col = mix(violet, blue, sweep1) * (pulseRing1 * 0.85 + spokes * 0.42);
            col += mix(pink, gold, uFinale * 0.75 + 0.25 * sweep2) * (pulseRing2 * (0.75 + uBeat * 0.95));
            col += mix(violet, gold, uFinale * 0.8) * outerRim * (0.95 + uBeat * 0.85);

            // Soft inner spotlight halo beneath dancers so they pop cleanly
            float centerGlow = exp(-r * r * 6.8) * (0.28 + uBeat * 0.25);
            col += mix(gold, pink, 0.28) * centerGlow;

            float edgeFade = smoothstep(1.0, 0.92, r);
            float alpha = clamp((pulseRing1 * 0.5 + pulseRing2 * 0.55 + outerRim * 0.75 + spokes * 0.32 + centerGlow * 0.65) * uIntensity * edgeFade, 0.0, 0.88);
            gl_FragColor = vec4(col * (1.0 + uBeat * 0.38), alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [],
  );

  // 2. Volumetric moving party spotlight cone geometry
  const beamGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.18, 1.95, 16, 20, 1, true);
    geo.translate(0, 8, 0); // Pivot anchored cleanly at base emitter
    return geo;
  }, []);

  const beamMaterials = useMemo(
    () =>
      BEAM_COLORS.map(
        (hex) =>
          new THREE.ShaderMaterial({
            uniforms: {
              uColor: { value: new THREE.Color(hex) },
              uOpacity: { value: 0.14 },
            },
            vertexShader: /* glsl */ `
              varying vec2 vUv;
              varying vec3 vNormal;
              varying vec3 vViewPos;
              void main() {
                vUv = uv;
                vNormal = normalize(normalMatrix * normal);
                vec4 mv = modelViewMatrix * vec4(position, 1.0);
                vViewPos = -mv.xyz;
                gl_Position = projectionMatrix * mv;
              }
            `,
            fragmentShader: /* glsl */ `
              uniform vec3 uColor;
              uniform float uOpacity;
              varying vec2 vUv;
              varying vec3 vNormal;
              varying vec3 vViewPos;
              void main() {
                float vertical = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
                float fresnel = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.55);
                gl_FragColor = vec4(uColor * 1.25, vertical * fresnel * uOpacity);
              }
            `,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          }),
      ),
    [],
  );

  // 3. Subtle rising golden starlight sparkles orbiting outside the dancing couple
  const sparkleCount = isMobile ? 64 : 110;
  const sparkleGeo = useMemo(() => {
    const pos = new Float32Array(sparkleCount * 3);
    const seed = new Float32Array(sparkleCount);
    for (let i = 0; i < sparkleCount; i++) {
      const a = (i / sparkleCount) * Math.PI * 2 + Math.random() * 0.4;
      const r = 1.9 + Math.random() * 3.8;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.25 + Math.random() * 3.6;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return geo;
  }, [sparkleCount]);

  const sparkleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBeat: { value: 0.2 },
          uBoost: { value: 1.0 },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uBeat;
          varying float vTwinkle;
          void main() {
            vec3 p = position;
            p.y = mod(p.y + uTime * 0.42 + aSeed, 3.8) + 0.15;
            float a = uTime * 0.22 + aSeed * 0.1;
            p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
            vTwinkle = 0.35 + 0.65 * sin(uTime * 3.2 + aSeed * 6.0);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((16.0 + uBeat * 14.0) * (12.0 / max(-mv.z, 1.5)), 2.0, 20.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uBoost;
          varying float vTwinkle;
          void main() {
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            if (d > 0.5) discard;
            float glow = pow(1.0 - d * 2.0, 2.0);
            vec3 col = mix(vec3(0.82, 0.72, 1.0), vec3(1.0, 0.88, 0.54), vTwinkle);
            gl_FragColor = vec4(col * 1.4, glow * vTwinkle * 0.85 * uBoost);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  // Subtle finale bloom dome floating above the celebration plaza
  const finaleGlowGeo = useMemo(() => new THREE.SphereGeometry(12, 24, 16), []);
  const finaleGlowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffdf9a',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      floorGeo.dispose();
      floorMat.dispose();
      beamGeo.dispose();
      beamMaterials.forEach((m) => m.dispose());
      sparkleGeo.dispose();
      sparkleMat.dispose();
      finaleGlowGeo.dispose();
      finaleGlowMat.dispose();
    };
  }, [floorGeo, floorMat, beamGeo, beamMaterials, sparkleGeo, sparkleMat, finaleGlowGeo, finaleGlowMat]);

  useFrame((state, rawDelta) => {
    if (!active) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const beat = celebrationAudio.sampleBeatEnergy(t);

    const isFinale = celebrationPhase === 'finale';
    const isCountdown = celebrationPhase === 'countdown';

    const targetFloorIntensity = isFinale ? 1.05 : isCountdown ? 0.78 : 0.44;
    const targetFinaleMix = isFinale ? 1.0 : 0.0;

    floorMat.uniforms.uTime.value = t;
    floorMat.uniforms.uBeat.value = beat;
    floorMat.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      floorMat.uniforms.uIntensity.value,
      targetFloorIntensity,
      dt * 3.0,
    );
    floorMat.uniforms.uFinale.value = THREE.MathUtils.lerp(
      floorMat.uniforms.uFinale.value,
      targetFinaleMix,
      dt * 2.2,
    );

    sparkleMat.uniforms.uTime.value = t;
    sparkleMat.uniforms.uBeat.value = beat;
    sparkleMat.uniforms.uBoost.value = THREE.MathUtils.lerp(
      sparkleMat.uniforms.uBoost.value,
      isFinale ? 1.45 : isCountdown ? 1.15 : 0.75,
      dt * 2.5,
    );

    // Animate 6 volumetric sweeping spotlight beams from plaza perimeter
    const sweepSpeed = isFinale ? 1.35 : isCountdown ? 0.95 : 0.48;
    const baseBeamAlpha = isFinale ? 0.22 + beat * 0.14 : isCountdown ? 0.14 + beat * 0.09 : 0.08 + beat * 0.04;
    for (let i = 0; i < BEAM_COUNT; i++) {
      const beam = beamGroupRefs.current[i];
      if (!beam) continue;

      const phase = i * ((Math.PI * 2) / BEAM_COUNT);
      beam.rotation.x = Math.sin(t * sweepSpeed + phase) * 0.36;
      beam.rotation.z = Math.cos(t * sweepSpeed * 0.8 + phase) * 0.38;
      beamMaterials[i].uniforms.uOpacity.value = baseBeamAlpha;
    }

    // Orbit 3 subtle dynamic colored party point lights over the dance floor
    const lightIntensity = isFinale ? 14 + beat * 10 : isCountdown ? 9 + beat * 6 : 5 + beat * 3;
    for (let i = 0; i < dynamicLightsRef.current.length; i++) {
      const light = dynamicLightsRef.current[i];
      if (!light) continue;
      const a = t * (isFinale ? 1.25 : 0.55) + i * ((Math.PI * 2) / 3);
      light.position.set(Math.cos(a) * 4.2, 2.8 + Math.sin(t * 2 + i) * 0.5, Math.sin(a) * 4.2);
      light.intensity = lightIntensity;
    }

    // Soft dramatic golden atmospheric glow bloom during grand finale
    if (finaleGlowRef.current) {
      finaleGlowMat.opacity = THREE.MathUtils.lerp(
        finaleGlowMat.opacity,
        isFinale ? 0.09 + beat * 0.06 : 0,
        dt * 1.8,
      );
      finaleGlowRef.current.visible = finaleGlowMat.opacity > 0.005;
    }
  });

  const rimNodes = useMemo(
    () =>
      Array.from({ length: BEAM_COUNT }, (_, i) => {
        const a = (i / BEAM_COUNT) * Math.PI * 2 + Math.PI / 6;
        return {
          x: Math.cos(a) * (PLAZA_RADIUS - 0.38),
          z: Math.sin(a) * (PLAZA_RADIUS - 0.38),
          color: BEAM_COLORS[i],
        };
      }),
    [],
  );

  return (
    <group
      name="party-lighting-and-dance-floor"
      position={[0, PLAZA_HEIGHT, 0]}
      visible={active}
    >
      {/* Animated neon celebration floor ring shader */}
      <mesh
        geometry={floorGeo}
        material={floorMat}
        position={[0, 0.124, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
      />

      {/* 6 perimeter brass uplight fixtures with sweeping volumetric beams */}
      {rimNodes.map((node, i) => (
        <group key={i} position={[node.x, 0.12, node.z]}>
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.14, 0.18, 0.12, 10]} />
            <meshStandardMaterial color="#312b54" roughness={0.4} metalness={0.75} />
          </mesh>
          <group
            ref={(el) => {
              beamGroupRefs.current[i] = el;
            }}
            position={[0, 0.12, 0]}
          >
            <mesh
              geometry={beamGeo}
              material={beamMaterials[i]}
              renderOrder={5}
            />
          </group>
        </group>
      ))}

      {/* Subtle orbiting golden-violet sparkles surrounding Leo & Maya */}
      <points
        geometry={sparkleGeo}
        material={sparkleMat}
        position={[0, 0.14, 0]}
        renderOrder={6}
      />

      {/* 3 beat-synced dynamic party reflection lights */}
      <pointLight
        ref={(el) => {
          dynamicLightsRef.current[0] = el;
        }}
        color="#a47eff"
        intensity={5}
        distance={14}
        decay={2}
      />
      <pointLight
        ref={(el) => {
          dynamicLightsRef.current[1] = el;
        }}
        color="#55c2ff"
        intensity={5}
        distance={14}
        decay={2}
      />
      <pointLight
        ref={(el) => {
          dynamicLightsRef.current[2] = el;
        }}
        color="#ff78b8"
        intensity={5}
        distance={14}
        decay={2}
      />

      {/* Dramatic subtle golden atmospheric bloom glow overhead during finale */}
      <mesh ref={finaleGlowRef} geometry={finaleGlowGeo} material={finaleGlowMat} position={[0, 4.5, 0]} visible={false} />
    </group>
  );
}

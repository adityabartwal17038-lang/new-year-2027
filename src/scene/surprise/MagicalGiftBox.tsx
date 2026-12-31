import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { PLAZA_HEIGHT } from '@/src/scene/island/terrainMath';
import type { SurprisePhase } from '@/src/types/experience';

interface MagicalGiftBoxProps {
  active: boolean;
  surprisePhase: SurprisePhase;
  onOpenGift: () => void;
}

const PLAZA_FLOOR_Y = PLAZA_HEIGHT + 0.115;
export const GIFT_WORLD_POS: readonly [number, number, number] = [0, 0, 1.85];

/**
 * Interactive 3D Magical Gift Box resting softly in the foreground of the
 * Central Celebration Plaza right before Leo & Maya:
 * - Deep royal purple & midnight-blue satin body with brushed-gold trim
 * - Sculpted golden cross ribbons & multi-loop ribbon bow
 * - Idle gentle floating hover, warm halo glow & rising golden motes
 * - Click/tap opens the lid via GSAP, unleashing a golden light burst & spark plume
 */
export function MagicalGiftBox({
  active,
  surprisePhase,
  onOpenGift,
}: MagicalGiftBoxProps) {
  const floatGroupRef = useRef<THREE.Group | null>(null);
  const lidGroupRef = useRef<THREE.Group | null>(null);
  const bowGroupRef = useRef<THREE.Group | null>(null);
  const innerGlowRef = useRef<THREE.Mesh | null>(null);
  const beamRef = useRef<THREE.Mesh | null>(null);
  const burstRingRef = useRef<THREE.Mesh | null>(null);
  const [hovered, setHovered] = useState(false);

  const isOpen = surprisePhase !== 'closed';

  useEffect(() => {
    if (!hovered || isOpen) return;
    const prev = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = prev;
    };
  }, [hovered, isOpen]);

  // Rising golden motes orbiting gently around the magical gift box
  const moteCount = 68;
  const moteGeo = useMemo(() => {
    const pos = new Float32Array(moteCount * 3);
    const phase = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.52 + Math.random() * 0.72;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.1 + Math.random() * 1.45;
      pos[i * 3 + 2] = Math.sin(a) * r;
      phase[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    return geo;
  }, []);

  const moteMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uBurst: { value: 0 },
        },
        vertexShader: /* glsl */ `
          attribute float aPhase;
          uniform float uTime;
          uniform float uBurst;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            float speed = 0.38 + uBurst * 1.4;
            p.y = mod(p.y + uTime * speed + aPhase, 2.2 + uBurst * 2.8);
            float ang = uTime * (0.45 + uBurst * 0.65) + aPhase;
            float spread = 1.0 + uBurst * (p.y * 0.35);
            p.xz = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p.xz * spread;
            vAlpha = smoothstep(0.0, 0.3, p.y) * smoothstep(2.2 + uBurst * 2.8, 0.9, p.y);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((20.0 + uBurst * 18.0) * (9.0 / max(-mv.z, 1.5)), 2.5, 24.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - vec2(0.5));
            if (d > 0.5) discard;
            float glow = pow(1.0 - d * 2.0, 2.2);
            gl_FragColor = vec4(vec3(1.0, 0.88, 0.52) * 1.45, glow * vAlpha * 0.92);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  // Soft upward golden light-burst beam cone released when the lid opens
  const beamGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.65, 0.36, 4.6, 28, 1, true);
    g.translate(0, 2.3, 0);
    return g;
  }, []);
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uIntensity: { value: 0 },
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
          uniform float uIntensity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            float vert = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.22, vUv.y);
            float rim = pow(abs(dot(normalize(vNormal), normalize(vViewPos))), 1.35);
            vec3 col = mix(vec3(1.0, 0.84, 0.44), vec3(0.84, 0.68, 1.0), vUv.y * 0.55);
            gl_FragColor = vec4(col * 1.6, vert * rim * uIntensity * 0.62);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );

  // Soft circular ground glow aura beneath the box
  const auraTex = useMemo(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 224, 140, 0.82)');
    grad.addColorStop(0.45, 'rgba(170, 120, 255, 0.34)');
    grad.addColorStop(1, 'rgba(170, 120, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      moteGeo.dispose();
      moteMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      auraTex.dispose();
    };
  }, [moteGeo, moteMat, beamGeo, beamMat, auraTex]);

  // Sculpted GSAP open / reset animation for lid, bow, golden light beam & shockwave ring
  useEffect(() => {
    const lid = lidGroupRef.current;
    const bow = bowGroupRef.current;
    const ring = burstRingRef.current;
    if (!lid || !bow) return;

    gsap.killTweensOf([lid.position, lid.rotation, bow.rotation, bow.scale, beamMat.uniforms.uIntensity, moteMat.uniforms.uBurst]);
    if (ring) {
      gsap.killTweensOf([ring.scale, ring.material]);
    }

    if (surprisePhase === 'closed') {
      gsap.to(lid.position, { x: 0, y: 0.62, z: 0, duration: 0.7, ease: 'power2.out' });
      gsap.to(lid.rotation, { x: 0, y: 0, z: 0, duration: 0.7, ease: 'power2.out' });
      gsap.to(bow.scale, { x: 1, y: 1, z: 1, duration: 0.6 });
      gsap.to(beamMat.uniforms.uIntensity, { value: 0, duration: 0.5 });
      gsap.to(moteMat.uniforms.uBurst, { value: 0, duration: 0.6 });
      if (ring) {
        ring.visible = false;
      }
      return;
    }

    // Graceful magical unwrapping: bow pops gently, lid lifts & tilts back releasing light burst
    const tl = gsap.timeline();
    tl.to(bow.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.22, ease: 'back.out(2)' }, 0)
      .to(bow.rotation, { y: Math.PI * 0.45, duration: 0.7, ease: 'power2.out' }, 0)
      .to(lid.position, { x: 0, y: 1.28, z: -0.78, duration: 0.95, ease: 'power3.out' }, 0.14)
      .to(lid.rotation, { x: -0.95, y: 0.18, z: -0.1, duration: 0.95, ease: 'power3.out' }, 0.14)
      .to(beamMat.uniforms.uIntensity, { value: surprisePhase === 'opening' ? 1.0 : 0.42, duration: 0.75, ease: 'power2.out' }, 0.2)
      .to(moteMat.uniforms.uBurst, { value: surprisePhase === 'opening' ? 1.0 : 0.55, duration: 0.65, ease: 'power2.out' }, 0.18);

    if (ring && surprisePhase === 'opening') {
      ring.visible = true;
      ring.scale.setScalar(0.3);
      const rm = ring.material as THREE.MeshBasicMaterial;
      rm.opacity = 0.92;
      gsap.to(ring.scale, { x: 4.8, y: 4.8, z: 4.8, duration: 1.25, ease: 'power2.out' });
      gsap.to(rm, {
        opacity: 0,
        duration: 1.25,
        ease: 'power2.out',
        onComplete: () => {
          ring.visible = false;
        },
      });
    }
  }, [surprisePhase, beamMat, moteMat]);

  useFrame((state, rawDelta) => {
    if (!active) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    moteMat.uniforms.uTime.value = t;

    if (floatGroupRef.current) {
      const targetScale = hovered && !isOpen ? 1.075 : 1.0;
      const curScale = THREE.MathUtils.lerp(floatGroupRef.current.scale.x, targetScale, dt * 8);
      floatGroupRef.current.scale.setScalar(curScale);

      // Gentle idle floating hover when closed; settles cleanly while open
      const hoverY = isOpen ? 0.18 : 0.22 + Math.sin(t * 1.9) * 0.055;
      floatGroupRef.current.position.y = THREE.MathUtils.lerp(
        floatGroupRef.current.position.y,
        hoverY,
        dt * 4,
      );
      floatGroupRef.current.rotation.y = isOpen
        ? THREE.MathUtils.lerp(floatGroupRef.current.rotation.y, 0.18, dt * 2.5)
        : Math.sin(t * 0.72) * 0.16;
    }

    if (innerGlowRef.current) {
      const gm = innerGlowRef.current.material as THREE.MeshStandardMaterial;
      gm.emissiveIntensity = isOpen ? 2.4 + Math.sin(t * 4) * 0.45 : 0.4;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!isOpen) onOpenGift();
  };

  return (
    <group
      name="magical-gift-box"
      position={[GIFT_WORLD_POS[0], PLAZA_FLOOR_Y, GIFT_WORLD_POS[2]]}
      visible={active}
    >
      {/* Ground radial golden-violet glow halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[2.3, 2.3]} />
        <meshBasicMaterial
          map={auraTex}
          transparent
          opacity={isOpen ? 0.92 : 0.7}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Expanding golden burst shockwave ring on lid open */}
      <mesh ref={burstRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.85, 0]} visible={false}>
        <ringGeometry args={[0.38, 0.56, 36]} />
        <meshBasicMaterial
          color="#ffe69a"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rising golden magic particles swirling around the gift box */}
      <points geometry={moteGeo} material={moteMat} renderOrder={7} />

      {/* Interactive floating gift box assembly */}
      <group
        ref={floatGroupRef}
        position={[0, 0.22, 0]}
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={() => setHovered(false)}
      >
        {/* Main deep royal-purple / midnight-blue satin body */}
        <mesh position={[0, 0.31, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 0.62, 0.84]} />
          <meshStandardMaterial
            color="#2b1952"
            roughness={0.34}
            metalness={0.28}
            emissive="#1a1240"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Metallic brushed-gold lower trim plinth */}
        <mesh position={[0, 0.035, 0]}>
          <boxGeometry args={[0.88, 0.06, 0.88]} />
          <meshStandardMaterial color="#e0b65e" roughness={0.26} metalness={0.86} />
        </mesh>

        {/* Crossed vertical gold satin ribbons hugging all four sides */}
        <mesh position={[0, 0.31, 0]}>
          <boxGeometry args={[0.865, 0.625, 0.16]} />
          <meshStandardMaterial color="#f0c869" roughness={0.25} metalness={0.82} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <boxGeometry args={[0.16, 0.625, 0.865]} />
          <meshStandardMaterial color="#f0c869" roughness={0.25} metalness={0.82} />
        </mesh>

        {/* Glowing golden core shining warmly from inside once opened */}
        <mesh ref={innerGlowRef} position={[0, 0.57, 0]}>
          <boxGeometry args={[0.72, 0.14, 0.72]} />
          <meshStandardMaterial
            color="#fff7dc"
            emissive="#ffd676"
            emissiveIntensity={0.4}
            toneMapped={false}
          />
        </mesh>

        {/* Soft volumetric golden light shaft ascending from open box */}
        <mesh ref={beamRef} geometry={beamGeo} material={beamMat} position={[0, 0.52, 0]} renderOrder={6} />

        {/* Animated Lid + Golden Bow Group */}
        <group ref={lidGroupRef} position={[0, 0.62, 0]}>
          {/* Midnight-blue beveled lid cap */}
          <mesh position={[0, 0.09, 0]} castShadow>
            <boxGeometry args={[0.92, 0.18, 0.92]} />
            <meshStandardMaterial
              color="#1b1c4e"
              roughness={0.32}
              metalness={0.34}
              emissive="#251a5a"
              emissiveIntensity={0.38}
            />
          </mesh>
          {/* Gold lid lip trim */}
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.94, 0.035, 0.94]} />
            <meshStandardMaterial color="#e6bf68" roughness={0.24} metalness={0.88} />
          </mesh>
          {/* Lid cross ribbons */}
          <mesh position={[0, 0.095, 0]}>
            <boxGeometry args={[0.945, 0.185, 0.165]} />
            <meshStandardMaterial color="#f2cc6e" roughness={0.24} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.095, 0]}>
            <boxGeometry args={[0.165, 0.185, 0.945]} />
            <meshStandardMaterial color="#f2cc6e" roughness={0.24} metalness={0.85} />
          </mesh>

          {/* Ornate sculpted multi-loop golden ribbon bow */}
          <group ref={bowGroupRef} position={[0, 0.2, 0]}>
            {/* Center knot */}
            <mesh>
              <sphereGeometry args={[0.075, 16, 12]} />
              <meshStandardMaterial color="#ffe08e" roughness={0.2} metalness={0.88} />
            </mesh>
            {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
              <group key={i} rotation={[0, ang + Math.PI / 4, 0]}>
                <mesh position={[0.14, 0.09, 0]} rotation={[0, 0, -0.58]}>
                  <torusGeometry args={[0.115, 0.034, 10, 22]} />
                  <meshStandardMaterial color="#f7d378" roughness={0.22} metalness={0.86} />
                </mesh>
              </group>
            ))}
            {/* Cute draped golden ribbon tails */}
            {[-1, 1].map((side) => (
              <mesh key={side} position={[side * 0.18, 0.02, 0.28]} rotation={[0.95, 0, side * -0.45]}>
                <boxGeometry args={[0.075, 0.34, 0.014]} />
                <meshStandardMaterial color="#f5ce70" roughness={0.25} metalness={0.84} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Soft local warm light casting onto surrounding medallion */}
        <pointLight
          position={[0, 0.85, 0.35]}
          color="#ffd885"
          intensity={isOpen ? 9.5 : 4.2}
          distance={6.5}
          decay={2}
        />
      </group>
    </group>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { PERSONALIZATION_CONFIG, type MemoryPhoto } from '@/src/config/personalization';
import { PLAZA_HEIGHT } from '@/src/scene/island/terrainMath';
import type { SurprisePhase } from '@/src/types/experience';
import { resolveMemoryImageUrl } from '@/src/utils/memoryArt';

interface FloatingPhotoGalleryProps {
  visible: boolean;
  surprisePhase: SurprisePhase;
  onSelectPhoto: (index: number) => void;
}

const PLAZA_FLOOR_Y = PLAZA_HEIGHT + 0.115;

// Wide graceful crescent arc behind Leo & Maya so every frame stays unobstructed
const FRAME_TARGETS: readonly { pos: [number, number, number]; rotY: number }[] = [
  { pos: [-4.2, 2.35, -1.6], rotY: 0.48 },
  { pos: [-1.75, 2.95, -3.15], rotY: 0.2 },
  { pos: [1.75, 2.95, -3.15], rotY: -0.2 },
  { pos: [4.2, 2.35, -1.6], rotY: -0.48 },
];

interface GalleryFrameProps {
  photo: MemoryPhoto;
  index: number;
  target: { pos: [number, number, number]; rotY: number };
  revealed: boolean;
  onSelect: (index: number) => void;
}

function GalleryFrame({ photo, index, target, revealed, onSelect }: GalleryFrameProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const [hovered, setHovered] = useState(false);

  const src = useMemo(() => resolveMemoryImageUrl(photo), [photo]);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      src,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        setTexture(tex);
      },
      undefined,
      () => {
        // Silently keep blank tint if user-provided external URL fails
      },
    );
    return () => {
      active = false;
    };
  }, [src]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  useEffect(() => {
    if (!hovered || !revealed) return;
    const prev = document.body.style.cursor;
    document.body.style.cursor = 'pointer';
    return () => {
      document.body.style.cursor = prev;
    };
  }, [hovered, revealed]);

  // Smooth GSAP entrance flying gently out from the open gift box!
  useEffect(() => {
    const g = groupRef.current;
    if (!g) return;

    gsap.killTweensOf([g.position, g.scale, g.rotation]);
    if (revealed) {
      g.visible = true;
      gsap.fromTo(
        g.position,
        { x: 0, y: 1.0, z: 1.85 },
        {
          x: target.pos[0],
          y: target.pos[1],
          z: target.pos[2],
          duration: 1.05,
          delay: index * 0.14,
          ease: 'power3.out',
        },
      );
      gsap.fromTo(
        g.scale,
        { x: 0.01, y: 0.01, z: 0.01 },
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 0.9,
          delay: index * 0.14,
          ease: 'back.out(1.4)',
        },
      );
      gsap.to(g.rotation, {
        y: target.rotY,
        duration: 1.0,
        delay: index * 0.14,
        ease: 'power2.out',
      });
    } else {
      gsap.to(g.scale, {
        x: 0.01,
        y: 0.01,
        z: 0.01,
        duration: 0.35,
        ease: 'power2.in',
        onComplete: () => {
          g.visible = false;
        },
      });
    }
  }, [revealed, index, target]);

  useFrame((state, rawDelta) => {
    const g = groupRef.current;
    if (!g || !revealed) return;
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const bob = Math.sin(t * 1.15 + index * 1.35) * 0.085;
    g.position.y = THREE.MathUtils.lerp(g.position.y, target.pos[1] + bob, dt * 3.5);
    const s = hovered ? 1.09 : 1.0;
    g.scale.x = THREE.MathUtils.lerp(g.scale.x, s, dt * 8);
    g.scale.y = THREE.MathUtils.lerp(g.scale.y, s, dt * 8);
    g.scale.z = THREE.MathUtils.lerp(g.scale.z, s, dt * 8);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (revealed) onSelect(index);
  };

  return (
    <group
      ref={groupRef}
      position={[0, 1.0, 1.85]}
      scale={[0.01, 0.01, 0.01]}
      visible={false}
      onClick={handleClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {/* Brushed-gold ornate outer picture frame */}
      <mesh castShadow>
        <boxGeometry args={[1.48, 1.82, 0.075]} />
        <meshStandardMaterial
          color="#e2b963"
          roughness={0.28}
          metalness={0.86}
          emissive={hovered ? '#ffcf6b' : '#5e4214'}
          emissiveIntensity={hovered ? 0.55 : 0.22}
        />
      </mesh>

      {/* Deep midnight-violet inner mat border */}
      <mesh position={[0, 0, 0.036]}>
        <boxGeometry args={[1.34, 1.68, 0.018]} />
        <meshStandardMaterial color="#1d163c" roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Crisp luminous photo print canvas plane */}
      <mesh position={[0, 0, 0.048]}>
        <planeGeometry args={[1.2, 1.52]} />
        <meshStandardMaterial
          map={texture ?? undefined}
          color={texture ? '#ffffff' : '#2c225a'}
          emissive={texture ? '#ffffff' : '#241a4a'}
          emissiveMap={texture ?? undefined}
          emissiveIntensity={texture ? 0.42 : 0.2}
          roughness={0.38}
        />
      </mesh>

      {/* Subtle ambient golden glow backing */}
      <mesh position={[0, 0, -0.05]}>
        <planeGeometry args={[1.95, 2.25]} />
        <meshBasicMaterial
          color="#9e7eff"
          transparent
          opacity={hovered ? 0.24 : 0.11}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

/**
 * Floating 3D Memory Photo Gallery fanning gracefully behind Leo & Maya
 * once the Magical Gift Box is opened. Each frame is interactive with both
 * mouse and touch to open the expandable viewer.
 */
export function FloatingPhotoGallery({
  visible,
  surprisePhase,
  onSelectPhoto,
}: FloatingPhotoGalleryProps) {
  const revealed = visible && (surprisePhase === 'gallery' || surprisePhase === 'finale');

  return (
    <group name="floating-photo-gallery" position={[0, PLAZA_FLOOR_Y, 0]} visible={visible}>
      {PERSONALIZATION_CONFIG.photos.slice(0, FRAME_TARGETS.length).map((photo, idx) => (
        <GalleryFrame
          key={photo.id}
          photo={photo}
          index={idx}
          target={FRAME_TARGETS[idx]}
          revealed={revealed}
          onSelect={onSelectPhoto}
        />
      ))}
    </group>
  );
}

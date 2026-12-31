import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS } from '@/src/config/attractions';
import type { GalleryPhotoItem } from '@/src/hooks/useUserPhotos';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';

interface PhotoGalleryPavilionProps {
  photos: readonly GalleryPhotoItem[];
  onSelectPhoto: (index: number) => void;
  isActive: boolean;
}

function createGallerySignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 34px Georgia, serif';
  ctx.fillStyle = '#ffe2f2';
  ctx.shadowColor = '#ff72c0';
  ctx.shadowBlur = 16;
  ctx.fillText('THE', 384, 52);

  ctx.font = 'bold 88px Georgia, serif';
  ctx.fillStyle = '#fff5d9';
  ctx.shadowColor = '#ffb758';
  ctx.shadowBlur = 24;
  ctx.fillText('LOVE', 384, 128);

  ctx.font = '600 44px Georgia, serif';
  ctx.fillStyle = '#ffc7e6';
  ctx.shadowColor = '#ff68b8';
  ctx.shadowBlur = 18;
  ctx.fillText('GALLERY', 384, 196);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCurtainWindowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 160);
  grad.addColorStop(0, '#fff4cf');
  grad.addColorStop(0.55, '#ffc882');
  grad.addColorStop(1, '#9e5364');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft sheer curtains draped left & right
  ctx.fillStyle = 'rgba(255, 224, 210, 0.45)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(95, 0);
  ctx.quadraticCurveTo(55, 130, 82, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(161, 0);
  ctx.quadraticCurveTo(201, 130, 174, 256);
  ctx.lineTo(256, 256);
  ctx.closePath();
  ctx.fill();

  // Window mullions
  ctx.fillStyle = '#361b26';
  ctx.fillRect(122, 0, 12, 256);
  ctx.fillRect(0, 122, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHeartCutoutDoorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#471e2b';
  ctx.fillRect(0, 0, 256, 384);

  ctx.strokeStyle = '#692f40';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 228, 356);

  ctx.save();
  ctx.translate(128, 138);
  ctx.scale(2.4, 2.4);
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-18, -2, -18, -16, -9, -16);
  ctx.bezierCurveTo(-3, -16, 0, -11, 0, -8);
  ctx.bezierCurveTo(0, -11, 3, -16, 9, -16);
  ctx.bezierCurveTo(18, -16, 18, -2, 0, 12);
  ctx.closePath();
  ctx.shadowColor = '#ff72c0';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = '#ff9bd4';
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function GalleryWallFrame({
  photo,
  position,
  rotationY,
  onClick,
}: {
  photo: GalleryPhotoItem;
  position: [number, number, number];
  rotationY: number;
  onClick: () => void;
}) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      photo.imageUrl,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setTex((prev) => {
          prev?.dispose();
          return loaded;
        });
      },
      undefined,
      () => {
        // Fallback keeps frame glowing warmly if external URL fails
      },
    );
    return () => {
      active = false;
    };
  }, [photo.imageUrl]);

  useEffect(() => {
    return () => {
      tex?.dispose();
    };
  }, [tex]);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => {
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Large ornate brushed gold frame */}
      <mesh>
        <boxGeometry args={[1.95, 2.38, 0.12]} />
        <meshStandardMaterial color="#e0b862" roughness={0.28} metalness={0.86} />
      </mesh>
      {/* Velvet midnight mat */}
      <mesh position={[0, 0, 0.068]}>
        <boxGeometry args={[1.74, 2.16, 0.02]} />
        <meshStandardMaterial color="#231642" roughness={0.75} />
      </mesh>
      {/* Live photo canvas */}
      <mesh position={[0, 0, 0.088]}>
        <planeGeometry args={[1.58, 2.0]} />
        {tex ? (
          <meshBasicMaterial map={tex} />
        ) : (
          <meshStandardMaterial color="#583c8c" emissive="#321e5c" emissiveIntensity={0.65} />
        )}
      </mesh>
      {/* Subtle gallery frame picture-light */}
      <mesh position={[0, 1.32, 0.19]}>
        <boxGeometry args={[0.96, 0.075, 0.12]} />
        <meshStandardMaterial
          color="#ffe49e"
          emissive="#ffd16b"
          emissiveIntensity={1.7}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Grand cottage-styled "THE LOVE GALLERY" matching the dreamy reference screenshot:
 * - Warm timber gable cabin with glowing curtained windows & heart-cutout door
 * - Radiant pink neon heart mounted atop the roof ridge + colorful fairy lights
 * - Big wrap-around veranda showcasing 4 enlarged clickable gilded photo frames!
 */
export function PhotoGalleryPavilion({
  photos,
  onSelectPhoto,
  isActive,
}: PhotoGalleryPavilionProps) {
  const def = ISLAND_ATTRACTIONS.gallery;
  const groundY = useMemo(() => terrainHeightAt(def.x, def.z), [def.x, def.z]);
  const signTex = useMemo(() => createGallerySignTexture(), []);
  const winTex = useMemo(() => createCurtainWindowTexture(), []);
  const doorTex = useMemo(() => createHeartCutoutDoorTexture(), []);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const neonHeartRef = useRef<THREE.Group | null>(null);

  const roofHeartGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3) * 0.056;
      const hy =
        (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.056;
      pts.push(new THREE.Vector3(hx, hy, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    return new THREE.TubeGeometry(curve, 64, 0.068, 10, true);
  }, []);

  useEffect(() => {
    return () => {
      signTex.dispose();
      winTex.dispose();
      doorTex.dispose();
      roofHeartGeo.dispose();
    };
  }, [signTex, winTex, doorTex, roofHeartGeo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isActive ? 0.7 + Math.sin(t * 2.8) * 0.14 : 0.36 + Math.sin(t * 1.8) * 0.08;
    }
    if (neonHeartRef.current) {
      const pulse = 1 + Math.sin(t * 2.6) * 0.05;
      neonHeartRef.current.scale.setScalar(pulse);
    }
  });

  const wallSlots: { pos: [number, number, number]; rotY: number }[] = [
    { pos: [-3.55, 2.0, 0.85], rotY: 0.48 },
    { pos: [-1.45, 2.0, -0.35], rotY: 0.16 },
    { pos: [1.45, 2.0, -0.35], rotY: -0.16 },
    { pos: [3.55, 2.0, 0.85], rotY: -0.48 },
  ];

  const displayed = photos.slice(0, 4);

  return (
    <group
      name="photo-gallery-pavilion"
      position={[def.x, groundY, def.z]}
      rotation={[0, def.rotationY, 0]}
    >
      {/* Enlarged circular marble terrace */}
      <mesh position={[0, 0.04, 0.25]} receiveShadow>
        <cylinderGeometry args={[5.35, 5.65, 0.1, 42]} />
        <meshStandardMaterial color="#34224a" roughness={0.6} metalness={0.18} />
      </mesh>

      {/* Glowing golden-pink proximity border */}
      <mesh ref={ringRef} position={[0, 0.1, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.02, 5.26, 56]} />
        <meshBasicMaterial
          color="#ffb8dc"
          transparent
          opacity={0.36}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Cozy enlarged timber cabin body behind the photo display wing */}
      <group position={[0, 0, -2.05]}>
        {/* Wooden cabin walls */}
        <mesh position={[0, 1.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 3.8, 3.2]} />
          <meshStandardMaterial color="#4a262c" roughness={0.86} />
        </mesh>

        {/* Pitched dark-chocolate gable roof */}
        <mesh position={[-1.78, 4.48, 0]} rotation={[0, 0, 0.56]} castShadow>
          <boxGeometry args={[4.2, 0.26, 3.85]} />
          <meshStandardMaterial color="#2f1722" roughness={0.78} />
        </mesh>
        <mesh position={[1.78, 4.48, 0]} rotation={[0, 0, -0.56]} castShadow>
          <boxGeometry args={[4.2, 0.26, 3.85]} />
          <meshStandardMaterial color="#2f1722" roughness={0.78} />
        </mesh>
        {/* Front triangular gable fill */}
        <mesh position={[0, 4.55, 1.56]} rotation={[0, Math.PI / 4, 0]} scale={[1.45, 0.92, 0.18]}>
          <boxGeometry args={[2.3, 2.3, 0.4]} />
          <meshStandardMaterial color="#422027" roughness={0.86} />
        </mesh>

        {/* Pastel glowing fairy bulbs along roof eaves */}
        {Array.from({ length: 13 }).map((_, i) => {
          const t = i / 12;
          const bx = -3.3 + t * 6.6;
          const by = 3.55 + (1 - Math.abs(t * 2 - 1)) * 1.95;
          const col = i % 3 === 0 ? '#ffe79e' : i % 3 === 1 ? '#ff88c8' : '#7ae3ff';
          return (
            <mesh key={i} position={[bx, by, 1.88]}>
              <sphereGeometry args={[0.095, 8, 8]} />
              <meshBasicMaterial color={col} toneMapped={false} />
            </mesh>
          );
        })}

        {/* Signature Radiant Neon Pink Heart perched above the gable peak! */}
        <group ref={neonHeartRef} position={[0, 6.42, 1.75]}>
          <mesh geometry={roofHeartGeo}>
            <meshBasicMaterial color="#ff96d2" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0, 0.8]} color="#ff72c0" intensity={10} distance={14} decay={2} />
        </group>

        {/* Glowing "THE LOVE GALLERY" marquee sign under the peak */}
        <mesh position={[0, 4.02, 1.66]}>
          <planeGeometry args={[3.3, 1.05]} />
          <meshBasicMaterial map={signTex} transparent toneMapped={false} />
        </mesh>

        {/* Heart-cutout front door */}
        <mesh position={[0, 1.38, 1.63]}>
          <planeGeometry args={[1.42, 2.32]} />
          <meshBasicMaterial map={doorTex} />
        </mesh>

        {/* Glowing curtained cabin windows + pink flower boxes */}
        {[-2.0, 2.0].map((wx) => (
          <group key={wx} position={[wx, 1.82, 1.62]}>
            <mesh>
              <planeGeometry args={[1.52, 1.52]} />
              <meshBasicMaterial map={winTex} toneMapped={false} />
            </mesh>
            {/* Wooden planter box */}
            <mesh position={[0, -0.86, 0.14]}>
              <boxGeometry args={[1.64, 0.28, 0.34]} />
              <meshStandardMaterial color="#3c1d24" roughness={0.85} />
            </mesh>
            {/* Little magenta blossoms */}
            {[-0.56, -0.28, 0, 0.28, 0.56].map((fx, fi) => (
              <mesh key={fi} position={[fx, -0.66, 0.18]}>
                <dodecahedronGeometry args={[0.14, 0]} />
                <meshStandardMaterial
                  color={fi % 2 === 0 ? '#e35aa8' : '#b24bd8'}
                  roughness={0.7}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Small cozy wooden porch steps */}
        <mesh position={[0, 0.12, 1.95]}>
          <boxGeometry args={[2.1, 0.16, 0.8]} />
          <meshStandardMaterial color="#593038" roughness={0.82} />
        </mesh>

        {/* Little pink velvet pouf outside the left window */}
        <mesh position={[-2.9, 0.36, 2.85]} scale={[1.05, 0.72, 1.0]}>
          <sphereGeometry args={[0.56, 12, 10]} />
          <meshStandardMaterial color="#e667b2" roughness={0.84} />
        </mesh>
      </group>

      {/* Enlarged curved golden side gallery arches holding the 4 clickable frames */}
      {[-4.25, -2.55, 2.55, 4.25].map((px, i) => {
        const z = i === 0 || i === 3 ? 1.55 : 0.25;
        return (
          <mesh key={i} position={[px, 1.95, z]}>
            <cylinderGeometry args={[0.1, 0.13, 3.9, 8]} />
            <meshStandardMaterial color="#d8ae5d" roughness={0.32} metalness={0.82} />
          </mesh>
        );
      })}

      {/* 4 enlarged live clickable gilded photo frames */}
      {displayed.map((photo, idx) => (
        <GalleryWallFrame
          key={photo.id}
          photo={photo}
          position={wallSlots[idx].pos}
          rotationY={wallSlots[idx].rotY}
          onClick={() => onSelectPhoto(idx)}
        />
      ))}

      {/* Warm romantic gallery wash */}
      <pointLight position={[0, 3.4, 2.2]} color="#ffe2c4" intensity={18} distance={18} decay={2} />
    </group>
  );
}

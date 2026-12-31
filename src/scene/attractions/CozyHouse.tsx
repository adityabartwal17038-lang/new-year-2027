import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS, type HouseActivity } from '@/src/config/attractions';
import type { GalleryPhotoItem } from '@/src/hooks/useUserPhotos';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';

interface CozyHouseProps {
  /** True when the couple has entered the house (lifts roof & reveals cutaway interior) */
  isInside: boolean;
  /** Active cozy activity inside: sleeping together in bed or guitar serenade by the chair */
  houseActivity: HouseActivity;
  /** First gallery photo rendered nicely above the fireplace inside the home */
  featuredPhoto?: GalleryPhotoItem;
  /** Optional click handler so clicking the front door or sign opens Our House */
  onOpenHouse?: () => void;
}

function createHouseSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 640, 160);
  bg.addColorStop(0, '#2e184f');
  bg.addColorStop(1, '#1d1338');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 14, 612, 132, 48);
  ctx.fill();
  ctx.strokeStyle = '#ffdf8a';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.font = 'bold 62px Georgia, serif';
  ctx.fillStyle = '#fff9e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffd56b';
  ctx.shadowBlur = 18;
  ctx.fillText('OUR HOUSE', 320, 82);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Enterable Cozy Midnight Cottage with full furnished dollhouse interior:
 * - Exterior pitched roof, warm windows, porch lantern, and "OUR HOUSE" sign
 * - Entering smoothly opens the roof & front wall to reveal the full room
 * - Double bed (sleep together side-by-side!), plush rose armchair + acoustic
 *   guitar corner (Maya sits while Leo serenades her!), fireplace, rug & photo frame
 */
export function CozyHouse({ isInside, houseActivity, featuredPhoto, onOpenHouse }: CozyHouseProps) {
  const def = ISLAND_ATTRACTIONS.house;
  const groundY = useMemo(() => terrainHeightAt(def.x, def.z), [def.x, def.z]);
  const signTex = useMemo(() => createHouseSignTexture(), []);
  const [photoTex, setPhotoTex] = useState<THREE.Texture | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const fireRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    if (!featuredPhoto?.imageUrl) return;
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      featuredPhoto.imageUrl,
      (loaded) => {
        if (!active) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        setPhotoTex((prev) => {
          prev?.dispose();
          return loaded;
        });
      },
      undefined,
      () => {},
    );
    return () => {
      active = false;
    };
  }, [featuredPhoto?.imageUrl]);

  useEffect(() => {
    if (isInside) {
      document.body.style.cursor = 'auto';
    }
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [isInside]);

  useEffect(() => {
    return () => {
      signTex.dispose();
      photoTex?.dispose();
    };
  }, [signTex, photoTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isInside ? 0 : 0.34 + Math.sin(t * 2.1) * 0.09;
    }
    if (fireRef.current) {
      const s = 0.9 + Math.sin(t * 9.0) * 0.14;
      fireRef.current.scale.set(s, 0.9 + Math.cos(t * 7.2) * 0.18, s);
    }
  });

  return (
    <group name="cozy-enterable-house" position={[def.x, groundY, def.z]} rotation={[0, def.rotationY, 0]}>
      {/* Solid stone foundation plinth */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[9.4, 0.24, 8.2]} />
        <meshStandardMaterial color="#3c3456" roughness={0.86} />
      </mesh>

      {/* Warm hardwood interior floor */}
      <mesh position={[0, 0.21, 0]} receiveShadow>
        <boxGeometry args={[8.7, 0.06, 7.5]} />
        <meshStandardMaterial color="#6e4b3a" roughness={0.68} metalness={0.08} />
      </mesh>

      {/* Cozy woven circular rug in living room center */}
      <mesh position={[0.2, 0.25, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.85, 32]} />
        <meshStandardMaterial color="#7d4a6e" roughness={0.92} />
      </mesh>
      <mesh position={[0.2, 0.255, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.58, 1.72, 32]} />
        <meshStandardMaterial color="#e8c87a" roughness={0.8} />
      </mesh>

      {/* Exterior proximity glow ring (hidden when already inside) */}
      <mesh ref={ringRef} position={[0, 0.05, 4.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.35, 1.55, 32]} />
        <meshBasicMaterial
          color="#ffe096"
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Interior BACK wall + warm cream-plum wainscoting */}
      <mesh position={[0, 1.85, -3.72]}>
        <boxGeometry args={[8.8, 3.3, 0.24]} />
        <meshStandardMaterial color="#f0dfe8" roughness={0.85} />
      </mesh>
      {/* LEFT wall */}
      <mesh position={[-4.32, 1.85, 0]}>
        <boxGeometry args={[0.24, 3.3, 7.68]} />
        <meshStandardMaterial color="#e6d4e0" roughness={0.85} />
      </mesh>
      {/* RIGHT wall */}
      <mesh position={[4.32, 1.85, 0]}>
        <boxGeometry args={[0.24, 3.3, 7.68]} />
        <meshStandardMaterial color="#e6d4e0" roughness={0.85} />
      </mesh>

      {/* Cozy warm string lights draped along back interior wall */}
      {Array.from({ length: 11 }).map((_, i) => {
        const lx = -3.6 + i * 0.72;
        const sag = Math.sin((i / 10) * Math.PI) * 0.28;
        return (
          <mesh key={i} position={[lx, 3.05 - sag, -3.55]}>
            <sphereGeometry args={[0.075, 8, 8]} />
            <meshBasicMaterial color="#ffe5a0" toneMapped={false} />
          </mesh>
        );
      })}

      {/* ─── BEDROOM CORNER (Left side: Double Bed for Sleeping Together!) ─── */}
      <group name="house-bed" position={[-2.25, 0.24, -1.6]}>
        {/* Walnut bed frame */}
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry args={[2.65, 0.42, 3.05]} />
          <meshStandardMaterial color="#4a2e25" roughness={0.72} />
        </mesh>
        {/* Headboard */}
        <mesh position={[0, 0.92, -1.48]}>
          <boxGeometry args={[2.75, 1.2, 0.16]} />
          <meshStandardMaterial color="#3c231c" roughness={0.68} />
        </mesh>
        {/* Soft cream mattress */}
        <mesh position={[0, 0.56, 0.04]}>
          <boxGeometry args={[2.46, 0.26, 2.86]} />
          <meshStandardMaterial color="#fff8ef" roughness={0.92} />
        </mesh>
        {/* Fluffy rose-plum duvet blanket */}
        <mesh position={[0, 0.66, 0.58]}>
          <boxGeometry args={[2.52, 0.22, 1.88]} />
          <meshStandardMaterial
            color={houseActivity === 'sleep' ? '#b0699c' : '#96568a'}
            roughness={0.92}
          />
        </mesh>
        {/* Twin plush pillows */}
        {[-0.64, 0.64].map((px) => (
          <mesh key={px} position={[px, 0.78, -0.96]} scale={[1.0, 0.5, 0.7]}>
            <sphereGeometry args={[0.42, 12, 10]} />
            <meshStandardMaterial color="#fff4ec" roughness={0.95} />
          </mesh>
        ))}
        {/* Bedside nightstand + glowing warm lamp */}
        <group position={[-1.78, 0, -1.1]}>
          <mesh position={[0, 0.36, 0]}>
            <boxGeometry args={[0.68, 0.72, 0.62]} />
            <meshStandardMaterial color="#59382e" roughness={0.74} />
          </mesh>
          <mesh position={[0, 0.96, 0]}>
            <cylinderGeometry args={[0.16, 0.24, 0.34, 12]} />
            <meshStandardMaterial
              color="#ffe9b0"
              emissive="#ffc966"
              emissiveIntensity={houseActivity === 'sleep' ? 0.95 : 1.75}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>

      {/* ─── CENTER FIREPLACE & LIVE MEMORY PHOTO FRAME ─── */}
      <group position={[0.25, 0.24, -3.28]}>
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[1.95, 1.56, 0.64]} />
          <meshStandardMaterial color="#4e4666" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.62, 0.04]}>
          <boxGeometry args={[2.2, 0.14, 0.78]} />
          <meshStandardMaterial color="#5c3b30" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.45, 0.28]}>
          <boxGeometry args={[1.05, 0.78, 0.28]} />
          <meshStandardMaterial color="#1a1226" roughness={0.9} />
        </mesh>
        <mesh ref={fireRef} position={[0, 0.42, 0.36]}>
          <coneGeometry args={[0.28, 0.56, 6]} />
          <meshBasicMaterial color="#ff923c" toneMapped={false} />
        </mesh>
        {/* Framed keepsake photo above mantle */}
        <mesh position={[0, 2.38, -0.22]}>
          <boxGeometry args={[1.3, 1.0, 0.08]} />
          <meshStandardMaterial color="#dfb65e" roughness={0.32} metalness={0.84} />
        </mesh>
        <mesh position={[0, 2.38, -0.17]}>
          <planeGeometry args={[1.14, 0.84]} />
          {photoTex ? (
            <meshBasicMaterial map={photoTex} />
          ) : (
            <meshStandardMaterial color="#49397a" />
          )}
        </mesh>
      </group>

      {/* ─── COZY CHAIR & GUITAR SERENADE CORNER (Right side!) ─── */}
      <group name="house-chair-corner" position={[2.35, 0.24, -0.55]} rotation={[0, -0.45, 0]}>
        {/* Plush velvet rose-pink armchair */}
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[1.18, 0.34, 1.08]} />
          <meshStandardMaterial color="#c76498" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.82, -0.44]}>
          <boxGeometry args={[1.18, 0.92, 0.26]} />
          <meshStandardMaterial color="#b85488" roughness={0.88} />
        </mesh>
        {[-0.56, 0.56].map((ax) => (
          <mesh key={ax} position={[ax, 0.56, 0]}>
            <boxGeometry args={[0.22, 0.42, 1.04]} />
            <meshStandardMaterial color="#a64a7c" roughness={0.88} />
          </mesh>
        ))}

        {/* Warm brass floor lamp beside chair */}
        <group position={[1.05, 0, -0.65]}>
          <mesh position={[0, 0.95, 0]}>
            <cylinderGeometry args={[0.045, 0.055, 1.9, 8]} />
            <meshStandardMaterial color="#d9b25e" metalness={0.85} roughness={0.32} />
          </mesh>
          <mesh position={[0, 1.95, 0]}>
            <cylinderGeometry args={[0.22, 0.34, 0.42, 12]} />
            <meshStandardMaterial
              color="#fff0c6"
              emissive="#ffd27a"
              emissiveIntensity={1.65}
              toneMapped={false}
            />
          </mesh>
        </group>

        {/* Acoustic guitar resting on stand when not being played */}
        {houseActivity !== 'guitar' && (
          <group position={[-0.95, 0.52, -0.48]} rotation={[0.18, 0.32, -0.15]}>
            <mesh>
              <sphereGeometry args={[0.28, 12, 12]} />
              <meshStandardMaterial color="#c67e3e" roughness={0.48} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <sphereGeometry args={[0.2, 12, 12]} />
              <meshStandardMaterial color="#d48c4a" roughness={0.48} />
            </mesh>
            <mesh position={[0, 0.65, 0]}>
              <boxGeometry args={[0.09, 0.72, 0.06]} />
              <meshStandardMaterial color="#593221" roughness={0.62} />
            </mesh>
          </group>
        )}
      </group>

      {/* Cute wooden coffee table with twin warm mugs */}
      <group position={[0.25, 0.24, 1.1]}>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[1.45, 0.08, 0.85]} />
          <meshStandardMaterial color="#5c392a" roughness={0.65} />
        </mesh>
        {[-0.6, 0.6].map((lx) =>
          [-0.32, 0.32].map((lz) => (
            <mesh key={`${lx}-${lz}`} position={[lx, 0.18, lz]}>
              <cylinderGeometry args={[0.05, 0.04, 0.36, 6]} />
              <meshStandardMaterial color="#3c251c" roughness={0.78} />
            </mesh>
          )),
        )}
        {[-0.28, 0.28].map((mx) => (
          <mesh key={mx} position={[mx, 0.47, 0]}>
            <cylinderGeometry args={[0.08, 0.07, 0.14, 10]} />
            <meshStandardMaterial color="#fff3e6" roughness={0.35} />
          </mesh>
        ))}
      </group>

      {/* Front exterior wall + pitched roof (cleanly hidden when you enter the house!) */}
      {!isInside && (
        <group name="house-exterior-shell">
          {/* Left & Right front wall framing the warm open doorway */}
          <mesh position={[-2.65, 1.85, 3.72]}>
            <boxGeometry args={[3.5, 3.3, 0.26]} />
            <meshStandardMaterial color="#4a3869" roughness={0.82} />
          </mesh>
          <mesh position={[2.65, 1.85, 3.72]}>
            <boxGeometry args={[3.5, 3.3, 0.26]} />
            <meshStandardMaterial color="#4a3869" roughness={0.82} />
          </mesh>
          <mesh position={[0, 2.85, 3.72]}>
            <boxGeometry args={[1.8, 1.3, 0.26]} />
            <meshStandardMaterial color="#4a3869" roughness={0.82} />
          </mesh>
          {/* Glowing golden cottage windows */}
          {[-2.8, 2.8].map((wx) => (
            <mesh key={wx} position={[wx, 1.95, 3.87]}>
              <planeGeometry args={[1.35, 1.25]} />
              <meshBasicMaterial color="#ffe49e" toneMapped={false} />
            </mesh>
          ))}
          {/* Illuminated wooden front door frame (clickable to open Our House!) */}
          <mesh
            position={[0, 1.15, 3.74]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenHouse?.();
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <boxGeometry args={[1.6, 2.3, 0.14]} />
            <meshStandardMaterial color="#7a4c36" roughness={0.6} />
          </mesh>
          {/* Brass doorknob */}
          <mesh position={[0.48, 1.05, 3.84]}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshStandardMaterial color="#f5cf72" metalness={0.88} roughness={0.25} />
          </mesh>
          {/* Cozy pitched roof */}
          <mesh position={[0, 4.45, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[7.15, 2.65, 4]} />
            <meshStandardMaterial color="#2a2252" roughness={0.68} metalness={0.2} />
          </mesh>
          {/* Large glowing "OUR HOUSE" front signboard (clickable too!) */}
          <mesh
            position={[0, 3.12, 3.96]}
            onClick={(e) => {
              e.stopPropagation();
              onOpenHouse?.();
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <planeGeometry args={[3.35, 0.84]} />
            <meshBasicMaterial map={signTex} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Soft warm home interior light */}
      <pointLight
        position={[0, 3.1, 0.2]}
        color="#ffe2ad"
        intensity={isInside ? (houseActivity === 'sleep' ? 8 : 16) : 6}
        distance={14}
        decay={2}
      />
      <pointLight position={[0.25, 1.0, -2.5]} color="#ff9d52" intensity={8} distance={7} decay={2} />
    </group>
  );
}

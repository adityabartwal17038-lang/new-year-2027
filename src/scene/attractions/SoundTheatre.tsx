import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS } from '@/src/config/attractions';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';

interface SoundTheatreProps {
  /** True when the user opened the "Tum Ho Toh" Sound Theatre player */
  isActive: boolean;
}

function createMarqueeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#180f38';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#ff9bd4';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 28px sans-serif';
  ctx.fillStyle = '#f8c8f5';
  ctx.fillText('GRAND SOUND THEATRE', 384, 54);

  ctx.font = 'bold 74px Georgia, serif';
  ctx.fillStyle = '#fff5d9';
  ctx.shadowColor = '#ff72c0';
  ctx.shadowBlur = 22;
  ctx.fillText('TUM HO TOH', 384, 126);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a vibrant romantic album poster for "Tum Ho Toh · Saiyaara"
 * locally on Canvas so it loads instantly with zero CORS or hotlink risk.
 */
function createTumHoTohPosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Dreamy midnight rose-violet twilight sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#120830');
  sky.addColorStop(0.35, '#3b155e');
  sky.addColorStop(0.68, '#8d3378');
  sky.addColorStop(0.88, '#e36f9c');
  sky.addColorStop(1, '#1d0d33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Twinkling stars
  for (let i = 0; i < 65; i++) {
    const sx = (Math.sin(i * 91.7) * 0.5 + 0.5) * canvas.width;
    const sy = (Math.cos(i * 47.3) * 0.5 + 0.5) * 340;
    const r = (i % 5 === 0 ? 2.6 : 1.3);
    ctx.fillStyle = i % 3 === 0 ? '#ffe8b5' : '#ffffff';
    ctx.globalAlpha = 0.45 + (i % 4) * 0.14;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Radiant glowing full moon behind the romantic couple silhouette
  const moonGrad = ctx.createRadialGradient(256, 290, 24, 256, 290, 175);
  moonGrad.addColorStop(0, '#fff7dc');
  moonGrad.addColorStop(0.45, 'rgba(255, 198, 218, 0.72)');
  moonGrad.addColorStop(1, 'rgba(255, 120, 185, 0)');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(256, 290, 175, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff5dc';
  ctx.beginPath();
  ctx.arc(256, 286, 76, 0, Math.PI * 2);
  ctx.fill();

  // Delicate golden soundwave rings radiating softly around the moon
  ctx.strokeStyle = 'rgba(255, 224, 152, 0.42)';
  ctx.lineWidth = 2.5;
  [104, 134, 166].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(256, 286, radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Glowing pink floating heart above the couple
  ctx.save();
  ctx.translate(256, 225);
  ctx.scale(1.15, 1.15);
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-18, -2, -18, -16, -9, -16);
  ctx.bezierCurveTo(-3, -16, 0, -11, 0, -8);
  ctx.bezierCurveTo(0, -11, 3, -16, 9, -16);
  ctx.bezierCurveTo(18, -16, 18, -2, 0, 12);
  ctx.closePath();
  ctx.shadowColor = '#ff72c0';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ff9bd4';
  ctx.fill();
  ctx.restore();

  // Soft hills / beach horizon
  ctx.fillStyle = '#180c30';
  ctx.beginPath();
  ctx.moveTo(0, 445);
  ctx.quadraticCurveTo(140, 405, 256, 420);
  ctx.quadraticCurveTo(380, 435, 512, 398);
  ctx.lineTo(512, 640);
  ctx.lineTo(0, 640);
  ctx.closePath();
  ctx.fill();

  // Romantic couple silhouette standing hand-in-hand
  ctx.fillStyle = '#120826';
  // Boy (left)
  ctx.beginPath();
  ctx.arc(224, 326, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(202, 346, 44, 78, 16);
  ctx.fill();
  // Girl (right)
  ctx.beginPath();
  ctx.arc(286, 336, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(268, 355);
  ctx.lineTo(304, 355);
  ctx.lineTo(318, 425);
  ctx.lineTo(254, 425);
  ctx.closePath();
  ctx.fill();
  // Clasped hands link
  ctx.strokeStyle = '#120826';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(240, 376);
  ctx.lineTo(270, 376);
  ctx.stroke();

  // Elegant gold border framing the poster
  ctx.strokeStyle = '#f5d27e';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);
  ctx.strokeStyle = 'rgba(255, 168, 218, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, canvas.width - 60, canvas.height - 60);

  // Typography at bottom
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 24px sans-serif';
  ctx.fillStyle = '#ffd1ec';
  ctx.shadowColor = '#ff72c0';
  ctx.shadowBlur = 10;
  ctx.fillText('SAIYAARA · NOW PLAYING', 256, 492);

  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillStyle = '#fff5dc';
  ctx.shadowColor = '#ffaaea';
  ctx.shadowBlur = 20;
  ctx.fillText('TUM HO TOH', 256, 548);

  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = '#f6d4ff';
  ctx.shadowBlur = 6;
  ctx.fillText('Vishal Mishra & Hansika Pareek', 256, 594);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const EQ_BARS = 11;

/**
 * Enlarged Open-Air Grand Sound Theatre showcasing "Tum Ho Toh" with a vibrant
 * framed Saiyaara album poster centerpiece, glowing marquee, twin speaker towers,
 * animated neon equalizer bars, fairy string lights & cozy floor cushions.
 */
export function SoundTheatre({ isActive }: SoundTheatreProps) {
  const def = ISLAND_ATTRACTIONS.theatre;
  const groundY = useMemo(() => terrainHeightAt(def.x, def.z), [def.x, def.z]);
  const marqueeTex = useMemo(() => createMarqueeTexture(), []);
  const posterTex = useMemo(() => createTumHoTohPosterTexture(), []);
  const eqRefs = useRef<(THREE.Mesh | null)[]>([]);
  const ringRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    return () => {
      marqueeTex.dispose();
      posterTex.dispose();
    };
  }, [marqueeTex, posterTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const speed = isActive ? 5.6 : 2.6;
    const amp = isActive ? 2.15 : 1.0;

    for (let i = 0; i < EQ_BARS; i++) {
      const bar = eqRefs.current[i];
      if (!bar) continue;
      const centerWeight = 1 - Math.abs(i - (EQ_BARS - 1) / 2) / ((EQ_BARS + 1) / 2);
      const h =
        0.3 + (0.5 + 0.5 * Math.sin(t * speed + i * 0.85)) * amp * (0.45 + centerWeight * 0.85);
      bar.scale.y = h;
      bar.position.y = 0.72 + h * 0.36;
    }

    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = isActive ? 0.74 + Math.sin(t * 3.8) * 0.14 : 0.38 + Math.sin(t * 1.9) * 0.08;
    }
  });

  return (
    <group
      name="sound-theatre"
      position={[def.x, groundY, def.z]}
      rotation={[0, def.rotationY, 0]}
    >
      {/* Enlarged circular listening plaza pad */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[5.2, 42]} />
        <meshStandardMaterial color="#2b1f52" roughness={0.76} metalness={0.18} />
      </mesh>

      {/* Radiant pink-violet proximity ring */}
      <mesh ref={ringRef} position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.85, 5.1, 56]} />
        <meshBasicMaterial
          color="#e59eff"
          transparent
          opacity={0.38}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Grand raised wooden & brass stage platform */}
      <mesh position={[0, 0.28, -1.85]} receiveShadow>
        <boxGeometry args={[7.2, 0.56, 3.2]} />
        <meshStandardMaterial color="#34235e" roughness={0.55} metalness={0.28} />
      </mesh>
      <mesh position={[0, 0.565, -0.27]}>
        <boxGeometry args={[7.24, 0.07, 0.1]} />
        <meshStandardMaterial
          color="#ff9bd4"
          emissive="#ff62b8"
          emissiveIntensity={1.65}
          toneMapped={false}
        />
      </mesh>

      {/* Enlarged stage backdrop wall */}
      <mesh position={[0, 2.95, -3.1]}>
        <boxGeometry args={[6.9, 4.9, 0.26]} />
        <meshStandardMaterial color="#1f1442" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Twin grand golden canopy pillars */}
      {[-3.35, 3.35].map((px) => (
        <group key={px} position={[px, 0, -2.75]}>
          <mesh position={[0, 2.75, 0]}>
            <cylinderGeometry args={[0.18, 0.24, 5.5, 12]} />
            <meshStandardMaterial color="#d8af5e" roughness={0.32} metalness={0.84} />
          </mesh>
        </group>
      ))}

      {/* Front canopy overhang pillars */}
      {[-3.35, 3.35].map((px) => (
        <mesh key={`f-${px}`} position={[px, 2.75, -0.55]}>
          <cylinderGeometry args={[0.12, 0.16, 5.5, 10]} />
          <meshStandardMaterial color="#c99f52" roughness={0.35} metalness={0.82} />
        </mesh>
      ))}

      {/* Grand acoustic stage canopy roof + neon fairy bulbs */}
      <mesh position={[0, 5.42, -1.75]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[7.9, 0.24, 3.85]} />
        <meshStandardMaterial color="#311d62" roughness={0.42} metalness={0.45} />
      </mesh>
      {Array.from({ length: 13 }).map((_, i) => {
        const bx = -3.4 + i * (6.8 / 12);
        const col = i % 3 === 0 ? '#ffe6a3' : i % 3 === 1 ? '#ff9bd4' : '#85e3ff';
        return (
          <mesh key={i} position={[bx, 5.18, 0.08]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshBasicMaterial color={col} toneMapped={false} />
          </mesh>
        );
      })}

      {/* Illuminated Grand "TUM HO TOH" marquee header */}
      <mesh position={[0, 4.45, -2.86]}>
        <planeGeometry args={[5.4, 1.32]} />
        <meshBasicMaterial map={marqueeTex} toneMapped={false} />
      </mesh>

      {/* Centerpiece glowing Saiyaara "TUM HO TOH" Album Poster! */}
      <group position={[0, 2.18, -2.84]}>
        <mesh position={[0, 0, -0.04]}>
          <boxGeometry args={[2.32, 2.86, 0.1]} />
          <meshStandardMaterial color="#f0c869" roughness={0.28} metalness={0.86} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[2.12, 2.66]} />
          <meshBasicMaterial map={posterTex} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.2, 1.2]} color="#ffa6d8" intensity={7} distance={8} decay={2} />
      </group>

      {/* Left & Right animated neon equalizer wings framing the poster */}
      <group position={[0, 0.48, -2.8]}>
        {Array.from({ length: EQ_BARS }).map((_, i) => {
          const offset = i - (EQ_BARS - 1) / 2;
          // Leave clean center window for the Tum Ho Toh poster
          if (Math.abs(offset) <= 2) return null;
          const x = offset * 0.56;
          const color = i % 3 === 0 ? '#ffd87e' : i % 3 === 1 ? '#ff8ad2' : '#73ccff';
          return (
            <mesh
              key={i}
              ref={(el) => {
                eqRefs.current[i] = el;
              }}
              position={[x, 1.0, 0]}
            >
              <boxGeometry args={[0.26, 0.85, 0.16]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={1.7}
                toneMapped={false}
              />
            </mesh>
          );
        })}
      </group>

      {/* Towering Left & Right concert speaker stacks */}
      {[-2.82, 2.82].map((sx) => (
        <group key={sx} position={[sx, 0.56, -1.65]}>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[0.92, 2.3, 0.78]} />
            <meshStandardMaterial color="#18162a" roughness={0.55} metalness={0.35} />
          </mesh>
          {[0.65, 1.55].map((sy, idx) => (
            <mesh key={sy} position={[0, sy, 0.41]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[idx === 0 ? 0.28 : 0.2, 0.036, 8, 24]} />
              <meshStandardMaterial
                color="#ff9bd4"
                emissive="#ff52b0"
                emissiveIntensity={isActive ? 2.4 : 1.2}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Cozy oversized viewing poufs facing the grand stage */}
      {[-0.95, 0.95].map((cx, i) => (
        <mesh key={cx} position={[cx, 0.16, 1.95]}>
          <cylinderGeometry args={[0.56, 0.64, 0.3, 16]} />
          <meshStandardMaterial color={i === 0 ? '#a6449e' : '#693bbf'} roughness={0.85} />
        </mesh>
      ))}

      {/* Radiant pink-violet stage wash */}
      <pointLight
        position={[0, 4.4, 0.8]}
        color="#e2a6ff"
        intensity={isActive ? 20 : 12}
        distance={18}
        decay={2}
      />
    </group>
  );
}

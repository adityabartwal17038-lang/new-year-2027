import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface LovePandaSkyBurstProps {
  /** True while riding the Giant Ferris Wheel and crackers are crackling overhead */
  active: boolean;
  /** Increments each time wheel cracker volley launches to re-bloom the message brightly */
  burstId: number;
}

function createSkyMessageTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft fireworks bloom backdrop halo
  const grad = ctx.createRadialGradient(512, 128, 12, 512, 128, 420);
  grad.addColorStop(0, 'rgba(255, 150, 200, 0.42)');
  grad.addColorStop(0.5, 'rgba(255, 215, 130, 0.22)');
  grad.addColorStop(1, 'rgba(255, 150, 200, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Sparkling little stars around the sky message
  const stars = [
    [110, 72], [180, 188], [890, 68], [835, 192], [512, 34], [305, 52], [720, 48],
  ];
  for (const [sx, sy] of stars) {
    ctx.fillStyle = '#fff3be';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 82px Georgia, serif';

  ctx.shadowColor = '#ff72b6';
  ctx.shadowBlur = 32;
  ctx.fillStyle = '#ffe5f2';
  ctx.fillText('LOVE U MY PANDA', 512, 128);

  ctx.shadowColor = '#ffe082';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = '#ffd573';
  ctx.lineWidth = 3;
  ctx.strokeText('LOVE U MY PANDA', 512, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Radiant fireworks sky message ("LOVE U MY PANDA") that blooms brilliantly
 * in the midnight sky above the crackling Giant Wheel fireworks!
 */
export function LovePandaSkyBurst({ active, burstId }: LovePandaSkyBurstProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const ageRef = useRef(0);
  const prevBurstRef = useRef(burstId);
  const tex = useMemo(() => createSkyMessageTexture(), []);

  useEffect(() => {
    if (burstId !== prevBurstRef.current) {
      prevBurstRef.current = burstId;
      ageRef.current = 0;
    }
  }, [burstId]);

  useEffect(() => {
    return () => {
      tex.dispose();
    };
  }, [tex]);

  useFrame((state, rawDelta) => {
    if (!meshRef.current) return;
    if (!active) {
      meshRef.current.visible = false;
      return;
    }

    meshRef.current.visible = true;
    ageRef.current += Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const bloom = THREE.MathUtils.smoothstep(ageRef.current, 0.0, 0.9);
    const pulse = 0.88 + Math.sin(t * 2.4) * 0.12;
    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    mat.opacity = bloom * pulse;

    const scale = 0.78 + bloom * 0.24 + Math.sin(t * 1.4) * 0.03;
    meshRef.current.scale.set(scale, scale, 1);
    meshRef.current.position.y = 20.5 + Math.sin(t * 0.9) * 0.45;
  });

  return (
    <mesh
      ref={meshRef}
      name="love-u-my-panda-sky-burst"
      position={[0, 20.5, -26]}
      visible={false}
      renderOrder={12}
    >
      <planeGeometry args={[28, 7]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={0}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

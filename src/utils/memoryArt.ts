import type { MemoryPhoto } from '@/src/config/personalization';

const artCache = new Map<string, string>();

/**
 * Generates crisp, dreamy midnight-gold painterly keepsake artwork data URLs
 * so the 3D floating gallery and expandable viewer work cleanly out of the box
 * with zero broken external image requests. Any user-supplied photo URL in
 * personalization.ts automatically takes priority over these defaults.
 */
export function getMemoryArtworkUrl(theme: MemoryPhoto['artTheme']): string {
  const cached = artCache.get(theme);
  if (cached) return cached;

  if (typeof document === 'undefined') return '';

  const w = 640;
  const h = 800;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Base midnight sky gradient per theme
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (theme === 'starlight') {
    sky.addColorStop(0, '#090b28');
    sky.addColorStop(0.52, '#231757');
    sky.addColorStop(1, '#4b2a73');
  } else if (theme === 'lanterns') {
    sky.addColorStop(0, '#0c0d29');
    sky.addColorStop(0.55, '#2b184b');
    sky.addColorStop(1, '#66315e');
  } else if (theme === 'moonrise') {
    sky.addColorStop(0, '#070c26');
    sky.addColorStop(0.48, '#17295d');
    sky.addColorStop(1, '#26447c');
  } else {
    sky.addColorStop(0, '#0a0826');
    sky.addColorStop(0.5, '#2d1454');
    sky.addColorStop(1, '#612868');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft deterministic twinkling starfield
  let seed = theme === 'starlight' ? 11 : theme === 'lanterns' ? 23 : theme === 'moonrise' ? 37 : 53;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 95; i++) {
    const x = rand() * w;
    const y = rand() * h * 0.65;
    const r = 0.8 + rand() * 2.1;
    ctx.fillStyle = `rgba(255, 246, 224, ${0.35 + rand() * 0.6})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Theme-specific focal artwork
  if (theme === 'starlight') {
    // Sweeping aurora ribbon + crescent moon + silhouette pine hills
    const aurora = ctx.createRadialGradient(w * 0.5, h * 0.34, 20, w * 0.5, h * 0.34, 280);
    aurora.addColorStop(0, 'rgba(196, 152, 255, 0.52)');
    aurora.addColorStop(0.5, 'rgba(104, 156, 255, 0.22)');
    aurora.addColorStop(1, 'rgba(10, 12, 36, 0)');
    ctx.fillStyle = aurora;
    ctx.fillRect(0, 0, w, h);

    // Delicate glowing crescent moon
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.3, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181340';
    ctx.beginPath();
    ctx.arc(w * 0.5 + 22, h * 0.3 - 10, 52, 0, Math.PI * 2);
    ctx.fill();

    // Rolling horizon hills
    ctx.fillStyle = '#0e0b24';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.28, h * 0.58, w * 0.55, h * 0.7);
    ctx.quadraticCurveTo(w * 0.82, h * 0.8, w, h * 0.64);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Warm golden horizon star shimmer
    for (let i = 0; i < 24; i++) {
      const lx = rand() * w;
      const ly = h * 0.48 + rand() * h * 0.2;
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
      g.addColorStop(0, 'rgba(255, 224, 148, 0.85)');
      g.addColorStop(1, 'rgba(255, 224, 148, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme === 'lanterns') {
    // Calm water reflection bottom
    const water = ctx.createLinearGradient(0, h * 0.62, 0, h);
    water.addColorStop(0, '#1f163b');
    water.addColorStop(1, '#09091f');
    ctx.fillStyle = water;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // Floating warm golden sky lanterns
    const lanterns = [
      [w * 0.28, h * 0.42, 24],
      [w * 0.52, h * 0.28, 34],
      [w * 0.74, h * 0.46, 22],
      [w * 0.41, h * 0.52, 18],
      [w * 0.64, h * 0.2, 16],
      [w * 0.22, h * 0.22, 14],
    ];
    lanterns.forEach(([lx, ly, r]) => {
      const halo = ctx.createRadialGradient(lx, ly, r * 0.15, lx, ly, r * 3.8);
      halo.addColorStop(0, 'rgba(255, 224, 142, 0.85)');
      halo.addColorStop(0.4, 'rgba(255, 162, 118, 0.28)');
      halo.addColorStop(1, 'rgba(255, 162, 118, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(lx, ly, r * 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.roundRect(lx - r * 0.55, ly - r * 0.72, r * 1.1, r * 1.35, r * 0.35);
      ctx.fill();

      // Mirror glow ripple on water
      const ry = h * 0.66 + (h * 0.62 - ly) * 0.45;
      ctx.fillStyle = 'rgba(255, 212, 128, 0.24)';
      ctx.fillRect(lx - r * 0.9, ry, r * 1.8, 5);
    });
  } else if (theme === 'moonrise') {
    // Large luminous harvest moon + shimmering sea reflection ribbon
    const moonGlow = ctx.createRadialGradient(w * 0.5, h * 0.38, 28, w * 0.5, h * 0.38, 260);
    moonGlow.addColorStop(0, 'rgba(244, 240, 255, 0.9)');
    moonGlow.addColorStop(0.35, 'rgba(130, 180, 255, 0.35)');
    moonGlow.addColorStop(1, 'rgba(14, 22, 58, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#f8f5ff';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.38, 86, 0, Math.PI * 2);
    ctx.fill();

    // Deep midnight ocean
    const sea = ctx.createLinearGradient(0, h * 0.6, 0, h);
    sea.addColorStop(0, '#122959');
    sea.addColorStop(1, '#060c24');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.6, w, h * 0.4);

    // Moon reflection strokes across waves
    for (let i = 0; i < 28; i++) {
      const py = h * 0.62 + i * 10;
      const spread = 110 + i * 4.5;
      ctx.fillStyle = `rgba(235, 242, 255, ${0.42 - i * 0.011})`;
      ctx.fillRect(w * 0.5 - spread * (0.4 + rand() * 0.25), py, spread * (0.8 + rand() * 0.3), 3.5);
    }
  } else {
    // Golden & rose-pink celebratory starburst fireworks silhouette
    const bursts = [
      { cx: w * 0.5, cy: h * 0.34, r: 165, c1: '#ffe69c', c2: '#ff8bc4' },
      { cx: w * 0.25, cy: h * 0.46, r: 95, c1: '#b894ff', c2: '#75d0ff' },
      { cx: w * 0.78, cy: h * 0.26, r: 105, c1: '#fff1c9', c2: '#ffd068' },
    ];
    bursts.forEach(({ cx, cy, r, c1, c2 }) => {
      const halo = ctx.createRadialGradient(cx, cy, 6, cx, cy, r * 1.15);
      halo.addColorStop(0, 'rgba(255, 245, 212, 0.5)');
      halo.addColorStop(1, 'rgba(255, 245, 212, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.15, 0, Math.PI * 2);
      ctx.fill();

      const rays = 32;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        const len = r * (0.65 + rand() * 0.35);
        ctx.strokeStyle = i % 2 === 0 ? c1 : c2;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
        ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * len, cy + Math.sin(a) * len, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Dark island ridge bottom silhouette
    ctx.fillStyle = '#09071f';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.74);
    ctx.quadraticCurveTo(w * 0.5, h * 0.65, w, h * 0.76);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle gilded inner vignette frame border
  ctx.strokeStyle = 'rgba(246, 216, 146, 0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  artCache.set(theme, dataUrl);
  return dataUrl;
}

export function resolveMemoryImageUrl(photo: MemoryPhoto): string {
  return photo.imageUrl.trim() ? photo.imageUrl : getMemoryArtworkUrl(photo.artTheme);
}

import * as THREE from 'three';

/**
 * Procedural HTML5 Canvas PBR textures for Stage 2.
 * Zero external files, zero 404s, crisp anisotropic filtering.
 */

export interface PlazaTextureSet {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates an ornate celestial medallion floor texture for the Central
 * Celebration Plaza with midnight marble, subtle gold filigree, and violet-blue
 * luminescent inlay channels. The center stays flat and open for Stage 3 dancers.
 */
export function createPlazaTextures(): PlazaTextureSet {
  const size = 1024;
  const half = size / 2;
  const rng = seeded(202705);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const c = colorCanvas.getContext('2d')!;

  const emCanvas = document.createElement('canvas');
  emCanvas.width = size;
  emCanvas.height = size;
  const e = emCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rg = rCanvas.getContext('2d')!;

  // Base deep midnight marble radial wash
  const baseGrad = c.createRadialGradient(half, half, 20, half, half, half);
  baseGrad.addColorStop(0, '#2a2452');
  baseGrad.addColorStop(0.45, '#1e1a40');
  baseGrad.addColorStop(0.78, '#171535');
  baseGrad.addColorStop(1, '#252142');
  c.fillStyle = baseGrad;
  c.fillRect(0, 0, size, size);

  e.fillStyle = '#000000';
  e.fillRect(0, 0, size, size);

  rg.fillStyle = '#6c6c6c';
  rg.fillRect(0, 0, size, size);

  // Subtle carved stone veining speckles
  for (let i = 0; i < 420; i++) {
    const a = rng() * Math.PI * 2;
    const rad = rng() * half;
    const x = half + Math.cos(a) * rad;
    const y = half + Math.sin(a) * rad;
    const w = 8 + rng() * 44;
    c.fillStyle =
      rng() > 0.5 ? 'rgba(130, 120, 195, 0.045)' : 'rgba(10, 11, 28, 0.09)';
    c.beginPath();
    c.ellipse(x, y, w, w * 0.25, rng() * Math.PI, 0, Math.PI * 2);
    c.fill();

    rg.fillStyle = rng() > 0.5 ? '#888888' : '#4a4a4a';
    rg.beginPath();
    rg.arc(x, y, 4 + rng() * 14, 0, Math.PI * 2);
    rg.fill();
  }

  // Soft radial tile joints (24 outer flagstones, 12 inner wedges)
  c.save();
  c.translate(half, half);
  e.save();
  e.translate(half, half);
  rg.save();
  rg.translate(half, half);

  c.strokeStyle = 'rgba(8, 9, 24, 0.55)';
  c.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    c.beginPath();
    c.moveTo(Math.cos(a) * 290, Math.sin(a) * 290);
    c.lineTo(Math.cos(a) * 498, Math.sin(a) * 498);
    c.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.beginPath();
    c.moveTo(Math.cos(a) * 115, Math.sin(a) * 115);
    c.lineTo(Math.cos(a) * 290, Math.sin(a) * 290);
    c.stroke();
  }

  // Subtle violet-blue glowing energy channel rings
  const glowingRings = [
    { r: 446, width: 10, color: '#7b5cff', glow: '#6c52f2', alpha: 0.9 },
    { r: 376, width: 6, color: '#4d9dff', glow: '#3e7ff0', alpha: 0.72 },
    { r: 288, width: 11, color: '#f2cb79', glow: '#dfb45e', alpha: 0.92 },
    { r: 196, width: 5, color: '#9c7aff', glow: '#7f5cff', alpha: 0.75 },
    { r: 112, width: 8, color: '#f9e3ad', glow: '#e0b35a', alpha: 0.95 },
  ];

  for (const ring of glowingRings) {
    c.beginPath();
    c.arc(0, 0, ring.r, 0, Math.PI * 2);
    c.strokeStyle = ring.color;
    c.lineWidth = ring.width;
    c.stroke();

    e.shadowColor = ring.glow;
    e.shadowBlur = 18;
    e.globalAlpha = ring.alpha;
    e.beginPath();
    e.arc(0, 0, ring.r, 0, Math.PI * 2);
    e.strokeStyle = ring.color;
    e.lineWidth = ring.width;
    e.stroke();
    e.shadowBlur = 0;
    e.globalAlpha = 1;

    // Polished glossy channel
    rg.beginPath();
    rg.arc(0, 0, ring.r, 0, Math.PI * 2);
    rg.strokeStyle = '#222222';
    rg.lineWidth = ring.width + 4;
    rg.stroke();
  }

  // Central luminous 12-point compass starburst inlay (subtle, elegant, flat)
  const drawStar = (
    ctx: CanvasRenderingContext2D,
    points: number,
    outerR: number,
    innerR: number,
    fill: string,
    stroke: string,
    lineW: number,
  ) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    ctx.stroke();
  };

  drawStar(c, 8, 282, 134, 'rgba(56, 42, 118, 0.36)', '#e9c675', 4);
  e.shadowColor = '#7e5cff';
  e.shadowBlur = 22;
  drawStar(e, 8, 282, 134, 'rgba(98, 72, 210, 0.25)', '#f3d48c', 4);
  e.shadowBlur = 0;

  drawStar(c, 12, 108, 48, 'rgba(223, 180, 94, 0.22)', '#fae5b2', 3);
  e.shadowColor = '#e9bd62';
  e.shadowBlur = 16;
  drawStar(e, 12, 108, 48, 'rgba(241, 209, 138, 0.36)', '#ffefc7', 3.5);
  e.shadowBlur = 0;

  // Center jewel core glow
  const coreGrad = e.createRadialGradient(0, 0, 2, 0, 0, 62);
  coreGrad.addColorStop(0, 'rgba(255, 244, 210, 0.95)');
  coreGrad.addColorStop(0.42, 'rgba(145, 116, 255, 0.55)');
  coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  e.fillStyle = coreGrad;
  e.beginPath();
  e.arc(0, 0, 62, 0, Math.PI * 2);
  e.fill();

  // Outer celestial dot inlays (24 glowing markers)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = Math.cos(a) * 412;
    const y = Math.sin(a) * 412;
    const isMajor = i % 3 === 0;
    const dotR = isMajor ? 8 : 4.5;
    const col = isMajor ? '#f7dc9b' : '#79b4ff';

    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, dotR, 0, Math.PI * 2);
    c.fill();

    e.shadowColor = col;
    e.shadowBlur = 14;
    e.fillStyle = col;
    e.beginPath();
    e.arc(x, y, dotR, 0, Math.PI * 2);
    e.fill();
    e.shadowBlur = 0;
  }

  // Outer filigree diamond arc ticks
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    const x = Math.cos(a) * 332;
    const y = Math.sin(a) * 332;
    c.save();
    c.translate(x, y);
    c.rotate(a + Math.PI / 2);
    c.strokeStyle = '#d9b56a';
    c.lineWidth = 2.5;
    c.strokeRect(-7, -7, 14, 14);
    c.restore();

    e.save();
    e.translate(x, y);
    e.rotate(a + Math.PI / 2);
    e.strokeStyle = '#a487ff';
    e.lineWidth = 2.5;
    e.strokeRect(-7, -7, 14, 14);
    e.restore();
  }

  c.restore();
  e.restore();
  rg.restore();

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(emCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = 4;

  return {
    map,
    emissiveMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      emissiveMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates a soft procedural moon albedo texture with subtle maria craters
 * and luminous lavender-silver tone.
 */
export function createMoonTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = seeded(202799);

  const grad = ctx.createRadialGradient(size * 0.42, size * 0.38, 24, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0, '#fffdf5');
  grad.addColorStop(0.55, '#eef0ff');
  grad.addColorStop(0.88, '#c7cff2');
  grad.addColorStop(1, '#a9b3e0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Soft stylized lunar maria patches
  for (let i = 0; i < 34; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 68;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(130, 142, 198, 0.24)');
    g.addColorStop(1, 'rgba(130, 142, 198, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp subtle craters
  for (let i = 0; i < 24; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 5 + rng() * 20;
    ctx.fillStyle = 'rgba(116, 126, 178, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, r, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a soft radial glow texture used for lantern halos, moon corona,
 * and volumetric light accents.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.2, 'rgba(255, 250, 232, 0.7)');
  grad.addColorStop(0.5, 'rgba(215, 200, 255, 0.2)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

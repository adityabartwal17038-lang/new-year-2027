import type { SceneQualityProfile } from '@/src/types/experience';

/**
 * Checks whether the browser supports WebGL2/WebGL and probes the renderer
 * string to detect CPU software rasterizers (SwiftShader, llvmpipe, WARP).
 */
export function detectWebGLSupport(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return false;
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') {
    return true;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.innerWidth < 768 || window.innerWidth / Math.max(window.innerHeight, 1) < 0.85;
}

export function getSceneQualityProfile(isMobile = false): SceneQualityProfile {
  const isSoftwareGl = detectSoftwareWebGL();
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const maxDpr = isMobile ? 1.5 : 2;

  return {
    isSoftwareGl,
    isMobile,
    pixelRatio: isSoftwareGl ? 1 : Math.min(dpr, maxDpr),
    antialias: !isSoftwareGl,
    starCount: isMobile ? 1150 : 1600,
    dustCount: isMobile ? 85 : 140,
  };
}

/** Deterministic PRNG so starfields and particles are stable across renders. */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

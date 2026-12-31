import * as THREE from 'three';

/**
 * Smooth Catmull-Rom spline drone paths for the Stage 3 5-scene reveal.
 * Every control point clears the ocean (y >= 5.2), palms (y <= 8.2),
 * plaza arches (y <= 6.3), cottages (y <= 8.8), and observatory spire
 * (y <= 16.4) with generous margins so zero clipping occurs.
 */

export interface DronePathCurves {
  positionCurve: THREE.CatmullRomCurve3;
  lookAtCurve: THREE.CatmullRomCurve3;
  rollSamples: number[];
  fovSamples: number[];
}

export function buildDronePathCurves(isMobile: boolean): DronePathCurves {
  if (isMobile) {
    const positionPoints = [
      // SCENE 1 — Ocean Introduction (low, wide over moonlit waves)
      new THREE.Vector3(-4, 6.8, 76),
      new THREE.Vector3(7, 8.2, 54),
      // SCENE 2 — Island Reveal (smooth rise revealing full island silhouette)
      new THREE.Vector3(28, 22.5, 42),
      // SCENE 3 — Island Flyover (above palms, harbor house & shrine)
      new THREE.Vector3(20, 18.8, 12),
      new THREE.Vector3(2, 22.8, 4),
      new THREE.Vector3(-15, 19.2, 11),
      // SCENE 4 — Central Plaza Reveal (graceful curved orbit around plaza rim)
      new THREE.Vector3(-14.5, 14.0, 19.5),
      new THREE.Vector3(-1.5, 13.6, 25.5),
      // SCENE 5 — Final Mobile Plaza Position (elevated 3/4 view fitting arches & floor)
      new THREE.Vector3(11.2, 13.8, 22.4),
    ];

    const lookAtPoints = [
      new THREE.Vector3(-2, 6.8, -26),
      new THREE.Vector3(0, 5.2, -16),
      new THREE.Vector3(0, 3.6, -2),
      new THREE.Vector3(2, 3.8, -4),
      new THREE.Vector3(-1, 3.6, -1),
      new THREE.Vector3(0, 3.2, 0),
      new THREE.Vector3(0, 3.0, -0.5),
      new THREE.Vector3(0, 3.0, -0.6),
      new THREE.Vector3(0, 3.0, -0.6),
    ];

    return {
      positionCurve: new THREE.CatmullRomCurve3(positionPoints, false, 'catmullrom', 0.45),
      lookAtCurve: new THREE.CatmullRomCurve3(lookAtPoints, false, 'catmullrom', 0.45),
      // Subtle drone banking roll (radians) returning smoothly to horizon level
      rollSamples: [0, -0.024, 0.032, 0.036, -0.018, -0.034, -0.014, 0.008, 0],
      fovSamples: [60, 58, 53, 52, 52, 52, 53, 54, 54],
    };
  }

  const positionPoints = [
    // SCENE 1 — Ocean Introduction (wide low pass over shimmering moonlit water)
    new THREE.Vector3(-5, 5.4, 72),
    new THREE.Vector3(6, 7.0, 50),
    // SCENE 2 — Island Reveal (ascending sweep unveiling the complete island shape)
    new THREE.Vector3(27, 19.5, 36),
    // SCENE 3 — Island Flyover (soaring cleanly above palms, dock & glowing rooftops)
    new THREE.Vector3(17.5, 16.4, 10.5),
    new THREE.Vector3(1.5, 20.6, 3.5),
    new THREE.Vector3(-13.2, 16.5, 9.2),
    // SCENE 4 — Central Plaza Reveal (smooth curved arc around front rim of plaza)
    new THREE.Vector3(-12.8, 11.4, 14.8),
    new THREE.Vector3(-1.8, 10.6, 19.4),
    // SCENE 5 — Final Desktop Plaza Position (signature elevated 3/4 view)
    new THREE.Vector3(8.8, 10.8, 16.2),
  ];

  const lookAtPoints = [
    new THREE.Vector3(-3, 6.2, -26),
    new THREE.Vector3(-1, 4.8, -16),
    new THREE.Vector3(0, 3.6, -2),
    new THREE.Vector3(1.5, 3.6, -3.5),
    new THREE.Vector3(-1, 3.4, -1),
    new THREE.Vector3(0, 3.1, -0.5),
    new THREE.Vector3(0, 3.0, -0.4),
    new THREE.Vector3(0, 3.0, -0.6),
    new THREE.Vector3(0, 3.0, -0.6),
  ];

  return {
    positionCurve: new THREE.CatmullRomCurve3(positionPoints, false, 'catmullrom', 0.45),
    lookAtCurve: new THREE.CatmullRomCurve3(lookAtPoints, false, 'catmullrom', 0.45),
    rollSamples: [0, -0.025, 0.034, 0.042, -0.015, -0.036, -0.016, 0.008, 0],
    fovSamples: [54, 52, 48, 48, 47, 47, 48, 48, 48],
  };
}

/** Linearly interpolates a numeric sample array across normalized t in [0, 1] */
export function sampleCurveScalar(samples: number[], t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (samples.length - 1);
  const idx = Math.min(samples.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  // Smoothstep blend eliminates harsh angular derivative jumps in roll/FOV
  const s = frac * frac * (3 - 2 * frac);
  return samples[idx] + (samples[idx + 1] - samples[idx]) * s;
}

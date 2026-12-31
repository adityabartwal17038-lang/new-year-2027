import * as THREE from 'three';

/**
 * Single deterministic source of truth for the Stage 2 floating tropical island.
 * Every terrain vertex, building plinth, tree, rock, bush, pathway stone, and
 * shoreline foam segment queries these exact functions so nothing floats or clips.
 */

export const WATER_LEVEL = 0;
export const PLAZA_RADIUS = 6.8;
export const PLAZA_HEIGHT = 2.6;

export interface BuildingSite {
  id: string;
  x: number;
  z: number;
  rotationY: number;
  padRadius: number;
  targetHeight?: number;
}

export const BUILDING_SITES: readonly BuildingSite[] = [
  // Tall Midnight Observatory Tower overlooking the plaza from the northern ridge
  { id: 'observatory', x: -1.6, z: -13.4, rotationY: 0.14, padRadius: 4.1, targetHeight: 4.1 },
  // Starlight Pavilion / Conservatory Gazebo (NW scenic overlook)
  { id: 'pavilion', x: -11.4, z: -5.6, rotationY: 0.92, padRadius: 3.4, targetHeight: 3.25 },
  // Lantern Cottage (West cozy hillside)
  { id: 'cottage-west', x: -10.8, z: 6.2, rotationY: 2.05, padRadius: 3.6, targetHeight: 2.45 },
  // Garden Shrine / Villa (NE terrace)
  { id: 'shrine-east', x: 10.6, z: -6.4, rotationY: -0.95, padRadius: 3.6, targetHeight: 3.1 },
  // Harbor Tea House / Boathouse (SE overlooking the beach cove & pier)
  { id: 'harbor-house', x: 11.4, z: 7.4, rotationY: -2.2, padRadius: 3.6, targetHeight: 1.55 },
] as const;

/** Extra flat sculpted pads & flora clear zones for interactive island attractions */
export const ATTRACTION_PADS = [
  { id: 'bonfire', x: -4.8, z: 13.8, padRadius: 3.3, targetHeight: 1.55 },
  { id: 'theatre', x: -19.5, z: 0.2, padRadius: 5.4, targetHeight: 1.85 },
  { id: 'gallery', x: 19.0, z: 0.2, padRadius: 5.4, targetHeight: 1.85 },
  { id: 'wheel', x: 8.8, z: -18.5, padRadius: 5.2, targetHeight: 2.55 },
  { id: 'house', x: -18.5, z: 16.5, padRadius: 5.8, targetHeight: 1.75 },
  { id: 'heart_hug', x: 5.4, z: 11.2, padRadius: 3.8, targetHeight: 1.55 },
  { id: 'dance_floor', x: 1.8, z: 20.5, padRadius: 4.5, targetHeight: 1.35 },
] as const;

export const DOCK_ANGLE = Math.PI * 0.28; // SE cove facing slightly toward viewer

/**
 * Organic island shoreline radius for a given polar angle (radians).
 * Expanded generously so the couple can roam freely across all attractions & Cozy House.
 */
export function islandRadiusAt(angle: number): number {
  const base = 39.5;
  const wave1 = Math.sin(angle * 2.0 + 0.5) * 2.6;
  const wave2 = Math.cos(angle * 3.0 - 0.8) * 1.85;
  const wave3 = Math.sin(angle * 5.0 + 1.9) * 0.9;
  const wave4 = Math.cos(angle * 7.0 - 0.3) * 0.45;

  // Gently carve a sheltered crescent bay around the dock angle
  const angleDelta = Math.atan2(Math.sin(angle - DOCK_ANGLE), Math.cos(angle - DOCK_ANGLE));
  const bayCarve = -2.4 * Math.exp(-(angleDelta * angleDelta) / 0.26);

  return base + wave1 + wave2 + wave3 + wave4 + bayCarve;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Gentle deterministic pseudo-noise for natural rolling hills */
function terrainNoise(x: number, z: number): number {
  return (
    Math.sin(x * 0.17 + z * 0.13) * 0.42 +
    Math.cos(x * 0.29 - z * 0.24) * 0.26 +
    Math.sin(x * 0.47 + z * 0.41 + 1.2) * 0.11
  );
}

/**
 * Curved main pathways radiating from the central plaza out toward the
 * buildings and the SE shoreline pier.
 */
export interface PathwaySegment {
  curve: THREE.CatmullRomCurve3;
  halfWidth: number;
}

export function createPathwayPoints(): { x: number; z: number }[][] {
  return [
    // South / SE grand path from plaza to harbor cove & dock
    [
      { x: 3.1, z: 5.9 },
      { x: 6.2, z: 9.8 },
      { x: 10.6, z: 13.6 },
      { x: 14.8, z: 17.8 },
    ],
    // North path from plaza to Observatory Tower
    [
      { x: -0.4, z: -6.7 },
      { x: -0.9, z: -9.4 },
      { x: -1.3, z: -11.4 },
    ],
    // NW path to Starlight Pavilion
    [
      { x: -6.2, z: -2.6 },
      { x: -8.6, z: -3.8 },
      { x: -10.2, z: -4.9 },
    ],
    // West path to Lantern Cottage
    [
      { x: -6.0, z: 3.0 },
      { x: -8.1, z: 4.5 },
      { x: -9.6, z: 5.6 },
    ],
    // NE path to Garden Shrine
    [
      { x: 6.1, z: -2.8 },
      { x: 8.2, z: -4.3 },
      { x: 9.6, z: -5.4 },
    ],
    // SW path from plaza gate straight to Bonfire Place
    [
      { x: -3.2, z: 6.0 },
      { x: -4.0, z: 9.4 },
      { x: -4.7, z: 11.8 },
    ],
    // West path from plaza gate to Big Sound Theatre ("Tum Ho Toh")
    [
      { x: -6.7, z: 0.4 },
      { x: -11.2, z: 0.3 },
      { x: -15.6, z: 0.2 },
    ],
    // East path from plaza gate to Big Love Gallery Pavilion
    [
      { x: 6.7, z: 0.3 },
      { x: 11.0, z: 0.2 },
      { x: 15.0, z: 0.2 },
    ],
    // North-East path toward Big Giant Ferris Wheel Swing
    [
      { x: 2.9, z: -6.1 },
      { x: 5.4, z: -10.8 },
      { x: 7.6, z: -15.2 },
    ],
    // Scenic SW path linking Bonfire directly to Our House porch
    [
      { x: -7.5, z: 14.2 },
      { x: -11.8, z: 15.2 },
      { x: -15.6, z: 16.0 },
    ],
    // South meadow path linking Heart Floor & Dance Together Floor
    [
      { x: 4.2, z: 13.8 },
      { x: 3.2, z: 16.5 },
      { x: 2.2, z: 18.2 },
    ],
    // Extended harbor path out to the larger shoreline dock
    [
      { x: 14.8, z: 17.8 },
      { x: 19.2, z: 22.8 },
      { x: 23.0, z: 27.2 },
    ],
  ];
}

const PATHWAY_SAMPLES: { x: number; z: number }[] = (() => {
  const samples: { x: number; z: number }[] = [];
  for (const path of createPathwayPoints()) {
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      const steps = 10;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        samples.push({
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
        });
      }
    }
  }
  return samples;
})();

export function distanceToPathway(x: number, z: number): number {
  let minSq = Infinity;
  for (let i = 0; i < PATHWAY_SAMPLES.length; i++) {
    const dx = x - PATHWAY_SAMPLES[i].x;
    const dz = z - PATHWAY_SAMPLES[i].z;
    const dSq = dx * dx + dz * dz;
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

/**
 * Computes ground elevation at world (x, z), seamlessly blending the flat
 * central plaza, sculpted building terraces, scenic northern ridge, curved
 * beach shelf, and submerged rocky drop-off.
 */
export function terrainHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  const angle = Math.atan2(z, x);
  const shoreR = islandRadiusAt(angle);
  const u = r / shoreR; // 0 = center, 1 = shoreline, >1 = underwater

  if (u > 1.24) {
    return -4.2;
  }

  // Base island profile: elevated plateau sloping down through mid-hills to beach
  const inlandMask = 1 - smoothstep(0.42, 0.96, u);
  const beachShelf = 1 - smoothstep(0.76, 1.04, u);
  const underwaterDrop = smoothstep(0.99, 1.22, u);

  // Subtle scenic amphitheater ridge behind the plaza (negative Z = north)
  const northBias = smoothstep(-2, -16, z);
  const ridgeLift = northBias * 1.45 * (1 - smoothstep(0.72, 0.94, u)) * smoothstep(5.5, 11.5, r);

  // Gently open southern cove approach facing the camera
  const southSlope = smoothstep(6, 20, z) * -0.55 * smoothstep(6.5, 12, r);

  const organic = terrainNoise(x, z) * (1 - smoothstep(0.68, 0.98, u));
  let h =
    0.55 * beachShelf +
    2.15 * inlandMask +
    ridgeLift +
    southSlope +
    organic * 0.68 -
    underwaterDrop * 4.4;

  // Slightly lift outer coastal rim cliffs on NW and NE sides for silhouette drama
  const cliffAngleDelta = Math.atan2(
    Math.sin(angle + Math.PI * 0.72),
    Math.cos(angle + Math.PI * 0.72),
  );
  const nwCliff = Math.exp(-(cliffAngleDelta * cliffAngleDelta) / 0.45) * smoothstep(0.55, 0.85, u) * (1 - smoothstep(0.88, 1.0, u));
  h += nwCliff * 1.5;

  // Blend smoothly into flat elevated Central Celebration Plaza
  const plazaBlend = 1 - smoothstep(PLAZA_RADIUS + 0.1, PLAZA_RADIUS + 2.6, r);
  h = THREE.MathUtils.lerp(h, PLAZA_HEIGHT, plazaBlend);

  // Gently flatten circular foundation pads for each fantasy building
  for (let i = 0; i < BUILDING_SITES.length; i++) {
    const site = BUILDING_SITES[i];
    const dist = Math.hypot(x - site.x, z - site.z);
    if (dist < site.padRadius + 2.2) {
      const padBlend = 1 - smoothstep(site.padRadius * 0.65, site.padRadius + 2.2, dist);
      const target = site.targetHeight ?? h;
      h = THREE.MathUtils.lerp(h, target, padBlend * 0.92);
    }
  }

  // Gently flatten pads for Bonfire, Sound Theatre, Photo Gallery & Giant Wheel
  for (let i = 0; i < ATTRACTION_PADS.length; i++) {
    const pad = ATTRACTION_PADS[i];
    const dist = Math.hypot(x - pad.x, z - pad.z);
    if (dist < pad.padRadius + 2.2) {
      const padBlend = 1 - smoothstep(pad.padRadius * 0.68, pad.padRadius + 2.2, dist);
      h = THREE.MathUtils.lerp(h, pad.targetHeight, padBlend * 0.95);
    }
  }

  return h;
}

/**
 * Checks whether (x, z) sits inside a reserved clear zone (central plaza,
 * building footprint, attraction pad, or stone pathway) so trees and boulders never clip.
 */
export function isInsideClearZone(x: number, z: number, extraMargin = 0): boolean {
  const r = Math.hypot(x, z);
  if (r < PLAZA_RADIUS + 1.4 + extraMargin) {
    return true;
  }

  for (let i = 0; i < BUILDING_SITES.length; i++) {
    const site = BUILDING_SITES[i];
    if (Math.hypot(x - site.x, z - site.z) < site.padRadius + 0.45 + extraMargin) {
      return true;
    }
  }

  for (let i = 0; i < ATTRACTION_PADS.length; i++) {
    const pad = ATTRACTION_PADS[i];
    if (Math.hypot(x - pad.x, z - pad.z) < pad.padRadius + 0.8 + extraMargin) {
      return true;
    }
  }

  if (distanceToPathway(x, z) < 1.35 + extraMargin * 0.5) {
    return true;
  }

  // Reserve space along the SE pier approach on the expanded shoreline
  const dockDirX = Math.cos(DOCK_ANGLE);
  const dockDirZ = Math.sin(DOCK_ANGLE);
  const proj = x * dockDirX + z * dockDirZ;
  const perp = Math.abs(-x * dockDirZ + z * dockDirX);
  if (proj > 12 && proj < 40 && perp < 3.0) {
    return true;
  }

  return false;
}

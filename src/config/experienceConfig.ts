import type {
  CameraPreset,
  CameraPresetId,
  CinematicSceneInfo,
  ExperienceCopy,
} from '@/src/types/experience';

/**
 * Central configuration for copy, palette tokens, cinematic scenes, and
 * responsive camera presets (desktop vs mobile).
 * All Stage 1 & Stage 2 copy and colors are preserved intact.
 */
export const EXPERIENCE_COPY: ExperienceCopy = {
  year: '2027',
  heading: 'A NEW BEGINNING',
  subtitle: 'A little world of magic awaits you.',
  enterLabel: 'Enter Experience',
  skipLabel: 'Skip Intro',
  loadingLabel: 'Preparing the midnight sky',
  worldLoadingHeading: 'Your 3D World Is Loading',
  worldLoadingBody:
    'The floating island, distant lanterns, and midnight shoreline are being prepared for the next chapter of this experience.',
  worldLoadingStages: [
    'Aligning the celestial horizon',
    'Gathering ambient starlight',
    'Preparing Stage 2 terrain & lanterns',
    'Awaiting arrival',
  ],
  returnLabel: 'Return to Intro',
} as const;

export const SCENE_PALETTE = {
  background: '#050616',
  fog: '#0c0b27',
  zenith: '#050615',
  midSky: '#130e36',
  horizonViolet: '#2f1a59',
  horizonIndigo: '#1c2356',
  auroraViolet: '#7c5cff',
  auroraIndigo: '#4c6fff',
  goldCore: '#fbe7b5',
  goldWarm: '#dfb45e',
  goldSoft: '#f3d796',
  starCool: '#dce7ff',
  starViolet: '#d5c7ff',
} as const;

export const CINEMATIC_SCENES: readonly CinematicSceneInfo[] = [
  { index: 0, title: 'Ocean Introduction', startTime: 0, endTime: 3.6 },
  { index: 1, title: 'Island Reveal', startTime: 3.6, endTime: 7.2 },
  { index: 2, title: 'Island Flyover', startTime: 7.2, endTime: 10.8 },
  { index: 3, title: 'Central Plaza Reveal', startTime: 10.8, endTime: 14.2 },
  { index: 4, title: 'Arriving at the Plaza', startTime: 14.2, endTime: 16.8 },
] as const;

export const CINEMATIC_DURATION_SEC = 16.8;

export const CAMERA_PRESETS_DESKTOP: Record<CameraPresetId, CameraPreset> = {
  // Stage 1 starry midnight sky opening shot
  opening: {
    id: 'opening',
    position: [0, 38, 62],
    lookAt: [0, 44, -20],
    fov: 48,
  },
  // Stage 3 signature final camera angle: elevated 3/4 view of the Central Celebration Plaza
  plaza: {
    id: 'plaza',
    position: [8.8, 10.8, 16.2],
    lookAt: [0, 3.0, -0.6],
    fov: 48,
  },
  // Stage 4 character showcase close-up framing Leo & Maya across the glowing medallion
  closeup: {
    id: 'closeup',
    position: [1.75, 4.75, 7.15],
    lookAt: [0, 3.6, 0.15],
    fov: 42,
  },
  // Wide elevated aerial vista framing the entire island & moonlit ocean
  aerial: {
    id: 'aerial',
    position: [12, 23, 46],
    lookAt: [0, 3.2, -2],
    fov: 44,
  },
  // Coastal bay perspective featuring the harbor dock, tea house, and ocean waves
  shoreline: {
    id: 'shoreline',
    position: [28, 7.5, 29],
    lookAt: [5, 2.4, 3],
    fov: 45,
  },
  // Low sweeping vista emphasizing the moonlit ocean ribbon & observatory spire
  moonrise: {
    id: 'moonrise',
    position: [-18, 9.5, 36],
    lookAt: [-2, 6.2, -14],
    fov: 44,
  },
};

export const CAMERA_PRESETS_MOBILE: Record<CameraPresetId, CameraPreset> = {
  opening: {
    id: 'opening',
    position: [0, 38, 66],
    lookAt: [0, 45, -20],
    fov: 54,
  },
  // Pulled slightly higher & wider so the entire plaza medallion & arches fit portrait screens
  plaza: {
    id: 'plaza',
    position: [11.2, 13.8, 22.4],
    lookAt: [0, 3.0, -0.6],
    fov: 54,
  },
  closeup: {
    id: 'closeup',
    position: [2.6, 5.5, 10.2],
    lookAt: [0, 3.7, 0.15],
    fov: 48,
  },
  aerial: {
    id: 'aerial',
    position: [16, 29, 58],
    lookAt: [0, 3.2, -2],
    fov: 52,
  },
  shoreline: {
    id: 'shoreline',
    position: [33, 10.5, 35],
    lookAt: [4, 2.4, 2],
    fov: 52,
  },
  moonrise: {
    id: 'moonrise',
    position: [-23, 12.5, 44],
    lookAt: [-2, 6.0, -12],
    fov: 52,
  },
};

export function getCameraPreset(
  id: CameraPresetId,
  isMobile: boolean,
): CameraPreset {
  return isMobile ? CAMERA_PRESETS_MOBILE[id] : CAMERA_PRESETS_DESKTOP[id];
}

// Keep legacy export name pointing to desktop presets for zero breakage
export const CAMERA_PRESETS = CAMERA_PRESETS_DESKTOP;

export interface CameraPresetOption {
  id: Exclude<CameraPresetId, 'opening'>;
  label: string;
}

export const WORLD_CAMERA_OPTIONS: readonly CameraPresetOption[] = [
  { id: 'plaza', label: 'Plaza' },
  { id: 'closeup', label: 'Close-Up' },
  { id: 'aerial', label: 'Aerial' },
  { id: 'shoreline', label: 'Shoreline' },
  { id: 'moonrise', label: 'Moonrise' },
] as const;

export const TIMING = {
  introReadyDelayMs: 1350,
  skipTransitionSec: 1.15,
} as const;

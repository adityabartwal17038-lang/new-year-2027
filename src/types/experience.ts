/**
 * Core type definitions for the New Year 2027 3D experience.
 * Updated for Stage 3 cinematic 5-scene drone camera choreography.
 */

export type ExperiencePhase = 'intro' | 'entering' | 'loading-world' | 'world';

export type CelebrationPhase = 'idle' | 'countdown' | 'finale';

export type SurprisePhase = 'closed' | 'opening' | 'letter' | 'gallery' | 'finale';

export type CameraPresetId =
  | 'opening'
  | 'plaza'
  | 'closeup'
  | 'aerial'
  | 'shoreline'
  | 'moonrise';

export interface CameraPreset {
  id: CameraPresetId;
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

export interface CinematicSceneInfo {
  index: number;
  title: string;
  startTime: number;
  endTime: number;
}

export interface ExperienceCopy {
  year: string;
  heading: string;
  subtitle: string;
  enterLabel: string;
  skipLabel: string;
  loadingLabel: string;
  worldLoadingHeading: string;
  worldLoadingBody: string;
  worldLoadingStages: readonly string[];
  returnLabel: string;
}

export interface AudioState {
  isMuted: boolean;
  isAudioEngineReady: boolean;
}

export interface SceneQualityProfile {
  isSoftwareGl: boolean;
  isMobile: boolean;
  pixelRatio: number;
  antialias: boolean;
  starCount: number;
  dustCount: number;
}

export interface PointerParallax {
  x: number;
  y: number;
}

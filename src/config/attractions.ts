import { DOCK_ANGLE, islandRadiusAt } from '@/src/scene/island/terrainMath';

export type AttractionId =
  | 'bonfire'
  | 'theatre'
  | 'gallery'
  | 'wheel'
  | 'cruise'
  | 'house'
  | 'heart_hug'
  | 'dance_floor';
export type HouseActivity = 'none' | 'sleep' | 'guitar';

export interface IslandAttractionDef {
  id: AttractionId;
  label: string;
  actionLabel: string;
  activeLabel: string;
  x: number;
  z: number;
  /** Flat foundation radius used by terrainMath & flora clear zones */
  padRadius: number;
  /** Distance from attraction center at which the proximity button pops up */
  interactRadius: number;
  /** Optional target ground elevation for sculpted flat pad */
  targetHeight?: number;
  /** Optional rotation so attraction faces toward the Central Plaza */
  rotationY: number;
}

const dockShoreR = islandRadiusAt(DOCK_ANGLE) - 1.6;
export const DOCK_BASE_X = Math.cos(DOCK_ANGLE) * dockShoreR;
export const DOCK_BASE_Z = Math.sin(DOCK_ANGLE) * dockShoreR;
export const DOCK_END_X = Math.cos(DOCK_ANGLE) * (dockShoreR + 6.0);
export const DOCK_END_Z = Math.sin(DOCK_ANGLE) * (dockShoreR + 6.0);

/**
 * Single deterministic source of truth for all 8 interactive island attractions:
 * - Bonfire Place (SW gate)
 * - Sound Theatre "Tum Ho Toh" (W gate — enlarged stage with Saiyaara poster + autoplay)
 * - Photo Gallery Pavilion "THE LOVE GALLERY" (E gate — enlarged cottage style + 4 live frames)
 * - Giant Ferris Wheel Swing (NE ridge — enlarged wheel turning faces toward crackers + "LOVE U MY PANDA")
 * - Luxury Cruise Ship Dock (SE harbor pier)
 * - Our House (SW meadow — enterable house with bed & guitar chair)
 * - Glowing Heart Floor (SE meadow — press "Hug in Heart" to embrace inside glowing pink bulbs)
 * - Dance Together Floor (S meadow — press "Dance Together" for hand-in-hand couple dance)
 */
export const ISLAND_ATTRACTIONS: Record<AttractionId, IslandAttractionDef> = {
  bonfire: {
    id: 'bonfire',
    label: 'Bonfire Place',
    actionLabel: 'Sit by Bonfire',
    activeLabel: 'Leave Bonfire',
    x: -4.8,
    z: 13.8,
    padRadius: 3.3,
    interactRadius: 5.0,
    targetHeight: 1.55,
    rotationY: Math.atan2(4.8, -13.8),
  },
  theatre: {
    id: 'theatre',
    label: 'Sound Theatre',
    actionLabel: 'Sit & Listen',
    activeLabel: 'Stand Up',
    x: -19.5,
    z: 0.2,
    padRadius: 5.4,
    interactRadius: 7.4,
    targetHeight: 1.85,
    rotationY: Math.PI / 2,
  },
  gallery: {
    id: 'gallery',
    label: 'The Love Gallery',
    actionLabel: 'Open Photo Gallery',
    activeLabel: 'Close Gallery',
    x: 19.0,
    z: 0.2,
    padRadius: 5.4,
    interactRadius: 7.4,
    targetHeight: 1.85,
    rotationY: -Math.PI / 2,
  },
  wheel: {
    id: 'wheel',
    label: 'Giant Wheel',
    actionLabel: 'Ride Giant Wheel',
    activeLabel: 'Exit Wheel',
    x: 8.8,
    z: -18.5,
    padRadius: 5.2,
    interactRadius: 7.2,
    targetHeight: 2.55,
    rotationY: Math.atan2(-8.8, 18.5),
  },
  cruise: {
    id: 'cruise',
    label: 'Cruise Ship',
    actionLabel: 'Board Cruise',
    activeLabel: 'Leave Cruise',
    x: DOCK_END_X,
    z: DOCK_END_Z,
    padRadius: 2.2,
    interactRadius: 6.6,
    rotationY: -DOCK_ANGLE + Math.PI / 2,
  },
  house: {
    id: 'house',
    label: 'Our House',
    actionLabel: 'Open Our House',
    activeLabel: 'Exit Our House',
    x: -18.5,
    z: 16.5,
    padRadius: 5.8,
    interactRadius: 6.8,
    targetHeight: 1.75,
    rotationY: Math.atan2(18.5, -16.5) * 0.45,
  },
  heart_hug: {
    id: 'heart_hug',
    label: 'Heart Floor',
    actionLabel: 'Hug in Heart',
    activeLabel: 'Leave Heart',
    x: 5.4,
    z: 11.2,
    padRadius: 3.8,
    interactRadius: 5.2,
    targetHeight: 1.55,
    rotationY: -0.22,
  },
  dance_floor: {
    id: 'dance_floor',
    label: 'Dance Floor',
    actionLabel: 'Dance Together',
    activeLabel: 'Stop Dancing',
    x: 1.8,
    z: 20.5,
    padRadius: 4.5,
    interactRadius: 5.8,
    targetHeight: 1.35,
    rotationY: 0,
  },
};

export const ATTRACTION_LIST: readonly IslandAttractionDef[] = [
  ISLAND_ATTRACTIONS.bonfire,
  ISLAND_ATTRACTIONS.theatre,
  ISLAND_ATTRACTIONS.gallery,
  ISLAND_ATTRACTIONS.wheel,
  ISLAND_ATTRACTIONS.cruise,
  ISLAND_ATTRACTIONS.house,
  ISLAND_ATTRACTIONS.heart_hug,
  ISLAND_ATTRACTIONS.dance_floor,
];

/** Curated "Tum Ho Toh" choices playable directly inside the Sound Theatre player */
export interface TheatreSongOption {
  id: string;
  title: string;
  subtitle: string;
  youtubeId: string;
}

export const TUM_HO_TOH_SONGS: readonly TheatreSongOption[] = [
  {
    id: 'saiyaara',
    title: 'Tum Ho Toh',
    subtitle: 'Vishal Mishra & Hansika Pareek · Saiyaara',
    youtubeId: 'N7jDUBRVQVA',
  },
  {
    id: 'rockon',
    title: 'Tum Ho Toh',
    subtitle: 'Farhan Akhtar · Rock On!!',
    youtubeId: 'poYtscS7bto',
  },
];

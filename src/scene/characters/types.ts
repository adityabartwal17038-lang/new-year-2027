import type * as THREE from 'three';

export type CharacterAnimState =
  | 'entrance'
  | 'idle'
  | 'walk'
  | 'run'
  | 'hug'
  | 'sit'
  | 'sleep'
  | 'guitar'
  | 'propose'
  | 'receive_ring'
  | 'interact'
  | 'dance'
  | 'couple_dance';

export type CoupleActionMode = 'none' | 'hug' | 'dance' | 'sit' | 'run';

export interface CoupleControlState {
  /** Normalized movement vector (-1..1) driven by virtual joystick or WASD/Arrow keys */
  moveX: number;
  moveY: number;
  /** Currently toggled action button from bottom-right HUD */
  action: CoupleActionMode;
  /** Live world midpoint written every frame by PlazaCharacters so CameraRig follows smoothly */
  worldX: number;
  worldY: number;
  worldZ: number;
  isMoving: boolean;
}

export type CharacterVariant = 'male' | 'female';

/**
 * Standard Mixamo-compatible articulated humanoid bone map.
 */
export interface CharacterRig {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftUpperArm: THREE.Group;
  leftForeArm: THREE.Group;
  leftHand: THREE.Group;
  rightUpperArm: THREE.Group;
  rightForeArm: THREE.Group;
  rightHand: THREE.Group;
  leftUpperLeg: THREE.Group;
  leftLowerLeg: THREE.Group;
  leftFoot: THREE.Group;
  rightUpperLeg: THREE.Group;
  rightLowerLeg: THREE.Group;
  rightFoot: THREE.Group;
  /** Eyelid/eye scale refs for gentle organic blinking */
  eyes: THREE.Object3D[];
  /** Base rest position of hips Y for grounded animation calculations */
  hipRestY: number;
  /** Clean disposal helper for all geometries and materials owned by the character */
  dispose: () => void;
}

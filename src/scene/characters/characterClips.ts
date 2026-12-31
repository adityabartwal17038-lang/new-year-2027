import * as THREE from 'three';
import type { CharacterAnimState, CharacterVariant } from './types';

/**
 * Builds genuine Three.js skeletal AnimationClips (QuaternionKeyframeTrack &
 * VectorKeyframeTrack) targeting a Mixamo-compatible humanoid hierarchy facing +Z:
 * - Character's LEFT side is +X  -> positive Z rotation abducts/lifts left arm
 * - Character's RIGHT side is -X -> negative Z rotation abducts/lifts right arm
 * - Negative X rotation swings arms/thighs forward (+Z)
 * - Positive X rotation bends knees backward (-Z)
 */

const _euler = new THREE.Euler(0, 0, 0, 'XYZ');
const _quat = new THREE.Quaternion();

function qTrack(
  boneName: string,
  times: number[],
  rotations: [number, number, number][],
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  for (let i = 0; i < rotations.length; i++) {
    const [rx, ry, rz] = rotations[i];
    _euler.set(rx, ry, rz, 'XYZ');
    _quat.setFromEuler(_euler);
    values.push(_quat.x, _quat.y, _quat.z, _quat.w);
  }
  const track = new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
  track.setInterpolation(THREE.InterpolateLinear);
  return track;
}

function posYTrack(
  boneName: string,
  times: number[],
  heights: number[],
  baseX = 0,
  baseZ = 0,
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (let i = 0; i < heights.length; i++) {
    values.push(baseX, heights[i], baseZ);
  }
  const track = new THREE.VectorKeyframeTrack(`${boneName}.position`, times, values);
  track.setInterpolation(THREE.InterpolateSmooth);
  return track;
}

export function createCharacterClips(
  variant: CharacterVariant,
  hipRestY: number,
): Record<CharacterAnimState, THREE.AnimationClip> {
  const isFemale = variant === 'female';
  const sign = isFemale ? -1 : 1;

  // 1. ENTRANCE — Warm settling posture arriving in the illuminated plaza
  const entrance = new THREE.AnimationClip('entrance', 1.8, [
    posYTrack(
      'Hips',
      [0, 0.7, 1.35, 1.8],
      [hipRestY - 0.04, hipRestY + 0.02, hipRestY - 0.008, hipRestY],
    ),
    qTrack('Spine', [0, 0.85, 1.8], [
      [0.08, 0, 0],
      [-0.02, 0.04 * sign, 0],
      [0, 0, 0],
    ]),
    qTrack('Head', [0, 0.65, 1.25, 1.8], [
      [0.12, 0, 0],
      [-0.05, 0.16 * sign, 0.04 * sign],
      [0.02, -0.06 * sign, 0],
      [0, 0, 0],
    ]),
    qTrack('LeftUpperArm', [0, 0.9, 1.8], [
      [0.06, 0, 0.26],
      [-0.08, 0, 0.36],
      [0.02, 0, 0.27],
    ]),
    qTrack('RightUpperArm', [0, 0.9, 1.8], [
      [0.06, 0, -0.26],
      [-0.08, 0, -0.36],
      [0.02, 0, -0.27],
    ]),
    qTrack('LeftForeArm', [0, 0.9, 1.8], [
      [-0.18, 0, 0],
      [-0.36, 0, 0],
      [-0.16, 0, 0],
    ]),
    qTrack('RightForeArm', [0, 0.9, 1.8], [
      [-0.18, 0, 0],
      [-0.36, 0, 0],
      [-0.16, 0, 0],
    ]),
    qTrack('LeftUpperLeg', [0, 1.8], [[0, 0, 0], [0, 0, 0]]),
    qTrack('RightUpperLeg', [0, 1.8], [[0, 0, 0], [0, 0, 0]]),
    qTrack('LeftLowerLeg', [0, 1.8], [[0, 0, 0], [0, 0, 0]]),
    qTrack('RightLowerLeg', [0, 1.8], [[0, 0, 0], [0, 0, 0]]),
  ]);

  // 2. IDLE — Sweet hand-holding standing pose with gentle breathing & glances
  const idle = new THREE.AnimationClip('idle', 3.6, [
    posYTrack(
      'Hips',
      [0, 0.9, 1.8, 2.7, 3.6],
      [hipRestY, hipRestY + 0.012, hipRestY - 0.004, hipRestY + 0.01, hipRestY],
    ),
    qTrack('Hips', [0, 1.8, 3.6], [
      [0, 0.015 * sign, -0.014],
      [0, -0.018 * sign, 0.016],
      [0, 0.015 * sign, -0.014],
    ]),
    qTrack('Chest', [0, 0.9, 1.8, 2.7, 3.6], [
      [0.01, 0, 0],
      [-0.028, 0.02 * sign, 0],
      [0.008, 0, 0],
      [-0.024, -0.02 * sign, 0],
      [0.01, 0, 0],
    ]),
    qTrack('Head', [0, 1.0, 2.1, 3.0, 3.6], [
      [0, 0, 0],
      [-0.04, 0.14 * sign, 0.04 * sign],
      [0.02, -0.04 * sign, -0.02 * sign],
      [-0.02, 0.08 * sign, 0.02 * sign],
      [0, 0, 0],
    ]),
    // Inner hand held warmly together: Leo reaches left (+X), Maya reaches right (-X)
    isFemale
      ? qTrack('LeftUpperArm', [0, 1.8, 3.6], [
          [0.04, 0, 0.28],
          [-0.02, 0, 0.34],
          [0.04, 0, 0.28],
        ])
      : qTrack('LeftUpperArm', [0, 1.8, 3.6], [
          [-0.14, 0, 0.56],
          [-0.16, 0, 0.58],
          [-0.14, 0, 0.56],
        ]),
    isFemale
      ? qTrack('RightUpperArm', [0, 1.8, 3.6], [
          [-0.14, 0, -0.56],
          [-0.16, 0, -0.58],
          [-0.14, 0, -0.56],
        ])
      : qTrack('RightUpperArm', [0, 1.8, 3.6], [
          [-0.02, 0, -0.28],
          [0.05, 0, -0.24],
          [-0.02, 0, -0.28],
        ]),
    isFemale
      ? qTrack('LeftForeArm', [0, 1.8, 3.6], [
          [-0.18, 0, 0],
          [-0.26, 0, 0],
          [-0.18, 0, 0],
        ])
      : qTrack('LeftForeArm', [0, 1.8, 3.6], [
          [-0.22, 0, 0.16],
          [-0.24, 0, 0.18],
          [-0.22, 0, 0.16],
        ]),
    isFemale
      ? qTrack('RightForeArm', [0, 1.8, 3.6], [
          [-0.22, 0, -0.16],
          [-0.24, 0, -0.18],
          [-0.22, 0, -0.16],
        ])
      : qTrack('RightForeArm', [0, 1.8, 3.6], [
          [-0.2, 0, 0],
          [-0.14, 0, 0],
          [-0.2, 0, 0],
        ]),
    qTrack('LeftUpperLeg', [0, 1.8, 3.6], [
      [0.02, 0, 0.01],
      [-0.01, 0, -0.01],
      [0.02, 0, 0.01],
    ]),
    qTrack('RightUpperLeg', [0, 1.8, 3.6], [
      [-0.01, 0, -0.01],
      [0.02, 0, 0.01],
      [-0.01, 0, -0.01],
    ]),
    qTrack('LeftLowerLeg', [0, 3.6], [[0, 0, 0], [0, 0, 0]]),
    qTrack('RightLowerLeg', [0, 3.6], [[0, 0, 0], [0, 0, 0]]),
  ]);

  // 3. WALK — Synchronized hand-in-hand stroll across the island
  const walkTimes = [0, 0.25, 0.5, 0.75, 1.0];
  const walk = new THREE.AnimationClip('walk', 1.0, [
    posYTrack(
      'Hips',
      walkTimes,
      [hipRestY - 0.016, hipRestY + 0.022, hipRestY - 0.016, hipRestY + 0.022, hipRestY - 0.016],
    ),
    qTrack('Hips', walkTimes, [
      [0.025, 0.07, -0.02],
      [0.015, 0, 0.02],
      [0.025, -0.07, 0.02],
      [0.015, 0, -0.02],
      [0.025, 0.07, -0.02],
    ]),
    qTrack('Chest', walkTimes, [
      [0.03, -0.06, 0],
      [0.02, 0, 0],
      [0.03, 0.06, 0],
      [0.02, 0, 0],
      [0.03, -0.06, 0],
    ]),
    qTrack('Head', walkTimes, [
      [-0.02, 0.04 * sign, 0],
      [-0.01, 0.02 * sign, 0],
      [-0.02, -0.02 * sign, 0],
      [-0.01, 0.02 * sign, 0],
      [-0.02, 0.04 * sign, 0],
    ]),
    qTrack('LeftUpperLeg', walkTimes, [
      [-0.36, 0, 0],
      [-0.04, 0, 0],
      [0.3, 0, 0],
      [-0.14, 0, 0],
      [-0.36, 0, 0],
    ]),
    qTrack('LeftLowerLeg', walkTimes, [
      [0.1, 0, 0],
      [0.12, 0, 0],
      [0.2, 0, 0],
      [0.44, 0, 0],
      [0.1, 0, 0],
    ]),
    qTrack('LeftFoot', walkTimes, [
      [0.18, 0, 0],
      [0.0, 0, 0],
      [-0.16, 0, 0],
      [0.08, 0, 0],
      [0.18, 0, 0],
    ]),
    qTrack('RightUpperLeg', walkTimes, [
      [0.3, 0, 0],
      [-0.14, 0, 0],
      [-0.36, 0, 0],
      [-0.04, 0, 0],
      [0.3, 0, 0],
    ]),
    qTrack('RightLowerLeg', walkTimes, [
      [0.2, 0, 0],
      [0.44, 0, 0],
      [0.1, 0, 0],
      [0.12, 0, 0],
      [0.2, 0, 0],
    ]),
    qTrack('RightFoot', walkTimes, [
      [-0.16, 0, 0],
      [0.08, 0, 0],
      [0.18, 0, 0],
      [0.0, 0, 0],
      [-0.16, 0, 0],
    ]),
    // Keep inner hands gently clasped while outer arms swing naturally!
    isFemale
      ? qTrack('LeftUpperArm', walkTimes, [
          [0.32, 0, 0.28],
          [0.04, 0, 0.29],
          [-0.3, 0, 0.28],
          [0.04, 0, 0.29],
          [0.32, 0, 0.28],
        ])
      : qTrack('LeftUpperArm', walkTimes, [
          [-0.14, 0, 0.56],
          [-0.22, 0, 0.58],
          [-0.1, 0, 0.54],
          [-0.22, 0, 0.58],
          [-0.14, 0, 0.56],
        ]),
    isFemale
      ? qTrack('LeftForeArm', walkTimes, [
          [-0.24, 0, 0],
          [-0.3, 0, 0],
          [-0.42, 0, 0],
          [-0.3, 0, 0],
          [-0.24, 0, 0],
        ])
      : qTrack('LeftForeArm', walkTimes, [
          [-0.24, 0, 0.16],
          [-0.3, 0, 0.16],
          [-0.2, 0, 0.16],
          [-0.3, 0, 0.16],
          [-0.24, 0, 0.16],
        ]),
    isFemale
      ? qTrack('RightUpperArm', walkTimes, [
          [-0.14, 0, -0.56],
          [-0.22, 0, -0.58],
          [-0.1, 0, -0.54],
          [-0.22, 0, -0.58],
          [-0.14, 0, -0.56],
        ])
      : qTrack('RightUpperArm', walkTimes, [
          [-0.3, 0, -0.28],
          [0.04, 0, -0.29],
          [0.32, 0, -0.28],
          [0.04, 0, -0.29],
          [-0.3, 0, -0.28],
        ]),
    isFemale
      ? qTrack('RightForeArm', walkTimes, [
          [-0.24, 0, -0.16],
          [-0.3, 0, -0.16],
          [-0.2, 0, -0.16],
          [-0.3, 0, -0.16],
          [-0.24, 0, -0.16],
        ])
      : qTrack('RightForeArm', walkTimes, [
          [-0.42, 0, 0],
          [-0.3, 0, 0],
          [-0.24, 0, 0],
          [-0.3, 0, 0],
          [-0.42, 0, 0],
        ]),
  ]);

  // 3B. RUN — Joyful bouncy side-by-side jog holding hands!
  const runTimes = [0, 0.16, 0.32, 0.48, 0.64];
  const run = new THREE.AnimationClip('run', 0.64, [
    posYTrack(
      'Hips',
      runTimes,
      [hipRestY - 0.032, hipRestY + 0.056, hipRestY - 0.032, hipRestY + 0.056, hipRestY - 0.032],
    ),
    qTrack('Hips', runTimes, [
      [0.14, 0.1, -0.025],
      [0.1, 0, 0.025],
      [0.14, -0.1, 0.025],
      [0.1, 0, -0.025],
      [0.14, 0.1, -0.025],
    ]),
    qTrack('Chest', runTimes, [
      [0.12, -0.08, 0],
      [0.1, 0, 0],
      [0.12, 0.08, 0],
      [0.1, 0, 0],
      [0.12, -0.08, 0],
    ]),
    qTrack('Head', runTimes, [
      [-0.14, 0, 0],
      [-0.1, 0, 0],
      [-0.14, 0, 0],
      [-0.1, 0, 0],
      [-0.14, 0, 0],
    ]),
    qTrack('LeftUpperLeg', runTimes, [
      [-0.64, 0, 0],
      [-0.08, 0, 0],
      [0.52, 0, 0],
      [-0.22, 0, 0],
      [-0.64, 0, 0],
    ]),
    qTrack('LeftLowerLeg', runTimes, [
      [0.24, 0, 0],
      [0.32, 0, 0],
      [0.56, 0, 0],
      [0.78, 0, 0],
      [0.24, 0, 0],
    ]),
    qTrack('RightUpperLeg', runTimes, [
      [0.52, 0, 0],
      [-0.22, 0, 0],
      [-0.64, 0, 0],
      [-0.08, 0, 0],
      [0.52, 0, 0],
    ]),
    qTrack('RightLowerLeg', runTimes, [
      [0.56, 0, 0],
      [0.78, 0, 0],
      [0.24, 0, 0],
      [0.32, 0, 0],
      [0.56, 0, 0],
    ]),
    isFemale
      ? qTrack('LeftUpperArm', runTimes, [
          [0.56, 0, 0.3],
          [-0.02, 0, 0.34],
          [-0.58, 0, 0.3],
          [-0.02, 0, 0.34],
          [0.56, 0, 0.3],
        ])
      : qTrack('LeftUpperArm', runTimes, [
          [-0.26, 0, 0.58],
          [-0.38, 0, 0.62],
          [-0.18, 0, 0.54],
          [-0.38, 0, 0.62],
          [-0.26, 0, 0.58],
        ]),
    isFemale
      ? qTrack('LeftForeArm', runTimes, [
          [-0.62, 0, 0],
          [-0.78, 0, 0],
          [-0.92, 0, 0],
          [-0.78, 0, 0],
          [-0.62, 0, 0],
        ])
      : qTrack('LeftForeArm', runTimes, [
          [-0.4, 0, 0.16],
          [-0.46, 0, 0.16],
          [-0.34, 0, 0.16],
          [-0.46, 0, 0.16],
          [-0.4, 0, 0.16],
        ]),
    isFemale
      ? qTrack('RightUpperArm', runTimes, [
          [-0.26, 0, -0.58],
          [-0.38, 0, -0.62],
          [-0.18, 0, -0.54],
          [-0.38, 0, -0.62],
          [-0.26, 0, -0.58],
        ])
      : qTrack('RightUpperArm', runTimes, [
          [-0.58, 0, -0.3],
          [-0.02, 0, -0.34],
          [0.56, 0, -0.3],
          [-0.02, 0, -0.34],
          [-0.58, 0, -0.3],
        ]),
    isFemale
      ? qTrack('RightForeArm', runTimes, [
          [-0.4, 0, -0.16],
          [-0.46, 0, -0.16],
          [-0.34, 0, -0.16],
          [-0.46, 0, -0.16],
          [-0.4, 0, -0.16],
        ])
      : qTrack('RightForeArm', runTimes, [
          [-0.92, 0, 0],
          [-0.78, 0, 0],
          [-0.62, 0, 0],
          [-0.78, 0, 0],
          [-0.92, 0, 0],
        ]),
  ]);

  // 3C. HUG — Tender swaying warm embrace wrapping both arms around each other
  const hugTimes = [0, 1.2, 2.4, 3.6];
  const hug = new THREE.AnimationClip('hug', 3.6, [
    posYTrack('Hips', hugTimes, [hipRestY - 0.012, hipRestY - 0.022, hipRestY - 0.012, hipRestY - 0.012]),
    qTrack('Hips', hugTimes, [
      [0.04, 0, -0.04],
      [0.05, 0, 0.045],
      [0.04, 0, -0.04],
      [0.04, 0, -0.04],
    ]),
    qTrack('Chest', hugTimes, [
      [0.08, 0, -0.03],
      [0.1, 0, 0.03],
      [0.08, 0, -0.03],
      [0.08, 0, -0.03],
    ]),
    qTrack('Head', hugTimes, [
      [0.08, 0.24 * sign, 0.14 * sign],
      [0.1, 0.18 * sign, 0.1 * sign],
      [0.08, 0.24 * sign, 0.14 * sign],
      [0.08, 0.24 * sign, 0.14 * sign],
    ]),
    // Both arms reach lovingly forward & hug inward
    qTrack('LeftUpperArm', hugTimes, [
      [-1.08, 0, 0.42],
      [-1.12, 0, 0.45],
      [-1.08, 0, 0.42],
      [-1.08, 0, 0.42],
    ]),
    qTrack('LeftForeArm', hugTimes, [
      [-0.82, 0, -0.58],
      [-0.86, 0, -0.6],
      [-0.82, 0, -0.58],
      [-0.82, 0, -0.58],
    ]),
    qTrack('RightUpperArm', hugTimes, [
      [-1.08, 0, -0.42],
      [-1.12, 0, -0.45],
      [-1.08, 0, -0.42],
      [-1.08, 0, -0.42],
    ]),
    qTrack('RightForeArm', hugTimes, [
      [-0.82, 0, 0.58],
      [-0.86, 0, 0.6],
      [-0.82, 0, 0.58],
      [-0.82, 0, 0.58],
    ]),
    qTrack('LeftUpperLeg', hugTimes, [[0, 0, 0.02], [0, 0, -0.02], [0, 0, 0.02], [0, 0, 0.02]]),
    qTrack('RightUpperLeg', hugTimes, [[0, 0, -0.02], [0, 0, 0.02], [0, 0, -0.02], [0, 0, -0.02]]),
    qTrack('LeftLowerLeg', hugTimes, [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]),
    qTrack('RightLowerLeg', hugTimes, [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]),
  ]);

  // 3D. SIT — Cute relaxed seated pose on the plaza/beach holding hands together
  const sitTimes = [0, 1.8, 3.6];
  const sit = new THREE.AnimationClip('sit', 3.6, [
    posYTrack('Hips', sitTimes, [0.16, 0.168, 0.16]),
    qTrack('Hips', sitTimes, [[-0.08, 0, 0], [-0.05, 0, 0], [-0.08, 0, 0]]),
    qTrack('Chest', sitTimes, [[0.08, 0, 0], [0.04, 0, 0], [0.08, 0, 0]]),
    qTrack('Head', sitTimes, [
      [-0.04, 0.12 * sign, 0.06 * sign],
      [-0.06, 0.04 * sign, 0.02 * sign],
      [-0.04, 0.12 * sign, 0.06 * sign],
    ]),
    qTrack('LeftUpperLeg', sitTimes, [[-1.42, 0, 0.08], [-1.42, 0, 0.08], [-1.42, 0, 0.08]]),
    qTrack('RightUpperLeg', sitTimes, [[-1.42, 0, -0.08], [-1.42, 0, -0.08], [-1.42, 0, -0.08]]),
    qTrack('LeftLowerLeg', sitTimes, [[0.14, 0, 0], [0.22, 0, 0], [0.14, 0, 0]]),
    qTrack('RightLowerLeg', sitTimes, [[0.22, 0, 0], [0.14, 0, 0], [0.22, 0, 0]]),
    // Inner hands stay lovingly clasped while sitting side by side!
    isFemale
      ? qTrack('LeftUpperArm', sitTimes, [[0.24, 0, 0.28], [0.22, 0, 0.3], [0.24, 0, 0.28]])
      : qTrack('LeftUpperArm', sitTimes, [[-0.14, 0, 0.56], [-0.14, 0, 0.56], [-0.14, 0, 0.56]]),
    isFemale
      ? qTrack('RightUpperArm', sitTimes, [[-0.14, 0, -0.56], [-0.14, 0, -0.56], [-0.14, 0, -0.56]])
      : qTrack('RightUpperArm', sitTimes, [[0.24, 0, -0.28], [0.22, 0, -0.3], [0.24, 0, -0.28]]),
    qTrack('LeftForeArm', sitTimes, [[-0.25, 0, 0], [-0.28, 0, 0], [-0.25, 0, 0]]),
    qTrack('RightForeArm', sitTimes, [[-0.25, 0, 0], [-0.28, 0, 0], [-0.25, 0, 0]]),
  ]);

  // 4. INTERACT — Friendly greeting wave with expressive head tilt & open gesture
  const greetTimes = [0, 0.55, 0.95, 1.35, 1.75, 2.15, 2.8, 3.6];
  const interact = new THREE.AnimationClip('interact', 3.6, [
    posYTrack(
      'Hips',
      [0, 0.9, 1.8, 2.7, 3.6],
      [hipRestY, hipRestY + 0.015, hipRestY, hipRestY + 0.012, hipRestY],
    ),
    qTrack('Chest', [0, 0.7, 1.8, 2.9, 3.6], [
      [0, 0, 0],
      [-0.04, -0.1 * sign, 0.04],
      [-0.03, 0.06 * sign, -0.02],
      [0.02, -0.04 * sign, 0.02],
      [0, 0, 0],
    ]),
    qTrack('Head', [0, 0.65, 1.35, 2.1, 2.9, 3.6], [
      [0, 0, 0],
      [-0.06, -0.06 * sign, 0.1 * sign],
      [-0.05, 0.06 * sign, -0.06 * sign],
      [-0.04, -0.04 * sign, 0.08 * sign],
      [0.02, 0.02 * sign, 0],
      [0, 0, 0],
    ]),
    // Warm waving gesture: male waves right arm (-X), female waves left arm (+X)
    isFemale
      ? qTrack('LeftUpperArm', greetTimes, [
          [0, 0, 0.27],
          [-0.26, 0, 2.15],
          [-0.26, 0, 2.28],
          [-0.26, 0, 2.04],
          [-0.26, 0, 2.28],
          [-0.26, 0, 2.08],
          [-0.12, 0, 0.58],
          [0, 0, 0.27],
        ])
      : qTrack('RightUpperArm', greetTimes, [
          [0, 0, -0.27],
          [-0.26, 0, -2.15],
          [-0.26, 0, -2.28],
          [-0.26, 0, -2.04],
          [-0.26, 0, -2.28],
          [-0.26, 0, -2.08],
          [-0.12, 0, -0.58],
          [0, 0, -0.27],
        ]),
    isFemale
      ? qTrack('LeftForeArm', greetTimes, [
          [-0.18, 0, 0],
          [-0.22, 0, -0.32],
          [-0.16, 0, 0.34],
          [-0.22, 0, -0.36],
          [-0.16, 0, 0.34],
          [-0.2, 0, -0.22],
          [-0.28, 0, 0],
          [-0.18, 0, 0],
        ])
      : qTrack('RightForeArm', greetTimes, [
          [-0.18, 0, 0],
          [-0.22, 0, 0.32],
          [-0.16, 0, -0.34],
          [-0.22, 0, 0.36],
          [-0.16, 0, -0.34],
          [-0.2, 0, 0.22],
          [-0.28, 0, 0],
          [-0.18, 0, 0],
        ]),
    isFemale
      ? qTrack('RightUpperArm', [0, 0.7, 1.8, 2.8, 3.6], [
          [0.02, 0, -0.56],
          [-0.14, 0, -0.58],
          [-0.14, 0, -0.56],
          [-0.14, 0, -0.56],
          [0.02, 0, -0.56],
        ])
      : qTrack('LeftUpperArm', [0, 0.7, 1.8, 2.8, 3.6], [
          [0.02, 0, 0.56],
          [-0.14, 0, 0.58],
          [-0.14, 0, 0.56],
          [-0.14, 0, 0.56],
          [0.02, 0, 0.56],
        ]),
    isFemale
      ? qTrack('RightForeArm', [0, 0.7, 1.8, 2.8, 3.6], [
          [-0.22, 0, -0.16],
          [-0.24, 0, -0.16],
          [-0.24, 0, -0.16],
          [-0.22, 0, -0.16],
          [-0.22, 0, -0.16],
        ])
      : qTrack('LeftForeArm', [0, 0.7, 1.8, 2.8, 3.6], [
          [-0.22, 0, 0.16],
          [-0.24, 0, 0.16],
          [-0.24, 0, 0.16],
          [-0.22, 0, 0.16],
          [-0.22, 0, 0.16],
        ]),
    qTrack('LeftUpperLeg', [0, 1.8, 3.6], [[0, 0, 0], [-0.04, 0, 0], [0, 0, 0]]),
    qTrack('RightUpperLeg', [0, 1.8, 3.6], [[0, 0, 0], [0.02, 0, 0], [0, 0, 0]]),
    qTrack('LeftLowerLeg', [0, 3.6], [[0, 0, 0], [0, 0, 0]]),
    qTrack('RightLowerLeg', [0, 3.6], [[0, 0, 0], [0, 0, 0]]),
  ]);

  // 5. DANCE — Joyful synchronized partner groove & celebration arm waves!
  const dt = [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2];
  const dance = new THREE.AnimationClip('dance', 3.2, [
    posYTrack(
      'Hips',
      dt,
      [
        hipRestY - 0.03,
        hipRestY + 0.022,
        hipRestY - 0.034,
        hipRestY + 0.024,
        hipRestY - 0.032,
        hipRestY + 0.022,
        hipRestY - 0.034,
        hipRestY + 0.024,
        hipRestY - 0.03,
      ],
    ),
    qTrack('Hips', dt, [
      [0.03, -0.22 * sign, 0.05],
      [0.0, 0, -0.04],
      [0.03, 0.22 * sign, -0.05],
      [0.0, 0, 0.04],
      [0.05, -0.25 * sign, 0.07],
      [-0.02, 0, -0.04],
      [0.05, 0.25 * sign, -0.07],
      [-0.02, 0, 0.04],
      [0.03, -0.22 * sign, 0.05],
    ]),
    qTrack('Chest', dt, [
      [-0.03, 0.2 * sign, -0.05],
      [0.02, 0, 0.04],
      [-0.03, -0.2 * sign, 0.05],
      [0.02, 0, -0.04],
      [-0.05, 0.24 * sign, -0.06],
      [-0.04, 0, 0.04],
      [-0.05, -0.24 * sign, 0.06],
      [-0.04, 0, -0.04],
      [-0.03, 0.2 * sign, -0.05],
    ]),
    qTrack('Head', dt, [
      [-0.05, -0.1 * sign, 0.08],
      [0.03, 0.05 * sign, -0.06],
      [-0.05, 0.1 * sign, -0.08],
      [0.03, -0.05 * sign, 0.06],
      [-0.08, -0.12 * sign, 0.1],
      [0.04, 0, 0],
      [-0.08, 0.12 * sign, -0.1],
      [0.04, 0, 0],
      [-0.05, -0.1 * sign, 0.08],
    ]),
    qTrack('LeftUpperArm', dt, [
      [-0.5, 0, 0.65],
      [-0.18, 0, 0.35],
      [-0.68, 0, 1.65],
      [-0.14, 0, 0.42],
      [-0.22, 0, 2.38],
      [-0.35, 0, 1.75],
      [-0.22, 0, 2.45],
      [-0.28, 0, 1.15],
      [-0.5, 0, 0.65],
    ]),
    qTrack('LeftForeArm', dt, [
      [-0.9, 0, 0],
      [-0.45, 0, 0],
      [-0.7, 0, 0],
      [-0.35, 0, 0],
      [-0.22, 0, -0.26],
      [-0.46, 0, 0.22],
      [-0.22, 0, -0.26],
      [-0.62, 0, 0],
      [-0.9, 0, 0],
    ]),
    qTrack('RightUpperArm', dt, [
      [-0.68, 0, -1.65],
      [-0.14, 0, -0.42],
      [-0.5, 0, -0.65],
      [-0.18, 0, -0.35],
      [-0.22, 0, -2.45],
      [-0.35, 0, -1.75],
      [-0.22, 0, -2.38],
      [-0.28, 0, -1.15],
      [-0.68, 0, -1.65],
    ]),
    qTrack('RightForeArm', dt, [
      [-0.7, 0, 0],
      [-0.35, 0, 0],
      [-0.9, 0, 0],
      [-0.45, 0, 0],
      [-0.22, 0, 0.26],
      [-0.46, 0, -0.22],
      [-0.22, 0, 0.26],
      [-0.62, 0, 0],
      [-0.7, 0, 0],
    ]),
    qTrack('LeftUpperLeg', dt, [
      [-0.26, 0, 0.06],
      [-0.08, 0, 0.02],
      [-0.14, 0, -0.02],
      [-0.24, 0, 0.05],
      [-0.28, 0, 0.08],
      [-0.08, 0, 0.02],
      [-0.18, 0, -0.04],
      [-0.22, 0, 0.05],
      [-0.26, 0, 0.06],
    ]),
    qTrack('LeftLowerLeg', dt, [
      [0.42, 0, 0],
      [0.14, 0, 0],
      [0.24, 0, 0],
      [0.36, 0, 0],
      [0.44, 0, 0],
      [0.14, 0, 0],
      [0.28, 0, 0],
      [0.32, 0, 0],
      [0.42, 0, 0],
    ]),
    qTrack('RightUpperLeg', dt, [
      [-0.14, 0, -0.02],
      [-0.24, 0, -0.05],
      [-0.26, 0, -0.06],
      [-0.08, 0, -0.02],
      [-0.18, 0, 0.04],
      [-0.22, 0, -0.05],
      [-0.28, 0, -0.08],
      [-0.08, 0, -0.02],
      [-0.14, 0, -0.02],
    ]),
    qTrack('RightLowerLeg', dt, [
      [0.24, 0, 0],
      [0.36, 0, 0],
      [0.42, 0, 0],
      [0.14, 0, 0],
      [0.28, 0, 0],
      [0.32, 0, 0],
      [0.44, 0, 0],
      [0.14, 0, 0],
      [0.24, 0, 0],
    ]),
  ]);

  // 6. SLEEP — Peaceful side-by-side resting pose holding hands inside the cozy bed
  const sleepTimes = [0, 2.0, 4.0];
  const sleep = new THREE.AnimationClip('sleep', 4.0, [
    posYTrack('Hips', sleepTimes, [0.16, 0.16, 0.16]),
    qTrack('Hips', sleepTimes, [
      [-Math.PI / 2, 0, 0],
      [-Math.PI / 2, 0, 0],
      [-Math.PI / 2, 0, 0],
    ]),
    qTrack('Chest', sleepTimes, [
      [0.02, 0, 0],
      [-0.03, 0, 0],
      [0.02, 0, 0],
    ]),
    qTrack('Head', sleepTimes, [
      [0.12, 0.22 * sign, 0.08 * sign],
      [0.1, 0.18 * sign, 0.05 * sign],
      [0.12, 0.22 * sign, 0.08 * sign],
    ]),
    // Inner arms reach gently together to hold hands while sleeping!
    isFemale
      ? qTrack('RightUpperArm', sleepTimes, [[-0.08, 0, -0.45], [-0.08, 0, -0.45], [-0.08, 0, -0.45]])
      : qTrack('LeftUpperArm', sleepTimes, [[-0.08, 0, 0.45], [-0.08, 0, 0.45], [-0.08, 0, 0.45]]),
    isFemale
      ? qTrack('LeftUpperArm', sleepTimes, [[0.06, 0, 0.18], [0.06, 0, 0.18], [0.06, 0, 0.18]])
      : qTrack('RightUpperArm', sleepTimes, [[0.06, 0, -0.18], [0.06, 0, -0.18], [0.06, 0, -0.18]]),
    qTrack('LeftForeArm', sleepTimes, [[-0.18, 0, 0], [-0.18, 0, 0], [-0.18, 0, 0]]),
    qTrack('RightForeArm', sleepTimes, [[-0.18, 0, 0], [-0.18, 0, 0], [-0.18, 0, 0]]),
    qTrack('LeftUpperLeg', sleepTimes, [[0.04, 0, 0.04], [0.04, 0, 0.04], [0.04, 0, 0.04]]),
    qTrack('RightUpperLeg', sleepTimes, [[0.04, 0, -0.04], [0.04, 0, -0.04], [0.04, 0, -0.04]]),
    qTrack('LeftLowerLeg', sleepTimes, [[0.08, 0, 0], [0.08, 0, 0], [0.08, 0, 0]]),
    qTrack('RightLowerLeg', sleepTimes, [[0.08, 0, 0], [0.08, 0, 0], [0.08, 0, 0]]),
  ]);

  // 7. GUITAR — Leo gently strums an acoustic guitar toward Maya with cozy head sway
  const gTimes = [0, 0.4, 0.8, 1.2, 1.6, 2.0];
  const guitar = new THREE.AnimationClip('guitar', 2.0, [
    posYTrack(
      'Hips',
      gTimes,
      [hipRestY, hipRestY - 0.015, hipRestY, hipRestY - 0.015, hipRestY, hipRestY],
    ),
    qTrack('Chest', gTimes, [
      [0.06, -0.12, -0.04],
      [0.08, -0.06, 0.04],
      [0.06, -0.12, -0.04],
      [0.08, -0.06, 0.04],
      [0.06, -0.12, -0.04],
      [0.06, -0.12, -0.04],
    ]),
    qTrack('Head', gTimes, [
      [0.04, 0.14, 0.08],
      [0.08, 0.22, -0.05],
      [0.02, 0.16, 0.08],
      [0.08, 0.22, -0.05],
      [0.04, 0.14, 0.08],
      [0.04, 0.14, 0.08],
    ]),
    // Left arm supports guitar neck outward (+X)
    qTrack('LeftUpperArm', gTimes, [
      [-0.78, 0, 0.45],
      [-0.82, 0, 0.42],
      [-0.78, 0, 0.45],
      [-0.82, 0, 0.42],
      [-0.78, 0, 0.45],
      [-0.78, 0, 0.45],
    ]),
    qTrack('LeftForeArm', gTimes, [
      [-0.62, 0, 0.25],
      [-0.68, 0, 0.25],
      [-0.62, 0, 0.25],
      [-0.68, 0, 0.25],
      [-0.62, 0, 0.25],
      [-0.62, 0, 0.25],
    ]),
    // Right arm gently strums across strings!
    qTrack('RightUpperArm', gTimes, [
      [-0.72, 0, -0.35],
      [-0.66, 0, -0.26],
      [-0.82, 0, -0.4],
      [-0.66, 0, -0.26],
      [-0.8, 0, -0.38],
      [-0.72, 0, -0.35],
    ]),
    qTrack('RightForeArm', gTimes, [
      [-0.88, 0, 0.22],
      [-1.08, 0, 0.34],
      [-0.76, 0, 0.16],
      [-1.08, 0, 0.34],
      [-0.78, 0, 0.18],
      [-0.88, 0, 0.22],
    ]),
    qTrack('LeftUpperLeg', gTimes, [[0, 0, 0.04], [0, 0, 0.04], [0, 0, 0.04], [0, 0, 0.04], [0, 0, 0.04], [0, 0, 0.04]]),
    qTrack('RightUpperLeg', gTimes, [[0, 0, -0.04], [0, 0, -0.04], [0, 0, -0.04], [0, 0, -0.04], [0, 0, -0.04], [0, 0, -0.04]]),
    qTrack('LeftLowerLeg', gTimes, [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]),
    qTrack('RightLowerLeg', gTimes, [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]),
  ]);

  // 8. PROPOSE — Boy kneels down on one knee offering a sparkling ring upward!
  const pTimes = [0, 1.8, 3.6];
  const propose = new THREE.AnimationClip('propose', 3.6, [
    posYTrack('Hips', pTimes, [0.145, 0.155, 0.145]),
    qTrack('Hips', pTimes, [
      [0.06, 0, 0],
      [0.04, 0, 0],
      [0.06, 0, 0],
    ]),
    qTrack('Chest', pTimes, [
      [0.12, 0, 0],
      [0.1, 0, 0],
      [0.12, 0, 0],
    ]),
    // Loving upward gaze toward Maya
    qTrack('Head', pTimes, [
      [-0.28, 0.06, 0.04],
      [-0.32, 0.02, -0.02],
      [-0.28, 0.06, 0.04],
    ]),
    // Left knee planted forward upright (90° hip flex + 90° knee bend)
    qTrack('LeftUpperLeg', pTimes, [
      [-1.35, 0, 0.08],
      [-1.35, 0, 0.08],
      [-1.35, 0, 0.08],
    ]),
    qTrack('LeftLowerLeg', pTimes, [
      [1.35, 0, 0],
      [1.35, 0, 0],
      [1.35, 0, 0],
    ]),
    // Right knee resting gracefully back on the deck
    qTrack('RightUpperLeg', pTimes, [
      [0.18, 0, -0.06],
      [0.18, 0, -0.06],
      [0.18, 0, -0.06],
    ]),
    qTrack('RightLowerLeg', pTimes, [
      [1.52, 0, 0],
      [1.52, 0, 0],
      [1.52, 0, 0],
    ]),
    // Right arm extended cleanly forward offering the ring box up to Maya!
    qTrack('RightUpperArm', pTimes, [
      [-1.42, 0, -0.08],
      [-1.48, 0, -0.06],
      [-1.42, 0, -0.08],
    ]),
    qTrack('RightForeArm', pTimes, [
      [-0.18, 0, 0],
      [-0.14, 0, 0],
      [-0.18, 0, 0],
    ]),
    // Left arm rests warmly on his raised left knee for classic proposal silhouette
    qTrack('LeftUpperArm', pTimes, [
      [-0.58, 0, 0.25],
      [-0.58, 0, 0.25],
      [-0.58, 0, 0.25],
    ]),
    qTrack('LeftForeArm', pTimes, [
      [-0.45, 0, 0],
      [-0.45, 0, 0],
      [-0.45, 0, 0],
    ]),
  ]);

  // 9. RECEIVE_RING — Girl stands joyfully with hands clasped near heart gazing down at him!
  const rTimes = [0, 1.8, 3.6];
  const receive_ring = new THREE.AnimationClip('receive_ring', 3.6, [
    posYTrack('Hips', rTimes, [hipRestY, hipRestY + 0.015, hipRestY]),
    qTrack('Hips', rTimes, [
      [0, 0, -0.025],
      [0, 0, 0.028],
      [0, 0, -0.025],
    ]),
    qTrack('Chest', rTimes, [
      [0.06, 0, -0.02],
      [0.04, 0, 0.02],
      [0.06, 0, -0.02],
    ]),
    // Sweet happy downward gaze smiling at Leo
    qTrack('Head', rTimes, [
      [0.2, 0.05, 0.08],
      [0.24, -0.04, -0.06],
      [0.2, 0.05, 0.08],
    ]),
    // Both hands lifted sweetly in happy surprise near her heart/chin
    qTrack('LeftUpperArm', rTimes, [
      [-1.08, 0, 0.28],
      [-1.14, 0, 0.3],
      [-1.08, 0, 0.28],
    ]),
    qTrack('LeftForeArm', rTimes, [
      [-0.92, 0, -0.5],
      [-0.98, 0, -0.52],
      [-0.92, 0, -0.5],
    ]),
    qTrack('RightUpperArm', rTimes, [
      [-1.08, 0, -0.28],
      [-1.14, 0, -0.3],
      [-1.08, 0, -0.28],
    ]),
    qTrack('RightForeArm', rTimes, [
      [-0.92, 0, 0.5],
      [-0.98, 0, 0.52],
      [-0.92, 0, 0.5],
    ]),
    qTrack('LeftUpperLeg', rTimes, [[0, 0, 0.02], [0, 0, -0.02], [0, 0, 0.02]]),
    qTrack('RightUpperLeg', rTimes, [[0, 0, -0.02], [0, 0, 0.02], [0, 0, -0.02]]),
    qTrack('LeftLowerLeg', rTimes, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
    qTrack('RightLowerLeg', rTimes, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
  ]);

  // 10. COUPLE_DANCE — Romantic hand-in-hand partner waltz/sway keeping inner hands clasped!
  const cdTimes = [0, 0.45, 0.9, 1.35, 1.8, 2.25, 2.7, 3.15, 3.6];
  const couple_dance = new THREE.AnimationClip('couple_dance', 3.6, [
    posYTrack('Hips', cdTimes, [
      hipRestY - 0.02,
      hipRestY + 0.028,
      hipRestY - 0.022,
      hipRestY + 0.03,
      hipRestY - 0.02,
      hipRestY + 0.028,
      hipRestY - 0.022,
      hipRestY + 0.03,
      hipRestY - 0.02,
    ]),
    qTrack('Hips', cdTimes, [
      [0.02, 0.1 * sign, -0.06],
      [-0.02, 0, 0.04],
      [0.02, -0.1 * sign, 0.06],
      [-0.02, 0, -0.04],
      [0.03, 0.12 * sign, -0.07],
      [-0.02, 0, 0.05],
      [0.03, -0.12 * sign, 0.07],
      [-0.02, 0, -0.05],
      [0.02, 0.1 * sign, -0.06],
    ]),
    qTrack('Chest', cdTimes, [
      [-0.02, -0.08 * sign, 0.04],
      [0.02, 0, -0.03],
      [-0.02, 0.08 * sign, -0.04],
      [0.02, 0, 0.03],
      [-0.03, -0.1 * sign, 0.05],
      [0.02, 0, -0.03],
      [-0.03, 0.1 * sign, -0.05],
      [0.02, 0, 0.03],
      [-0.02, -0.08 * sign, 0.04],
    ]),
    // Warm joyful gazes toward each other while dancing!
    qTrack('Head', cdTimes, [
      [-0.03, 0.18 * sign, 0.07 * sign],
      [-0.02, 0.12 * sign, -0.04 * sign],
      [-0.04, 0.2 * sign, 0.08 * sign],
      [-0.02, 0.1 * sign, -0.05 * sign],
      [-0.04, 0.22 * sign, 0.08 * sign],
      [-0.02, 0.12 * sign, -0.04 * sign],
      [-0.04, 0.2 * sign, 0.07 * sign],
      [-0.02, 0.1 * sign, -0.05 * sign],
      [-0.03, 0.18 * sign, 0.07 * sign],
    ]),
    // Inner hands stay tenderly clasped together throughout the spin-sway!
    isFemale
      ? qTrack('RightUpperArm', cdTimes, [
          [-0.22, 0, -0.62],
          [-0.36, 0, -0.68],
          [-0.2, 0, -0.6],
          [-0.38, 0, -0.68],
          [-0.22, 0, -0.62],
          [-0.36, 0, -0.68],
          [-0.2, 0, -0.6],
          [-0.38, 0, -0.68],
          [-0.22, 0, -0.62],
        ])
      : qTrack('LeftUpperArm', cdTimes, [
          [-0.22, 0, 0.62],
          [-0.36, 0, 0.68],
          [-0.2, 0, 0.6],
          [-0.38, 0, 0.68],
          [-0.22, 0, 0.62],
          [-0.36, 0, 0.68],
          [-0.2, 0, 0.6],
          [-0.38, 0, 0.68],
          [-0.22, 0, 0.62],
        ]),
    isFemale
      ? qTrack('RightForeArm', cdTimes, [
          [-0.36, 0, -0.18],
          [-0.48, 0, -0.22],
          [-0.32, 0, -0.16],
          [-0.48, 0, -0.22],
          [-0.36, 0, -0.18],
          [-0.48, 0, -0.22],
          [-0.32, 0, -0.16],
          [-0.48, 0, -0.22],
          [-0.36, 0, -0.18],
        ])
      : qTrack('LeftForeArm', cdTimes, [
          [-0.36, 0, 0.18],
          [-0.48, 0, 0.22],
          [-0.32, 0, 0.16],
          [-0.48, 0, 0.22],
          [-0.36, 0, 0.18],
          [-0.48, 0, 0.22],
          [-0.32, 0, 0.16],
          [-0.48, 0, 0.22],
          [-0.36, 0, 0.18],
        ]),
    // Outer arms lift gracefully in classic romantic couple dance flow
    isFemale
      ? qTrack('LeftUpperArm', cdTimes, [
          [-0.35, 0, 0.92],
          [-0.65, 0, 1.48],
          [-0.3, 0, 0.78],
          [-0.58, 0, 1.35],
          [-0.28, 0, 1.72],
          [-0.55, 0, 1.15],
          [-0.3, 0, 0.85],
          [-0.62, 0, 1.45],
          [-0.35, 0, 0.92],
        ])
      : qTrack('RightUpperArm', cdTimes, [
          [-0.35, 0, -0.92],
          [-0.65, 0, -1.48],
          [-0.3, 0, -0.78],
          [-0.58, 0, -1.35],
          [-0.28, 0, -1.72],
          [-0.55, 0, -1.15],
          [-0.3, 0, -0.85],
          [-0.62, 0, -1.45],
          [-0.35, 0, -0.92],
        ]),
    isFemale
      ? qTrack('LeftForeArm', cdTimes, [
          [-0.58, 0, -0.18],
          [-0.78, 0, -0.25],
          [-0.48, 0, -0.15],
          [-0.72, 0, -0.22],
          [-0.65, 0, -0.2],
          [-0.52, 0, -0.15],
          [-0.48, 0, -0.15],
          [-0.72, 0, -0.22],
          [-0.58, 0, -0.18],
        ])
      : qTrack('RightForeArm', cdTimes, [
          [-0.58, 0, 0.18],
          [-0.78, 0, 0.25],
          [-0.48, 0, 0.15],
          [-0.72, 0, 0.22],
          [-0.65, 0, 0.2],
          [-0.52, 0, 0.15],
          [-0.48, 0, 0.15],
          [-0.72, 0, 0.22],
          [-0.58, 0, 0.18],
        ]),
    // Gentle gliding side-step footwork
    qTrack('LeftUpperLeg', cdTimes, [
      [-0.2, 0, 0.08],
      [-0.06, 0, -0.02],
      [-0.14, 0, -0.04],
      [-0.24, 0, 0.07],
      [-0.2, 0, 0.08],
      [-0.06, 0, -0.02],
      [-0.14, 0, -0.04],
      [-0.24, 0, 0.07],
      [-0.2, 0, 0.08],
    ]),
    qTrack('LeftLowerLeg', cdTimes, [
      [0.28, 0, 0],
      [0.1, 0, 0],
      [0.22, 0, 0],
      [0.34, 0, 0],
      [0.28, 0, 0],
      [0.1, 0, 0],
      [0.22, 0, 0],
      [0.34, 0, 0],
      [0.28, 0, 0],
    ]),
    qTrack('RightUpperLeg', cdTimes, [
      [-0.14, 0, -0.04],
      [-0.24, 0, -0.07],
      [-0.2, 0, -0.08],
      [-0.06, 0, 0.02],
      [-0.14, 0, -0.04],
      [-0.24, 0, -0.07],
      [-0.2, 0, -0.08],
      [-0.06, 0, 0.02],
      [-0.14, 0, -0.04],
    ]),
    qTrack('RightLowerLeg', cdTimes, [
      [0.22, 0, 0],
      [0.34, 0, 0],
      [0.28, 0, 0],
      [0.1, 0, 0],
      [0.22, 0, 0],
      [0.34, 0, 0],
      [0.28, 0, 0],
      [0.1, 0, 0],
      [0.22, 0, 0],
    ]),
  ]);

  return {
    entrance,
    idle,
    walk,
    run,
    hug,
    sit,
    sleep,
    guitar,
    propose,
    receive_ring,
    interact,
    dance,
    couple_dance,
  };
}

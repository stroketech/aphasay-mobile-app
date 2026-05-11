/**
 * Single source of truth for Selfi exercises. SelfiHome reads this to render
 * the tile grid; ExerciseScreen reads it to know which rep detector to use
 * and how to score the mouth shape from MediaPipe blendshapes.
 *
 * The library outputs ARKit-style facial blendshapes (52 categories) when
 * face_landmarker.task is loaded. Each vowel/expression has a signature set
 * of blendshapes that activate; this file maps each exercise to those
 * signatures so we can compute a model-trained shape score per rep.
 */

export type ExerciseMode = 'audio' | 'visual';
export type ExerciseTone = 'primary' | 'secondary' | 'tertiary' | 'success';

/**
 * Map of blendshape category name → positive weight. The shape score is the
 * weighted sum of the matching blendshape activations, clamped to 0..1.
 * Negative weights (`avoid`) deduct from the score — useful when the target
 * shape and a sibling shape are easy to confuse (e.g. OO vs. smile).
 */
export interface ShapeSpec {
  /** Blendshapes that should be high for this expression. */
  match: Record<string, number>;
  /** Blendshapes that should be LOW for this expression (penalty if present). */
  avoid?: Record<string, number>;
}

export interface ExerciseSpec {
  id: string;
  label: string;
  icon: string;
  description: string;
  tone: ExerciseTone;
  /** Audio = sound triggers the rep. Visual = pose hold triggers the rep. */
  mode: ExerciseMode;
  prompt: string;
  cue: string;
  /** Blendshape signature of the target mouth/face position. */
  shape: ShapeSpec;
}

export const EXERCISES: ExerciseSpec[] = [
  {
    id: 'vowel-a',
    label: 'Open Vowel',
    icon: 'emoticon-outline',
    description: 'Wide jaw / "AH" sound',
    tone: 'primary',
    mode: 'audio',
    prompt: 'Say: AH',
    cue: 'Open your jaw wide and say "ah". Bigger drop = better score.',
    shape: {
      match: { jawOpen: 1.0 },
      // Penalize if user accidentally smiles or puckers — those are different vowels.
      avoid: { mouthSmileLeft: 0.25, mouthSmileRight: 0.25, mouthFunnel: 0.4 },
    },
  },
  {
    id: 'vowel-i',
    label: 'Spread Vowel',
    icon: 'emoticon-excited-outline',
    description: 'Lip spread / "EE" sound',
    tone: 'secondary',
    mode: 'audio',
    prompt: 'Say: EE',
    cue: 'Spread your lips wide as if smiling and say "ee".',
    shape: {
      match: {
        mouthSmileLeft: 0.45,
        mouthSmileRight: 0.45,
        mouthStretchLeft: 0.05,
        mouthStretchRight: 0.05,
      },
      avoid: { mouthFunnel: 0.6, mouthPucker: 0.6, jawOpen: 0.2 },
    },
  },
  {
    id: 'vowel-u',
    label: 'Round Vowel',
    icon: 'emoticon-kiss-outline',
    description: 'Lip round / "OO" sound',
    tone: 'tertiary',
    mode: 'audio',
    prompt: 'Say: OO',
    cue: 'Round and pucker your lips and say "oo". Like blowing a candle.',
    shape: {
      match: { mouthFunnel: 0.55, mouthPucker: 0.45 },
      avoid: {
        mouthSmileLeft: 0.5,
        mouthSmileRight: 0.5,
        jawOpen: 0.3,
      },
    },
  },
  {
    id: 'smile',
    label: 'Smile Hold',
    icon: 'emoticon-happy-outline',
    description: 'Symmetric smile, no sound',
    tone: 'success',
    mode: 'visual',
    prompt: 'Smile wide',
    cue: 'Hold a wide, symmetric smile, then relax. No sound needed.',
    shape: {
      // Visual exercises use min(left,right) directly via the rep detector
      // — these weights still drive the per-rep "accuracy" score.
      match: { mouthSmileLeft: 0.5, mouthSmileRight: 0.5 },
    },
  },
];

export function findExercise(id: string): ExerciseSpec {
  return EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
}

/**
 * Compute the 0..1 match score for an exercise given the current blendshape
 * activations. Returns 0 when no blendshapes are available (e.g. no face
 * tracked).
 */
export function computeShapeScore(
  spec: ExerciseSpec,
  blendshapes: Record<string, number>,
): number {
  if (!blendshapes || Object.keys(blendshapes).length === 0) return 0;

  let matchSum = 0;
  let matchTotal = 0;
  for (const [name, weight] of Object.entries(spec.shape.match)) {
    matchSum += (blendshapes[name] ?? 0) * weight;
    matchTotal += weight;
  }
  const matchScore = matchTotal > 0 ? matchSum / matchTotal : 0;

  let avoidPenalty = 0;
  if (spec.shape.avoid) {
    for (const [name, weight] of Object.entries(spec.shape.avoid)) {
      avoidPenalty += (blendshapes[name] ?? 0) * weight;
    }
  }

  return Math.max(0, Math.min(1, matchScore - avoidPenalty));
}

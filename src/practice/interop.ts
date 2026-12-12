import type { Attempt } from './runtime';

// Vocabulary bridge only. Do not synthesize a HealStroke Trial, cue severity,
// prompt identity or an account association from an AphaSay attempt.
export type SpeechEvidence = {
  outcome: 'said' | 'tried' | 'skipped';
  maxCue: 0 | 1 | 2 | 3 | 4;
};
export type Support = 'independent' | 'supported' | 'unscored' | 'skipped';
export function speechSupport(trial: SpeechEvidence): Support {
  if (trial.outcome === 'skipped') return 'skipped';
  if (
    trial.outcome !== 'said' ||
    !Number.isInteger(trial.maxCue) ||
    trial.maxCue < 0 ||
    trial.maxCue > 4
  )
    return 'unscored';
  return trial.maxCue === 0 ? 'independent' : 'supported';
}
export function spokenReport(a: Attempt): SpeechEvidence['outcome'] | null {
  switch (a.modality) {
    case 'name':
    case 'action':
    case 'describe':
    case 'conversation':
    case 'category':
    case 'script':
    case 'aloud':
    case 'repeat':
    case 'repair':
      if (a.result === 'skipped') return 'skipped';
      if (a.result === 'independent' || a.result === 'supported') return 'said';
      // “Not yet” doesn't assert that speech occurred.
      return null;
    default:
      return null;
  }
}

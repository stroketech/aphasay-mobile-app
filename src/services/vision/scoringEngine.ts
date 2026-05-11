import { SCORING_WEIGHTS, SYNC_TOLERANCE_MS } from './landmarkConstants';
import { RepScore } from '../../types/models';

export function computeRepScore(params: {
  jawOpeningPct: number;
  jawTargetPct: number;
  soundMatchConfidence: number;
  audioOnsetMs: number;
  jawMotionOnsetMs: number;
  rmsDb: number;
  targetDb: number;
}): RepScore {
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  const jawScore = clamp(params.jawOpeningPct / Math.max(params.jawTargetPct, 1), 0, 1) * 100;
  const soundScore = clamp(params.soundMatchConfidence, 0, 1) * 100;
  const syncScore = clamp(1 - Math.abs(params.audioOnsetMs - params.jawMotionOnsetMs) / SYNC_TOLERANCE_MS, 0, 1) * 100;
  const volumeScore = clamp(params.rmsDb / Math.max(params.targetDb, 0.001), 0, 1) * 100;

  const overallScore =
    jawScore * SCORING_WEIGHTS.jaw +
    soundScore * SCORING_WEIGHTS.sound +
    syncScore * SCORING_WEIGHTS.sync +
    volumeScore * SCORING_WEIGHTS.volume;

  return {
    jawScore: Math.round(jawScore * 10) / 10,
    soundScore: Math.round(soundScore * 10) / 10,
    syncScore: Math.round(syncScore * 10) / 10,
    volumeScore: Math.round(volumeScore * 10) / 10,
    overallScore: Math.round(overallScore * 10) / 10,
  };
}

export function getOverlayStateFromScore(score: number): 'idle' | 'good' | 'warning' | 'poor' {
  if (score >= 80) return 'good';
  if (score >= 60) return 'warning';
  return 'poor';
}

export function computeTongueZone(params: {
  innerLowerLipY: number;
  innerLowerLipX: number;
  jawCenterY: number;
  jawCenterX: number;
  innerLipSpread: number;
  jawOpeningPx: number;
  jawOpeningPct: number;
}): { cx: number; cy: number; rx: number; ry: number } | null {
  if (params.jawOpeningPct <= 0.25) return null;

  return {
    cx: (params.innerLowerLipX + params.jawCenterX) / 2,
    cy: (params.innerLowerLipY + params.jawCenterY) / 2,
    rx: (params.innerLipSpread * 0.6) / 2,
    ry: (params.jawOpeningPx * 0.45) / 2,
  };
}

export function computeJawOpeningPct(currentJawPx: number, calibratedMaxPx: number): number {
  if (calibratedMaxPx <= 0) return 0;
  return Math.min(currentJawPx / calibratedMaxPx, 1.5);
}

export function computeLipSpreadPct(currentSpreadPx: number, calibratedMaxPx: number): number {
  if (calibratedMaxPx <= 0) return 0;
  return Math.min(currentSpreadPx / calibratedMaxPx, 1.5);
}

import {
  LEFT_CORNER,
  RIGHT_CORNER,
  NOSE_TIP,
  CHIN,
  EYE_LEFT_INDICES,
  EYE_RIGHT_INDICES,
  TRACKING_THRESHOLDS,
} from './landmarkConstants';
import { Point2D } from './oneEuroFilter';

export interface SymmetryResult {
  overallScore: number;
  leftCornerDist: number;
  rightCornerDist: number;
  leftRightDelta: number;
  pairScores: number[];
  severity: 'normal' | 'mild' | 'moderate' | 'significant';
}

export function computeSymmetryScore(landmarks: Point2D[]): SymmetryResult {
  const noseTip = landmarks[NOSE_TIP];
  const chin = landmarks[CHIN];
  const axisX = (noseTip.x + chin.x) / 2;

  const pairs: [number, number][] = [
    [LEFT_CORNER, RIGHT_CORNER],
    [40, 270],
    [33, 263],
  ];

  const pairScores: number[] = [];
  let leftCornerDist = 0;
  let rightCornerDist = 0;

  for (const [leftIdx, rightIdx] of pairs) {
    const leftDist = Math.abs(landmarks[leftIdx].x - axisX);
    const rightDist = Math.abs(landmarks[rightIdx].x - axisX);
    const maxDist = Math.max(leftDist, rightDist, 0.001);

    const pairSymmetry = 1 - Math.abs(leftDist - rightDist) / maxDist;
    pairScores.push(pairSymmetry);

    if (leftIdx === LEFT_CORNER) {
      leftCornerDist = leftDist;
      rightCornerDist = rightDist;
    }
  }

  const meanSymmetry = pairScores.reduce((a, b) => a + b, 0) / pairScores.length;
  const overallScore = meanSymmetry * 100;

  let severity: SymmetryResult['severity'];
  if (overallScore >= TRACKING_THRESHOLDS.symmetryNormal) severity = 'normal';
  else if (overallScore >= TRACKING_THRESHOLDS.symmetryMild) severity = 'mild';
  else if (overallScore >= TRACKING_THRESHOLDS.symmetryModerate) severity = 'moderate';
  else severity = 'significant';

  return {
    overallScore,
    leftCornerDist,
    rightCornerDist,
    leftRightDelta: Math.abs(leftCornerDist - rightCornerDist),
    pairScores,
    severity,
  };
}

export function computeFaceAsymmetry(landmarks: Point2D[]): {
  asymmetryScore: number;
  isDroopDetected: boolean;
  mouthAsymmetry: number;
  eyeAsymmetry: number;
} {
  const faceHeight = Math.abs(landmarks[10].y - landmarks[CHIN].y);
  if (faceHeight < 0.001) {
    return { asymmetryScore: 0, isDroopDetected: false, mouthAsymmetry: 0, eyeAsymmetry: 0 };
  }

  const leftMouth = landmarks[LEFT_CORNER];
  const rightMouth = landmarks[RIGHT_CORNER];
  const mouthAsymmetry = Math.abs(leftMouth.y - rightMouth.y) / faceHeight;

  const leftEyeY = EYE_LEFT_INDICES.reduce((sum, idx) => sum + landmarks[idx].y, 0) / EYE_LEFT_INDICES.length;
  const rightEyeY = EYE_RIGHT_INDICES.reduce((sum, idx) => sum + landmarks[idx].y, 0) / EYE_RIGHT_INDICES.length;
  const eyeAsymmetry = Math.abs(leftEyeY - rightEyeY) / faceHeight;

  const asymmetryScore = mouthAsymmetry * 0.7 + eyeAsymmetry * 0.3;
  const isDroopDetected = asymmetryScore > TRACKING_THRESHOLDS.faceDroopThreshold;

  return { asymmetryScore, isDroopDetected, mouthAsymmetry, eyeAsymmetry };
}

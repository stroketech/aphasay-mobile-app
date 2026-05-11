import {
  POSE_LEFT_WRIST,
  POSE_RIGHT_WRIST,
  TRACKING_THRESHOLDS,
} from './landmarkConstants';
import { Point2D } from './oneEuroFilter';

export interface WristBaseline {
  leftY: number;
  rightY: number;
  timestamp: number;
}

export interface BodyPoseResult {
  leftArmDrift: number;
  rightArmDrift: number;
  maxDrift: number;
  isDriftDetected: boolean;
  leftWristY: number;
  rightWristY: number;
  details: string;
}

export function analyzeArmPose(
  poseLandmarks: Point2D[],
  baseline: WristBaseline | null,
): { result: BodyPoseResult | null; newBaseline: WristBaseline | null } {
  if (poseLandmarks.length < 17) {
    return { result: null, newBaseline: null };
  }

  const leftWrist = poseLandmarks[POSE_LEFT_WRIST];
  const rightWrist = poseLandmarks[POSE_RIGHT_WRIST];

  if (!baseline) {
    return {
      result: null,
      newBaseline: {
        leftY: leftWrist.y,
        rightY: rightWrist.y,
        timestamp: Date.now(),
      },
    };
  }

  const leftDrift = Math.max(0, leftWrist.y - baseline.leftY);
  const rightDrift = Math.max(0, rightWrist.y - baseline.rightY);
  const maxDrift = Math.max(leftDrift, rightDrift);
  const isDriftDetected = maxDrift > TRACKING_THRESHOLDS.armDriftThreshold;

  let details: string;
  if (!isDriftDetected) {
    details = 'Arms held steady - no significant drift detected.';
  } else if (leftDrift > rightDrift) {
    details = `Left arm drift detected (${(leftDrift * 100).toFixed(1)} points). This may indicate right-side brain weakness.`;
  } else {
    details = `Right arm drift detected (${(rightDrift * 100).toFixed(1)} points). This may indicate left-side brain weakness.`;
  }

  return {
    result: {
      leftArmDrift: leftDrift,
      rightArmDrift: rightDrift,
      maxDrift,
      isDriftDetected,
      leftWristY: leftWrist.y,
      rightWristY: rightWrist.y,
      details,
    },
    newBaseline: null,
  };
}

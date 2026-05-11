import { Point2D } from '../services/vision/oneEuroFilter';

export interface FaceLandmarks {
  /** Filtered landmarks after OneEuro smoothing (normalized 0-1) */
  filtered: Point2D[];
  /** Timestamp of this frame */
  timestamp: number;
}

export interface FaceTrackingMetrics {
  jawOpeningPx: number;
  jawOpeningPct: number;
  lipSpreadPx: number;
  lipSpreadPct: number;
  symmetryScore: number;
  tongueZoneVisible: boolean;
  tongueZone: { cx: number; cy: number; rx: number; ry: number } | null;
  symmetryAxisX: number;
}

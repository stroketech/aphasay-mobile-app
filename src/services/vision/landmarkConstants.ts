// MediaPipe FaceMesh landmark indices

// Lip contours
export const LIP_OUTER_INDICES = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
export const LIP_INNER_INDICES = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];

// Jaw outline
export const JAW_OUTLINE_INDICES = [172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454];

// Eyes
export const EYE_LEFT_INDICES = [33, 246, 161, 160, 159, 158, 157, 173];
export const EYE_RIGHT_INDICES = [362, 398, 384, 385, 386, 387, 388, 263];

// Key single landmarks
export const LEFT_CORNER = 61;
export const RIGHT_CORNER = 291;
export const JAW_CENTER = 152;
export const INNER_LOWER_LIP = 14;
export const NOSE_TIP = 1;
export const CHIN = 152;

// MediaPipe Pose landmark indices
export const POSE_LEFT_WRIST = 15;
export const POSE_RIGHT_WRIST = 16;
export const POSE_LEFT_SHOULDER = 11;
export const POSE_RIGHT_SHOULDER = 12;

// Tracking colors
export const TRACKING_COLORS = {
  outerLip: '#22c55e',     // green
  innerLip: '#14b8a6',     // teal
  jawOutline: '#4f46e5',   // indigo
  jawCenter: '#f472b6',    // pink
  eyeLeft: '#818cf8',      // soft indigo
  eyeRight: '#818cf8',     // soft indigo
  tongueZone: '#f97316',   // orange
  symmetryAxis: '#a855f7', // purple
  jawRuler: '#f59e0b',     // amber
  lipRuler: '#6366f1',     // indigo
} as const;

// Dot radii (px)
export const DOT_RADII = {
  outerLip: 2.5,
  innerLip: 2.0,
  jawOutline: 2.0,
  jawCenter: 3.0,
  eye: 1.8,
} as const;

// Stroke widths (px)
export const STROKE_WIDTHS = {
  outerLipContour: 1.6,
  innerLipContour: 1.1,
  symmetryAxis: 1.0,
  ruler: 1.0,
} as const;

// Tracking thresholds
export const TRACKING_THRESHOLDS = {
  tongueZoneMinJawOpening: 0.25,
  tongueZoneWidthRatio: 0.6,
  tongueZoneHeightRatio: 0.45,
  tongueZoneOpacity: 0.28,
  symmetryNormal: 90,
  symmetryMild: 75,
  symmetryModerate: 55,
  faceDroopThreshold: 0.35,
  armDriftThreshold: 0.05,
} as const;

// Scoring weights
export const SCORING_WEIGHTS = {
  jaw: 0.30,
  sound: 0.40,
  sync: 0.20,
  volume: 0.10,
} as const;

// Sync tolerance
export const SYNC_TOLERANCE_MS = 200;

// OneEuro filter defaults
export const ONE_EURO_DEFAULTS = {
  minCutoff: 1.5,
  beta: 0.01,
  dCutoff: 1.0,
} as const;

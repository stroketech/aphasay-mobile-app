import { privateStore } from './privateStore';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandMMKVStorage } from '../utils/mmkvStorage';
import {
  CalibrationData,
  TrackingScores,
  RepTrackingData,
  RepScore,
  OverlayState,
  TrackingLayers,
} from '../types/models';

interface SelfiState {
  calibrationData: CalibrationData | null;
  isCalibrated: boolean;
  currentExercise: string | null;
  trackingScores: TrackingScores;
  repHistory: RepTrackingData[];
  overallScore: RepScore | null;
  overlayState: OverlayState;
  trackingLayers: TrackingLayers;
  sessionCount: number;
  coachingNote: string | null;

  setCalibrationData: (data: CalibrationData) => void;
  updateTrackingScores: (scores: TrackingScores) => void;
  addRepData: (data: RepTrackingData) => void;
  setOverallScore: (score: RepScore) => void;
  setOverlayState: (state: OverlayState) => void;
  toggleLayer: (layer: keyof TrackingLayers) => void;
  setCoachingNote: (note: string) => void;
  startExercise: (type: string) => void;
  resetSession: () => void;
  incrementSessionCount: () => void;
  performAdaptiveCalibration: () => void;
}

const DEFAULT_TRACKING_SCORES: TrackingScores = {
  jawOpeningPx: 0,
  jawOpeningPct: 0,
  lipSpreadPx: 0,
  lipSpreadPct: 0,
  symmetryScore: 100,
  tongueZoneVisible: false,
  jawMotionOnsetMs: 0,
};

const DEFAULT_LAYERS: TrackingLayers = {
  contour: true,
  landmarks: true,
  tongue: true,
  symmetry: true,
  measurements: true,
};

export const useSelfiStore = privateStore<SelfiState>((namespace) => create<SelfiState>()(
  persist(
    (set, get) => ({
      calibrationData: null,
      isCalibrated: false,
      currentExercise: null,
      trackingScores: DEFAULT_TRACKING_SCORES,
      repHistory: [],
      overallScore: null,
      overlayState: 'idle' as OverlayState,
      trackingLayers: DEFAULT_LAYERS,
      sessionCount: 0,
      coachingNote: null,

      setCalibrationData: (data) =>
        set({ calibrationData: data, isCalibrated: true }),

      updateTrackingScores: (scores) =>
        set({ trackingScores: scores }),

      addRepData: (data) =>
        set((s) => ({ repHistory: [...s.repHistory, data] })),

      setOverallScore: (score) =>
        set({ overallScore: score }),

      setOverlayState: (state) =>
        set({ overlayState: state }),

      toggleLayer: (layer) =>
        set((s) => ({
          trackingLayers: {
            ...s.trackingLayers,
            [layer]: !s.trackingLayers[layer],
          },
        })),

      setCoachingNote: (note) =>
        set({ coachingNote: note }),

      startExercise: (type) =>
        set({
          currentExercise: type,
          repHistory: [],
          overallScore: null,
          overlayState: 'idle',
          coachingNote: null,
        }),

      resetSession: () =>
        set({
          currentExercise: null,
          trackingScores: DEFAULT_TRACKING_SCORES,
          repHistory: [],
          overallScore: null,
          overlayState: 'idle',
          coachingNote: null,
        }),

      incrementSessionCount: () =>
        set((s) => ({ sessionCount: s.sessionCount + 1 })),

      performAdaptiveCalibration: () => {
        const state = get();
        if (!state.calibrationData || state.sessionCount === 0 || state.sessionCount % 5 !== 0) return;

        const recentReps = state.repHistory.slice(-50);
        if (recentReps.length < 10) return;

        const maxJaw = Math.max(...recentReps.map((r) => r.jawOpeningPx));
        const maxSpread = Math.max(...recentReps.map((r) => r.lipSpreadPx));

        const updatedCalibration: CalibrationData = {
          ...state.calibrationData,
          jawMaxPx: state.calibrationData.jawMaxPx * 0.8 + maxJaw * 0.2,
          lipSpreadMaxPx: state.calibrationData.lipSpreadMaxPx * 0.8 + maxSpread * 0.2,
          sessionCount: state.sessionCount,
          calibratedAt: new Date().toISOString(),
        };

        set({ calibrationData: updatedCalibration });
      },
    }),
    {
      name: namespace + 'selfi-store',
      storage: createJSONStorage(() => zustandMMKVStorage),
      partialize: (state) => ({
        calibrationData: state.calibrationData,
        isCalibrated: state.isCalibrated,
        sessionCount: state.sessionCount,
        trackingLayers: state.trackingLayers,
      }),
    },
  ),
));

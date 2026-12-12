import { privateStore } from './privateStore';
import { create } from 'zustand';
import { ReconstructionResult, ConfidenceTier } from '../types/models';

type ViewState = 'idle' | 'recording' | 'processing' | 'result' | 'error';

interface TalkState {
  viewState: ViewState;
  waveformLevels: number[];
  originalTranscription: string;
  reconstruction: ReconstructionResult | null;
  confidenceTier: ConfidenceTier | null;
  errorMessage: string | null;
  recordingDuration: number;

  setViewState: (state: ViewState) => void;
  updateWaveform: (levels: number[]) => void;
  setTranscription: (text: string) => void;
  setReconstruction: (result: ReconstructionResult) => void;
  setError: (message: string) => void;
  setRecordingDuration: (duration: number) => void;
  reset: () => void;
}

export const useTalkStore = privateStore<TalkState>(() => create<TalkState>()((set) => ({
  viewState: 'idle',
  waveformLevels: [],
  originalTranscription: '',
  reconstruction: null,
  confidenceTier: null,
  errorMessage: null,
  recordingDuration: 0,

  setViewState: (state) => set({ viewState: state }),

  updateWaveform: (levels) => set({ waveformLevels: levels }),

  setTranscription: (text) => set({ originalTranscription: text }),

  setReconstruction: (result) => {
    let tier: ConfidenceTier;
    if (result.confidence >= 0.8) tier = ConfidenceTier.High;
    else if (result.confidence >= 0.5) tier = ConfidenceTier.Medium;
    else tier = ConfidenceTier.Low;
    set({ reconstruction: result, confidenceTier: tier, viewState: 'result' });
  },

  setError: (message) => set({ errorMessage: message, viewState: 'error' }),

  setRecordingDuration: (duration) => set({ recordingDuration: duration }),

  reset: () =>
    set({
      viewState: 'idle',
      waveformLevels: [],
      originalTranscription: '',
      reconstruction: null,
      confidenceTier: null,
      errorMessage: null,
      recordingDuration: 0,
    }),
})));

import { privateStore } from './privateStore';
import { create } from 'zustand';
import {
  TriageSession,
  CheckResult,
  CheckType,
  CheckOutcome,
} from '../types/models';
import { generateUUID } from '../utils/formatters';

type TriageStep = 'intro' | 'face' | 'arm' | 'speech' | 'result';

interface TriageState {
  currentSession: TriageSession | null;
  currentStep: TriageStep;
  isPracticeMode: boolean;

  startSession: (isPractice: boolean) => void;
  setStep: (step: TriageStep) => void;
  setFaceResult: (result: CheckResult) => void;
  setArmResult: (result: CheckResult) => void;
  setSpeechResult: (result: CheckResult) => void;
  completeSession: () => void;
  resetSession: () => void;
}

function computeOverallResult(session: TriageSession): CheckOutcome {
  const results = [session.faceResult, session.armResult, session.speechResult].filter(Boolean);
  if (results.some((r) => r!.outcome === CheckOutcome.Abnormal)) return CheckOutcome.Abnormal;
  if (results.some((r) => r!.outcome === CheckOutcome.Inconclusive)) return CheckOutcome.Inconclusive;
  return CheckOutcome.Normal;
}

export const useTriageStore = privateStore<TriageState>(() => create<TriageState>()((set, get) => ({
  currentSession: null,
  currentStep: 'intro',
  isPracticeMode: false,

  startSession: (isPractice) =>
    set({
      currentSession: {
        id: generateUUID(),
        startTime: new Date().toISOString(),
        isPracticeMode: isPractice,
      },
      currentStep: 'face',
      isPracticeMode: isPractice,
    }),

  setStep: (step) => set({ currentStep: step }),

  setFaceResult: (result) =>
    set((s) => ({
      currentSession: s.currentSession
        ? { ...s.currentSession, faceResult: result }
        : null,
    })),

  setArmResult: (result) =>
    set((s) => ({
      currentSession: s.currentSession
        ? { ...s.currentSession, armResult: result }
        : null,
    })),

  setSpeechResult: (result) =>
    set((s) => ({
      currentSession: s.currentSession
        ? { ...s.currentSession, speechResult: result }
        : null,
    })),

  completeSession: () =>
    set((s) => {
      if (!s.currentSession) return {};
      const session = {
        ...s.currentSession,
        endTime: new Date().toISOString(),
      };
      session.overallResult = computeOverallResult(session);
      return { currentSession: session, currentStep: 'result' };
    }),

  resetSession: () =>
    set({
      currentSession: null,
      currentStep: 'intro',
      isPracticeMode: false,
    }),
})));

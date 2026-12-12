import React from 'react';
import { View } from 'react-native';
export const LinearGradient = ({ colors, children, style }) =>
  React.createElement(View, { style: [style, { backgroundColor: colors[0] }] }, children);
export const useAppStore = (f) =>
  f({
    setUserRole: (r) => (window.role = r),
    currentUserRole: window.role,
    completeOnboarding: () => (window.done = true),
  });
export const useProfileStore = (f) => f({ initializeProfile: () => {}, addFamilyMember: () => {} });
export const useSelfiStore = (f) =>
  f({
    isCalibrated: true,
    sessionCount: 2,
    trackingScores: { symmetryScore: 0, jawOpeningPx: 0, lipSpreadPx: 0 },
    repHistory: [{ jawOpeningPx: 6 }, { jawOpeningPx: 10 }],
    incrementSessionCount: () => {},
  });
export const getCameraStatus = async () => 'undetermined',
  getMicrophoneStatus = getCameraStatus,
  getLocationStatus = getCameraStatus,
  requestCamera = async () => true,
  requestMicrophone = async () => false,
  requestLocation = requestCamera;

export const useNavigation = () => ({ navigate: () => {} });

export const sampleSession = {
  id: 'synthetic',
  timestamp: new Date().toISOString(),
  reconstructedText:
    'Please write the appointment time down so I can read it again before I leave.',
  originalTranscription: 'Please write the time down.',
  confidenceTier: 'medium',
  confidence: 0.72,
  alternatives: [
    'Could you please write the appointment time down so I can read it again before I leave?',
    'Could you please write the appointment time down so I can show it to my family when I get home?',
  ],
  errorTypes: [],
  contextTags: [],
  duration: 12,
};

export const useSessionStore = (select) =>
  select({ sessions: location.search.includes('empty') ? [] : [sampleSession] });
export const useTriageStore = (select) => {
  const state = {
    currentStep: 'intro',
    startSession() {},
    currentSession: location.search.includes('flagged')
      ? { faceResult: { outcome: 'abnormal', details: 'Synthetic flagged result' } }
      : { faceResult: { outcome: 'inconclusive', details: 'Synthetic check result' } },
    setStep: (step) => (window.step = step),
    setFaceResult() {},
    setArmResult() {},
    setSpeechResult() {},
  };
  return select ? select(state) : state;
};
export const callEmergencyServices = async () => {
  window.dialed = true;
};
export const requestCurrentLocation = async () => {
  window.locationRequested = true;
  return null;
};
export const buildDispatcherScript = () => 'Synthetic dispatcher script';
export const impactHeavy = () => {};
export const MediapipeCamera = () => null;
export const FastFaceOverlay = () => null;
export const TrackedPoseCameraView = () => null;
export const FastPoseOverlay = () => null;
export const useFaceTracking = () => ({ blendshapes: {}, isTracking: false });
export const useFastFaceCheck = () => ({ progress: 0 });
export const useFastArmCheck = () => ({ progress: 0 });
export const useFastSpeechCheck = () => ({ phase: 'idle', progress: 0, levels: [] });
export const useSpeechRepDetector = () => ({});
export const useVisualRepDetector = () => ({ liveActivation: 0 });

export const useFocusEffect = (callback) => React.useEffect(callback, [callback]);
export const useSettingsStore = (select) => select({});
export const useAuthStore = (select) => {
  const state = { isAuthenticated: false, isLoading: false };
  return select ? select(state) : state;
};
export const getOpenAIKey = async () => undefined;
export const getElevenLabsKey = getOpenAIKey;
export const setOpenAIKey = async () => {};
export const setElevenLabsKey = setOpenAIKey;
export const clearKeys = setOpenAIKey;
export const notificationSuccess = () => {};
export const selection = notificationSuccess;
export const requestRecordingPermissionsAsync = async () => ({ granted: false });
export const setAudioModeAsync = async () => {};
export const stop = async () => {};
export const speak = (_, options) => options?.onDone?.();
export const getItemAsync = async () => null;
export const setItemAsync = async () => {};
export const processUtterance = async () => {
  throw new Error('Network disabled in preview');
};
export const deleteTalkClip = async () => {};
export class TalkClip {}
export const EverydayPreview = () => null;
export const ListenPractice = () => null;
export const WHEN_UNLOCKED_THIS_DEVICE_ONLY = 1;
export const startRecording = async () => {
  throw new Error('Camera and microphone are disabled in preview');
};
export const stopRecording = async () => undefined;
export const isRecording = () => false;
export const createVoiceClone = async () => {
  throw new Error('Network disabled in preview');
};
export const getElevenLabsSubscription = async () => null;

import { NavigatorScreenParams } from '@react-navigation/native';
import { CheckResult, TriageSession, ConversationSession, QuickPhrase } from './models';

// ── Root Stack ──
export type RootStackParamList = {
  Disclaimer: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Login: undefined;
};

// ── Main Tab Navigator ──
export type MainTabParamList = {
  FASTCheck: NavigatorScreenParams<FastCheckStackParamList>;
  Speak: NavigatorScreenParams<AphaSayStackParamList>;
  Selfi: NavigatorScreenParams<SelfiStackParamList>;
  Settings: NavigatorScreenParams<SettingsStackParamList>;
};

// ── FAST Check Stack ──
export type FastCheckStackParamList = {
  Home: undefined;
  CheckFlow: { isPracticeMode?: boolean };
  PracticeMode: undefined;
  FaceCheck: { sessionId: string };
  ArmCheck: { sessionId: string };
  SpeechCheck: { sessionId: string };
  Result: { session: TriageSession };
};

// ── AphaSay/Speak Stack ──
export type AphaSayStackParamList = {
  VoiceBridgeHome: undefined;
  Talk: undefined;
  MultiOption: { alternatives: string[]; original: string };
  QuickPhrases: undefined;
  QuickPhraseEditor: { phrase?: QuickPhrase };
  SessionHistory: undefined;
  SessionDetail: { session: ConversationSession };
  ProgressDashboard: undefined;
  CaregiverDashboard: undefined;
  VoiceCloneSetup: undefined;
  PatientProfileSetup: undefined;
};

// ── Selfi Mode Stack (NEW) ──
export type SelfiStackParamList = {
  SelfiHome: undefined;
  Calibration: undefined;
  Exercise: { exerciseType: string };
  SessionSummary: { sessionId: string };
};

// ── Settings Stack ──
export type SettingsStackParamList = {
  Settings: undefined;
};

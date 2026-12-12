import { NavigatorScreenParams } from '@react-navigation/native';
import { CheckResult, TriageSession, ConversationSession, QuickPhrase } from './models';

// ── Root Stack ──
export type RootStackParamList = {
  PracticeHomeSession: undefined;
  Disclaimer: undefined;
  Onboarding: NavigatorScreenParams<OnboardingStackParamList>;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
};

// ── Onboarding Stack ──
export type OnboardingStackParamList = {
  Welcome: undefined;
  RoleSelect: undefined;
  Permissions: undefined;
  ProfileSetup: undefined;
  Complete: undefined;
};

// ── Main Tab Navigator ──
export type MainTabParamList = {
  Dashboard: undefined;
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
  LanguagePractice: undefined;
  VoiceBridgeHome: undefined;
  Talk: undefined;
  MultiOption: { alternatives: string[]; original: string };
  QuickPhrases: undefined;
  QuickPhraseEditor: { phrase?: QuickPhrase };
  SessionHistory: undefined;
  SessionDetail: { session: ConversationSession };
  ProgressDashboard: undefined;
  CaregiverDashboard: undefined;
  PatientProfileSetup: undefined;
  PronunciationReview: undefined;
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
  SettingsHome: undefined;
};

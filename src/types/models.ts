// ── Enums ──

export enum UserRole {
  Patient = 'patient',
  Caregiver = 'caregiver',
}

export enum AppTab {
  FASTCheck = 'FASTCheck',
  Speak = 'Speak',
  Selfi = 'Selfi',
  Settings = 'Settings',
}

export enum CheckType {
  Face = 'face',
  Arms = 'arms',
  Speech = 'speech',
}

export enum CheckOutcome {
  Normal = 'normal',
  Abnormal = 'abnormal',
  Inconclusive = 'inconclusive',
}

export enum ConfidenceTier {
  High = 'high',
  Medium = 'medium',
  Low = 'low',
}

export enum AphasiaType {
  Broca = 'broca',
  Wernicke = 'wernicke',
  Global = 'global',
  Anomic = 'anomic',
  Conduction = 'conduction',
  Transcortical = 'transcortical',
  Unknown = 'unknown',
}

export enum Severity {
  Mild = 'mild',
  Moderate = 'moderate',
  Severe = 'severe',
}

export enum VoiceCloneStatus {
  None = 'none',
  Recording = 'recording',
  Processing = 'processing',
  Ready = 'ready',
  Failed = 'failed',
}

export enum PhraseCategory {
  Greetings = 'greetings',
  BasicNeeds = 'basicNeeds',
  Medical = 'medical',
  Emotions = 'emotions',
  DailyActivities = 'dailyActivities',
  Social = 'social',
  Emergency = 'emergency',
  Custom = 'custom',
}

// ── Interfaces ──

export interface PatientProfile {
  id: string;
  name: string;
  aphasiaType?: AphasiaType;
  severity?: Severity;
  strokeDate?: string;
  dailyRoutine: DailyRoutine;
  homeLayout: Record<string, string>;
  commonNeeds: string[];
  communicationPreferences: CommunicationPreferences;
  voiceCloneStatus: VoiceCloneStatus;
  voiceCloneId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyRoutine {
  wakeTime?: string;
  sleepTime?: string;
  mealTimes?: string[];
  medications: Medication[];
  therapySessions?: string[];
}

export interface Medication {
  name: string;
  time: string;
  dosage: string;
}

export interface CommunicationPreferences {
  preferredVoice?: string;
  speechSpeed: number;
  confidenceThreshold: number;
  autoSpeak?: boolean;
}

export interface ConversationSession {
  id: string;
  userId?: string;
  timestamp: string;
  originalTranscription: string;
  reconstructedText: string;
  alternatives: string[];
  confidence: number;
  confidenceTier: ConfidenceTier;
  errorTypes: string[];
  contextTags: string[];
  duration: number;
  audioUrl?: string;
  wasSpoken: boolean;
  selectedAlternative?: string;
}

export interface ReconstructionResult {
  primaryReconstruction: string;
  alternatives: string[];
  confidence: number;
  errorTypes: string[];
  contextTags: string[];
}

export interface TriageSession {
  id: string;
  startTime: string;
  endTime?: string;
  faceResult?: CheckResult;
  armResult?: CheckResult;
  speechResult?: CheckResult;
  overallResult?: CheckOutcome;
  isPracticeMode: boolean;
}

export interface CheckResult {
  type: CheckType;
  outcome: CheckOutcome;
  confidence: number;
  details: string;
  rawScore?: number;
  timestamp: string;
}

export interface QuickPhrase {
  id: string;
  text: string;
  category: PhraseCategory;
  usageCount: number;
  lastUsed?: string;
  createdAt: string;
}

export interface FamilyMember {
  id: string;
  patientId?: string;
  name: string;
  relationship: string;
  photoUrl?: string;
  createdAt: string;
}

export interface DailySummary {
  date: string;
  sessionsCount: number;
  averageConfidence: number;
  topErrorTypes: string[];
  improvementScore: number;
}

export interface WeeklyReport {
  weekStartDate: string;
  weekEndDate: string;
  totalSessions: number;
  averageConfidence: number;
  confidenceTrend: number;
  mostImprovedArea: string;
  dailySummaries: DailySummary[];
}

export interface VoiceCloneConfig {
  voiceId: string;
  voiceName: string;
  sampleUrls: string[];
  status: VoiceCloneStatus;
  createdAt: string;
}

export interface EmergencyContact {
  name: string;
  phoneNumber: string;
  relationship: string;
}

// ── Selfi Mode Types (NEW) ──

export interface CalibrationData {
  faceWidthPx: number;
  jawRestingY: number;
  jawMaxPx: number;
  lipSpreadMaxPx: number;
  symmetryBaseline: number;
  calibratedAt: string;
  sessionCount: number;
}

export interface TrackingScores {
  jawOpeningPx: number;
  jawOpeningPct: number;
  lipSpreadPx: number;
  lipSpreadPct: number;
  symmetryScore: number;
  tongueZoneVisible: boolean;
  jawMotionOnsetMs: number;
}

export interface RepTrackingData {
  repIndex: number;
  jawOpeningPx: number;
  lipSpreadPx: number;
  symmetryScore: number;
  soundMatchConfidence: number;
  audioOnsetMs: number;
  jawMotionOnsetMs: number;
  rmsDb: number;
  timestamp: string;
}

export interface RepScore {
  jawScore: number;
  soundScore: number;
  syncScore: number;
  volumeScore: number;
  overallScore: number;
}

export type OverlayState = 'idle' | 'good' | 'warning' | 'poor' | 'calibration';

export interface TrackingLayers {
  contour: boolean;
  landmarks: boolean;
  tongue: boolean;
  symmetry: boolean;
  measurements: boolean;
}

// ── Helper functions ──

export function getConfidenceTier(confidence: number): ConfidenceTier {
  if (confidence >= 0.8) return ConfidenceTier.High;
  if (confidence >= 0.5) return ConfidenceTier.Medium;
  return ConfidenceTier.Low;
}

export function getCheckOutcomeColor(outcome: CheckOutcome): string {
  switch (outcome) {
    case CheckOutcome.Normal:
      return '#34C759';
    case CheckOutcome.Abnormal:
      return '#FF3B30';
    case CheckOutcome.Inconclusive:
      return '#FF9500';
  }
}

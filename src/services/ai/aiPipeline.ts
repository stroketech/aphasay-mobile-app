import { captureOwner } from '../../stores/useAuthStore';
import { transcribeAudio } from './openaiTranscription';
import { reconstructSpeech } from './openaiReconstruction';
import { synthesizeSpeech } from './openaiTTS';
import { synthesizeWithClonedVoice } from './elevenLabs';
import { buildContext } from './contextInjection';
import { ReconstructionResult, ConfidenceTier, PatientProfile, FamilyMember, ConversationSession } from '../../types/models';
import { AIConstants } from '../../config/constants';
import * as Speech from 'expo-speech';
import { playFromArrayBuffer } from '../device/audioPlayback';

export interface PipelineResult {
  transcription: string;
  reconstruction: ReconstructionResult;
  confidenceTier: ConfidenceTier;
  action: 'speak' | 'showOptions' | 'confirm';
}

export async function processUtterance(
  audioUri: string,
  profile: PatientProfile | null,
  familyMembers: FamilyMember[],
  recentSessions: ConversationSession[],
): Promise<PipelineResult> {
  const current = captureOwner();
  // Step 1: Transcribe
  const transcription = await transcribeAudio(audioUri);

  if (!current()) throw new Error('Account changed');
  // Step 2: Build context
  const context = buildContext(profile, familyMembers, recentSessions);

  // Step 3: Reconstruct
  const reconstruction = await reconstructSpeech(transcription, context);

  // Step 4: Determine confidence tier and action
  const confidenceTier = getConfidenceTier(reconstruction.confidence);
  const action = getConfidenceAction(confidenceTier);

  return { transcription, reconstruction, confidenceTier, action };
}

function getConfidenceTier(confidence: number): ConfidenceTier {
  if (confidence >= AIConstants.highConfidenceThreshold) return ConfidenceTier.High;
  if (confidence >= AIConstants.mediumConfidenceThreshold) return ConfidenceTier.Medium;
  return ConfidenceTier.Low;
}

export function getConfidenceAction(tier: ConfidenceTier): 'speak' | 'showOptions' | 'confirm' {
  switch (tier) {
    case ConfidenceTier.High:
      return 'speak';
    case ConfidenceTier.Medium:
      return 'showOptions';
    case ConfidenceTier.Low:
      return 'confirm';
  }
}

export async function speakText(
  text: string,
  clonedVoiceId?: string,
  ttsVoice: string = 'nova',
): Promise<void> {
  const current = captureOwner();
  // Priority 1: ElevenLabs cloned voice
  if (clonedVoiceId) {
    try {
      const audioData = await synthesizeWithClonedVoice(text, clonedVoiceId);
      if (current()) await playFromArrayBuffer(audioData);
      return;
    } catch {
      // Fall through to OpenAI TTS
    }
  }

  if (!current()) return;
  // Priority 2: OpenAI TTS
  try {
    const audioData = await synthesizeSpeech(text, ttsVoice as any);
    if (current()) await playFromArrayBuffer(audioData);
    return;
  } catch {
    // Fall through to on-device TTS
  }

  if (!current()) return;
  // Priority 3: On-device TTS (expo-speech)
  return new Promise<void>((resolve, reject) => {
    Speech.speak(text, {
      language: 'en-US',
      rate: 0.9,
      onDone: resolve,
      onError: reject,
    });
  });
}

import { AIConstants } from '../../config/constants';
import { getOpenAIKey } from '../networking/apiKeyManager';

const APHASIA_SYSTEM_PROMPT = `You are transcribing speech from a person with aphasia or speech difficulties.
CRITICAL: Do NOT clean up, correct, or normalize their speech. Preserve exactly what they said, including:
- Word-finding pauses (transcribe as "...")
- Neologisms and made-up words (transcribe phonetically)
- Repeated words or syllables
- Incomplete sentences
- Phonemic paraphasias (sound substitutions)
- Semantic paraphasias (word substitutions)
The raw transcription will be used by a separate reconstruction system. Accuracy of the RAW speech is essential.`;

const TRANSCRIPTION_PROMPT = 'Transcribe the words as spoken, including repetitions and incomplete sentences. Do not interpret or assess the speaker.';

export async function transcribeAudio(audioUri: string, options?: { purpose: 'talk'; signal: AbortSignal }): Promise<string> {
  const apiKey = await getOpenAIKey();
  if (!apiKey) throw new Error('OpenAI API key not found');

  const formData = new FormData();

  formData.append('file', {
    uri: audioUri,
    type: 'audio/m4a',
    name: 'recording.m4a',
  } as any);
  formData.append('model', AIConstants.transcriptionModel);
  formData.append('prompt', options?.purpose === 'talk' ? TRANSCRIPTION_PROMPT : APHASIA_SYSTEM_PROMPT);

  const response = await fetch(`${AIConstants.openAIBaseURL}/audio/transcriptions`, {
    method: 'POST',
    signal: options?.signal,
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) throw new Error('Transcription failed');

  const data = await response.json();
  return typeof data.text === 'string' ? data.text.trim() : '';
}

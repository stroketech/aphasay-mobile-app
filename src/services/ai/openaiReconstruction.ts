import { AIConstants } from '../../config/constants';
import { getOpenAIKey } from '../networking/apiKeyManager';
import { ReconstructionResult } from '../../types/models';
import { jsonRequest } from '../networking/networkClient';

const RECONSTRUCTION_SYSTEM_PROMPT = `You are a speech-language pathology AI assistant specializing in aphasia communication.

Given a raw transcription from a person with aphasia, reconstruct what they most likely intended to say.

Respond in JSON with this exact structure:
{
  "primaryReconstruction": "The most likely intended message",
  "alternatives": ["Alternative interpretation 1", "Alternative interpretation 2"],
  "confidence": 0.85,
  "errorTypes": ["phonemic_paraphasia", "word_finding"],
  "contextTags": ["greeting", "request"]
}

Rules:
- confidence: 0.0 to 1.0 based on how certain you are
- alternatives: 1-3 other possible interpretations
- errorTypes: identify aphasia error patterns present
- contextTags: categorize the communication intent
- Keep reconstructions natural and conversational
- Prefer simpler, more common interpretations`;

export async function reconstructSpeech(
  transcription: string,
  context: string = '',
): Promise<ReconstructionResult> {
  const apiKey = await getOpenAIKey();
  if (!apiKey) throw new Error('OpenAI API key not found');

  const messages = [
    { role: 'system' as const, content: RECONSTRUCTION_SYSTEM_PROMPT },
    ...(context ? [{ role: 'system' as const, content: `Patient context: ${context}` }] : []),
    { role: 'user' as const, content: `Raw transcription: "${transcription}"` },
  ];

  const data = await jsonRequest<any>(`${AIConstants.openAIBaseURL}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}` },
    body: {
      model: AIConstants.reconstructionModel,
      messages,
      temperature: AIConstants.reconstructionTemperature,
      response_format: { type: 'json_object' },
    },
  });

  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('No reconstruction response');

  const parsed = JSON.parse(content);

  return {
    primaryReconstruction: parsed.primaryReconstruction || transcription,
    alternatives: parsed.alternatives || [],
    confidence: parsed.confidence || 0.5,
    errorTypes: parsed.errorTypes || [],
    contextTags: parsed.contextTags || [],
  };
}

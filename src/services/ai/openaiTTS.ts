import { AIConstants } from '../../config/constants';
import { getOpenAIKey } from '../networking/apiKeyManager';
import { dataRequest } from '../networking/networkClient';
import type { TTSVoice } from '../../config/constants';

export async function synthesizeSpeech(
  text: string,
  voice: TTSVoice = 'nova',
): Promise<ArrayBuffer> {
  const apiKey = await getOpenAIKey();
  if (!apiKey) throw new Error('OpenAI API key not found');

  return dataRequest(`${AIConstants.openAIBaseURL}/audio/speech`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: AIConstants.ttsModel,
      input: text,
      voice,
      response_format: 'mp3',
    }),
  });
}

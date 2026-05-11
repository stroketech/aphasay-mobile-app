import { AIConstants } from '../../config/constants';
import { getElevenLabsKey } from '../networking/apiKeyManager';
import { dataRequest, jsonRequest, multipartUpload } from '../networking/networkClient';

export async function synthesizeWithClonedVoice(
  text: string,
  voiceId: string,
): Promise<ArrayBuffer> {
  const apiKey = await getElevenLabsKey();
  if (!apiKey) throw new Error('ElevenLabs API key not found');

  return dataRequest(`${AIConstants.elevenLabsBaseURL}/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({
      text,
      model_id: AIConstants.elevenLabsModel,
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
      },
    }),
  });
}

export async function createVoiceClone(
  name: string,
  sampleUris: string[],
): Promise<string> {
  const apiKey = await getElevenLabsKey();
  if (!apiKey) throw new Error('ElevenLabs API key not found');

  const formData = new FormData();
  formData.append('name', name);

  for (let i = 0; i < sampleUris.length; i++) {
    formData.append('files', {
      uri: sampleUris[i],
      type: 'audio/m4a',
      name: `sample_${i}.m4a`,
    } as any);
  }

  const result = await multipartUpload(
    `${AIConstants.elevenLabsBaseURL}/voices/add`,
    formData,
    { 'xi-api-key': apiKey },
  );

  const data = JSON.parse(new TextDecoder().decode(result));
  return data.voice_id;
}

export async function getVoiceInfo(voiceId: string): Promise<{
  name: string;
  voiceId: string;
}> {
  const apiKey = await getElevenLabsKey();
  if (!apiKey) throw new Error('ElevenLabs API key not found');

  return jsonRequest(`${AIConstants.elevenLabsBaseURL}/voices/${voiceId}`, {
    headers: { 'xi-api-key': apiKey },
  });
}

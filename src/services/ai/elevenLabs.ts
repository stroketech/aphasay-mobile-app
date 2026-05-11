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

/** Translate ElevenLabs HTTP errors into something a human can act on. */
function explainElevenLabsError(rawMessage: string): string {
  // The message coming out of multipartUpload looks like:
  //   "Upload failed: HTTP 400: {\"detail\":{...}}"
  // Try to parse the JSON body out of that prefix.
  const jsonStart = rawMessage.indexOf('{');
  if (jsonStart === -1) return rawMessage;
  let parsed: any;
  try {
    parsed = JSON.parse(rawMessage.slice(jsonStart));
  } catch {
    return rawMessage;
  }
  const detail = parsed?.detail;
  const status: string | undefined =
    typeof detail === 'object' ? detail?.status : undefined;
  const message: string | undefined =
    typeof detail === 'object' ? detail?.message : typeof detail === 'string' ? detail : undefined;

  switch (status) {
    case 'can_not_use_instant_voice_cloning':
    case 'free_users_not_allowed':
    case 'voice_limit_reached':
      return (
        'Your ElevenLabs plan does not include Instant Voice Cloning. ' +
        'Upgrade to a Creator (or higher) plan to clone voices, then try again.'
      );
    case 'invalid_uid':
    case 'invalid_api_key':
      return 'ElevenLabs rejected the API key. Update it in Settings.';
    case 'quota_exceeded':
      return 'ElevenLabs quota exceeded for this account.';
    default:
      return message ?? rawMessage;
  }
}

export async function createVoiceClone(
  name: string,
  sampleUris: string[],
): Promise<string> {
  const apiKey = await getElevenLabsKey();
  if (!apiKey) throw new Error('ElevenLabs API key not found');

  if (sampleUris.length === 0) {
    throw new Error('At least one audio sample is required.');
  }

  const formData = new FormData();
  formData.append('name', name);
  // ElevenLabs IVC accepts an optional labels JSON. Including a minimal one
  // avoids the API occasionally 400ing on requests that omit it.
  formData.append('labels', '{"created_with":"AphaSay"}');

  for (let i = 0; i < sampleUris.length; i++) {
    formData.append('files', {
      uri: sampleUris[i],
      type: 'audio/m4a',
      name: `sample_${i}.m4a`,
    } as any);
  }

  try {
    const result = await multipartUpload(
      `${AIConstants.elevenLabsBaseURL}/voices/add`,
      formData,
      { 'xi-api-key': apiKey },
    );
    const data = JSON.parse(new TextDecoder().decode(result));
    if (!data?.voice_id) {
      throw new Error('ElevenLabs response missing voice_id.');
    }
    return data.voice_id;
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    throw new Error(explainElevenLabsError(raw));
  }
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

export interface ElevenLabsSubscription {
  tier: string;
  canCloneVoices: boolean;
  characterCount: number;
  characterLimit: number;
  voiceLimit: number;
  voiceUsed: number;
}

/**
 * Inspect the ElevenLabs subscription to determine whether the current
 * account can use Instant Voice Cloning (`can_use_instant_voice_cloning`).
 * Returns `null` if the call fails.
 */
export async function getElevenLabsSubscription(): Promise<ElevenLabsSubscription | null> {
  const apiKey = await getElevenLabsKey();
  if (!apiKey) return null;
  try {
    const data = await jsonRequest<any>(
      `${AIConstants.elevenLabsBaseURL}/user/subscription`,
      { headers: { 'xi-api-key': apiKey } },
    );
    return {
      tier: data?.tier ?? 'unknown',
      canCloneVoices: !!data?.can_use_instant_voice_cloning,
      characterCount: data?.character_count ?? 0,
      characterLimit: data?.character_limit ?? 0,
      voiceLimit: data?.voice_limit ?? 0,
      voiceUsed: data?.voice_count ?? 0,
    };
  } catch {
    return null;
  }
}

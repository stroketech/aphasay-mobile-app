import * as SecureStore from 'expo-secure-store';
import { supabase } from '../../config/supabase';

const OPENAI_KEY = 'openai_api_key';
const ELEVENLABS_KEY = 'elevenlabs_api_key';

const envOpenAIKey = process.env.EXPO_PUBLIC_OPENAI_KEY;
const envElevenLabsKey = process.env.EXPO_PUBLIC_ELEVENLABS_KEY;

export async function getOpenAIKey(): Promise<string | null> {
  const stored = await SecureStore.getItemAsync(OPENAI_KEY);
  if (stored) return stored;
  if (envOpenAIKey) {
    await SecureStore.setItemAsync(OPENAI_KEY, envOpenAIKey);
    return envOpenAIKey;
  }
  return null;
}

export async function getElevenLabsKey(): Promise<string | null> {
  const stored = await SecureStore.getItemAsync(ELEVENLABS_KEY);
  if (stored) return stored;
  if (envElevenLabsKey) {
    await SecureStore.setItemAsync(ELEVENLABS_KEY, envElevenLabsKey);
    return envElevenLabsKey;
  }
  return null;
}

export async function setOpenAIKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(OPENAI_KEY, key);
}

export async function setElevenLabsKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(ELEVENLABS_KEY, key);
}

export async function clearKeys(): Promise<void> {
  await SecureStore.deleteItemAsync(OPENAI_KEY);
  await SecureStore.deleteItemAsync(ELEVENLABS_KEY);
}

/**
 * Pre-seed SecureStore from EXPO_PUBLIC_* env vars when present. Safe to call
 * eagerly on app start — it only writes if SecureStore is currently empty,
 * so a key set later via the settings flow or backend fetch wins.
 */
export async function seedKeysFromEnv(): Promise<void> {
  if (envOpenAIKey) {
    const existing = await SecureStore.getItemAsync(OPENAI_KEY);
    if (!existing) await SecureStore.setItemAsync(OPENAI_KEY, envOpenAIKey);
  }
  if (envElevenLabsKey) {
    const existing = await SecureStore.getItemAsync(ELEVENLABS_KEY);
    if (!existing) await SecureStore.setItemAsync(ELEVENLABS_KEY, envElevenLabsKey);
  }
}

export async function fetchKeysFromBackend(): Promise<{ openai?: string; elevenlabs?: string }> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    throw new Error('Not authenticated');
  }

  const { data, error } = await supabase.functions.invoke('get-api-keys', {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });

  if (error) throw error;

  const result: { openai?: string; elevenlabs?: string } = {};

  if (data.openai) {
    result.openai = data.openai;
    await setOpenAIKey(data.openai);
  }
  if (data.elevenlabs) {
    result.elevenlabs = data.elevenlabs;
    await setElevenLabsKey(data.elevenlabs);
  }

  return result;
}

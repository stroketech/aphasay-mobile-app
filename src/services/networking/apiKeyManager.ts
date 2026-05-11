import * as SecureStore from 'expo-secure-store';
import { supabase } from '../../config/supabase';

const OPENAI_KEY = 'openai_api_key';
const ELEVENLABS_KEY = 'elevenlabs_api_key';

export async function getOpenAIKey(): Promise<string | null> {
  return SecureStore.getItemAsync(OPENAI_KEY);
}

export async function getElevenLabsKey(): Promise<string | null> {
  return SecureStore.getItemAsync(ELEVENLABS_KEY);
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

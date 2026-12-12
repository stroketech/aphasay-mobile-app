import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../../stores/useAuthStore';

const prefix = () => useAuthStore.getState().namespace;

const OPENAI_KEY = 'openai_api_key';
const ELEVENLABS_KEY = 'elevenlabs_api_key';

const envOpenAIKey = process.env.EXPO_PUBLIC_OPENAI_KEY;
const envElevenLabsKey = process.env.EXPO_PUBLIC_ELEVENLABS_KEY;

export async function getOpenAIKey(): Promise<string | null> {
  const scope = prefix();
  const stored = await SecureStore.getItemAsync(scope + OPENAI_KEY);
  if (scope !== prefix()) return null;
  if (scope || stored) return stored;
  if (envOpenAIKey) {
    await SecureStore.setItemAsync(OPENAI_KEY, envOpenAIKey);
    return envOpenAIKey;
  }
  return null;
}

export async function getElevenLabsKey(): Promise<string | null> {
  const scope = prefix();
  const stored = await SecureStore.getItemAsync(scope + ELEVENLABS_KEY);
  if (scope !== prefix()) return null;
  if (scope || stored) return stored;
  if (envElevenLabsKey) {
    await SecureStore.setItemAsync(ELEVENLABS_KEY, envElevenLabsKey);
    return envElevenLabsKey;
  }
  return null;
}

export async function setOpenAIKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(prefix() + OPENAI_KEY, key);
}

export async function setElevenLabsKey(key: string): Promise<void> {
  await SecureStore.setItemAsync(prefix() + ELEVENLABS_KEY, key);
}

export async function clearKeys(): Promise<void> {
  const scope = prefix();
  await SecureStore.deleteItemAsync(scope + OPENAI_KEY);
  await SecureStore.deleteItemAsync(scope + ELEVENLABS_KEY);
}

/**
 * Pre-seed SecureStore from EXPO_PUBLIC_* env vars when present. Safe to call
 * eagerly on app start — it only writes if SecureStore is currently empty,
 * so a key set later via the guest settings flow wins.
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

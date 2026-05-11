import AsyncStorage from '@react-native-async-storage/async-storage';

export const StorageKeys = {
  hasAcknowledgedDisclaimer: 'hasAcknowledgedDisclaimer',
  hasCompletedOnboarding: 'hasCompletedOnboarding',
  currentUserRole: 'currentUserRole',
  activeTab: 'activeTab',
  isComfortModeEnabled: 'isComfortModeEnabled',
  phraseFrequency: 'phraseFrequency',
  quickPhrases: 'quickPhrases',
  voiceCloneConfig: 'voiceCloneConfig',
  calibrationData: 'calibrationData',
  localSessions: 'localSessions',
  patientProfile: 'patientProfile',
  familyMembers: 'familyMembers',
} as const;

export async function getBoolean(key: string): Promise<boolean> {
  const value = await AsyncStorage.getItem(key);
  return value === 'true';
}

export async function getString(key: string): Promise<string | null> {
  return AsyncStorage.getItem(key);
}

export async function getObject<T>(key: string): Promise<T | null> {
  const value = await AsyncStorage.getItem(key);
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export async function setObject(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

// Zustand persist storage adapter (async — works with createJSONStorage)
export const zustandMMKVStorage = {
  getItem: async (name: string) => {
    const value = await AsyncStorage.getItem(name);
    return value ?? null;
  },
  setItem: async (name: string, value: string) => {
    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name: string) => {
    await AsyncStorage.removeItem(name);
  },
};

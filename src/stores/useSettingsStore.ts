import { privateStore } from './privateStore';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandMMKVStorage } from '../utils/mmkvStorage';
import { EmergencyContact } from '../types/models';

interface SettingsState {
  emergencyContact: EmergencyContact | null;

  setEmergencyContact: (contact: EmergencyContact) => void;
  clearEmergencyContact: () => void;
}

export const useSettingsStore = privateStore<SettingsState>((namespace) => create<SettingsState>()(
  persist(
    (set) => ({
      emergencyContact: null,

      setEmergencyContact: (contact) => set({ emergencyContact: contact }),
      clearEmergencyContact: () => set({ emergencyContact: null }),
    }),
    {
      name: namespace + 'settings-store',
      storage: createJSONStorage(() => zustandMMKVStorage),
    },
  ),
));

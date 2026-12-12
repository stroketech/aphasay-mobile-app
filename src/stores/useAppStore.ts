import { privateStore } from './privateStore';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandMMKVStorage } from '../utils/mmkvStorage';
import { AppTab, UserRole } from '../types/models';

interface AppState {
  hasAcknowledgedDisclaimer: boolean;
  hasCompletedOnboarding: boolean;
  currentUserRole: UserRole;
  activeTab: AppTab;
  isComfortModeEnabled: boolean;

  acknowledgeDisclaimer: () => void;
  completeOnboarding: () => void;
  setUserRole: (role: UserRole) => void;
  setActiveTab: (tab: AppTab) => void;
  toggleComfortMode: () => void;
  setComfortMode: (enabled: boolean) => void;
}

export const useAppStore = privateStore<AppState>((namespace) => create<AppState>()(
  persist(
    (set) => ({
      hasAcknowledgedDisclaimer: false,
      hasCompletedOnboarding: false,
      currentUserRole: UserRole.Patient,
      activeTab: AppTab.FASTCheck,
      isComfortModeEnabled: false,

      acknowledgeDisclaimer: () => set({ hasAcknowledgedDisclaimer: true }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      setUserRole: (role) => set({ currentUserRole: role }),
      setActiveTab: (tab) => set({ activeTab: tab }),
      toggleComfortMode: () => set((s) => ({ isComfortModeEnabled: !s.isComfortModeEnabled })),
      setComfortMode: (enabled) => set({ isComfortModeEnabled: enabled }),
    }),
    {
      name: namespace + 'app-store',
      storage: createJSONStorage(() => zustandMMKVStorage),
    },
  ),
));

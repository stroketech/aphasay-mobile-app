import { privateStore } from './privateStore';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandMMKVStorage } from '../utils/mmkvStorage';
import {
  PatientProfile,
  FamilyMember,
  VoiceCloneStatus,
  DailyRoutine,
  CommunicationPreferences,
} from '../types/models';
import { generateUUID } from '../utils/formatters';

interface ProfileState {
  profile: PatientProfile | null;
  familyMembers: FamilyMember[];
  isLoading: boolean;

  initializeProfile: (name: string) => void;
  updateProfile: (updates: Partial<PatientProfile>) => void;
  addFamilyMember: (name: string, relationship: string) => void;
  removeFamilyMember: (id: string) => void;
  updateFamilyMember: (id: string, updates: Partial<FamilyMember>) => void;
  setProfile: (profile: PatientProfile) => void;
  setFamilyMembers: (members: FamilyMember[]) => void;
  clearProfile: () => void;
}

const defaultDailyRoutine: DailyRoutine = {
  medications: [],
};

const defaultPreferences: CommunicationPreferences = {
  speechSpeed: 1.0,
  confidenceThreshold: 0.8,
};

export const useProfileStore = privateStore<ProfileState>((namespace) => create<ProfileState>()(
  persist(
    (set) => ({
      profile: null,
      familyMembers: [],
      isLoading: false,

      initializeProfile: (name) =>
        set({
          profile: {
            id: generateUUID(),
            name,
            dailyRoutine: defaultDailyRoutine,
            homeLayout: {},
            commonNeeds: [],
            communicationPreferences: defaultPreferences,
            voiceCloneStatus: VoiceCloneStatus.None,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),

      updateProfile: (updates) =>
        set((s) => ({
          profile: s.profile
            ? { ...s.profile, ...updates, updatedAt: new Date().toISOString() }
            : null,
        })),

      addFamilyMember: (name, relationship) =>
        set((s) => ({
          familyMembers: [
            ...s.familyMembers,
            {
              id: generateUUID(),
              patientId: s.profile?.id,
              name,
              relationship,
              createdAt: new Date().toISOString(),
            },
          ],
        })),

      removeFamilyMember: (id) =>
        set((s) => ({
          familyMembers: s.familyMembers.filter((m) => m.id !== id),
        })),

      updateFamilyMember: (id, updates) =>
        set((s) => ({
          familyMembers: s.familyMembers.map((m) =>
            m.id === id ? { ...m, ...updates } : m,
          ),
        })),

      setProfile: (profile) => set({ profile }),
      setFamilyMembers: (members) => set({ familyMembers: members }),
      clearProfile: () => set({ profile: null, familyMembers: [] }),
    }),
    {
      name: namespace + 'profile-store',
      storage: createJSONStorage(() => zustandMMKVStorage),
    },
  ),
));

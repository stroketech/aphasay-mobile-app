import { privateStore } from './privateStore';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandMMKVStorage } from '../utils/mmkvStorage';
import { ConversationSession } from '../types/models';

interface SessionState {
  sessions: ConversationSession[];
  isLoading: boolean;

  addSession: (session: ConversationSession) => void;
  setSessions: (sessions: ConversationSession[]) => void;
  updateSession: (id: string, updates: Partial<ConversationSession>) => void;
  clearSessions: () => void;
  getRecentSessions: (days?: number) => ConversationSession[];
}

export const useSessionStore = privateStore<SessionState>((namespace) => create<SessionState>()(
  persist(
    (set, get) => ({
      sessions: [],
      isLoading: false,

      addSession: (session) =>
        set((s) => ({
          sessions: [session, ...s.sessions],
        })),

      setSessions: (sessions) => set({ sessions }),

      updateSession: (id, updates) =>
        set((s) => ({
          sessions: s.sessions.map((sess) =>
            sess.id === id ? { ...sess, ...updates } : sess,
          ),
        })),

      clearSessions: () => set({ sessions: [] }),

      getRecentSessions: (days = 7) => {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        return get().sessions.filter(
          (s) => new Date(s.timestamp) >= cutoff,
        );
      },
    }),
    {
      name: namespace + 'session-store',
      storage: createJSONStorage(() => zustandMMKVStorage),
    },
  ),
));

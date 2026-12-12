import { create } from 'zustand';
import { createIdentityClient, projectRef } from '../config/supabase';

interface AuthState {
  currentUser: { id: string; email?: string } | null;
  namespace: string;
  isLoading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  cancel: () => void;
  verify: () => Promise<void>;
}

type Client = ReturnType<typeof createIdentityClient>;
const revoke = (client: Client) => {
  // Never end another app's sessions. Offline logout still drops our reference.
  void client.signOut({ scope: 'local' }).catch(() => {});
};

export function createAuthStore(makeClient = createIdentityClient, project = projectRef) {
  let generation = 0;
  let active: { client: Client; token: string; deadline: number } | undefined;
  let expiry: ReturnType<typeof setTimeout> | undefined;
  const guest = { currentUser: null, namespace: '', isLoading: false, error: null };

  return create<AuthState>()((set, get) => ({
    ...guest,
    cancel() {
      if (active) return;
      generation++;
      set(guest);
    },
    signOut() {
      generation++;
      clearTimeout(expiry);
      const previous = active;
      active = undefined;
      set(guest);
      if (previous) revoke(previous.client);
    },
    async verify() {
      const account = active;
      if (!account) return;
      try {
        if (Date.now() >= account.deadline) throw new Error();
        const { data, error } = await account.client.getUser(account.token);
        if (error || !data.user || data.user.id !== get().currentUser?.id ||
            data.user.is_anonymous || Date.now() >= account.deadline) throw new Error();
      } catch {
        if (active === account) get().signOut();
      }
    },
    async signIn(email, password) {
      if (get().isLoading || active) return;
      const attempt = ++generation;
      const acceptUntil = Date.now() + 30000;
      set({ isLoading: true, error: null });
      let client: Client | undefined;
      try {
        client = makeClient();
        const { data, error } = await client.signInWithPassword({
          email: email.trim(), password,
        });
        const session = data.session;
        if (error || !session?.access_token || !session.expires_at ||
            attempt !== generation || Date.now() >= acceptUntil) {
          throw new Error();
        }
        const verified = await client.getUser(session.access_token);
        const user = verified.data.user;
        const deadline = Math.min(session.expires_at * 1000, Date.now() + 3600000);
        if (attempt !== generation || Date.now() >= acceptUntil || verified.error || !user || user.is_anonymous ||
            !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(user.id) ||
            user.id !== session.user.id || user.id !== data.user?.id ||
            !Number.isFinite(deadline) || deadline <= Date.now()) throw new Error();

        active = { client, token: session.access_token, deadline };
        expiry = setTimeout(() => {
          if (attempt === generation) get().signOut();
        }, deadline - Date.now());
        set({
          currentUser: { id: user.id, email: user.email },
          namespace: 'aphasay.' + project + '.' + user.id + '.',
          isLoading: false,
        });
      } catch {
        if (client) revoke(client);
        if (attempt === generation) {
          set({ ...guest, error: 'Could not sign in. Check your connection and sign-in details.' });
        }
      }
    },
  }));
}

export const useAuthStore = createAuthStore();

// A round trip through guest mode also invalidates outstanding voice work.
let revision = 0;
useAuthStore.subscribe((next, last) => {
  if (next.namespace !== last.namespace) revision++;
});

export function captureOwner() {
  const atStart = revision;
  return () => atStart === revision;
}

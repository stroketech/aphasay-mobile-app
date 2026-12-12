import 'react-native-url-polyfill/auto';
import { AuthClient } from '@supabase/supabase-js';

// Set only in a reviewed AphaSay build targeting the same project as HealStroke.
// Require a publishable key, never a secret or service role JWT.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
export const identityEnabled =
  process.env.EXPO_PUBLIC_APHASAY_IDENTITY === 'true' &&
  /^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) &&
  /^sb_publishable_[a-zA-Z0-9_-]+$/.test(key);

export function createIdentityClient() {
  if (!identityEnabled) throw new Error('Sign-in unavailable');
  return new AuthClient({
    url: url + '/auth/v1',
    headers: { apikey: key, Authorization: 'Bearer ' + key },
    storageKey: 'aphasay-identity',
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
    fetch: async (input, init) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        return await fetch(input, { ...init, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
    },
  });
}

export const projectRef = url.split('.')[0].slice(8);

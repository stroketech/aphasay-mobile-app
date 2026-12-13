import { useState, useRef, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { ordered } from './board';
import { defaults, parseOptions, preferenceKey, Preferences } from './boardPreferences';

export function useBoardPreferences(boardKey: string) {
  const key = preferenceKey(boardKey);
  const [choices, setChoices] = useState<Preferences>({ ...defaults, offlineOnly: true });
  const [state, setState] = useState<
    'loading' | 'ready' | 'saving' | 'saved' | 'failed' | 'unavailable'
  >('loading');
  const [attempt, retry] = useState(0);
  const saving = useRef(false);
  useEffect(() => {
    let live = true;
    ordered(() => SecureStore.getItemAsync(key))
      .then(parseOptions)
      .then((options) => {
        if (live) {
          setChoices(options);
          setState('ready');
        }
      })
      .catch(() => {
        if (live) setState('unavailable');
      });
    return () => {
      live = false;
    };
  }, [key, attempt]);

  function update(values: Partial<Preferences>) {
    if (saving.current || state === 'loading') return;
    setChoices((current) => ({ ...current, ...values }));
    if (state !== 'unavailable') setState('ready');
  }
  async function remember() {
    if (saving.current || state === 'loading' || state === 'unavailable') return;
    saving.current = true;
    setState('saving');
    try {
      const raw = JSON.stringify(parseOptions(JSON.stringify(choices)));
      await ordered(() =>
        SecureStore.setItemAsync(key, raw, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
      );
      setState('saved');
    } catch {
      setState('failed');
    } finally {
      saving.current = false;
    }
  }
  return {
    choices,
    state,
    update,
    remember,
    locked: state === 'loading' || state === 'saving',
    reload() {
      setState('loading');
      retry((n) => n + 1);
    },
    reset() {
      update(defaults);
    },
  };
}

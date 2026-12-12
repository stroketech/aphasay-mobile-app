import React, { useEffect, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';
import { useProfileStore } from '../stores/useProfileStore';
import { checkpointQueue, encode, restore } from './checkpoint';
import { deck } from './deck';
import { Practice, Button } from './Practice';
import { begin, type Session } from './runtime';
import { Text, ScrollView } from 'react-native';

const options = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
const vault = checkpointQueue({
  read: (key) => SecureStore.getItemAsync(key, options),
  write: (key, value) => SecureStore.setItemAsync(key, value, options),
  clear: (key) => SecureStore.deleteItemAsync(key, options),
});
const hash = (text: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
type Slot = { save: (value: string | null) => Promise<void>; digest: string };
export function LanguagePracticeScreen() {
  const focused = useIsFocused();
  const profile = useProfileStore((s) => s.profile?.id);
  const account = useAuthStore((s) => s.currentUser?.id);
  const loading = useAuthStore((s) => s.isLoading);
  const setup = useAppStore((s) => s.hasCompletedOnboarding);
  const scope =
    setup && profile && !loading
      ? JSON.stringify(['aphasay-practice', account ?? null, profile])
      : null;
  if (loading)
    return <Text accessibilityRole="alert">Checking your profile…</Text>;
  return __DEV__ ? (
    <PrivateVisit key={scope ?? 'guest'} scope={scope} focused={focused} />
  ) : null;
}

function PrivateVisit({
  scope,
  focused,
}: {
  scope: string | null;
  focused: boolean;
}) {
  const [slot, setSlot] = useState<Slot>();
  const [saved, setSaved] = useState<Session>();
  const [mode, setMode] = useState<
    'loading' | 'choose' | 'error' | 'temporary' | 'private'
  >(scope ? 'loading' : 'temporary');
  const [confirm, setConfirm] = useState(false);
  const [retry, reload] = useState(0);
  useEffect(() => {
    if (!scope) return;
    let live = true;
    async function load() {
      const key = 'aphasay.practice.' + (await hash(scope!));
      const digest = await hash(JSON.stringify(deck));
      if (!live) return;
      const { raw, save } = await vault.open(key);
      if (!live) return;
      setSlot({ save, digest });
      const prior = raw === null ? undefined : restore(deck, digest, raw);
      if (live) {
        setSaved(prior);
        setMode('choose');
      }
    }
    load().catch(() => {
      if (live) setMode('error');
    });
    return () => {
      live = false;
    };
  }, [scope, retry]);
  function refresh() {
    setSlot(undefined);
    setSaved(undefined);
    setConfirm(false);
    setMode('loading');
    reload((n) => n + 1);
  }
  if (confirm && slot)
    return (
      <ScrollView
        contentContainerStyle={{ padding: 24, gap: 16, paddingBottom: 150 }}
      >
        <Text
          style={{ fontSize: 26, fontWeight: '700' }}
          accessibilityRole="header"
        >
          Delete this saved session?
        </Text>
        <Text style={{ fontSize: 19 }}>
          Your place and results for this session will be removed from this
          device.
        </Text>
        <Button
          label="Keep saved practice"
          primary
          press={() => setConfirm(false)}
        />
        <Button
          label="Delete this session"
          press={() => {
            setConfirm(false);
            setMode('loading');
            slot.save(null).then(refresh, () => {
              setSlot(undefined);
              setMode('error');
            });
          }}
        />
      </ScrollView>
    );
  if (mode === 'private' && slot)
    return (
      <Practice
        focused={focused}
        initial={saved ?? begin()}
        onReload={refresh}
        persist={(state) =>
          slot.save(state ? encode(deck, state, slot.digest) : null)
        }
      />
    );
  if (mode === 'temporary') return <Practice focused={focused} />;
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, gap: 18, paddingBottom: 140 }}
    >
      <Text
        accessibilityRole="header"
        style={{ fontSize: 26, fontWeight: '700' }}
      >
        Private practice
      </Text>
      {mode === 'loading' ? (
        <Text>Checking this device…</Text>
      ) : (
        <>
          {mode === 'error' ? (
            <>
              <Text accessibilityRole="alert">
                Could not read or change this save. Try again or practice
                without saving.
              </Text>
              <Button label="Try again" press={refresh} />
            </>
          ) : (
            <>
              <Text style={{ fontSize: 19 }}>
                Save your place and practice results in secure storage on this
                device. Anyone using this profile can resume. Finishing or
                clearing removes the save.
              </Text>
              {saved && (
                <Text style={{ fontSize: 19, fontWeight: '600' }}>
                  Resume at activity {saved.attempts.length + 1} of{' '}
                  {deck.items.length} ·{' '}
                  {deck.items[saved.attempts.length].title}
                </Text>
              )}
              <Button
                primary
                label={
                  saved
                    ? 'Resume saved practice'
                    : 'Start with private autosave'
                }
                press={() => setMode('private')}
              />
            </>
          )}
          <Button
            label="Practice without saving"
            press={() => setMode('temporary')}
          />
          {slot && (saved || mode === 'error') && (
            <Button
              label="Delete saved practice"
              press={() => setConfirm(true)}
            />
          )}
        </>
      )}
    </ScrollView>
  );
}

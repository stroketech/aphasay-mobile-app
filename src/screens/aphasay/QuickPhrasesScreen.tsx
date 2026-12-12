import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import * as SecureStore from 'expo-secure-store';
import { useAuthStore } from '../../stores/useAuthStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { useAppStore } from '../../stores/useAppStore';
import {
  Board,
  Card,
  Group,
  Phrase,
  Status,
  categories,
  decode,
  empty,
  ordered,
  player,
  remove,
  toggle,
  visible,
} from './board';

export function QuickPhrasesScreen() {
  const user = useAuthStore((s) => s.currentUser?.id);
  const profile = useProfileStore((s) => s.profile?.id);
  const comfort = useAppStore((s) => s.isComfortModeEnabled);
  const storageKey = 'board.v1.' + (user ?? 'guest') + '.' + (profile ?? 'local');
  return <CommunicationBoard key={storageKey} storageKey={storageKey} comfort={comfort} />;
}

const blue = '#1453A5';
const ink = '#122E50';
const colors: Record<Group, string> = {
  Needs: '#DCF0FF',
  Pain: '#FFE4DD',
  Emotions: '#F4E6FF',
  People: '#D7F5EA',
  Places: '#E2ECFF',
  Activities: '#FFF1CC',
  Greetings: '#DAF4F8',
  Emergency: '#FFDADB',
};

function Button({
  label,
  action,
  selected,
  disabled = false,
  primary = false,
  wide = false,
}: {
  label: string;
  action: () => void;
  selected?: boolean;
  disabled?: boolean;
  primary?: boolean;
  wide?: boolean;
}) {
  const dark = primary || selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => [
        styles.button,
        wide && { flexGrow: 1 },
        dark && { backgroundColor: blue, borderColor: blue },
        { opacity: disabled ? 0.5 : pressed ? 0.65 : 1 },
      ]}
    >
      <Text style={[styles.label, { color: dark ? 'white' : ink }]}>{label}</Text>
    </Pressable>
  );
}

export function CommunicationBoard({
  storageKey,
  comfort,
}: {
  storageKey: string;
  comfort: boolean;
}) {
  const [board, setBoard] = useState<Board>(empty);
  const [group, setGroup] = useState<Group | 'Favorites'>('Needs');
  const [selected, setSelected] = useState<Card>();
  const [draft, setDraft] = useState<Phrase>();
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const [status, setStatus] = useState<Status>('idle');
  const voice = useMemo(() => player(Speech, setStatus), []);
  const { width, fontScale, height } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  const sticky = height / fontScale > 600 && (selected?.text.length ?? 0) < 60;
  const columns = width / fontScale < 350 ? 1 : width / fontScale >= 650 ? 3 : 2;
  const bg = comfort ? '#FBF7EC' : '#F5F8FC';
  const starred = !!selected && board.stars.includes(selected.id);
  const cards = visible(board, group);

  useEffect(() => {
    let live = true;
    ordered(() => SecureStore.getItemAsync(storageKey))
      .then(decode)
      .then((value) => {
        if (live) {
          setBoard(value);
          setReady(true);
        }
      })
      .catch(() => {
        if (live) setError('Saved phrases unavailable. Reopen the board to try again.');
      });
    return () => {
      live = false;
    };
  }, [storageKey]);
  useFocusEffect(
    useCallback(() => {
      const sub = AppState.addEventListener('change', (state) => {
        if (state !== 'active') voice.stop();
      });
      return () => {
        sub.remove();
        voice.stop();
      };
    }, [voice]),
  );

  async function save(next: Board, done: () => void) {
    if (!ready || busy.current) return;
    const raw = JSON.stringify(next);
    // Keep a single atomic value below older Keychain payload limits.
    if (encodeURIComponent(raw).replace(/%../g, 'x').length > 2000) {
      setError('Board full. Shorten a phrase or remove an item first.');
      return;
    }
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      await ordered(() =>
        SecureStore.setItemAsync(storageKey, raw, {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }),
      );
      setBoard(next);
      done();
    } catch {
      setError('Could not save on this device. Try again.');
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  function edit(phrase: Phrase) {
    voice.stop();
    setConfirm(false);
    setError('');
    setDraft(phrase);
  }
  const warning = error ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {error}
    </Text>
  ) : null;
  if (draft) {
    const existing = board.custom.some((p) => p.id === draft.id);
    const phrase = { ...draft, text: draft.text.trim() };
    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>
            {existing ? 'Edit phrase' : 'Add a phrase'}
          </Text>
          <Text style={styles.note}>
            Saved on this device. Anyone using this profile can see it.
          </Text>
          <TextInput
            accessibilityLabel="Phrase"
            style={styles.input}
            value={draft.text}
            onChangeText={(text) => setDraft({ ...draft, text })}
            multiline
            maxLength={120}
            editable={!saving}
            placeholder="Type a short message"
            placeholderTextColor="#52657A"
          />
          <Text style={styles.label}>Choose a category</Text>
          <View style={styles.row}>
            {categories.map((g) => (
              <Button
                key={g}
                label={g}
                disabled={saving}
                selected={g === draft.group}
                action={() => setDraft({ ...draft, group: g })}
              />
            ))}
          </View>
          {warning}
          <View style={styles.row}>
            <Button
              wide
              label="Cancel"
              disabled={saving}
              action={() => {
                setDraft(undefined);
                setError('');
              }}
            />
            <Button
              wide
              primary
              label="Save phrase"
              disabled={saving || !phrase.text}
              action={() => {
                const custom = existing
                  ? board.custom.map((p) => (p.id === phrase.id ? phrase : p))
                  : [phrase, ...board.custom];
                void save({ ...board, custom }, () => {
                  setDraft(undefined);
                  setGroup(phrase.group);
                  setSelected(phrase);
                });
              }}
            />
          </View>
          {existing && (
            <Button
              label={confirm ? 'Confirm delete' : 'Delete phrase'}
              disabled={saving}
              action={() => {
                if (!confirm) {
                  setConfirm(true);
                  return;
                }
                void save(remove(board, draft.id), () => {
                  setDraft(undefined);
                  setSelected(undefined);
                });
              }}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }
  const playing = status === 'playing';
  const panel = (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.title}>{selected?.text ?? 'Choose a message'}</Text>
      {selected ? (
        <View style={styles.row}>
          <Button
            wide
            primary
            label={playing ? 'Stop' : 'Speak'}
            action={() => (playing ? voice.stop() : void voice.play(selected.text))}
          />
          <Button
            wide
            label={starred ? '★ Saved' : '☆ Favorite'}
            selected={starred}
            disabled={!ready || saving}
            action={() => void save(toggle(board, selected.id), () => {})}
          />
          {!selected.symbol && (
            <Button label="Edit" disabled={saving} action={() => edit(selected)} />
          )}
          <Button
            label="Clear"
            action={() => {
              voice.stop();
              setSelected(undefined);
            }}
          />
        </View>
      ) : (
        <Text style={styles.note}>
          Tap a card to show it here. Tap Speak to use your device voice.
        </Text>
      )}
      {selected && status === 'failed' && (
        <Text accessibilityRole="alert" style={styles.error}>
          Speech unavailable. Show this message or check your English voice.
        </Text>
      )}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        stickyHeaderIndices={sticky ? [0] : undefined}
      >
        <View style={{ backgroundColor: bg, paddingVertical: 6 }}>{panel}</View>
        {warning}
        <View style={styles.row}>
          {(['Favorites', ...categories] as const).map((g) => (
            <Button
              key={g}
              wide
              label={g === 'Favorites' ? '★ Favorites' : g}
              selected={g === group}
              action={() => {
                voice.stop();
                setStatus('idle');
                setSelected(undefined);
                setGroup(g);
              }}
            />
          ))}
        </View>
        <View style={[styles.row, { justifyContent: 'space-between', alignItems: 'center' }]}>
          <Text accessibilityRole="header" style={styles.title}>
            {group}
          </Text>
          <Button
            label="+ Add phrase"
            disabled={!ready || saving}
            action={() =>
              edit({
                id: 'u' + Date.now(),
                text: '',
                group: group === 'Favorites' ? 'Needs' : group,
              })
            }
          />
        </View>
        {group === 'Emergency' && (
          <Text style={styles.error}>Speak only reads the words. It does not call for help.</Text>
        )}
        {!cards.length && (
          <Text style={styles.note}>
            Choose a card in another category and tap ☆ Favorite to keep it here.
          </Text>
        )}
        <View style={styles.row}>
          {cards.map((card) => (
            <Pressable
              key={card.id}
              accessibilityRole="button"
              accessibilityLabel={card.text}
              accessibilityState={{ selected: selected?.id === card.id }}
              onPress={() => {
                voice.stop();
                setStatus('idle');
                setSelected(card);
                if (!sticky || card.text.length >= 60)
                  scroll.current?.scrollTo({ y: 0, animated: false });
              }}
              style={({ pressed }) => [
                styles.tile,
                {
                  width: columns === 1 ? '100%' : columns === 2 ? '48%' : '31%',
                  backgroundColor: colors[card.group],
                  borderColor: selected?.id === card.id ? blue : 'transparent',
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
            >
              <Text style={{ fontSize: 32 }}>{card.symbol ?? '💬'}</Text>
              <Text style={styles.phrase}>{card.text}</Text>
              {board.stars.includes(card.id) && <Text style={styles.star}>★</Text>}
            </Pressable>
          ))}
        </View>
        <Text style={styles.note}>
          Speak uses your device’s English speech engine. For offline use, install an offline
          English voice. Your device may use a network voice otherwise.
        </Text>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 148, gap: 14 },
  panel: {
    backgroundColor: 'white',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD9E9',
    padding: 15,
    gap: 10,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  button: {
    borderWidth: 1,
    borderColor: '#B6C8DE',
    borderRadius: 14,
    backgroundColor: 'white',
    minHeight: 50,
    minWidth: 50,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  title: { fontSize: 24, fontWeight: '700', color: ink },
  label: { fontSize: 16, fontWeight: '600', textAlign: 'center', color: ink },
  note: { fontSize: 16, color: '#425971', lineHeight: 23 },
  error: { fontSize: 17, color: '#992D15', fontWeight: '600' },
  input: {
    minHeight: 100,
    fontSize: 21,
    color: ink,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: blue,
    padding: 14,
    borderRadius: 14,
  },
  tile: {
    minHeight: 116,
    borderRadius: 18,
    borderWidth: 3,
    padding: 10,
    gap: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  phrase: { fontSize: 20, fontWeight: '700', color: ink, textAlign: 'center' },
  star: { position: 'absolute', top: 5, right: 8, fontSize: 20, color: '#865000' },
});

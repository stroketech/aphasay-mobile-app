import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import * as Speech from 'expo-speech';
import { createAudioPlayer } from 'expo-audio';
import { useAuthStore } from '../../stores/useAuthStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { useAppStore } from '../../stores/useAppStore';
import {
  Board,
  Card,
  Filter,
  Phrase,
  columns,
  commitBoard,
  decode,
  draftId,
  empty,
  filters,
  ordered,
  player,
  promote,
  recordingFor,
  search,
  toggle,
  visible,
} from './board';
import { Button, Contrast, Heading, green, ink, marks, palette, s } from './BoardControls';
import { BoardEditor } from './BoardEditor';
import { useBoardPreferences } from './useBoardPreferences';
import { clips } from './boardAudio/clips';
import { clipPlayer } from './boardPlayback';

export function QuickPhrasesScreen() {
  const user = useAuthStore((s) => s.currentUser?.id);
  const profile = useProfileStore((s) => s.profile?.id);
  const comfort = useAppStore((s) => s.isComfortModeEnabled);
  const storageKey = 'board.v1.' + (user ?? 'guest') + '.' + (profile ?? 'local');
  return <CommunicationBoard key={storageKey} storageKey={storageKey} comfort={comfort} />;
}
type Panel = 'topics' | 'options' | 'card' | 'display' | 'editor';
type AudioState = 'idle' | 'playing' | 'failed' | 'finished' | 'interrupted';
export function CommunicationBoard({
  storageKey,
  comfort,
}: {
  storageKey: string;
  comfort: boolean;
}) {
  const [board, setBoard] = useState<Board>(empty);
  const [filter, setFilter] = useState<Filter>('Needs');
  const [query, setQuery] = useState('');
  const [finding, find] = useState(false);
  const [panel, open] = useState<Panel>();
  const [selected, select] = useState<Card>();
  const [draft, edit] = useState<Phrase>();
  const [error, warn] = useState('');
  const [notice, inform] = useState('');
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, reload] = useState(0);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const options = useBoardPreferences(storageKey);
  const { large, simple, contrast, slow, symbols, offlineOnly } = options.choices;
  const [undo, setUndo] = useState<Board>();
  const [consent, request] = useState(false);
  const [audio, report] = useState<AudioState>('idle');
  const [focus, highlight] = useState('');
  const device = useMemo(() => player(Speech, report), []);
  const local = useMemo(
    () => clipPlayer((id) => createAudioPlayer(id, { updateInterval: 100 }), report),
    [],
  );
  const stop = useCallback(() => {
    device.stop();
    local.stop();
    report('idle');
    request(false);
  }, [local, device]);
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const grid = columns(width - insets.left - insets.right, fontScale, large);
  const size = Math.floor(
    (Math.min(width, 960) - insets.left - insets.right - 32 - 9 * (grid - 1)) / grid,
  );
  const bg = contrast ? '#FFFFFF' : comfort ? '#FBF7EC' : '#F3F7F8';
  const list = useRef<ScrollView>(null);
  const modal = useRef<ScrollView>(null);
  const ready = load === 'ready';
  const playing = audio === 'playing';
  const personal = !!selected && !selected.symbol;
  const recording = selected && recordingFor(selected);
  const voiceAllowed =
    !offlineOnly && options.state !== 'unavailable' && options.state !== 'loading';
  const starred = !!selected && board.stars.includes(selected.id);
  const cards = search(board, filter, query);
  const read = useCallback(() => SecureStore.getItemAsync(storageKey), [storageKey]);
  useEffect(() => {
    let live = true;
    setLoad('loading');
    ordered(read)
      .then(decode)
      .then((value) => {
        if (live) {
          setBoard(value);
          setLoad('ready');
          warn('');
        }
      })
      .catch(() => {
        if (live) setLoad('error');
      });
    return () => {
      live = false;
    };
  }, [read, retry]);
  useFocusEffect(
    useCallback(() => {
      const sub = AppState.addEventListener('change', (state) => {
        if (state !== 'active') stop();
      });
      return () => {
        sub.remove();
        stop();
      };
    }, [stop]),
  );
  useEffect(() => {
    modal.current?.scrollTo({ y: 0, animated: false });
  }, [panel]);
  function show(next?: Panel) {
    stop();
    warn('');
    inform('');
    open(next);
  }
  function close() {
    if (busy.current) return;
    if (panel === 'editor') {
      editorBack.current?.();
      return;
    }
    if (panel === 'display') {
      show('card');
      return;
    }
    show();
    edit(undefined);
    select(undefined);
  }
  const editorBack = useRef<(() => void) | undefined>(undefined);
  function choose(next: Filter) {
    setFilter(next);
    find(false);
    setQuery('');
    select(undefined);
    show();
    list.current?.scrollTo({ y: 0, animated: false });
  }
  async function save(next: Board, done: () => void) {
    if (!ready || busy.current) return;
    busy.current = true;
    setSaving(true);
    warn('');
    inform('');
    try {
      await commitBoard(
        read,
        (raw) =>
          SecureStore.setItemAsync(storageKey, raw, {
            keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          }),
        board,
        next,
      );
      setUndo(undefined);
      setBoard(next);
      done();
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      warn(
        code === 'full'
          ? 'Board full. Remove an item first.'
          : code === 'stale'
            ? 'The board changed. Reopen it before editing.'
            : 'Save failed. Your changes are still here. Try again.',
      );
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  function startEdit(card?: Phrase) {
    const group =
      filter === 'My cards' || filter === 'Favorites' || filter === 'All' ? 'Needs' : filter;
    edit(card ?? { group, text: '', id: draftId(board) });
    show('editor');
  }
  function speak() {
    if (!selected) return;
    if (playing) {
      stop();
      return;
    }
    if (recording) local.play(clips[recording], slow);
    else if (voiceAllowed) request(true);
  }
  const status = error ? (
    <Text style={s.error} accessibilityRole="alert">
      {error}
    </Text>
  ) : notice ? (
    <Text style={s.note} accessibilityLiveRegion="polite">
      {notice}
    </Text>
  ) : null;
  const padded = {
    paddingBottom: insets.bottom + 24,
    paddingLeft: 16 + insets.left,
    paddingRight: 16 + insets.right,
  };
  const customVisible = filter === 'My cards' || filter === 'Favorites';
  const shortcuts: Filter[] = simple
    ? ['Needs', 'Favorites', 'Emergency']
    : ['Needs', 'Pain', 'Favorites', 'Emergency'];
  return (
    <Contrast.Provider value={contrast}>
      <View style={{ flex: 1, backgroundColor: bg }}>
        <ScrollView
          accessibilityElementsHidden={!!panel}
          importantForAccessibility={panel ? 'no-hide-descendants' : 'auto'}
          ref={list}
          contentContainerStyle={[s.page, padded]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={s.row}>
            <Button label="Categories" spoken="All categories" onPress={() => show('topics')} />
            <Button
              label={finding ? 'Close search' : 'Search'}
              onPress={() => {
                find(!finding);
                setQuery('');
              }}
            />
            <Button label="Options" onPress={() => show('options')} />
          </View>
          {finding ? (
            <View style={s.box}>
              <Text style={s.label}>Search {filter === 'All' ? 'all cards' : filter}</Text>
              <TextInput
                accessibilityLabel="Search phrases"
                autoFocus
                placeholder="Enter a word"
                autoCorrect={false}
                spellCheck={false}
                autoComplete="off"
                placeholderTextColor="#475D6C"
                style={s.input}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
                maxLength={120}
              />
              <View style={s.row}>
                <Button
                  label="All cards"
                  selected={filter === 'All'}
                  onPress={() => setFilter('All')}
                />
                <Button label="Clear search" disabled={!query} onPress={() => setQuery('')} />
              </View>
            </View>
          ) : (
            <View style={s.row}>
              {shortcuts.map((g) => (
                <Button
                  key={g}
                  label={g}
                  danger={g === 'Emergency'}
                  selected={filter === g}
                  onPress={() => choose(g)}
                />
              ))}
            </View>
          )}
          {load === 'error' ? (
            <View style={s.box}>
              <Text style={s.error} accessibilityRole="alert">
                Saved cards are unavailable. Built-in cards still work.
              </Text>
              <Button label="Retry loading" onPress={() => reload((v) => v + 1)} />
            </View>
          ) : load === 'loading' ? (
            <Text style={s.note}>Opening saved cards…</Text>
          ) : null}
          {!panel && status}
          {undo && (
            <View style={s.row}>
              <Button
                label="Undo deletion"
                disabled={saving}
                onPress={() => void save(undo, () => inform('Card restored.'))}
              />
              <Button
                label="Dismiss"
                disabled={saving}
                onPress={() => {
                  setUndo(undefined);
                  inform('');
                }}
              />
            </View>
          )}
          <View style={[s.row, { alignItems: 'center', justifyContent: 'space-between' }]}>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={s.title}>
              {filter} · {cards.length}
            </Text>
            <Button
              label="+ New card"
              spoken="Add a card"
              wide={false}
              disabled={!ready}
              onPress={() => startEdit()}
            />
          </View>
          {filter === 'Emergency' ? (
            <Text style={s.error}>These cards only speak. They do not make calls.</Text>
          ) : (
            !simple && <Text style={s.note}>Tap a card to show it. Choose Speak for sound.</Text>
          )}
          {cards.length === 0 ? (
            <View style={s.box}>
              <Text style={s.label} accessibilityLiveRegion="polite">
                {query
                  ? 'No matching cards'
                  : filter === 'Favorites'
                    ? 'No favorites yet'
                    : 'No personal cards yet'}
              </Text>
              <Text style={s.note}>
                {query
                  ? 'Try fewer words or search all cards.'
                  : filter === 'Favorites'
                    ? 'Open any card and choose Add to favorites.'
                    : 'Choose New card to save your own words.'}
              </Text>
              <Button label="Browse all cards" onPress={() => choose('All')} />
            </View>
          ) : null}
          <View style={s.row}>
            {cards.map((card) => {
              const favorite = board.stars.includes(card.id);
              return (
                <Pressable
                  key={card.id}
                  accessibilityRole="button"
                  accessibilityLabel={[
                    card.text,
                    customVisible || filter === 'All' ? card.group : '',
                    favorite ? 'Favorite' : '',
                    !card.symbol ? 'Personal card' : '',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  accessibilityHint="Shows this message without playing audio"
                  onFocus={() => highlight(card.id)}
                  onBlur={() => highlight('')}
                  onPress={() => {
                    select(card);
                    show('card');
                  }}
                  style={({ pressed }) => [
                    s.tile,
                    {
                      width: size,
                      maxWidth: '100%',
                      minHeight: large ? 148 : 124,
                      backgroundColor: contrast ? 'white' : palette[card.group],
                      borderColor: focus === card.id ? green : contrast ? 'black' : '#A3BDBB',
                      borderWidth: focus === card.id ? 4 : 2,
                    },
                    pressed && s.pressed,
                  ]}
                >
                  {symbols && (
                    <Text accessible={false} style={{ fontSize: large ? 43 : 32 }}>
                      {card.symbol ?? card.icon ?? '💬'}
                    </Text>
                  )}
                  <Text
                    style={[
                      s.cardText,
                      { fontSize: large ? 26 : 20, color: contrast ? 'black' : ink },
                    ]}
                  >
                    {card.text}
                  </Text>
                  {(favorite || customVisible || filter === 'All') && (
                    <Text style={s.badge}>
                      {favorite ? '★ ' : ''}
                      {card.group}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
          {cards.length > 6 && (
            <Button
              label="Back to top"
              onPress={() => list.current?.scrollTo({ y: 0, animated: false })}
            />
          )}
          <Button label="Choose another category" onPress={() => show('topics')} />
        </ScrollView>
        {panel && (
          <Modal visible animationType="none" onRequestClose={close}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ flex: 1, backgroundColor: bg }}
              accessibilityViewIsModal
              onAccessibilityEscape={close}
            >
              <ScrollView
                ref={modal}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[s.page, padded, { paddingTop: insets.top + 16 }]}
              >
                {panel !== 'editor' && (
                  <View style={s.row}>
                    <Button
                      label={panel === 'display' ? 'Back to card' : 'Back to board'}
                      disabled={saving}
                      onPress={close}
                    />
                  </View>
                )}
                {panel === 'topics' && (
                  <>
                    <Heading label="Choose a category" />
                    <View style={s.row}>
                      {filters.map((g) => (
                        <Pressable
                          key={g}
                          accessibilityRole="button"
                          accessibilityLabel={g + ', ' + visible(board, g).length + ' cards'}
                          aria-pressed={g === filter}
                          accessibilityState={{ selected: g === filter }}
                          onPress={() => choose(g)}
                          style={({ pressed }) => [
                            s.tile,
                            {
                              width: size,
                              maxWidth: '100%',
                              minHeight: 96,
                              borderColor: filter === g ? green : contrast ? 'black' : '#98B1B7',
                              backgroundColor:
                                filter === g
                                  ? green
                                  : contrast
                                    ? 'white'
                                    : g in palette
                                      ? palette[g as keyof typeof palette]
                                      : 'white',
                            },
                            pressed && s.pressed,
                          ]}
                        >
                          {symbols && (
                            <Text style={{ fontSize: 26, color: g === filter ? 'white' : ink }}>
                              {marks[g]}
                            </Text>
                          )}
                          <Text
                            style={[
                              s.label,
                              { textAlign: 'center', color: g === filter ? 'white' : ink },
                            ]}
                          >
                            {g === filter ? '✓ ' : ''}
                            {g}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </>
                )}
                {panel === 'options' && (
                  <>
                    <Heading label="Board options" />
                    <Text style={s.note}>
                      Try changes now. Save them for this profile on this device.
                    </Text>
                    <Button
                      label="Larger cards"
                      selected={large}
                      disabled={options.locked}
                      onPress={() => options.update({ large: !large })}
                    />
                    <Button
                      label="High contrast"
                      selected={contrast}
                      disabled={options.locked}
                      onPress={() => options.update({ contrast: !contrast })}
                    />
                    <Button
                      label="Show pictures"
                      selected={symbols}
                      disabled={options.locked}
                      onPress={() => options.update({ symbols: !symbols })}
                    />
                    <Button
                      label="Fewer shortcuts"
                      selected={simple}
                      disabled={options.locked}
                      onPress={() => options.update({ simple: !simple })}
                    />
                    <Button
                      label="Slower speech"
                      selected={slow}
                      disabled={options.locked}
                      onPress={() => options.update({ slow: !slow })}
                    />
                    <Button
                      label="Bundled audio only"
                      selected={!voiceAllowed}
                      disabled={options.locked || options.state === 'unavailable'}
                      onPress={() => {
                        stop();
                        options.update({ offlineOnly: !offlineOnly });
                      }}
                    />
                    <Text style={s.note}>
                      When on, personal cards without matching audio stay silent. Built-in cards
                      still speak.
                    </Text>
                    {options.state === 'unavailable' ? (
                      <View style={s.box}>
                        <Text style={s.error} accessibilityRole="alert">
                          Saved options unavailable. Device voice is off. Reloading replaces
                          temporary changes.
                        </Text>
                        <Button label="Reload saved options" onPress={options.reload} />
                      </View>
                    ) : (
                      <>
                        <Button
                          label={options.state === 'saving' ? 'Saving options…' : 'Save options'}
                          primary
                          disabled={options.locked || options.state === 'saved'}
                          onPress={() => void options.remember()}
                        />
                        {options.state === 'failed' && (
                          <Text accessibilityRole="alert" style={s.error}>
                            Options not saved. Try again.
                          </Text>
                        )}
                        {options.state === 'saved' && (
                          <Text accessibilityLiveRegion="polite" style={s.note}>
                            Options saved on this device.
                          </Text>
                        )}
                      </>
                    )}
                    <View style={s.box}>
                      <Text style={s.label}>Offline sound check</Text>
                      <Text style={s.note}>
                        Built-in cards use audio included in the app. Personal cards use your device
                        voice only with permission when no recording matches and device voice is
                        enabled.
                      </Text>
                      <Button
                        label={playing ? 'Stop' : 'Test “Hello”'}
                        onPress={() => (playing ? stop() : local.play(clips.hello, slow))}
                      />
                      {audio === 'failed' && (
                        <Text style={s.error} accessibilityRole="alert">
                          Sound unavailable. Check volume, silent mode and audio output.
                        </Text>
                      )}
                    </View>
                    <Button
                      label="Reset board options"
                      disabled={options.locked}
                      onPress={() => {
                        stop();
                        options.reset();
                      }}
                    />
                    <Button label="Done" primary onPress={close} />
                  </>
                )}
                {panel === 'editor' && draft && (
                  <BoardEditor
                    initial={draft}
                    board={board}
                    error={error}
                    saving={saving}
                    back={editorBack}
                    starred={
                      board.stars.includes(draft.id) || (!selected && filter === 'Favorites')
                    }
                    exit={() => show(selected ? 'card' : undefined)}
                    save={(next, card) =>
                      void save(next, () => {
                        if (card) {
                          choose(
                            next.stars.includes(card.id) && filter === 'Favorites'
                              ? 'Favorites'
                              : filter === 'My cards'
                                ? 'My cards'
                                : card.group,
                          );
                          select(card);
                          show('card');
                          inform('Card saved.');
                        } else {
                          select(undefined);
                          show();
                          setUndo(board);
                          edit(undefined);
                          list.current?.scrollTo({ y: 0, animated: false });
                          inform('Card deleted. Undo is available until your next change or exit.');
                        }
                      })
                    }
                  />
                )}
                {selected && (panel === 'card' || panel === 'display') && (
                  <>
                    <View
                      style={[
                        s.box,
                        {
                          backgroundColor: contrast ? 'white' : palette[selected.group],
                          alignItems: 'center',
                          paddingVertical: 26,
                        },
                      ]}
                    >
                      {symbols && (
                        <Text
                          accessible={false}
                          style={{ fontSize: panel === 'display' ? 80 : 52 }}
                        >
                          {selected.symbol ?? selected.icon ?? '💬'}
                        </Text>
                      )}
                      <Heading
                        key={panel}
                        label={selected.text}
                        messageSize={panel === 'display' ? 48 : large ? 38 : 32}
                      />
                    </View>
                    {selected.group === 'Emergency' && panel === 'card' && (
                      <Text style={s.error}>This message does not place a call.</Text>
                    )}
                    {panel === 'card' && (
                      <>
                        {status}
                        <Text style={s.badge} accessibilityLiveRegion="polite">
                          {playing
                            ? 'Playing…'
                            : !recording
                              ? voiceAllowed
                                ? 'Personal card · Device voice'
                                : 'Personal card · Display only'
                              : 'Offline audio · English'}
                        </Text>
                        {audio === 'failed' || audio === 'interrupted' ? (
                          <Text accessibilityRole="alert" style={s.error}>
                            {audio === 'interrupted'
                              ? 'Audio interrupted. Replay when ready.'
                              : !recording
                                ? 'Voice unavailable. Check the installed English voice or show your card.'
                                : 'Audio unavailable. Check sound settings or show your card.'}
                          </Text>
                        ) : null}
                        {!recording && !voiceAllowed ? (
                          <Text style={s.note}>
                            No matching recording. Show this card or check your board options.
                          </Text>
                        ) : consent ? (
                          <View style={s.box}>
                            <Heading label="Use device voice?" />
                            <Text style={s.note}>
                              Your speech engine may send these words over the network. For private
                              playback, choose a downloaded offline English voice in device
                              settings.
                            </Text>
                            <Button
                              label="Speak once"
                              primary
                              onPress={() => {
                                request(false);
                                void device.play(selected.text, slow ? 0.68 : 0.9);
                              }}
                            />
                            <Button label="Stay silent" onPress={() => request(false)} />
                          </View>
                        ) : (
                          !playing && (
                            <Button
                              label={
                                audio === 'finished'
                                  ? 'Replay'
                                  : audio === 'failed' || audio === 'interrupted'
                                    ? 'Try again'
                                    : !recording
                                      ? 'Use device voice…'
                                      : 'Speak'
                              }
                              primary
                              onPress={speak}
                            />
                          )
                        )}
                        <View style={s.row}>
                          <Button label="Show large" onPress={() => show('display')} />
                          <Button
                            label="Slower"
                            selected={slow}
                            disabled={playing || options.locked || (!recording && !voiceAllowed)}
                            onPress={() => options.update({ slow: !slow })}
                          />
                        </View>
                        <Button
                          label={starred ? 'Remove from favorites' : 'Add to favorites'}
                          disabled={!ready || saving}
                          onPress={() =>
                            void save(toggle(board, selected.id), () =>
                              inform(starred ? 'Removed from favorites.' : 'Added to favorites.'),
                            )
                          }
                        />
                        {starred && board.stars[0] !== selected.id && (
                          <Button
                            label="Move to first favorite"
                            disabled={saving}
                            onPress={() =>
                              void save(promote(board, selected.id), () =>
                                inform('First in Favorites.'),
                              )
                            }
                          />
                        )}
                        {personal && (
                          <Button
                            label="Edit card"
                            disabled={saving}
                            onPress={() => startEdit(selected)}
                          />
                        )}
                        <Button label="Choose another card" disabled={saving} onPress={close} />
                      </>
                    )}
                  </>
                )}
              </ScrollView>
              {panel === 'card' && playing && (
                <View style={{ padding: 12, paddingBottom: insets.bottom + 12 }}>
                  <Button label="Stop" primary danger onPress={stop} />
                </View>
              )}
            </KeyboardAvoidingView>
          </Modal>
        )}
      </View>
    </Contrast.Provider>
  );
}

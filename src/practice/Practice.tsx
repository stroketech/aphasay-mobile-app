import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Speech from 'expo-speech';
import {
  advance,
  begin,
  complete,
  playbackGate,
  type Action,
  type Tile,
} from './runtime';
import { deck } from './deck';

function Button({
  label,
  press,
  primary = false,
  disabled = false,
  selected = false,
  spoken = label,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
  spoken?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        (primary || selected) && styles.primary,
        disabled && styles.disabled,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text
        style={[
          styles.label,
          (primary || selected) && !disabled && { color: 'white' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
const label = (tiles: Tile[], id: string) =>
  tiles.find((t) => t.id === id)!.label;

export function Practice({ focused }: { focused: boolean }) {
  const [state, set] = useState(begin);
  const [busy, setBusy] = useState(false);
  const gate = useRef(playbackGate()).current;
  const playing = useRef(false);
  const index = state.attempts.length,
    item = deck.items[index],
    s = state.round;
  const scroll = useRef<ScrollView>(null);
  const send = (action: Action) => set((old) => advance(deck, old, action));
  function stop() {
    gate.cancel();
    if (playing.current) {
      playing.current = false;
      void Speech.stop().catch(() => {});
    }
    setBusy(false);
  }
  useEffect(() => {
    if (!focused) stop();
    const sub = AppState.addEventListener('change', (v) => {
      if (v !== 'active') stop();
    });
    return () => {
      sub.remove();
      stop();
    };
  }, [focused]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [index]);
  async function play(text: string, event?: 'answerDone' | 'stimulusDone') {
    if (!focused) return;
    const replacing = playing.current;
    playing.current = true;
    setBusy(true);
    const finish = (type?: 'answerDone' | 'stimulusDone' | 'failed') => {
      playing.current = false;
      setBusy(false);
      if (type) send({ type });
    };
    const callbacks = gate.begin(
      () => finish(event),
      () => finish('failed'),
    );
    try {
      if (replacing) await Speech.stop();
      const voices = await Speech.getAvailableVoicesAsync();
      const voice = voices.find(
        (v) =>
          v.language.replace('_', '-').toLowerCase() ===
          deck.locale.toLowerCase(),
      );
      if (!callbacks.active()) return;
      if (!voice) return callbacks.onError();
      Speech.speak(text, {
        language: deck.locale,
        voice: voice.identifier,
        onDone: callbacks.onDone,
        onStopped: callbacks.onStopped,
        onError: callbacks.onError,
      });
    } catch {
      callbacks.onError();
    }
  }
  const reset = () => {
    stop();
    set(begin());
  };
  if (!item)
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.eyebrow}>REVIEW PREVIEW</Text>
        <Text accessibilityRole="header" style={styles.heading}>
          Practice complete
        </Text>
        <Text style={styles.body}>
          {state.attempts.filter((a) => a.result !== 'skipped').length}{' '}
          activities visited ·{' '}
          {state.attempts.filter((a) => a.result === 'skipped').length} skipped
        </Text>
        <Text style={styles.body}>This session stays in memory only.</Text>
        <Button label="Clear and restart" primary press={reset} />
      </ScrollView>
    );
  const r = item.response;
  const finish = (rating?: 'tried' | 'not-yet' | 'skip') => {
    stop();
    send({ type: 'finish', itemId: item.id, rating });
  };
  const tap = (id: string) => send({ type: 'tap', id });
  const self = r.kind === 'name' || r.kind === 'repeat';
  const done = complete(r, s);
  function content() {
    switch (r.kind) {
      case 'pairs':
      case 'groups': {
        const match = (id: string) =>
          label(r.right, r.links.find((l) => l.from === id)!.to);
        return (
          <>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {[r.left, r.right].map((list, i) => (
                <View key={i} style={{ flex: 1, gap: 10 }}>
                  <Text style={styles.eyebrow}>
                    {i ? (r.kind === 'pairs' ? 'MATCH' : 'GROUP') : 'WORD'}
                  </Text>
                  {list.map((t) => {
                    const used =
                      i === 0
                        ? s.done.includes(t.id)
                        : r.kind === 'pairs' &&
                          r.links.some(
                            (l) => l.to === t.id && s.done.includes(l.from),
                          );
                    return (
                      <View key={t.id} style={styles.tile}>
                        <Button
                          label={'Play ' + t.label}
                          press={() => play(t.label)}
                        />
                        <Button
                          label={
                            used
                              ? 'Matched'
                              : s.selected === t.id
                                ? 'Selected'
                                : 'Select'
                          }
                          spoken={(used ? 'Matched ' : 'Select ') + t.label}
                          selected={s.selected === t.id}
                          disabled={used || (!!i && !s.selected)}
                          press={() => tap(t.id)}
                        />
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
            {(s.reveal ? r.left.map((t) => t.id) : s.done).map((id) => (
              <Text style={styles.body} key={id}>
                {label(r.left, id)} → {match(id)}
              </Text>
            ))}
          </>
        );
      }
      case 'listen':
      case 'read': {
        const target = label(r.options, r.target);
        return (
          <>
            {r.kind === 'listen' && (
              <Button
                primary
                label={s.heard ? 'Replay' : 'Listen'}
                press={() => play(target, 'stimulusDone')}
              />
            )}
            {s.reveal && <Text style={styles.body}>Answer • {target}</Text>}
            {r.options.map((t) => (
              <Button
                key={t.id}
                label={t.label}
                disabled={
                  done || (r.kind === 'listen' && !s.heard && !s.reveal)
                }
                selected={s.done.includes(t.id)}
                press={() => tap(t.id)}
              />
            ))}
          </>
        );
      }
      case 'sequence':
      case 'spell': {
        const words = (ids: string[]) =>
          ids
            .map((id) => label(r.tiles, id))
            .join(r.kind === 'spell' ? '' : ' ');
        return (
          <>
            <Text style={styles.body}>
              {words(s.done) || 'Choose the first tile'}
            </Text>
            {r.tiles.map((t) => (
              <Button
                key={t.id}
                label={t.label}
                disabled={s.done.includes(t.id)}
                press={() => tap(t.id)}
              />
            ))}
            {s.reveal && (
              <Text style={styles.body}>Answer • {words(r.order)}</Text>
            )}
          </>
        );
      }
      case 'repeat':
      case 'name':
        return (
          <>
            {r.kind === 'name' && (
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel="Object to name. Use Show answer for text."
                style={{ alignSelf: 'center', padding: 24 }}
              >
                <View style={styles.handle} />
                <View style={styles.cup} />
              </View>
            )}
            {(r.kind === 'repeat' || s.reveal) && (
              <Text style={styles.heading}>{r.answer}</Text>
            )}
            <Button
              label="Hear it"
              press={() =>
                play(r.answer, r.kind === 'name' ? 'answerDone' : undefined)
              }
            />
            {r.kind === 'name' && s.hintShown && (
              <Button
                label="Final cue"
                press={() => play(r.answer, 'answerDone')}
              />
            )}
          </>
        );
    }
  }
  return (
    <ScrollView
      ref={scroll}
      style={{ backgroundColor: '#f1f6f5' }}
      contentContainerStyle={styles.page}
    >
      <Text style={styles.eyebrow}>
        DRAFT FOR REVIEW　 {index + 1} / {deck.items.length}
      </Text>
      <Text accessibilityRole="header" style={styles.heading}>
        {item.title}
      </Text>
      <Text style={styles.body}>{item.prompt}</Text>
      {busy && <Button label="Stop audio" press={stop} />}
      {content()}
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        {done ? 'Ready to continue.' : s.message || 'Take your time.'}
      </Text>
      {s.hintShown && !s.reveal && <Text style={styles.body}>{item.hint}</Text>}
      {!done && <Button label="Hint" press={() => send({ type: 'hint' })} />}
      {!done && !s.reveal && r.kind !== 'repeat' && (
        <Button label="Show answer" press={() => send({ type: 'reveal' })} />
      )}
      {(s.done.length > 0 || !!s.selected) && (
        <Button label="Undo" press={() => send({ type: 'undo' })} />
      )}
      {self && (
        <>
          <Button
            label="I said it"
            disabled={busy}
            primary
            press={() => finish('tried')}
          />
          <Button
            label="Not yet"
            disabled={busy}
            press={() => finish('not-yet')}
          />
        </>
      )}
      {(self || done || s.reveal) && (
        <Button
          primary
          label={
            self
              ? 'Continue without rating'
              : done
                ? 'Continue'
                : 'Continue without answering'
          }
          disabled={busy}
          press={() => finish()}
        />
      )}
      <Button label="Skip" press={() => finish('skip')} />
      <Button label="Clear and restart" press={reset} />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: {
    padding: 20,
    paddingBottom: 160,
    gap: 12,
    backgroundColor: '#f1f6f5',
  },
  eyebrow: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: '#15625d',
  },
  heading: { fontSize: 30, fontWeight: '700', color: '#142e43' },
  body: { fontSize: 21, color: '#19384a' },
  label: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    color: '#17494b',
  },
  button: {
    minHeight: 50,
    padding: 9,
    borderRadius: 14,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#50827e',
    backgroundColor: 'white',
  },
  primary: { backgroundColor: '#11645f' },
  disabled: { backgroundColor: '#dee7e6', borderColor: '#bfcecc' },
  tile: { padding: 7, gap: 6, borderRadius: 18, backgroundColor: 'white' },
  cup: {
    width: 132,
    height: 110,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 42,
    backgroundColor: '#237572',
    borderTopWidth: 8,
    borderColor: '#153e49',
  },
  handle: {
    position: 'absolute',
    right: 0,
    top: 38,
    width: 62,
    height: 66,
    borderRadius: 28,
    borderWidth: 13,
    borderColor: '#174d58',
  },
});

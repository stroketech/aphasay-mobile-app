import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  Platform,
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  Text,
  View,
} from 'react-native';
import { assets, offlinePlayer } from './offline';
import { Picture } from './Picture';
import {
  advance,
  begin,
  complete,
  type Session,
  type Action,
  type Tile,
} from './runtime';
import { deck as english } from './deck';
import { matchingCatalog } from './pronunciation/matching';
import {
  createPlayback,
  tileWord,
  type Playback,
} from './pronunciation/playback';
import { openClip, prepare } from './pronunciation/native';

const { spanish, clips } = matchingCatalog(english, assets);
const feedback: Record<string, string> = {
  'Matched.': 'Correcto.',
  'Hint shown.': 'Pista visible.',
  'Answer shown.': 'Respuesta visible.',
  'Try again, or use a hint.': 'Inténtalo de nuevo o usa una pista.',
};

export function Button({
  label,
  press,
  primary = false,
  disabled = false,
  selected = false,
  spoken = label,
  language,
  picture,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
  spoken?: string;
  language?: string;
  picture?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLanguage={language}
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
      {picture && (
        <View style={{ alignSelf: 'center' }}>
          <Picture id={picture} />
        </View>
      )}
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

export function Practice({
  focused,
  initial,
  persist,
}: {
  focused: boolean;
  initial?: Session;
  persist?: (session: Session | null) => Promise<void>;
}) {
  // Spanish review is always temporary. Only the original English session
  // participates in the existing checkpoint and digest contract.
  const [savedEnglish, setEnglish] = useState(initial ?? begin);
  const [temporary, setTemporary] = useState(begin);
  const [es, setEs] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const stackColumns = width / fontScale < 330;
  const text = es
    ? {
        matched: 'Unido',
        selected: 'Elegido',
        select: 'Elegir',
        play: 'Escuchar',
        stop: 'Parar',
        muted: 'Sin sonido',
        mute: 'Silenciar',
        unmute: 'Activar sonido',
        replay: 'Toca para repetir.',
        unavailable: 'Audio no disponible.',
        instruction: 'Toca la palabra para escucharla.',
        left: 'PALABRA',
        pair: 'OPUESTO',
        group: 'GRUPO',
      }
    : {
        matched: 'Matched',
        selected: 'Selected',
        select: 'Select',
        play: 'Play',
        stop: 'Stop',
        muted: 'Muted',
        mute: 'Mute',
        unmute: 'Unmute',
        replay: 'Tap to replay.',
        unavailable: 'Audio unavailable.',
        instruction: 'Tap a word to hear it.',
        left: 'WORD',
        pair: 'MATCH',
        group: 'GROUP',
      };
  const deck = es ? spanish : english;
  const state = es ? temporary : savedEnglish;
  const set = es ? setTemporary : setEnglish;
  const [muted, setMuted] = useState(false);
  const [sound, setSound] = useState<{ id: string; phase: Playback }>({
    id: '',
    phase: 'idle',
  });
  const [words] = useState(() =>
    createPlayback(prepare, openClip, (id, phase) => setSound({ id, phase }), {
      clips,
      preview: __DEV__,
    }),
  );
  const [status, setStatus] = useState('');
  const [retry, setRetry] = useState(0);
  const persistence = useRef(persist);
  const [player] = useState(offlinePlayer);
  const finished = savedEnglish.attempts.length === english.items.length;
  const empty =
    !savedEnglish.attempts.length &&
    JSON.stringify(savedEnglish.round) === JSON.stringify(begin().round);
  useEffect(() => {
    const write = persistence.current;
    if (!write) return;
    let live = true;
    const clear = finished || empty;
    setStatus(clear ? 'Clearing…' : 'Saving…');
    write(clear ? null : savedEnglish).then(
      () => {
        if (live)
          setStatus(clear ? 'No saved session' : 'Saved on this device');
      },
      () => {
        if (live) setStatus('Save change failed. An older save may remain.');
      },
    );
    return () => {
      live = false;
    };
  }, [savedEnglish, finished, empty, retry]);
  const notice = es ? (
    <Text style={styles.eyebrow}>Esta práctica no se guarda.</Text>
  ) : (
    <>
      <Text accessibilityLiveRegion="polite" style={styles.eyebrow}>
        {persist ? status : 'This session is not saved.'}
      </Text>
      {status.includes('failed') && (
        <Button
          label="Retry save change"
          press={() => setRetry((n) => n + 1)}
        />
      )}
    </>
  );
  const [busy, setBusy] = useState(false);

  const index = state.attempts.length,
    item = deck.items[index],
    s = state.round;
  const scroll = useRef<ScrollView>(null);
  const [reader, setReader] = useState<boolean | null>(null);
  useEffect(() => {
    let current = true;
    const sub = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      (enabled) => {
        current = false;
        setReader(enabled);
      },
    );
    AccessibilityInfo.isScreenReaderEnabled()
      .then((enabled) => {
        if (current) setReader(enabled);
      })
      .catch(() => {});
    return () => {
      current = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (
      reader !== false &&
      item &&
      ['picture', 'action', 'describe'].includes(item.response.kind) &&
      reader !== null
    )
      set((old) => advance(deck, old, { type: 'assisted' }));
  }, [reader, index]);
  const send = (action: Action) => set((old) => advance(deck, old, action));
  function stop() {
    words.dispose();
    setSound({ id: '', phase: 'idle' });
    player.stop();
    setBusy(false);
  }
  useEffect(() => {
    if (!focused) stop();
    const blur =
      Platform.OS === 'android'
        ? AppState.addEventListener('blur', stop)
        : undefined;
    const sub = AppState.addEventListener('change', (v) => {
      if (v !== 'active') stop();
    });
    return () => {
      sub.remove();
      blur?.remove();
      stop();
    };
  }, [focused]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [index, es]);
  function play(text: string, event?: 'answerDone' | 'stimulusDone') {
    if (!focused || AppState.currentState !== 'active') return;
    setBusy(true);
    player.play(text, (ok) => {
      setBusy(false);
      if (!ok) send({ type: 'failed' });
      else if (event) send({ type: event });
    });
  }
  const reset = () => {
    stop();
    set(begin());
  };
  function switchLanguage() {
    stop();
    setEs(!es);
  }
  if (!item && es)
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text
          accessibilityLanguage={deck.locale}
          accessibilityRole="header"
          style={styles.heading}
        >
          Práctica terminada
        </Text>
        {notice}
        <Button label="Volver a empezar" primary press={reset} />
        <Button
          label="English"
          press={() => {
            reset();
            setEs(false);
          }}
        />
      </ScrollView>
    );
  if (!item)
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.eyebrow}>REVIEW PREVIEW</Text>
        <Text
          accessibilityLanguage={deck.locale}
          accessibilityRole="header"
          style={styles.heading}
        >
          Practice complete
        </Text>
        <Text style={styles.body}>
          {state.attempts.filter((a) => a.result !== 'skipped').length}{' '}
          activities visited ·{' '}
          {state.attempts.filter((a) => a.result === 'skipped').length} skipped
        </Text>
        {notice}
        <Button label="Clear and restart" primary press={reset} />
      </ScrollView>
    );
  const r = item.response;
  const finish = (rating?: 'tried' | 'not-yet' | 'skip') => {
    stop();
    if (reader !== false && ['picture', 'action', 'describe'].includes(r.kind))
      send({ type: 'assisted' });
    send({ type: 'finish', itemId: item.id, rating });
  };
  const tap = (id: string) => send({ type: 'tap', id });
  const matching = r.kind === 'pairs' || r.kind === 'groups';
  const playing = sound.phase === 'loading' || sound.phase === 'playing';
  const self = 'answer' in r;
  const done = complete(r, s);
  function content() {
    switch (r.kind) {
      case 'pairs':
      case 'groups': {
        const match = (id: string) =>
          label(r.right, r.links.find((l) => l.from === id)!.to);
        return (
          <>
            <View
              style={{
                flexDirection: stackColumns ? 'column' : 'row',
                gap: 12,
              }}
            >
              {[r.left, r.right].map((list, i) => (
                <View
                  key={i}
                  style={{ flex: stackColumns ? undefined : 1, gap: 10 }}
                >
                  <Text style={styles.eyebrow}>
                    {!i
                      ? text.left
                      : r.kind === 'pairs'
                        ? text.pair
                        : text.group}
                  </Text>
                  {list.map((t) => {
                    const used =
                      i === 0
                        ? s.done.includes(t.id)
                        : r.kind === 'pairs' &&
                          r.links.some(
                            (l) => l.to === t.id && s.done.includes(l.from),
                          );
                    const word = tileWord(
                      item.id,
                      t,
                      deck.locale,
                      String(deck.version),
                    );
                    const active = playing && sound.id === word.id;
                    const action = used
                      ? text.matched
                      : s.selected === t.id
                        ? text.selected
                        : text.select;
                    const hear = active ? text.stop : text.play;
                    return (
                      <View key={t.id} style={styles.tile}>
                        <Button
                          label={t.label + '\n' + (muted ? text.muted : hear)}
                          language={deck.locale}
                          spoken={hear + ' ' + t.label}
                          disabled={muted}
                          primary={active}
                          press={() => {
                            if (
                              !focused ||
                              AppState.currentState !== 'active' ||
                              muted
                            )
                              return;
                            if (active) stop();
                            else void words.play(word);
                          }}
                        />
                        <Button
                          label={action}
                          language={deck.locale}
                          spoken={action + ' ' + t.label}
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
      case 'picture':
      case 'functional':
      case 'association':
      case 'completion':
      case 'yesno':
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
            {r.options.map((t, i) => (
              <Button
                key={t.id}
                label={r.kind === 'picture' ? 'Picture ' + (i + 1) : t.label}
                picture={r.kind === 'picture' ? t.id : undefined}
                spoken={
                  r.kind === 'picture'
                    ? 'Picture ' + (i + 1) + ', ' + t.label
                    : t.label
                }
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
      case 'features': {
        const step = r.steps[s.done.length];
        return (
          <>
            {r.steps.map((f, i) =>
              s.reveal || i < s.done.length ? (
                <Text key={i} style={styles.body}>
                  {f.prompt} {label(f.options, f.target)}
                </Text>
              ) : null,
            )}
            {step && (
              <>
                <Text
                  accessibilityLanguage={deck.locale}
                  accessibilityLiveRegion="polite"
                  style={styles.body}
                >
                  {step.prompt}
                </Text>
                {step.options.map((t) => (
                  <Button key={t.id} label={t.label} press={() => tap(t.id)} />
                ))}
              </>
            )}
          </>
        );
      }
      case 'directions':
      case 'sequence':
      case 'spell': {
        const words = (ids: string[]) =>
          ids
            .map((id) => label(r.tiles, id))
            .join(r.kind === 'spell' ? '' : ' ');
        return (
          <>
            {r.kind === 'directions' && (
              <Button
                primary
                label={s.heard ? 'Replay directions' : 'Listen to directions'}
                press={() => play(r.instruction, 'stimulusDone')}
              />
            )}
            <Text style={styles.body}>
              {words(s.done) || 'Choose the first tile'}
            </Text>
            {r.tiles.map((t) => (
              <Button
                key={t.id}
                label={t.label}
                disabled={
                  s.done.includes(t.id) ||
                  done ||
                  (r.kind === 'directions' && !s.heard && !s.reveal)
                }
                press={() => tap(t.id)}
              />
            ))}
            {s.reveal && (
              <Text style={styles.body}>Answer • {words(r.order)}</Text>
            )}
          </>
        );
      }
      case 'conversation':
      case 'category':
      case 'repair':
      case 'script':
      case 'action':
      case 'describe':
      case 'aloud':
      case 'repeat':
      case 'name':
        return (
          <>
            {(r.kind === 'action' || r.kind === 'describe') && (
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel="Picture of a tilted container with water flowing into a cup"
                style={{ alignSelf: 'center' }}
              >
                <Picture id="pour" />
              </View>
            )}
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
            {(r.kind === 'repeat' || r.kind === 'aloud' || s.reveal) && (
              <Text style={styles.heading}>{r.answer}</Text>
            )}
            <Button
              label="Hear it"
              press={() =>
                play(
                  r.answer,
                  r.kind === 'repeat' || r.kind === 'aloud'
                    ? undefined
                    : 'answerDone',
                )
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
        {es ? 'VISTA PREVIA' : 'DRAFT FOR REVIEW'}　 {index + 1} /{' '}
        {deck.items.length}
      </Text>
      <Text
        accessibilityLanguage={deck.locale}
        accessibilityRole="header"
        style={styles.heading}
      >
        {item.title}
      </Text>
      <Text accessibilityLanguage={deck.locale} style={styles.body}>
        {item.prompt}
      </Text>
      {matching && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {spanish.items.length > 0 && (
              <Button
                label={es ? 'English' : 'Español'}
                press={switchLanguage}
              />
            )}
            <Button
              label={muted ? text.unmute : text.mute}
              language={deck.locale}
              press={() => {
                stop();
                setMuted(!muted);
              }}
            />
            <Button
              label={text.stop}
              language={deck.locale}
              disabled={!playing}
              press={stop}
            />
          </View>
          <Text
            accessibilityLiveRegion="polite"
            accessibilityLanguage={deck.locale}
            style={styles.eyebrow}
          >
            {sound.phase === 'unavailable'
              ? text.unavailable
              : sound.phase === 'interrupted'
                ? text.replay
                : text.instruction}
          </Text>
        </>
      )}
      {busy && <Button label="Stop audio" press={stop} />}
      {content()}
      <Text
        accessibilityLanguage={deck.locale}
        accessibilityLiveRegion="polite"
        style={styles.body}
      >
        {es
          ? done
            ? 'Puedes continuar.'
            : feedback[s.message] ||
              (s.selected && 'left' in r
                ? 'Elegiste ' + label(r.left, s.selected) + '.'
                : 'Tómate tu tiempo.')
          : done
            ? 'Ready to continue.'
            : s.message || 'Take your time.'}
      </Text>
      {s.hintShown && !s.reveal && <Text style={styles.body}>{item.hint}</Text>}
      {!done && (
        <Button
          label={es ? 'Pista' : 'Hint'}
          press={() => send({ type: 'hint' })}
        />
      )}
      {!done && !s.reveal && r.kind !== 'repeat' && r.kind !== 'aloud' && (
        <Button
          label={
            es
              ? 'Mostrar respuesta'
              : self && r.kind !== 'name'
                ? 'Show example'
                : 'Show answer'
          }
          press={() => send({ type: 'reveal' })}
        />
      )}
      {(s.done.length > 0 || !!s.selected) && (
        <Button
          label={es ? 'Deshacer' : 'Undo'}
          press={() => send({ type: 'undo' })}
        />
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
            es
              ? done
                ? 'Continuar'
                : 'Continuar sin responder'
              : self
                ? 'Continue without rating'
                : done
                  ? 'Continue'
                  : 'Continue without answering'
          }
          disabled={busy}
          press={() => finish()}
        />
      )}
      {notice}
      <Button label={es ? 'Saltar' : 'Skip'} press={() => finish('skip')} />
      <Button
        label={es ? 'Borrar y empezar de nuevo' : 'Clear and restart'}
        press={reset}
      />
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

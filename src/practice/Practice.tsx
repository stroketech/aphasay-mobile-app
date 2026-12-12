import React, { useEffect, useRef, useState } from 'react';
import {
  AppState,
  AccessibilityInfo,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { offlinePlayer } from './offline';
import { Picture } from './Picture';
import {
  advance,
  begin,
  complete,
  type Session,
  type Action,
  type Tile,
} from './runtime';
import { deck as fullDeck } from './deck';
import { forTopic, topics, type Topic } from './single';
import { SaveConflict } from './checkpoint';
import { singlePack, singleOutcome, startVisit, stepVisit } from './single';
import type { PracticeRuntime } from './homeRuntime';
import type { Outcome } from './model';
import { useIsFocused } from '@react-navigation/native';

export function Button({
  label,
  press,
  primary = false,
  disabled = false,
  selected = false,
  spoken = label,
  picture,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
  spoken?: string;
  picture?: string;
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

// This adapter is intentionally not registered in the reviewed home.
export const PreviewActivity: PracticeRuntime['Activity'] = ({
  itemId,
  onExit,
}) => {
  const focused = useIsFocused();
  return __DEV__ ? (
    <Practice key={itemId} focused={focused} single={{ itemId, onExit }} />
  ) : null;
};

export function Practice({
  focused,
  initial,
  persist,
  onReload,
  single,
}: {
  focused: boolean;
  initial?: Session;
  persist?: (session: Session | null) => Promise<void>;
  onReload?: () => void;
  single?: { itemId: string; onExit: (result?: Outcome) => void };
}) {
  const [deck] = useState(() =>
    single ? singlePack(fullDeck, single.itemId) : fullDeck,
  );
  const [visit, setVisit] = useState(() => startVisit(initial));
  const state = visit.session;
  const [panel, setPanel] = useState<
    'run' | 'pause' | 'choose' | 'confirm' | 'reload'
  >('run');
  const [topic, setTopic] = useState<Topic>();
  const [solo, setSolo] = useState<string>();
  const [status, setStatus] = useState(
    initial?.attempts.length || initial?.round.message
      ? 'Saved on this device'
      : 'No saved session',
  );
  const [conflict, setConflict] = useState(false);
  const firstSession = useRef(state);
  const returned = useRef(false);
  useEffect(() => {
    if (single && visit.session.attempts.length && !returned.current) {
      returned.current = true;
      single.onExit(singleOutcome(visit));
    }
  }, [visit, single]);
  const [retry, setRetry] = useState(0);
  const persistence = useRef(persist);
  const [player] = useState(offlinePlayer);
  const finished = state.attempts.length === deck.items.length;
  const empty =
    !state.attempts.length &&
    JSON.stringify(state.round) === JSON.stringify(begin().round);
  useEffect(() => {
    const write = persistence.current;
    if (!write || state === firstSession.current || conflict) return;
    let live = true;
    const clear = finished || empty;
    setStatus(clear ? 'Clearing…' : 'Saving…');
    write(clear ? null : state).then(
      () => {
        if (live)
          setStatus(clear ? 'No saved session' : 'Saved on this device');
      },
      (error) => {
        if (live && error instanceof SaveConflict) {
          setConflict(true);
          return;
        }
        if (live) setStatus('Save change failed. An older save may remain.');
      },
    );
    return () => {
      live = false;
    };
  }, [state, finished, empty, retry, conflict]);
  const notice = conflict ? (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="alert" style={styles.body}>
        Another visit changed this save. New changes here are temporary.
      </Text>
      <Button
        label="Check latest save"
        press={() => {
          stop();
          setPanel('reload');
        }}
      />
    </View>
  ) : (
    <>
      <Text
        accessibilityLiveRegion={status.includes('failed') ? 'polite' : 'none'}
        style={styles.eyebrow}
      >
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
      panel === 'run' &&
      !solo &&
      focused &&
      reader === true &&
      item &&
      ['picture', 'action', 'describe'].includes(item.response.kind)
    )
      send({ type: 'assisted' });
  }, [reader, index, panel, solo, focused]);
  function send(action: Action) {
    if (item) setVisit((old) => stepVisit(deck, old, item.id, action));
  }
  function stop() {
    player.stop();
    setBusy(false);
  }
  useEffect(() => {
    function pause() {
      stop();
      setPanel((p) => (p === 'run' ? 'pause' : p));
    }
    if (!focused) pause();
    const sub = AppState.addEventListener('change', (v) => {
      if (v !== 'active') pause();
    });
    return () => {
      sub.remove();
      stop();
    };
  }, [focused]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    if (item && reader && focused && panel === 'run' && !solo)
      AccessibilityInfo.announceForAccessibility(
        item.title + '. ' + item.prompt,
      );
  }, [index, panel, reader, focused, solo]);
  function play(text: string, event?: 'answerDone' | 'stimulusDone') {
    if (!focused) return;
    setBusy(true);
    player.play(text, (ok) => {
      setBusy(false);
      if (!ok) send({ type: 'failed' });
      else if (event) send({ type: event });
    });
  }
  const reset = () => {
    stop();
    setVisit(startVisit());
    setPanel('run');
  };
  if (solo)
    return (
      <PreviewActivity
        itemId={solo}
        onExit={() => {
          setSolo(undefined);
          setPanel('choose');
        }}
      />
    );
  if (panel === 'confirm' || panel === 'reload')
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.heading} accessibilityRole="header">
          {panel === 'reload' ? 'Leave this visit?' : 'Clear and restart?'}
        </Text>
        <Text style={styles.body}>
          {panel === 'reload'
            ? 'Unsaved changes in this visit will be lost. The newer save will stay on this device.'
            : persist && !conflict
              ? 'This removes your saved place and results for this session.'
              : 'This clears only the current visit.'}
        </Text>
        <Button primary label="Keep practicing" press={() => setPanel('run')} />
        {panel === 'reload' ? (
          <Button label="Leave and reload" press={() => onReload?.()} />
        ) : (
          <Button label="Confirm restart" press={reset} />
        )}
      </ScrollView>
    );
  if (panel === 'choose')
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.eyebrow}>DRAFT FOR REVIEW</Text>
        <Text accessibilityRole="header" style={styles.heading}>
          Try one activity
        </Text>
        <Text style={styles.body}>
          Your session stays paused. This extra practice is not saved.
        </Text>
        <Button
          label="Return to session"
          primary
          press={() => setPanel('run')}
        />
        {topic ? (
          <>
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={styles.body}
            >
              {topic}
            </Text>
            {forTopic(deck, topic).map((entry) => (
              <Button
                key={entry.id}
                label={entry.title}
                press={() => setSolo(entry.id)}
              />
            ))}
            <Button label="All topics" press={() => setTopic(undefined)} />
          </>
        ) : (
          (Object.keys(topics) as Topic[]).map((group) => (
            <Button key={group} label={group} press={() => setTopic(group)} />
          ))
        )}
      </ScrollView>
    );
  if (panel === 'pause' && item)
    return (
      <ScrollView contentContainerStyle={styles.page}>
        <Text style={styles.eyebrow}>
          PAUSED · {index + 1} / {deck.items.length}
        </Text>
        <Text style={styles.heading} accessibilityRole="header">
          {item.title}
        </Text>
        {notice}
        <Button primary label="Resume activity" press={() => setPanel('run')} />
        {s.supported ? (
          <Text style={styles.body}>
            This activity already includes support.
          </Text>
        ) : (
          <>
            <Text style={styles.body}>
              Did someone help with this activity?
            </Text>
            <Button
              label="Yes, mark as supported"
              press={() => send({ type: 'assisted' })}
            />
          </>
        )}
        {single ? (
          <Button label="Leave activity" press={() => single.onExit()} />
        ) : (
          <>
            <Button label="Try one activity" press={() => setPanel('choose')} />
            <Button
              label="Clear and restart"
              press={() => setPanel('confirm')}
            />
          </>
        )}
      </ScrollView>
    );
  if (single && !item) return null;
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
                <Text accessibilityLiveRegion="polite" style={styles.body}>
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
        DRAFT FOR REVIEW　 {index + 1} / {deck.items.length}
      </Text>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Activities completed or skipped"
        accessibilityValue={{ min: 0, max: deck.items.length, now: index }}
        style={{ height: 8, backgroundColor: '#d2e2df', borderRadius: 4 }}
      >
        <View
          style={{
            height: 8,
            borderRadius: 4,
            backgroundColor: '#16655f',
            width: `${(100 * index) / deck.items.length}%`,
          }}
        />
      </View>
      <Text accessibilityRole="header" style={styles.heading}>
        {item.title}
      </Text>
      <Text style={styles.body}>{item.prompt}</Text>
      <Button
        label={busy ? 'Stop audio' : 'Pause'}
        press={() => {
          stop();
          if (!busy) setPanel('pause');
        }}
      />
      {single && (
        <Button
          label="Leave activity"
          press={() => {
            stop();
            single.onExit();
          }}
        />
      )}
      {content()}
      <Text accessibilityLiveRegion="polite" style={styles.body}>
        {done ? 'Ready to continue.' : s.message || 'Take your time.'}
      </Text>
      {s.hintShown && !s.reveal && <Text style={styles.body}>{item.hint}</Text>}
      {!done && <Button label="Hint" press={() => send({ type: 'hint' })} />}
      {!done && !s.reveal && r.kind !== 'repeat' && r.kind !== 'aloud' && (
        <Button
          label={self && r.kind !== 'name' ? 'Show example' : 'Show answer'}
          press={() => send({ type: 'reveal' })}
        />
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
      {notice}
      <Button label="Skip" press={() => finish('skip')} />
      {!single && (
        <Button
          label="Clear and restart"
          press={() => {
            stop();
            setPanel('confirm');
          }}
        />
      )}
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

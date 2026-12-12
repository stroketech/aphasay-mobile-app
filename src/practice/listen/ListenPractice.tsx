import React, { useEffect, useReducer, useState, useRef, useCallback } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Modal,
  findNodeHandle,
  useWindowDimensions,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createAudioPlayer } from 'expo-audio';
import { useAppTheme } from '../../theme';
import { reduce, start, levels, lengths, type Level, type Length } from './round';
import { playOnce } from './playback';
// Keep pending samples out of the production asset graph as well as navigation.
const samples: typeof import('./clips') | null = __DEV__ ? require('./clips') : null;

function Action({
  label,
  press,
  primary,
  selected,
  grow,
}: {
  label: string;
  press: () => void;
  primary?: boolean;
  selected?: boolean;
  grow?: boolean;
}) {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const wide = width / fontScale >= 360;
  const active = primary || selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={press}
      style={({ pressed }) => ({
        minHeight: 56,
        flexGrow: grow ? 1 : 0,
        flexBasis: grow ? (wide ? '42%' : '100%') : undefined,
        padding: 12,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: colors.primary,
        opacity: pressed ? 0.7 : 1,
        backgroundColor: active ? colors.primary : colors.surface,
      })}
    >
      <Text
        style={{
          fontSize: 20,
          fontWeight: '600',
          textAlign: 'center',
          color: active ? colors.onPrimary : colors.primary,
        }}
      >
        {selected ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function ListenPractice() {
  const [open, setOpen] = useState(false);
  const { colors } = useAppTheme();
  return (
    <>
      <Action label="Practice · Listen & Match" press={() => setOpen(true)} />
      {open && (
        <Modal onRequestClose={() => setOpen(false)}>
          <SafeAreaView
            accessibilityViewIsModal
            style={{ flex: 1, backgroundColor: colors.surface }}
          >
            <Practice close={() => setOpen(false)} />
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

export function Practice({ close }: { close: () => void }) {
  const { colors } = useAppTheme();
  const [level, setLevel] = useState<Level>(2);
  const [length, setLength] = useState<Length>(4);
  const scroll = useRef<ScrollView>(null);
  const top = useCallback(() => scroll.current?.scrollTo({ y: 0, animated: false }), []);
  const { width, fontScale } = useWindowDimensions();
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 10 } as const;
  const heading = useRef<Text>(null);
  const [running, setRunning] = useState(false);
  const body = { fontSize: 19, color: colors.onSurface };
  useEffect(() => {
    if (!running) {
      top();
      return focusText(heading);
    }
  }, [running, top]);
  return (
    <ScrollView ref={scroll} contentContainerStyle={{ padding: 20, gap: 18 }}>
      <View
        style={{
          flexDirection: width / fontScale < 340 ? 'column' : 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <Text
          ref={heading}
          accessibilityRole="header"
          style={{ ...body, flexShrink: 1, fontSize: 27, fontWeight: '700' }}
        >
          Listen &amp; Match
        </Text>
        <Action label="Exit" press={close} />
      </View>
      {running ? (
        <Round level={level} length={length} top={top} reset={() => setRunning(false)} />
      ) : (
        <>
          <Text style={body}>
            Listen to a word. Pick the word you heard. Take as long as you need.
          </Text>

          <Text accessibilityRole="header" style={{ ...body, fontWeight: '600' }}>
            Difficulty
          </Text>
          <View style={row}>
            {levels.map((n) => (
              <Action
                key={n}
                grow
                label={n === 'related' ? '4 related' : n + ' mixed'}
                selected={level === n}
                press={() => setLevel(n)}
              />
            ))}
          </View>
          <Text style={body}>
            {level === 'related'
              ? 'All four words come from one group, such as foods.'
              : 'Choose from ' + level + ' words from different groups.'}
          </Text>
          <Text accessibilityRole="header" style={{ ...body, fontWeight: '600' }}>
            Session length
          </Text>
          <View style={row}>
            {lengths.map((n) => (
              <Action
                key={n}
                grow
                label={n + ' rounds'}
                selected={length === n}
                press={() => setLength(n)}
              />
            ))}
          </View>
          <Action primary label="Start practice" press={() => setRunning(true)} />
          <Text style={body}>English (US) · No recording. Results clear when you leave.</Text>
          <Text style={body}>Development preview. Words and audio await clinical review.</Text>
        </>
      )}
    </ScrollView>
  );
}

function focusText(ref: React.RefObject<Text | null>) {
  if (Platform.OS === 'web') return;
  const frame = requestAnimationFrame(() => {
    const tag = findNodeHandle(ref.current);
    if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
  });
  return () => cancelAnimationFrame(frame);
}

function Round({
  level,
  length,
  top,
  reset,
}: {
  level: Level;
  length: Length;
  top: () => void;
  reset: () => void;
}) {
  const { colors } = useAppTheme();
  const [s, dispatch] = useReducer(reduce, level, (value) => start(value, length));
  const [reader, setReader] = useState<boolean | null>(null);
  const feedback = useRef<Text>(null);
  const visible = useRef(
    AppState.currentState !== 'background' && AppState.currentState !== 'inactive',
  );
  const focused = useRef(true);
  const stop = useRef<(() => void) | undefined>(undefined);
  const [active, setActive] = useState(visible.current);
  useEffect(() => {
    if (reader) dispatch({ type: 'reader' });
  }, [reader, s.index]);
  const item = s.deck[s.index];
  const result = s.results[s.index];
  const playing = s.audio === 'playing';
  const body = { fontSize: 19, color: colors.onSurface };
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 12 } as const;

  useEffect(() => {
    let current = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => {
        if (current) setReader(value);
      })
      .catch(() => {});
    const readerChange = AccessibilityInfo.addEventListener('screenReaderChanged', (value) => {
      current = false;
      setReader(value);
    });

    function sync() {
      const ready = visible.current && focused.current;
      if (!ready) {
        stop.current?.();
        dispatch({ type: 'interrupt' });
      }
      setActive(ready);
    }
    const change = AppState.addEventListener('change', (state) => {
      visible.current = state === 'active';
      sync();
    });
    const blur =
      Platform.OS === 'android'
        ? AppState.addEventListener('blur', () => {
            focused.current = false;
            sync();
          })
        : undefined;
    const focus =
      Platform.OS === 'android'
        ? AppState.addEventListener('focus', () => {
            focused.current = true;
            sync();
          })
        : undefined;
    return () => {
      current = false;
      change.remove();
      blur?.remove();
      focus?.remove();
      readerChange.remove();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (!visible.current || !focused.current) {
      dispatch({ type: 'interrupt' });
      return;
    }
    const cancel = playOnce(
      () => {
        if (!samples) throw new Error('Review samples disabled');
        return createAudioPlayer(samples.clips[item.target][s.slow ? 1 : 0], {
          updateInterval: 50,
        });
      },
      (ok) => dispatch({ type: 'end', request: s.request, ok }),
    );
    stop.current = cancel;
    return () => {
      stop.current = undefined;
      cancel();
    };
  }, [playing, s.request, item, s.slow]);

  const message = !item
    ? 'Practice complete'
    : result === 'skipped'
      ? 'Skipped. No score.'
      : result === 'miss'
        ? 'Not a match. The word was ' + item.target + '.'
        : result === 'supported'
          ? 'Correct with support.'
          : result === 'independent'
            ? 'Correct.'
            : playing
              ? 'Playing…'
              : s.audio === 'failed' && s.clue
                ? 'Audio unavailable. The word is ' + item.target + '.'
                : s.audio === 'failed'
                  ? 'Audio unavailable or interrupted. Replay or show the word.'
                  : s.clue
                    ? 'The word is ' + item.target + '. Match it below.'
                    : s.audio === 'heard'
                      ? 'Pick the word you heard.'
                      : 'Play the word when ready.';

  useEffect(() => {
    if (!active || playing) return;
    top();
    if (reader !== false) return focusText(feedback);
  }, [message, playing, active, reader, top, s.index]);

  const tally = (kind: typeof result) => s.results.filter((r) => r === kind).length;
  return (
    <>
      {item && (
        <Text style={body}>
          Round {s.index + 1} of {s.deck.length} · {s.count}{' '}
          {level === 'related' ? 'related' : 'mixed'} choices
        </Text>
      )}
      <View style={{ padding: 20, backgroundColor: colors.primaryContainer, borderRadius: 20 }}>
        <Text
          ref={feedback}
          accessible
          accessibilityRole="header"
          accessibilityLabel={
            item && !playing
              ? 'Round ' + (s.index + 1) + ' of ' + s.deck.length + '. ' + message
              : message
          }
          accessibilityLiveRegion={playing || reader ? 'none' : 'polite'}
          style={{ fontSize: 23, fontWeight: '600', color: colors.onPrimaryContainer }}
        >
          {message}
        </Text>
      </View>
      {!item ? (
        <>
          <Text style={body}>Independent matches · {tally('independent')}</Text>
          <Text style={body}>Supported matches · {tally('supported')}</Text>
          <Text style={body}>Not matched · {tally('miss')}</Text>
          <Text style={body}>Skipped (unscored) · {tally('skipped')}</Text>
          <Text style={body}>Words revealed · {s.clues}</Text>
          <Text style={body}>Completed replays · {s.replays}</Text>
          <Action primary label="Practice again" press={reset} />
        </>
      ) : result ? (
        <Action
          primary
          label={s.index === s.deck.length - 1 ? 'See results' : 'Next word'}
          press={() => dispatch({ type: 'next' })}
        />
      ) : (
        <>
          <View style={row}>
            <Action
              primary
              grow
              label={s.audio === 'idle' && !s.clue ? 'Play word' : 'Replay'}
              press={() => dispatch({ type: 'play', slow: false })}
            />
            <Action grow label="Play slowly" press={() => dispatch({ type: 'play', slow: true })} />
          </View>
          {playing && (
            <Action
              label="Stop audio"
              press={() => {
                stop.current?.();
                dispatch({ type: 'interrupt' });
              }}
            />
          )}
          {!playing && (s.audio === 'heard' || s.clue) && (
            <View style={row}>
              {item.choices.map((word) => (
                <Action
                  key={word}
                  grow
                  label={word}
                  press={() => dispatch({ type: 'answer', word, assisted: reader !== false })}
                />
              ))}
            </View>
          )}
          {!s.clue && <Action label="Show word" press={() => dispatch({ type: 'clue' })} />}
          <Text style={body}>
            {reader !== false || s.readerUsed || s.clue || s.interrupted
              ? 'This round counts as supported practice.'
              : 'Replay as often as you like. Showing the word counts as support.'}
          </Text>
          <Action label="Skip word" press={() => dispatch({ type: 'skip' })} />
        </>
      )}
    </>
  );
}

import React, { useEffect, useReducer, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createAudioPlayer } from 'expo-audio';
import { useAppTheme } from '../../theme';
import { reduce, start } from './round';
import { playOnce } from './playback';
import { clips } from './clips';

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
  const active = primary || selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={press}
      style={({ pressed }) => ({
        minHeight: 56,
        flexGrow: grow ? 1 : 0,
        flexBasis: grow ? '42%' : undefined,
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
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
            <Practice close={() => setOpen(false)} />
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

export function Practice({ close }: { close: () => void }) {
  const { colors } = useAppTheme();
  const [count, setCount] = useState<2 | 3 | 4>(2);
  const [running, setRunning] = useState(false);
  const body = { fontSize: 19, color: colors.onSurface };
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text
          accessibilityRole="header"
          style={{ ...body, flex: 1, fontSize: 27, fontWeight: '700' }}
        >
          Listen &amp; Match
        </Text>
        <Action label="Exit" press={close} />
      </View>
      {running ? (
        <Round count={count} reset={() => setRunning(false)} />
      ) : (
        <>
          <Text style={body}>
            Listen to a word. Pick the word you heard. Take as long as you need.
          </Text>
          <Text style={{ ...body, fontWeight: '600' }}>How many choices?</Text>
          {([2, 3, 4] as const).map((n) => (
            <Action key={n} label={n + ' words'} selected={n === count} press={() => setCount(n)} />
          ))}
          <Action primary label="Start practice" press={() => setRunning(true)} />
          <Text style={body}>
            4 rounds · English (US) · No recording. Results clear when you leave.
          </Text>
          <Text style={body}>Development preview. Words and audio await clinical review.</Text>
        </>
      )}
    </ScrollView>
  );
}

function Round({ count, reset }: { count: 2 | 3 | 4; reset: () => void }) {
  const { colors } = useAppTheme();
  const [s, dispatch] = useReducer(reduce, count, start);
  const [reader, setReader] = useState(true);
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
      if (value) dispatch({ type: 'reader' });
    });
    const change = AppState.addEventListener('change', (state) => {
      if (state !== 'active') dispatch({ type: 'interrupt' });
    });
    const blur =
      Platform.OS === 'android'
        ? AppState.addEventListener('blur', () => dispatch({ type: 'interrupt' }))
        : undefined;
    return () => {
      current = false;
      change.remove();
      blur?.remove();
      readerChange.remove();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    return playOnce(
      () => createAudioPlayer(clips[item.target][s.slow ? 1 : 0]),
      (ok) => dispatch({ type: 'end', request: s.request, ok }),
    );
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
    if (Platform.OS === 'ios' && !playing) AccessibilityInfo.announceForAccessibility(message);
  }, [message, playing]);

  const tally = (kind: typeof result) => s.results.filter((r) => r === kind).length;
  return (
    <>
      {item && (
        <Text style={body}>
          Round {s.index + 1} of {s.deck.length} · {count} choices
        </Text>
      )}
      <View style={{ padding: 20, backgroundColor: colors.primaryContainer, borderRadius: 20 }}>
        <Text
          accessibilityLiveRegion="polite"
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
          {!playing && (s.audio === 'heard' || s.clue) && (
            <View style={row}>
              {item.choices.map((word) => (
                <Action
                  key={word}
                  grow
                  label={word}
                  press={() => dispatch({ type: 'answer', word, assisted: reader })}
                />
              ))}
            </View>
          )}
          {!s.clue && <Action label="Show word" press={() => dispatch({ type: 'clue' })} />}
          <Text style={body}>
            {reader || s.readerUsed || s.clue || s.interrupted
              ? 'This round counts as supported practice.'
              : 'Replay as often as you like. Showing the word counts as support.'}
          </Text>
          <Action label="Skip word" press={() => dispatch({ type: 'skip' })} />
        </>
      )}
    </>
  );
}

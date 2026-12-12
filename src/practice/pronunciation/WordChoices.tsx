import React, { useCallback, useMemo, useState } from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAppTheme } from '../../theme';
import { createPlayback, type Clip, type Playback, type Voice, type Word } from './playback';
import { openClip, prepare } from './native';

type Props = {
  deckKey: string;
  words: readonly Word[];
  clips: readonly Clip[];
  voices?: readonly Voice[];
  selected?: string;
  onSelect: (id: string) => void;
  review?: boolean;
};

const englishMessages = {
  idle: '', loading: 'Loading audio', playing: 'Playing',
  unavailable: 'Audio unavailable', interrupted: 'Stopped. Tap to replay.',
};

export function WordChoices({ deckKey, words, clips, voices, selected, onSelect, review }: Props) {
  const locale = words[0]?.locale;
  const es = locale === 'es-419';
  const messages = es ? {
    idle: '', loading: 'Cargando', playing: 'Reproduciendo',
    unavailable: 'Audio no disponible', interrupted: 'Toca para repetir.',
  } : englishMessages;
  const play = es ? 'Escuchar' : 'Play';
  const select = es ? 'Elegir' : 'Select';
  const { colors } = useAppTheme();
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<{ id: string; state: Playback }>({ id: '', state: 'idle' });
  const playback = useMemo(() => createPlayback(prepare, openClip,
    (id, state) => setStatus({ id, state }), { clips, voices, preview: __DEV__ && review }),
    [clips, voices, deckKey, review]);

  useFocusEffect(useCallback(() => {
    setStatus({ id: '', state: 'idle' });
    const change = AppState.addEventListener('change', state => {
      if (state !== 'active') playback.stop();
    });
    const blur = Platform.OS === 'android' ? AppState.addEventListener('blur', playback.stop) : undefined;
    return () => {
      change.remove();
      blur?.remove();
      playback.dispose();
    };
  }, [playback]));

  const running = status.state === 'loading' || status.state === 'playing';
  const control = { minHeight: 52, padding: 14, borderRadius: 16, justifyContent: 'center' as const };
  const label = { fontSize: 18, fontWeight: '600' as const, color: colors.primary };
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Pressable accessibilityRole="switch" accessibilityLanguage={locale} accessibilityLabel={es ? 'Audio de palabras' : 'Word audio'}
          accessibilityState={{ checked: !muted }}
          onPress={() => {
            playback.stop();
            setStatus({ id: '', state: 'idle' });
            setMuted(!muted);
          }} style={{ ...control, backgroundColor: colors.surfaceVariant }}>
          <Text style={{ ...label, color: colors.onSurfaceVariant }}>{es ? (muted ? 'Sin sonido' : 'Con sonido') : (muted ? 'Sound off' : 'Sound on')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLanguage={locale} accessibilityLabel={es ? 'Parar el audio' : 'Stop word audio'}
          disabled={!running} accessibilityState={{ disabled: !running }}
          style={control} onPress={playback.stop}>
          <Text style={{ ...label, color: running ? colors.primary : colors.onSurfaceVariant }}>{es ? 'Parar' : 'Stop'}</Text>
        </Pressable>
      </View>
      {words.map(word => {
        const chosen = word.id === selected;
        const state = status.id === word.id ? status.state : 'idle';
        return (
          <View key={word.id} style={{ borderWidth: 2, borderRadius: 22, padding: 8,
            borderColor: chosen ? colors.primary : colors.outlineVariant, gap: 4 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Pressable accessibilityRole="button" accessibilityLanguage={word.locale} accessibilityLabel={play + ' ' + word.text}
                accessibilityState={{ disabled: muted, busy: state === 'loading' }}
                disabled={muted} onPress={() => {
                  if (AppState.currentState === 'active') void playback.play(word);
                }} style={{ ...control, flexGrow: 1, maxWidth: '100%' }}>
                <Text accessibilityLanguage={word.locale}
                  style={{ fontWeight: '700', fontSize: 26, color: colors.onSurface }}>{word.text}</Text>
                <Text style={{ ...label, fontSize: 16 }}>
                  {muted ? (es ? 'Sin sonido' : 'Sound off') : state === 'playing' || state === 'loading' ? messages[state] : play}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLanguage={word.locale} accessibilityLabel={select + ' ' + word.text}
                accessibilityState={{ selected: chosen }} onPress={() => onSelect(word.id)}
                style={{ ...control, maxWidth: '100%', minWidth: 112, alignItems: 'center',
                  backgroundColor: chosen ? colors.primary : colors.primaryContainer }}>
                <Text style={{ ...label, color: chosen ? colors.onPrimary : colors.onPrimaryContainer }}>
                  {chosen ? (es ? 'Elegido' : 'Selected') : select}
                </Text>
              </Pressable>
            </View>
            {(state === 'unavailable' || state === 'interrupted') && (
              <Text accessibilityLiveRegion="polite" accessibilityRole={state === 'unavailable' ? 'alert' : 'text'}
                style={{ padding: 6, fontSize: 17, color: colors.onSurface }}>{messages[state]}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

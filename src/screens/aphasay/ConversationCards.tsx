import React, { useCallback, useState } from 'react';
import {
  AppState, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { useFabBottomOffset } from '../../app/FloatingTabBar';
import { useAppTheme } from '../../theme';
import { cleanPhrase, createPlayer, groups, limit, type Status } from './conversation';

type Group = typeof groups[number];
type Card = readonly [string, string];

export function ConversationCards() {
  const bottom = useFabBottomOffset();
  const { colors } = useAppTheme();
  const [group, setGroup] = useState<Group>();
  const [card, setCard] = useState<Card>();
  const [custom, setCustom] = useState<Card[]>([]);
  const [draft, setDraft] = useState<string>();
  const [status, setStatus] = useState<Status>('ready');
  const [player] = useState(() => createPlayer(Speech, setStatus));

  const clear = useCallback(() => {
    player.stop();
    setStatus('ready');
    setGroup(undefined);
    setCustom([]);
    setCard(undefined);
    setDraft(undefined);
  }, [player]);

  useFocusEffect(useCallback(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active') clear();
    });
    return () => {
      listener.remove();
      clear();
    };
  }, [clear]));

  function show(next?: Card) {
    player.stop();
    setStatus('ready');
    setDraft(undefined);
    setCard(next);
  }

  function button(label: string, action: () => void, icon = '', primary = false, disabled = false) {
    return (
      <Pressable key={label} accessibilityRole="button" accessibilityLabel={label}
        accessibilityState={{ disabled }} disabled={disabled} onPress={action}
        style={({ pressed }) => [styles.button, {
          backgroundColor: primary ? colors.primary : colors.surface,
          borderColor: primary ? colors.primary : colors.outline,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        }]}>
        {icon ? <Text accessible={false} style={[styles.icon, { color: primary ? colors.onPrimary : colors.onSurface }]}>{icon}</Text> : null}
        <Text style={[styles.label, { color: primary ? colors.onPrimary : colors.onSurface }]}>
          {label}
        </Text>
      </Pressable>
    );
  }

  const editing = draft !== undefined;
  const phrase = cleanPhrase(draft ?? '');
  const speaking = status === 'speaking';
  const mode = editing ? 'edit' : card ? 'show' : group ? 'list' : 'choose';
  const note = [styles.note, { color: colors.onSurfaceVariant }];
  const title = editing ? 'Write a message' : group?.name ?? 'Who are you talking to?';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView key={mode} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingBottom: mode === 'show' ? 20 : bottom }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.onSurface }]}>
          {title}
        </Text>
        {!group ? (
          <>
            <Text style={note}>Choose a person. Show a card or tap Speak.</Text>
            {groups.map(item => button(item.name, () => setGroup(item), item.icon))}
          </>
        ) : editing ? (
          <>
            <TextInput multiline autoFocus autoCorrect={false} autoComplete="off"
              importantForAutofill="no" spellCheck={false} maxLength={limit}
              accessibilityLabel="Your message" value={draft} onChangeText={setDraft}
              style={[styles.input, { color: colors.onSurface, borderColor: colors.primary }]} />
            <Text style={note}>{draft.length} / {limit} characters</Text>
            {button('Show card', () => {
              if (!phrase) return;
              const next: Card = [phrase === card?.[1] ? card[0] : '💬', phrase];
              const others = custom.filter(item => item !== card && item[1] !== phrase);
              setCustom(group.phrases.some(item => item[1] === phrase) ? others : [next, ...others]);
              show(next);
            }, '✓', true, !phrase)}
            {button('Cancel', () => setDraft(undefined))}
          </>
        ) : card ? (
          <>
            <View accessible accessibilityLabel={card[1]} accessibilityLiveRegion="polite"
              style={[styles.card, { backgroundColor: colors.primaryContainer }]}>
              <Text accessible={false} style={styles.symbol}>{card[0]}</Text>
              <Text style={[styles.message, { color: colors.onPrimaryContainer }]}>{card[1]}</Text>
            </View>
            <Text style={note}>Speak uses your device’s speech service. It may use a network.</Text>
            {status === 'error' && (
              <Text accessibilityRole="alert" style={[styles.note, { color: colors.error }]}>
                Speech unavailable. Show this card or try again.
              </Text>
            )}
            {button('Edit words', () => { player.stop(); setDraft(card[1]); }, '✍️')}
            {button('More cards', () => show(), '←')}
            {button('End conversation', clear)}
          </>
        ) : (
          <>
            {button('Write my own', () => setDraft(''), '＋', true)}
            {[...custom, ...group.phrases].map(item => button(item[1], () => show(item), item[0]))}
            {button('Change person and clear', clear, '←')}
          </>
        )}
        {!card || editing ? (
          <Text style={note}>Your words clear when you change people, leave this screen or switch apps.</Text>
        ) : null}
      </ScrollView>
      {card && !editing && (
        <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: bottom }}>
          {button(speaking ? 'Stop' : 'Speak', () => {
            if (speaking) player.stop();
            else void player.play(card[1]);
          }, speaking ? '■' : '🔊', true)}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  title: { fontSize: 29, fontWeight: '700' },
  note: { fontSize: 18 },
  button: {
    flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64,
    padding: 16, borderWidth: 1, borderRadius: 18,
  },
  icon: { fontSize: 26 },
  label: { fontSize: 21, fontWeight: '600', flexShrink: 1 },
  card: { padding: 24, borderRadius: 24, alignItems: 'center', gap: 14 },
  symbol: { fontSize: 60 },
  message: { fontSize: 34, fontWeight: '700', textAlign: 'center' },
  input: { padding: 14, borderWidth: 2, borderRadius: 16, minHeight: 140, fontSize: 24, textAlignVertical: 'top' },
});

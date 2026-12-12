import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo, AppState, findNodeHandle, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { useFabBottomOffset } from '../../app/FloatingTabBar';
import { useAppTheme } from '../../theme';
import { cleanPhrase, createPlayer, groups, limit, type Card, type Status } from './conversation';

type Group = typeof groups[number];
const headingFocusProps = Platform.OS === 'web' ? { tabIndex: -1 as const } : {};


export function ConversationCards() {
  const bottom = useFabBottomOffset();
  const { colors } = useAppTheme();
  const focusTarget = useRef<Text>(null);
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

  function button(label: string, action: () => void, options: {
    icon?: string; primary?: boolean; disabled?: boolean; description?: string; key?: string;
  } = {}) {
    const { icon, primary, disabled, description, key = label } = options;
    return (
      <Pressable key={key} accessibilityRole="button" accessibilityLabel={description ? `${label}. ${description}` : label}
        accessibilityState={{ disabled }} disabled={disabled} onPress={action}
        style={({ pressed }) => [styles.button, {
          backgroundColor: primary ? colors.primary : colors.surface,
          borderColor: primary ? colors.primary : colors.outline,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        }]}>
        {icon ? <Text accessible={false} aria-hidden style={[styles.icon, { color: primary ? colors.onPrimary : colors.onSurface }]}>{icon}</Text> : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: primary ? colors.onPrimary : colors.onSurface }]}>
            {label}
          </Text>
          {description && <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>{description}</Text>}
        </View>
      </Pressable>
    );
  }

  const editing = draft !== undefined;
  const phrase = cleanPhrase(draft ?? '');
  const speaking = status === 'speaking';
  const mode = editing ? 'edit' : card ? 'show' : group ? 'list' : 'choose';
  const note = [styles.note, { color: colors.onSurfaceVariant }];
  const title = editing ? 'Write a message' : group?.name ?? 'Who are you talking to?';

  useEffect(() => {
    if (mode === 'edit') return; // The input takes focus in the editor.
    const frame = requestAnimationFrame(() => {
      const target = focusTarget.current;
      if (!target) return;
      if (Platform.OS === 'web') target.focus();
      else {
        const tag = findNodeHandle(target);
        if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [mode, card, group]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView key={mode} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingBottom: mode === 'show' ? 20 : bottom }]}>
        {mode !== 'show' && (
          <Text ref={focusTarget} {...headingFocusProps} accessible accessibilityRole="header"
            style={[styles.title, { color: colors.onSurface }]}>
            {title}
          </Text>
        )}
        {!group ? (
          <>
            <Text style={note}>Choose who you’re talking to.</Text>
            {groups.map(item => button(item.name, () => setGroup(item), { icon: item.icon, description: item.description }))}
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
              setCustom(group.sections.some(section => section.cards.some(item => item[1] === phrase)) ? others : [next, ...others]);
              show(next);
            }, { primary: true, disabled: !phrase })}
            {button('Cancel', () => setDraft(undefined))}
          </>
        ) : card ? (
          <>
            <View style={[styles.card, { backgroundColor: colors.primaryContainer }]}>
              <Text accessible={false} accessibilityElementsHidden importantForAccessibility="no"
                aria-hidden style={styles.symbol}>{card[0]}</Text>
              <Text ref={focusTarget} {...headingFocusProps} accessible accessibilityRole="header"
                style={[styles.message, { color: colors.onPrimaryContainer }]}>{card[1]}</Text>
            </View>
            {button('Edit words', () => { player.stop(); setDraft(card[1]); }, { icon: '✍️' })}
            {button('Back to phrases', () => show(), { icon: '←' })}
            {button('End conversation', clear)}
          </>
        ) : (
          <>
            <Text style={note}>Choose a phrase to show it. Tap Speak to read it aloud.</Text>
            {button('Write my own', () => setDraft(''), { icon: '＋', primary: true })}
            {custom.length > 0 && (
              <View style={styles.section}>
                <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.onSurface }]}>
                  Your phrases
                </Text>
                {custom.map(item => button(item[1], () => show(item), { icon: item[0], key: `custom:${item[1]}` }))}
              </View>
            )}
            {group.sections.map(section => (
              <View key={section.title} style={styles.section}>
                <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.onSurface }]}>
                  {section.title}
                </Text>
                {section.cards.map(item => button(item[1], () => show(item), { icon: item[0] }))}
              </View>
            ))}
            {button('Change person and clear', clear, { icon: '←' })}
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
          }, { icon: speaking ? '■' : '🔊', primary: true, key: 'playback' })}
          <Text accessibilityLiveRegion="polite"
            style={[styles.speechNote, { color: status === 'error' ? colors.error : colors.onSurfaceVariant }]}>
            {status === 'error'
              ? 'Speech unavailable. Show the card or try again.'
              : speaking
                ? 'Playing message…'
                : 'Device speech may use a network.'}
          </Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 14 },
  title: { fontSize: 29, fontWeight: '700' },
  note: { fontSize: 17 },
  speechNote: { fontSize: 16, marginTop: 6 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 19, fontWeight: '700', marginTop: 8 },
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

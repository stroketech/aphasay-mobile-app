import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../theme';
import { home, modes, type Item, type Pack, type Row } from './model';

type Props = {
  pack: Pack;
  rows: Row[];
  guest: boolean;
  status: 'ready' | 'loading' | 'error' | 'saving';
  start: (item: Item) => void;
  reset: () => void;
  retry: () => void;
};

export function PracticeHome({ pack, rows, guest, status, start, reset, retry }: Props) {
  const { colors: c } = useAppTheme();
  const [hidden, setHidden] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [limit, setLimit] = useState(3);
  const model = home(pack, rows, Date.now());
  const { goals, recent, total, suggestion } = model;
  const body = [s.body, { color: c.onSurfaceVariant }];
  const card = [s.card, { borderColor: c.outlineVariant }];
  const title = (text: string) => (
    <Text accessibilityRole="header" style={[s.title, { color: c.onSurface }]}>{text}</Text>
  );
  const action = (label: string, run: () => void, danger = false) => (
    <Pressable accessibilityRole="button" onPress={run} style={s.action}>
      <Text style={[s.link, { color: danger ? c.error : c.primary }]}>{label}</Text>
    </Pressable>
  );
  const choose = (item: Item, featured = false) => (
    <Pressable key={item.id} accessibilityRole="button" onPress={() => start(item)}
      accessibilityLabel={item.label} accessibilityHint={modes[item.modality]}
      style={({ pressed }) => [s.goal, {
        backgroundColor: featured ? c.primary : c.primaryContainer, opacity: pressed ? 0.7 : 1,
      }]}>
      <Text style={[s.link, { flex: 1, color: featured ? c.onPrimary : c.onPrimaryContainer }]}>
        {item.label}
      </Text>
      <Text accessible={false} style={{ fontSize: 26, color: featured ? c.onPrimary : c.primary }}>›</Text>
    </Pressable>
  );
  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={s.page}>
      <Text accessibilityRole="header" style={[s.heading, { color: c.onSurface }]}>Language practice</Text>
      <Text style={body}>Choose an activity. Take your time.</Text>
      {goals.map(item => choose(item))}
      {suggestion && !hidden && status === 'ready' && (
        <View style={[s.card, { backgroundColor: c.secondaryContainer, borderColor: c.secondaryContainer }]}>
          {title('Try another example')}
          <Text style={body}>{suggestion.why}</Text>
          {choose(suggestion.item, true)}
          {action('Dismiss', () => setHidden(true))}
        </View>
      )}
      {title('Last 7 days')}
      {status === 'error' ? (
        <View accessibilityLiveRegion="polite">
          <Text style={body}>History is unavailable. You can still practice without saving.</Text>
          {action('Reload history', retry)}
        </View>
      ) : status !== 'ready' ? (
        <Text accessibilityLiveRegion="polite" style={body}>{status === 'loading' ? 'Loading history…' : 'Saving…'}</Text>
      ) : recent.length === 0 ? (
        <Text style={body}>{rows.length ? 'No sessions in the last 7 days.' : 'No sessions yet. Choose any activity above.'}</Text>
      ) : (
        <View style={card}>
          <Text style={[s.link, { color: c.primary }]}>{recent.length} {recent.length === 1 ? 'session' : 'sessions'}</Text>
          {Object.entries(labels).map(([key, label]) => (
            <View key={key} accessible style={s.line}>
              <Text style={[...body, { flex: 1 }]}>{label}</Text>
              <Text style={[s.link, { color: c.onSurface }]}>{total(key as Row['result'])}</Text>
            </View>
          ))}
          <View style={{ borderTopWidth: 1, borderColor: c.outlineVariant, paddingTop: 10 }}>
            <Text style={body}>{cues(recent)}</Text>
            <Text style={body}>Clues and replays are there to help.</Text>
          </View>
        </View>
      )}
      <Text style={body}>{guest ? 'History clears when you leave language practice.' :
        'Up to 100 sessions for this pack on this device. These counts describe practice only.'}</Text>
      {model.rows.length > 0 && status === 'ready' && <>
        {title('Session history')}
        {model.rows.slice(0, limit).map(row => (
          <View key={row.sessionId} style={card} accessible>
            <Text style={body}>{new Date(row.at).toLocaleDateString(pack.locale, { month: 'short', day: 'numeric', year: 'numeric' })} · {modes[row.modality]}</Text>
            <Text style={[s.link, { color: c.onSurface }]}>{pack.items.find(i => i.id === row.itemId && i.modality === row.modality)?.label}</Text>
            <Text style={body}>{labels[row.result]} · {cues([row])}</Text>
          </View>
        ))}
        {limit < model.rows.length && action('Show more sessions', () => setLimit(limit + 5))}
      </>}
      {(rows.length > 0 || status === 'error') && (status === 'ready' || status === 'error') &&
        (confirm ? <View style={card}>
          {title('Clear this pack’s history?')}
          <Text style={body}>This removes saved sessions and suggestions for this pack. You can’t undo it.</Text>
          {action('Keep history', () => setConfirm(false))}
          {action('Clear history', () => { setConfirm(false); setLimit(3); reset(); }, true)}
        </View> : action('Reset practice history', () => setConfirm(true), true))}
    </ScrollView>
  );
}

const labels = {
  independent: 'Independent', supported: 'With support', 'not-yet': 'Tried, not yet',
  unscored: 'Unscored', skip: 'Skipped',
};
function cues(rows: Row[]) {
  const clues = rows.reduce((sum,r) => sum + r.clues, 0);
  const replays = rows.reduce((sum,r) => sum + r.replays, 0);
  return [clues === 1 ? '1 clue' : clues + ' clues', replays === 1 ? '1 replay' : replays + ' replays'].join(' · ');
}
const s = StyleSheet.create({
  page: { padding: 20, paddingBottom: 48, gap: 12 },
  heading: { fontWeight: '700', fontSize: 30 },
  title: { fontSize: 22, fontWeight: '700', marginTop: 4 },
  body: { fontSize: 17 },
  link: { fontWeight: '600', fontSize: 18 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18,
    paddingVertical: 12, borderRadius: 16, minHeight: 60 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 10 },
  line: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  action: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});

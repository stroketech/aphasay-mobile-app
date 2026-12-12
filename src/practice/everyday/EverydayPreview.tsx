import React, { useEffect, useMemo, useState } from 'react';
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
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { createAudioPlayer } from 'expo-audio';
import { useAppTheme } from '../../theme';
import catalog from './packs.json';
import { clips } from './clips';
import * as runtime from '../runtime';
import { readingDraft } from './reading';
import { practice, skipped, type Action } from './practice';
import { playback, type AudioState, type Track } from './playback';

const engine = practice(runtime);

type Pack = (typeof catalog.packs)[number];
type Control = {
  label: string;
  press: () => void;
  primary?: boolean;
  icon?: string;
  checked?: boolean;
};

function Button({ label, press, primary, icon, checked }: Control) {
  const { colors } = useAppTheme();
  const color = primary ? colors.onPrimary : colors.onSurface;
  return (
    <Pressable
      accessibilityRole={checked === undefined ? 'button' : 'switch'}
      accessibilityState={checked === undefined ? undefined : { checked }}
      accessibilityLabel={label}
      onPress={press}
      style={({ pressed }) => ({
        backgroundColor: primary ? colors.primary : colors.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: primary ? colors.primary : colors.outline,
        minHeight: 56,
        padding: 14,
        gap: 12,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {icon && (
        <Icon
          name={icon as React.ComponentProps<typeof Icon>['name']}
          size={26}
          color={primary ? color : colors.primary}
          accessible={false}
        />
      )}
      <Text style={{ color, fontSize: 19, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

export function EverydayPreview() {
  const [visible, show] = useState(false);
  if (!__DEV__) return null;
  return (
    <>
      <Button label="Language practice preview" press={() => show(true)} />
      {visible && (
        <Modal visible onRequestClose={() => show(false)}>
          <Review close={() => show(false)} />
        </Modal>
      )}
    </>
  );
}

function Review({ close }: { close: () => void }) {
  const [pack, choose] = useState<Pack>();
  const [subset, setSubset] = useState<Pack['items']>();
  const items = subset ?? pack?.items;
  const deck = useMemo(
    () => items && readingDraft(items, catalog.locale, catalog.source_version),
    [items],
  );
  const [step, update] = useState(engine.start);
  const [slow, setSlow] = useState(false);
  const [audio, report] = useState<AudioState>('idle');
  const player = useMemo(() => playback(createAudioPlayer, report), []);
  const { round, attempts } = step.session;
  const index = attempts.length;
  const item = items?.[index];
  const task = deck?.items[index];
  const remaining = skipped(items ?? [], step.session);
  const { colors } = useAppTheme();
  const body = { fontSize: 20, color: colors.onSurface };
  const title = { ...body, fontSize: 26, fontWeight: '700' as const };
  const matched = task && runtime.complete(task.response, round);
  const example = round.reveal || matched;
  const cue = task && round.hintShown && !example ? task.hint : '';
  const feedback = matched
    ? round.reveal
      ? 'That fits the example.'
      : round.hintShown
        ? 'That fits. You used a clue.'
        : 'That fits.'
    : step.retried
      ? round.hintShown
        ? 'Try the other choice.'
        : 'Try again or use a clue.'
      : '';
  const notice = [feedback, cue, example && item?.model_cue].filter(Boolean).join(' ');
  const heading = task?.title ?? (pack ? 'End of this topic' : 'Language practice');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') player.stop();
    });
    return () => {
      sub.remove();
      player.stop();
    };
  }, [player]);

  useEffect(() => {
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(heading);
  }, [heading]);
  useEffect(() => {
    if (notice && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(notice);
  }, [notice]);

  function act(action: Action) {
    if (!task || !deck) return;
    if (action.type !== 'listen') player.stop();
    update((current) =>
      current === step ? engine.advance(deck, current, task.id, action) : current,
    );
  }
  function open(next?: Pack, selected?: Pack['items']) {
    player.stop();
    update(engine.start());
    setSubset(selected);
    choose(next);
  }
  function listen(track: Track) {
    if (!item || (track === 'example' && !example)) return;
    if (audio === track) return player.stop();
    act({ type: 'listen' });
    player.play(
      clips[track === 'prompt' ? item.audio_asset_id : item.model_audio_asset_id],
      track,
      slow,
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        key={task?.id ?? pack?.id ?? 'menu'}
        contentContainerStyle={{ padding: 20, gap: 12 }}
      >
        <Button
          label="Exit practice"
          press={() => {
            player.stop();
            close();
          }}
          icon="close"
        />
        <Text style={{ fontSize: 16, color: colors.onSurface }}>
          Draft • Awaiting clinical review
        </Text>
        {task && pack && items && (
          <Text style={{ fontSize: 17, color: colors.onSurface }}>
            {pack.title} · {index + 1} of {items.length}
          </Text>
        )}
        <Text accessibilityRole="header" style={title}>
          {heading}
        </Text>
        {!pack ? (
          <>
            <Text style={body}>Choose a topic. Take your time.</Text>
            {catalog.packs.map((p) => (
              <Button key={p.id} label={p.title} icon={p.visual_asset_id} press={() => open(p)} />
            ))}
          </>
        ) : item && task && items ? (
          <>
            <View
              style={{
                backgroundColor: colors.primaryContainer,
                padding: 18,
                gap: 10,
                borderRadius: 18,
              }}
            >
              <Icon
                name={pack.visual_asset_id as React.ComponentProps<typeof Icon>['name']}
                accessible={false}
                size={34}
                color={colors.onPrimaryContainer}
              />
              {item.stimulus.split('. ').map((line, i, lines) => (
                <Text key={i} style={{ ...body, color: colors.onPrimaryContainer }}>
                  {line}
                  {i < lines.length - 1 ? '.' : ''}
                </Text>
              ))}
            </View>
            <Text style={{ ...body, fontWeight: '700' }}>{item.prompt}</Text>
            <Button
              icon={audio === 'prompt' ? 'stop' : 'volume-high'}
              label={audio === 'prompt' ? 'Stop audio' : step.listened ? 'Listen again' : 'Listen'}
              press={() => listen('prompt')}
            />
            {audio === 'failed' && (
              <Text accessibilityRole="alert" style={body}>
                Audio unavailable. You can still read and choose.
              </Text>
            )}
            <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
              {!!feedback && <Text style={body}>{feedback}</Text>}
              {!!cue && <Text style={body}>Clue · {cue}</Text>}
              {example && (
                <Text style={title}>
                  {matched ? '' : 'Example · '}
                  {item.model_cue}
                </Text>
              )}
            </View>
            {example && (
              <Button
                icon={audio === 'example' ? 'stop' : 'volume-high'}
                label={audio === 'example' ? 'Stop example' : 'Hear the example'}
                press={() => listen('example')}
              />
            )}
            {matched ? (
              <Button
                primary
                label={index + 1 === items.length ? 'Finish' : 'Next'}
                press={() => act({ type: 'next' })}
              />
            ) : (
              <>
                {task.response.options.map((option) => (
                  <Button
                    key={option.id}
                    primary
                    label={option.label}
                    press={() => act({ type: 'tap', id: option.id })}
                  />
                ))}
                {!round.reveal && (
                  <Button
                    label={round.hintShown ? 'Show an example' : 'Show a clue'}
                    icon="lightbulb-outline"
                    press={() => act({ type: 'hint' })}
                  />
                )}
                <Button label="Skip" press={() => act({ type: 'skip' })} />
              </>
            )}
            <Button
              icon={slow ? 'toggle-switch' : 'toggle-switch-off-outline'}
              checked={slow}
              label="Slower audio"
              press={() => {
                player.stop();
                setSlow(!slow);
              }}
            />
          </>
        ) : (
          <>
            <Text style={body}>{pack.title}</Text>
            {remaining.length > 0 && (
              <>
                <Button
                  label="Practice skipped items"
                  primary
                  press={() => open(pack, remaining)}
                />
              </>
            )}
            <Button label="Practice whole topic again" press={() => open(pack)} />
            {remaining.length > 0 && (
              <>
                <Text accessibilityRole="header" style={body}>
                  Skipped this time
                </Text>
                {remaining.map((i) => (
                  <Text key={i.exercise_id} style={body}>
                    {i.goal}
                  </Text>
                ))}
              </>
            )}
            <Text style={body}>Nothing is saved when you leave.</Text>
          </>
        )}
        {pack && <Button label="Choose another topic" press={() => open()} />}
      </ScrollView>
    </SafeAreaView>
  );
}

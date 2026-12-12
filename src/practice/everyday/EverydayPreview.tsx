import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from '@expo/vector-icons/MaterialCommunityIcons';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useAppTheme } from '../../theme';
import catalog from './packs.json';
import { clips } from './clips';
import { advance, start, type Action } from './practice';

type Pack = typeof catalog.packs[number];
type Control = {
  label: string;
  press: () => void;
  primary?: boolean;
  icon?: string;
};

function Button({ label, press, primary, icon }: Control) {
  const { colors } = useAppTheme();
  const color = primary ? colors.onPrimary : colors.onSurface;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={press}
      style={({ pressed }) => ({
        backgroundColor: primary ? colors.primary : colors.surface,
        borderRadius: 16, borderWidth: 1, borderColor: primary ? colors.primary : colors.outline,
        minHeight: 56, padding: 14, gap: 12, flexDirection: 'row', alignItems: 'center',
        opacity: pressed ? 0.65 : 1,
      })}>
      {icon && <Icon name={icon as React.ComponentProps<typeof Icon>['name']}
        size={26} color={primary ? color : colors.primary} accessible={false} />}
      <Text style={{ color, fontSize: 19, fontWeight: '600', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

function Listen({ asset }: { asset: string }) {
  const player = useRef<AudioPlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const { colors } = useAppTheme();

  function stop() {
    const previous = player.current;
    player.current = null;
    previous?.remove();
    setPlaying(false);
  }

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') stop();
    });
    return () => {
      sub.remove();
      stop();
    };
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (player.current && !player.current.isLoaded) {
        stop();
        setFailed(true);
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, [playing]);

  function toggle() {
    if (player.current) return stop();
    setFailed(false);
    try {
      if (clips[asset] == null) throw new Error('Missing clip');
      const p = createAudioPlayer(clips[asset]);
      player.current = p;
      p.addListener('playbackStatusUpdate', status => {
        if (player.current === p && status.didJustFinish) stop();
      });
      setPlaying(true);
      p.play();
    } catch {
      stop();
      setFailed(true);
    }
  }
  return <>
    <Button icon={playing ? 'stop' : 'volume-high'} label={playing ? 'Stop audio' : 'Listen'} press={toggle} />
    {failed && <Text accessibilityRole="alert" style={{ color: colors.onSurface, fontSize: 18 }}>
      Audio unavailable. Read the text above.
    </Text>}
  </>;
}

function Review({ close }: { close: () => void }) {
  const [pack, choose] = useState<Pack>();
  const [step, update] = useState(start);
  const item = pack?.items[step.index];
  const { colors } = useAppTheme();
  const body = { fontSize: 20, color: colors.onSurface };
  const title = { ...body, fontSize: 26, fontWeight: '700' as const };
  const matched = step.answer === 'matched';
  const feedback = matched
    ? step.cue ? 'That fits. You used a clue.' : step.retried ? 'That fits. You tried again.' : 'That fits.'
    : step.answer === 'retry' ? 'Try again or ask for a clue.' : '';
  const cue = item && step.cue ? (step.cue === 1 ? item.semantic_cue : item.model_cue) : '';
  const notice = [cue, feedback].filter(Boolean).join(' ');
  useEffect(() => {
    if (notice && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(notice);
  }, [notice]);

  function act(action: Action) {
    update(current => current === step ? advance(current, action) : current);
  }
  function open(next?: Pack) {
    update(start);
    choose(next);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView key={item?.exercise_id ?? pack?.id ?? 'menu'}
        contentContainerStyle={{ padding: 20, gap: 12 }}>
        <Button label="Exit practice" press={close} icon="close" />
        <Text style={{ fontSize: 16, color: colors.onSurface }}>Draft • Awaiting clinical review</Text>
        {!pack ? <>
          <Text accessibilityRole="header" style={title}>Language practice</Text>
          <Text style={body}>Choose a topic. Take your time.</Text>
          {catalog.packs.map(p => <Button key={p.id} label={p.title} icon={p.visual_asset_id} press={() => open(p)} />)}
        </> : item ? <>
          <Text style={{ fontSize: 17, color: colors.onSurface }}>{pack.title} · {step.index + 1} of {pack.items.length}</Text>
          <Text accessibilityRole="header" style={title}>{item.goal}</Text>
          <View style={{ backgroundColor: colors.primaryContainer, padding: 18, gap: 10, borderRadius: 18 }}>
            <Icon name={pack.visual_asset_id as React.ComponentProps<typeof Icon>['name']}
              accessible={false} size={34} color={colors.onPrimaryContainer} />
            {item.stimulus.split('. ').map((line, index, lines) =>
              <Text key={line} style={{ ...body, color: colors.onPrimaryContainer }}>
                {line}{index < lines.length - 1 ? '.' : ''}
              </Text>)}
          </View>
          <Text style={{ ...body, fontWeight: '700' }}>{item.prompt}</Text>
          <Listen asset={item.audio_asset_id} />
          <View accessibilityLiveRegion="polite" style={{ gap: 4 }}>
            {!!cue && <Text style={body}>{step.cue === 1 ? 'Clue' : 'Example'} · {cue}</Text>}
            {!!feedback && <Text style={body}>{feedback}</Text>}
          </View>
          {matched ? <>
            <Text style={title}>{item.model_cue}</Text>
            <Button primary label={step.index + 1 === pack.items.length ? 'Finish' : 'Next'} press={() => act('next')} />
          </> : <>
            {item.response.choices.map(option => <Button key={option} primary label={option}
              press={() => act(item.response.accepted_answers.includes(option) ? 'match' : 'retry')} />)}
            {step.cue < 2 && <Button label={step.cue ? 'Show an example' : 'Show a clue'} icon="lightbulb-outline" press={() => act('hint')} />}
            <Button label="Skip" press={() => act('skip')} />
          </>}
        </> : <>
          <Text accessibilityRole="header" style={title}>End of this topic</Text>
          <Button label="Practice again" press={() => open(pack)} />
        </>}
        {pack && <Button label="Choose another topic" press={() => open()} />}
      </ScrollView>
    </SafeAreaView>
  );
}

export function EverydayPreview() {
  const [visible, show] = useState(false);
  if (!__DEV__) return null;
  return <>
    <Button label="Language practice preview" press={() => show(true)} />
    {visible && <Modal visible onRequestClose={() => show(false)}>
      <Review close={() => show(false)} />
    </Modal>}
  </>;
}

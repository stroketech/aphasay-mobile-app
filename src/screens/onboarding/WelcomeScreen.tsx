import React, { useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { Text, Avatar, Button } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing } from '../../theme';
import { OnboardingStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Welcome'>;

interface Slide {
  icon: string;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  {
    icon: 'message-text',
    title: 'Say a phrase',
    body: 'Open Speak, then Quick Phrases. Tap a greeting or a request to hear it aloud.',
  },
  {
    icon: 'heart-pulse',
    title: 'In an emergency',
    body: 'Call your local emergency number right away if you suspect a stroke. Do not wait for an app check.',
  },
  {
    icon: 'face-recognition',
    title: 'Selfie practice',
    body: 'Explore face and speech exercises. Camera access is optional during setup.',
  },
];

export function WelcomeScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / width);
    if (i !== index) setIndex(i);
  };

  const isLast = index === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      navigation.navigate('RoleSelect');
    } else {
      scrollRef.current?.scrollTo({ x: width * (index + 1), animated: true });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {SLIDES.map((slide) => (
          <ScrollView key={slide.title} style={{ width }} contentContainerStyle={styles.slide}>
            <Avatar.Icon
              icon={slide.icon}
              size={120}
              style={{ backgroundColor: theme.colors.primaryContainer }}
              color={theme.colors.onPrimaryContainer}
            />
            <Text variant="headlineLarge" style={styles.title}>
              {slide.title}
            </Text>
            <Text
              variant="bodyLarge"
              style={[styles.body, { color: theme.colors.onSurfaceVariant }]}
            >
              {slide.body}
            </Text>
          </ScrollView>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor:
                  i === index ? theme.colors.primary : theme.colors.outlineVariant,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Button mode="text" onPress={() => navigation.navigate('RoleSelect')}>
          Skip
        </Button>
        <Button
          mode="contained"
          icon={isLast ? 'arrow-right' : 'chevron-right'}
          onPress={handleNext}
          contentStyle={{ minHeight: 52, flexDirection: 'row-reverse' }}
        >
          {isLast ? 'Get started' : 'Next'}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  slide: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xxl * 2,
    alignItems: 'center',
  },
  title: { marginTop: Spacing.xl, textAlign: 'center' },
  body: { marginTop: Spacing.md, textAlign: 'center', lineHeight: 26 },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.lg,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
});

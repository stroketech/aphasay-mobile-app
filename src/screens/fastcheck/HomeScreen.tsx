import React from 'react';
import { View, StyleSheet, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, Avatar, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { FastCheckStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<FastCheckStackParamList, 'Home'>;

const SHAPE_LARGE = 28;
const SHAPE_MEDIUM = 20;

type FastCard = {
  letter: string;
  title: string;
  description: string;
  icon: string;
  tone: 'primary' | 'secondary' | 'tertiary' | 'error';
};

const FAST_CARDS: FastCard[] = [
  {
    letter: 'F',
    title: 'Face',
    description: 'Smile — does one side droop?',
    icon: 'emoticon-happy-outline',
    tone: 'primary',
  },
  {
    letter: 'A',
    title: 'Arms',
    description: 'Raise both arms — does one drift?',
    icon: 'arm-flex',
    tone: 'secondary',
  },
  {
    letter: 'S',
    title: 'Speech',
    description: 'Repeat a phrase — slurred?',
    icon: 'account-voice',
    tone: 'tertiary',
  },
  {
    letter: 'T',
    title: 'Time',
    description: 'Any sign — call 911 immediately',
    icon: 'clock-alert-outline',
    tone: 'error',
  },
];

export function HomeScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 320;
  const insets = useSafeAreaInsets();

  const tonePalette = (tone: FastCard['tone']) => {
    switch (tone) {
      case 'primary':
        return {
          bg: theme.colors.primaryContainer,
          fg: theme.colors.onPrimaryContainer,
          icon: theme.colors.primary,
          onIcon: theme.colors.onPrimary,
        };
      case 'secondary':
        return {
          bg: theme.colors.secondaryContainer,
          fg: theme.colors.onSecondaryContainer,
          icon: theme.colors.secondary,
          onIcon: theme.colors.onSecondary,
        };
      case 'tertiary':
        return {
          bg: theme.colors.tertiaryContainer,
          fg: theme.colors.onTertiaryContainer,
          icon: theme.colors.tertiary,
          onIcon: theme.colors.onTertiary,
        };
      case 'error':
        return {
          bg: theme.colors.errorContainer,
          fg: theme.colors.onErrorContainer,
          icon: theme.colors.error,
          onIcon: theme.colors.onError,
        };
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.md }]}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={[theme.colors.errorContainer, theme.colors.primaryContainer]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Avatar.Icon
          icon="heart-pulse"
          size={64}
          style={{ backgroundColor: theme.colors.error }}
          color={theme.colors.onError}
        />
        <Text
          variant="displaySmall"
          style={{ color: theme.colors.onErrorContainer, fontWeight: '700' }}
        >
          FAST Check
        </Text>
        <Text
          variant="bodyLarge"
          style={{ color: theme.colors.onErrorContainer, opacity: 0.85 }}
        >
          A 60-second screening for stroke signs
        </Text>
      </LinearGradient>

      <View style={[styles.grid, singleColumn && { flexDirection: 'column' }]}>
        {FAST_CARDS.map((card) => {
          const tone = tonePalette(card.tone);
          return (
            <View
              key={card.letter}
              style={[styles.tile,
                  singleColumn && { flexBasis: 'auto' }, { backgroundColor: tone.bg }]}
            >
              <View style={styles.tileTop}>
                <Avatar.Text
                  size={36}
                  label={card.letter}
                  labelStyle={{ fontWeight: '800', fontSize: 18 }}
                  style={{ backgroundColor: tone.icon }}
                  color={tone.onIcon}
                />
                <Avatar.Icon
                  icon={card.icon}
                  size={32}
                  style={{ backgroundColor: 'transparent' }}
                  color={tone.fg}
                />
              </View>
              <Text
                variant="titleLarge"
                style={{ color: tone.fg, fontWeight: '700' }}
              >
                {card.title}
              </Text>
              <Text variant="bodySmall" style={{ color: tone.fg, opacity: 0.8 }}>
                {card.description}
              </Text>
            </View>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('CheckFlow', { isPracticeMode: false })}
        style={({ pressed }) => [
          styles.cta,
          { transform: [{ scale: pressed ? 0.98 : 1 }] },
        ]}
      >
        <LinearGradient
          colors={[theme.colors.error, '#7A0007']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.ctaGradient}
        >
          <Avatar.Icon
            icon="alert-octagon"
            size={48}
            style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
            color={theme.colors.onError}
          />
          <View style={{ flex: 1 }}>
            <Text
              variant="titleLarge"
              style={{ color: theme.colors.onError, fontWeight: '700' }}
            >
              Run Check Now
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onError, opacity: 0.9 }}
            >
              Guided face, arm, and speech assessment
            </Text>
          </View>
          <Avatar.Icon
            icon="arrow-right"
            size={32}
            style={{ backgroundColor: 'transparent' }}
            color={theme.colors.onError}
          />
        </LinearGradient>
      </Pressable>

      <Button
        mode="outlined"
        icon="school-outline"
        onPress={() => navigation.navigate('PracticeMode')}
        contentStyle={{ minHeight: 52 }}
        style={styles.practiceBtn}
      >
        Practice the Test
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: 130,
    gap: Spacing.md,
  },
  hero: {
    borderRadius: SHAPE_LARGE,
    padding: Spacing.lg,
    gap: Spacing.sm,
    alignItems: 'flex-start',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    borderRadius: SHAPE_MEDIUM,
    padding: Spacing.md,
    gap: Spacing.xs,
    minHeight: 140,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  cta: {
    borderRadius: SHAPE_LARGE,
    overflow: 'hidden',
    marginTop: Spacing.sm,
  },
  ctaGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  practiceBtn: {
    borderRadius: 999,
  },
});

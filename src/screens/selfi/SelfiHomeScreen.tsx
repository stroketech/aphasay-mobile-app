import React from 'react';
import { View, StyleSheet, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, Avatar, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';
import { EXERCISES, type ExerciseTone } from './exerciseCatalogue';

type Props = NativeStackScreenProps<SelfiStackParamList, 'SelfiHome'>;

const SHAPE_LARGE = 28;
const SHAPE_MEDIUM = 20;

export function SelfiHomeScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 320;
  const insets = useSafeAreaInsets();
  const isCalibrated = useSelfiStore((s) => s.isCalibrated);
  const sessionCount = useSelfiStore((s) => s.sessionCount);

  const tonePalette = (tone: ExerciseTone) => {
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
      case 'success':
        return {
          bg: theme.custom.successContainer,
          fg: theme.custom.onSuccessContainer,
          icon: theme.custom.success,
          onIcon: theme.custom.onSuccess,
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
        colors={[theme.colors.tertiaryContainer, theme.colors.primaryContainer]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <Avatar.Icon
          icon="face-recognition"
          size={64}
          style={{ backgroundColor: theme.colors.tertiary }}
          color={theme.colors.onTertiary}
        />
        <Text
          variant="displaySmall"
          style={{ color: theme.colors.onTertiaryContainer, fontWeight: '700' }}
        >
          Selfie Mode
        </Text>
        <Text
          variant="bodyLarge"
          style={{ color: theme.colors.onTertiaryContainer, opacity: 0.85 }}
        >
          Live face-tracking exercises with real-time feedback
        </Text>
      </LinearGradient>

      {isCalibrated ? (
        <View
          style={[
            styles.statusCard,
            { backgroundColor: theme.custom.successContainer },
          ]}
        >
          <View style={styles.statusRow}>
            <Avatar.Icon
              icon="check-circle"
              size={48}
              style={{ backgroundColor: theme.custom.success }}
              color={theme.custom.onSuccess}
            />
            <View style={{ flex: 1 }}>
              <Text
                variant="titleMedium"
                style={{ color: theme.custom.onSuccessContainer, fontWeight: '700' }}
              >
                Calibrated
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.custom.onSuccessContainer, opacity: 0.8 }}
              >
                {sessionCount} session{sessionCount === 1 ? '' : 's'} completed
              </Text>
            </View>
          </View>
          <Button mode="outlined" onPress={() => navigation.navigate('Calibration')}
            contentStyle={{ minHeight: 48 }}>
            Set up camera again
          </Button>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('Calibration')}
          style={({ pressed }) => [
            styles.calibCta,
            { transform: [{ scale: pressed ? 0.98 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={[theme.colors.tertiary, theme.colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.calibCtaInner}
          >
            <Avatar.Icon
              icon="tune-vertical"
              size={48}
              style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
              color={theme.colors.onTertiary}
            />
            <View style={{ flex: 1 }}>
              <Text
                variant="titleLarge"
                style={{ color: theme.colors.onTertiary, fontWeight: '700' }}
              >
                Calibrate
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onTertiary, opacity: 0.9 }}
              >
                30 seconds — required before exercises
              </Text>
            </View>
            <Avatar.Icon
              icon="arrow-right"
              size={32}
              style={{ backgroundColor: 'transparent' }}
              color={theme.colors.onTertiary}
            />
          </LinearGradient>
        </Pressable>
      )}

      <Text variant="titleMedium" style={[styles.sectionLabel, { fontWeight: '700' }]}>
        Exercises
      </Text>
      <View style={[styles.grid, singleColumn && { flexDirection: 'column' }]}>
        {EXERCISES.map((exercise) => {
          const tone = tonePalette(exercise.tone);
          const disabled = !isCalibrated;
          return (
            <Pressable
              accessibilityRole="button"
              key={exercise.id}
              disabled={disabled}
              accessibilityState={{ disabled }}
              onPress={() =>
                navigation.navigate('Exercise', { exerciseType: exercise.id })
              }
              style={({ pressed }) => [
                styles.tile,
                  singleColumn && { flexBasis: 'auto' },
                {
                  backgroundColor: tone.bg,
                  opacity: disabled ? 0.5 : 1,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Avatar.Icon
                icon={exercise.icon}
                size={44}
                style={{ backgroundColor: tone.icon }}
                color={tone.onIcon}
              />
              <Text
                variant="titleSmall"
                style={{ color: tone.fg, fontWeight: '700', textAlign: 'center' }}
              >
                {exercise.label}
              </Text>
              <Text
                variant="bodySmall"
                style={{
                  color: tone.fg,
                  opacity: 0.75,
                  textAlign: 'center',
                }}
              >
                {exercise.description}
              </Text>
            </Pressable>
          );
        })}
      </View>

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
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  statusCard: {
    gap: Spacing.md,
    borderRadius: SHAPE_LARGE,
    padding: Spacing.md,
  },
  calibCta: {
    borderRadius: SHAPE_LARGE,
    overflow: 'hidden',
  },
  calibCtaInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  sectionLabel: {
    marginTop: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    borderRadius: SHAPE_MEDIUM,
    padding: Spacing.md,
    minHeight: 150,
  },
});

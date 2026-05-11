import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { TextButton } from '../../components/buttons/TextButton';
import { FlatCard } from '../../components/cards/FlatCard';
import { FastCheckStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<FastCheckStackParamList, 'PracticeMode'>;

const PRACTICE_STEPS = [
  { label: 'Face Check', duration: '10 seconds', icon: '😊' },
  { label: 'Arm Check', duration: '10 seconds', icon: '💪' },
  { label: 'Speech Check', duration: '15 seconds', icon: '🗣️' },
];

export function PracticeModeScreen({ navigation }: Props) {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={styles.icon}>🎯</Text>
        <Text style={[Typography.pageTitle, { color: colors.warning }]}>Practice Mode</Text>
        <Text
          style={[
            Typography.bodyText,
            { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm },
          ]}
        >
          Practice the FAST Check in a safe environment. No emergency services will be contacted.
        </Text>
      </View>

      <View style={styles.steps}>
        {PRACTICE_STEPS.map((step, index) => (
          <FlatCard key={step.label} style={styles.step}>
            <View style={styles.stepRow}>
              <Text style={styles.stepIcon}>{step.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.cardTitle, { color: colors.text }]}>
                  {index + 1}. {step.label}
                </Text>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {step.duration}
                </Text>
              </View>
            </View>
          </FlatCard>
        ))}
      </View>

      <PrimaryButton
        title="Start Practice"
        onPress={() => navigation.replace('CheckFlow', { isPracticeMode: true })}
        style={{ marginTop: Spacing.xl }}
      />
      <TextButton
        title="Cancel"
        onPress={() => navigation.goBack()}
        style={{ marginTop: Spacing.sm }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg,
    paddingTop: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
  },
  icon: {
    fontSize: 56,
    marginBottom: Spacing.md,
  },
  steps: {
    gap: Spacing.sm,
    marginTop: Spacing.xl,
  },
  step: {
    marginBottom: 0,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepIcon: {
    fontSize: 32,
  },
});

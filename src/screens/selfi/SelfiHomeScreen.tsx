import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { FlatCard } from '../../components/cards/FlatCard';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SelfiStackParamList, 'SelfiHome'>;

const EXERCISES = [
  { id: 'vowel-a', label: 'Open Vowel (AH)', icon: '😮', description: 'Practice wide jaw opening with /a:/ sound' },
  { id: 'vowel-i', label: 'Spread Vowel (EE)', icon: '😁', description: 'Practice wide lip spread with /i:/ sound' },
  { id: 'vowel-u', label: 'Round Vowel (OO)', icon: '😗', description: 'Practice lip rounding with /u:/ sound' },
  { id: 'smile', label: 'Smile Exercise', icon: '😊', description: 'Practice symmetric smile hold' },
];

export function SelfiHomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { isCalibrated, sessionCount, calibrationData } = useSelfiStore();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={{ fontSize: 56 }}>😊</Text>
        <Text style={[Typography.pageTitle, { color: colors.text }]}>Selfi Mode</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          Live face tracking exercises with real-time feedback
        </Text>
      </View>

      {/* Calibration status */}
      <ElevatedCard style={{ marginTop: Spacing.lg }}>
        <View style={styles.row}>
          <Text style={{ fontSize: 28 }}>{isCalibrated ? '✅' : '🔧'}</Text>
          <View style={{ flex: 1 }}>
            <Text style={[Typography.cardTitle, { color: colors.text }]}>
              {isCalibrated ? 'Calibrated' : 'Calibration Needed'}
            </Text>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              {isCalibrated
                ? `${sessionCount} sessions completed`
                : 'Calibrate your face baseline before exercises'}
            </Text>
          </View>
        </View>
        {!isCalibrated && (
          <PrimaryButton
            title="Calibrate Now"
            onPress={() => navigation.navigate('Calibration')}
            style={{ marginTop: Spacing.sm }}
          />
        )}
      </ElevatedCard>

      {/* Exercises */}
      <Text style={[Typography.sectionTitle, { color: colors.text, marginTop: Spacing.xl, marginBottom: Spacing.sm }]}>
        Exercises
      </Text>
      {EXERCISES.map((exercise) => (
        <FlatCard key={exercise.id} style={{ marginBottom: Spacing.sm }}>
          <View style={styles.row}>
            <Text style={{ fontSize: 32 }}>{exercise.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.cardTitle, { color: colors.text }]}>{exercise.label}</Text>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>{exercise.description}</Text>
            </View>
          </View>
          <SecondaryButton
            title="Start"
            onPress={() => navigation.navigate('Exercise', { exerciseType: exercise.id })}
            disabled={!isCalibrated}
            style={{ marginTop: Spacing.sm }}
          />
        </FlatCard>
      ))}

      {isCalibrated && (
        <SecondaryButton
          title="Re-calibrate"
          onPress={() => navigation.navigate('Calibration')}
          style={{ marginTop: Spacing.md }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  header: { alignItems: 'center', paddingVertical: Spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});

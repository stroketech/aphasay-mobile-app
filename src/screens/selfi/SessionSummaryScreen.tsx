import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { FlatCard } from '../../components/cards/FlatCard';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SelfiStackParamList, 'SessionSummary'>;

export function SessionSummaryScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { sessionId } = route.params;
  const repHistory = useSelfiStore((s) => s.repHistory);
  const incrementSessionCount = useSelfiStore((s) => s.incrementSessionCount);
  const repCount = repHistory.length;
  const averageScore = repCount > 0 ? repHistory.reduce((sum, r) => sum + r.jawOpeningPx, 0) / repCount : 0;

  const handleDone = () => {
    incrementSessionCount();
    navigation.popToTop();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={{ fontSize: 64 }}>🎉</Text>
        <Text style={[Typography.pageTitle, { color: colors.success }]}>Session Complete</Text>
      </View>

      <View style={styles.grid}>
        <ElevatedCard style={styles.statCard}>
          <Text style={[Typography.largeTitle, { color: colors.primary }]}>{repCount}</Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Reps</Text>
        </ElevatedCard>
        <ElevatedCard style={styles.statCard}>
          <Text style={[Typography.largeTitle, { color: colors.primary }]}>
            {Math.round(averageScore)}
          </Text>
          <Text style={[Typography.caption, { color: colors.textSecondary }]}>Avg Score</Text>
        </ElevatedCard>
      </View>

      <FlatCard style={{ marginTop: Spacing.lg }}>
        <Text style={[Typography.cardTitle, { color: colors.text }]}>AI Coach Note</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: Spacing.xs, lineHeight: 22 }]}>
          Good session! Your jaw opening consistency is improving. Focus on maintaining symmetry
          during the /a:/ sound — try to keep both sides of your mouth equally open.
        </Text>
      </FlatCard>

      <PrimaryButton title="Done" onPress={handleDone} style={{ marginTop: Spacing.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  header: { alignItems: 'center', paddingVertical: Spacing.xl },
  grid: { flexDirection: 'row', gap: Spacing.sm },
  statCard: { flex: 1, alignItems: 'center' },
});

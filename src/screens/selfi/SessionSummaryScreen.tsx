import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Card, Avatar, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SelfiStackParamList, 'SessionSummary'>;

export function SessionSummaryScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const repHistory = useSelfiStore((s) => s.repHistory);
  const incrementSessionCount = useSelfiStore((s) => s.incrementSessionCount);
  const repCount = repHistory.length;
  const averageScore =
    repCount > 0
      ? repHistory.reduce((sum, r) => sum + r.jawOpeningPx, 0) / repCount
      : 0;

  const handleDone = () => {
    incrementSessionCount();
    navigation.popToTop();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Avatar.Icon
          icon="party-popper"
          size={96}
          style={{ backgroundColor: theme.custom.successContainer }}
          color={theme.custom.success}
        />
        <Text
          accessibilityRole="header"
          variant="headlineLarge"
          style={[styles.title, { color: theme.custom.success }]}
        >
          Session Complete
        </Text>
      </View>

      <View style={styles.grid}>
        <Card mode="elevated" style={styles.statCard}>
          <Card.Content style={styles.statContent}>
            <Text variant="displaySmall" style={{ color: theme.colors.primary }}>
              {repCount}
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
              Repetitions
            </Text>
          </Card.Content>
        </Card>
        <Card mode="elevated" style={styles.statCard}>
          <Card.Content style={styles.statContent}>
            <Text variant="displaySmall" style={{ color: theme.colors.primary }}>
              {Math.round(averageScore)}
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
              Average jaw opening (pixels)
            </Text>
          </Card.Content>
        </Card>
      </View>

      <Button
        mode="contained"
        icon="check"
        onPress={handleDone}
        style={{ marginTop: Spacing.xl }}
        contentStyle={{ minHeight: 52 }}
      >
        Done
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  header: { alignItems: 'center', paddingVertical: Spacing.xl },
  title: { marginTop: Spacing.md, textAlign: 'center' },
  grid: { gap: Spacing.sm },
  statCard: { width: '100%' },
  statContent: { alignItems: 'center', paddingVertical: Spacing.sm },
});

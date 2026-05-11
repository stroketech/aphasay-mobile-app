import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { EmergencyButton } from '../../components/buttons/EmergencyButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { FastCheckStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<FastCheckStackParamList, 'Home'>;

const FAST_CARDS = [
  { letter: 'F', title: 'Face', description: 'Ask the person to smile. Does one side of the face droop?', icon: '😊' },
  { letter: 'A', title: 'Arms', description: 'Ask the person to raise both arms. Does one arm drift downward?', icon: '💪' },
  { letter: 'S', title: 'Speech', description: 'Ask the person to repeat a simple phrase. Is their speech slurred?', icon: '🗣️' },
  { letter: 'T', title: 'Time', description: 'If you observe any of these signs, call 911 immediately.', icon: '⏰' },
];

export function HomeScreen({ navigation }: Props) {
  const { colors } = useTheme();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.hero}>
        <Text style={styles.heroIcon}>🧠</Text>
        <Text style={[Typography.pageTitle, { color: colors.text }]}>FAST Check</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          A quick screening tool to help identify potential stroke signs
        </Text>
      </View>

      <View style={styles.cards}>
        {FAST_CARDS.map((card) => (
          <ElevatedCard key={card.letter} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardIcon}>{card.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.cardTitle, { color: colors.primary }]}>
                  {card.letter} — {card.title}
                </Text>
                <Text style={[Typography.supporting, { color: colors.textSecondary, marginTop: 2 }]}>
                  {card.description}
                </Text>
              </View>
            </View>
          </ElevatedCard>
        ))}
      </View>

      <View style={styles.actions}>
        <EmergencyButton
          title="Run Check Now"
          onPress={() => navigation.navigate('CheckFlow', { isPracticeMode: false })}
        />
        <SecondaryButton
          title="Practice the Test"
          onPress={() => navigation.navigate('PracticeMode')}
          style={{ marginTop: Spacing.sm }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  heroIcon: {
    fontSize: 72,
    marginBottom: Spacing.sm,
  },
  cards: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  card: {
    marginBottom: 0,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cardIcon: {
    fontSize: 32,
  },
  actions: {
    marginTop: Spacing.xl,
  },
});

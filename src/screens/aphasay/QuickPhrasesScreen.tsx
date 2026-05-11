import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { PhraseCategory } from '../../types/models';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'QuickPhrases'>;

const CATEGORIES = [
  { key: PhraseCategory.Greetings, label: 'Greetings', icon: '👋' },
  { key: PhraseCategory.BasicNeeds, label: 'Basic Needs', icon: '🏠' },
  { key: PhraseCategory.Medical, label: 'Medical', icon: '🏥' },
  { key: PhraseCategory.Emotions, label: 'Emotions', icon: '💛' },
  { key: PhraseCategory.DailyActivities, label: 'Daily Activities', icon: '📅' },
  { key: PhraseCategory.Social, label: 'Social', icon: '👥' },
  { key: PhraseCategory.Emergency, label: 'Emergency', icon: '🚨' },
];

const DEFAULT_PHRASES: Record<string, string[]> = {
  greetings: ['Hello', 'Good morning', 'How are you?', 'Thank you', 'Goodbye'],
  basicNeeds: ['I need water', 'I am hungry', 'I need to rest', 'Help me please', 'I am in pain'],
  medical: ['I need my medication', 'Call my doctor', 'I feel dizzy', 'I have a headache'],
  emotions: ['I am happy', 'I am sad', 'I am frustrated', 'I love you'],
  emergency: ['Call 911', 'I need help now', 'Something is wrong'],
};

export function QuickPhrasesScreen({ navigation }: Props) {
  const { colors } = useTheme();

  const handlePhrasePress = (phrase: string) => {
    // In production: speak via TTS
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      {CATEGORIES.map((cat) => {
        const phrases = DEFAULT_PHRASES[cat.key] ?? [];
        if (phrases.length === 0) return null;

        return (
          <View key={cat.key} style={styles.section}>
            <View style={styles.catHeader}>
              <Text style={{ fontSize: 24 }}>{cat.icon}</Text>
              <Text style={[Typography.sectionTitle, { color: colors.text }]}>{cat.label}</Text>
            </View>
            <View style={styles.phrases}>
              {phrases.map((phrase) => (
                <TouchableOpacity
                  key={phrase}
                  style={[styles.phraseChip, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '30' }]}
                  onPress={() => handlePhrasePress(phrase)}
                  activeOpacity={0.7}
                >
                  <Text style={[Typography.bodyText, { color: colors.primary }]}>{phrase}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      })}

      <PrimaryButton
        title="Add Custom Phrase"
        onPress={() => navigation.navigate('QuickPhraseEditor', {})}
        style={{ marginTop: Spacing.lg }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  catHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  phrases: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  phraseChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: CornerRadius.xl,
    borderWidth: 1,
  },
});

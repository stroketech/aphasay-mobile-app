import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Chip, FAB, List, Snackbar, ActivityIndicator } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useProfileStore } from '../../stores/useProfileStore';
import { speakText } from '../../services/ai/aiPipeline';
import { selection, impactLight } from '../../services/device/haptics';
import { PhraseCategory } from '../../types/models';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'QuickPhrases'>;

const CATEGORIES: { key: PhraseCategory; label: string; icon: string }[] = [
  { key: PhraseCategory.Greetings, label: 'Greetings', icon: 'hand-wave' },
  { key: PhraseCategory.BasicNeeds, label: 'Basic Needs', icon: 'home-heart' },
  { key: PhraseCategory.Medical, label: 'Medical', icon: 'medical-bag' },
  { key: PhraseCategory.Emotions, label: 'Emotions', icon: 'heart' },
  { key: PhraseCategory.DailyActivities, label: 'Daily Activities', icon: 'calendar-today' },
  { key: PhraseCategory.Social, label: 'Social', icon: 'account-group' },
  { key: PhraseCategory.Emergency, label: 'Emergency', icon: 'alert-octagon' },
];

const DEFAULT_PHRASES: Record<string, string[]> = {
  greetings: ['Hello', 'Good morning', 'How are you?', 'Thank you', 'Goodbye'],
  basicNeeds: ['I need water', 'I am hungry', 'I need to rest', 'Help me please', 'I am in pain'],
  medical: ['I need my medication', 'Call my doctor', 'I feel dizzy', 'I have a headache'],
  emotions: ['I am happy', 'I am sad', 'I am frustrated', 'I love you'],
  emergency: ['Call 911', 'I need help now', 'Something is wrong'],
};

export function QuickPhrasesScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const profile = useProfileStore((s) => s.profile);
  const [speakingPhrase, setSpeakingPhrase] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  const handlePhrasePress = async (phrase: string) => {
    if (speakingPhrase) return;
    setSpeakingPhrase(phrase);
    impactLight();
    try {
      await speakText(
        phrase,
        profile?.voiceCloneId,
        profile?.communicationPreferences.preferredVoice ?? 'nova',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not play audio';
      setSnackbar(msg);
    } finally {
      setSpeakingPhrase(null);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text
          variant="bodyMedium"
          style={{ color: theme.colors.onSurfaceVariant, marginBottom: Spacing.sm }}
        >
          Tap a phrase to speak it aloud. Use the “+” button to save your own.
        </Text>
        {CATEGORIES.map((cat) => {
          const phrases = DEFAULT_PHRASES[cat.key] ?? [];
          if (phrases.length === 0) return null;
          const isEmergency = cat.key === PhraseCategory.Emergency;
          return (
            <View key={cat.key} style={styles.section}>
              <List.Subheader>
                <Text variant="titleMedium">{cat.label}</Text>
              </List.Subheader>
              <View style={styles.phrases}>
                {phrases.map((phrase) => {
                  const isSpeaking = speakingPhrase === phrase;
                  return (
                    <Chip
                      key={phrase}
                      icon={
                        isSpeaking
                          ? () => <ActivityIndicator size={16} />
                          : cat.icon
                      }
                      mode={isEmergency ? 'flat' : 'outlined'}
                      style={
                        isEmergency
                          ? { backgroundColor: theme.colors.errorContainer }
                          : undefined
                      }
                      textStyle={
                        isEmergency ? { color: theme.colors.onErrorContainer } : undefined
                      }
                      disabled={!!speakingPhrase && !isSpeaking}
                      onPress={() => {
                        selection();
                        void handlePhrasePress(phrase);
                      }}
                    >
                      {phrase}
                    </Chip>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <FAB
        icon="plus"
        label="Add Phrase"
        onPress={() => navigation.navigate('QuickPhraseEditor', {})}
        style={styles.fab}
      />
      <Snackbar
        visible={!!snackbar}
        onDismiss={() => setSnackbar(null)}
        duration={3000}
      >
        {snackbar ?? ''}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: 100,
  },
  section: {
    marginBottom: Spacing.md,
  },
  phrases: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  fab: {
    position: 'absolute',
    right: Spacing.md,
    bottom: Spacing.md,
  },
});

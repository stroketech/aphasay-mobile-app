import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, TextInput, Button, SegmentedButtons } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { AphaSayStackParamList } from '../../types/navigation';
import { PhraseCategory } from '../../types/models';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'QuickPhraseEditor'>;

const CATEGORY_OPTIONS = [
  { value: PhraseCategory.Greetings, label: 'Greet', icon: 'hand-wave' },
  { value: PhraseCategory.BasicNeeds, label: 'Needs', icon: 'home-heart' },
  { value: PhraseCategory.Medical, label: 'Medical', icon: 'medical-bag' },
  { value: PhraseCategory.Custom, label: 'Custom', icon: 'pencil' },
];

export function QuickPhraseEditorScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<PhraseCategory>(PhraseCategory.Custom);

  const handleSave = () => {
    if (!text.trim()) return;
    navigation.goBack();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text variant="headlineSmall">New Quick Phrase</Text>
      <TextInput
        mode="outlined"
        label="Phrase text"
        placeholder="Type your phrase…"
        value={text}
        onChangeText={setText}
        multiline
        numberOfLines={4}
        style={styles.input}
        left={<TextInput.Icon icon="format-quote-open" />}
      />
      <Text variant="labelLarge" style={styles.sectionLabel}>
        Category
      </Text>
      <SegmentedButtons
        value={category}
        onValueChange={(v) => setCategory(v as PhraseCategory)}
        buttons={CATEGORY_OPTIONS}
      />
      <Button
        mode="contained"
        icon="content-save"
        onPress={handleSave}
        disabled={!text.trim()}
        style={{ marginTop: Spacing.lg }}
        contentStyle={{ height: 52 }}
      >
        Save Phrase
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.md },
  input: { backgroundColor: 'transparent' },
  sectionLabel: { marginBottom: Spacing.xs },
});

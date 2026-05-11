import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { AphaSayStackParamList } from '../../types/navigation';
import { PhraseCategory } from '../../types/models';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'QuickPhraseEditor'>;

export function QuickPhraseEditorScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [category, setCategory] = useState<PhraseCategory>(PhraseCategory.Custom);

  const handleSave = () => {
    if (!text.trim()) return;
    // In production: save to store
    navigation.goBack();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text style={[Typography.sectionTitle, { color: colors.text }]}>New Quick Phrase</Text>
      <TextInput
        style={[styles.input, { backgroundColor: colors.backgroundTint, color: colors.text }]}
        placeholder="Type your phrase..."
        placeholderTextColor={colors.textSecondary}
        value={text}
        onChangeText={setText}
        multiline
        textAlignVertical="top"
      />
      <PrimaryButton title="Save Phrase" onPress={handleSave} disabled={!text.trim()} style={{ marginTop: Spacing.lg }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  input: { height: 120, borderRadius: CornerRadius.md, padding: Spacing.md, fontSize: 16, marginTop: Spacing.md },
});

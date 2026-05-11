import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { useProfileStore } from '../../stores/useProfileStore';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'PatientProfileSetup'>;

export function PatientProfileSetupScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const profile = useProfileStore((s) => s.profile);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const [name, setName] = useState(profile?.name ?? '');

  const handleSave = () => {
    updateProfile({ name });
    navigation.goBack();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text style={[Typography.pageTitle, { color: colors.text }]}>Patient Profile</Text>

      <ElevatedCard style={{ marginTop: Spacing.lg }}>
        <Text style={[Typography.caption, { color: colors.textSecondary }]}>Name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.backgroundTint, color: colors.text }]}
          placeholder="Patient name"
          placeholderTextColor={colors.textSecondary}
          value={name}
          onChangeText={setName}
        />
      </ElevatedCard>

      <PrimaryButton title="Save Profile" onPress={handleSave} disabled={!name.trim()} style={{ marginTop: Spacing.lg }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  input: { height: 48, borderRadius: CornerRadius.md, paddingHorizontal: Spacing.md, fontSize: 16, marginTop: Spacing.xs },
});

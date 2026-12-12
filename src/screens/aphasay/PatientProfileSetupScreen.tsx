import React, { useState } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, TextInput, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useProfileStore } from '../../stores/useProfileStore';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'PatientProfileSetup'>;

export function PatientProfileSetupScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const profile = useProfileStore((s) => s.profile);
  const initializeProfile = useProfileStore((s) => s.initializeProfile);
  const updateProfile = useProfileStore((s) => s.updateProfile);

  const [name, setName] = useState(profile?.name ?? '');

  const handleSave = () => {
    const value = name.trim();
    if (!value) return;
    if (profile) updateProfile({ name: value });
    else initializeProfile(value);
    navigation.goBack();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text variant="headlineLarge" accessibilityRole="header">Patient profile</Text>
      <Text variant="bodyLarge">You can use a nickname. Talk may send this name to OpenAI to suggest words.</Text>
      <TextInput
        mode="outlined"
        label="Patient name"
        value={name}
        onChangeText={setName}
        left={<TextInput.Icon icon="account-outline" />}
      />
      <Button
        mode="contained"
        icon="content-save"
        onPress={handleSave}
        disabled={!name.trim()}
        contentStyle={{ minHeight: 52 }}
      >
        Save Profile
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl, gap: Spacing.lg },
});

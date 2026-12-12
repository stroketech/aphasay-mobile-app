import { SetupPage } from './SetupPage';
import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, Avatar, TextInput, Button } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing } from '../../theme';
import { useAppStore } from '../../stores/useAppStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { OnboardingStackParamList } from '../../types/navigation';
import { UserRole } from '../../types/models';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'ProfileSetup'>;

export function ProfileSetupScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const role = useAppStore((s) => s.currentUserRole);
  const initializeProfile = useProfileStore((s) => s.initializeProfile);
  const addFamilyMember = useProfileStore((s) => s.addFamilyMember);

  const isCaregiver = role === UserRole.Caregiver;

  const [patientName, setPatientName] = useState('');
  const [caregiverName, setCaregiverName] = useState('');
  const [relationship, setRelationship] = useState('');

  const canContinue =
    patientName.trim().length > 0 &&
    (!isCaregiver || (caregiverName.trim().length > 0 && relationship.trim().length > 0));

  const handleContinue = () => {
    initializeProfile(patientName.trim());
    if (isCaregiver) {
      addFamilyMember(caregiverName.trim(), relationship.trim());
    }
    navigation.navigate('Complete');
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SetupPage
        label="Continue"
        onPress={handleContinue}
        disabled={!canContinue}
        onBack={navigation.goBack}
      >
        <View style={styles.header}>
          <Avatar.Icon
            icon={isCaregiver ? 'account-heart' : 'account-outline'}
            size={88}
            style={{ backgroundColor: theme.colors.primaryContainer }}
            color={theme.colors.onPrimaryContainer}
          />
          <Text accessibilityRole="header" variant="headlineMedium" style={styles.title}>
            {isCaregiver ? 'About the patient' : 'About you'}
          </Text>
          <Text
            variant="bodyLarge"
            style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
          >
            {isCaregiver
              ? 'Use nicknames and say how you know each other, or skip this step.'
              : 'Use a nickname or skip this step.'}
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            mode="outlined"
            label={isCaregiver ? 'Patient name' : 'Your name'}
            value={patientName}
            onChangeText={setPatientName}
            autoCapitalize="words"
            left={<TextInput.Icon icon="account-outline" />}
          />

          {isCaregiver && (
            <>
              <TextInput
                mode="outlined"
                label="Your name"
                value={caregiverName}
                onChangeText={setCaregiverName}
                autoCapitalize="words"
                left={<TextInput.Icon icon="account-heart-outline" />}
              />
              <TextInput
                mode="outlined"
                label="Relationship"
                placeholder="Daughter, spouse, friend"
                value={relationship}
                onChangeText={setRelationship}
                autoCapitalize="words"
                left={<TextInput.Icon icon="link-variant" />}
              />
            </>
          )}
        </View>
        <Button mode="text" contentStyle={{ minHeight: 52 }} onPress={() => navigation.navigate('Complete')}>
          Skip profile
        </Button>
      </SetupPage>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center' },
  title: { marginTop: Spacing.md },
  subtitle: { marginTop: Spacing.xs, textAlign: 'center', lineHeight: 24 },
  form: { marginTop: Spacing.xl, gap: Spacing.md },
});

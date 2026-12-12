import { PracticeEntry } from '../../practice/PracticeEntry';
import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Text, Avatar, Button } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing, CornerRadius } from '../../theme';
import { useAppStore } from '../../stores/useAppStore';
import { OnboardingStackParamList } from '../../types/navigation';
import { UserRole } from '../../types/models';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'RoleSelect'>;

interface RoleOption {
  role: UserRole;
  icon: string;
  title: string;
  description: string;
}

const OPTIONS: RoleOption[] = [
  {
    role: UserRole.Patient,
    icon: 'account-voice',
    title: 'Patient',
    description: 'I want support with speaking.',
  },
  {
    role: UserRole.Caregiver,
    icon: 'account-heart',
    title: 'Caregiver',
    description: 'I help someone with aphasia. I want to set up the app for them.',
  },
];

export function RoleSelectScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const setUserRole = useAppStore((s) => s.setUserRole);
  const [selected, setSelected] = useState<UserRole | null>(null);

  const handleContinue = () => {
    if (!selected) return;
    setUserRole(selected);
    navigation.navigate('Permissions');
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <PracticeEntry guest />
        <Text variant="headlineMedium" style={styles.title}>
          Who's using AphaSay?
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          We'll tailor setup to your role.
        </Text>

        <View style={styles.options}>
          {OPTIONS.map((opt) => {
            const isSelected = selected === opt.role;
            return (
              <Pressable
                key={opt.role}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={opt.title + '. ' + opt.description}
                onPress={() => setSelected(opt.role)}
                style={[
                  styles.card,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primaryContainer
                      : theme.colors.surfaceVariant,
                    borderColor: isSelected
                      ? theme.colors.primary
                      : 'transparent',
                  },
                ]}
              >
                <Avatar.Icon
                  icon={opt.icon}
                  size={56}
                  style={{
                    backgroundColor: isSelected
                      ? theme.colors.primary
                      : theme.colors.surface,
                  }}
                  color={
                    isSelected
                      ? theme.colors.onPrimary
                      : theme.colors.onSurfaceVariant
                  }
                />
                <View style={styles.cardText}>
                  <Text
                    variant="titleLarge"
                    style={{
                      color: isSelected
                        ? theme.colors.onPrimaryContainer
                        : theme.colors.onSurface,
                    }}
                  >
                    {opt.title}
                  </Text>
                  <Text
                    variant="bodyMedium"
                    style={{
                      color: isSelected
                        ? theme.colors.onPrimaryContainer
                        : theme.colors.onSurfaceVariant,
                      marginTop: 2,
                    }}
                  >
                    {opt.description}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          icon="arrow-right"
          onPress={handleContinue}
          disabled={!selected}
          contentStyle={{ minHeight: 52, flexDirection: 'row-reverse' }}
        >
          Continue
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flexGrow: 1,
    padding: Spacing.lg,
    paddingTop: Spacing.xxl * 1.5,
  },
  title: { textAlign: 'center' },
  subtitle: { textAlign: 'center', marginTop: Spacing.xs },
  options: { marginTop: Spacing.xxl, gap: Spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: CornerRadius.lg,
    borderWidth: 2,
  },
  cardText: { flex: 1 },
  footer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
});

import { PracticeEntry } from '../../practice/PracticeEntry';
import { SetupPage } from './SetupPage';
import React, { useState } from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { Text, Avatar } from 'react-native-paper';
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
    title: 'For me',
    description: 'I want help speaking.',
  },
  {
    role: UserRole.Caregiver,
    icon: 'account-heart',
    title: 'For someone else',
    description: 'I am a caregiver.',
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
    <SetupPage
      label="Continue"
      onPress={handleContinue}
      disabled={!selected}
      onBack={navigation.goBack}
    >
      <View>
        <PracticeEntry guest />
        <Text accessibilityRole="header" variant="headlineMedium" style={styles.title}>
          Who is this for?
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Choose one.
        </Text>

        <View accessibilityRole="radiogroup" style={styles.options}>
          {OPTIONS.map((opt) => {
            const isSelected = selected === opt.role;
            return (
              <Pressable
                key={opt.role}
                accessibilityRole="radio"
                accessibilityLabel={opt.title + '. ' + opt.description}
                aria-checked={isSelected}
                onPress={() => setSelected(opt.role)}
                style={[
                  styles.card,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primaryContainer
                      : theme.colors.surfaceVariant,
                    borderColor: isSelected ? theme.colors.primary : 'transparent',
                  },
                ]}
              >
                <Avatar.Icon
                  accessible={false}
                  icon={isSelected ? 'check' : opt.icon}
                  size={44}
                  style={{
                    backgroundColor: isSelected ? theme.colors.primary : theme.colors.surface,
                  }}
                  color={isSelected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
                />
                <View style={styles.cardText}>
                  <Text
                    variant="titleLarge"
                    style={{
                      color: isSelected ? theme.colors.onPrimaryContainer : theme.colors.onSurface,
                    }}
                  >
                    {opt.title}
                  </Text>
                  <Text
                    variant="bodyLarge"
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
      </View>
    </SetupPage>
  );
}

const styles = StyleSheet.create({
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
});

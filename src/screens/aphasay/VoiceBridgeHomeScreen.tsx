import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { useAuthStore } from '../../stores/useAuthStore';
import { useAppStore } from '../../stores/useAppStore';
import { AphaSayStackParamList } from '../../types/navigation';
import { UserRole } from '../../types/models';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'VoiceBridgeHome'>;

export function VoiceBridgeHomeScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const { isAuthenticated } = useAuthStore();
  const userRole = useAppStore((s) => s.currentUserRole);

  if (!isAuthenticated) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ fontSize: 64, marginBottom: Spacing.md }}>💬</Text>
        <Text style={[Typography.pageTitle, { color: colors.text }]}>AphaSay</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.sm }]}>
          Sign in to access AI-powered speech reconstruction and communication tools.
        </Text>
        <PrimaryButton title="Sign In" onPress={() => {}} style={{ marginTop: Spacing.lg, width: '100%' }} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text style={{ fontSize: 56 }}>💬</Text>
        <Text style={[Typography.pageTitle, { color: colors.text }]}>AphaSay</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center' }]}>
          AI-powered communication assistant
        </Text>
      </View>

      <ElevatedCard style={{ marginTop: Spacing.lg }}>
        <PrimaryButton title="Start Speaking" onPress={() => navigation.navigate('Talk')} />
      </ElevatedCard>

      <View style={styles.grid}>
        <ElevatedCard style={styles.gridItem}>
          <Text style={{ fontSize: 32, textAlign: 'center' }}>📋</Text>
          <SecondaryButton title="Quick Phrases" onPress={() => navigation.navigate('QuickPhrases')} />
        </ElevatedCard>
        <ElevatedCard style={styles.gridItem}>
          <Text style={{ fontSize: 32, textAlign: 'center' }}>📊</Text>
          <SecondaryButton title="History" onPress={() => navigation.navigate('SessionHistory')} />
        </ElevatedCard>
      </View>

      <View style={styles.grid}>
        <ElevatedCard style={styles.gridItem}>
          <Text style={{ fontSize: 32, textAlign: 'center' }}>📈</Text>
          <SecondaryButton title="Progress" onPress={() => navigation.navigate('ProgressDashboard')} />
        </ElevatedCard>
        <ElevatedCard style={styles.gridItem}>
          <Text style={{ fontSize: 32, textAlign: 'center' }}>🎤</Text>
          <SecondaryButton title="Voice Clone" onPress={() => navigation.navigate('VoiceCloneSetup')} />
        </ElevatedCard>
      </View>

      {userRole === UserRole.Caregiver && (
        <SecondaryButton
          title="Caregiver Dashboard"
          onPress={() => navigation.navigate('CaregiverDashboard')}
          style={{ marginTop: Spacing.md }}
        />
      )}

      <SecondaryButton
        title="Set Up Profile"
        onPress={() => navigation.navigate('PatientProfileSetup')}
        style={{ marginTop: Spacing.sm }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  header: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  grid: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  gridItem: {
    flex: 1,
  },
});

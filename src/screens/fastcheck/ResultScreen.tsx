import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { EmergencyButton } from '../../components/buttons/EmergencyButton';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { FlatCard } from '../../components/cards/FlatCard';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckOutcome, CheckResult } from '../../types/models';
import { callEmergencyServices, buildDispatcherScript, buildSMSBody } from '../../services/device/emergency';
import { requestCurrentLocation, AppLocation } from '../../services/device/location';
import { FastCheckStackParamList } from '../../types/navigation';

interface ResultScreenProps {
  navigation: NativeStackNavigationProp<FastCheckStackParamList>;
  isPracticeMode: boolean;
}

export function ResultScreen({ navigation, isPracticeMode }: ResultScreenProps) {
  const { colors } = useTheme();
  const { currentSession } = useTriageStore();
  const [location, setLocation] = useState<AppLocation | null>(null);
  const [showScript, setShowScript] = useState(false);

  const results: { label: string; icon: string; result: CheckResult | undefined }[] = [
    { label: 'Face', icon: '😊', result: currentSession?.faceResult },
    { label: 'Arms', icon: '💪', result: currentSession?.armResult },
    { label: 'Speech', icon: '🗣️', result: currentSession?.speechResult },
  ];

  const hasFlagged = results.some(
    (r) => r.result?.outcome === CheckOutcome.Abnormal,
  );

  const handleCall911 = async () => {
    try {
      const loc = await requestCurrentLocation();
      setLocation(loc);
    } catch { /* continue without location */ }
    await callEmergencyServices();
  };

  const handleShowScript = async () => {
    try {
      const loc = await requestCurrentLocation();
      setLocation(loc);
    } catch { /* continue without location */ }
    setShowScript(true);
  };

  const script = currentSession
    ? buildDispatcherScript(currentSession, location)
    : '';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: isPracticeMode ? colors.warning + '15' : hasFlagged ? colors.emergency + '15' : colors.success + '15' }]}>
        <Text style={{ fontSize: 48 }}>
          {isPracticeMode ? '🎯' : hasFlagged ? '🚨' : '✅'}
        </Text>
        <Text style={[Typography.pageTitle, { color: isPracticeMode ? colors.warning : hasFlagged ? colors.emergency : colors.success }]}>
          {isPracticeMode ? 'Practice Complete' : hasFlagged ? 'Stroke Signs Observed' : 'No Signs Observed'}
        </Text>
        {hasFlagged && !isPracticeMode && (
          <Text style={[Typography.bodyText, { color: colors.emergency, textAlign: 'center', marginTop: Spacing.xs }]}>
            Call 911 immediately. Time is critical.
          </Text>
        )}
      </View>

      {/* Results */}
      <View style={styles.results}>
        {results.map((item) => (
          <ElevatedCard key={item.label}>
            <View style={styles.resultRow}>
              <Text style={{ fontSize: 28 }}>{item.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[Typography.cardTitle, { color: colors.text }]}>{item.label}</Text>
                <Text style={[Typography.supporting, { color: colors.textSecondary }]}>
                  {item.result?.details ?? 'Not completed'}
                </Text>
              </View>
              <Text style={{ fontSize: 20 }}>
                {item.result?.outcome === CheckOutcome.Abnormal ? '⚠️' :
                 item.result?.outcome === CheckOutcome.Normal ? '✅' : '—'}
              </Text>
            </View>
          </ElevatedCard>
        ))}
      </View>

      {/* Actions */}
      {!isPracticeMode && hasFlagged && (
        <View style={styles.actions}>
          <EmergencyButton title="Call 911" onPress={handleCall911} />
          <SecondaryButton
            title="View Dispatcher Script"
            onPress={handleShowScript}
            style={{ marginTop: Spacing.sm }}
          />
        </View>
      )}

      {showScript && (
        <FlatCard style={{ marginTop: Spacing.md }}>
          <Text style={[Typography.cardTitle, { color: colors.text, marginBottom: Spacing.sm }]}>
            Dispatcher Script
          </Text>
          <Text style={[Typography.bodyText, { color: colors.text, lineHeight: 22 }]}>
            {script}
          </Text>
        </FlatCard>
      )}

      {!hasFlagged && !isPracticeMode && (
        <FlatCard style={{ marginTop: Spacing.md }}>
          <Text style={[Typography.bodyText, { color: colors.textSecondary }]}>
            No stroke signs were observed, but always trust your instincts. If something seems wrong, call 911.
          </Text>
          <SecondaryButton
            title="Call 911 Anyway"
            onPress={handleCall911}
            style={{ marginTop: Spacing.sm }}
          />
        </FlatCard>
      )}

      <PrimaryButton
        title="Done"
        onPress={() => navigation.popToTop()}
        style={{ marginTop: Spacing.xl }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    borderRadius: CornerRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  results: {
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  actions: {
    marginTop: Spacing.lg,
  },
});

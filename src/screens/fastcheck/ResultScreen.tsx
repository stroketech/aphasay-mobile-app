import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Text,
  Card,
  Avatar,
  Button,
  List,
} from 'react-native-paper';
import { useAppTheme, Spacing, CornerRadius } from '../../theme';
import { EmergencyButton } from '../../components/buttons/EmergencyButton';
import { useTriageStore } from '../../stores/useTriageStore';
import { CheckOutcome, CheckResult } from '../../types/models';
import {
  callEmergencyServices,
  buildDispatcherScript,
} from '../../services/device/emergency';
import { requestCurrentLocation, AppLocation } from '../../services/device/location';
import { FastCheckStackParamList } from '../../types/navigation';

interface ResultScreenProps {
  navigation: NativeStackNavigationProp<FastCheckStackParamList>;
  isPracticeMode: boolean;
}

export function ResultScreen({ navigation, isPracticeMode }: ResultScreenProps) {
  const theme = useAppTheme();
  const { currentSession } = useTriageStore();
  const [location, setLocation] = useState<AppLocation | null>(null);
  const [showScript, setShowScript] = useState(false);

  const results: {
    label: string;
    icon: string;
    result: CheckResult | undefined;
  }[] = [
    { label: 'Face', icon: 'emoticon-happy-outline', result: currentSession?.faceResult },
    { label: 'Arms', icon: 'arm-flex', result: currentSession?.armResult },
    { label: 'Speech', icon: 'account-voice', result: currentSession?.speechResult },
  ];

  const hasFlagged = results.some((r) => r.result?.outcome === CheckOutcome.Abnormal);

  const handleCall911 = () => callEmergencyServices();

  const handleShowScript = async () => {
    try {
      const loc = await requestCurrentLocation();
      setLocation(loc);
    } catch {
      /* continue without location */
    }
    setShowScript(true);
  };

  const script = currentSession ? buildDispatcherScript(currentSession, location) : '';

  const headerColor = isPracticeMode
    ? theme.custom.warning
    : hasFlagged
    ? theme.colors.error
    : theme.colors.primary;
  const headerContainer = isPracticeMode
    ? theme.custom.warningContainer
    : hasFlagged
    ? theme.colors.errorContainer
    : theme.colors.primaryContainer;
  const headerOnContainer = isPracticeMode
    ? theme.custom.onWarningContainer
    : hasFlagged
    ? theme.colors.onErrorContainer
    : theme.colors.onPrimaryContainer;
  const headerIcon = isPracticeMode
    ? 'school-outline'
    : hasFlagged
    ? 'alert-octagon'
    : 'clipboard-text-outline';
  const headerTitle = isPracticeMode
    ? 'Practice Complete'
    : hasFlagged
    ? 'Possible stroke signs'
    : 'Check results';

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.header, { backgroundColor: headerContainer }]}>
        <Avatar.Icon
          icon={headerIcon}
          size={72}
          style={{ backgroundColor: headerColor }}
          color={
            hasFlagged
              ? theme.colors.onError
              : isPracticeMode
              ? theme.custom.onWarning
              : theme.colors.onPrimary
          }
        />
        <Text accessibilityRole="header" variant="headlineLarge" style={[styles.headerTitle, { color: headerOnContainer }]}>
          {headerTitle}
        </Text>
        {hasFlagged && !isPracticeMode && (
          <Text
            variant="bodyLarge"
            style={[styles.headerSubtitle, { color: headerOnContainer }]}
          >
            Call 911 immediately. Time is critical.
          </Text>
        )}
      </View>

      {!isPracticeMode && (
        <View style={styles.actions}>
          {!hasFlagged && (
            <Text variant="bodyLarge" style={{ marginBottom: Spacing.sm }}>
              If you think someone is having a stroke, call 911 right away.
            </Text>
          )}
          <EmergencyButton title="Call 911" onPress={handleCall911} />
          {hasFlagged && (
            <Button
              mode="outlined"
              icon="script-text-outline"
              onPress={handleShowScript}
              style={{ marginTop: Spacing.sm }}
              contentStyle={{ minHeight: 52 }}
            >
              View dispatcher script
            </Button>
          )}
        </View>
      )}

      <Card mode="contained" style={{ marginTop: Spacing.lg }}>
        {results.map((item) => {
          const status =
            item.result?.outcome === CheckOutcome.Abnormal
              ? 'alert'
              : item.result?.outcome === CheckOutcome.Normal
              ? 'check-circle'
              : 'minus-circle-outline';
          const statusColor =
            item.result?.outcome === CheckOutcome.Abnormal
              ? theme.colors.error
              : item.result?.outcome === CheckOutcome.Normal
              ? theme.custom.success
              : theme.colors.onSurfaceVariant;
          return (
            <List.Item
              key={item.label}
              title={item.label}
              description={
                item.result
                  ? `${item.result.outcome === CheckOutcome.Inconclusive
                      ? 'Inconclusive'
                      : item.result.outcome === CheckOutcome.Abnormal
                        ? 'Flagged'
                        : 'No flag'} · ${item.result.details}`
                  : 'Not completed'
              }
              descriptionNumberOfLines={0}
              left={(props) => <List.Icon {...props} icon={item.icon} />}
              right={(props) => <List.Icon {...props} icon={status} color={statusColor} />}
            />
          );
        })}
      </Card>

      {showScript && (
        <Card mode="contained" style={{ marginTop: Spacing.md }}>
          <Card.Title
            title="Dispatcher Script"
            left={(props) => <Avatar.Icon {...props} icon="script-text-outline" />}
          />
          <Card.Content>
            <Text variant="bodyLarge" style={{ lineHeight: 24 }}>
              {script}
            </Text>
          </Card.Content>
        </Card>
      )}

      <Button
        mode="contained"
        icon="check"
        onPress={() => navigation.popToTop()}
        style={{ marginTop: Spacing.xl }}
        contentStyle={{ minHeight: 52 }}
      >
        Done
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  header: {
    borderRadius: CornerRadius.xl,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  headerTitle: { marginTop: Spacing.md, textAlign: 'center' },
  headerSubtitle: { marginTop: Spacing.xs, textAlign: 'center' },
  actions: { marginTop: Spacing.lg },
});

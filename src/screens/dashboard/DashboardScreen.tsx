import { EverydayPreview } from '../../practice/everyday/EverydayPreview';
import { ListenPractice } from '../../practice/listen/ListenPractice';
import { PracticeEntry } from '../../practice/PracticeEntry';
import React, { useMemo } from 'react';
import { View, StyleSheet, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Text,
  Card,
  Avatar,
  Button,
  Chip,
  IconButton,
  List,
  Divider,
  ProgressBar,
  FAB,
} from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useFabBottomOffset } from '../../app/FloatingTabBar';
import { useSessionStore } from '../../stores/useSessionStore';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { useTriageStore } from '../../stores/useTriageStore';
import { formatTime, formatConfidence } from '../../utils/formatters';
import { CheckOutcome } from '../../types/models';

const SHAPE_LARGE = 28;
const SHAPE_MEDIUM = 20;
const SHAPE_PILL = 999;

function greetingForHour(hour: number) {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

type QuickAction = {
  key: string;
  label: string;
  icon: string;
  tab: 'FASTCheck' | 'Speak' | 'Selfi' | 'Settings';
  screen?: string;
  highlight?: boolean;
};

const QUICK_ACTIONS: QuickAction[] = [
  { key: 'talk', label: 'Talk', icon: 'microphone', tab: 'Speak', screen: 'Talk', highlight: true },
  { key: 'fast', label: 'FAST Check', icon: 'heart-pulse', tab: 'FASTCheck', screen: 'Home' },
  { key: 'selfi', label: 'Selfie', icon: 'face-recognition', tab: 'Selfi', screen: 'SelfiHome' },
  { key: 'history', label: 'History', icon: 'history', tab: 'Speak', screen: 'SessionHistory' },
];

export function DashboardScreen() {
  const theme = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 360;
  const fabBottom = useFabBottomOffset();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const profile = useProfileStore((s) => s.profile);
  const sessions = useSessionStore((s) => s.sessions);
  const lastTriage = useTriageStore((s) => s.currentSession);
  const isCalibrated = useSelfiStore((s) => s.isCalibrated);
  const selfiSessions = useSelfiStore((s) => s.sessionCount);
  const coachingNote = useSelfiStore((s) => s.coachingNote);

  const now = new Date();
  const greeting = greetingForHour(now.getHours());

  const recent = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    return sessions.filter((s) => new Date(s.timestamp) >= cutoff);
  }, [sessions]);

  const todaySessions = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return sessions.filter((s) => new Date(s.timestamp) >= today);
  }, [sessions]);

  const avgConfidence = recent.length
    ? recent.reduce((sum, s) => sum + s.confidence, 0) / recent.length
    : 0;

  const dailyGoal = 5;
  const goalProgress = Math.min(todaySessions.length / dailyGoal, 1);

  const lastFastFlagged = lastTriage?.overallResult === CheckOutcome.Abnormal;
  const lastFastNormal = lastTriage?.overallResult === CheckOutcome.Normal;

  const goToTab = (tab: QuickAction['tab'], screen?: string) => {
    if (screen) {
      navigation.navigate(tab, { screen });
    } else {
      navigation.navigate(tab);
    }
  };

  const fastChipColor = lastFastFlagged
    ? theme.colors.errorContainer
    : lastFastNormal
    ? theme.custom.successContainer
    : theme.colors.surfaceVariant;
  const fastChipText = lastFastFlagged
    ? theme.colors.onErrorContainer
    : lastFastNormal
    ? theme.custom.onSuccessContainer
    : theme.colors.onSurfaceVariant;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.md },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero — gradient greeting + today snapshot */}
        <LinearGradient
          colors={[theme.colors.primaryContainer, theme.colors.tertiaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroTopRow}>
            <View style={{ flex: 1 }}>
              <Text
                variant="labelLarge"
                style={{ color: theme.colors.onPrimaryContainer, opacity: 0.8 }}
              >
                {greeting}
              </Text>
              <Text
                variant="headlineMedium"
                style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}
              >
                {profile?.name ? profile.name : 'Welcome back'}
              </Text>
            </View>
            <IconButton
              mode="contained"
              icon="cog-outline"
              iconColor={theme.colors.onPrimary}
              containerColor={theme.colors.primary}
              size={22}
              onPress={() => goToTab('Settings')}
              accessibilityLabel="Open settings"
            />
          </View>

          <View style={[styles.heroSnapshotRow, singleColumn && { flexWrap: 'wrap' }]}>
            <View style={{ flex: 1 }}>
              <Text
                variant="labelMedium"
                style={{ color: theme.colors.onPrimaryContainer, opacity: 0.75 }}
              >
                Today
              </Text>
              <Text
                variant="displaySmall"
                style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}
              >
                {todaySessions.length}
                <Text
                  variant="titleMedium"
                  style={{ color: theme.colors.onPrimaryContainer, opacity: 0.6 }}
                >
                  {`  / ${dailyGoal}`}
                </Text>
              </Text>
              <Text
                variant="labelSmall"
                style={{ color: theme.colors.onPrimaryContainer, opacity: 0.75, marginTop: 2 }}
              >
                conversations
              </Text>
            </View>
            <Chip
              compact
              icon={
                lastFastFlagged
                  ? 'alert-octagon'
                  : lastFastNormal
                  ? 'shield-check'
                  : 'shield-outline'
              }
              style={{ backgroundColor: fastChipColor, borderRadius: SHAPE_PILL }}
              textStyle={{ color: fastChipText, fontWeight: '600' }}
            >
              {lastFastFlagged
                ? 'Signs observed'
                : lastFastNormal
                ? 'No flag on last check'
                : lastTriage ? 'Check incomplete' : 'No FAST yet'}
            </Chip>
          </View>

          <ProgressBar
            progress={goalProgress}
            color={theme.colors.primary}
            style={styles.heroProgress}
          />
        </LinearGradient>
        <PracticeEntry />

        {/* Stat tiles */}
        <View style={[styles.statGrid, singleColumn && { flexDirection: 'column' }]}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.colors.secondaryContainer },
            ]}
          >
            <Avatar.Icon
              icon="message-text-outline"
              size={36}
              style={{ backgroundColor: theme.colors.secondary }}
              color={theme.colors.onSecondary}
            />
            <Text
              variant="headlineMedium"
              style={{ color: theme.colors.onSecondaryContainer, fontWeight: '700' }}
            >
              {sessions.length}
            </Text>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSecondaryContainer, opacity: 0.75 }}
            >
              Sessions
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.colors.tertiaryContainer },
            ]}
          >
            <Avatar.Icon
              icon="chart-line-variant"
              size={36}
              style={{ backgroundColor: theme.colors.tertiary }}
              color={theme.colors.onTertiary}
            />
            <Text
              variant="headlineMedium"
              style={{ color: theme.colors.onTertiaryContainer, fontWeight: '700' }}
            >
              {recent.length ? formatConfidence(avgConfidence) : '—'}
            </Text>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onTertiaryContainer, opacity: 0.75 }}
            >
              Confidence
            </Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.custom.successContainer },
            ]}
          >
            <Avatar.Icon
              icon="face-recognition"
              size={36}
              style={{ backgroundColor: theme.custom.success }}
              color={theme.custom.onSuccess}
            />
            <Text
              variant="headlineMedium"
              style={{ color: theme.custom.onSuccessContainer, fontWeight: '700' }}
            >
              {selfiSessions}
            </Text>
            <Text
              variant="labelMedium"
              style={{ color: theme.custom.onSuccessContainer, opacity: 0.75 }}
            >
              Selfie
            </Text>
          </View>
        </View>

        {/* Quick actions */}
        <Text variant="titleMedium" style={[styles.sectionLabel, { fontWeight: '700' }]}>
          Quick actions
        </Text>
        <View style={[styles.actionsGrid, singleColumn && { flexDirection: 'column' }]}>
          {QUICK_ACTIONS.map((action) =>
            action.highlight ? (
              <Pressable
                accessibilityRole="button"
                key={action.key}
                onPress={() => goToTab(action.tab, action.screen)}
                style={({ pressed }) => [
                  styles.actionCardWide,
                  { transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={[theme.colors.primary, theme.colors.tertiary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.actionGradient}
                >
                  <Avatar.Icon
                    icon={action.icon}
                    size={56}
                    style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
                    color={theme.colors.onPrimary}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      variant="titleLarge"
                      style={{ color: theme.colors.onPrimary, fontWeight: '700' }}
                    >
                      {action.label}
                    </Text>
                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onPrimary, opacity: 0.85 }}
                    >
                      Tap to start a conversation
                    </Text>
                  </View>
                  <Avatar.Icon
                    icon="arrow-right"
                    size={32}
                    style={{ backgroundColor: 'transparent' }}
                    color={theme.colors.onPrimary}
                  />
                </LinearGradient>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                key={action.key}
                onPress={() => goToTab(action.tab, action.screen)}
                style={({ pressed }) => [
                  styles.actionCard,
                  singleColumn && { flexBasis: 'auto' },
                  { backgroundColor: theme.colors.surfaceVariant },
                  { transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <Avatar.Icon
                  icon={action.icon}
                  size={44}
                  style={{ backgroundColor: theme.colors.secondaryContainer }}
                  color={theme.colors.onSecondaryContainer}
                />
                <Text
                  variant="titleSmall"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    fontWeight: '600',
                    textAlign: 'center',
                  }}
                >
                  {action.label}
                </Text>
              </Pressable>
            ),
          )}
        </View>

        {__DEV__ && <EverydayPreview />}

        {/* Calibration nudge */}
        {!isCalibrated && (
          <Pressable
            accessibilityRole="button"
            onPress={() => goToTab('Selfi', 'Calibration')}
            style={({ pressed }) => [
              styles.nudge,
              { backgroundColor: theme.colors.tertiaryContainer },
              { transform: [{ scale: pressed ? 0.99 : 1 }] },
            ]}
          >
            <Avatar.Icon
              icon="tune-vertical"
              size={48}
              style={{ backgroundColor: theme.colors.tertiary }}
              color={theme.colors.onTertiary}
            />
            <View style={{ flex: 1 }}>
              <Text
                variant="titleMedium"
                style={{ color: theme.colors.onTertiaryContainer, fontWeight: '700' }}
              >
                Calibrate Selfie
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onTertiaryContainer, opacity: 0.8 }}
              >
                Unlock exercises in about 30 seconds
              </Text>
            </View>
            <IconButton
              icon="chevron-right"
              accessible={false}
              iconColor={theme.colors.onTertiaryContainer}
              size={24}
            />
          </Pressable>
        )}

        {__DEV__ && <ListenPractice />}

        {/* Recent activity */}
        <Text variant="titleMedium" style={[styles.sectionLabel, { fontWeight: '700' }]}>
          Recent activity
        </Text>
        {sessions.length === 0 ? (
          <View
            style={[
              styles.emptyState,
              { backgroundColor: theme.colors.surfaceVariant },
            ]}
          >
            <Avatar.Icon
              icon="message-outline"
              size={64}
              style={{ backgroundColor: theme.colors.surface }}
              color={theme.colors.onSurfaceVariant}
            />
            <Text
              variant="titleMedium"
              style={{ marginTop: Spacing.sm, fontWeight: '700' }}
            >
              No conversations yet
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}
            >
              Tap the Talk button below to start your first session
            </Text>
          </View>
        ) : (
          <Card mode="contained" style={styles.activityCard}>
            {sessions.slice(0, 3).flatMap((session, i, arr) => [
              <List.Item
                key={`item-${session.id}`}
                title={session.reconstructedText || 'No suggested message'}
                titleNumberOfLines={1}
                titleStyle={{ fontWeight: '600' }}
                description={`${formatTime(session.timestamp)} · ${formatConfidence(
                  session.confidence,
                )}`}
                left={(props) => (
                  <Avatar.Icon
                    {...props}
                    icon="message-text-outline"
                    size={36}
                    style={{ backgroundColor: theme.colors.secondaryContainer }}
                    color={theme.colors.onSecondaryContainer}
                  />
                )}
                right={(props) => <List.Icon {...props} icon="chevron-right" />}
                onPress={() => goToTab('Speak', 'SessionHistory')}
              />,
              i < Math.min(arr.length, 3) - 1 ? (
                <Divider key={`div-${session.id}`} style={{ marginLeft: 72 }} />
              ) : null,
            ])}
            <Card.Actions>
              <Button mode="text" onPress={() => goToTab('Speak', 'SessionHistory')}>
                View all
              </Button>
            </Card.Actions>
          </Card>
        )}

        {/* AI Coach */}
        {coachingNote && (
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.tertiary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.coach}
          >
            <View style={styles.coachHeader}>
              <Avatar.Icon
                icon="lightbulb-on-outline"
                size={40}
                style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
                color={theme.colors.onPrimary}
              />
              <Text
                variant="titleMedium"
                style={{ color: theme.colors.onPrimary, fontWeight: '700' }}
              >
                AI Coach
              </Text>
            </View>
            <Text
              variant="bodyLarge"
              style={{ color: theme.colors.onPrimary, lineHeight: 24 }}
            >
              {coachingNote}
            </Text>
          </LinearGradient>
        )}
      </ScrollView>

      <FAB
        icon="microphone"
        label="Talk"
        onPress={() => goToTab('Speak', 'Talk')}
        style={[styles.fab, { backgroundColor: theme.colors.primary, bottom: fabBottom }]}
        color={theme.colors.onPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 180,
    gap: Spacing.md,
  },
  hero: {
    borderRadius: SHAPE_LARGE,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  heroSnapshotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  heroProgress: {
    height: 10,
    borderRadius: SHAPE_PILL,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  statGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    borderRadius: SHAPE_MEDIUM,
    padding: Spacing.md,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  sectionLabel: {
    marginTop: Spacing.xs,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actionCardWide: {
    width: '100%',
    borderRadius: SHAPE_LARGE,
    overflow: 'hidden',
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  actionCard: {
    flexBasis: '31%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: SHAPE_MEDIUM,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
    minHeight: 110,
  },
  nudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: SHAPE_LARGE,
    padding: Spacing.md,
  },
  activityCard: {
    borderRadius: SHAPE_LARGE,
    overflow: 'hidden',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.xs,
    borderRadius: SHAPE_LARGE,
  },
  coach: {
    borderRadius: SHAPE_LARGE,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  coachHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  fab: {
    position: 'absolute',
    right: Spacing.md,
    bottom: 96,
    borderRadius: SHAPE_LARGE,
  },
  statusBarOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
});

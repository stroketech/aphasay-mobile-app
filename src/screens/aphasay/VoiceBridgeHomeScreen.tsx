import React from 'react';
import { View, StyleSheet, ScrollView, Pressable, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Text, Avatar, Button, FAB } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme, Spacing } from '../../theme';
import { useFabBottomOffset } from '../../app/FloatingTabBar';
import { useAppStore } from '../../stores/useAppStore';
import { AphaSayStackParamList } from '../../types/navigation';
import { UserRole } from '../../types/models';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'VoiceBridgeHome'>;

const SHAPE_LARGE = 28;
const SHAPE_MEDIUM = 20;

interface ShortcutTile {
  title: string;
  icon: string;
  to: keyof AphaSayStackParamList;
  tone: 'secondary' | 'tertiary' | 'success' | 'primary';
}

const SHORTCUTS: ShortcutTile[] = [
  { title: 'Communication board', icon: 'clipboard-text-outline', to: 'QuickPhrases', tone: 'secondary' },
  { title: 'History', icon: 'history', to: 'SessionHistory', tone: 'tertiary' },
  { title: 'Progress', icon: 'chart-line-variant', to: 'ProgressDashboard', tone: 'success' },
];

export function VoiceBridgeHomeScreen({ navigation }: Props) {
  const theme = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 320;
  const userRole = useAppStore((s) => s.currentUserRole);
  const fabBottom = useFabBottomOffset();
  const insets = useSafeAreaInsets();

  const tonePalette = (tone: ShortcutTile['tone']) => {
    switch (tone) {
      case 'primary':
        return {
          bg: theme.colors.primaryContainer,
          fg: theme.colors.onPrimaryContainer,
          icon: theme.colors.primary,
          onIcon: theme.colors.onPrimary,
        };
      case 'secondary':
        return {
          bg: theme.colors.secondaryContainer,
          fg: theme.colors.onSecondaryContainer,
          icon: theme.colors.secondary,
          onIcon: theme.colors.onSecondary,
        };
      case 'tertiary':
        return {
          bg: theme.colors.tertiaryContainer,
          fg: theme.colors.onTertiaryContainer,
          icon: theme.colors.tertiary,
          onIcon: theme.colors.onTertiary,
        };
      case 'success':
        return {
          bg: theme.custom.successContainer,
          fg: theme.custom.onSuccessContainer,
          icon: theme.custom.success,
          onIcon: theme.custom.onSuccess,
        };
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        <LinearGradient
          colors={[theme.colors.primaryContainer, theme.colors.secondaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Avatar.Icon
            icon="message-text"
            size={64}
            style={{ backgroundColor: theme.colors.primary }}
            color={theme.colors.onPrimary}
          />
          <Text
            variant="displaySmall"
            style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}
          >
            AphaSay
          </Text>
          <Text
            variant="bodyLarge"
            style={{ color: theme.colors.onPrimaryContainer, opacity: 0.85 }}
          >
            AI-powered voice for everyday communication
          </Text>
        </LinearGradient>

        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('Talk')}
          style={({ pressed }) => [
            styles.heroAction,
            { transform: [{ scale: pressed ? 0.98 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={[theme.colors.primary, theme.colors.tertiary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroActionInner}
          >
            <Avatar.Icon
              icon="microphone"
              size={56}
              style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}
              color={theme.colors.onPrimary}
            />
            <View style={{ flex: 1 }}>
              <Text
                variant="titleLarge"
                style={{ color: theme.colors.onPrimary, fontWeight: '700' }}
              >
                Start Talk
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onPrimary, opacity: 0.9 }}
              >
                Tap to begin a new conversation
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

        <Text variant="titleMedium" style={[styles.sectionLabel, { fontWeight: '700' }]}>
          Shortcuts
        </Text>
        <View style={[styles.grid, singleColumn && { flexDirection: 'column' }]}>
          {SHORTCUTS.map((tile) => {
            const tone = tonePalette(tile.tone);
            return (
              <Pressable
                accessibilityRole="button"
                key={tile.title}
                onPress={() => navigation.navigate(tile.to as never)}
                style={({ pressed }) => [
                  styles.tile,
                  singleColumn && { flexBasis: 'auto' },
                  { backgroundColor: tone.bg },
                  { transform: [{ scale: pressed ? 0.97 : 1 }] },
                ]}
              >
                <Avatar.Icon
                  icon={tile.icon}
                  size={44}
                  style={{ backgroundColor: tone.icon }}
                  color={tone.onIcon}
                />
                <Text
                  variant="titleSmall"
                  style={{ color: tone.fg, fontWeight: '700', textAlign: 'center' }}
                >
                  {tile.title}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {__DEV__ && (
          <Button mode="outlined" onPress={() => navigation.navigate('LanguagePractice')}>
            Practice preview
          </Button>
        )}
        <View style={styles.footerActions}>
          {userRole === UserRole.Caregiver && (
            <Button
              mode="outlined"
              icon="account-supervisor"
              onPress={() => navigation.navigate('CaregiverDashboard')}
              style={{ borderRadius: 999 }}
              contentStyle={{ minHeight: 48 }}
            >
              Caregiver Dashboard
            </Button>
          )}
          <Button
            mode="text"
            icon="account-cog"
            onPress={() => navigation.navigate('PatientProfileSetup')}
          >
            Set up profile
          </Button>
          {__DEV__ && (
            <Button mode="outlined" onPress={() => navigation.navigate("PronunciationReview")}>
              Practice · Word audio review
            </Button>
          )}
        </View>
      </ScrollView>

      <FAB
        icon="microphone"
        label="Talk"
        onPress={() => navigation.navigate('Talk')}
        style={[styles.fab, { backgroundColor: theme.colors.primary, bottom: fabBottom }]}
        color={theme.colors.onPrimary}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: 180,
    gap: Spacing.md,
  },
  hero: {
    borderRadius: SHAPE_LARGE,
    padding: Spacing.lg,
    gap: Spacing.sm,
    alignItems: 'flex-start',
  },
  heroAction: {
    borderRadius: SHAPE_LARGE,
    overflow: 'hidden',
  },
  heroActionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  sectionLabel: {
    marginTop: Spacing.xs,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: SHAPE_MEDIUM,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.sm,
    minHeight: 120,
  },
  footerActions: {
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  fab: {
    position: 'absolute',
    right: Spacing.md,
    bottom: 96,
    borderRadius: SHAPE_LARGE,
  },
});

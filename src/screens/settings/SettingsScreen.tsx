import { deleteTalkClip } from '../../services/device/talkClip';
import React, { useEffect, useState } from 'react';
import { StyleSheet, ScrollView, View, Pressable, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Text,
  Switch,
  TextInput,
  Avatar,
  IconButton,
  SegmentedButtons,
  Snackbar,
} from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useAppStore } from '../../stores/useAppStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useProfileStore } from '../../stores/useProfileStore';
import { useSessionStore } from '../../stores/useSessionStore';
import {
  getOpenAIKey,
  getElevenLabsKey,
  setOpenAIKey,
  setElevenLabsKey,
  clearKeys,
} from '../../services/networking/apiKeyManager';
import { selection, notificationSuccess } from '../../services/device/haptics';

const SHAPE_LARGE = 28;
const SHAPE_MEDIUM = 20;

export function SettingsScreen() {
  const theme = useAppTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  // Stores
  const comfortMode = useAppStore((s) => s.isComfortModeEnabled);
  const toggleComfortMode = useAppStore((s) => s.toggleComfortMode);

  const emergencyContact = useSettingsStore((s) => s.emergencyContact);
  const setEmergencyContactStore = useSettingsStore((s) => s.setEmergencyContact);
  const clearEmergencyContact = useSettingsStore((s) => s.clearEmergencyContact);

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const currentUser = useAuthStore((s) => s.currentUser);
  const signOut = useAuthStore((s) => s.signOut);

  const profile = useProfileStore((s) => s.profile);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const clearProfile = useProfileStore((s) => s.clearProfile);

  const sessions = useSessionStore((s) => s.sessions);
  const clearSessions = useSessionStore((s) => s.clearSessions);

  // Local state
  const [contactName, setContactName] = useState(emergencyContact?.name ?? '');
  const [contactPhone, setContactPhone] = useState(emergencyContact?.phoneNumber ?? '');
  const [openaiKey, setOpenaiKeyLocal] = useState('');
  const [elevenlabsKey, setElevenlabsKeyLocal] = useState('');
  const [hasOpenAI, setHasOpenAI] = useState(false);
  const [hasElevenLabs, setHasElevenLabs] = useState(false);
  const [snackbar, setSnackbar] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const o = await getOpenAIKey();
      const e = await getElevenLabsKey();
      setHasOpenAI(!!o);
      setHasElevenLabs(!!e);
    })();
  }, []);

  // ─── Handlers ─────────────────────────────────────────────

  const showSnack = (msg: string) => setSnackbar(msg);

  const handleSaveContact = () => {
    if (!contactName.trim() || !contactPhone.trim()) {
      showSnack('Name and phone are required.');
      return;
    }
    setEmergencyContactStore({
      name: contactName.trim(),
      phoneNumber: contactPhone.trim(),
      relationship: emergencyContact?.relationship ?? 'Emergency Contact',
    });
    notificationSuccess();
    showSnack('Emergency contact saved.');
  };

  const handleClearContact = () => {
    clearEmergencyContact();
    setContactName('');
    setContactPhone('');
    showSnack('Emergency contact cleared.');
  };

  const handleSaveOpenAI = async () => {
    const key = openaiKey.trim();
    if (!key) {
      showSnack('Enter a key first.');
      return;
    }
    await setOpenAIKey(key);
    setHasOpenAI(true);
    setOpenaiKeyLocal('');
    notificationSuccess();
    showSnack('OpenAI key saved.');
  };

  const handleSaveElevenLabs = async () => {
    const key = elevenlabsKey.trim();
    if (!key) {
      showSnack('Enter a key first.');
      return;
    }
    await setElevenLabsKey(key);
    setHasElevenLabs(true);
    setElevenlabsKeyLocal('');
    notificationSuccess();
    showSnack('ElevenLabs key saved.');
  };

  const handleClearKeys = () => {
    Alert.alert(
      'Clear API keys?',
      'AphaSay will fall back to on-device speech for synthesis. You can set them again any time.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await clearKeys();
            setHasOpenAI(false);
            setHasElevenLabs(false);
            showSnack('API keys cleared.');
          },
        },
      ],
    );
  };

  const handleClearSessions = () => {
    Alert.alert(
      'Delete all conversation history?',
      `${sessions.length} session${sessions.length === 1 ? '' : 's'} and linked local recordings will be removed permanently.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            const failed = useSessionStore.getState().sessions.filter(session => {
              if (!session.audioUrl?.startsWith('file:')) return false;
              try {
                deleteTalkClip(session.audioUrl);
                return false;
              } catch {
                return true;
              }
            });
            if (failed.length) {
              useSessionStore.getState().setSessions(failed);
              showSnack('Some recordings could not be deleted. Their entries remain for retry.');
            } else {
              clearSessions();
              showSnack('History cleared.');
            }
          },
        },
      ],
    );
  };

  const handleClearProfile = () => {
    Alert.alert(
      'Reset profile?',
      'All profile data and family members will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            clearProfile();
            showSnack('Profile reset.');
          },
        },
      ],
    );
  };

  const handleSignOut = () => {
    Alert.alert('Sign out?', 'You will need to sign in again to sync data.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          showSnack('Signed out.');
        },
      },
    ]);
  };

  const handleSetSpeechSpeed = (value: string) => {
    selection();
    updateProfile({
      communicationPreferences: {
        ...(profile?.communicationPreferences ?? {
          speechSpeed: 1.0,
          confidenceThreshold: 0.8,
        }),
        speechSpeed: parseFloat(value),
      },
    });
  };

  const handleToggleAutoSpeak = (value: boolean) => {
    updateProfile({
      communicationPreferences: {
        ...(profile?.communicationPreferences ?? {
          speechSpeed: 1.0,
          confidenceThreshold: 0.8,
        }),
        autoSpeak: value,
      },
    });
  };

  const goToProfileSetup = () => {
    navigation.getParent()?.navigate('Speak', { screen: 'PatientProfileSetup' });
  };

  const goToSelfiCalibration = () => {
    navigation.getParent()?.navigate('Selfi', { screen: 'Calibration' });
  };

  // ─── Render helpers ───────────────────────────────────────

  const SectionHeader = ({ icon, title, tone }: { icon: string; title: string; tone: 'primary' | 'secondary' | 'tertiary' | 'error' }) => {
    const toneBg = {
      primary: theme.colors.primary,
      secondary: theme.colors.secondary,
      tertiary: theme.colors.tertiary,
      error: theme.colors.error,
    }[tone];
    const toneFg = {
      primary: theme.colors.onPrimary,
      secondary: theme.colors.onSecondary,
      tertiary: theme.colors.onTertiary,
      error: theme.colors.onError,
    }[tone];
    return (
      <View style={styles.sectionHeader}>
        <Avatar.Icon
          icon={icon}
          size={32}
          style={{ backgroundColor: toneBg }}
          color={toneFg}
        />
        <Text accessibilityRole="header" variant="titleMedium" style={{ fontWeight: '700', flexShrink: 1 }}>
          {title}
        </Text>
      </View>
    );
  };

  const Row = ({
    icon,
    title,
    description,
    right,
    onPress,
  }: {
    icon: string;
    title: string;
    description?: string;
    right?: React.ReactNode;
    onPress?: () => void;
  }) => {
    const contents = (
      <>
        <Avatar.Icon
          icon={icon}
          size={36}
          style={{ backgroundColor: theme.colors.surfaceVariant }}
          color={theme.colors.onSurfaceVariant}
        />
        <View style={{ flex: 1 }}>
          <Text variant="titleSmall" style={{ fontWeight: '600' }}>
            {title}
          </Text>
          {description ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {description}
            </Text>
          ) : null}
        </View>
        {onPress ? (
          <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {right}
          </View>
        ) : right}
      </>
    );
    if (!onPress) return <View style={styles.row}>{contents}</View>;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityHint={description}
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && { opacity: 0.8 }]}
      >
        {contents}
      </Pressable>
    );
  };

  // ─── Profile / hero ───────────────────────────────────────

  const displayName = profile?.name ?? currentUser?.email ?? 'Guest';
  const roleLabel = isAuthenticated ? 'Signed in' : 'Local only';

  const speechSpeed = profile?.communicationPreferences.speechSpeed ?? 1.0;
  const autoSpeak = profile?.communicationPreferences.autoSpeak ?? false;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + Spacing.md }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <LinearGradient
          colors={[theme.colors.primaryContainer, theme.colors.tertiaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <Avatar.Text
            label={displayName.slice(0, 1).toUpperCase()}
            size={64}
            style={{ backgroundColor: theme.colors.primary }}
            color={theme.colors.onPrimary}
            labelStyle={{ fontSize: 28, fontWeight: '700' }}
          />
          <View style={{ flex: 1 }}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onPrimaryContainer, opacity: 0.75, letterSpacing: 1 }}
            >
              {roleLabel.toUpperCase()}
            </Text>
            <Text
              variant="headlineSmall"
              style={{ color: theme.colors.onPrimaryContainer, fontWeight: '700' }}
            >
              {displayName}
            </Text>
            {currentUser?.email && profile?.name && (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onPrimaryContainer, opacity: 0.75 }}
                >
                {currentUser.email}
              </Text>
            )}
          </View>
        </LinearGradient>

        {/* Account */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="account-circle-outline" title="Account" tone="primary" />
          <Row
            icon="account-edit-outline"
            title="Patient profile"
            description={profile ? 'Edit your profile and family' : 'Set up your profile'}
            right={<MaterialCommunityIcons accessible={false} name="chevron-right" size={22} color={theme.colors.onSurfaceVariant} />}
            onPress={goToProfileSetup}
          />
          {isAuthenticated ? (
            <Row
              icon="logout"
              title="Sign out"
              description={currentUser?.email ?? undefined}
              right={<MaterialCommunityIcons accessible={false} name="chevron-right" size={22} color={theme.colors.onSurfaceVariant} />}
              onPress={handleSignOut}
            />
          ) : (
            <Row
              icon="login"
              title="Sign in"
              description="Sync your data across devices"
              right={<IconButton icon="chevron-right" size={20} />}
              onPress={() => showSnack('Sign-in flow not wired in this view.')}
            />
          )}
        </View>

        {/* Voice & speech */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="microphone-settings" title="Voice & speech" tone="tertiary" />

          <View style={styles.subSection}>
            <Text variant="labelLarge" style={{ fontWeight: '600' }}>
              Speech speed
            </Text>
            <SegmentedButtons
              value={String(speechSpeed)}
              onValueChange={handleSetSpeechSpeed}
              density="medium"
              buttons={[
                { value: '0.75', label: 'Slow' },
                { value: '1', label: 'Normal' },
                { value: '1.25', label: 'Fast' },
              ]}
            />
          </View>

          <Row
            icon="play-speed"
            title="Auto-speak high confidence"
            description="Read out reconstructions automatically when confidence is high"
            right={<Switch accessibilityLabel="Auto-speak high confidence" value={autoSpeak} onValueChange={handleToggleAutoSpeak} />}
          />
        </View>

        {/* Display */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="palette-outline" title="Display" tone="secondary" />
          <Row
            icon="weather-sunset"
            title="Comfort mode"
            description="Warmer tones, reduced blue light"
            right={<Switch accessibilityLabel="Comfort mode" value={comfortMode} onValueChange={toggleComfortMode} />}
          />
          <Row
            icon="face-recognition"
            title="Selfie calibration"
            description="Recalibrate face baseline for exercises"
            right={<MaterialCommunityIcons accessible={false} name="chevron-right" size={22} color={theme.colors.onSurfaceVariant} />}
            onPress={goToSelfiCalibration}
          />
        </View>

        {/* Emergency contact */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="phone-alert" title="Emergency contact" tone="error" />
          <View style={styles.formGroup}>
            <TextInput
              mode="outlined"
              label="Contact name"
              value={contactName}
              onChangeText={setContactName}
              left={<TextInput.Icon icon="account-outline" />}
              outlineStyle={{ borderRadius: 14 }}
            />
            <TextInput
              mode="outlined"
              label="Phone number"
              value={contactPhone}
              onChangeText={setContactPhone}
              keyboardType="phone-pad"
              left={<TextInput.Icon icon="phone-outline" />}
              outlineStyle={{ borderRadius: 14 }}
            />
            <View style={styles.formActions}>
              <Pressable
                onPress={handleSaveContact}
                style={({ pressed }) => [
                  styles.primaryActionBtn,
                  { transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <LinearGradient
                  colors={[theme.colors.primary, theme.colors.tertiary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryActionInner}
                >
                  <Avatar.Icon
                    icon="content-save"
                    size={28}
                    style={{ backgroundColor: 'transparent' }}
                    color={theme.colors.onPrimary}
                  />
                  <Text
                    variant="titleSmall"
                    style={{ color: theme.colors.onPrimary, fontWeight: '700' }}
                  >
                    Save
                  </Text>
                </LinearGradient>
              </Pressable>
              {emergencyContact && (
                <Pressable
                  onPress={handleClearContact}
                  style={({ pressed }) => [
                    styles.ghostBtn,
                    {
                      borderColor: theme.colors.outline,
                      transform: [{ scale: pressed ? 0.98 : 1 }],
                    },
                  ]}
                >
                  <Text variant="titleSmall" style={{ color: theme.colors.error, fontWeight: '600' }}>
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>

        {/* AI keys */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="key-variant" title="AI keys" tone="tertiary" />
          <Text
            variant="bodySmall"
            style={{
              color: theme.colors.onSurfaceVariant,
              paddingHorizontal: Spacing.md,
              marginBottom: Spacing.sm,
            }}
          >
            Required for voice transcription and AI synthesis. Stored in secure keychain.
          </Text>

          <View style={styles.formGroup}>
            <View style={styles.keyRow}>
              <Avatar.Icon
                icon={hasOpenAI ? 'check-circle' : 'circle-outline'}
                size={28}
                style={{
                  backgroundColor: hasOpenAI
                    ? theme.custom.successContainer
                    : theme.colors.surfaceVariant,
                }}
                color={hasOpenAI ? theme.custom.onSuccessContainer : theme.colors.onSurfaceVariant}
              />
              <Text variant="titleSmall" style={{ flex: 1, fontWeight: '600' }}>
                OpenAI
              </Text>
              <Text
                variant="labelMedium"
                style={{
                  color: hasOpenAI ? theme.custom.success : theme.colors.onSurfaceVariant,
                  fontWeight: '600',
                }}
              >
                {hasOpenAI ? 'Set' : 'Not set'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
              <TextInput
                mode="outlined"
                label="OpenAI API key"
                value={openaiKey}
                onChangeText={setOpenaiKeyLocal}
                secureTextEntry
                autoCapitalize="none"
                style={{ flex: 1 }}
                outlineStyle={{ borderRadius: 14 }}
              />
              <IconButton
                mode="contained"
                icon="content-save"
                onPress={handleSaveOpenAI}
                size={22}
              />
            </View>

            <View style={[styles.keyRow, { marginTop: Spacing.sm }]}>
              <Avatar.Icon
                icon={hasElevenLabs ? 'check-circle' : 'circle-outline'}
                size={28}
                style={{
                  backgroundColor: hasElevenLabs
                    ? theme.custom.successContainer
                    : theme.colors.surfaceVariant,
                }}
                color={
                  hasElevenLabs ? theme.custom.onSuccessContainer : theme.colors.onSurfaceVariant
                }
              />
              <Text variant="titleSmall" style={{ flex: 1, fontWeight: '600' }}>
                ElevenLabs
              </Text>
              <Text
                variant="labelMedium"
                style={{
                  color: hasElevenLabs ? theme.custom.success : theme.colors.onSurfaceVariant,
                  fontWeight: '600',
                }}
              >
                {hasElevenLabs ? 'Set' : 'Not set'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
              <TextInput
                mode="outlined"
                label="ElevenLabs API key"
                value={elevenlabsKey}
                onChangeText={setElevenlabsKeyLocal}
                secureTextEntry
                autoCapitalize="none"
                style={{ flex: 1 }}
                outlineStyle={{ borderRadius: 14 }}
              />
              <IconButton
                mode="contained"
                icon="content-save"
                onPress={handleSaveElevenLabs}
                size={22}
              />
            </View>

            {(hasOpenAI || hasElevenLabs) && (
              <Pressable
                onPress={handleClearKeys}
                style={({ pressed }) => [
                  styles.ghostBtn,
                  {
                    borderColor: theme.colors.error,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}
              >
                <Text variant="titleSmall" style={{ color: theme.colors.error, fontWeight: '600' }}>
                  Clear all keys
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Data */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="database-outline" title="Data" tone="secondary" />
          <Row
            icon="history"
            title="Clear conversation history"
            description={`${sessions.length} session${sessions.length === 1 ? '' : 's'} stored`}
            right={<MaterialCommunityIcons accessible={false} name="trash-can-outline" size={22} color={theme.colors.error} />}
            onPress={handleClearSessions}
          />
          <Row
            icon="account-remove-outline"
            title="Reset profile"
            description="Remove patient profile and family members"
            right={<MaterialCommunityIcons accessible={false} name="trash-can-outline" size={22} color={theme.colors.error} />}
            onPress={handleClearProfile}
          />
        </View>

        {/* About */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <SectionHeader icon="information-outline" title="About" tone="primary" />
          <Row
            icon="cellphone"
            title="AphaSay"
            description="Version 1.0.0"
          />
          <Text
            variant="bodySmall"
            style={{
              color: theme.colors.onSurfaceVariant,
              padding: Spacing.md,
              paddingTop: 0,
            }}
          >
            FAST Check is a screening tool, not a medical device. Always seek professional medical
            advice in an emergency.
          </Text>
        </View>
      </ScrollView>

      <Snackbar
        visible={snackbar !== null}
        onDismiss={() => setSnackbar(null)}
        duration={2500}
      >
        {snackbar ?? ''}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: 130,
    gap: Spacing.md,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: SHAPE_LARGE,
    padding: Spacing.lg,
  },
  card: {
    borderRadius: SHAPE_LARGE,
    padding: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  subSection: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  formGroup: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    gap: Spacing.sm,
  },
  formActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  primaryActionBtn: {
    flex: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  primaryActionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },
  ghostBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  keyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});

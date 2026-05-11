import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TextInput } from 'react-native';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { SecondaryButton } from '../../components/buttons/SecondaryButton';
import { TextButton } from '../../components/buttons/TextButton';
import { useAppStore } from '../../stores/useAppStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

export function SettingsScreen() {
  const { colors } = useTheme();
  const comfortMode = useAppStore((s) => s.isComfortModeEnabled);
  const toggleComfortMode = useAppStore((s) => s.toggleComfortMode);
  const { isAuthenticated, currentUser, signOut } = useAuthStore();
  const { emergencyContact, setEmergencyContact } = useSettingsStore();

  const [contactName, setContactName] = useState(emergencyContact?.name ?? '');
  const [contactPhone, setContactPhone] = useState(emergencyContact?.phoneNumber ?? '');

  const handleSaveContact = () => {
    if (contactName && contactPhone) {
      setEmergencyContact({
        name: contactName,
        phoneNumber: contactPhone,
        relationship: 'Emergency Contact',
      });
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      {/* Display */}
      <Text style={[Typography.sectionTitle, styles.sectionHeader, { color: colors.text }]}>Display</Text>
      <ElevatedCard>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[Typography.bodyText, { color: colors.text }]}>Comfort Mode</Text>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Warmer tones, reduced blue light
            </Text>
          </View>
          <Switch
            value={comfortMode}
            onValueChange={toggleComfortMode}
            trackColor={{ true: colors.primary }}
          />
        </View>
      </ElevatedCard>

      {/* Emergency Contact */}
      <Text style={[Typography.sectionTitle, styles.sectionHeader, { color: colors.text }]}>
        Emergency Contact
      </Text>
      <ElevatedCard>
        <TextInput
          style={[styles.input, { backgroundColor: colors.backgroundTint, color: colors.text }]}
          placeholder="Contact Name"
          placeholderTextColor={colors.textSecondary}
          value={contactName}
          onChangeText={setContactName}
        />
        <TextInput
          style={[styles.input, { backgroundColor: colors.backgroundTint, color: colors.text }]}
          placeholder="Phone Number"
          placeholderTextColor={colors.textSecondary}
          value={contactPhone}
          onChangeText={setContactPhone}
          keyboardType="phone-pad"
        />
        <PrimaryButton title="Save Contact" onPress={handleSaveContact} />
      </ElevatedCard>

      {/* Account */}
      <Text style={[Typography.sectionTitle, styles.sectionHeader, { color: colors.text }]}>Account</Text>
      <ElevatedCard>
        {isAuthenticated ? (
          <View>
            <Text style={[Typography.bodyText, { color: colors.text }]}>
              {currentUser?.email ?? 'Signed in'}
            </Text>
            <SecondaryButton title="Sign Out" onPress={signOut} style={{ marginTop: Spacing.sm }} />
          </View>
        ) : (
          <Text style={[Typography.bodyText, { color: colors.textSecondary }]}>
            Not signed in
          </Text>
        )}
      </ElevatedCard>

      {/* About */}
      <Text style={[Typography.sectionTitle, styles.sectionHeader, { color: colors.text }]}>About</Text>
      <ElevatedCard>
        <Text style={[Typography.bodyText, { color: colors.text }]}>AphaSay v1.0.0</Text>
        <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: Spacing.xs }]}>
          The FAST Check is a screening tool, not a medical device. Always seek professional medical advice.
        </Text>
      </ElevatedCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  sectionHeader: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    height: 48,
    borderRadius: CornerRadius.md,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    marginBottom: Spacing.sm,
  },
});

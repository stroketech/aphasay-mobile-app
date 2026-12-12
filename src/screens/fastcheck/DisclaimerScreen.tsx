import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Avatar, Card, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { DisclaimerCopy } from '../../config/constants';
import { useAppStore } from '../../stores/useAppStore';

export function DisclaimerScreen() {
  const theme = useAppTheme();
  const acknowledgeDisclaimer = useAppStore((s) => s.acknowledgeDisclaimer);

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Avatar.Icon
            icon="alert-outline"
            size={96}
            style={{ backgroundColor: theme.custom.warningContainer }}
            color={theme.custom.onWarningContainer}
          />
          <Text
            accessibilityRole="header" variant="headlineLarge"
            style={[styles.title, { color: theme.custom.onWarningContainer }]}
          >
            {DisclaimerCopy.title}
          </Text>
        </View>

        <Card mode="contained">
          <Card.Content>
            <Text variant="bodyLarge" style={{ lineHeight: 26 }}>
              {DisclaimerCopy.body}
            </Text>
          </Card.Content>
        </Card>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          mode="contained"
          icon="check"
          onPress={acknowledgeDisclaimer}
          contentStyle={{ minHeight: 52 }}
        >
          {DisclaimerCopy.acknowledgeButton}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: Spacing.lg, paddingTop: Spacing.xxl },
  header: { alignItems: 'center', marginBottom: Spacing.xl },
  title: { marginTop: Spacing.md, textAlign: 'center' },
  footer: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
});

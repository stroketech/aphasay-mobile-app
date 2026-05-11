import React from 'react';
import { View, StyleSheet, Linking } from 'react-native';
import { Card, Text, Button, Avatar } from 'react-native-paper';
import { useAppTheme } from '../../theme';
import { Spacing } from '../../theme/spacing';

interface PermissionRequestProps {
  title: string;
  description: string;
  icon: string;
  onRequest: () => void;
  onSkip?: () => void;
}

export function PermissionRequest({
  title,
  description,
  icon,
  onRequest,
  onSkip,
}: PermissionRequestProps) {
  const theme = useAppTheme();

  return (
    <Card mode="contained">
      <Card.Content style={styles.content}>
        <Avatar.Icon
          icon={icon}
          size={64}
          style={{ backgroundColor: theme.colors.primaryContainer }}
          color={theme.colors.onPrimaryContainer}
        />
        <Text variant="headlineSmall" style={styles.title}>
          {title}
        </Text>
        <Text
          variant="bodyMedium"
          style={[styles.description, { color: theme.colors.onSurfaceVariant }]}
        >
          {description}
        </Text>
        <View style={styles.actions}>
          <Button mode="contained" onPress={onRequest} icon="check">
            Allow Access
          </Button>
          {onSkip && (
            <Button mode="text" onPress={onSkip}>
              Skip for now
            </Button>
          )}
          <Button mode="text" onPress={() => Linking.openSettings()} icon="cog">
            Open Settings
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  title: {
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  description: {
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  actions: {
    marginTop: Spacing.lg,
    gap: Spacing.xs,
    width: '100%',
  },
});

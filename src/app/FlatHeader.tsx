import React from 'react';
import { View, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { getHeaderTitle } from '@react-navigation/elements';
import type { NativeStackHeaderProps } from '@react-navigation/native-stack';
import { useAppTheme, Spacing } from '../theme';

const BAR_HEIGHT = 52;

/**
 * Minimal flat top bar that blends into the screen background. Used only
 * on nested-stack screens — root tab screens render their own hero card
 * as their title and hide this header via `headerShown: false`.
 */
export function FlatHeader({ navigation, route, options, back }: NativeStackHeaderProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 260;
  const title = getHeaderTitle(options, route.name);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          paddingTop: insets.top,
        },
      ]}
    >
      <View style={[styles.bar, stacked && { flexDirection: 'column', alignItems: 'flex-start' }]}>
        {back ? (
          <Pressable
            onPress={navigation.goBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
            android_ripple={{
              color: theme.colors.surfaceVariant,
              borderless: true,
              radius: 22,
            }}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          >
            <MaterialCommunityIcons name="chevron-left" size={26} color={theme.colors.onSurface} />
            <Text variant="titleMedium" style={{ color: theme.colors.onSurface }}>
              Back
            </Text>
          </Pressable>
        ) : (
          <View style={styles.backSpacer} />
        )}
        <Text
          variant="titleLarge"
          accessibilityRole="header"
          style={{ color: theme.colors.onSurface, fontWeight: '700', flexShrink: 1 }}
        >
          {title}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  bar: {
    minHeight: BAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    gap: Spacing.xs,
  },
  backBtn: {
    minWidth: 48,
    minHeight: 48,
    flexDirection: 'row',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backSpacer: {
    width: Spacing.sm,
  },
});

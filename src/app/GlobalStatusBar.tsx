import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';

/**
 * Translucent scrim painted behind the OS status bar so its auto-styled
 * icons always have enough contrast against whatever screen content sits
 * underneath. Rendered once at the app root — every screen inherits it.
 *
 * In light mode: a soft white scrim, so dark icons stay readable over
 * any colored gradient hero.
 * In dark mode: a soft black scrim, so light icons stay readable.
 */
export function GlobalStatusBar() {
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();

  return (
    <>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          backgroundColor: theme.dark
            ? 'rgba(0, 0, 0, 0.55)'
            : 'rgba(255, 255, 255, 0.75)',
        }}
      />
      <StatusBar style="auto" translucent />
    </>
  );
}

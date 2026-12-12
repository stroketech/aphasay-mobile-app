import React from 'react';
import { View, StyleSheet, Pressable, Platform } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { getFocusedRouteNameFromRoute } from '@react-navigation/native';
import { Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../theme';

const BAR_HEIGHT = 64;
// Tight clearance from the screen bottom — floating but anchored.
const BAR_BOTTOM_MARGIN = 8;
const INDICATOR_WIDTH = 44;
const INDICATOR_HEIGHT = 28;

// The tab bar participates in layout, including the bottom safe area.
// Floating actions only need a gap above the scene boundary.
export function useFabBottomOffset(extraGap: number = 12) {
  return extraGap;
}

/**
 * Each tab maps to the root screen of its nested stack. The floating bar is
 * hidden whenever the focused screen inside a tab is anything other than its
 * root, so inner stack screens render full-bleed.
 */
const ROOT_SCREENS: Record<string, string> = {
  Dashboard: 'Dashboard',
  FASTCheck: 'Home',
  Speak: 'VoiceBridgeHome',
  Selfi: 'SelfiHome',
  Settings: 'SettingsHome',
};

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  // Hide on nested screens.
  const focusedRoute = state.routes[state.index];
  const focusedScreen = getFocusedRouteNameFromRoute(focusedRoute);
  const expectedRoot = ROOT_SCREENS[focusedRoute.name];
  const isAtRoot = focusedScreen === undefined || focusedScreen === expectedRoot;
  if (!isAtRoot) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        {
          paddingBottom: insets.bottom + BAR_BOTTOM_MARGIN,
          paddingLeft: insets.left,
          paddingRight: insets.right,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const rawLabel = options.tabBarLabel ?? options.title ?? route.name;
          const label = typeof rawLabel === 'string' ? rawLabel : route.name;
          const renderIcon = options.tabBarIcon;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name as never);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          const iconFg = focused
            ? theme.colors.onSecondaryContainer
            : theme.colors.onSurfaceVariant;
          const labelFg = focused ? theme.colors.onSurface : theme.colors.onSurfaceVariant;

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="tab"
              aria-selected={focused}
              accessibilityLabel={label}
              style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.85 : 1 }]}
            >
              <View
                style={[
                  styles.indicator,
                  focused && { backgroundColor: theme.colors.secondaryContainer },
                ]}
              >
                {renderIcon?.({ color: iconFg, size: 22, focused })}
              </View>
              <Text
                variant="labelSmall"
                style={{
                  color: labelFg,
                  textAlign: 'center',
                  maxWidth: '100%',
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: focused ? '700' : '500',
                  marginTop: 2,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexShrink: 0,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: BAR_HEIGHT,
    width: '100%',
    maxWidth: 600,
    paddingVertical: 4,
    borderRadius: BAR_HEIGHT / 2,
    paddingHorizontal: 6,
    borderWidth: StyleSheet.hairlineWidth,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowOffset: { width: 0, height: 6 },
        shadowRadius: 14,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  tab: {
    flex: 1,
    minHeight: BAR_HEIGHT - 8,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicator: {
    width: INDICATOR_WIDTH,
    height: INDICATOR_HEIGHT,
    borderRadius: 999,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

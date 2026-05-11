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
const TAB_WIDTH = 60;
const INDICATOR_WIDTH = 44;
const INDICATOR_HEIGHT = 28;

/** Total vertical space the bar occupies above the safe-area inset. */
export const FLOATING_TAB_BAR_HEIGHT = BAR_HEIGHT + BAR_BOTTOM_MARGIN;

/**
 * Bottom offset for floating actions (FABs) on root tab screens so they
 * sit above the floating bar instead of overlapping it. Uses safe-area
 * insets so it works on devices with and without a home indicator.
 */
export function useFabBottomOffset(extraGap: number = 12) {
  const insets = useSafeAreaInsets();
  return insets.bottom + FLOATING_TAB_BAR_HEIGHT + extraGap;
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
  const isAtRoot =
    focusedScreen === undefined || focusedScreen === expectedRoot;
  if (!isAtRoot) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        { bottom: Math.max(insets.bottom, 0) + BAR_BOTTOM_MARGIN },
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
          const labelFg = focused
            ? theme.colors.onSurface
            : theme.colors.onSurfaceVariant;

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={onLongPress}
              accessibilityRole="button"
              accessibilityState={focused ? { selected: true } : {}}
              accessibilityLabel={label}
              style={({ pressed }) => [
                styles.tab,
                { opacity: pressed ? 0.85 : 1 },
              ]}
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
                numberOfLines={1}
                style={{
                  color: labelFg,
                  fontSize: 10,
                  lineHeight: 12,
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
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: BAR_HEIGHT,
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
    width: TAB_WIDTH,
    height: BAR_HEIGHT - 8,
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

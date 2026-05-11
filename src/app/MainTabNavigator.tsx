import React from 'react';
import { Text, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from '../types/navigation';
import { FastCheckStack } from './stacks/FastCheckStack';
import { AphaSayStack } from './stacks/AphaSayStack';
import { SelfiStack } from './stacks/SelfiStack';
import { SettingsStack } from './stacks/SettingsStack';
import { useTheme, Spacing } from '../theme';

const Tab = createBottomTabNavigator<MainTabParamList>();

function TabIcon({ name, size }: { name: string; color: string; size: number }) {
  const icons: Record<string, string> = {
    brain: '\u{1F9E0}',
    message: '\u{1F4AC}',
    face: '\u{1F60A}',
    settings: '\u{2699}\u{FE0F}',
  };
  return <Text style={{ fontSize: size - 4 }}>{icons[name] || '\u{2022}'}</Text>;
}

export function MainTabNavigator() {
  const { colors } = useTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.separator,
          paddingBottom: Platform.OS === 'ios' ? Spacing.xs : Spacing.sm,
          height: Platform.OS === 'ios' ? 88 : 64,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
        },
      }}
    >
      <Tab.Screen
        name="FASTCheck"
        component={FastCheckStack}
        options={{
          tabBarLabel: 'FAST Check',
          tabBarIcon: ({ color, size }) => <TabIcon name="brain" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Speak"
        component={AphaSayStack}
        options={{
          tabBarLabel: 'Speak',
          tabBarIcon: ({ color, size }) => <TabIcon name="message" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Selfi"
        component={SelfiStack}
        options={{
          tabBarLabel: 'Selfi',
          tabBarIcon: ({ color, size }) => <TabIcon name="face" color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStack}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => <TabIcon name="settings" color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

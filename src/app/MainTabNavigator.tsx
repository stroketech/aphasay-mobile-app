import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { MainTabParamList } from '../types/navigation';
import { FastCheckStack } from './stacks/FastCheckStack';
import { AphaSayStack } from './stacks/AphaSayStack';
import { SelfiStack } from './stacks/SelfiStack';
import { SettingsStack } from './stacks/SettingsStack';
import { DashboardScreen } from '../screens/dashboard/DashboardScreen';
import { FloatingTabBar } from './FloatingTabBar';

const Tab = createBottomTabNavigator<MainTabParamList>();

const tabIcon =
  (name: React.ComponentProps<typeof MaterialCommunityIcons>['name']) =>
  ({ color, size }: { color: string; size: number }) =>
    <MaterialCommunityIcons name={name} color={color} size={size} />;

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: tabIcon('view-dashboard'),
        }}
      />
      <Tab.Screen
        name="FASTCheck"
        component={FastCheckStack}
        options={{
          tabBarLabel: 'FAST',
          tabBarIcon: tabIcon('heart-pulse'),
        }}
      />
      <Tab.Screen
        name="Speak"
        component={AphaSayStack}
        options={{
          tabBarLabel: 'Speak',
          tabBarIcon: tabIcon('message-text'),
        }}
      />
      <Tab.Screen
        name="Selfi"
        component={SelfiStack}
        options={{
          tabBarLabel: 'Selfie',
          tabBarIcon: tabIcon('face-recognition'),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStack}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: tabIcon('cog'),
        }}
      />
    </Tab.Navigator>
  );
}

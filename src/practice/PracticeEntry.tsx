import React from 'react';
import { Pressable, Text } from 'react-native';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import type { RootStackParamList } from '../types/navigation';
import { useAppTheme } from '../theme';
import { practiceEnabled } from './homeRuntime';

export function PracticeEntry({ guest = false }: { guest?: boolean }) {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { colors } = useAppTheme();
  if (!practiceEnabled()) return null;
  return (
    <Pressable accessibilityRole="button" onPress={() => navigation.navigate('PracticeHomeSession')}
      style={{ backgroundColor: colors.primary, borderRadius: 18, padding: 16, marginVertical: 12 }}>
      <Text style={{ textAlign: 'center', color: colors.onPrimary, fontSize: 19, fontWeight: '600' }}>
        {guest ? 'Language practice without setup' : 'Language practice'}
      </Text>
    </Pressable>
  );
}

import React from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useProfileStore } from '../stores/useProfileStore';
import { Practice } from './Practice';

export function LanguagePracticeScreen() {
  const focused = useIsFocused();
  const profile = useProfileStore((s) => s.profile?.id);
  return __DEV__ ? (
    <Practice key={profile ?? 'guest'} focused={focused} />
  ) : null;
}

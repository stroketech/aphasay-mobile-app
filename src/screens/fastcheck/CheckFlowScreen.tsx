import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { TextButton } from '../../components/buttons/TextButton';
import { useTriageStore } from '../../stores/useTriageStore';
import { FastCheckStackParamList } from '../../types/navigation';
import { FaceCheckScreen } from './FaceCheckScreen';
import { ArmCheckScreen } from './ArmCheckScreen';
import { SpeechCheckScreen } from './SpeechCheckScreen';
import { ResultScreen } from './ResultScreen';
import { PermissionCheckScreen } from './PermissionCheckScreen';

type Props = NativeStackScreenProps<FastCheckStackParamList, 'CheckFlow'>;

export function CheckFlowScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const isPracticeMode = route.params?.isPracticeMode ?? false;
  const { currentStep, startSession } = useTriageStore();

  useEffect(() => {
    startSession(isPracticeMode);
  }, []);

  const renderStep = () => {
    switch (currentStep) {
      case 'intro':
        return <PermissionCheckScreen />;
      case 'face':
        return <FaceCheckScreen />;
      case 'arm':
        return <ArmCheckScreen />;
      case 'speech':
        return <SpeechCheckScreen />;
      case 'result':
        return <ResultScreen navigation={navigation} isPracticeMode={isPracticeMode} />;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {isPracticeMode && currentStep !== 'result' && (
        <View style={[styles.badge, { backgroundColor: colors.warning + '20' }]}>
          <Text style={[Typography.caption, { color: colors.warning, fontWeight: '600' }]}>
            PRACTICE MODE
          </Text>
        </View>
      )}
      {renderStep()}
      {currentStep !== 'result' && (
        <View style={styles.cancelRow}>
          <TextButton title="Cancel" onPress={() => navigation.goBack()} />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  badge: {
    alignSelf: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: CornerRadius.xl,
    marginTop: Spacing.xs,
  },
  cancelRow: {
    alignItems: 'center',
    paddingBottom: Spacing.md,
  },
});

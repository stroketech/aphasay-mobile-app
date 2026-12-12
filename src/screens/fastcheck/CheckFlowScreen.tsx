import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Chip, Button } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { useTriageStore } from '../../stores/useTriageStore';
import { FastCheckStackParamList } from '../../types/navigation';
import { FaceCheckScreen } from './FaceCheckScreen';
import { ArmCheckScreen } from './ArmCheckScreen';
import { SpeechCheckScreen } from './SpeechCheckScreen';
import { ResultScreen } from './ResultScreen';
import { PermissionCheckScreen } from './PermissionCheckScreen';

type Props = NativeStackScreenProps<FastCheckStackParamList, 'CheckFlow'>;

export function CheckFlowScreen({ navigation, route }: Props) {
  const theme = useAppTheme();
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
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {isPracticeMode && currentStep !== 'result' && (
        <View style={styles.badgeRow}>
          <Chip
            icon="school"
            compact
            style={{ backgroundColor: theme.custom.warningContainer }}
            textStyle={{ color: theme.custom.onWarningContainer, fontWeight: '600' }}
          >
            PRACTICE MODE
          </Chip>
        </View>
      )}
      {renderStep()}
      {currentStep !== 'result' && (
        <View style={styles.cancelRow}>
          <Button mode="text" contentStyle={{ minHeight: 48 }} onPress={() => navigation.goBack()}>
            Exit check
          </Button>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  badgeRow: { alignItems: 'center', marginTop: Spacing.xs },
  cancelRow: { alignItems: 'center', paddingBottom: Spacing.md },
});

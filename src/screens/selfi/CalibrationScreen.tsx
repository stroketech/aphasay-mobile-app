import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TrackedCameraView } from '../../components/tracking';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { PrimaryButton } from '../../components/buttons/PrimaryButton';
import { CountdownTimer } from '../../components/feedback/CountdownTimer';
import { useSelfiStore } from '../../stores/useSelfiStore';
import { SelfiStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<SelfiStackParamList, 'Calibration'>;

type CalibrationStep = 'neutral' | 'maxOpen' | 'wideSmile' | 'done';

const STEP_INFO: Record<string, { title: string; instruction: string; duration: number; icon: string }> = {
  neutral: { title: 'Step 1: Neutral Face', instruction: 'Relax your face and look straight ahead', duration: 3, icon: '😐' },
  maxOpen: { title: 'Step 2: Max Open', instruction: 'Open your mouth as wide as you can and say "AHH"', duration: 3, icon: '😮' },
  wideSmile: { title: 'Step 3: Wide Smile', instruction: 'Give your widest smile', duration: 2, icon: '😁' },
};

export function CalibrationScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const setCalibrationData = useSelfiStore((s) => s.setCalibrationData);

  const [step, setStep] = useState<CalibrationStep>('neutral');
  const [isRunning, setIsRunning] = useState(false);

  const handleStart = () => {
    setIsRunning(true);
  };

  const handleStepComplete = useCallback(() => {
    setIsRunning(false);
    if (step === 'neutral') {
      setStep('maxOpen');
    } else if (step === 'maxOpen') {
      setStep('wideSmile');
    } else if (step === 'wideSmile') {
      // Save calibration data
      setCalibrationData({
        faceWidthPx: 200, // placeholder values — real values from MediaPipe
        jawRestingY: 100,
        jawMaxPx: 60,
        lipSpreadMaxPx: 80,
        symmetryBaseline: 95,
        calibratedAt: new Date().toISOString(),
        sessionCount: 0,
      });
      setStep('done');
    }
  }, [step, setCalibrationData]);

  if (step === 'done') {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ fontSize: 64 }}>✅</Text>
        <Text style={[Typography.pageTitle, { color: colors.success, marginTop: Spacing.md }]}>
          Calibration Complete
        </Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          Your face baseline has been saved. You can now start exercises.
        </Text>
        <PrimaryButton title="Done" onPress={() => navigation.goBack()} style={{ marginTop: Spacing.xl, width: '100%' }} />
      </View>
    );
  }

  const info = STEP_INFO[step];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[Typography.sectionTitle, { color: colors.primary }]}>{info.title}</Text>
        <Text style={[Typography.bodyText, { color: colors.textSecondary, textAlign: 'center', marginTop: Spacing.xs }]}>
          {info.instruction}
        </Text>
      </View>

      <View style={[styles.cameraArea, { backgroundColor: colors.backgroundTint, overflow: 'hidden' }]}>
        <TrackedCameraView facing="front" style={StyleSheet.absoluteFill} trackingEnabled overlayEnabled />
        <View style={styles.cameraOverlay}>
          <Text style={{ fontSize: 72 }}>{info.icon}</Text>
          <Text style={[Typography.supporting, { color: '#FFFFFF' }]}>{info.instruction}</Text>
        </View>
      </View>

      {isRunning ? (
        <View style={styles.timerArea}>
          <CountdownTimer durationSeconds={info.duration} onComplete={handleStepComplete} isRunning />
        </View>
      ) : (
        <PrimaryButton title="Start" onPress={handleStart} style={{ margin: Spacing.lg }} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.lg },
  header: { alignItems: 'center', padding: Spacing.lg },
  cameraArea: { flex: 1, margin: Spacing.md, borderRadius: CornerRadius.lg, alignItems: 'center', justifyContent: 'center' },
  cameraOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  timerArea: { alignItems: 'center', padding: Spacing.lg },
});

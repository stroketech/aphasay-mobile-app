import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Avatar, Card, List, Button, Divider } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { FastCheckStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<FastCheckStackParamList, 'PracticeMode'>;

const PRACTICE_STEPS = [
  { label: 'Face Check', duration: '10 seconds', icon: 'emoticon-happy-outline' },
  { label: 'Arm Check', duration: '10 seconds', icon: 'arm-flex' },
  { label: 'Speech Check', duration: '15 seconds', icon: 'account-voice' },
];

export function PracticeModeScreen({ navigation }: Props) {
  const theme = useAppTheme();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Avatar.Icon
          icon="school-outline"
          size={96}
          style={{ backgroundColor: theme.custom.warningContainer }}
          color={theme.custom.onWarningContainer}
        />
        <Text accessibilityRole="header" variant="headlineLarge" style={[styles.title, { color: theme.custom.warning }]}>
          Practice Mode
        </Text>
        <Text
          variant="bodyLarge"
          style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Practice the FAST Check in a safe environment. No emergency services will be contacted.
        </Text>
      </View>

      <Card mode="contained" style={{ marginTop: Spacing.xl }}>
        {PRACTICE_STEPS.flatMap((step, index) => [
          <List.Item
            key={`item-${step.label}`}
            title={`${index + 1}. ${step.label}`}
            description={step.duration}
            left={(props) => <List.Icon {...props} icon={step.icon} />}
          />,
          index < PRACTICE_STEPS.length - 1 ? <Divider key={`div-${step.label}`} /> : null,
        ])}
      </Card>

      <Button
        mode="contained"
        icon="play"
        onPress={() => navigation.replace('CheckFlow', { isPracticeMode: true })}
        style={{ marginTop: Spacing.xl }}
        contentStyle={{ minHeight: 52 }}
      >
        Start Practice
      </Button>
      <Button mode="text" contentStyle={{ minHeight: 48 }} onPress={() => navigation.goBack()} style={{ marginTop: Spacing.xs }}>
        Cancel
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, paddingTop: Spacing.xxl, paddingBottom: Spacing.xxl },
  header: { alignItems: 'center' },
  title: { marginTop: Spacing.md, textAlign: 'center' },
  subtitle: { marginTop: Spacing.sm, textAlign: 'center' },
});

import React from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Card, List, Divider } from 'react-native-paper';
import { useAppTheme, Spacing } from '../../theme';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'MultiOption'>;

export function MultiOptionScreen({ route }: Props) {
  const theme = useAppTheme();
  const { alternatives } = route.params;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text accessibilityRole="header" variant="headlineMedium">Other suggestions</Text>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.onSurfaceVariant, marginTop: Spacing.xs }}
      >
        {alternatives.length ? 'Review the suggested messages below.' : 'There are no other suggestions.'}
      </Text>

      <Card mode="contained" style={{ marginTop: Spacing.lg }}>
        {alternatives.flatMap((alt, i) => [
          <List.Item
            key={`item-${i}`}
            title={alt}
            titleNumberOfLines={0}
          />,
          i < alternatives.length - 1 ? <Divider key={`div-${i}`} /> : null,
        ])}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
});

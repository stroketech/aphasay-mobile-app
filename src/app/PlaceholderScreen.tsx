import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRoute } from '@react-navigation/native';
import { Spacing, Typography } from '../theme';

export function PlaceholderScreen() {
  const route = useRoute();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{route.name}</Text>
      <Text style={styles.subtitle}>Screen placeholder</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F2F7',
    padding: Spacing.lg,
  },
  title: {
    ...Typography.pageTitle,
    marginBottom: Spacing.sm,
  },
  subtitle: {
    ...Typography.supporting,
  },
});

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Spacing, CornerRadius } from '../../theme/spacing';
import { Typography } from '../../theme/typography';
import { ElevatedCard } from '../../components/cards/ElevatedCard';
import { AphaSayStackParamList } from '../../types/navigation';

type Props = NativeStackScreenProps<AphaSayStackParamList, 'MultiOption'>;

export function MultiOptionScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const { alternatives, original } = route.params;

  const handleSelect = (text: string) => {
    // In production: speak selected alternative via TTS
    navigation.goBack();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
    >
      <Text style={[Typography.sectionTitle, { color: colors.text }]}>Did you mean...</Text>
      <Text style={[Typography.bodyText, { color: colors.textSecondary, marginTop: Spacing.xs }]}>
        Select the option that best matches what you intended
      </Text>

      <View style={styles.options}>
        {alternatives.map((alt, i) => (
          <TouchableOpacity key={i} onPress={() => handleSelect(alt)} activeOpacity={0.7}>
            <ElevatedCard style={styles.option}>
              <Text style={[Typography.largeBody, { color: colors.text }]}>{alt}</Text>
            </ElevatedCard>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.md, paddingBottom: Spacing.xxl },
  options: { gap: Spacing.sm, marginTop: Spacing.lg },
  option: { marginBottom: 0 },
});

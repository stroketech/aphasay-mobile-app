import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useAppTheme } from '../../theme';
import { WordChoices } from './WordChoices';
import { english, samples, spanish } from './reviewDeck';

export function PracticeReview() {
  const { colors } = useAppTheme();
  const [words, setWords] = useState(english);
  const [selected, select] = useState<string>();
  return (
    <ScrollView style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 140 }}>
      <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>PRACTICE  /  REVIEW ONLY</Text>
      <Text accessibilityRole="header" style={{ color: colors.onBackground, fontSize: 32, fontWeight: '700' }}>
        Words in the sky
      </Text>
      <Text style={{ color: colors.onBackground, fontSize: 19, lineHeight: 27 }}>
        Tap a word to hear it. Choose Select to mark your answer.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[english, spanish].map(deck => (
          <Pressable key={deck[0].locale} accessibilityRole="button"
            accessibilityState={{ selected: deck === words }}
            onPress={() => {
              if (deck !== words) { select(undefined); setWords(deck); }
            }} style={{ padding: 14, minHeight: 50, borderRadius: 26,
              backgroundColor: deck === words ? colors.primary : colors.surface }}>
            <Text style={{ fontSize: 17, fontWeight: '600', color: deck === words ? colors.onPrimary : colors.primary }}>
              {deck === english ? 'English (US)' : 'Español (MX)'}
            </Text>
          </Pressable>
        ))}
      </View>
      <WordChoices deckKey={words[0].locale} words={words} clips={samples}
        selected={selected} onSelect={select} review />
      <Text style={{ color: colors.onSurfaceVariant, fontSize: 16 }}>
        {words === english ? 'Synthetic samples awaiting clinical review.' : 'Visual practice only. No Spanish clips installed.'}
      </Text>
    </ScrollView>
  );
}

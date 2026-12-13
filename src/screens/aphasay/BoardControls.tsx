import React, { useState, createContext, useContext, useRef, useEffect } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export const ink = '#132F45',
  green = '#006458',
  red = '#9B2537';
export const Contrast = createContext(false);
export const palette = {
  Needs: '#DFF4ED',
  Pain: '#FFE6DE',
  Emotions: '#F3E7FF',
  People: '#E1EBFF',
  Places: '#DDF3FB',
  Activities: '#FFF1CB',
  Greetings: '#E0F6FA',
  Emergency: '#FFE3E6',
};
export const marks = {
  Needs: '🤲',
  Pain: '🩹',
  Emotions: '🙂',
  People: '👥',
  Places: '🏠',
  Activities: '🎵',
  Greetings: '👋',
  Emergency: '🆘',
  'My cards': '💬',
  Favorites: '★',
  All: '▦',
};
export function Button({
  label,
  onPress,
  primary,
  danger,
  disabled,
  selected,
  hint,
  spoken,
  wide = true,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  selected?: boolean;
  hint?: string;
  spoken?: string;
  wide?: boolean;
}) {
  const contrast = useContext(Contrast);
  const [focus, setFocus] = useState(false);
  const tone = danger ? red : contrast ? 'black' : green;
  const filled = primary || selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityHint={hint}
      aria-pressed={selected}
      accessibilityState={{ selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
      style={({ pressed }) => [
        s.button,
        {
          flexGrow: wide ? 1 : 0,
          backgroundColor: disabled ? '#E5EAEE' : filled ? tone : 'white',
          borderColor: focus
            ? '#B45E00'
            : disabled
              ? '#ADB9BF'
              : filled || danger || contrast
                ? tone
                : '#81949D',
          borderWidth: 2,
        },
        pressed && s.pressed,
      ]}
    >
      <Text style={[s.buttonText, { color: disabled ? '#465562' : filled ? 'white' : tone }]}>
        {selected ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function Heading({ label, messageSize }: { label: string; messageSize?: number }) {
  const contrast = useContext(Contrast);
  const ref = useRef<Text>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (Platform.OS === 'web') {
        (ref.current as unknown as HTMLElement | null)?.focus?.();
        return;
      }
      const node = findNodeHandle(ref.current);
      if (node) AccessibilityInfo.setAccessibilityFocus(node);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <Text
      ref={ref}
      accessible
      accessibilityRole="header"
      style={[
        s.title,
        messageSize
          ? { fontSize: messageSize, textAlign: 'center', color: contrast ? 'black' : ink }
          : null,
      ]}
    >
      {label}
    </Text>
  );
}

export const s = StyleSheet.create({
  page: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 960,
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  row: { flexDirection: 'row', alignItems: 'stretch', flexWrap: 'wrap', gap: 9 },
  box: {
    backgroundColor: 'white',
    borderRadius: 19,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: '#BDCFD2',
  },
  button: {
    minHeight: 52,
    minWidth: 52,
    maxWidth: '100%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontWeight: '700', fontSize: 17, textAlign: 'center' },
  title: { fontWeight: '800', fontSize: 25, color: ink, flexShrink: 1 },
  note: { fontSize: 17, color: '#334E5E' },
  label: { fontSize: 18, fontWeight: '700', color: ink },
  badge: { fontSize: 15, fontWeight: '800', color: green, letterSpacing: 0.6 },
  error: { color: red, fontSize: 17, fontWeight: '700' },
  input: {
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: green,
    padding: 13,
    borderRadius: 14,
    color: ink,
    fontSize: 21,
    minHeight: 56,
  },
  tile: {
    minHeight: 124,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 20,
    gap: 7,
    borderWidth: 2,
  },
  pressed: { borderColor: '#142D42', opacity: 0.88 },
  cardText: { fontWeight: '700', fontSize: 20, textAlign: 'center', color: ink },
});

import { TextStyle } from 'react-native';

// MD3 type scale aliases. Use Paper <Text variant="..."> directly where possible;
// these aliases exist for legacy call sites that still pull TextStyle objects.
export const Typography: Record<string, TextStyle> = {
  pageTitle: {
    fontSize: 28,
    fontWeight: '400',
    lineHeight: 36,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '400',
    lineHeight: 28,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 24,
  },
  bodyText: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  supporting: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  largeBody: {
    fontSize: 18,
    fontWeight: '400',
    lineHeight: 26,
  },
  largeTitle: {
    fontSize: 36,
    fontWeight: '400',
    lineHeight: 44,
  },
};

import { Platform, ViewStyle } from 'react-native';

interface ShadowStyle {
  ios: ViewStyle;
  android: ViewStyle;
}

function createShadow(
  color: string,
  offset: { width: number; height: number },
  opacity: number,
  radius: number,
  elevation: number,
): ShadowStyle {
  return {
    ios: {
      shadowColor: color,
      shadowOffset: offset,
      shadowOpacity: opacity,
      shadowRadius: radius,
    },
    android: {
      elevation,
    },
  };
}

export const Shadow = {
  subtle: Platform.select(
    createShadow('#000000', { width: 0, height: 1 }, 0.05, 2, 1),
  )!,
  card: Platform.select(
    createShadow('#000000', { width: 0, height: 2 }, 0.08, 8, 3),
  )!,
  elevated: Platform.select(
    createShadow('#000000', { width: 0, height: 4 }, 0.12, 16, 6),
  )!,
};

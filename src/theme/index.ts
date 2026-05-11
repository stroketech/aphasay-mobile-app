import React, { createContext, useContext, useMemo } from 'react';
import { getColors, AppColors } from './colors';

export { Spacing, CornerRadius, IconSize } from './spacing';
export { Shadow } from './shadows';
export { Typography } from './typography';
export { getColors } from './colors';
export type { AppColors } from './colors';

interface ThemeContextValue {
  colors: AppColors;
  comfortMode: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: getColors(false),
  comfortMode: false,
});

export function ThemeProvider({
  children,
  comfortMode,
}: {
  children: React.ReactNode;
  comfortMode: boolean;
}) {
  const value = useMemo(
    () => ({
      colors: getColors(comfortMode),
      comfortMode,
    }),
    [comfortMode],
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

import {
  MD3LightTheme,
  adaptNavigationTheme,
  useTheme as usePaperTheme,
  MD3Theme,
} from 'react-native-paper';
import { DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import merge from 'deepmerge';

export { Spacing, CornerRadius, IconSize } from './spacing';
export { Typography } from './typography';
export { Shadow } from './shadows';

interface ExtraColors {
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
}

export type AppTheme = MD3Theme & {
  custom: ExtraColors & { comfortMode: boolean };
};

function md3Palette(comfortMode: boolean) {
  if (comfortMode) {
    return {
      primary: '#7A5900',
      onPrimary: '#FFFFFF',
      primaryContainer: '#FFDF9C',
      onPrimaryContainer: '#261A00',
      secondary: '#6E5C3F',
      onSecondary: '#FFFFFF',
      secondaryContainer: '#F8E0BB',
      onSecondaryContainer: '#261905',
      tertiary: '#4D6647',
      onTertiary: '#FFFFFF',
      tertiaryContainer: '#CFECC4',
      onTertiaryContainer: '#0B2008',
      error: '#BA1A1A',
      onError: '#FFFFFF',
      errorContainer: '#FFDAD6',
      onErrorContainer: '#410002',
      background: '#FFF8EF',
      onBackground: '#1F1B16',
      surface: '#FFF8EF',
      onSurface: '#1F1B16',
      surfaceVariant: '#EEE0CB',
      onSurfaceVariant: '#4E4639',
      outline: '#807667',
      outlineVariant: '#D1C5B4',
      inverseSurface: '#34302A',
      inverseOnSurface: '#F8EFE0',
      inversePrimary: '#FCBD2F',
    };
  }
  return {
    primary: '#0061A4',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D1E4FF',
    onPrimaryContainer: '#001D36',
    secondary: '#535F70',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D7E3F8',
    onSecondaryContainer: '#101C2B',
    tertiary: '#6B5778',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#F2DAFF',
    onTertiaryContainer: '#251432',
    error: '#BA1A1A',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#410002',
    background: '#FDFCFF',
    onBackground: '#1A1C1E',
    surface: '#FDFCFF',
    onSurface: '#1A1C1E',
    surfaceVariant: '#DFE2EB',
    onSurfaceVariant: '#43474E',
    outline: '#73777F',
    outlineVariant: '#C3C7CF',
    inverseSurface: '#2F3033',
    inverseOnSurface: '#F1F0F4',
    inversePrimary: '#9DCAFF',
  };
}

function md3Extras(comfortMode: boolean): ExtraColors {
  if (comfortMode) {
    return {
      success: '#3E6A1E',
      onSuccess: '#FFFFFF',
      successContainer: '#BFF193',
      onSuccessContainer: '#0E2100',
      warning: '#8B5000',
      onWarning: '#FFFFFF',
      warningContainer: '#FFDDB6',
      onWarningContainer: '#2C1700',
    };
  }
  return {
    success: '#1F7A1F',
    onSuccess: '#FFFFFF',
    successContainer: '#BFF6B0',
    onSuccessContainer: '#002106',
    warning: '#7C5800',
    onWarning: '#FFFFFF',
    warningContainer: '#FFDDB1',
    onWarningContainer: '#271900',
  };
}

export function buildAppTheme(comfortMode: boolean): AppTheme {
  const palette = md3Palette(comfortMode);
  const { LightTheme } = adaptNavigationTheme({
    reactNavigationLight: NavigationDefaultTheme,
  });

  const base: AppTheme = {
    ...MD3LightTheme,
    colors: {
      ...MD3LightTheme.colors,
      ...palette,
    },
    custom: {
      ...md3Extras(comfortMode),
      comfortMode,
    },
  };
  return merge(base, LightTheme) as AppTheme;
}

export function useAppTheme(): AppTheme {
  return usePaperTheme<AppTheme>();
}

// Legacy compatibility shim. Older screens/components import { useTheme }
// from this module and read fields like colors.text, colors.emergency,
// colors.backgroundTint, colors.separator, etc. This shim maps those legacy
// keys to MD3 roles so existing code continues to work while we refactor.
export type LegacyColors = {
  primary: string;
  success: string;
  warning: string;
  emergency: string;
  caution: string;
  background: string;
  backgroundTint: string;
  surfaceBackground: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  textInverse: string;
  separator: string;
  gray: string;
  gray2: string;
  gray3: string;
  gray4: string;
  gray5: string;
  gray6: string;
  // MD3 keys also exposed for new code paths that mix conventions
  onPrimary: string;
  onSurface: string;
  onSurfaceVariant: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  errorContainer: string;
  onErrorContainer: string;
  surfaceVariant: string;
  outline: string;
  outlineVariant: string;
};

export function useTheme(): { colors: LegacyColors; comfortMode: boolean } {
  const theme = usePaperTheme<AppTheme>();
  const c = theme.colors;
  const custom = theme.custom;
  return {
    comfortMode: custom.comfortMode,
    colors: {
      primary: c.primary,
      success: custom.success,
      warning: custom.warning,
      emergency: c.error,
      caution: custom.warning,
      background: c.background,
      backgroundTint: c.surfaceVariant,
      surfaceBackground: c.surface,
      text: c.onSurface,
      textSecondary: c.onSurfaceVariant,
      textTertiary: c.outline,
      textInverse: c.onPrimary,
      separator: c.outlineVariant,
      gray: c.onSurfaceVariant,
      gray2: c.outline,
      gray3: c.outlineVariant,
      gray4: c.outlineVariant,
      gray5: c.surfaceVariant,
      gray6: c.surfaceVariant,
      onPrimary: c.onPrimary,
      onSurface: c.onSurface,
      onSurfaceVariant: c.onSurfaceVariant,
      primaryContainer: c.primaryContainer,
      onPrimaryContainer: c.onPrimaryContainer,
      errorContainer: c.errorContainer,
      onErrorContainer: c.onErrorContainer,
      surfaceVariant: c.surfaceVariant,
      outline: c.outline,
      outlineVariant: c.outlineVariant,
    },
  };
}

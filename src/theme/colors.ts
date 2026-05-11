export const getColors = (comfortMode: boolean) => ({
  // Brand colors
  primary: comfortMode ? '#CC942A' : '#007AFF',
  success: comfortMode ? '#8CB37A' : '#34C759',
  warning: comfortMode ? '#D18C40' : '#FF9500',
  emergency: comfortMode ? '#C74038' : '#FF3B30',
  caution: comfortMode ? '#D9B84D' : '#FFCC00',

  // Surface colors
  background: comfortMode ? '#FBF7EC' : '#FFFFFF',
  backgroundTint: comfortMode ? '#FAF5E6' : '#F2F2F7',
  surfaceBackground: comfortMode ? '#F2EBD9' : '#FFFFFF',

  // Text colors (flattened for convenience)
  text: '#000000',
  textSecondary: '#8E8E93',
  textTertiary: '#C7C7CC',
  textInverse: '#FFFFFF',

  // System colors
  separator: '#C6C6C8',
  gray: '#8E8E93',
  gray2: '#AEAEB2',
  gray3: '#C7C7CC',
  gray4: '#D1D1D6',
  gray5: '#E5E5EA',
  gray6: '#F2F2F7',
});

export type AppColors = ReturnType<typeof getColors>;

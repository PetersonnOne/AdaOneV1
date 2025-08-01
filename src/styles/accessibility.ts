import { TextStyle, ViewStyle } from 'react-native';
import { colors } from './colors';
import { typography } from './typography';
import { spacing } from './spacing';

// High contrast color palette
export const highContrastColors = {
  // Background colors
  background: '#000000',
  surface: '#1a1a1a',
  card: '#2d2d2d',
  
  // Text colors
  textPrimary: '#ffffff',
  textSecondary: '#e0e0e0',
  textTertiary: '#b0b0b0',
  
  // Interactive colors
  primary: '#00ff00',
  primaryDark: '#00cc00',
  secondary: '#ffff00',
  accent: '#ff00ff',
  
  // Status colors
  success: '#00ff00',
  warning: '#ffff00',
  error: '#ff0000',
  info: '#00ffff',
  
  // Border and divider colors
  border: '#ffffff',
  divider: '#808080',
  
  // Focus and selection
  focus: '#00ffff',
  selection: '#0080ff',
  
  // Disabled states
  disabled: '#666666',
  disabledText: '#999999',
};

// Text size multipliers for different accessibility text sizes
export const textSizeMultipliers = {
  small: 0.85,
  medium: 1.0,
  large: 1.15,
  'extra-large': 1.3,
};

// Spacing multipliers for different accessibility settings
export const spacingMultipliers = {
  small: 0.9,
  medium: 1.0,
  large: 1.1,
  'extra-large': 1.2,
};

// Minimum touch target sizes (following platform guidelines)
export const touchTargets = {
  minimum: 44, // iOS HIG minimum
  android: 48, // Android minimum
  comfortable: 56, // Comfortable size
  large: 64, // Large touch targets for accessibility
};

// Focus ring styles
export const focusRing: ViewStyle = {
  borderWidth: 2,
  borderColor: colors.focus,
  borderStyle: 'solid',
};

export const highContrastFocusRing: ViewStyle = {
  borderWidth: 3,
  borderColor: highContrastColors.focus,
  borderStyle: 'solid',
};

// Accessibility-aware text styles
export const createAccessibleTextStyle = (
  baseStyle: TextStyle,
  options: {
    textSize?: 'small' | 'medium' | 'large' | 'extra-large';
    highContrast?: boolean;
    boldText?: boolean;
  } = {}
): TextStyle => {
  const { textSize = 'medium', highContrast = false, boldText = false } = options;
  
  const sizeMultiplier = textSizeMultipliers[textSize];
  const colorPalette = highContrast ? highContrastColors : colors;
  
  return {
    ...baseStyle,
    fontSize: baseStyle.fontSize ? baseStyle.fontSize * sizeMultiplier : undefined,
    color: baseStyle.color || colorPalette.textPrimary,
    fontWeight: boldText ? 'bold' : baseStyle.fontWeight,
  };
};

// Accessibility-aware view styles
export const createAccessibleViewStyle = (
  baseStyle: ViewStyle,
  options: {
    spacing?: 'small' | 'medium' | 'large' | 'extra-large';
    highContrast?: boolean;
    touchTarget?: boolean;
    focusable?: boolean;
  } = {}
): ViewStyle => {
  const { 
    spacing: spacingSize = 'medium', 
    highContrast = false, 
    touchTarget = false,
    focusable = false 
  } = options;
  
  const spacingMultiplier = spacingMultipliers[spacingSize];
  const colorPalette = highContrast ? highContrastColors : colors;
  
  let style: ViewStyle = {
    ...baseStyle,
    padding: baseStyle.padding ? (baseStyle.padding as number) * spacingMultiplier : undefined,
    margin: baseStyle.margin ? (baseStyle.margin as number) * spacingMultiplier : undefined,
    backgroundColor: baseStyle.backgroundColor || colorPalette.background,
  };

  // Apply minimum touch target size
  if (touchTarget) {
    const minSize = touchTargets.minimum;
    style = {
      ...style,
      minWidth: minSize,
      minHeight: minSize,
    };
  }

  // Apply focus ring for focusable elements
  if (focusable) {
    style = {
      ...style,
      ...(highContrast ? highContrastFocusRing : focusRing),
    };
  }

  return style;
};

// Predefined accessible button styles
export const accessibleButtonStyles = {
  primary: (options: { highContrast?: boolean; textSize?: string } = {}) => ({
    container: createAccessibleViewStyle({
      backgroundColor: options.highContrast ? highContrastColors.primary : colors.primary,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    }, { 
      touchTarget: true, 
      highContrast: options.highContrast,
      spacing: options.textSize as any 
    }),
    text: createAccessibleTextStyle({
      ...typography.button,
      color: options.highContrast ? highContrastColors.background : colors.white,
    }, { 
      textSize: options.textSize as any, 
      highContrast: options.highContrast 
    }),
  }),

  secondary: (options: { highContrast?: boolean; textSize?: string } = {}) => ({
    container: createAccessibleViewStyle({
      backgroundColor: 'transparent',
      borderWidth: 1,
      borderColor: options.highContrast ? highContrastColors.border : colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 8,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    }, { 
      touchTarget: true, 
      highContrast: options.highContrast,
      spacing: options.textSize as any 
    }),
    text: createAccessibleTextStyle({
      ...typography.button,
      color: options.highContrast ? highContrastColors.textPrimary : colors.textPrimary,
    }, { 
      textSize: options.textSize as any, 
      highContrast: options.highContrast 
    }),
  }),

  text: (options: { highContrast?: boolean; textSize?: string } = {}) => ({
    container: createAccessibleViewStyle({
      backgroundColor: 'transparent',
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    }, { 
      touchTarget: true, 
      highContrast: options.highContrast,
      spacing: options.textSize as any 
    }),
    text: createAccessibleTextStyle({
      ...typography.button,
      color: options.highContrast ? highContrastColors.primary : colors.primary,
    }, { 
      textSize: options.textSize as any, 
      highContrast: options.highContrast 
    }),
  }),
};

// Accessible input styles
export const accessibleInputStyles = {
  container: (options: { highContrast?: boolean; textSize?: string; hasError?: boolean } = {}) => 
    createAccessibleViewStyle({
      borderWidth: 1,
      borderColor: options.hasError 
        ? (options.highContrast ? highContrastColors.error : colors.error)
        : (options.highContrast ? highContrastColors.border : colors.border),
      borderRadius: 8,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: options.highContrast ? highContrastColors.surface : colors.surface,
    }, { 
      highContrast: options.highContrast,
      spacing: options.textSize as any 
    }),

  text: (options: { highContrast?: boolean; textSize?: string } = {}) =>
    createAccessibleTextStyle({
      ...typography.body,
      color: options.highContrast ? highContrastColors.textPrimary : colors.textPrimary,
    }, { 
      textSize: options.textSize as any, 
      highContrast: options.highContrast 
    }),

  placeholder: (options: { highContrast?: boolean; textSize?: string } = {}) =>
    createAccessibleTextStyle({
      ...typography.body,
      color: options.highContrast ? highContrastColors.textSecondary : colors.textSecondary,
    }, { 
      textSize: options.textSize as any, 
      highContrast: options.highContrast 
    }),
};

// Accessible card styles
export const accessibleCardStyles = (options: { highContrast?: boolean; textSize?: string } = {}) => ({
  container: createAccessibleViewStyle({
    backgroundColor: options.highContrast ? highContrastColors.surface : colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: options.highContrast ? 1 : 0,
    borderColor: options.highContrast ? highContrastColors.border : 'transparent',
  }, { 
    highContrast: options.highContrast,
    spacing: options.textSize as any 
  }),

  title: createAccessibleTextStyle({
    ...typography.h3,
    color: options.highContrast ? highContrastColors.textPrimary : colors.textPrimary,
  }, { 
    textSize: options.textSize as any, 
    highContrast: options.highContrast 
  }),

  content: createAccessibleTextStyle({
    ...typography.body,
    color: options.highContrast ? highContrastColors.textSecondary : colors.textSecondary,
  }, { 
    textSize: options.textSize as any, 
    highContrast: options.highContrast 
  }),
});

// Animation settings for reduced motion
export const accessibleAnimations = {
  // Reduced motion settings
  reducedMotion: {
    duration: 0,
    useNativeDriver: false,
  },
  
  // Standard motion settings
  standard: {
    duration: 300,
    useNativeDriver: true,
  },
  
  // Get appropriate animation config based on user preference
  getConfig: (reduceMotion: boolean = false) => 
    reduceMotion ? accessibleAnimations.reducedMotion : accessibleAnimations.standard,
};

// Accessibility helper functions
export const getContrastRatio = (foreground: string, background: string): number => {
  // Simplified contrast ratio calculation
  // In a real implementation, you'd want a proper color contrast library
  const getLuminance = (color: string): number => {
    // This is a simplified luminance calculation
    // You'd want to use a proper color library for production
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16) / 255;
    const g = parseInt(hex.substr(2, 2), 16) / 255;
    const b = parseInt(hex.substr(4, 2), 16) / 255;
    
    return 0.299 * r + 0.587 * g + 0.114 * b;
  };

  const l1 = getLuminance(foreground);
  const l2 = getLuminance(background);
  
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  
  return (lighter + 0.05) / (darker + 0.05);
};

export const meetsWCAGContrast = (foreground: string, background: string, level: 'AA' | 'AAA' = 'AA'): boolean => {
  const ratio = getContrastRatio(foreground, background);
  return level === 'AA' ? ratio >= 4.5 : ratio >= 7;
};

// Semantic color functions that respect accessibility settings
export const getSemanticColor = (
  semantic: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info',
  highContrast: boolean = false
): string => {
  const palette = highContrast ? highContrastColors : colors;
  return palette[semantic] || palette.primary;
};

export const getTextColor = (
  level: 'primary' | 'secondary' | 'tertiary' = 'primary',
  highContrast: boolean = false
): string => {
  const palette = highContrast ? highContrastColors : colors;
  
  switch (level) {
    case 'primary':
      return palette.textPrimary;
    case 'secondary':
      return palette.textSecondary;
    case 'tertiary':
      return palette.textTertiary || palette.textSecondary;
    default:
      return palette.textPrimary;
  }
};

export const getBackgroundColor = (
  level: 'background' | 'surface' | 'card' = 'background',
  highContrast: boolean = false
): string => {
  const palette = highContrast ? highContrastColors : colors;
  
  switch (level) {
    case 'background':
      return palette.background;
    case 'surface':
      return palette.surface;
    case 'card':
      return palette.card || palette.surface;
    default:
      return palette.background;
  }
};
// Typography definitions for the application
export const typography = {
  // Font families
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
    monospace: 'Courier New',
  },
  
  // Font sizes
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
    xxxxl: 40,
  },
  
  // Font weights
  fontWeight: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    heavy: '800' as const,
  },
  
  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.4,
    relaxed: 1.6,
    loose: 1.8,
  },
  
  // Letter spacing
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1,
  },
} as const;

// Typography presets for common use cases
export const typographyPresets = {
  // Headings
  h1: {
    fontSize: typography.fontSize.xxxl,
    fontWeight: typography.fontWeight.bold,
    lineHeight: typography.lineHeight.tight,
    letterSpacing: typography.letterSpacing.tight,
  },
  
  h2: {
    fontSize: typography.fontSize.xxl,
    fontWeight: typography.fontWeight.bold,
    lineHeight: typography.lineHeight.tight,
    letterSpacing: typography.letterSpacing.tight,
  },
  
  h3: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
    lineHeight: typography.lineHeight.normal,
  },
  
  h4: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    lineHeight: typography.lineHeight.normal,
  },
  
  // Body text
  body: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.normal,
  },
  
  bodySmall: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.normal,
  },
  
  // Chat-specific typography
  chatMessage: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.relaxed,
  },
  
  chatTimestamp: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.light,
    lineHeight: typography.lineHeight.normal,
  },
  
  chatMetadata: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.normal,
    fontFamily: typography.fontFamily.monospace,
  },
  
  // UI elements
  button: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
    lineHeight: typography.lineHeight.normal,
  },
  
  buttonSmall: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    lineHeight: typography.lineHeight.normal,
  },
  
  label: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    lineHeight: typography.lineHeight.normal,
  },
  
  caption: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.normal,
  },
  
  // Accessibility typography
  largeText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.relaxed,
  },
  
  extraLargeText: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.regular,
    lineHeight: typography.lineHeight.relaxed,
  },
} as const;

// Typography utility functions
export const getTypographyStyle = (preset: keyof typeof typographyPresets) => {
  return typographyPresets[preset];
};

export const createTextStyle = (options: {
  size?: keyof typeof typography.fontSize;
  weight?: keyof typeof typography.fontWeight;
  lineHeight?: keyof typeof typography.lineHeight;
  letterSpacing?: keyof typeof typography.letterSpacing;
  family?: keyof typeof typography.fontFamily;
}) => {
  return {
    fontSize: options.size ? typography.fontSize[options.size] : typography.fontSize.md,
    fontWeight: options.weight ? typography.fontWeight[options.weight] : typography.fontWeight.regular,
    lineHeight: options.lineHeight ? typography.lineHeight[options.lineHeight] : typography.lineHeight.normal,
    letterSpacing: options.letterSpacing ? typography.letterSpacing[options.letterSpacing] : typography.letterSpacing.normal,
    fontFamily: options.family ? typography.fontFamily[options.family] : typography.fontFamily.regular,
  };
};

// Responsive typography (for different screen sizes)
export const getResponsiveTypography = (screenSize: 'small' | 'medium' | 'large') => {
  const scaleFactor = {
    small: 0.9,
    medium: 1.0,
    large: 1.1,
  }[screenSize];

  // Create a new object with scaled font sizes
  const scaledFontSizes = {} as any;
  
  Object.keys(typography.fontSize).forEach(key => {
    const sizeKey = key as keyof typeof typography.fontSize;
    scaledFontSizes[sizeKey] = Math.round(
      typography.fontSize[sizeKey] * scaleFactor
    );
  });

  return {
    ...typography,
    fontSize: scaledFontSizes,
  };
};

// Accessibility typography helpers
export const getAccessibleTextSize = (
  baseSize: keyof typeof typography.fontSize,
  accessibilityScale: number = 1.0
): number => {
  return Math.round(typography.fontSize[baseSize] * accessibilityScale);
};

export const getHighContrastTextStyle = () => {
  return {
    fontWeight: typography.fontWeight.semibold,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  };
};
// Spacing definitions for the application
export const spacing = {
  // Base spacing units
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
  xxxxl: 96,
  
  // Specific spacing for different use cases
  component: {
    padding: {
      xs: 4,
      sm: 8,
      md: 12,
      lg: 16,
      xl: 20,
    },
    margin: {
      xs: 4,
      sm: 8,
      md: 16,
      lg: 24,
      xl: 32,
    },
  },
  
  // Chat-specific spacing
  chat: {
    messagePadding: 12,
    messageMargin: 4,
    bubbleSpacing: 8,
    groupSpacing: 16,
    timestampSpacing: 4,
    metadataSpacing: 2,
  },
  
  // Layout spacing
  layout: {
    screenPadding: 16,
    sectionSpacing: 24,
    cardPadding: 16,
    cardMargin: 8,
  },
  
  // Interactive element spacing
  interactive: {
    buttonPadding: 12,
    buttonMargin: 8,
    inputPadding: 12,
    touchTarget: 44, // Minimum touch target size
  },
} as const;

// Spacing utility functions
export const getSpacing = (size: keyof typeof spacing): number => {
  const value = spacing[size];
  return typeof value === 'number' ? value : 16; // Default fallback
};

export const getComponentSpacing = (
  type: 'padding' | 'margin',
  size: keyof typeof spacing.component.padding
): number => {
  return spacing.component[type][size];
};

export const getChatSpacing = (type: keyof typeof spacing.chat): number => {
  return spacing.chat[type];
};

// Responsive spacing (for different screen sizes)
export const getResponsiveSpacing = (
  baseSpacing: number,
  screenSize: 'small' | 'medium' | 'large'
): number => {
  const scaleFactor = {
    small: 0.8,
    medium: 1.0,
    large: 1.2,
  }[screenSize];

  return Math.round(baseSpacing * scaleFactor);
};

// Create spacing styles
export const createSpacingStyle = (options: {
  padding?: keyof typeof spacing;
  paddingHorizontal?: keyof typeof spacing;
  paddingVertical?: keyof typeof spacing;
  paddingTop?: keyof typeof spacing;
  paddingBottom?: keyof typeof spacing;
  paddingLeft?: keyof typeof spacing;
  paddingRight?: keyof typeof spacing;
  margin?: keyof typeof spacing;
  marginHorizontal?: keyof typeof spacing;
  marginVertical?: keyof typeof spacing;
  marginTop?: keyof typeof spacing;
  marginBottom?: keyof typeof spacing;
  marginLeft?: keyof typeof spacing;
  marginRight?: keyof typeof spacing;
}) => {
  const style: any = {};

  if (options.padding) style.padding = spacing[options.padding];
  if (options.paddingHorizontal) style.paddingHorizontal = spacing[options.paddingHorizontal];
  if (options.paddingVertical) style.paddingVertical = spacing[options.paddingVertical];
  if (options.paddingTop) style.paddingTop = spacing[options.paddingTop];
  if (options.paddingBottom) style.paddingBottom = spacing[options.paddingBottom];
  if (options.paddingLeft) style.paddingLeft = spacing[options.paddingLeft];
  if (options.paddingRight) style.paddingRight = spacing[options.paddingRight];

  if (options.margin) style.margin = spacing[options.margin];
  if (options.marginHorizontal) style.marginHorizontal = spacing[options.marginHorizontal];
  if (options.marginVertical) style.marginVertical = spacing[options.marginVertical];
  if (options.marginTop) style.marginTop = spacing[options.marginTop];
  if (options.marginBottom) style.marginBottom = spacing[options.marginBottom];
  if (options.marginLeft) style.marginLeft = spacing[options.marginLeft];
  if (options.marginRight) style.marginRight = spacing[options.marginRight];

  return style;
};

// Layout helpers
export const createLayoutStyle = (options: {
  screenPadding?: boolean;
  sectionSpacing?: boolean;
  cardStyle?: boolean;
}) => {
  const style: any = {};

  if (options.screenPadding) {
    style.paddingHorizontal = spacing.layout.screenPadding;
  }

  if (options.sectionSpacing) {
    style.marginBottom = spacing.layout.sectionSpacing;
  }

  if (options.cardStyle) {
    style.padding = spacing.layout.cardPadding;
    style.margin = spacing.layout.cardMargin;
  }

  return style;
};

// Accessibility spacing helpers
export const getAccessibleSpacing = (
  baseSpacing: number,
  accessibilityScale: number = 1.0
): number => {
  return Math.round(baseSpacing * Math.max(accessibilityScale, 1.0));
};

export const getTouchTargetSpacing = (contentSize: number): number => {
  const minTouchTarget = spacing.interactive.touchTarget;
  return Math.max(minTouchTarget, contentSize);
};
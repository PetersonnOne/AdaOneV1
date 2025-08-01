// Color definitions for the application
export const colors = {
  // Primary brand colors
  primary: '#007AFF',
  primaryDark: '#0056CC',
  primaryLight: '#4DA3FF',
  
  // Secondary colors
  secondary: '#5856D6',
  secondaryDark: '#4339A3',
  secondaryLight: '#7B79E8',
  
  // Status colors
  success: '#34C759',
  successDark: '#248A3D',
  successLight: '#5DD87A',
  
  warning: '#FF9500',
  warningDark: '#CC7700',
  warningLight: '#FFB340',
  
  error: '#FF3B30',
  errorDark: '#CC2E26',
  errorLight: '#FF6B62',
  
  // Text colors
  text: {
    primary: '#000000',
    secondary: '#3C3C43',
    tertiary: '#8E8E93',
    quaternary: '#C7C7CC',
    inverse: '#FFFFFF',
    link: '#007AFF',
    placeholder: '#8E8E93',
  },
  
  // Background colors
  background: {
    primary: '#FFFFFF',
    secondary: '#F2F2F7',
    tertiary: '#E5E5EA',
    quaternary: '#D1D1D6',
    inverse: '#000000',
    overlay: 'rgba(0, 0, 0, 0.4)',
  },
  
  // Chat-specific colors
  chat: {
    userBubble: '#007AFF',
    userBubbleDark: '#0056CC',
    assistantBubble: '#E5E5EA',
    assistantBubbleDark: '#D1D1D6',
    userText: '#FFFFFF',
    assistantText: '#000000',
    timestamp: '#8E8E93',
    metadata: '#8E8E93',
    typing: '#8E8E93',
  },
  
  // Border colors
  border: {
    primary: '#C7C7CC',
    secondary: '#E5E5EA',
    tertiary: '#F2F2F7',
    focus: '#007AFF',
    error: '#FF3B30',
    success: '#34C759',
  },
  
  // Shadow colors
  shadow: {
    light: 'rgba(0, 0, 0, 0.1)',
    medium: 'rgba(0, 0, 0, 0.15)',
    dark: 'rgba(0, 0, 0, 0.25)',
  },
  
  // Accessibility colors
  accessibility: {
    focus: '#007AFF',
    focusRing: 'rgba(0, 122, 255, 0.3)',
    highContrast: {
      text: '#000000',
      background: '#FFFFFF',
      border: '#000000',
    },
  },
} as const;

// Color utility functions
export const getContrastColor = (backgroundColor: string): string => {
  // Simple contrast calculation - in a real app, use a proper contrast library
  const darkColors = ['#007AFF', '#5856D6', '#000000'];
  return darkColors.includes(backgroundColor) ? colors.text.inverse : colors.text.primary;
};

export const getStatusColor = (status: 'success' | 'warning' | 'error' | 'info'): string => {
  switch (status) {
    case 'success':
      return colors.success;
    case 'warning':
      return colors.warning;
    case 'error':
      return colors.error;
    case 'info':
    default:
      return colors.primary;
  }
};

export const getChatBubbleColors = (role: 'user' | 'assistant') => {
  if (role === 'user') {
    return {
      backgroundColor: colors.chat.userBubble,
      textColor: colors.chat.userText,
      timestampColor: colors.chat.userText,
      metadataColor: colors.chat.userText,
    };
  } else {
    return {
      backgroundColor: colors.chat.assistantBubble,
      textColor: colors.chat.assistantText,
      timestampColor: colors.chat.timestamp,
      metadataColor: colors.chat.metadata,
    };
  }
};

// Theme-aware color functions
export const getThemedColors = (isDarkMode: boolean = false) => {
  if (isDarkMode) {
    return {
      ...colors,
      text: {
        ...colors.text,
        primary: '#FFFFFF',
        secondary: '#E5E5EA',
        tertiary: '#8E8E93',
      },
      background: {
        ...colors.background,
        primary: '#000000',
        secondary: '#1C1C1E',
        tertiary: '#2C2C2E',
      },
      chat: {
        ...colors.chat,
        assistantBubble: '#2C2C2E',
        assistantText: '#FFFFFF',
      },
    };
  }
  return colors;
};
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle, AccessibilityRole } from 'react-native';
import { useAccessibility } from '../hooks/useAccessibility';
import { accessibleButtonStyles } from '../styles/accessibility';

// Helper function to get minimum touch target size for accessibility
const getMinimumTouchTarget = () => ({
  minWidth: 44,
  minHeight: 44,
});

export interface AccessibleButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'text';
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityRole?: AccessibilityRole;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
}

export const AccessibleButton: React.FC<AccessibleButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityLabel,
  accessibilityHint,
  accessibilityRole = 'button',
  style,
  textStyle,
  testID,
}) => {
  const { 
    settings, 
    isHighContrastEnabled, 
    getMinimumTouchTarget,
    announce 
  } = useAccessibility();

  const handlePress = async () => {
    if (disabled || loading) return;
    
    // Announce button press for screen readers
    if (settings?.announceMessages) {
      await announce(`${title} button pressed`, 'low');
    }
    
    onPress();
  };

  const buttonStyles = accessibleButtonStyles[variant]({
    highContrast: isHighContrastEnabled,
    textSize: settings?.textSize,
  });

  const touchTarget = getMinimumTouchTarget();

  const accessibilityState = {
    disabled: disabled || loading,
    busy: loading,
  };

  const effectiveAccessibilityLabel = accessibilityLabel || title;
  const effectiveAccessibilityHint = accessibilityHint || 
    (loading ? 'Loading, please wait' : 
     disabled ? 'Button is disabled' : 
     `Activates ${title.toLowerCase()}`);

  return (
    <TouchableOpacity
      style={[
        buttonStyles.container,
        {
          minWidth: touchTarget.width,
          minHeight: touchTarget.height,
          opacity: disabled ? 0.6 : 1,
        },
        style,
      ]}
      onPress={handlePress}
      disabled={disabled || loading}
      accessible={true}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={effectiveAccessibilityLabel}
      accessibilityHint={effectiveAccessibilityHint}
      accessibilityState={accessibilityState}
      testID={testID}
    >
      <Text 
        style={[
          buttonStyles.text,
          textStyle,
        ]}
        accessible={false} // Let parent handle accessibility
      >
        {loading ? 'Loading...' : title}
      </Text>
    </TouchableOpacity>
  );
};

export default AccessibleButton;
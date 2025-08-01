import React, { useState, useRef, useEffect } from 'react';
import { 
  TextInput, 
  View, 
  Text, 
  StyleSheet, 
  ViewStyle, 
  TextStyle,
  TextInputProps 
} from 'react-native';
import { useAccessibility } from '../hooks/useAccessibility';
import { accessibleInputStyles } from '../styles/accessibility';

export interface AccessibleTextInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
  inputStyle?: TextStyle;
  labelStyle?: TextStyle;
  errorStyle?: TextStyle;
  hintStyle?: TextStyle;
}

export const AccessibleTextInput: React.FC<AccessibleTextInputProps> = ({
  label,
  error,
  hint,
  required = false,
  containerStyle,
  inputStyle,
  labelStyle,
  errorStyle,
  hintStyle,
  accessibilityLabel,
  accessibilityHint,
  onChangeText,
  onFocus,
  onBlur,
  ...textInputProps
}) => {
  const { 
    settings, 
    isHighContrastEnabled, 
    getScaledSize,
    announce 
  } = useAccessibility();

  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<TextInput>(null);

  const inputStyles = accessibleInputStyles.container({
    highContrast: isHighContrastEnabled,
    textSize: settings?.textSize,
    hasError: !!error,
  });

  const textStyles = accessibleInputStyles.text({
    highContrast: isHighContrastEnabled,
    textSize: settings?.textSize,
  });

  const placeholderStyles = accessibleInputStyles.placeholder({
    highContrast: isHighContrastEnabled,
    textSize: settings?.textSize,
  });

  const handleFocus = async (e: any) => {
    setIsFocused(true);
    
    if (settings?.announceMessages) {
      const announcement = `${label || 'Text input'} focused${required ? ', required' : ''}`;
      await announce(announcement, 'low');
    }
    
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const handleChangeText = (text: string) => {
    onChangeText?.(text);
    
    // Announce character count for long inputs
    if (settings?.announceMessages && text.length > 0 && text.length % 50 === 0) {
      announce(`${text.length} characters entered`, 'low');
    }
  };

  // Generate accessibility properties
  const accessibilityProps = {
    accessible: true,
    accessibilityLabel: accessibilityLabel || label || 'Text input',
    accessibilityHint: accessibilityHint || hint || 
      (required ? 'Required field' : 'Optional field'),
    accessibilityRequired: required,
    accessibilityInvalid: !!error,
  };

  // Generate unique IDs for ARIA relationships
  const inputId = `input-${Math.random().toString(36).substr(2, 9)}`;
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Label */}
      {label && (
        <Text 
          style={[
            styles.label,
            {
              fontSize: getScaledSize(16),
              color: isHighContrastEnabled ? '#ffffff' : '#333333',
            },
            labelStyle,
          ]}
          accessible={true}
          accessibilityRole="text"
        >
          {label}
          {required && (
            <Text 
              style={styles.required}
              accessible={true}
              accessibilityLabel="required"
            >
              {' *'}
            </Text>
          )}
        </Text>
      )}

      {/* Hint text */}
      {hint && !error && (
        <Text 
          style={[
            styles.hint,
            {
              fontSize: getScaledSize(14),
              color: isHighContrastEnabled ? '#cccccc' : '#666666',
            },
            hintStyle,
          ]}
          accessible={true}
          accessibilityRole="text"
          nativeID={hintId}
        >
          {hint}
        </Text>
      )}

      {/* Text Input */}
      <TextInput
        ref={inputRef}
        style={[
          inputStyles,
          textStyles,
          {
            borderColor: error 
              ? (isHighContrastEnabled ? '#ff0000' : '#e74c3c')
              : isFocused 
                ? (isHighContrastEnabled ? '#00ffff' : '#3498db')
                : (isHighContrastEnabled ? '#ffffff' : '#cccccc'),
            borderWidth: isFocused ? 2 : 1,
          },
          inputStyle,
        ]}
        placeholderTextColor={placeholderStyles.color}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChangeText={handleChangeText}
        nativeID={inputId}
        {...accessibilityProps}
        {...textInputProps}
      />

      {/* Error message */}
      {error && (
        <Text 
          style={[
            styles.error,
            {
              fontSize: getScaledSize(14),
              color: isHighContrastEnabled ? '#ff0000' : '#e74c3c',
            },
            errorStyle,
          ]}
          accessible={true}
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          nativeID={errorId}
        >
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  label: {
    fontWeight: '600',
    marginBottom: 4,
  },
  required: {
    color: '#e74c3c',
  },
  hint: {
    marginBottom: 4,
    fontStyle: 'italic',
  },
  error: {
    marginTop: 4,
    fontWeight: '500',
  },
});

export default AccessibleTextInput;
import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
} from 'react-native';
import { theme } from '../styles/theme';

export interface InputAreaProps {
  onSendMessage: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  multiline?: boolean;
  showCharacterCount?: boolean;
  autoFocus?: boolean;
  onTextChange?: (text: string) => void;
  testID?: string;
}

export const InputArea: React.FC<InputAreaProps> = ({
  onSendMessage,
  disabled = false,
  placeholder = 'Type your message...',
  maxLength = 2000,
  multiline = true,
  showCharacterCount = false,
  autoFocus = false,
  onTextChange,
  testID,
}) => {
  const [inputText, setInputText] = useState('');
  const [inputHeight, setInputHeight] = useState(40);
  const [isFocused, setIsFocused] = useState(false);
  const textInputRef = useRef<TextInput>(null);
  const sendButtonScale = useRef(new Animated.Value(1)).current;

  // Calculate if send button should be enabled
  const canSend = inputText.trim().length > 0 && !disabled;

  // Handle text input changes
  const handleTextChange = useCallback((text: string) => {
    // Enforce character limit
    const limitedText = text.length > maxLength ? text.substring(0, maxLength) : text;
    setInputText(limitedText);
    onTextChange?.(limitedText);
  }, [maxLength, onTextChange]);

  // Handle send button press
  const handleSendPress = useCallback(() => {
    if (!canSend) return;

    const messageToSend = inputText.trim();
    if (messageToSend.length === 0) return;

    // Animate send button
    Animated.sequence([
      Animated.timing(sendButtonScale, {
        toValue: 0.9,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(sendButtonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Send message and clear input
    onSendMessage(messageToSend);
    setInputText('');
    setInputHeight(40); // Reset to default height
  }, [canSend, inputText, onSendMessage, sendButtonScale]);

  // Handle content size change for multiline input
  const handleContentSizeChange = useCallback((event: any) => {
    if (multiline) {
      const { height } = event.nativeEvent.contentSize;
      const newHeight = Math.min(Math.max(height, 40), 120); // Min 40px, max 120px
      setInputHeight(newHeight);
    }
  }, [multiline]);

  // Handle focus events
  const handleFocus = useCallback(() => {
    setIsFocused(true);
  }, []);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
  }, []);

  // Handle key press for send on Enter (when not multiline)
  const handleKeyPress = useCallback((event: any) => {
    if (!multiline && event.nativeEvent.key === 'Enter') {
      event.preventDefault();
      handleSendPress();
    }
  }, [multiline, handleSendPress]);

  // Get character count display
  const getCharacterCountDisplay = () => {
    if (!showCharacterCount) return null;
    
    const remaining = maxLength - inputText.length;
    const isNearLimit = remaining < 100;
    
    return (
      <Text 
        style={[
          styles.characterCount,
          isNearLimit && styles.characterCountWarning
        ]}
        accessibilityLabel={`${remaining} characters remaining`}
      >
        {remaining}
      </Text>
    );
  };

  // Get input container style
  const getInputContainerStyle = () => [
    styles.inputContainer,
    isFocused && styles.inputContainerFocused,
    disabled && styles.inputContainerDisabled,
    { height: inputHeight + 16 }, // Add padding
  ];

  // Get send button style
  const getSendButtonStyle = () => [
    styles.sendButton,
    canSend ? styles.sendButtonEnabled : styles.sendButtonDisabled,
  ];

  // Accessibility labels
  const getInputAccessibilityLabel = () => {
    let label = placeholder;
    if (disabled) label += ' (disabled)';
    if (inputText.length > 0) label += `, current text: ${inputText}`;
    return label;
  };

  const getSendButtonAccessibilityLabel = () => {
    if (!canSend) return 'Send button disabled';
    return `Send message: ${inputText.trim()}`;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.keyboardAvoidingView}
      testID={testID}
    >
      <View style={styles.container}>
        <View style={styles.inputRow}>
          {/* Text Input */}
          <View style={getInputContainerStyle()}>
            <TextInput
              ref={textInputRef}
              style={[
                styles.textInput,
                { height: inputHeight },
                disabled && styles.textInputDisabled,
              ]}
              value={inputText}
              onChangeText={handleTextChange}
              onContentSizeChange={handleContentSizeChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              onKeyPress={handleKeyPress}
              placeholder={placeholder}
              placeholderTextColor={theme.colors.text.tertiary}
              multiline={multiline}
              maxLength={maxLength}
              editable={!disabled}
              autoFocus={autoFocus}
              returnKeyType={multiline ? 'default' : 'send'}
              blurOnSubmit={!multiline}
              textAlignVertical="top"
              accessible={true}
              accessibilityLabel={getInputAccessibilityLabel()}
              accessibilityHint="Type your message here"
              accessibilityRole="text"
              testID={`${testID}-input`}
            />
            
            {/* Character Count */}
            {getCharacterCountDisplay()}
          </View>

          {/* Send Button */}
          <Animated.View style={{ transform: [{ scale: sendButtonScale }] }}>
            <TouchableOpacity
              style={getSendButtonStyle()}
              onPress={handleSendPress}
              disabled={!canSend}
              accessible={true}
              accessibilityLabel={getSendButtonAccessibilityLabel()}
              accessibilityHint="Double tap to send message"
              accessibilityRole="button"
              testID={`${testID}-send-button`}
            >
              <Text style={[
                styles.sendButtonText,
                canSend ? styles.sendButtonTextEnabled : styles.sendButtonTextDisabled
              ]}>
                Send
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Input Status/Helper Text */}
        {disabled && (
          <Text 
            style={styles.helperText}
            accessible={true}
            accessibilityRole="text"
          >
            Message input is currently disabled
          </Text>
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  keyboardAvoidingView: {
    backgroundColor: theme.colors.background.primary,
  },

  container: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background.primary,
    borderTopWidth: 1,
    borderTopColor: theme.colors.background.tertiary,
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.spacing.sm,
  },

  inputContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    minHeight: 56, // Minimum touch target
    justifyContent: 'center',
  },

  inputContainerFocused: {
    borderColor: theme.colors.primary,
    borderWidth: 2,
    ...theme.shadows.sm,
  },

  inputContainerDisabled: {
    backgroundColor: theme.colors.background.tertiary,
    opacity: 0.6,
  },

  textInput: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.regular,
    color: theme.colors.text.primary,
    lineHeight: theme.typography.sizes.md * 1.4,
    paddingVertical: 0, // Remove default padding
    textAlignVertical: 'top',
  },

  textInputDisabled: {
    color: theme.colors.text.tertiary,
  },

  characterCount: {
    position: 'absolute',
    bottom: theme.spacing.xs,
    right: theme.spacing.xs,
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.weights.light,
  },

  characterCountWarning: {
    color: theme.colors.warning,
    fontWeight: theme.typography.weights.medium,
  },

  sendButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    minHeight: 56, // Match input container height
    minWidth: 80,
    justifyContent: 'center',
    alignItems: 'center',
    ...theme.shadows.sm,
  },

  sendButtonEnabled: {
    backgroundColor: theme.colors.primary,
  },

  sendButtonDisabled: {
    backgroundColor: theme.colors.background.tertiary,
  },

  sendButtonText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    textAlign: 'center',
  },

  sendButtonTextEnabled: {
    color: theme.colors.text.inverse,
  },

  sendButtonTextDisabled: {
    color: theme.colors.text.tertiary,
  },

  helperText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.tertiary,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

// Enhanced InputArea with additional features
export const EnhancedInputArea: React.FC<InputAreaProps & {
  showSuggestions?: boolean;
  suggestions?: string[];
  onSuggestionPress?: (suggestion: string) => void;
  showVoiceInput?: boolean;
  onVoicePress?: () => void;
  isListening?: boolean;
}> = ({
  showSuggestions = false,
  suggestions = [],
  onSuggestionPress,
  showVoiceInput = false,
  onVoicePress,
  isListening = false,
  ...inputAreaProps
}) => {
  const renderSuggestions = () => {
    if (!showSuggestions || suggestions.length === 0) return null;

    return (
      <View style={enhancedStyles.suggestionsContainer}>
        <Text style={enhancedStyles.suggestionsTitle}>Suggestions:</Text>
        <View style={enhancedStyles.suggestionsList}>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={enhancedStyles.suggestionButton}
              onPress={() => onSuggestionPress?.(suggestion)}
              accessible={true}
              accessibilityLabel={`Suggestion: ${suggestion}`}
              accessibilityRole="button"
            >
              <Text style={enhancedStyles.suggestionText}>{suggestion}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const renderVoiceButton = () => {
    if (!showVoiceInput) return null;

    return (
      <TouchableOpacity
        style={[
          enhancedStyles.voiceButton,
          isListening && enhancedStyles.voiceButtonListening
        ]}
        onPress={onVoicePress}
        accessible={true}
        accessibilityLabel={isListening ? 'Stop voice input' : 'Start voice input'}
        accessibilityRole="button"
      >
        <Text style={enhancedStyles.voiceButtonText}>
          {isListening ? '🔴' : '🎤'}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View>
      {renderSuggestions()}
      <View style={enhancedStyles.inputAreaContainer}>
        <InputArea {...inputAreaProps} />
        {renderVoiceButton()}
      </View>
    </View>
  );
};

const enhancedStyles = StyleSheet.create({
  suggestionsContainer: {
    backgroundColor: theme.colors.background.secondary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  suggestionsTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs,
  },

  suggestionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },

  suggestionButton: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
  },

  suggestionText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.primary,
  },

  inputAreaContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },

  voiceButton: {
    position: 'absolute',
    right: theme.spacing.md + 88, // Position next to send button
    bottom: theme.spacing.sm + 8,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.background.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    ...theme.shadows.sm,
  },

  voiceButtonListening: {
    backgroundColor: theme.colors.error,
    borderColor: theme.colors.error,
  },

  voiceButtonText: {
    fontSize: 20,
  },
});

// Compact InputArea for smaller spaces
export const CompactInputArea: React.FC<Omit<InputAreaProps, 'multiline' | 'showCharacterCount'>> = (props) => {
  return (
    <InputArea
      {...props}
      multiline={false}
      showCharacterCount={false}
      placeholder={props.placeholder || 'Type message...'}
    />
  );
};

// Input validation utilities
export const validateInput = (text: string): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for empty input
  if (text.trim().length === 0) {
    errors.push('Message cannot be empty');
  }

  // Check for minimum length
  if (text.trim().length > 0 && text.trim().length < 2) {
    warnings.push('Message is very short');
  }

  // Check for maximum length
  if (text.length > 2000) {
    errors.push('Message is too long (maximum 2000 characters)');
  }

  // Check for potentially problematic content
  if (text.includes('\n'.repeat(10))) {
    warnings.push('Message contains many line breaks');
  }

  // Check for repeated characters
  const repeatedPattern = /(.)\1{20,}/;
  if (repeatedPattern.test(text)) {
    warnings.push('Message contains many repeated characters');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

// Input formatting utilities
export const formatInputText = (text: string): string => {
  return text
    .trim()
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/\n{3,}/g, '\n\n'); // Limit consecutive newlines
};

export const getInputStats = (text: string): {
  characterCount: number;
  wordCount: number;
  lineCount: number;
  estimatedTokens: number;
} => {
  const characterCount = text.length;
  const wordCount = text.trim().split(/\s+/).filter(word => word.length > 0).length;
  const lineCount = text.split('\n').length;
  const estimatedTokens = Math.ceil(characterCount / 4); // Rough estimation

  return {
    characterCount,
    wordCount,
    lineCount,
    estimatedTokens,
  };
};
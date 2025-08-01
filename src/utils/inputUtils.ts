// Input handling utility functions
import { Keyboard, Platform } from 'react-native';

// Input validation utilities
export interface InputValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
}

export const validateMessageInput = (text: string, maxLength: number = 2000): InputValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const suggestions: string[] = [];

  const trimmedText = text.trim();

  // Check for empty input
  if (trimmedText.length === 0) {
    errors.push('Message cannot be empty');
    suggestions.push('Type a message to send');
    return { isValid: false, errors, warnings, suggestions };
  }

  // Check minimum length
  if (trimmedText.length < 2) {
    warnings.push('Message is very short');
    suggestions.push('Consider adding more detail to your message');
  }

  // Check maximum length
  if (text.length > maxLength) {
    errors.push(`Message exceeds maximum length of ${maxLength} characters`);
    suggestions.push('Try shortening your message or splitting it into multiple messages');
  }

  // Check for excessive whitespace
  if (text.length - trimmedText.length > 50) {
    warnings.push('Message contains excessive whitespace');
    suggestions.push('Remove extra spaces and line breaks');
  }

  // Check for repeated characters
  const repeatedPattern = /(.)\1{10,}/;
  if (repeatedPattern.test(text)) {
    warnings.push('Message contains many repeated characters');
    suggestions.push('Check for accidental key presses');
  }

  // Check for excessive line breaks
  if (text.includes('\n'.repeat(5))) {
    warnings.push('Message contains many line breaks');
    suggestions.push('Reduce line breaks for better readability');
  }

  // Check for potentially problematic patterns
  if (/^[A-Z\s!]{20,}$/.test(trimmedText)) {
    warnings.push('Message appears to be in all caps');
    suggestions.push('Consider using normal capitalization');
  }

  // Check for very long words (potential spam or errors)
  const words = trimmedText.split(/\s+/);
  const longWords = words.filter(word => word.length > 50);
  if (longWords.length > 0) {
    warnings.push('Message contains very long words');
    suggestions.push('Check for typing errors or consider breaking up long words');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    suggestions,
  };
};

// Text formatting utilities
export const formatMessageText = (text: string): string => {
  return text
    .trim()
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/\n{3,}/g, '\n\n') // Limit consecutive newlines
    .replace(/[^\S\n]+/g, ' '); // Replace non-newline whitespace with single spaces
};

export const sanitizeInput = (text: string): string => {
  return text
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
    .replace(/\u200B/g, '') // Remove zero-width spaces
    .trim();
};

// Input statistics
export interface InputStats {
  characterCount: number;
  wordCount: number;
  lineCount: number;
  paragraphCount: number;
  estimatedTokens: number;
  estimatedReadingTime: number; // in seconds
}

export const getInputStatistics = (text: string): InputStats => {
  const characterCount = text.length;
  const trimmedText = text.trim();
  
  const words = trimmedText.split(/\s+/).filter(word => word.length > 0);
  const wordCount = words.length;
  
  const lines = text.split('\n');
  const lineCount = lines.length;
  
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
  const paragraphCount = paragraphs.length;
  
  // Rough token estimation (1 token ≈ 4 characters)
  const estimatedTokens = Math.ceil(characterCount / 4);
  
  // Reading time estimation (average 200 words per minute)
  const estimatedReadingTime = Math.max(1, Math.ceil((wordCount / 200) * 60));

  return {
    characterCount,
    wordCount,
    lineCount,
    paragraphCount,
    estimatedTokens,
    estimatedReadingTime,
  };
};

// Keyboard utilities
export const dismissKeyboard = (): void => {
  Keyboard.dismiss();
};

export const getKeyboardHeight = (): Promise<number> => {
  return new Promise((resolve) => {
    const keyboardDidShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (event) => {
        keyboardDidShowListener.remove();
        resolve(event.endCoordinates.height);
      }
    );

    // Fallback timeout
    setTimeout(() => {
      keyboardDidShowListener.remove();
      resolve(0);
    }, 1000);
  });
};

// Input suggestions
export const generateInputSuggestions = (
  currentText: string,
  conversationHistory: string[] = []
): string[] => {
  const suggestions: string[] = [];
  const trimmedText = currentText.trim().toLowerCase();

  // Common conversation starters
  const starters = [
    'Hello, how are you?',
    'Can you help me with...',
    'I have a question about...',
    'Please explain...',
    'What do you think about...',
  ];

  // Common follow-ups
  const followUps = [
    'Can you elaborate on that?',
    'That\'s interesting, tell me more.',
    'I understand, what else?',
    'Thank you for the explanation.',
    'Could you give me an example?',
  ];

  // If input is empty or very short, suggest starters
  if (trimmedText.length < 3) {
    suggestions.push(...starters.slice(0, 3));
  }

  // If there's conversation history, suggest follow-ups
  if (conversationHistory.length > 0) {
    suggestions.push(...followUps.slice(0, 2));
  }

  // Context-aware suggestions based on current input
  if (trimmedText.includes('how')) {
    suggestions.push('How does this work?', 'How can I improve this?');
  }

  if (trimmedText.includes('what')) {
    suggestions.push('What are the benefits?', 'What should I know?');
  }

  if (trimmedText.includes('why')) {
    suggestions.push('Why is this important?', 'Why does this happen?');
  }

  // Remove duplicates and limit to 5 suggestions
  return [...new Set(suggestions)].slice(0, 5);
};

// Input accessibility helpers
export const getInputAccessibilityProps = (
  text: string,
  placeholder: string,
  disabled: boolean,
  characterLimit?: number
) => {
  let accessibilityLabel = placeholder;
  
  if (disabled) {
    accessibilityLabel += ' (disabled)';
  }
  
  if (text.length > 0) {
    accessibilityLabel += `, current text: ${text}`;
  }
  
  if (characterLimit) {
    const remaining = characterLimit - text.length;
    accessibilityLabel += `, ${remaining} characters remaining`;
  }

  return {
    accessible: true,
    accessibilityLabel,
    accessibilityRole: 'text' as const,
    accessibilityHint: 'Type your message here',
  };
};

export const getSendButtonAccessibilityProps = (
  canSend: boolean,
  messageText: string
) => {
  const accessibilityLabel = canSend 
    ? `Send message: ${messageText.trim()}`
    : 'Send button disabled';

  return {
    accessible: true,
    accessibilityLabel,
    accessibilityRole: 'button' as const,
    accessibilityHint: canSend ? 'Double tap to send message' : 'Enter text to enable send button',
    accessibilityState: { disabled: !canSend },
  };
};

// Input performance optimization
export const debounceInput = <T extends (...args: any[]) => void>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export const throttleInput = <T extends (...args: any[]) => void>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Input state management helpers
export interface InputState {
  text: string;
  isValid: boolean;
  errors: string[];
  warnings: string[];
  suggestions: string[];
  stats: InputStats;
}

export const createInputState = (text: string, maxLength?: number): InputState => {
  const validation = validateMessageInput(text, maxLength);
  const stats = getInputStatistics(text);
  const suggestions = generateInputSuggestions(text);

  return {
    text,
    isValid: validation.isValid,
    errors: validation.errors,
    warnings: validation.warnings,
    suggestions,
    stats,
  };
};

export const updateInputState = (
  currentState: InputState,
  newText: string,
  maxLength?: number
): InputState => {
  return createInputState(newText, maxLength);
};

// Input history management
export class InputHistory {
  private history: string[] = [];
  private currentIndex: number = -1;
  private maxHistory: number = 50;

  addToHistory(text: string): void {
    const trimmedText = text.trim();
    if (trimmedText.length === 0) return;

    // Remove duplicate if exists
    const existingIndex = this.history.indexOf(trimmedText);
    if (existingIndex !== -1) {
      this.history.splice(existingIndex, 1);
    }

    // Add to beginning of history
    this.history.unshift(trimmedText);

    // Limit history size
    if (this.history.length > this.maxHistory) {
      this.history = this.history.slice(0, this.maxHistory);
    }

    this.currentIndex = -1;
  }

  getPrevious(): string | null {
    if (this.history.length === 0) return null;
    
    this.currentIndex = Math.min(this.currentIndex + 1, this.history.length - 1);
    return this.history[this.currentIndex];
  }

  getNext(): string | null {
    if (this.history.length === 0 || this.currentIndex <= 0) {
      this.currentIndex = -1;
      return '';
    }
    
    this.currentIndex = Math.max(this.currentIndex - 1, 0);
    return this.history[this.currentIndex];
  }

  getHistory(): string[] {
    return [...this.history];
  }

  clearHistory(): void {
    this.history = [];
    this.currentIndex = -1;
  }
}

// Export input utilities
export const inputUtils = {
  validate: validateMessageInput,
  format: formatMessageText,
  sanitize: sanitizeInput,
  getStats: getInputStatistics,
  getSuggestions: generateInputSuggestions,
  debounce: debounceInput,
  throttle: throttleInput,
  dismissKeyboard,
  getKeyboardHeight,
};
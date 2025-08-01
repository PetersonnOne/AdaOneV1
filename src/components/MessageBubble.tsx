import React from 'react';
import { View, Text, StyleSheet, AccessibilityInfo } from 'react-native';
import { Message } from '../types';
import { theme } from '../styles/theme';

export interface MessageBubbleProps {
  message: Message;
  showTimestamp?: boolean;
  showMetadata?: boolean;
  isConsecutive?: boolean;
  onPress?: () => void;
  testID?: string;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  showTimestamp = true,
  showMetadata = false,
  isConsecutive = false,
  onPress,
  testID,
}) => {
  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';

  // Format timestamp
  const formatTimestamp = (date: Date): string => {
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  // Format metadata for display
  const formatMetadata = () => {
    if (!message.metadata) return null;

    const parts: string[] = [];
    
    if (message.metadata.responseTime) {
      const time = message.metadata.responseTime < 1000 
        ? `${message.metadata.responseTime}ms`
        : `${(message.metadata.responseTime / 1000).toFixed(1)}s`;
      parts.push(`${time}`);
    }
    
    if (message.metadata.tokens) {
      parts.push(`${message.metadata.tokens} tokens`);
    }
    
    if (message.metadata.modelUsed) {
      const modelName = message.metadata.modelUsed.includes('7b') ? 'Gemma 7B' : 'Gemma 2B';
      parts.push(modelName);
    }

    return parts.length > 0 ? parts.join(' • ') : null;
  };

  // Accessibility label
  const getAccessibilityLabel = (): string => {
    const role = isUser ? 'Your message' : 'Assistant response';
    const time = formatTimestamp(message.timestamp);
    const metadata = formatMetadata();
    
    let label = `${role} at ${time}: ${message.content}`;
    
    if (metadata && showMetadata) {
      label += `. Performance: ${metadata}`;
    }
    
    return label;
  };

  // Accessibility hint
  const getAccessibilityHint = (): string => {
    if (onPress) {
      return 'Double tap to view message details';
    }
    return '';
  };

  const bubbleStyle = [
    styles.bubble,
    isUser ? styles.userBubble : styles.assistantBubble,
    isConsecutive && styles.consecutiveBubble,
  ];

  const textStyle = [
    styles.messageText,
    isUser ? styles.userText : styles.assistantText,
  ];

  const containerStyle = [
    styles.container,
    isUser ? styles.userContainer : styles.assistantContainer,
  ];

  return (
    <View 
      style={containerStyle}
      testID={testID}
    >
      <View
        style={bubbleStyle}
        accessible={true}
        accessibilityRole="text"
        accessibilityLabel={getAccessibilityLabel()}
        accessibilityHint={getAccessibilityHint()}
        onTouchEnd={onPress}
      >
        {/* Message content */}
        <Text 
          style={textStyle}
          selectable={true}
          accessibilityRole="text"
        >
          {message.content}
        </Text>

        {/* Timestamp */}
        {showTimestamp && (
          <Text 
            style={[
              styles.timestamp,
              isUser ? styles.userTimestamp : styles.assistantTimestamp
            ]}
            accessibilityLabel={`Sent at ${formatTimestamp(message.timestamp)}`}
          >
            {formatTimestamp(message.timestamp)}
          </Text>
        )}

        {/* Performance metadata */}
        {showMetadata && message.metadata && formatMetadata() && (
          <Text 
            style={[
              styles.metadata,
              isUser ? styles.userMetadata : styles.assistantMetadata
            ]}
            accessibilityLabel={`Performance information: ${formatMetadata()}`}
          >
            {formatMetadata()}
          </Text>
        )}
      </View>

      {/* Status indicator for assistant messages */}
      {isAssistant && (
        <View 
          style={styles.statusIndicator}
          accessible={true}
          accessibilityLabel="Assistant message"
          accessibilityRole="image"
        >
          <Text style={styles.statusIcon}>🤖</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    alignItems: 'flex-end',
  },
  
  userContainer: {
    justifyContent: 'flex-end',
  },
  
  assistantContainer: {
    justifyContent: 'flex-start',
  },

  bubble: {
    maxWidth: '80%',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.sm,
  },

  userBubble: {
    backgroundColor: theme.colors.chat.userBubble,
    borderBottomRightRadius: theme.borderRadius.sm,
  },

  assistantBubble: {
    backgroundColor: theme.colors.chat.assistantBubble,
    borderBottomLeftRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
  },

  consecutiveBubble: {
    marginTop: theme.spacing.xs / 2,
  },

  messageText: {
    fontSize: theme.typography.sizes.md,
    lineHeight: theme.typography.sizes.md * 1.4,
    fontWeight: theme.typography.weights.regular,
  },

  userText: {
    color: theme.colors.chat.userText,
  },

  assistantText: {
    color: theme.colors.chat.assistantText,
  },

  timestamp: {
    fontSize: theme.typography.sizes.xs,
    marginTop: theme.spacing.xs,
    fontWeight: theme.typography.weights.light,
    opacity: 0.7,
  },

  userTimestamp: {
    color: theme.colors.chat.userText,
    textAlign: 'right',
  },

  assistantTimestamp: {
    color: theme.colors.text.tertiary,
    textAlign: 'left',
  },

  metadata: {
    fontSize: theme.typography.sizes.xs,
    marginTop: theme.spacing.xs / 2,
    fontWeight: theme.typography.weights.light,
    opacity: 0.6,
    fontFamily: 'monospace',
  },

  userMetadata: {
    color: theme.colors.chat.userText,
    textAlign: 'right',
  },

  assistantMetadata: {
    color: theme.colors.text.tertiary,
    textAlign: 'left',
  },

  statusIndicator: {
    marginLeft: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },

  statusIcon: {
    fontSize: theme.typography.sizes.sm,
    opacity: 0.6,
  },
});

// Export additional utility components
export const MessageBubbleGroup: React.FC<{
  messages: Message[];
  showTimestamps?: boolean;
  showMetadata?: boolean;
  onMessagePress?: (message: Message) => void;
  testID?: string;
}> = ({ 
  messages, 
  showTimestamps = true, 
  showMetadata = false, 
  onMessagePress,
  testID 
}) => {
  if (messages.length === 0) return null;

  return (
    <View 
      testID={testID}
      accessible={true}
      accessibilityRole="list"
      accessibilityLabel={`Message group with ${messages.length} messages`}
    >
      {messages.map((message, index) => {
        const isConsecutive = index > 0 && 
          messages[index - 1].role === message.role &&
          (message.timestamp.getTime() - messages[index - 1].timestamp.getTime()) < 60000; // Within 1 minute

        return (
          <MessageBubble
            key={message.id}
            message={message}
            showTimestamp={showTimestamps}
            showMetadata={showMetadata}
            isConsecutive={isConsecutive}
            onPress={() => onMessagePress?.(message)}
            testID={`${testID}-message-${index}`}
          />
        );
      })}
    </View>
  );
};

// Typing indicator component for when assistant is generating
export const TypingBubble: React.FC<{
  testID?: string;
}> = ({ testID }) => {
  return (
    <View style={[styles.container, styles.assistantContainer]}>
      <View style={[styles.bubble, styles.assistantBubble, allStyles.typingBubble]}>
        <View 
          style={allStyles.typingIndicator}
          accessible={true}
          accessibilityLabel="Assistant is typing"
          accessibilityRole="progressbar"
        >
          <View style={[allStyles.typingDot, allStyles.typingDot1]} />
          <View style={[allStyles.typingDot, allStyles.typingDot2]} />
          <View style={[allStyles.typingDot, allStyles.typingDot3]} />
        </View>
      </View>
      <View style={styles.statusIndicator}>
        <Text style={styles.statusIcon}>🤖</Text>
      </View>
    </View>
  );
};

// Additional styles for typing indicator
const typingStyles = StyleSheet.create({
  typingBubble: {
    paddingVertical: theme.spacing.md,
  },

  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },

  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.text.tertiary,
    marginHorizontal: 2,
    opacity: 0.4,
  },

  typingDot1: {
    // Animation would be added here in a real implementation
  },

  typingDot2: {
    // Animation would be added here in a real implementation
  },

  typingDot3: {
    // Animation would be added here in a real implementation
  },
});

// Merge typing styles with main styles
const allStyles = { ...styles, ...typingStyles };

// Error message bubble for failed responses
export const ErrorBubble: React.FC<{
  error: string;
  onRetry?: () => void;
  testID?: string;
}> = ({ error, onRetry, testID }) => {
  return (
    <View style={[styles.container, styles.assistantContainer]}>
      <View style={[styles.bubble, errorStyles.errorBubble]}>
        <Text 
          style={errorStyles.errorText}
          accessible={true}
          accessibilityRole="alert"
          accessibilityLabel={`Error: ${error}`}
        >
          ⚠️ {error}
        </Text>
        {onRetry && (
          <Text 
            style={errorStyles.retryText}
            onPress={onRetry}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Tap to retry"
            accessibilityHint="Double tap to retry generating response"
          >
            Tap to retry
          </Text>
        )}
      </View>
    </View>
  );
};

// Error bubble styles
const errorStyles = StyleSheet.create({
  errorBubble: {
    backgroundColor: '#FFE6E6',
    borderColor: '#FFB3B3',
    borderWidth: 1,
  },

  errorText: {
    color: '#D32F2F',
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  retryText: {
    color: theme.colors.primary,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    marginTop: theme.spacing.xs,
    textDecorationLine: 'underline',
  },
});

// Keep error styles separate to avoid conflicts
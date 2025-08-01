import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Alert,
} from 'react-native';
import { MessageBubble, MessageBubbleGroup } from './MessageBubble';
import { InputArea } from './InputArea';
import { TypingIndicator } from './TypingIndicator';
import { Message, createMessage } from '../types';
import { theme } from '../styles/theme';
import { gemmaService } from '../services/GemmaService';
import { performanceService } from '../services/PerformanceService';
import { generateResponseSafely } from '../utils/inferenceUtils';

export interface ChatInterfaceProps {
  initialMessages?: Message[];
  messages?: Message[];
  onSendMessage?: (message: string) => void;
  onMessageSent?: (message: Message) => void;
  onResponseReceived?: (message: Message) => void;
  onError?: (error: string) => void;
  disabled?: boolean;
  showPerformanceMetadata?: boolean;
  maxMessages?: number;
  testID?: string;
  isLoading?: boolean;
  error?: string | null;
  persona?: any;
  niche?: any;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  initialMessages = [],
  messages: externalMessages,
  onSendMessage,
  onMessageSent,
  onResponseReceived,
  onError,
  disabled = false,
  showPerformanceMetadata = false,
  maxMessages = 1000,
  testID,
  isLoading = false,
  error = null,
  persona,
  niche,
}) => {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentError, setCurrentError] = useState<string | null>(null);

  // Use external messages if provided
  const displayMessages = externalMessages || messages;
  const displayIsLoading = isLoading || isGenerating;
  const displayError = error || currentError;
  const flatListRef = useRef<FlatList>(null);
  const [screenData, setScreenData] = useState(Dimensions.get('window'));

  // Handle screen dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData(window);
    });

    return () => subscription?.remove();
  }, []);

  // Auto-scroll to bottom when new messages are added
  const scrollToBottom = useCallback((animated: boolean = true) => {
    if (flatListRef.current && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated });
      }, 100);
    }
  }, [messages.length]);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Handle sending a message
  const handleSendMessage = useCallback(async (messageText: string) => {
    if (disabled || isGenerating || !messageText.trim()) {
      return;
    }

    // Clear any previous errors
    setCurrentError(null);

    // Create user message
    const userMessage = createMessage('user', messageText.trim());
    
    // Add user message to chat
    setMessages(prev => {
      const newMessages = [...prev, userMessage];
      // Limit message history
      return newMessages.length > maxMessages 
        ? newMessages.slice(-maxMessages) 
        : newMessages;
    });

    // Notify parent component
    onMessageSent?.(userMessage);

    // Start generating response
    setIsGenerating(true);

    try {
      // Check if model is loaded
      if (!gemmaService.isModelLoaded()) {
        throw new Error('No AI model is currently loaded. Please load a model first.');
      }

      // Generate response using the conversation context
      const conversationHistory = [...messages, userMessage];
      const result = await generateResponseSafely(messageText);

      if (result.success && result.response) {
        // Create assistant message with metadata
        const assistantMessage = createMessage('assistant', result.response, {
          responseTime: result.responseTime,
          tokens: result.tokenCount,
          modelUsed: gemmaService.getCurrentModelId() || 'unknown',
        });

        // Add assistant message to chat
        setMessages(prev => {
          const newMessages = [...prev, assistantMessage];
          return newMessages.length > maxMessages 
            ? newMessages.slice(-maxMessages) 
            : newMessages;
        });

        // Notify parent component
        onResponseReceived?.(assistantMessage);

      } else {
        // Handle generation failure
        const errorMessage = result.error || 'Failed to generate response';
        setCurrentError(errorMessage);
        onError?.(errorMessage);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      setCurrentError(errorMessage);
      onError?.(errorMessage);
      
      // Show user-friendly error alert
      Alert.alert(
        'Response Generation Failed',
        errorMessage,
        [
          { text: 'OK', style: 'default' },
          { 
            text: 'Retry', 
            style: 'default',
            onPress: () => handleSendMessage(messageText)
          }
        ]
      );
    } finally {
      setIsGenerating(false);
    }
  }, [disabled, isGenerating, messages, maxMessages, onMessageSent, onResponseReceived, onError]);

  // Handle message press (for showing details, copying, etc.)
  const handleMessagePress = useCallback((message: Message) => {
    // Could show message details, copy options, etc.
    console.log('Message pressed:', message.id);
  }, []);

  // Handle retry for failed responses
  const handleRetryLastMessage = useCallback(() => {
    if (messages.length === 0) return;

    // Find the last user message
    const lastUserMessage = [...messages].reverse().find(msg => msg.role === 'user');
    if (lastUserMessage) {
      handleSendMessage(lastUserMessage.content);
    }
  }, [messages, handleSendMessage]);

  // Render individual message item
  const renderMessageItem = useCallback(({ item, index }: { item: Message; index: number }) => {
    const previousMessage = index > 0 ? messages[index - 1] : null;
    const isConsecutive = !!(previousMessage && 
      previousMessage.role === item.role &&
      (item.timestamp.getTime() - previousMessage.timestamp.getTime()) < 60000); // Within 1 minute

    return (
      <MessageBubble
        message={item}
        showTimestamp={true}
        showMetadata={showPerformanceMetadata}
        isConsecutive={isConsecutive}
        onPress={() => handleMessagePress(item)}
        testID={`${testID}-message-${index}`}
      />
    );
  }, [messages, showPerformanceMetadata, handleMessagePress, testID]);

  // Get item key for FlatList
  const getItemKey = useCallback((item: Message) => item.id, []);

  // Render typing indicator
  const renderTypingIndicator = () => {
    if (!isGenerating) return null;

    return (
      <View style={styles.typingContainer}>
        <TypingIndicator
          isVisible={true}
          message="Assistant is thinking..."
          showAvatar={true}
          animationSpeed="normal"
          testID={`${testID}-typing`}
        />
      </View>
    );
  };

  // Render error message
  const renderError = () => {
    if (!currentError) return null;

    return (
      <View style={styles.errorContainer}>
        <MessageBubble
          message={createMessage('assistant', `⚠️ ${currentError}`)}
          showTimestamp={false}
          showMetadata={false}
        />
      </View>
    );
  };

  // Calculate content container style for FlatList
  const getContentContainerStyle = () => ({
    flexGrow: 1,
    paddingVertical: theme.spacing.sm,
    minHeight: screenData.height * 0.6, // Ensure minimum height for proper scrolling
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      testID={testID}
    >
      {/* Messages List */}
      <FlatList
        ref={flatListRef}
        style={styles.messagesList}
        contentContainerStyle={getContentContainerStyle()}
        data={messages}
        renderItem={renderMessageItem}
        keyExtractor={getItemKey}
        showsVerticalScrollIndicator={false}
        maintainVisibleContentPosition={{
          minIndexForVisible: 0,
          autoscrollToTopThreshold: 100,
        }}
        onContentSizeChange={() => scrollToBottom(false)}
        onLayout={() => scrollToBottom(false)}
        accessible={true}
        accessibilityLabel={`Chat conversation with ${messages.length} messages`}
        accessibilityRole="list"
        testID={`${testID}-messages-list`}
      />

      {/* Typing Indicator */}
      {renderTypingIndicator()}

      {/* Error Message */}
      {renderError()}

      {/* Input Area */}
      <InputArea
        onSendMessage={handleSendMessage}
        disabled={disabled || isGenerating}
        placeholder={isGenerating ? 'Assistant is responding...' : 'Type your message...'}
        maxLength={2000}
        multiline={true}
        showCharacterCount={false}
        testID={`${testID}-input`}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  messagesList: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
  },

  typingContainer: {
    backgroundColor: theme.colors.background.secondary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },

  errorContainer: {
    backgroundColor: theme.colors.background.secondary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },
});

// Enhanced ChatInterface with additional features
export interface EnhancedChatInterfaceProps extends ChatInterfaceProps {
  showWelcomeMessage?: boolean;
  welcomeMessage?: string;
  showSuggestions?: boolean;
  suggestions?: string[];
  onSuggestionPress?: (suggestion: string) => void;
  showPerformanceStats?: boolean;
  onClearChat?: () => void;
  onExportChat?: () => void;
}

export const EnhancedChatInterface: React.FC<EnhancedChatInterfaceProps> = ({
  showWelcomeMessage = true,
  welcomeMessage = 'Hello! I\'m your AI assistant. How can I help you today?',
  showSuggestions = false,
  suggestions = [],
  onSuggestionPress,
  showPerformanceStats = false,
  onClearChat,
  onExportChat,
  initialMessages = [],
  ...chatProps
}) => {
  // Add welcome message if enabled and no initial messages
  const messagesWithWelcome = React.useMemo(() => {
    if (showWelcomeMessage && initialMessages.length === 0) {
      return [createMessage('assistant', welcomeMessage)];
    }
    return initialMessages;
  }, [showWelcomeMessage, welcomeMessage, initialMessages]);

  const handleSuggestionPress = useCallback((suggestion: string) => {
    onSuggestionPress?.(suggestion);
    // Also send the suggestion as a message
    chatProps.onMessageSent?.(createMessage('user', suggestion));
  }, [onSuggestionPress, chatProps.onMessageSent]);

  return (
    <View style={enhancedStyles.container}>
      <ChatInterface
        {...chatProps}
        initialMessages={messagesWithWelcome}
      />
      
      {/* Additional UI elements could be added here */}
      {showPerformanceStats && (
        <View style={enhancedStyles.statsContainer}>
          {/* Performance stats would be rendered here */}
        </View>
      )}
    </View>
  );
};

const enhancedStyles = StyleSheet.create({
  container: {
    flex: 1,
  },

  statsContainer: {
    backgroundColor: theme.colors.background.tertiary,
    padding: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.background.tertiary,
  },
});

// Compact ChatInterface for smaller screens or embedded use
export const CompactChatInterface: React.FC<ChatInterfaceProps> = (props) => {
  return (
    <View style={compactStyles.container}>
      <ChatInterface
        {...props}
        showPerformanceMetadata={false}
        maxMessages={50} // Limit messages for performance
      />
    </View>
  );
};

const compactStyles = StyleSheet.create({
  container: {
    flex: 1,
    maxHeight: 400, // Limit height for compact use
  },
});

// Chat utilities
export const chatUtils = {
  // Create a new conversation
  createNewConversation: (): Message[] => {
    return [
      createMessage('assistant', 'Hello! I\'m ready to help you. What would you like to know?')
    ];
  },

  // Filter messages by type
  filterMessagesByRole: (messages: Message[], role: 'user' | 'assistant'): Message[] => {
    return messages.filter(message => message.role === role);
  },

  // Get conversation statistics
  getConversationStats: (messages: Message[]) => {
    const userMessages = messages.filter(m => m.role === 'user');
    const assistantMessages = messages.filter(m => m.role === 'assistant');
    
    const totalTokens = messages.reduce((sum, message) => {
      return sum + (message.metadata?.tokens || 0);
    }, 0);

    const averageResponseTime = assistantMessages.reduce((sum, message) => {
      return sum + (message.metadata?.responseTime || 0);
    }, 0) / Math.max(assistantMessages.length, 1);

    return {
      totalMessages: messages.length,
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      totalTokens,
      averageResponseTime,
      conversationDuration: messages.length > 0 
        ? messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()
        : 0,
    };
  },

  // Export conversation to text
  exportToText: (messages: Message[]): string => {
    let text = `Chat Conversation Export\n`;
    text += `Generated: ${new Date().toISOString()}\n`;
    text += `Total Messages: ${messages.length}\n\n`;
    text += '=' .repeat(50) + '\n\n';

    messages.forEach((message, index) => {
      const role = message.role === 'user' ? 'You' : 'Assistant';
      const timestamp = message.timestamp.toLocaleString();
      
      text += `[${timestamp}] ${role}:\n`;
      text += `${message.content}\n`;
      
      if (message.metadata) {
        const metadata = [];
        if (message.metadata.responseTime) {
          metadata.push(`${message.metadata.responseTime}ms`);
        }
        if (message.metadata.tokens) {
          metadata.push(`${message.metadata.tokens} tokens`);
        }
        if (message.metadata.modelUsed) {
          metadata.push(message.metadata.modelUsed);
        }
        if (metadata.length > 0) {
          text += `  (${metadata.join(', ')})\n`;
        }
      }
      
      text += '\n';
    });

    return text;
  },

  // Clear conversation with confirmation
  clearConversationWithConfirmation: (onConfirm: () => void) => {
    Alert.alert(
      'Clear Conversation',
      'Are you sure you want to clear all messages? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: onConfirm },
      ]
    );
  },
};
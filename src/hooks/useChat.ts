import { useState, useEffect, useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { Message, Conversation, createMessage, createConversation } from '../types';
import { storageService } from '../services/StorageService';
import { gemmaService } from '../services/GemmaService';
import { performanceService } from '../services/PerformanceService';
import { generateResponseSafely } from '../utils/inferenceUtils';

// Re-export useConversationList for convenience
export { useConversationList } from './useConversationList';
export type { UseConversationListOptions, UseConversationListReturn } from './useConversationList';

export interface UseChatOptions {
  conversationId?: string;
  maxMessages?: number;
  contextWindow?: number;
  autoSave?: boolean;
  onError?: (error: string) => void;
  onMessageSent?: (message: Message) => void;
  onResponseReceived?: (message: Message) => void;
}

export interface UseChatReturn {
  // State
  messages: Message[];
  conversation: Conversation | null;
  isGenerating: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  sendMessage: (content: string) => Promise<void>;
  clearMessages: () => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  editMessage: (messageId: string, newContent: string) => Promise<void>;
  regenerateResponse: (messageId?: string) => Promise<void>;
  
  // Conversation management
  saveConversation: () => Promise<void>;
  loadConversation: (conversationId: string) => Promise<void>;
  createNewConversation: (title?: string) => Promise<void>;
  exportConversation: (format: 'text' | 'json') => Promise<string>;
  
  // Context management
  getContextMessages: () => Message[];
  trimContext: () => void;
  getConversationStats: () => ConversationStats;
}

export interface ConversationStats {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  totalTokens: number;
  averageResponseTime: number;
  conversationDuration: number;
  contextSize: number;
}

export const useChat = (options: UseChatOptions = {}): UseChatReturn => {
  const {
    conversationId,
    maxMessages = 1000,
    contextWindow = 10,
    autoSave = true,
    onError,
    onMessageSent,
    onResponseReceived,
  } = options;

  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Refs for stable references
  const messagesRef = useRef<Message[]>([]);
  const conversationRef = useRef<Conversation | null>(null);

  // Update refs when state changes
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    conversationRef.current = conversation;
  }, [conversation]);

  // Error handling helper
  const handleError = useCallback((errorMessage: string, error?: Error) => {
    console.error('Chat error:', errorMessage, error);
    setError(errorMessage);
    onError?.(errorMessage);
  }, [onError]);

  // Clear error helper
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Get context messages (last N messages for AI context)
  const getContextMessages = useCallback((): Message[] => {
    const contextMessages = messagesRef.current.slice(-contextWindow);
    return contextMessages;
  }, [contextWindow]);

  // Send a message and generate response
  const sendMessage = useCallback(async (content: string): Promise<void> => {
    if (!content.trim() || isGenerating) {
      return;
    }

    clearError();

    try {
      // Create user message
      const userMessage = createMessage('user', content.trim());
      
      // Add user message to state
      setMessages(prev => {
        const newMessages = [...prev, userMessage];
        return newMessages.length > maxMessages 
          ? newMessages.slice(-maxMessages)
          : newMessages;
      });

      // Notify callback
      onMessageSent?.(userMessage);

      // Start generating response
      setIsGenerating(true);

      // Check if model is loaded
      if (!gemmaService.isModelLoaded()) {
        throw new Error('No AI model is currently loaded. Please load a model first.');
      }

      // Get conversation context
      const contextMessages = [...messagesRef.current, userMessage];
      const contextText = contextMessages
        .slice(-contextWindow)
        .map(msg => `${msg.role}: ${msg.content}`)
        .join('\n');

      // Generate response
      const result = await generateResponseSafely(contextText);

      if (result.success && result.response) {
        // Create assistant message with metadata
        const assistantMessage = createMessage('assistant', result.response, {
          responseTime: result.responseTime,
          tokens: result.tokenCount,
          modelUsed: gemmaService.getCurrentModelId() || 'unknown',
        });

        // Add assistant message to state
        setMessages(prev => {
          const newMessages = [...prev, assistantMessage];
          return newMessages.length > maxMessages 
            ? newMessages.slice(-maxMessages)
            : newMessages;
        });

        // Notify callback
        onResponseReceived?.(assistantMessage);

        // Record performance metrics
        if (result.responseTime && result.tokenCount) {
          performanceService.recordInference(result.responseTime, result.tokenCount);
        }

      } else {
        throw new Error(result.error || 'Failed to generate response');
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
      handleError(errorMessage, error instanceof Error ? error : undefined);
      
      // Show user-friendly error alert
      Alert.alert(
        'Response Generation Failed',
        errorMessage,
        [
          { text: 'OK', style: 'default' },
          { 
            text: 'Retry', 
            style: 'default',
            onPress: () => sendMessage(content)
          }
        ]
      );
    } finally {
      setIsGenerating(false);
    }
  }, [isGenerating, maxMessages, contextWindow, onMessageSent, onResponseReceived, handleError, clearError]);

  // Clear all messages
  const clearMessages = useCallback(async (): Promise<void> => {
    try {
      setMessages([]);
      
      if (conversationRef.current) {
        const updatedConversation = {
          ...conversationRef.current,
          messages: [],
          updatedAt: new Date(),
        };
        setConversation(updatedConversation);
        
        if (autoSave) {
          await storageService.saveConversation(updatedConversation);
        }
      }
      
      clearError();
    } catch (error) {
      handleError('Failed to clear messages', error instanceof Error ? error : undefined);
    }
  }, [autoSave, handleError, clearError]);

  // Delete a specific message
  const deleteMessage = useCallback(async (messageId: string): Promise<void> => {
    try {
      const updatedMessages = messagesRef.current.filter(msg => msg.id !== messageId);
      setMessages(updatedMessages);
      
      if (conversationRef.current) {
        const updatedConversation = {
          ...conversationRef.current,
          messages: updatedMessages,
          updatedAt: new Date(),
        };
        setConversation(updatedConversation);
        
        if (autoSave) {
          await storageService.saveConversation(updatedConversation);
        }
      }
      
      clearError();
    } catch (error) {
      handleError('Failed to delete message', error instanceof Error ? error : undefined);
    }
  }, [autoSave, handleError, clearError]);

  // Edit a message
  const editMessage = useCallback(async (messageId: string, newContent: string): Promise<void> => {
    try {
      const updatedMessages = messagesRef.current.map(msg => 
        msg.id === messageId 
          ? { ...msg, content: newContent, timestamp: new Date() }
          : msg
      );
      setMessages(updatedMessages);
      
      if (conversationRef.current) {
        const updatedConversation = {
          ...conversationRef.current,
          messages: updatedMessages,
          updatedAt: new Date(),
        };
        setConversation(updatedConversation);
        
        if (autoSave) {
          await storageService.saveConversation(updatedConversation);
        }
      }
      
      clearError();
    } catch (error) {
      handleError('Failed to edit message', error instanceof Error ? error : undefined);
    }
  }, [autoSave, handleError, clearError]);

  // Regenerate the last assistant response
  const regenerateResponse = useCallback(async (messageId?: string): Promise<void> => {
    try {
      let targetIndex = -1;
      
      if (messageId) {
        targetIndex = messagesRef.current.findIndex(msg => msg.id === messageId);
      } else {
        // Find the last assistant message
        for (let i = messagesRef.current.length - 1; i >= 0; i--) {
          if (messagesRef.current[i].role === 'assistant') {
            targetIndex = i;
            break;
          }
        }
      }
      
      if (targetIndex === -1) {
        throw new Error('No assistant message found to regenerate');
      }
      
      // Find the user message that prompted this response
      let userMessageIndex = -1;
      for (let i = targetIndex - 1; i >= 0; i--) {
        if (messagesRef.current[i].role === 'user') {
          userMessageIndex = i;
          break;
        }
      }
      
      if (userMessageIndex === -1) {
        throw new Error('No user message found to regenerate response for');
      }
      
      // Remove the assistant message and any messages after it
      const messagesUpToUser = messagesRef.current.slice(0, targetIndex);
      setMessages(messagesUpToUser);
      
      // Regenerate response using the user message
      const userMessage = messagesRef.current[userMessageIndex];
      await sendMessage(userMessage.content);
      
    } catch (error) {
      handleError('Failed to regenerate response', error instanceof Error ? error : undefined);
    }
  }, [sendMessage, handleError]);

  // Save conversation to storage
  const saveConversation = useCallback(async (): Promise<void> => {
    if (!conversationRef.current) {
      return;
    }

    try {
      const updatedConversation = {
        ...conversationRef.current,
        messages: messagesRef.current,
        updatedAt: new Date(),
      };
      
      await storageService.saveConversation(updatedConversation);
      setConversation(updatedConversation);
      clearError();
    } catch (error) {
      handleError('Failed to save conversation', error instanceof Error ? error : undefined);
    }
  }, [handleError, clearError]);

  // Load conversation from storage
  const loadConversation = useCallback(async (conversationId: string): Promise<void> => {
    setIsLoading(true);
    clearError();

    try {
      const loadedConversation = await storageService.loadConversation(conversationId);
      
      if (loadedConversation) {
        setConversation(loadedConversation);
        setMessages(loadedConversation.messages);
      } else {
        throw new Error(`Conversation with ID ${conversationId} not found`);
      }
    } catch (error) {
      handleError('Failed to load conversation', error instanceof Error ? error : undefined);
    } finally {
      setIsLoading(false);
    }
  }, [handleError, clearError]);

  // Create a new conversation
  const createNewConversation = useCallback(async (title?: string): Promise<void> => {
    try {
      const newConversation = createConversation(
        title || 'New Conversation',
        {
          temperature: 0.7,
          topP: 0.9,
          topK: 40,
          maxTokens: 512,
        },
        contextWindow
      );
      setConversation(newConversation);
      setMessages([]);
      clearError();
      
      if (autoSave) {
        await storageService.saveConversation(newConversation);
      }
    } catch (error) {
      handleError('Failed to create new conversation', error instanceof Error ? error : undefined);
    }
  }, [autoSave, handleError, clearError]);

  // Export conversation
  const exportConversation = useCallback(async (format: 'text' | 'json'): Promise<string> => {
    try {
      if (format === 'json') {
        return JSON.stringify({
          conversation: conversationRef.current,
          messages: messagesRef.current,
          exportedAt: new Date().toISOString(),
        }, null, 2);
      } else {
        // Text format
        let text = `Conversation Export\n`;
        text += `Title: ${conversationRef.current?.title || 'Untitled'}\n`;
        text += `Created: ${conversationRef.current?.createdAt.toLocaleString() || 'Unknown'}\n`;
        text += `Messages: ${messagesRef.current.length}\n`;
        text += `Exported: ${new Date().toLocaleString()}\n\n`;
        text += '='.repeat(50) + '\n\n';

        messagesRef.current.forEach((message) => {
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
      }
    } catch (error) {
      handleError('Failed to export conversation', error instanceof Error ? error : undefined);
      return '';
    }
  }, [handleError]);

  // Get conversation statistics
  const getConversationStats = useCallback((): ConversationStats => {
    const userMessages = messagesRef.current.filter(m => m.role === 'user');
    const assistantMessages = messagesRef.current.filter(m => m.role === 'assistant');
    
    const totalTokens = messagesRef.current.reduce((sum, message) => {
      return sum + (message.metadata?.tokens || 0);
    }, 0);

    const averageResponseTime = assistantMessages.reduce((sum, message) => {
      return sum + (message.metadata?.responseTime || 0);
    }, 0) / Math.max(assistantMessages.length, 1);

    const conversationDuration = messagesRef.current.length > 0 
      ? messagesRef.current[messagesRef.current.length - 1].timestamp.getTime() - messagesRef.current[0].timestamp.getTime()
      : 0;

    const contextSize = getContextMessages().length;

    return {
      totalMessages: messagesRef.current.length,
      userMessages: userMessages.length,
      assistantMessages: assistantMessages.length,
      totalTokens,
      averageResponseTime,
      conversationDuration,
      contextSize,
    };
  }, [getContextMessages]);

  // Trim context to maintain performance
  const trimContext = useCallback(() => {
    if (messagesRef.current.length > maxMessages) {
      const trimmedMessages = messagesRef.current.slice(-maxMessages);
      setMessages(trimmedMessages);
      
      // Update conversation if it exists
      if (conversationRef.current) {
        setConversation(prev => prev ? {
          ...prev,
          messages: trimmedMessages,
          updatedAt: new Date(),
        } : null);
      }
    }
  }, [maxMessages]);

  // Load conversation on mount or when conversationId changes
  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    } else {
      createNewConversation();
    }
  }, [conversationId]);

  // Auto-save conversation when messages change
  useEffect(() => {
    if (autoSave && conversation && messages.length > 0) {
      const timeoutId = setTimeout(() => {
        saveConversation();
      }, 1000); // Debounce saves

      return () => clearTimeout(timeoutId);
    }
  }, [messages, conversation, autoSave]);

  return {
    // State
    messages,
    conversation,
    isGenerating,
    isLoading,
    error,
    
    // Actions
    sendMessage,
    clearMessages,
    deleteMessage,
    editMessage,
    regenerateResponse,
    
    // Conversation management
    saveConversation,
    loadConversation,
    createNewConversation,
    exportConversation,
    
    // Context management
    getContextMessages,
    trimContext,
    getConversationStats,
  };
};
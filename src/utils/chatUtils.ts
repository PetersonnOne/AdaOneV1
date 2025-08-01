// Chat management utility functions
import { Message, Conversation, createMessage, createConversation } from '../types';
import { storageService } from '../services/StorageService';

// Chat state management
export interface ChatState {
  messages: Message[];
  isGenerating: boolean;
  error: string | null;
  conversationId: string | null;
}

export const createInitialChatState = (conversationId?: string): ChatState => ({
  messages: [],
  isGenerating: false,
  error: null,
  conversationId: conversationId || null,
});

// Message management utilities
export const addMessageToChat = (
  currentMessages: Message[],
  newMessage: Message,
  maxMessages: number = 1000
): Message[] => {
  const updatedMessages = [...currentMessages, newMessage];
  return updatedMessages.length > maxMessages 
    ? updatedMessages.slice(-maxMessages)
    : updatedMessages;
};

export const removeMessageFromChat = (
  currentMessages: Message[],
  messageId: string
): Message[] => {
  return currentMessages.filter(message => message.id !== messageId);
};

export const updateMessageInChat = (
  currentMessages: Message[],
  messageId: string,
  updates: Partial<Message>
): Message[] => {
  return currentMessages.map(message =>
    message.id === messageId ? { ...message, ...updates } : message
  );
};

// Conversation utilities
export const createWelcomeMessage = (modelName?: string): Message => {
  const greeting = modelName 
    ? `Hello! I'm your AI assistant powered by ${modelName}. How can I help you today?`
    : 'Hello! I\'m your AI assistant. How can I help you today?';
  
  return createMessage('assistant', greeting);
};

export const createErrorMessage = (error: string): Message => {
  return createMessage('assistant', `⚠️ ${error}`);
};

export const createSystemMessage = (content: string): Message => {
  return {
    ...createMessage('assistant', content),
    metadata: {
      ...createMessage('assistant', content).metadata,
      isSystemMessage: true,
    },
  };
};

// Chat export utilities
export const exportChatToText = (messages: Message[], title?: string): string => {
  let text = `${title || 'Chat Conversation'}\n`;
  text += `Exported: ${new Date().toLocaleString()}\n`;
  text += `Messages: ${messages.length}\n\n`;
  text += '='.repeat(50) + '\n\n';

  messages.forEach((message) => {
    const role = message.role === 'user' ? 'You' : 'Assistant';
    const timestamp = message.timestamp.toLocaleString();
    
    text += `[${timestamp}] ${role}:\n`;
    text += `${message.content}\n`;
    
    if (message.metadata && !message.metadata.isSystemMessage) {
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
};

export const exportChatToJSON = (messages: Message[], metadata?: any): string => {
  const exportData = {
    exportDate: new Date().toISOString(),
    messageCount: messages.length,
    metadata: metadata || {},
    messages: messages.map(message => ({
      id: message.id,
      role: message.role,
      content: message.content,
      timestamp: message.timestamp.toISOString(),
      metadata: message.metadata,
    })),
  };

  return JSON.stringify(exportData, null, 2);
};

// Chat statistics
export interface ChatStatistics {
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  totalTokens: number;
  averageResponseTime: number;
  conversationDuration: number;
  messagesPerHour: number;
  averageMessageLength: number;
}

export const calculateChatStatistics = (messages: Message[]): ChatStatistics => {
  const userMessages = messages.filter(m => m.role === 'user');
  const assistantMessages = messages.filter(m => m.role === 'assistant');
  
  const totalTokens = messages.reduce((sum, message) => {
    return sum + (message.metadata?.tokens || 0);
  }, 0);

  const totalResponseTime = assistantMessages.reduce((sum, message) => {
    return sum + (message.metadata?.responseTime || 0);
  }, 0);

  const averageResponseTime = assistantMessages.length > 0 
    ? totalResponseTime / assistantMessages.length 
    : 0;

  const conversationDuration = messages.length > 0 
    ? messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()
    : 0;

  const messagesPerHour = conversationDuration > 0 
    ? (messages.length / conversationDuration) * (1000 * 60 * 60)
    : 0;

  const totalCharacters = messages.reduce((sum, message) => sum + message.content.length, 0);
  const averageMessageLength = messages.length > 0 ? totalCharacters / messages.length : 0;

  return {
    totalMessages: messages.length,
    userMessages: userMessages.length,
    assistantMessages: assistantMessages.length,
    totalTokens,
    averageResponseTime,
    conversationDuration,
    messagesPerHour,
    averageMessageLength,
  };
};

// Chat search and filtering
export const searchMessages = (
  messages: Message[],
  query: string,
  options: {
    caseSensitive?: boolean;
    role?: 'user' | 'assistant';
    dateRange?: { start: Date; end: Date };
  } = {}
): Message[] => {
  const { caseSensitive = false, role, dateRange } = options;
  const searchQuery = caseSensitive ? query : query.toLowerCase();

  return messages.filter(message => {
    // Role filter
    if (role && message.role !== role) {
      return false;
    }

    // Date range filter
    if (dateRange) {
      const messageTime = message.timestamp.getTime();
      if (messageTime < dateRange.start.getTime() || messageTime > dateRange.end.getTime()) {
        return false;
      }
    }

    // Content search
    const content = caseSensitive ? message.content : message.content.toLowerCase();
    return content.includes(searchQuery);
  });
};

export const filterMessagesByRole = (messages: Message[], role: 'user' | 'assistant'): Message[] => {
  return messages.filter(message => message.role === role);
};

export const filterMessagesByDateRange = (
  messages: Message[],
  startDate: Date,
  endDate: Date
): Message[] => {
  return messages.filter(message => {
    const messageTime = message.timestamp.getTime();
    return messageTime >= startDate.getTime() && messageTime <= endDate.getTime();
  });
};

// Chat persistence utilities
export const saveChatToStorage = async (
  messages: Message[],
  conversationId?: string,
  title?: string
): Promise<string> => {
  try {
    let conversation: Conversation;

    if (conversationId) {
      // Update existing conversation
      const existing = await storageService.loadConversation(conversationId);
      if (existing) {
        conversation = {
          ...existing,
          messages,
          updatedAt: new Date(),
        };
      } else {
        throw new Error('Conversation not found');
      }
    } else {
      // Create new conversation
      const conversationTitle = title || generateChatTitle(messages);
      conversation = createConversation(conversationTitle, {});
      conversation.messages = messages;
    }

    await storageService.saveConversation(conversation);
    return conversation.id;
  } catch (error) {
    console.error('Failed to save chat to storage:', error);
    throw error;
  }
};

export const loadChatFromStorage = async (conversationId: string): Promise<Message[]> => {
  try {
    const conversation = await storageService.loadConversation(conversationId);
    return conversation ? conversation.messages : [];
  } catch (error) {
    console.error('Failed to load chat from storage:', error);
    return [];
  }
};

export const deleteChatFromStorage = async (conversationId: string): Promise<void> => {
  try {
    await storageService.deleteConversation(conversationId);
  } catch (error) {
    console.error('Failed to delete chat from storage:', error);
    throw error;
  }
};

// Chat title generation
export const generateChatTitle = (messages: Message[]): string => {
  if (messages.length === 0) {
    return 'New Conversation';
  }

  // Find the first user message
  const firstUserMessage = messages.find(m => m.role === 'user');
  if (!firstUserMessage) {
    return 'New Conversation';
  }

  // Generate title from first user message
  const content = firstUserMessage.content.trim();
  if (content.length <= 50) {
    return content;
  }

  // Truncate and add ellipsis
  return content.substring(0, 47) + '...';
};

// Chat validation
export const validateChatMessages = (messages: Message[]): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!Array.isArray(messages)) {
    errors.push('Messages must be an array');
    return { isValid: false, errors, warnings };
  }

  messages.forEach((message, index) => {
    if (!message.id) {
      errors.push(`Message at index ${index} is missing an ID`);
    }

    if (!message.role || !['user', 'assistant'].includes(message.role)) {
      errors.push(`Message at index ${index} has invalid role: ${message.role}`);
    }

    if (typeof message.content !== 'string') {
      errors.push(`Message at index ${index} has invalid content type`);
    }

    if (!message.timestamp || !(message.timestamp instanceof Date)) {
      errors.push(`Message at index ${index} has invalid timestamp`);
    }

    // Warnings
    if (message.content.length === 0) {
      warnings.push(`Message at index ${index} has empty content`);
    }

    if (message.content.length > 10000) {
      warnings.push(`Message at index ${index} has very long content (${message.content.length} characters)`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

// Chat optimization
export const optimizeChatForPerformance = (
  messages: Message[],
  maxMessages: number = 1000
): Message[] => {
  if (messages.length <= maxMessages) {
    return messages;
  }

  // Keep the most recent messages
  return messages.slice(-maxMessages);
};

export const compressChatHistory = (messages: Message[]): Message[] => {
  // Remove duplicate consecutive messages (shouldn't happen but just in case)
  const compressed: Message[] = [];
  
  for (let i = 0; i < messages.length; i++) {
    const current = messages[i];
    const previous = compressed[compressed.length - 1];
    
    if (!previous || 
        previous.role !== current.role || 
        previous.content !== current.content ||
        Math.abs(current.timestamp.getTime() - previous.timestamp.getTime()) > 1000) {
      compressed.push(current);
    }
  }
  
  return compressed;
};

// Export all utilities
export const chatUtilities = {
  // State management
  createInitialChatState,
  addMessageToChat,
  removeMessageFromChat,
  updateMessageInChat,
  
  // Message creation
  createWelcomeMessage,
  createErrorMessage,
  createSystemMessage,
  
  // Export
  exportChatToText,
  exportChatToJSON,
  
  // Statistics
  calculateChatStatistics,
  
  // Search and filtering
  searchMessages,
  filterMessagesByRole,
  filterMessagesByDateRange,
  
  // Persistence
  saveChatToStorage,
  loadChatFromStorage,
  deleteChatFromStorage,
  
  // Utilities
  generateChatTitle,
  validateChatMessages,
  optimizeChatForPerformance,
  compressChatHistory,
};
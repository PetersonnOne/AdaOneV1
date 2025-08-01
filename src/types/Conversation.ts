import { Message } from './Message';

// Conversation data model for managing chat sessions
export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
  modelConfiguration: InferenceOptions;
  contextWindow: number;
}

export interface InferenceOptions {
  temperature?: number;
  topP?: number;
  topK?: number;
  maxTokens?: number;
}

// Context management for conversation history
export interface ConversationContext {
  messageHistory: Message[];
  contextWindow: number; // Minimum 10 messages as per requirements
  contextTokens: number;
  lastAccessTime: Date;
}

// Conversation validation function
export const validateConversation = (conversation: any): conversation is Conversation => {
  return (
    typeof conversation === 'object' &&
    typeof conversation.id === 'string' &&
    typeof conversation.title === 'string' &&
    Array.isArray(conversation.messages) &&
    conversation.createdAt instanceof Date &&
    conversation.updatedAt instanceof Date &&
    typeof conversation.modelConfiguration === 'object' &&
    typeof conversation.contextWindow === 'number'
  );
};

// Helper function to create a new conversation
export const createConversation = (
  title: string,
  modelConfiguration: InferenceOptions,
  contextWindow: number = 10
): Conversation => ({
  id: `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  title,
  messages: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  modelConfiguration,
  contextWindow,
});

// Context management helper functions
export const createConversationContext = (
  messages: Message[],
  contextWindow: number = 10
): ConversationContext => ({
  messageHistory: messages.slice(-contextWindow),
  contextWindow,
  contextTokens: calculateContextTokens(messages.slice(-contextWindow)),
  lastAccessTime: new Date(),
});

// Helper function to calculate approximate token count
const calculateContextTokens = (messages: Message[]): number => {
  // Rough estimation: 1 token ≈ 4 characters
  return messages.reduce((total, message) => {
    return total + Math.ceil(message.content.length / 4);
  }, 0);
};

// Helper to check if context is valid
export const isContextValid = (context: ConversationContext): boolean => {
  const now = new Date();
  const timeDiff = now.getTime() - context.lastAccessTime.getTime();
  const maxAge = 30 * 60 * 1000; // 30 minutes
  return timeDiff < maxAge;
};

// Helper to trim context to window size
export const trimContextToWindow = (context: ConversationContext): ConversationContext => ({
  ...context,
  messageHistory: context.messageHistory.slice(-context.contextWindow),
  contextTokens: calculateContextTokens(context.messageHistory.slice(-context.contextWindow)),
  lastAccessTime: new Date(),
});
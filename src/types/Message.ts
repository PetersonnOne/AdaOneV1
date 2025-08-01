// Message data model for chat conversations
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  tokens?: number;
  responseTime?: number;
  modelUsed?: string;
  inferenceOptions?: {
    temperature?: number;
    topP?: number;
    topK?: number;
    maxTokens?: number;
  };
  isSystemMessage?: boolean;
}

// Message validation function
export const validateMessage = (message: any): message is Message => {
  return (
    typeof message === 'object' &&
    typeof message.id === 'string' &&
    (message.role === 'user' || message.role === 'assistant') &&
    typeof message.content === 'string' &&
    message.timestamp instanceof Date
  );
};

// Helper function to create a new message
export const createMessage = (
  role: 'user' | 'assistant',
  content: string,
  metadata?: MessageMetadata
): Message => ({
  id: `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  role,
  content,
  timestamp: new Date(),
  metadata,
});
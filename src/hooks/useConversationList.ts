import { useState, useEffect, useCallback } from 'react';
import { Conversation, createConversation } from '../types';
import { storageService } from '../services/StorageService';

export interface UseConversationListOptions {
  autoLoad?: boolean;
  sortBy?: 'createdAt' | 'updatedAt' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface UseConversationListReturn {
  conversations: Conversation[];
  isLoading: boolean;
  error: string | null;
  
  loadConversations: () => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  duplicateConversation: (conversationId: string) => Promise<Conversation>;
  searchConversations: (query: string) => Conversation[];
  getConversationById: (conversationId: string) => Conversation | undefined;
}

export const useConversationList = (options: UseConversationListOptions = {}): UseConversationListReturn => {
  const {
    autoLoad = true,
    sortBy = 'updatedAt',
    sortOrder = 'desc',
  } = options;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load conversations on mount
  useEffect(() => {
    if (autoLoad) {
      loadConversations();
    }
  }, [autoLoad]);

  // Sort conversations
  const sortConversations = useCallback((conversations: Conversation[]): Conversation[] => {
    return [...conversations].sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'createdAt':
          aValue = a.createdAt.getTime();
          bValue = b.createdAt.getTime();
          break;
        case 'updatedAt':
        default:
          aValue = a.updatedAt.getTime();
          bValue = b.updatedAt.getTime();
          break;
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });
  }, [sortBy, sortOrder]);

  // Load all conversations
  const loadConversations = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const loadedConversations = await storageService.loadAllConversations();
      const sortedConversations = sortConversations(loadedConversations);
      setConversations(sortedConversations);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load conversations';
      setError(errorMessage);
      console.error('Failed to load conversations:', error);
    } finally {
      setIsLoading(false);
    }
  }, [sortConversations]);

  // Delete a conversation
  const deleteConversation = useCallback(async (conversationId: string): Promise<void> => {
    try {
      await storageService.deleteConversation(conversationId);
      setConversations(prev => prev.filter(conv => conv.id !== conversationId));
      setError(null);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete conversation';
      setError(errorMessage);
      console.error('Failed to delete conversation:', error);
    }
  }, []);

  // Duplicate a conversation
  const duplicateConversation = useCallback(async (conversationId: string): Promise<Conversation> => {
    try {
      const originalConversation = conversations.find(conv => conv.id === conversationId);
      if (!originalConversation) {
        throw new Error('Conversation not found');
      }

      const duplicatedConversation = createConversation(
        `${originalConversation.title} (Copy)`,
        originalConversation.modelConfiguration,
        originalConversation.contextWindow
      );
      
      // Copy messages after creation
      duplicatedConversation.messages = originalConversation.messages.map(msg => ({ 
        ...msg, 
        id: `${msg.id}-copy-${Date.now()}` 
      }));

      await storageService.saveConversation(duplicatedConversation);
      
      const updatedConversations = sortConversations([...conversations, duplicatedConversation]);
      setConversations(updatedConversations);
      
      setError(null);
      return duplicatedConversation;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to duplicate conversation';
      setError(errorMessage);
      console.error('Failed to duplicate conversation:', error);
      throw error;
    }
  }, [conversations, sortConversations]);

  // Search conversations
  const searchConversations = useCallback((query: string): Conversation[] => {
    if (!query.trim()) {
      return conversations;
    }

    const lowercaseQuery = query.toLowerCase();
    return conversations.filter(conversation => {
      // Search in title
      if (conversation.title.toLowerCase().includes(lowercaseQuery)) {
        return true;
      }
      
      // Search in message content
      return conversation.messages.some(message => 
        message.content.toLowerCase().includes(lowercaseQuery)
      );
    });
  }, [conversations]);

  // Get conversation by ID
  const getConversationById = useCallback((conversationId: string): Conversation | undefined => {
    return conversations.find(conv => conv.id === conversationId);
  }, [conversations]);

  return {
    conversations,
    isLoading,
    error,
    
    loadConversations,
    deleteConversation,
    duplicateConversation,
    searchConversations,
    getConversationById,
  };
};
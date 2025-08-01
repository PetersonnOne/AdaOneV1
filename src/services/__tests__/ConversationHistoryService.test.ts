import { conversationHistoryService, ConversationFilter, ConversationSortOptions } from '../ConversationHistoryService';
import { storageService } from '../StorageService';
import { Conversation } from '../../types';

// Mock the storage service
jest.mock('../StorageService');
const mockStorageService = storageService as jest.Mocked<typeof storageService>;

describe('ConversationHistoryService', () => {
  const mockConversations: Conversation[] = [
    {
      id: 'conv1',
      title: 'Test Conversation 1',
      messages: [
        { id: 'msg1', role: 'user', content: 'Hello world', timestamp: new Date('2024-01-01') },
        { id: 'msg2', role: 'assistant', content: 'Hi there!', timestamp: new Date('2024-01-01') }
      ],
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      modelConfiguration: { temperature: 0.7 },
      contextWindow: 10
    },
    {
      id: 'conv2',
      title: 'Empty Conversation',
      messages: [],
      createdAt: new Date('2024-01-02'),
      updatedAt: new Date('2024-01-02'),
      modelConfiguration: { temperature: 0.5 },
      contextWindow: 10
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    mockStorageService.loadSettings.mockResolvedValue({});
    mockStorageService.saveSettings.mockResolvedValue();
    mockStorageService.deleteConversation.mockResolvedValue();
    mockStorageService.saveConversation.mockResolvedValue();
    mockStorageService.getStorageUsage.mockResolvedValue(1024 * 1024);
  });

  describe('deleteConversations', () => {
    it('should delete multiple conversations', async () => {
      await conversationHistoryService.deleteConversations(['conv1', 'conv2']);
      
      expect(mockStorageService.deleteConversation).toHaveBeenCalledWith('conv1');
      expect(mockStorageService.deleteConversation).toHaveBeenCalledWith('conv2');
      expect(mockStorageService.deleteConversation).toHaveBeenCalledTimes(2);
    });

    it('should handle deletion errors gracefully', async () => {
      mockStorageService.deleteConversation.mockRejectedValue(new Error('Delete failed'));
      
      await expect(conversationHistoryService.deleteConversations(['conv1']))
        .rejects.toThrow('Failed to delete conversations');
    });
  });

  describe('deleteEmptyConversations', () => {
    it('should delete conversations with no messages', async () => {
      const deletedCount = await conversationHistoryService.deleteEmptyConversations();
      
      expect(deletedCount).toBe(1);
      expect(mockStorageService.deleteConversation).toHaveBeenCalledWith('conv2');
    });
  });

  describe('searchConversations', () => {
    it('should search in conversation titles', async () => {
      const results = await conversationHistoryService.searchConversations('Test');
      
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('conv1');
    });

    it('should search in message content when includeMessages is true', async () => {
      const results = await conversationHistoryService.searchConversations('Hello', { includeMessages: true });
      
      expect(results).toHaveLength(1);
      expect(results[0].id).toBe('conv1');
    });

    it('should return empty array for empty query', async () => {
      const results = await conversationHistoryService.searchConversations('');
      
      expect(results).toHaveLength(0);
    });
  });

  describe('tag management', () => {
    const mockTags = [
      { id: 'tag1', name: 'Important', color: '#ff0000', createdAt: new Date() },
      { id: 'tag2', name: 'Work', color: '#00ff00', createdAt: new Date() }
    ];

    beforeEach(() => {
      mockStorageService.loadSettings.mockResolvedValue({
        conversation_tags: mockTags
      });
    });

    describe('getAllTags', () => {
      it('should return all tags', async () => {
        const tags = await conversationHistoryService.getAllTags();
        
        expect(tags).toHaveLength(2);
        expect(tags[0].name).toBe('Important');
        expect(tags[1].name).toBe('Work');
      });
    });

    describe('createTag', () => {
      it('should create a new tag', async () => {
        const newTag = await conversationHistoryService.createTag('New Tag', '#0000ff');
        
        expect(newTag.name).toBe('New Tag');
        expect(newTag.color).toBe('#0000ff');
        expect(newTag.id).toMatch(/^tag_/);
        expect(mockStorageService.saveSettings).toHaveBeenCalled();
      });

      it('should throw error for duplicate tag names', async () => {
        await expect(conversationHistoryService.createTag('Important', '#0000ff'))
          .rejects.toThrow('Tag with this name already exists');
      });
    });
  });

  describe('storage optimization', () => {
    describe('optimizeStorage', () => {
      it('should optimize storage and return results', async () => {
        const result = await conversationHistoryService.optimizeStorage();
        
        expect(result.totalConversations).toBe(2);
        expect(result.deletedConversations).toBe(1);
        expect(result.optimizationActions).toContain('Deleted 1 empty conversations');
      });
    });

    describe('getStorageStatistics', () => {
      it('should return storage statistics', async () => {
        const stats = await conversationHistoryService.getStorageStatistics();
        
        expect(stats.totalConversations).toBe(2);
        expect(stats.totalMessages).toBe(2);
        expect(stats.totalStorageSize).toBe(1024 * 1024);
      });
    });
  });

  describe('sortConversations', () => {
    it('should sort conversations by title ascending', () => {
      const options: ConversationSortOptions = { field: 'title', order: 'asc' };
      const sorted = conversationHistoryService.sortConversations(mockConversations, options);
      
      expect(sorted[0].title).toBe('Empty Conversation');
      expect(sorted[1].title).toBe('Test Conversation 1');
    });

    it('should sort conversations by message count', () => {
      const options: ConversationSortOptions = { field: 'messageCount', order: 'desc' };
      const sorted = conversationHistoryService.sortConversations(mockConversations, options);
      
      expect(sorted[0].messages.length).toBe(2);
      expect(sorted[1].messages.length).toBe(0);
    });
  });
});
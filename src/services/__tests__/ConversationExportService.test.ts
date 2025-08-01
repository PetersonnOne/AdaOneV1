import { ConversationExportService, conversationExportService } from '../ConversationExportService';
import { storageService } from '../StorageService';
import { Conversation, Message, createConversation, createMessage, ErrorType } from '../../types';

// Mock the StorageService
jest.mock('../StorageService', () => ({
  storageService: {
    loadConversation: jest.fn(),
    loadAllConversations: jest.fn(),
  },
}));

const mockStorageService = storageService as jest.Mocked<typeof storageService>;

describe('ConversationExportService', () => {
  let service: ConversationExportService;
  let mockConversations: Conversation[];

  beforeEach(() => {
    service = ConversationExportService.getInstance();
    jest.clearAllMocks();

    // Create mock conversations
    const message1 = createMessage('user', 'Hello, how are you?');
    const message2 = createMessage('assistant', 'I am doing well, thank you for asking!', {
      tokens: 12,
      responseTime: 150,
      modelUsed: 'gemma-2b',
    });
    const message3 = createMessage('user', 'What can you help me with?');
    const message4 = createMessage('assistant', 'I can help you with various tasks including answering questions, writing, and problem-solving.', {
      tokens: 25,
      responseTime: 200,
      modelUsed: 'gemma-2b',
    });

    const conversation1 = createConversation('Test Conversation 1', { temperature: 0.7 });
    conversation1.messages = [message1, message2];
    conversation1.createdAt = new Date('2023-01-01T10:00:00Z');
    conversation1.updatedAt = new Date('2023-01-01T10:05:00Z');

    const conversation2 = createConversation('Test Conversation 2', { temperature: 0.8 });
    conversation2.messages = [message3, message4];
    conversation2.createdAt = new Date('2023-01-02T14:00:00Z');
    conversation2.updatedAt = new Date('2023-01-02T14:10:00Z');

    mockConversations = [conversation1, conversation2];
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = ConversationExportService.getInstance();
      const instance2 = ConversationExportService.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should export a singleton instance', () => {
      expect(conversationExportService).toBeInstanceOf(ConversationExportService);
      expect(conversationExportService).toBe(ConversationExportService.getInstance());
    });
  });

  describe('getAvailableFormats', () => {
    it('should return all supported export formats', () => {
      const formats = service.getAvailableFormats();
      
      expect(formats).toHaveLength(3);
      expect(formats).toEqual([
        { type: 'text', extension: '.txt', mimeType: 'text/plain' },
        { type: 'json', extension: '.json', mimeType: 'application/json' },
        { type: 'markdown', extension: '.md', mimeType: 'text/markdown' },
      ]);
    });
  });

  describe('exportAllConversations', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    });

    it('should export all conversations in text format', async () => {
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      const result = await service.exportAllConversations(format, true);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toMatch(/conversations_\d{8}\.txt/);
      expect(result.size).toBeGreaterThan(0);
      expect(result.data).toContain('Conversation Export');
      expect(result.data).toContain('Test Conversation 1');
      expect(result.data).toContain('Test Conversation 2');
      expect(result.data).toContain('Hello, how are you?');
      expect(result.data).toContain('I am doing well');
    });

    it('should export all conversations in JSON format', async () => {
      const format = { type: 'json' as const, extension: '.json', mimeType: 'application/json' };
      const result = await service.exportAllConversations(format, true);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toMatch(/conversations_\d{8}\.json/);
      
      const parsedData = JSON.parse(result.data!);
      expect(parsedData.metadata).toBeDefined();
      expect(parsedData.metadata.totalConversations).toBe(2);
      expect(parsedData.conversations).toHaveLength(2);
      expect(parsedData.conversations[0].title).toBe('Test Conversation 1');
      expect(parsedData.conversations[0].messages).toHaveLength(2);
    });

    it('should export all conversations in markdown format', async () => {
      const format = { type: 'markdown' as const, extension: '.md', mimeType: 'text/markdown' };
      const result = await service.exportAllConversations(format, true);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.filename).toMatch(/conversations_\d{8}\.md/);
      expect(result.data).toContain('# Conversation Export');
      expect(result.data).toContain('## Test Conversation 1');
      expect(result.data).toContain('### **You**');
      expect(result.data).toContain('### **Assistant**');
      expect(result.data).toContain('Hello, how are you?');
    });

    it('should exclude metadata when requested', async () => {
      const format = { type: 'json' as const, extension: '.json', mimeType: 'application/json' };
      const result = await service.exportAllConversations(format, false);

      expect(result.success).toBe(true);
      const parsedData = JSON.parse(result.data!);
      expect(parsedData.metadata.includeMetadata).toBe(false);
      expect(parsedData.conversations[0].modelConfiguration).toBeUndefined();
      expect(parsedData.conversations[0].messages[0].metadata).toBeUndefined();
    });

    it('should handle empty conversation list', async () => {
      mockStorageService.loadAllConversations.mockResolvedValue([]);
      
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      const result = await service.exportAllConversations(format, true);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.type).toBe(ErrorType.VALIDATION_ERROR);
      expect(result.error!.userMessage).toContain('No conversations to export');
    });
  });

  describe('exportSingleConversation', () => {
    beforeEach(() => {
      mockStorageService.loadConversation.mockImplementation(async (id: string) => {
        return mockConversations.find(conv => conv.id === id) || null;
      });
    });

    it('should export a single conversation', async () => {
      const conversationId = mockConversations[0].id;
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      
      const result = await service.exportSingleConversation(conversationId, format, true);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data).toContain('Test Conversation 1');
      expect(result.data).not.toContain('Test Conversation 2');
      expect(mockStorageService.loadConversation).toHaveBeenCalledWith(conversationId);
    });

    it('should handle non-existent conversation', async () => {
      mockStorageService.loadConversation.mockResolvedValue(null);
      
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      const result = await service.exportSingleConversation('non-existent', format, true);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.type).toBe(ErrorType.VALIDATION_ERROR);
    });
  });

  describe('exportConversationsByDateRange', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    });

    it('should export conversations within date range', async () => {
      const startDate = new Date('2023-01-01T00:00:00Z');
      const endDate = new Date('2023-01-01T23:59:59Z');
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      
      const result = await service.exportConversationsByDateRange(startDate, endDate, format, true);

      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data).toContain('Test Conversation 1');
      expect(result.data).not.toContain('Test Conversation 2'); // Created on 2023-01-02
    });

    it('should handle empty date range', async () => {
      const startDate = new Date('2023-01-03T00:00:00Z');
      const endDate = new Date('2023-01-03T23:59:59Z');
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      
      const result = await service.exportConversationsByDateRange(startDate, endDate, format, true);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.type).toBe(ErrorType.VALIDATION_ERROR);
    });
  });

  describe('exportConversations with custom options', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
      mockStorageService.loadConversation.mockImplementation(async (id: string) => {
        return mockConversations.find(conv => conv.id === id) || null;
      });
    });

    it('should export specific conversations by IDs', async () => {
      const options = {
        format: { type: 'json' as const, extension: '.json', mimeType: 'application/json' },
        includeMetadata: true,
        includeTimestamps: true,
        conversationIds: [mockConversations[0].id],
      };

      const result = await service.exportConversations(options);

      expect(result.success).toBe(true);
      const parsedData = JSON.parse(result.data!);
      expect(parsedData.conversations).toHaveLength(1);
      expect(parsedData.conversations[0].title).toBe('Test Conversation 1');
    });

    it('should handle unsupported export format', async () => {
      const options = {
        format: { type: 'xml' as any, extension: '.xml', mimeType: 'application/xml' },
        includeMetadata: true,
        includeTimestamps: true,
      };

      const result = await service.exportConversations(options);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      expect(result.error!.type).toBe(ErrorType.VALIDATION_ERROR);
      expect(result.error!.userMessage).toContain('not supported');
    });

    it('should handle storage service errors', async () => {
      mockStorageService.loadAllConversations.mockRejectedValue(new Error('Storage error'));
      
      const options = {
        format: { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' },
        includeMetadata: true,
        includeTimestamps: true,
      };

      const result = await service.exportConversations(options);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Progress tracking', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    });

    it('should notify progress listeners during export', async () => {
      const progressListener = jest.fn();
      const unsubscribe = service.addProgressListener(progressListener);

      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      await service.exportAllConversations(format, true);

      expect(progressListener).toHaveBeenCalledTimes(4); // preparing, start, progress updates, completed
      
      // Check that progress was reported
      const calls = progressListener.mock.calls;
      expect(calls[0][0].status).toBe('preparing');
      expect(calls[calls.length - 1][0].status).toBe('completed');
      expect(calls[calls.length - 1][0].percentage).toBe(100);

      unsubscribe();
    });

    it('should handle progress listener errors gracefully', async () => {
      const errorListener = jest.fn().mockImplementation(() => {
        throw new Error('Listener error');
      });
      const normalListener = jest.fn();

      service.addProgressListener(errorListener);
      service.addProgressListener(normalListener);

      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      
      // Should not throw despite listener error
      await expect(service.exportAllConversations(format, true)).resolves.not.toThrow();
      
      expect(errorListener).toHaveBeenCalled();
      expect(normalListener).toHaveBeenCalled();
    });

    it('should remove progress listeners correctly', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      const unsubscribe1 = service.addProgressListener(listener1);
      const unsubscribe2 = service.addProgressListener(listener2);

      expect((service as any).progressListeners).toHaveLength(2);

      unsubscribe1();
      expect((service as any).progressListeners).toHaveLength(1);
      expect((service as any).progressListeners[0]).toBe(listener2);

      unsubscribe2();
      expect((service as any).progressListeners).toHaveLength(0);
    });
  });

  describe('Text export format', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    });

    it('should include timestamps when requested', async () => {
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      const result = await service.exportAllConversations(format, true);

      expect(result.data).toContain('Created:');
      expect(result.data).toContain('Updated:');
      expect(result.data).toContain('Time:');
    });

    it('should include metadata when requested', async () => {
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };
      const result = await service.exportAllConversations(format, true);

      expect(result.data).toContain('Messages:');
      expect(result.data).toContain('Tokens:');
      expect(result.data).toContain('Response Time:');
    });
  });

  describe('JSON export format', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    });

    it('should produce valid JSON', async () => {
      const format = { type: 'json' as const, extension: '.json', mimeType: 'application/json' };
      const result = await service.exportAllConversations(format, true);

      expect(() => JSON.parse(result.data!)).not.toThrow();
    });

    it('should include proper metadata structure', async () => {
      const format = { type: 'json' as const, extension: '.json', mimeType: 'application/json' };
      const result = await service.exportAllConversations(format, true);

      const parsedData = JSON.parse(result.data!);
      expect(parsedData.metadata).toEqual({
        exportDate: expect.any(String),
        format: 'json',
        version: '1.0.0',
        totalConversations: 2,
        includeMetadata: true,
        includeTimestamps: true,
      });
    });
  });

  describe('Markdown export format', () => {
    beforeEach(() => {
      mockStorageService.loadAllConversations.mockResolvedValue(mockConversations);
    });

    it('should produce valid markdown structure', async () => {
      const format = { type: 'markdown' as const, extension: '.md', mimeType: 'text/markdown' };
      const result = await service.exportAllConversations(format, true);

      expect(result.data).toContain('# Conversation Export');
      expect(result.data).toContain('## Test Conversation 1');
      expect(result.data).toContain('### **You**');
      expect(result.data).toContain('### **Assistant**');
      expect(result.data).toContain('<details>');
      expect(result.data).toContain('</details>');
    });

    it('should handle messages without metadata', async () => {
      // Create conversation with messages without metadata
      const messageWithoutMeta = createMessage('user', 'Simple message');
      const convWithoutMeta = createConversation('Simple Conversation', {});
      convWithoutMeta.messages = [messageWithoutMeta];

      mockStorageService.loadAllConversations.mockResolvedValue([convWithoutMeta]);

      const format = { type: 'markdown' as const, extension: '.md', mimeType: 'text/markdown' };
      const result = await service.exportAllConversations(format, true);

      expect(result.success).toBe(true);
      expect(result.data).toContain('Simple message');
    });
  });
});
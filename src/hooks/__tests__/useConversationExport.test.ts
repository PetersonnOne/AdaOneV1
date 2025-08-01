import { renderHook, act } from '@testing-library/react-native';
import { useConversationExport } from '../useConversationExport';
import { conversationExportService } from '../../services/ConversationExportService';
import { FileUtils } from '../../utils/fileUtils';

// Mock the services and utilities
jest.mock('../../services/ConversationExportService', () => ({
  conversationExportService: {
    addProgressListener: jest.fn(),
    exportAllConversations: jest.fn(),
    exportSingleConversation: jest.fn(),
    exportConversationsByDateRange: jest.fn(),
    exportConversations: jest.fn(),
    getAvailableFormats: jest.fn(),
  },
}));

jest.mock('../../utils/fileUtils', () => ({
  FileUtils: {
    saveAndShareFile: jest.fn(),
    saveToDownloads: jest.fn(),
    formatFileSize: jest.fn(),
    showSaveSuccessAlert: jest.fn(),
    showSaveErrorAlert: jest.fn(),
  },
}));

const mockConversationExportService = conversationExportService as jest.Mocked<typeof conversationExportService>;
const mockFileUtils = FileUtils as jest.Mocked<typeof FileUtils>;

describe('useConversationExport', () => {
  let mockProgressListener: (progress: any) => void;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock progress listener setup
    mockConversationExportService.addProgressListener.mockImplementation((listener) => {
      mockProgressListener = listener;
      return jest.fn(); // Return unsubscribe function
    });

    // Mock available formats
    mockConversationExportService.getAvailableFormats.mockReturnValue([
      { type: 'text', extension: '.txt', mimeType: 'text/plain' },
      { type: 'json', extension: '.json', mimeType: 'application/json' },
      { type: 'markdown', extension: '.md', mimeType: 'text/markdown' },
    ]);

    // Mock file utils
    mockFileUtils.formatFileSize.mockImplementation((bytes) => `${bytes} bytes`);
  });

  describe('Initial state', () => {
    it('should initialize with correct default values', () => {
      const { result } = renderHook(() => useConversationExport());

      expect(result.current.isExporting).toBe(false);
      expect(result.current.progress).toBeNull();
      expect(result.current.lastResult).toBeNull();
    });

    it('should set up progress listener on mount', () => {
      renderHook(() => useConversationExport());

      expect(mockConversationExportService.addProgressListener).toHaveBeenCalledWith(
        expect.any(Function)
      );
    });
  });

  describe('Progress tracking', () => {
    it('should update progress when listener is called', () => {
      const { result } = renderHook(() => useConversationExport());

      const mockProgress = {
        total: 10,
        completed: 5,
        currentItem: 'Test item',
        percentage: 50,
        status: 'exporting' as const,
      };

      act(() => {
        mockProgressListener(mockProgress);
      });

      expect(result.current.progress).toEqual(mockProgress);
      expect(result.current.isExporting).toBe(true);
    });

    it('should set isExporting to false when export completes', () => {
      const { result } = renderHook(() => useConversationExport());

      act(() => {
        mockProgressListener({
          total: 10,
          completed: 10,
          currentItem: 'Completed',
          percentage: 100,
          status: 'completed' as const,
        });
      });

      expect(result.current.isExporting).toBe(false);
    });

    it('should set isExporting to false when export errors', () => {
      const { result } = renderHook(() => useConversationExport());

      act(() => {
        mockProgressListener({
          total: 10,
          completed: 5,
          currentItem: 'Failed',
          percentage: 50,
          status: 'error' as const,
        });
      });

      expect(result.current.isExporting).toBe(false);
    });
  });

  describe('exportAll', () => {
    it('should export all conversations successfully', async () => {
      const mockResult = {
        success: true,
        data: 'exported data',
        filename: 'conversations_20231201.txt',
        size: 1024,
      };

      mockConversationExportService.exportAllConversations.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useConversationExport());
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };

      await act(async () => {
        await result.current.exportAll(format, true);
      });

      expect(mockConversationExportService.exportAllConversations).toHaveBeenCalledWith(format, true);
      expect(result.current.lastResult).toEqual(mockResult);
    });

    it('should handle export failure', async () => {
      const mockResult = {
        success: false,
        filename: '',
        size: 0,
        error: {
          id: 'error-123',
          type: 'validation_error' as any,
          severity: 'medium' as any,
          message: 'No conversations found',
          userMessage: 'No conversations to export',
          timestamp: new Date(),
          recoverable: true,
        },
      };

      mockConversationExportService.exportAllConversations.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useConversationExport());
      const format = { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' };

      await act(async () => {
        await result.current.exportAll(format, true);
      });

      expect(result.current.lastResult).toEqual(mockResult);
    });
  });

  describe('exportSingle', () => {
    it('should export single conversation successfully', async () => {
      const mockResult = {
        success: true,
        data: 'single conversation data',
        filename: 'conversation_20231201.json',
        size: 512,
      };

      mockConversationExportService.exportSingleConversation.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useConversationExport());
      const format = { type: 'json' as const, extension: '.json', mimeType: 'application/json' };

      await act(async () => {
        await result.current.exportSingle('conv-123', format, false);
      });

      expect(mockConversationExportService.exportSingleConversation).toHaveBeenCalledWith(
        'conv-123',
        format,
        false
      );
      expect(result.current.lastResult).toEqual(mockResult);
    });
  });

  describe('exportByDateRange', () => {
    it('should export conversations by date range successfully', async () => {
      const mockResult = {
        success: true,
        data: 'date range data',
        filename: 'conversations_range_20231201.md',
        size: 2048,
      };

      mockConversationExportService.exportConversationsByDateRange.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useConversationExport());
      const format = { type: 'markdown' as const, extension: '.md', mimeType: 'text/markdown' };
      const startDate = new Date('2023-01-01');
      const endDate = new Date('2023-12-31');

      await act(async () => {
        await result.current.exportByDateRange(startDate, endDate, format, true);
      });

      expect(mockConversationExportService.exportConversationsByDateRange).toHaveBeenCalledWith(
        startDate,
        endDate,
        format,
        true
      );
      expect(result.current.lastResult).toEqual(mockResult);
    });
  });

  describe('exportWithOptions', () => {
    it('should export with custom options successfully', async () => {
      const mockResult = {
        success: true,
        data: 'custom options data',
        filename: 'custom_export_20231201.txt',
        size: 1536,
      };

      mockConversationExportService.exportConversations.mockResolvedValue(mockResult);

      const { result } = renderHook(() => useConversationExport());
      const options = {
        format: { type: 'text' as const, extension: '.txt', mimeType: 'text/plain' },
        includeMetadata: false,
        includeTimestamps: true,
        conversationIds: ['conv-1', 'conv-2'],
      };

      await act(async () => {
        await result.current.exportWithOptions(options);
      });

      expect(mockConversationExportService.exportConversations).toHaveBeenCalledWith(options);
      expect(result.current.lastResult).toEqual(mockResult);
    });
  });

  describe('shareLastExport', () => {
    it('should share last export result successfully', async () => {
      const mockResult = {
        success: true,
        data: 'export data to share',
        filename: 'conversations_20231201.txt',
        size: 1024,
      };

      mockFileUtils.saveAndShareFile.mockResolvedValue({
        success: true,
        path: '/path/to/file',
      });

      const { result } = renderHook(() => useConversationExport());

      // Set up last result
      act(() => {
        (result.current as any).setLastResult = jest.fn();
        result.current.lastResult = mockResult;
      });

      await act(async () => {
        await result.current.shareLastExport();
      });

      expect(mockFileUtils.saveAndShareFile).toHaveBeenCalledWith({
        filename: 'conversations_20231201.txt',
        content: 'export data to share',
        mimeType: 'text/plain',
        title: 'Conversation Export',
        message: 'Exported conversations (1024 bytes)',
      });
    });

    it('should handle sharing when no export result exists', async () => {
      const { result } = renderHook(() => useConversationExport());

      await act(async () => {
        await result.current.shareLastExport();
      });

      expect(mockFileUtils.saveAndShareFile).not.toHaveBeenCalled();
    });

    it('should handle sharing failure', async () => {
      const mockResult = {
        success: true,
        data: 'export data',
        filename: 'conversations_20231201.txt',
        size: 1024,
      };

      mockFileUtils.saveAndShareFile.mockResolvedValue({
        success: false,
        error: 'Share failed',
      });

      const { result } = renderHook(() => useConversationExport());
      
      // Manually set lastResult for testing
      result.current.lastResult = mockResult;

      await act(async () => {
        await result.current.shareLastExport();
      });

      expect(mockFileUtils.showSaveErrorAlert).toHaveBeenCalledWith('Share failed');
    });
  });

  describe('saveLastExport', () => {
    it('should save last export result successfully', async () => {
      const mockResult = {
        success: true,
        data: 'export data to save',
        filename: 'conversations_20231201.json',
        size: 2048,
      };

      mockFileUtils.saveToDownloads.mockResolvedValue({
        success: true,
        path: '/downloads/conversations_20231201.json',
      });

      const { result } = renderHook(() => useConversationExport());
      
      // Manually set lastResult for testing
      result.current.lastResult = mockResult;

      await act(async () => {
        await result.current.saveLastExport();
      });

      expect(mockFileUtils.saveToDownloads).toHaveBeenCalledWith(
        'conversations_20231201.json',
        'export data to save'
      );
      expect(mockFileUtils.showSaveSuccessAlert).toHaveBeenCalledWith(
        'conversations_20231201.json',
        '/downloads/conversations_20231201.json'
      );
    });

    it('should handle save failure', async () => {
      const mockResult = {
        success: true,
        data: 'export data',
        filename: 'conversations_20231201.json',
        size: 2048,
      };

      mockFileUtils.saveToDownloads.mockResolvedValue({
        success: false,
        error: 'Save failed',
      });

      const { result } = renderHook(() => useConversationExport());
      
      // Manually set lastResult for testing
      result.current.lastResult = mockResult;

      await act(async () => {
        await result.current.saveLastExport();
      });

      expect(mockFileUtils.showSaveErrorAlert).toHaveBeenCalledWith('Save failed');
    });
  });

  describe('clearLastResult', () => {
    it('should clear last result and progress', () => {
      const { result } = renderHook(() => useConversationExport());

      // Set some initial state
      act(() => {
        mockProgressListener({
          total: 10,
          completed: 5,
          currentItem: 'Test',
          percentage: 50,
          status: 'exporting' as const,
        });
      });

      act(() => {
        result.current.clearLastResult();
      });

      expect(result.current.lastResult).toBeNull();
      expect(result.current.progress).toBeNull();
    });
  });

  describe('getAvailableFormats', () => {
    it('should return available export formats', () => {
      const { result } = renderHook(() => useConversationExport());

      const formats = result.current.getAvailableFormats();

      expect(formats).toEqual([
        { type: 'text', extension: '.txt', mimeType: 'text/plain' },
        { type: 'json', extension: '.json', mimeType: 'application/json' },
        { type: 'markdown', extension: '.md', mimeType: 'text/markdown' },
      ]);
    });
  });

  describe('formatFileSize', () => {
    it('should format file size correctly', () => {
      const { result } = renderHook(() => useConversationExport());

      const formatted = result.current.formatFileSize(1024);

      expect(mockFileUtils.formatFileSize).toHaveBeenCalledWith(1024);
      expect(formatted).toBe('1024 bytes');
    });
  });

  describe('Cleanup', () => {
    it('should unsubscribe from progress listener on unmount', () => {
      const mockUnsubscribe = jest.fn();
      mockConversationExportService.addProgressListener.mockReturnValue(mockUnsubscribe);

      const { unmount } = renderHook(() => useConversationExport());

      unmount();

      expect(mockUnsubscribe).toHaveBeenCalled();
    });
  });
});
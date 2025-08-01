import { useState, useCallback, useRef, useEffect } from 'react';
import { 
  conversationExportService, 
  ExportFormat, 
  ExportOptions, 
  ExportProgress, 
  ExportResult 
} from '../services/ConversationExportService';
import { FileUtils, FileShareOptions } from '../utils/fileUtils';

export interface UseConversationExportResult {
  // State
  isExporting: boolean;
  progress: ExportProgress | null;
  lastResult: ExportResult | null;
  
  // Actions
  exportAll: (format: ExportFormat, includeMetadata?: boolean) => Promise<void>;
  exportSingle: (conversationId: string, format: ExportFormat, includeMetadata?: boolean) => Promise<void>;
  exportByDateRange: (startDate: Date, endDate: Date, format: ExportFormat, includeMetadata?: boolean) => Promise<void>;
  exportWithOptions: (options: ExportOptions) => Promise<void>;
  shareLastExport: () => Promise<void>;
  saveLastExport: () => Promise<void>;
  clearLastResult: () => void;
  
  // Utilities
  getAvailableFormats: () => ExportFormat[];
  formatFileSize: (bytes: number) => string;
}

/**
 * React hook for conversation export functionality
 * Provides easy-to-use interface for exporting conversations in various formats
 */
export const useConversationExport = (): UseConversationExportResult => {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [lastResult, setLastResult] = useState<ExportResult | null>(null);
  
  const progressUnsubscribeRef = useRef<(() => void) | null>(null);

  // Set up progress listener
  useEffect(() => {
    const unsubscribe = conversationExportService.addProgressListener((newProgress) => {
      setProgress(newProgress);
      
      // Update exporting state based on progress status
      if (newProgress.status === 'preparing' || newProgress.status === 'exporting') {
        setIsExporting(true);
      } else {
        setIsExporting(false);
      }
    });

    progressUnsubscribeRef.current = unsubscribe;

    return () => {
      if (progressUnsubscribeRef.current) {
        progressUnsubscribeRef.current();
      }
    };
  }, []);

  /**
   * Export all conversations
   */
  const exportAll = useCallback(async (
    format: ExportFormat, 
    includeMetadata: boolean = true
  ): Promise<void> => {
    try {
      setIsExporting(true);
      setLastResult(null);
      
      const result = await conversationExportService.exportAllConversations(format, includeMetadata);
      setLastResult(result);
      
      if (!result.success && result.error) {
        console.error('Export failed:', result.error);
      }
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  }, []);

  /**
   * Export single conversation
   */
  const exportSingle = useCallback(async (
    conversationId: string,
    format: ExportFormat,
    includeMetadata: boolean = true
  ): Promise<void> => {
    try {
      setIsExporting(true);
      setLastResult(null);
      
      const result = await conversationExportService.exportSingleConversation(
        conversationId, 
        format, 
        includeMetadata
      );
      setLastResult(result);
      
      if (!result.success && result.error) {
        console.error('Export failed:', result.error);
      }
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  }, []);

  /**
   * Export conversations by date range
   */
  const exportByDateRange = useCallback(async (
    startDate: Date,
    endDate: Date,
    format: ExportFormat,
    includeMetadata: boolean = true
  ): Promise<void> => {
    try {
      setIsExporting(true);
      setLastResult(null);
      
      const result = await conversationExportService.exportConversationsByDateRange(
        startDate,
        endDate,
        format,
        includeMetadata
      );
      setLastResult(result);
      
      if (!result.success && result.error) {
        console.error('Export failed:', result.error);
      }
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  }, []);

  /**
   * Export with custom options
   */
  const exportWithOptions = useCallback(async (options: ExportOptions): Promise<void> => {
    try {
      setIsExporting(true);
      setLastResult(null);
      
      const result = await conversationExportService.exportConversations(options);
      setLastResult(result);
      
      if (!result.success && result.error) {
        console.error('Export failed:', result.error);
      }
    } catch (error) {
      console.error('Export error:', error);
    } finally {
      setIsExporting(false);
    }
  }, []);

  /**
   * Share the last export result
   */
  const shareLastExport = useCallback(async (): Promise<void> => {
    if (!lastResult || !lastResult.success || !lastResult.data) {
      console.warn('No export result to share');
      return;
    }

    try {
      const shareOptions: FileShareOptions = {
        filename: lastResult.filename,
        content: lastResult.data,
        mimeType: getFormatMimeType(lastResult.filename),
        title: 'Conversation Export',
        message: `Exported conversations (${FileUtils.formatFileSize(lastResult.size)})`,
      };

      const result = await FileUtils.saveAndShareFile(shareOptions);
      
      if (result.success) {
        console.log('Export shared successfully');
      } else {
        FileUtils.showSaveErrorAlert(result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Failed to share export:', error);
      FileUtils.showSaveErrorAlert(error instanceof Error ? error.message : 'Unknown error');
    }
  }, [lastResult]);

  /**
   * Save the last export result to device storage
   */
  const saveLastExport = useCallback(async (): Promise<void> => {
    if (!lastResult || !lastResult.success || !lastResult.data) {
      console.warn('No export result to save');
      return;
    }

    try {
      const result = await FileUtils.saveToDownloads(lastResult.filename, lastResult.data);
      
      if (result.success && result.path) {
        FileUtils.showSaveSuccessAlert(lastResult.filename, result.path);
      } else {
        FileUtils.showSaveErrorAlert(result.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Failed to save export:', error);
      FileUtils.showSaveErrorAlert(error instanceof Error ? error.message : 'Unknown error');
    }
  }, [lastResult]);

  /**
   * Clear the last export result
   */
  const clearLastResult = useCallback((): void => {
    setLastResult(null);
    setProgress(null);
  }, []);

  /**
   * Get available export formats
   */
  const getAvailableFormats = useCallback((): ExportFormat[] => {
    return conversationExportService.getAvailableFormats();
  }, []);

  /**
   * Format file size for display
   */
  const formatFileSize = useCallback((bytes: number): string => {
    return FileUtils.formatFileSize(bytes);
  }, []);

  return {
    // State
    isExporting,
    progress,
    lastResult,
    
    // Actions
    exportAll,
    exportSingle,
    exportByDateRange,
    exportWithOptions,
    shareLastExport,
    saveLastExport,
    clearLastResult,
    
    // Utilities
    getAvailableFormats,
    formatFileSize,
  };
};

/**
 * Helper function to get MIME type from filename
 */
function getFormatMimeType(filename: string): string {
  const extension = filename.split('.').pop()?.toLowerCase();
  
  switch (extension) {
    case 'txt':
      return 'text/plain';
    case 'json':
      return 'application/json';
    case 'md':
      return 'text/markdown';
    default:
      return 'text/plain';
  }
}
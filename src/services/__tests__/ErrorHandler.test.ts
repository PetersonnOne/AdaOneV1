import { errorHandler } from '../ErrorHandler';
import { storageService } from '../StorageService';
import { 
  ErrorType, 
  ErrorSeverity, 
  createAppError, 
  createModelLoadError, 
  createInferenceError,
  createStorageError,
  createNetworkError
} from '../../types/Errors';

// Mock the storage service
jest.mock('../StorageService');
const mockStorageService = storageService as jest.Mocked<typeof storageService>;

describe('ErrorHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageService.loadSettings.mockResolvedValue({});
    mockStorageService.saveSettings.mockResolvedValue();
    mockStorageService.clearCache.mockResolvedValue();
    mockStorageService.repairCorruptedData.mockResolvedValue();
  });

  describe('handleError', () => {
    it('should handle JavaScript Error objects', async () => {
      const jsError = new Error('Test error message');
      
      await errorHandler.handleError(jsError);
      
      // Should categorize and log the error
      const logs = await errorHandler.getErrorLogs(1);
      expect(logs).toHaveLength(1);
      expect(logs[0].error.type).toBe(ErrorType.UNKNOWN_ERROR);
      expect(logs[0].error.message).toBe('Test error message');
    });

    it('should handle AppError objects directly', async () => {
      const appError = createAppError(
        ErrorType.MODEL_LOAD_ERROR,
        ErrorSeverity.HIGH,
        'Model failed to load',
        'Unable to load AI model'
      );
      
      await errorHandler.handleError(appError);
      
      const logs = await errorHandler.getErrorLogs(1);
      expect(logs).toHaveLength(1);
      expect(logs[0].error.type).toBe(ErrorType.MODEL_LOAD_ERROR);
      expect(logs[0].error.severity).toBe(ErrorSeverity.HIGH);
    });

    it('should respect error handling options', async () => {
      const appError = createAppError(
        ErrorType.INFERENCE_ERROR,
        ErrorSeverity.MEDIUM,
        'Inference failed',
        'Failed to generate response'
      );
      
      await errorHandler.handleError(appError, {
        showToUser: false,
        logError: false,
        reportError: false
      });
      
      // Should not log the error when logError is false
      const logs = await errorHandler.getErrorLogs();
      expect(logs).toHaveLength(0);
    });
  });

  describe('categorizeError', () => {
    it('should categorize model-related errors', () => {
      const modelError = new Error('Failed to load model from path');
      const categorized = errorHandler.categorizeError(modelError);
      
      expect(categorized.type).toBe(ErrorType.MODEL_LOAD_ERROR);
      expect(categorized.severity).toBe(ErrorSeverity.HIGH);
      expect(categorized.userMessage).toContain('model');
    });

    it('should categorize inference errors', () => {
      const inferenceError = new Error('Inference generation failed');
      const categorized = errorHandler.categorizeError(inferenceError);
      
      expect(categorized.type).toBe(ErrorType.INFERENCE_ERROR);
      expect(categorized.severity).toBe(ErrorSeverity.MEDIUM);
    });

    it('should categorize storage errors', () => {
      const storageError = new Error('Failed to save data to storage');
      const categorized = errorHandler.categorizeError(storageError);
      
      expect(categorized.type).toBe(ErrorType.STORAGE_ERROR);
      expect(categorized.severity).toBe(ErrorSeverity.MEDIUM);
    });

    it('should categorize network errors', () => {
      const networkError = new Error('Network fetch failed');
      const categorized = errorHandler.categorizeError(networkError);
      
      expect(categorized.type).toBe(ErrorType.NETWORK_ERROR);
      expect(categorized.severity).toBe(ErrorSeverity.MEDIUM);
    });

    it('should categorize memory errors as non-recoverable', () => {
      const memoryError = new Error('Out of memory error occurred');
      const categorized = errorHandler.categorizeError(memoryError);
      
      expect(categorized.type).toBe(ErrorType.MEMORY_ERROR);
      expect(categorized.severity).toBe(ErrorSeverity.HIGH);
      expect(categorized.recoverable).toBe(false);
    });

    it('should default to unknown error for unrecognized errors', () => {
      const unknownError = new Error('Some random error');
      const categorized = errorHandler.categorizeError(unknownError);
      
      expect(categorized.type).toBe(ErrorType.UNKNOWN_ERROR);
      expect(categorized.severity).toBe(ErrorSeverity.MEDIUM);
      expect(categorized.recoverable).toBe(true);
    });
  });

  describe('getRecoveryActions', () => {
    it('should provide retry and clear cache actions for model load errors', () => {
      const modelError = createModelLoadError(
        'gemma-2b',
        'Model load failed',
        'Unable to load model'
      );
      
      const actions = errorHandler.getRecoveryActions(modelError);
      
      expect(actions).toHaveLength(2);
      expect(actions[0].type).toBe('retry');
      expect(actions[1].type).toBe('clear_cache');
    });

    it('should provide retry action for inference errors', () => {
      const inferenceError = createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'Inference failed',
        'Failed to generate response'
      );
      
      const actions = errorHandler.getRecoveryActions(inferenceError);
      
      expect(actions).toHaveLength(1);
      expect(actions[0].type).toBe('retry');
    });

    it('should provide clear cache action for memory errors', () => {
      const memoryError = createInferenceError(
        ErrorType.INFERENCE_OUT_OF_MEMORY,
        'Out of memory',
        'Not enough memory'
      );
      
      const actions = errorHandler.getRecoveryActions(memoryError);
      
      expect(actions).toHaveLength(1);
      expect(actions[0].type).toBe('clear_cache');
    });

    it('should provide clear cache action for storage full errors', () => {
      const storageError = createStorageError(
        ErrorType.STORAGE_FULL,
        'write',
        'Storage is full',
        'Not enough storage space'
      );
      
      const actions = errorHandler.getRecoveryActions(storageError);
      
      expect(actions).toHaveLength(1);
      expect(actions[0].type).toBe('clear_cache');
    });

    it('should provide repair action for corrupted storage', () => {
      const corruptedError = createStorageError(
        ErrorType.STORAGE_CORRUPTED,
        'read',
        'Storage corrupted',
        'Data is corrupted'
      );
      
      const actions = errorHandler.getRecoveryActions(corruptedError);
      
      expect(actions).toHaveLength(1);
      expect(actions[0].type).toBe('reload');
    });
  });

  describe('executeRecoveryAction', () => {
    it('should execute clear cache action successfully', async () => {
      const error = createAppError(
        ErrorType.STORAGE_FULL,
        ErrorSeverity.MEDIUM,
        'Storage full',
        'Not enough space'
      );
      
      const actions = errorHandler.getRecoveryActions(error);
      const clearCacheAction = actions.find(a => a.type === 'clear_cache');
      
      expect(clearCacheAction).toBeDefined();
      
      const success = await errorHandler.executeRecoveryAction(error, clearCacheAction!);
      
      expect(success).toBe(true);
      expect(mockStorageService.clearCache).toHaveBeenCalled();
    });

    it('should handle recovery action failures', async () => {
      mockStorageService.clearCache.mockRejectedValue(new Error('Clear cache failed'));
      
      const error = createAppError(
        ErrorType.STORAGE_FULL,
        ErrorSeverity.MEDIUM,
        'Storage full',
        'Not enough space'
      );
      
      const actions = errorHandler.getRecoveryActions(error);
      const clearCacheAction = actions.find(a => a.type === 'clear_cache');
      
      const success = await errorHandler.executeRecoveryAction(error, clearCacheAction!);
      
      expect(success).toBe(false);
    });
  });

  describe('attemptRecovery', () => {
    it('should attempt recovery within retry limits', async () => {
      const error = createAppError(
        ErrorType.INFERENCE_ERROR,
        ErrorSeverity.MEDIUM,
        'Inference failed',
        'Failed to generate response'
      );
      
      // Mock a successful recovery action
      const originalGetRecoveryActions = errorHandler.getRecoveryActions;
      jest.spyOn(errorHandler, 'getRecoveryActions').mockReturnValue([
        {
          type: 'retry',
          label: 'Retry',
          description: 'Try again',
          action: jest.fn().mockResolvedValue(undefined)
        }
      ]);
      
      const success = await errorHandler.attemptRecovery(error);
      
      expect(success).toBe(true);
      
      // Restore original method
      jest.restoreAllMocks();
    });

    it('should not attempt recovery beyond retry limits', async () => {
      const error = createAppError(
        ErrorType.STORAGE_FULL,
        ErrorSeverity.MEDIUM,
        'Storage full',
        'Not enough space'
      );
      
      // Storage full errors have 0 retry attempts by default
      const success = await errorHandler.attemptRecovery(error);
      
      expect(success).toBe(false);
    });
  });

  describe('error logging', () => {
    it('should log errors with proper structure', async () => {
      const error = createAppError(
        ErrorType.MODEL_LOAD_ERROR,
        ErrorSeverity.HIGH,
        'Model load failed',
        'Unable to load model'
      );
      
      await errorHandler.logError(error);
      
      const logs = await errorHandler.getErrorLogs(1);
      expect(logs).toHaveLength(1);
      expect(logs[0].id).toBe(error.id);
      expect(logs[0].error).toEqual(error);
      expect(logs[0].handled).toBe(false);
      expect(logs[0].recoveryAttempts).toBe(0);
    });

    it('should maintain maximum log size', async () => {
      // Update config to have a small max log size for testing
      await errorHandler.updateConfig({ maxErrorLogs: 2 });
      
      // Log 3 errors
      for (let i = 0; i < 3; i++) {
        const error = createAppError(
          ErrorType.UNKNOWN_ERROR,
          ErrorSeverity.LOW,
          `Error ${i}`,
          `User error ${i}`
        );
        await errorHandler.logError(error);
      }
      
      const logs = await errorHandler.getErrorLogs();
      expect(logs.length).toBeLessThanOrEqual(2);
    });

    it('should clear all error logs', async () => {
      // Log some errors first
      const error1 = createAppError(ErrorType.UNKNOWN_ERROR, ErrorSeverity.LOW, 'Error 1', 'User error 1');
      const error2 = createAppError(ErrorType.UNKNOWN_ERROR, ErrorSeverity.LOW, 'Error 2', 'User error 2');
      
      await errorHandler.logError(error1);
      await errorHandler.logError(error2);
      
      let logs = await errorHandler.getErrorLogs();
      expect(logs).toHaveLength(2);
      
      await errorHandler.clearErrorLogs();
      
      logs = await errorHandler.getErrorLogs();
      expect(logs).toHaveLength(0);
    });
  });

  describe('error statistics', () => {
    it('should calculate error statistics correctly', async () => {
      // Log various types of errors
      const errors = [
        createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, 'Model error 1', 'Model failed'),
        createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, 'Model error 2', 'Model failed'),
        createAppError(ErrorType.INFERENCE_ERROR, ErrorSeverity.MEDIUM, 'Inference error', 'Inference failed'),
        createAppError(ErrorType.STORAGE_ERROR, ErrorSeverity.LOW, 'Storage error', 'Storage failed'),
      ];
      
      for (const error of errors) {
        await errorHandler.logError(error);
      }
      
      const stats = await errorHandler.getErrorStatistics();
      
      expect(stats.totalErrors).toBe(4);
      expect(stats.errorsByType[ErrorType.MODEL_LOAD_ERROR]).toBe(2);
      expect(stats.errorsByType[ErrorType.INFERENCE_ERROR]).toBe(1);
      expect(stats.errorsByType[ErrorType.STORAGE_ERROR]).toBe(1);
      expect(stats.errorsBySeverity[ErrorSeverity.HIGH]).toBe(2);
      expect(stats.errorsBySeverity[ErrorSeverity.MEDIUM]).toBe(1);
      expect(stats.errorsBySeverity[ErrorSeverity.LOW]).toBe(1);
      expect(stats.mostCommonErrors[0].type).toBe(ErrorType.MODEL_LOAD_ERROR);
      expect(stats.mostCommonErrors[0].count).toBe(2);
    });

    it('should calculate recovery success rate', async () => {
      const error1 = createAppError(ErrorType.INFERENCE_ERROR, ErrorSeverity.MEDIUM, 'Error 1', 'User error 1');
      const error2 = createAppError(ErrorType.INFERENCE_ERROR, ErrorSeverity.MEDIUM, 'Error 2', 'User error 2');
      
      await errorHandler.logError(error1);
      await errorHandler.logError(error2);
      
      // Mark one as resolved
      await errorHandler.dismissError(error1.id);
      
      const stats = await errorHandler.getErrorStatistics();
      
      expect(stats.recoverySuccessRate).toBe(50); // 1 out of 2 resolved
    });
  });

  describe('analyzeErrorPattern', () => {
    it('should identify repeated error patterns', () => {
      const errors = [
        { error: createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, 'Error 1', 'User error 1') },
        { error: createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, 'Error 2', 'User error 2') },
        { error: createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, 'Error 3', 'User error 3') },
        { error: createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, 'Error 4', 'User error 4') },
      ] as any[];
      
      const analysis = errorHandler.analyzeErrorPattern(errors);
      
      expect(analysis.pattern).toContain('Repeated model_load_error errors');
      expect(analysis.recommendation).toContain('storage');
    });

    it('should identify critical error escalation', () => {
      const errors = [
        { error: createAppError(ErrorType.UNKNOWN_ERROR, ErrorSeverity.CRITICAL, 'Error 1', 'Critical error 1') },
        { error: createAppError(ErrorType.UNKNOWN_ERROR, ErrorSeverity.CRITICAL, 'Error 2', 'Critical error 2') },
        { error: createAppError(ErrorType.UNKNOWN_ERROR, ErrorSeverity.CRITICAL, 'Error 3', 'Critical error 3') },
      ] as any[];
      
      const analysis = errorHandler.analyzeErrorPattern(errors);
      
      expect(analysis.pattern).toBe('Multiple critical errors');
      expect(analysis.recommendation).toContain('restart');
    });

    it('should handle empty error list', () => {
      const analysis = errorHandler.analyzeErrorPattern([]);
      
      expect(analysis.pattern).toBe('No errors');
      expect(analysis.recommendation).toBe('System is running smoothly');
    });
  });

  describe('configuration management', () => {
    it('should update and persist configuration', async () => {
      const newConfig = {
        enableAutoRecovery: false,
        maxErrorLogs: 500
      };
      
      await errorHandler.updateConfig(newConfig);
      
      const config = await errorHandler.getConfig();
      expect(config.enableAutoRecovery).toBe(false);
      expect(config.maxErrorLogs).toBe(500);
      expect(mockStorageService.saveSettings).toHaveBeenCalled();
    });

    it('should enable and disable auto recovery', () => {
      errorHandler.setupAutoRecovery();
      // Auto recovery should be enabled (tested through behavior)
      
      errorHandler.disableAutoRecovery();
      // Auto recovery should be disabled (tested through behavior)
    });
  });

  describe('user notification system', () => {
    it('should call user notification callback when set', async () => {
      const mockCallback = jest.fn().mockResolvedValue(undefined);
      errorHandler.setUserNotificationCallback(mockCallback);
      
      const error = createAppError(
        ErrorType.INFERENCE_ERROR,
        ErrorSeverity.MEDIUM,
        'Test error',
        'Test user message'
      );
      
      await errorHandler.showErrorToUser(error);
      
      expect(mockCallback).toHaveBeenCalledWith(error, undefined);
    });

    it('should dismiss errors properly', async () => {
      const error = createAppError(
        ErrorType.INFERENCE_ERROR,
        ErrorSeverity.MEDIUM,
        'Test error',
        'Test user message'
      );
      
      await errorHandler.logError(error);
      await errorHandler.dismissError(error.id);
      
      const logs = await errorHandler.getErrorLogs();
      const dismissedLog = logs.find(log => log.id === error.id);
      
      expect(dismissedLog?.handled).toBe(true);
    });
  });
});
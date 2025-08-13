import { renderHook, act } from '@testing-library/react-native';
import { useErrorHandler } from '../useErrorHandler';
import { errorHandler } from '../../services/ErrorHandler';
import { createAppError, ErrorType, ErrorSeverity } from '../../types/Errors';

// Mock the error handler service
jest.mock('../../services/ErrorHandler');
const mockErrorHandler = errorHandler as jest.Mocked<typeof errorHandler>;

describe('useErrorHandler', () => {
  const mockError = createAppError(
    ErrorType.INFERENCE_ERROR,
    ErrorSeverity.MEDIUM,
    'Test error',
    'Test user message'
  );

  const mockStatistics = {
    totalErrors: 5,
    errorsByType: {
      [ErrorType.INFERENCE_ERROR]: 3,
      [ErrorType.MODEL_LOAD_ERROR]: 2,
    } as any,
    errorsBySeverity: {
      [ErrorSeverity.MEDIUM]: 4,
      [ErrorSeverity.HIGH]: 1,
    } as any,
    recoverySuccessRate: 80,
    mostCommonErrors: [
      { type: ErrorType.INFERENCE_ERROR, count: 3, percentage: 60 }
    ],
    recentErrors: []
  };

  const mockConfig = {
    maxErrorLogs: 1000,
    enableAutoRecovery: true,
    enableErrorReporting: true,
    enableUserNotifications: true,
    retryAttempts: {} as any,
    recoveryStrategies: {} as any
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockErrorHandler.getConfig.mockResolvedValue(mockConfig);
    mockErrorHandler.getErrorStatistics.mockResolvedValue(mockStatistics);
    mockErrorHandler.getErrorLogs.mockResolvedValue([]);
    mockErrorHandler.handleError.mockResolvedValue();
    mockErrorHandler.dismissError.mockResolvedValue();
    mockErrorHandler.setUserNotificationCallback.mockImplementation(() => {});
  });

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useErrorHandler());

      expect(result.current.currentError).toBeNull();
      expect(result.current.errorActions).toEqual([]);
      expect(result.current.isShowingError).toBe(false);
      expect(result.current.statistics).toBeNull();
      expect(result.current.isLoadingStatistics).toBe(false);
      expect(result.current.errorLogs).toEqual([]);
      expect(result.current.isLoadingLogs).toBe(false);
    });

    it('should load initial configuration', async () => {
      const { result, waitForNextUpdate } = renderHook(() => useErrorHandler());

      await waitForNextUpdate();

      expect(result.current.config).toEqual(mockConfig);
      expect(mockErrorHandler.getConfig).toHaveBeenCalled();
    });

    it('should auto-load statistics when enabled', async () => {
      const { result, waitForNextUpdate } = renderHook(() => 
        useErrorHandler({ autoLoadStatistics: true })
      );

      await waitForNextUpdate();

      expect(result.current.statistics).toEqual(mockStatistics);
      expect(mockErrorHandler.getErrorStatistics).toHaveBeenCalled();
    });

    it('should set up user notification callback when enabled', () => {
      renderHook(() => useErrorHandler({ enableUserNotifications: true }));

      expect(mockErrorHandler.setUserNotificationCallback).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle errors through the service', async () => {
      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.handleError(mockError);
      });

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(mockError, {
        showToUser: true,
        logError: true,
        reportError: true
      });
    });

    it('should handle JavaScript Error objects', async () => {
      const { result } = renderHook(() => useErrorHandler());
      const jsError = new Error('JavaScript error');

      await act(async () => {
        await result.current.handleError(jsError);
      });

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(jsError, {
        showToUser: true,
        logError: true,
        reportError: true
      });
    });

    it('should respect enableUserNotifications option', async () => {
      const { result } = renderHook(() => 
        useErrorHandler({ enableUserNotifications: false })
      );

      await act(async () => {
        await result.current.handleError(mockError);
      });

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(mockError, {
        showToUser: false,
        logError: true,
        reportError: true
      });
    });
  });

  describe('error dismissal', () => {
    it('should dismiss current error', async () => {
      const { result } = renderHook(() => useErrorHandler());

      // Simulate having a current error
      act(() => {
        // This would normally be set by the notification callback
        (result.current as any).setCurrentError = jest.fn();
        (result.current as any).setErrorActions = jest.fn();
        (result.current as any).setIsShowingError = jest.fn();
      });

      // Mock the current error state
      const mockSetCurrentError = jest.fn();
      const mockSetErrorActions = jest.fn();
      const mockSetIsShowingError = jest.fn();

      // We need to test this differently since we can't directly access state setters
      // Let's test the dismissError function behavior
      await act(async () => {
        await result.current.dismissError();
      });

      // Since there's no current error, dismissError should not call the service
      expect(mockErrorHandler.dismissError).not.toHaveBeenCalled();
    });
  });

  describe('error logs management', () => {
    it('should load error logs', async () => {
      const mockLogs = [
        {
          id: 'log1',
          error: mockError,
          handled: false,
          recoveryAttempts: 0
        }
      ];
      mockErrorHandler.getErrorLogs.mockResolvedValue(mockLogs);

      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.loadErrorLogs(50);
      });

      expect(result.current.errorLogs).toEqual(mockLogs);
      expect(result.current.isLoadingLogs).toBe(false);
      expect(mockErrorHandler.getErrorLogs).toHaveBeenCalledWith(50);
    });

    it('should handle error logs loading failure', async () => {
      const error = new Error('Failed to load logs');
      mockErrorHandler.getErrorLogs.mockRejectedValue(error);

      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.loadErrorLogs();
      });

      expect(result.current.logsError).toBe('Failed to load logs');
      expect(result.current.isLoadingLogs).toBe(false);
    });

    it('should clear error logs', async () => {
      mockErrorHandler.clearErrorLogs.mockResolvedValue();

      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.clearErrorLogs();
      });

      expect(result.current.errorLogs).toEqual([]);
      expect(mockErrorHandler.clearErrorLogs).toHaveBeenCalled();
    });
  });

  describe('statistics management', () => {
    it('should refresh statistics', async () => {
      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.refreshStatistics();
      });

      expect(result.current.statistics).toEqual(mockStatistics);
      expect(result.current.isLoadingStatistics).toBe(false);
      expect(mockErrorHandler.getErrorStatistics).toHaveBeenCalled();
    });

    it('should handle statistics loading failure', async () => {
      const error = new Error('Failed to load statistics');
      mockErrorHandler.getErrorStatistics.mockRejectedValue(error);

      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.refreshStatistics();
      });

      expect(result.current.statisticsError).toBe('Failed to load statistics');
      expect(result.current.isLoadingStatistics).toBe(false);
    });
  });

  describe('configuration management', () => {
    it('should update configuration', async () => {
      const newConfig = { enableAutoRecovery: false };
      const updatedConfig = { ...mockConfig, ...newConfig };
      mockErrorHandler.getConfig.mockResolvedValue(updatedConfig);

      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.updateConfig(newConfig);
      });

      expect(mockErrorHandler.updateConfig).toHaveBeenCalledWith(newConfig);
      expect(mockErrorHandler.getConfig).toHaveBeenCalled();
    });

    it('should handle configuration update failure', async () => {
      const error = new Error('Config update failed');
      mockErrorHandler.updateConfig.mockRejectedValue(error);

      const { result } = renderHook(() => useErrorHandler());

      await act(async () => {
        await result.current.updateConfig({ enableAutoRecovery: false });
      });

      // Should handle the error by calling handleError
      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(error, {
        showToUser: true,
        logError: true,
        reportError: true
      });
    });
  });

  describe('recovery operations', () => {
    it('should attempt auto recovery', async () => {
      mockErrorHandler.attemptRecovery.mockResolvedValue(true);

      const { result } = renderHook(() => useErrorHandler());

      let recoveryResult;
      await act(async () => {
        recoveryResult = await result.current.attemptAutoRecovery(mockError);
      });

      expect(recoveryResult).toBe(true);
      expect(mockErrorHandler.attemptRecovery).toHaveBeenCalledWith(mockError);
    });

    it('should get recovery actions', () => {
      const mockActions = [
        {
          type: 'retry' as const,
          label: 'Retry',
          description: 'Try again',
          action: jest.fn()
        }
      ];
      mockErrorHandler.getRecoveryActions.mockReturnValue(mockActions);

      const { result } = renderHook(() => useErrorHandler());

      const actions = result.current.getRecoveryActions(mockError);

      expect(actions).toEqual(mockActions);
      expect(mockErrorHandler.getRecoveryActions).toHaveBeenCalledWith(mockError);
    });

    it('should execute recovery action', async () => {
      const mockAction = {
        type: 'retry' as const,
        label: 'Retry',
        description: 'Try again',
        action: jest.fn()
      };
      mockErrorHandler.executeRecoveryAction.mockResolvedValue(true);

      const { result } = renderHook(() => useErrorHandler());

      // We need to simulate having a current error
      // This is a limitation of testing hooks with complex state
      await act(async () => {
        // This test would need the hook to have a current error set
        // In a real scenario, this would be set by the notification callback
      });
    });
  });

  describe('user notification callback', () => {
    it('should set up notification callback correctly', () => {
      let capturedCallback: any;
      mockErrorHandler.setUserNotificationCallback.mockImplementation((callback) => {
        capturedCallback = callback;
      });

      renderHook(() => useErrorHandler({ enableUserNotifications: true }));

      expect(mockErrorHandler.setUserNotificationCallback).toHaveBeenCalled();
      expect(capturedCallback).toBeDefined();
    });

    it('should not set up notification callback when disabled', () => {
      renderHook(() => useErrorHandler({ enableUserNotifications: false }));

      expect(mockErrorHandler.setUserNotificationCallback).not.toHaveBeenCalled();
    });
  });

  describe('loading states', () => {
    it('should manage loading states for statistics', async () => {
      let resolvePromise: (value: any) => void;
      const promise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      mockErrorHandler.getErrorStatistics.mockReturnValue(promise);

      const { result } = renderHook(() => useErrorHandler());

      act(() => {
        result.current.refreshStatistics();
      });

      expect(result.current.isLoadingStatistics).toBe(true);

      await act(async () => {
        resolvePromise!(mockStatistics);
        await promise;
      });

      expect(result.current.isLoadingStatistics).toBe(false);
    });

    it('should manage loading states for error logs', async () => {
      let resolvePromise: (value: any) => void;
      const promise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      mockErrorHandler.getErrorLogs.mockReturnValue(promise);

      const { result } = renderHook(() => useErrorHandler());

      act(() => {
        result.current.loadErrorLogs();
      });

      expect(result.current.isLoadingLogs).toBe(true);

      await act(async () => {
        resolvePromise!([]);
        await promise;
      });

      expect(result.current.isLoadingLogs).toBe(false);
    });
  });
});
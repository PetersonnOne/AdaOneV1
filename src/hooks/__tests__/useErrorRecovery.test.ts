import { renderHook, act } from '@testing-library/react-native';
import { useErrorRecovery } from '../useErrorRecovery';
import { errorHandler } from '../../services/ErrorHandler';
import { createAppError, ErrorType, ErrorSeverity } from '../../types/Errors';

// Mock the error handler service
jest.mock('../../services/ErrorHandler');
const mockErrorHandler = errorHandler as jest.Mocked<typeof errorHandler>;

describe('useErrorRecovery', () => {
  const mockError = createAppError(
    ErrorType.INFERENCE_ERROR,
    ErrorSeverity.MEDIUM,
    'Test error',
    'Test user message'
  );

  const mockRecoveryAction = {
    type: 'retry' as const,
    label: 'Retry',
    description: 'Try again',
    action: jest.fn().mockResolvedValue(undefined)
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockErrorHandler.handleError.mockResolvedValue();
    mockErrorHandler.executeRecoveryAction.mockResolvedValue(true);
    mockErrorHandler.getRecoveryActions.mockReturnValue([mockRecoveryAction]);
  });

  describe('initialization', () => {
    it('should initialize with no error', () => {
      const { result } = renderHook(() => useErrorRecovery());

      expect(result.current.error).toBeNull();
      expect(result.current.isRecovering).toBe(false);
      expect(result.current.retryCount).toBe(0);
      expect(result.current.canRetry).toBe(false);
    });

    it('should initialize with custom options', () => {
      const onError = jest.fn();
      const onRecovery = jest.fn();

      const { result } = renderHook(() => 
        useErrorRecovery({
          maxRetries: 5,
          enableAutoRecovery: true,
          enableReporting: false,
          onError,
          onRecovery,
        })
      );

      expect(result.current.error).toBeNull();
    });
  });

  describe('error handling', () => {
    it('should handle JavaScript Error objects', () => {
      const { result } = renderHook(() => useErrorRecovery());
      const jsError = new Error('JavaScript error');

      act(() => {
        result.current.handleError(jsError);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.message).toBe('JavaScript error');
      expect(result.current.error?.type).toBe(ErrorType.UNKNOWN_ERROR);
    });

    it('should handle AppError objects', () => {
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError);
      });

      expect(result.current.error).toEqual(mockError);
    });

    it('should call custom onError callback', () => {
      const onError = jest.fn();
      const { result } = renderHook(() => useErrorRecovery({ onError }));

      act(() => {
        result.current.handleError(mockError);
      });

      expect(onError).toHaveBeenCalledWith(mockError);
    });

    it('should report error when enableReporting is true', () => {
      const { result } = renderHook(() => useErrorRecovery({ enableReporting: true }));

      act(() => {
        result.current.handleError(mockError);
      });

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(mockError, {
        showToUser: false,
        logError: true,
        reportError: true,
      });
    });

    it('should not report error when enableReporting is false', () => {
      const { result } = renderHook(() => useErrorRecovery({ enableReporting: false }));

      act(() => {
        result.current.handleError(mockError);
      });

      expect(mockErrorHandler.handleError).not.toHaveBeenCalled();
    });

    it('should set canRetry based on error recoverability and retry count', () => {
      const { result } = renderHook(() => useErrorRecovery({ maxRetries: 3 }));

      // Recoverable error should allow retry
      act(() => {
        result.current.handleError(mockError);
      });

      expect(result.current.canRetry).toBe(true);

      // Non-recoverable error should not allow retry
      const nonRecoverableError = { ...mockError, recoverable: false };
      act(() => {
        result.current.handleError(nonRecoverableError);
      });

      expect(result.current.canRetry).toBe(false);
    });
  });

  describe('error clearing', () => {
    it('should clear error and reset state', () => {
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError);
      });

      expect(result.current.error).toBeTruthy();

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
      expect(result.current.isRecovering).toBe(false);
      expect(result.current.retryCount).toBe(0);
    });
  });

  describe('retry functionality', () => {
    it('should retry last operation successfully', async () => {
      const { result } = renderHook(() => useErrorRecovery());
      
      let shouldFail = true;
      const operation = jest.fn().mockImplementation(() => {
        if (shouldFail) {
          throw new Error('Operation failed');
        }
        return Promise.resolve('success');
      });

      // First, run operation that fails
      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      expect(result.current.error).toBeTruthy();

      // Fix the operation and retry
      shouldFail = false;

      await act(async () => {
        const success = await result.current.retry();
        expect(success).toBe(true);
      });

      expect(result.current.error).toBeNull();
      expect(operation).toHaveBeenCalledTimes(2);
    });

    it('should handle retry failure', async () => {
      const { result } = renderHook(() => useErrorRecovery());
      
      const operation = jest.fn().mockRejectedValue(new Error('Always fails'));

      // First, run operation that fails
      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      expect(result.current.error).toBeTruthy();

      // Retry should fail
      await act(async () => {
        const success = await result.current.retry();
        expect(success).toBe(false);
      });

      expect(result.current.error).toBeTruthy();
      expect(result.current.retryCount).toBe(1);
    });

    it('should not retry when no error exists', async () => {
      const { result } = renderHook(() => useErrorRecovery());

      await act(async () => {
        const success = await result.current.retry();
        expect(success).toBe(false);
      });
    });

    it('should not retry when max retries exceeded', async () => {
      const { result } = renderHook(() => useErrorRecovery({ maxRetries: 1 }));
      
      const operation = jest.fn().mockRejectedValue(new Error('Always fails'));

      // First operation fails
      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      // First retry fails
      await act(async () => {
        await result.current.retry();
      });

      expect(result.current.retryCount).toBe(1);
      expect(result.current.canRetry).toBe(false);

      // Second retry should not work
      await act(async () => {
        const success = await result.current.retry();
        expect(success).toBe(false);
      });
    });

    it('should increment retry count on each attempt', async () => {
      const { result } = renderHook(() => useErrorRecovery({ maxRetries: 3 }));
      
      const operation = jest.fn().mockRejectedValue(new Error('Always fails'));

      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      expect(result.current.retryCount).toBe(0);

      await act(async () => {
        await result.current.retry();
      });

      expect(result.current.retryCount).toBe(1);

      await act(async () => {
        await result.current.retry();
      });

      expect(result.current.retryCount).toBe(2);
    });
  });

  describe('recovery actions', () => {
    it('should execute recovery action successfully', async () => {
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError);
      });

      await act(async () => {
        const success = await result.current.executeRecoveryAction(mockRecoveryAction);
        expect(success).toBe(true);
      });

      expect(mockErrorHandler.executeRecoveryAction).toHaveBeenCalledWith(mockError, mockRecoveryAction);
      expect(result.current.error).toBeNull();
    });

    it('should handle recovery action failure', async () => {
      mockErrorHandler.executeRecoveryAction.mockResolvedValue(false);
      
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError);
      });

      await act(async () => {
        const success = await result.current.executeRecoveryAction(mockRecoveryAction);
        expect(success).toBe(false);
      });

      expect(result.current.error).toBeTruthy(); // Error should still exist
    });

    it('should get recovery actions for current error', () => {
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError);
      });

      const actions = result.current.getRecoveryActions();

      expect(actions).toEqual([mockRecoveryAction]);
      expect(mockErrorHandler.getRecoveryActions).toHaveBeenCalledWith(mockError);
    });

    it('should return empty array when no error exists', () => {
      const { result } = renderHook(() => useErrorRecovery());

      const actions = result.current.getRecoveryActions();

      expect(actions).toEqual([]);
    });

    it('should call onRecovery callback on successful recovery', async () => {
      const onRecovery = jest.fn();
      const { result } = renderHook(() => useErrorRecovery({ onRecovery }));

      act(() => {
        result.current.handleError(mockError);
      });

      await act(async () => {
        await result.current.executeRecoveryAction(mockRecoveryAction);
      });

      expect(onRecovery).toHaveBeenCalledWith(mockError, true);
    });

    it('should call onRecovery callback on failed recovery', async () => {
      mockErrorHandler.executeRecoveryAction.mockResolvedValue(false);
      const onRecovery = jest.fn();
      const { result } = renderHook(() => useErrorRecovery({ onRecovery }));

      act(() => {
        result.current.handleError(mockError);
      });

      await act(async () => {
        await result.current.executeRecoveryAction(mockRecoveryAction);
      });

      expect(onRecovery).toHaveBeenCalledWith(mockError, false);
    });
  });

  describe('withErrorHandling wrapper', () => {
    it('should execute operation successfully and return result', async () => {
      const { result } = renderHook(() => useErrorRecovery());
      
      const operation = jest.fn().mockResolvedValue('success');

      let operationResult;
      await act(async () => {
        operationResult = await result.current.withErrorHandling(operation);
      });

      expect(operationResult).toBe('success');
      expect(result.current.error).toBeNull();
    });

    it('should catch operation error and return null', async () => {
      const { result } = renderHook(() => useErrorRecovery());
      
      const operation = jest.fn().mockRejectedValue(new Error('Operation failed'));

      let operationResult;
      await act(async () => {
        operationResult = await result.current.withErrorHandling(operation);
      });

      expect(operationResult).toBeNull();
      expect(result.current.error).toBeTruthy();
      expect(result.current.error?.message).toBe('Operation failed');
    });

    it('should clear previous error on successful operation', async () => {
      const { result } = renderHook(() => useErrorRecovery());
      
      // First operation fails
      const failingOperation = jest.fn().mockRejectedValue(new Error('First error'));
      await act(async () => {
        await result.current.withErrorHandling(failingOperation);
      });

      expect(result.current.error).toBeTruthy();

      // Second operation succeeds
      const successfulOperation = jest.fn().mockResolvedValue('success');
      await act(async () => {
        await result.current.withErrorHandling(successfulOperation);
      });

      expect(result.current.error).toBeNull();
    });

    it('should store operation for retry', async () => {
      const { result } = renderHook(() => useErrorRecovery());
      
      let shouldFail = true;
      const operation = jest.fn().mockImplementation(() => {
        if (shouldFail) {
          throw new Error('Operation failed');
        }
        return Promise.resolve('success');
      });

      // Operation fails first time
      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      expect(result.current.error).toBeTruthy();

      // Fix operation and retry
      shouldFail = false;
      await act(async () => {
        const success = await result.current.retry();
        expect(success).toBe(true);
      });

      expect(operation).toHaveBeenCalledTimes(2);
    });
  });

  describe('auto recovery', () => {
    it('should attempt auto recovery when enabled', async () => {
      jest.useFakeTimers();
      
      const { result } = renderHook(() => 
        useErrorRecovery({ enableAutoRecovery: true, maxRetries: 3 })
      );
      
      let shouldFail = true;
      const operation = jest.fn().mockImplementation(() => {
        if (shouldFail) {
          throw new Error('Auto recovery test');
        }
        return Promise.resolve('success');
      });

      // Operation fails
      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      expect(result.current.error).toBeTruthy();

      // Fix operation
      shouldFail = false;

      // Fast-forward timer to trigger auto recovery
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      // Wait for auto recovery to complete
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.error).toBeNull();
      
      jest.useRealTimers();
    });

    it('should not attempt auto recovery when disabled', async () => {
      jest.useFakeTimers();
      
      const { result } = renderHook(() => 
        useErrorRecovery({ enableAutoRecovery: false })
      );
      
      const operation = jest.fn().mockRejectedValue(new Error('No auto recovery'));

      await act(async () => {
        await result.current.withErrorHandling(operation);
      });

      expect(result.current.error).toBeTruthy();

      // Fast-forward timer
      act(() => {
        jest.advanceTimersByTime(2000);
      });

      // Error should still exist
      expect(result.current.error).toBeTruthy();
      expect(operation).toHaveBeenCalledTimes(1); // No retry
      
      jest.useRealTimers();
    });
  });

  describe('error boundary integration', () => {
    it('should provide resetErrorBoundary function', () => {
      const { result } = renderHook(() => useErrorRecovery());

      expect(result.current.resetErrorBoundary).toBeInstanceOf(Function);
    });

    it('should clear error when resetErrorBoundary is called', () => {
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError);
      });

      expect(result.current.error).toBeTruthy();

      act(() => {
        result.current.resetErrorBoundary();
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('auto-clear non-recoverable errors', () => {
    it('should auto-clear non-recoverable errors after timeout', async () => {
      jest.useFakeTimers();
      
      const nonRecoverableError = { ...mockError, recoverable: false };
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(nonRecoverableError);
      });

      expect(result.current.error).toBeTruthy();

      // Fast-forward 10 seconds
      act(() => {
        jest.advanceTimersByTime(10000);
      });

      expect(result.current.error).toBeNull();
      
      jest.useRealTimers();
    });

    it('should not auto-clear recoverable errors', async () => {
      jest.useFakeTimers();
      
      const { result } = renderHook(() => useErrorRecovery());

      act(() => {
        result.current.handleError(mockError); // recoverable error
      });

      expect(result.current.error).toBeTruthy();

      // Fast-forward 10 seconds
      act(() => {
        jest.advanceTimersByTime(10000);
      });

      expect(result.current.error).toBeTruthy(); // Should still exist
      
      jest.useRealTimers();
    });
  });
});
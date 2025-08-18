import { useState, useCallback, useRef, useEffect } from 'react';
import { AppError, ErrorRecoveryAction, createAppError, ErrorType, ErrorSeverity } from '../types/Errors';
import { errorHandler } from '../services/ErrorHandler';

export interface UseErrorRecoveryOptions {
  maxRetries?: number;
  enableAutoRecovery?: boolean;
  enableReporting?: boolean;
  onError?: (error: AppError) => void;
  onRecovery?: (error: AppError, successful: boolean) => void;
}

export interface UseErrorRecoveryReturn {
  // Error state
  error: AppError | null;
  isRecovering: boolean;
  retryCount: number;
  canRetry: boolean;
  
  // Error handling
  handleError: (error: Error | AppError) => void;
  clearError: () => void;
  
  // Recovery actions
  retry: () => Promise<boolean>;
  executeRecoveryAction: (action: ErrorRecoveryAction) => Promise<boolean>;
  getRecoveryActions: () => ErrorRecoveryAction[];
  
  // Async operation wrapper
  withErrorHandling: <T>(operation: () => Promise<T>) => Promise<T | null>;
  
  // Error boundary integration
  resetErrorBoundary: () => void;
}

export const useErrorRecovery = (
  options: UseErrorRecoveryOptions = {}
): UseErrorRecoveryReturn => {
  const {
    maxRetries = 3,
    enableAutoRecovery = false,
    enableReporting = true,
    onError,
    onRecovery,
  } = options;

  const [error, setError] = useState<AppError | null>(null);
  const [isRecovering, setIsRecovering] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  
  const lastOperationRef = useRef<(() => Promise<any>) | null>(null);
  const errorBoundaryResetRef = useRef<(() => void) | null>(null);

  const canRetry = error?.recoverable === true && retryCount < maxRetries;

  // Handle error
  const handleError = useCallback((errorInput: Error | AppError) => {
    let appError: AppError;
    
    if (errorInput instanceof Error) {
      // Convert JavaScript Error to AppError
      appError = createAppError(
        ErrorType.UNKNOWN_ERROR,
        ErrorSeverity.MEDIUM,
        errorInput.message,
        'An unexpected error occurred. Please try again.',
        errorInput.stack,
        { originalError: errorInput.name },
        true
      );
    } else {
      appError = errorInput;
    }

    setError(appError);
    setIsRecovering(false);

    // Call custom error handler
    if (onError) {
      onError(appError);
    }

    // Report error through error handler service
    if (enableReporting) {
      errorHandler.handleError(appError, {
        showToUser: false, // Let the component handle UI
        logError: true,
        reportError: true,
      });
    }

    // Attempt auto recovery if enabled
    if (enableAutoRecovery && appError.recoverable && retryCount < maxRetries) {
      setTimeout(async () => {
        await retry();
      }, 1000); // Wait 1 second before auto retry
    }
  }, [enableReporting, enableAutoRecovery, maxRetries, retryCount, onError]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
    setIsRecovering(false);
    setRetryCount(0);
    lastOperationRef.current = null;
  }, []);

  // Retry last operation
  const retry = useCallback(async (): Promise<boolean> => {
    if (!error || !canRetry || !lastOperationRef.current) {
      return false;
    }

    setIsRecovering(true);
    setRetryCount(prev => prev + 1);

    try {
      await lastOperationRef.current();
      
      // Success - clear error
      setError(null);
      setIsRecovering(false);
      
      if (onRecovery) {
        onRecovery(error, true);
      }
      
      return true;
    } catch (retryError) {
      setIsRecovering(false);
      
      // Update error with retry information
      const updatedError = {
        ...error,
        context: {
          ...error.context,
          retryCount: retryCount + 1,
          lastRetryError: retryError instanceof Error ? retryError.message : 'Unknown retry error',
        },
      };
      setError(updatedError);
      
      if (onRecovery) {
        onRecovery(error, false);
      }
      
      return false;
    }
  }, [error, canRetry, retryCount, onRecovery]);

  // Execute recovery action
  const executeRecoveryAction = useCallback(async (action: ErrorRecoveryAction): Promise<boolean> => {
    if (!error) {
      return false;
    }

    setIsRecovering(true);

    try {
      const success = await errorHandler.executeRecoveryAction(error, action);
      
      if (success) {
        setError(null);
        setRetryCount(0);
        
        if (onRecovery) {
          onRecovery(error, true);
        }
      } else {
        if (onRecovery) {
          onRecovery(error, false);
        }
      }
      
      setIsRecovering(false);
      return success;
    } catch (actionError) {
      setIsRecovering(false);
      
      // Create new error for recovery action failure
      const recoveryError = createAppError(
        ErrorType.UNKNOWN_ERROR,
        ErrorSeverity.MEDIUM,
        `Recovery action failed: ${actionError instanceof Error ? actionError.message : 'Unknown error'}`,
        'Recovery attempt failed. Please try a different approach.',
        undefined,
        { originalError: error, recoveryAction: action.type },
        true
      );
      
      setError(recoveryError);
      
      if (onRecovery) {
        onRecovery(error, false);
      }
      
      return false;
    }
  }, [error, onRecovery]);

  // Get recovery actions for current error
  const getRecoveryActions = useCallback((): ErrorRecoveryAction[] => {
    if (!error) {
      return [];
    }
    
    return errorHandler.getRecoveryActions(error);
  }, [error]);

  // Wrapper for async operations with error handling
  const withErrorHandling = useCallback(async <T>(
    operation: () => Promise<T>
  ): Promise<T | null> => {
    try {
      // Store operation for potential retry
      lastOperationRef.current = operation;
      
      const result = await operation();
      
      // Clear any previous errors on success
      if (error) {
        clearError();
      }
      
      return result;
    } catch (operationError) {
      handleError(operationError as Error);
      return null;
    }
  }, [error, clearError, handleError]);

  // Reset error boundary (for integration with error boundaries)
  const resetErrorBoundary = useCallback(() => {
    clearError();
    if (errorBoundaryResetRef.current) {
      errorBoundaryResetRef.current();
    }
  }, [clearError]);

  // Set error boundary reset function (called by error boundary)
  const setErrorBoundaryReset = useCallback((resetFn: () => void) => {
    errorBoundaryResetRef.current = resetFn;
  }, []);

  // Auto-clear error after a timeout (optional)
  useEffect(() => {
    if (error && !error.recoverable) {
      const timeout = setTimeout(() => {
        clearError();
      }, 10000); // Clear non-recoverable errors after 10 seconds

      return () => clearTimeout(timeout);
    }
  }, [error, clearError]);

  return {
    // Error state
    error,
    isRecovering,
    retryCount,
    canRetry,
    
    // Error handling
    handleError,
    clearError,
    
    // Recovery actions
    retry,
    executeRecoveryAction,
    getRecoveryActions,
    
    // Async operation wrapper
    withErrorHandling,
    
    // Error boundary integration
    resetErrorBoundary,
    
    // Internal method for error boundary integration
    _setErrorBoundaryReset: setErrorBoundaryReset,
  } as UseErrorRecoveryReturn & { _setErrorBoundaryReset: (resetFn: () => void) => void };
};
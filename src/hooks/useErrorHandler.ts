import { useState, useEffect, useCallback } from 'react';
import { AppError, ErrorRecoveryAction } from '../types/Errors';
import { errorHandler, ErrorStatistics, ErrorLog, ErrorHandlerConfig } from '../services/ErrorHandler';

export interface UseErrorHandlerOptions {
  autoLoadStatistics?: boolean;
  enableUserNotifications?: boolean;
}

export interface UseErrorHandlerReturn {
  // Error state
  currentError: AppError | null;
  errorActions: ErrorRecoveryAction[];
  isShowingError: boolean;
  
  // Statistics
  statistics: ErrorStatistics | null;
  isLoadingStatistics: boolean;
  statisticsError: string | null;
  
  // Error logs
  errorLogs: ErrorLog[];
  isLoadingLogs: boolean;
  logsError: string | null;
  
  // Configuration
  config: ErrorHandlerConfig | null;
  
  // Operations
  handleError: (error: Error | AppError) => Promise<void>;
  dismissError: () => Promise<void>;
  executeRecoveryAction: (action: ErrorRecoveryAction) => Promise<void>;
  
  // Error logs management
  loadErrorLogs: (limit?: number) => Promise<void>;
  clearErrorLogs: () => Promise<void>;
  
  // Statistics
  refreshStatistics: () => Promise<void>;
  
  // Configuration
  updateConfig: (config: Partial<ErrorHandlerConfig>) => Promise<void>;
  
  // Recovery
  attemptAutoRecovery: (error: AppError) => Promise<boolean>;
  getRecoveryActions: (error: AppError) => ErrorRecoveryAction[];
}

export const useErrorHandler = (options: UseErrorHandlerOptions = {}): UseErrorHandlerReturn => {
  const { autoLoadStatistics = false, enableUserNotifications = true } = options;

  // Error display state
  const [currentError, setCurrentError] = useState<AppError | null>(null);
  const [errorActions, setErrorActions] = useState<ErrorRecoveryAction[]>([]);
  const [isShowingError, setIsShowingError] = useState(false);

  // Statistics state
  const [statistics, setStatistics] = useState<ErrorStatistics | null>(null);
  const [isLoadingStatistics, setIsLoadingStatistics] = useState(false);
  const [statisticsError, setStatisticsError] = useState<string | null>(null);

  // Error logs state
  const [errorLogs, setErrorLogs] = useState<ErrorLog[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  // Configuration state
  const [config, setConfig] = useState<ErrorHandlerConfig | null>(null);

  // Set up user notification callback
  useEffect(() => {
    if (enableUserNotifications) {
      const notificationCallback = async (error: AppError, actions?: ErrorRecoveryAction[]) => {
        setCurrentError(error);
        setErrorActions(actions || []);
        setIsShowingError(true);
      };

      errorHandler.setUserNotificationCallback(notificationCallback);
    }
  }, [enableUserNotifications]);

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const initialConfig = await errorHandler.getConfig();
        setConfig(initialConfig);

        if (autoLoadStatistics) {
          await refreshStatistics();
        }
      } catch (error) {
        console.error('Failed to load initial error handler data:', error);
      }
    };

    loadInitialData();
  }, [autoLoadStatistics]);

  // Handle error
  const handleError = useCallback(async (error: Error | AppError): Promise<void> => {
    try {
      await errorHandler.handleError(error, {
        showToUser: enableUserNotifications,
        logError: true,
        reportError: true
      });
    } catch (handlingError) {
      console.error('Failed to handle error:', handlingError);
    }
  }, [enableUserNotifications]);

  // Dismiss current error
  const dismissError = useCallback(async (): Promise<void> => {
    if (currentError) {
      try {
        await errorHandler.dismissError(currentError.id);
        setCurrentError(null);
        setErrorActions([]);
        setIsShowingError(false);
      } catch (error) {
        console.error('Failed to dismiss error:', error);
      }
    }
  }, [currentError]);

  // Execute recovery action
  const executeRecoveryAction = useCallback(async (action: ErrorRecoveryAction): Promise<void> => {
    if (!currentError) return;

    try {
      const success = await errorHandler.executeRecoveryAction(currentError, action);
      if (success) {
        await dismissError();
        // Refresh statistics after successful recovery
        if (statistics) {
          await refreshStatistics();
        }
      }
    } catch (error) {
      console.error('Failed to execute recovery action:', error);
      // Show error for the recovery action failure
      await handleError(error as Error);
    }
  }, [currentError, dismissError, statistics]);

  // Load error logs
  const loadErrorLogs = useCallback(async (limit: number = 100): Promise<void> => {
    setIsLoadingLogs(true);
    setLogsError(null);

    try {
      const logs = await errorHandler.getErrorLogs(limit);
      setErrorLogs(logs);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load error logs';
      setLogsError(errorMessage);
      console.error('Failed to load error logs:', error);
    } finally {
      setIsLoadingLogs(false);
    }
  }, []);

  // Clear error logs
  const clearErrorLogs = useCallback(async (): Promise<void> => {
    try {
      await errorHandler.clearErrorLogs();
      setErrorLogs([]);
      // Refresh statistics after clearing logs
      if (statistics) {
        await refreshStatistics();
      }
    } catch (error) {
      console.error('Failed to clear error logs:', error);
      await handleError(error as Error);
    }
  }, [statistics, handleError]);

  // Refresh statistics
  const refreshStatistics = useCallback(async (): Promise<void> => {
    setIsLoadingStatistics(true);
    setStatisticsError(null);

    try {
      const stats = await errorHandler.getErrorStatistics();
      setStatistics(stats);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load statistics';
      setStatisticsError(errorMessage);
      console.error('Failed to load error statistics:', error);
    } finally {
      setIsLoadingStatistics(false);
    }
  }, []);

  // Update configuration
  const updateConfig = useCallback(async (newConfig: Partial<ErrorHandlerConfig>): Promise<void> => {
    try {
      await errorHandler.updateConfig(newConfig);
      const updatedConfig = await errorHandler.getConfig();
      setConfig(updatedConfig);
    } catch (error) {
      console.error('Failed to update error handler config:', error);
      await handleError(error as Error);
    }
  }, [handleError]);

  // Attempt auto recovery
  const attemptAutoRecovery = useCallback(async (error: AppError): Promise<boolean> => {
    try {
      const success = await errorHandler.attemptRecovery(error);
      // Refresh statistics after recovery attempt
      if (statistics) {
        await refreshStatistics();
      }
      return success;
    } catch (error) {
      console.error('Failed to attempt auto recovery:', error);
      return false;
    }
  }, [statistics, refreshStatistics]);

  // Get recovery actions
  const getRecoveryActions = useCallback((error: AppError): ErrorRecoveryAction[] => {
    return errorHandler.getRecoveryActions(error);
  }, []);

  return {
    // Error state
    currentError,
    errorActions,
    isShowingError,
    
    // Statistics
    statistics,
    isLoadingStatistics,
    statisticsError,
    
    // Error logs
    errorLogs,
    isLoadingLogs,
    logsError,
    
    // Configuration
    config,
    
    // Operations
    handleError,
    dismissError,
    executeRecoveryAction,
    
    // Error logs management
    loadErrorLogs,
    clearErrorLogs,
    
    // Statistics
    refreshStatistics,
    
    // Configuration
    updateConfig,
    
    // Recovery
    attemptAutoRecovery,
    getRecoveryActions,
  };
};
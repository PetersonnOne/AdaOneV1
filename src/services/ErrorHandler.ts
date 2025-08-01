import { 
  AppError, 
  ErrorType, 
  ErrorSeverity, 
  ErrorRecoveryAction, 
  ErrorHandlerOptions,
  ModelLoadError,
  InferenceError,
  StorageError,
  NetworkError,
  createAppError,
  createRetryAction,
  createReloadAction,
  createClearCacheAction,
  getUserFriendlyMessage,
  validateAppError
} from '../types/Errors';
import { storageService } from './StorageService';

export interface ErrorLog {
  id: string;
  error: AppError;
  handled: boolean;
  recoveryAttempts: number;
  resolvedAt?: Date;
  resolutionMethod?: string;
}

export interface ErrorStatistics {
  totalErrors: number;
  errorsByType: Record<ErrorType, number>;
  errorsBySeverity: Record<ErrorSeverity, number>;
  recoverySuccessRate: number;
  mostCommonErrors: Array<{ type: ErrorType; count: number; percentage: number }>;
  recentErrors: ErrorLog[];
}

export interface ErrorHandlerConfig {
  maxErrorLogs: number;
  enableAutoRecovery: boolean;
  enableErrorReporting: boolean;
  enableUserNotifications: boolean;
  retryAttempts: Record<ErrorType, number>;
  recoveryStrategies: Record<ErrorType, ErrorRecoveryAction[]>;
}

export interface ErrorHandler {
  // Core error handling
  handleError(error: Error | AppError, options?: ErrorHandlerOptions): Promise<void>;
  handleAppError(error: AppError, options?: ErrorHandlerOptions): Promise<void>;
  
  // Error recovery
  attemptRecovery(error: AppError): Promise<boolean>;
  getRecoveryActions(error: AppError): ErrorRecoveryAction[];
  executeRecoveryAction(error: AppError, action: ErrorRecoveryAction): Promise<boolean>;
  
  // Error logging and reporting
  logError(error: AppError): Promise<void>;
  getErrorLogs(limit?: number): Promise<ErrorLog[]>;
  getErrorStatistics(): Promise<ErrorStatistics>;
  clearErrorLogs(): Promise<void>;
  
  // Error categorization and analysis
  categorizeError(error: Error): AppError;
  analyzeErrorPattern(errors: ErrorLog[]): { pattern: string; recommendation: string };
  
  // Configuration
  updateConfig(config: Partial<ErrorHandlerConfig>): Promise<void>;
  getConfig(): Promise<ErrorHandlerConfig>;
  
  // Automatic recovery strategies
  setupAutoRecovery(): void;
  disableAutoRecovery(): void;
  
  // User notification system
  showErrorToUser(error: AppError, actions?: ErrorRecoveryAction[]): Promise<void>;
  dismissError(errorId: string): Promise<void>;
}

class ErrorHandlerImpl implements ErrorHandler {
  private readonly ERROR_LOGS_KEY = 'error_logs';
  private readonly ERROR_CONFIG_KEY = 'error_handler_config';
  private readonly MAX_ERROR_LOGS = 1000;
  
  private config: ErrorHandlerConfig;
  private errorLogs: Map<string, ErrorLog> = new Map();
  private autoRecoveryEnabled = true;
  private userNotificationCallback?: (error: AppError, actions?: ErrorRecoveryAction[]) => Promise<void>;

  constructor() {
    this.config = this.getDefaultConfig();
    this.loadErrorLogs();
    this.loadConfig();
  }

  private getDefaultConfig(): ErrorHandlerConfig {
    return {
      maxErrorLogs: this.MAX_ERROR_LOGS,
      enableAutoRecovery: true,
      enableErrorReporting: true,
      enableUserNotifications: true,
      retryAttempts: {
        [ErrorType.MODEL_LOAD_ERROR]: 3,
        [ErrorType.INFERENCE_ERROR]: 2,
        [ErrorType.INFERENCE_TIMEOUT]: 1,
        [ErrorType.INFERENCE_OUT_OF_MEMORY]: 1,
        [ErrorType.STORAGE_ERROR]: 2,
        [ErrorType.STORAGE_FULL]: 0,
        [ErrorType.NETWORK_ERROR]: 3,
        [ErrorType.NETWORK_TIMEOUT]: 2,
        [ErrorType.DOWNLOAD_FAILED]: 2,
        [ErrorType.MEMORY_ERROR]: 1,
        [ErrorType.BATTERY_LOW]: 0,
        [ErrorType.PERFORMANCE_DEGRADED]: 1,
        [ErrorType.BACKGROUND_TASK_FAILED]: 2,
        [ErrorType.BACKGROUND_TIMEOUT]: 1,
        [ErrorType.VALIDATION_ERROR]: 0,
        [ErrorType.CONFIGURATION_ERROR]: 1,
        [ErrorType.UNKNOWN_ERROR]: 1,
        [ErrorType.MODEL_NOT_FOUND]: 0,
        [ErrorType.MODEL_CORRUPTED]: 1,
        [ErrorType.MODEL_UNSUPPORTED]: 0,
        [ErrorType.INFERENCE_INVALID_INPUT]: 0,
        [ErrorType.STORAGE_PERMISSION_DENIED]: 0,
        [ErrorType.STORAGE_CORRUPTED]: 1,
        [ErrorType.NETWORK_UNAVAILABLE]: 0,
      },
      recoveryStrategies: {}
    };
  }

  // Core error handling
  async handleError(error: Error | AppError, options: ErrorHandlerOptions = {}): Promise<void> {
    let appError: AppError;
    
    if (validateAppError(error)) {
      appError = error;
    } else {
      appError = this.categorizeError(error as Error);
    }
    
    await this.handleAppError(appError, options);
  }

  async handleAppError(error: AppError, options: ErrorHandlerOptions = {}): Promise<void> {
    const {
      showToUser = true,
      logError = true,
      reportError = true,
      recoveryActions
    } = options;

    try {
      // Log the error
      if (logError) {
        await this.logError(error);
      }

      // Attempt automatic recovery if enabled
      let recoverySuccessful = false;
      if (this.config.enableAutoRecovery && error.recoverable) {
        recoverySuccessful = await this.attemptRecovery(error);
      }

      // Show error to user if not recovered and notifications are enabled
      if (!recoverySuccessful && showToUser && this.config.enableUserNotifications) {
        const actions = recoveryActions || this.getRecoveryActions(error);
        await this.showErrorToUser(error, actions);
      }

      // Report error for analytics (if enabled)
      if (reportError && this.config.enableErrorReporting) {
        await this.reportError(error);
      }

    } catch (handlingError) {
      console.error('Error occurred while handling error:', handlingError);
      // Fallback: at least log the original error
      console.error('Original error:', error);
    }
  }

  // Error recovery
  async attemptRecovery(error: AppError): Promise<boolean> {
    const errorLog = this.errorLogs.get(error.id);
    if (!errorLog) {
      await this.logError(error);
    }

    const maxAttempts = this.config.retryAttempts[error.type] || 0;
    const currentAttempts = errorLog?.recoveryAttempts || 0;

    if (currentAttempts >= maxAttempts) {
      return false;
    }

    const recoveryActions = this.getRecoveryActions(error);
    
    for (const action of recoveryActions) {
      try {
        const success = await this.executeRecoveryAction(error, action);
        if (success) {
          await this.markErrorResolved(error.id, action.type);
          return true;
        }
      } catch (recoveryError) {
        console.error(`Recovery action ${action.type} failed:`, recoveryError);
      }
    }

    // Increment recovery attempts
    if (errorLog) {
      errorLog.recoveryAttempts++;
      await this.updateErrorLog(errorLog);
    }

    return false;
  }

  getRecoveryActions(error: AppError): ErrorRecoveryAction[] {
    const actions: ErrorRecoveryAction[] = [];

    switch (error.type) {
      case ErrorType.MODEL_LOAD_ERROR:
        actions.push(
          createRetryAction('Retry Loading', 'Try loading the model again', async () => {
            // This would be implemented by the calling service
            throw new Error('Retry action must be implemented by caller');
          }),
          createClearCacheAction('Clear Model Cache', 'Clear cached model files and reload', async () => {
            await storageService.clearCache();
          })
        );
        break;

      case ErrorType.INFERENCE_ERROR:
      case ErrorType.INFERENCE_TIMEOUT:
        actions.push(
          createRetryAction('Try Again', 'Retry generating the response', async () => {
            throw new Error('Retry action must be implemented by caller');
          })
        );
        break;

      case ErrorType.INFERENCE_OUT_OF_MEMORY:
        actions.push(
          createClearCacheAction('Free Memory', 'Clear cache to free up memory', async () => {
            await storageService.clearCache();
          })
        );
        break;

      case ErrorType.STORAGE_FULL:
        actions.push(
          createClearCacheAction('Free Storage', 'Clear temporary files and cache', async () => {
            await storageService.clearCache();
          })
        );
        break;

      case ErrorType.NETWORK_ERROR:
      case ErrorType.NETWORK_TIMEOUT:
        actions.push(
          createRetryAction('Retry Connection', 'Try connecting again', async () => {
            throw new Error('Retry action must be implemented by caller');
          })
        );
        break;

      case ErrorType.STORAGE_CORRUPTED:
        actions.push(
          createReloadAction('Repair Storage', 'Attempt to repair corrupted data', async () => {
            await storageService.repairCorruptedData();
          })
        );
        break;

      default:
        if (error.recoverable) {
          actions.push(
            createRetryAction('Try Again', 'Retry the operation', async () => {
              throw new Error('Retry action must be implemented by caller');
            })
          );
        }
        break;
    }

    return actions;
  }

  async executeRecoveryAction(error: AppError, action: ErrorRecoveryAction): Promise<boolean> {
    try {
      await action.action();
      return true;
    } catch (actionError) {
      console.error(`Recovery action ${action.type} failed for error ${error.id}:`, actionError);
      return false;
    }
  }

  // Error logging and reporting
  async logError(error: AppError): Promise<void> {
    const errorLog: ErrorLog = {
      id: error.id,
      error,
      handled: false,
      recoveryAttempts: 0
    };

    this.errorLogs.set(error.id, errorLog);
    
    // Maintain max log size
    if (this.errorLogs.size > this.config.maxErrorLogs) {
      const oldestKey = this.errorLogs.keys().next().value;
      this.errorLogs.delete(oldestKey);
    }

    await this.saveErrorLogs();
  }

  async getErrorLogs(limit: number = 100): Promise<ErrorLog[]> {
    const logs = Array.from(this.errorLogs.values())
      .sort((a, b) => b.error.timestamp.getTime() - a.error.timestamp.getTime())
      .slice(0, limit);
    
    return logs;
  }

  async getErrorStatistics(): Promise<ErrorStatistics> {
    const logs = Array.from(this.errorLogs.values());
    const totalErrors = logs.length;
    
    const errorsByType: Record<ErrorType, number> = {} as Record<ErrorType, number>;
    const errorsBySeverity: Record<ErrorSeverity, number> = {} as Record<ErrorSeverity, number>;
    
    // Initialize counters
    Object.values(ErrorType).forEach(type => {
      errorsByType[type] = 0;
    });
    Object.values(ErrorSeverity).forEach(severity => {
      errorsBySeverity[severity] = 0;
    });

    let resolvedErrors = 0;

    logs.forEach(log => {
      errorsByType[log.error.type]++;
      errorsBySeverity[log.error.severity]++;
      if (log.resolvedAt) {
        resolvedErrors++;
      }
    });

    const recoverySuccessRate = totalErrors > 0 ? (resolvedErrors / totalErrors) * 100 : 0;

    // Find most common errors
    const mostCommonErrors = Object.entries(errorsByType)
      .filter(([_, count]) => count > 0)
      .map(([type, count]) => ({
        type: type as ErrorType,
        count,
        percentage: (count / totalErrors) * 100
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const recentErrors = logs.slice(0, 10);

    return {
      totalErrors,
      errorsByType,
      errorsBySeverity,
      recoverySuccessRate,
      mostCommonErrors,
      recentErrors
    };
  }

  async clearErrorLogs(): Promise<void> {
    this.errorLogs.clear();
    await this.saveErrorLogs();
  }

  // Error categorization and analysis
  categorizeError(error: Error): AppError {
    let errorType = ErrorType.UNKNOWN_ERROR;
    let severity = ErrorSeverity.MEDIUM;
    let userMessage = 'An unexpected error occurred. Please try again.';
    let recoverable = true;

    // Analyze error message and stack to categorize
    const message = error.message.toLowerCase();
    const stack = error.stack?.toLowerCase() || '';

    if (message.includes('model') || message.includes('load')) {
      errorType = ErrorType.MODEL_LOAD_ERROR;
      severity = ErrorSeverity.HIGH;
      userMessage = 'Failed to load the AI model. Please try again.';
    } else if (message.includes('inference') || message.includes('generate')) {
      errorType = ErrorType.INFERENCE_ERROR;
      severity = ErrorSeverity.MEDIUM;
      userMessage = 'Failed to generate response. Please try again.';
    } else if (message.includes('storage') || message.includes('save') || message.includes('load')) {
      errorType = ErrorType.STORAGE_ERROR;
      severity = ErrorSeverity.MEDIUM;
      userMessage = 'Storage operation failed. Please try again.';
    } else if (message.includes('network') || message.includes('fetch') || message.includes('download')) {
      errorType = ErrorType.NETWORK_ERROR;
      severity = ErrorSeverity.MEDIUM;
      userMessage = 'Network operation failed. Please check your connection.';
    } else if (message.includes('memory') || message.includes('out of memory')) {
      errorType = ErrorType.MEMORY_ERROR;
      severity = ErrorSeverity.HIGH;
      userMessage = 'Not enough memory available. Please close other apps.';
      recoverable = false;
    } else if (message.includes('timeout')) {
      errorType = ErrorType.INFERENCE_TIMEOUT;
      severity = ErrorSeverity.MEDIUM;
      userMessage = 'Operation timed out. Please try again.';
    }

    return createAppError(
      errorType,
      severity,
      error.message,
      userMessage,
      error.stack,
      { originalError: error.name },
      recoverable
    );
  }

  analyzeErrorPattern(errors: ErrorLog[]): { pattern: string; recommendation: string } {
    if (errors.length === 0) {
      return { pattern: 'No errors', recommendation: 'System is running smoothly' };
    }

    const recentErrors = errors.slice(0, 10);
    const errorTypes = recentErrors.map(e => e.error.type);
    
    // Check for repeated errors
    const typeCount: Record<string, number> = {};
    errorTypes.forEach(type => {
      typeCount[type] = (typeCount[type] || 0) + 1;
    });

    const mostCommon = Object.entries(typeCount)
      .sort(([,a], [,b]) => b - a)[0];

    if (mostCommon && mostCommon[1] > 3) {
      const errorType = mostCommon[0] as ErrorType;
      return {
        pattern: `Repeated ${errorType} errors`,
        recommendation: this.getRecommendationForErrorType(errorType)
      };
    }

    // Check for escalating severity
    const severities = recentErrors.map(e => e.error.severity);
    const criticalCount = severities.filter(s => s === ErrorSeverity.CRITICAL).length;
    
    if (criticalCount > 2) {
      return {
        pattern: 'Multiple critical errors',
        recommendation: 'Consider restarting the application or device'
      };
    }

    return {
      pattern: 'Mixed error types',
      recommendation: 'Monitor system performance and consider clearing cache'
    };
  }

  private getRecommendationForErrorType(errorType: ErrorType): string {
    switch (errorType) {
      case ErrorType.MODEL_LOAD_ERROR:
        return 'Check available storage and memory. Consider using a smaller model.';
      case ErrorType.INFERENCE_ERROR:
        return 'Verify model integrity and reduce inference complexity.';
      case ErrorType.STORAGE_ERROR:
        return 'Check storage permissions and available space.';
      case ErrorType.NETWORK_ERROR:
        return 'Verify internet connection and try again later.';
      case ErrorType.MEMORY_ERROR:
        return 'Close other applications and restart the app.';
      default:
        return 'Monitor the issue and contact support if it persists.';
    }
  }

  // Configuration
  async updateConfig(config: Partial<ErrorHandlerConfig>): Promise<void> {
    this.config = { ...this.config, ...config };
    await this.saveConfig();
  }

  async getConfig(): Promise<ErrorHandlerConfig> {
    return { ...this.config };
  }

  // Automatic recovery
  setupAutoRecovery(): void {
    this.autoRecoveryEnabled = true;
    this.config.enableAutoRecovery = true;
  }

  disableAutoRecovery(): void {
    this.autoRecoveryEnabled = false;
    this.config.enableAutoRecovery = false;
  }

  // User notification system
  async showErrorToUser(error: AppError, actions?: ErrorRecoveryAction[]): Promise<void> {
    if (this.userNotificationCallback) {
      await this.userNotificationCallback(error, actions);
    } else {
      // Fallback: log to console
      console.error('Error to show user:', getUserFriendlyMessage(error));
      if (actions && actions.length > 0) {
        console.log('Available actions:', actions.map(a => a.label).join(', '));
      }
    }
  }

  async dismissError(errorId: string): Promise<void> {
    const errorLog = this.errorLogs.get(errorId);
    if (errorLog) {
      errorLog.handled = true;
      await this.updateErrorLog(errorLog);
    }
  }

  // Public method to set user notification callback
  setUserNotificationCallback(callback: (error: AppError, actions?: ErrorRecoveryAction[]) => Promise<void>): void {
    this.userNotificationCallback = callback;
  }

  // Private helper methods
  private async loadErrorLogs(): Promise<void> {
    try {
      const settings = await storageService.loadSettings();
      const logs = (settings as any)?.[this.ERROR_LOGS_KEY] || [];
      
      this.errorLogs.clear();
      logs.forEach((log: any) => {
        if (log.id && log.error) {
          // Convert date strings back to Date objects
          log.error.timestamp = new Date(log.error.timestamp);
          if (log.resolvedAt) {
            log.resolvedAt = new Date(log.resolvedAt);
          }
          this.errorLogs.set(log.id, log);
        }
      });
    } catch (error) {
      console.error('Failed to load error logs:', error);
    }
  }

  private async saveErrorLogs(): Promise<void> {
    try {
      const settings = await storageService.loadSettings() || {};
      (settings as any)[this.ERROR_LOGS_KEY] = Array.from(this.errorLogs.values());
      await storageService.saveSettings(settings);
    } catch (error) {
      console.error('Failed to save error logs:', error);
    }
  }

  private async loadConfig(): Promise<void> {
    try {
      const settings = await storageService.loadSettings();
      const savedConfig = (settings as any)?.[this.ERROR_CONFIG_KEY];
      if (savedConfig) {
        this.config = { ...this.config, ...savedConfig };
      }
    } catch (error) {
      console.error('Failed to load error handler config:', error);
    }
  }

  private async saveConfig(): Promise<void> {
    try {
      const settings = await storageService.loadSettings() || {};
      (settings as any)[this.ERROR_CONFIG_KEY] = this.config;
      await storageService.saveSettings(settings);
    } catch (error) {
      console.error('Failed to save error handler config:', error);
    }
  }

  private async updateErrorLog(errorLog: ErrorLog): Promise<void> {
    this.errorLogs.set(errorLog.id, errorLog);
    await this.saveErrorLogs();
  }

  private async markErrorResolved(errorId: string, resolutionMethod: string): Promise<void> {
    const errorLog = this.errorLogs.get(errorId);
    if (errorLog) {
      errorLog.resolvedAt = new Date();
      errorLog.resolutionMethod = resolutionMethod;
      errorLog.handled = true;
      await this.updateErrorLog(errorLog);
    }
  }

  private async reportError(error: AppError): Promise<void> {
    // This would integrate with analytics/crash reporting service
    // For now, just log it
    console.log('Error reported:', {
      type: error.type,
      severity: error.severity,
      timestamp: error.timestamp,
      context: error.context
    });
  }
}

export const errorHandler: ErrorHandler = new ErrorHandlerImpl();
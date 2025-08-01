// Error handling types and enums
export enum ErrorType {
  // Model-related errors
  MODEL_LOAD_ERROR = 'model_load_error',
  MODEL_NOT_FOUND = 'model_not_found',
  MODEL_CORRUPTED = 'model_corrupted',
  MODEL_UNSUPPORTED = 'model_unsupported',
  
  // Inference errors
  INFERENCE_ERROR = 'inference_error',
  INFERENCE_TIMEOUT = 'inference_timeout',
  INFERENCE_OUT_OF_MEMORY = 'inference_out_of_memory',
  INFERENCE_INVALID_INPUT = 'inference_invalid_input',
  
  // Storage errors
  STORAGE_ERROR = 'storage_error',
  STORAGE_FULL = 'storage_full',
  STORAGE_PERMISSION_DENIED = 'storage_permission_denied',
  STORAGE_CORRUPTED = 'storage_corrupted',
  
  // Network errors (for model downloads)
  NETWORK_ERROR = 'network_error',
  NETWORK_TIMEOUT = 'network_timeout',
  NETWORK_UNAVAILABLE = 'network_unavailable',
  DOWNLOAD_FAILED = 'download_failed',
  
  // Performance errors
  MEMORY_ERROR = 'memory_error',
  BATTERY_LOW = 'battery_low',
  PERFORMANCE_DEGRADED = 'performance_degraded',
  
  // Background processing errors
  BACKGROUND_TASK_FAILED = 'background_task_failed',
  BACKGROUND_TIMEOUT = 'background_timeout',
  
  // General application errors
  VALIDATION_ERROR = 'validation_error',
  CONFIGURATION_ERROR = 'configuration_error',
  UNKNOWN_ERROR = 'unknown_error',
}

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export interface AppError {
  id: string;
  type: ErrorType;
  severity: ErrorSeverity;
  message: string;
  details?: string;
  timestamp: Date;
  context?: Record<string, any>;
  stack?: string;
  recoverable: boolean;
  userMessage: string; // User-friendly message
}

export interface ErrorRecoveryAction {
  type: 'retry' | 'reload' | 'clear_cache' | 'restart' | 'manual';
  label: string;
  description: string;
  action: () => Promise<void>;
}

export interface ErrorHandlerOptions {
  showToUser: boolean;
  logError: boolean;
  reportError: boolean;
  recoveryActions?: ErrorRecoveryAction[];
}

// Specific error interfaces
export interface ModelLoadError extends AppError {
  type: ErrorType.MODEL_LOAD_ERROR;
  modelId: string;
  modelPath?: string;
  memoryRequired?: number;
  memoryAvailable?: number;
}

export interface InferenceError extends AppError {
  type: ErrorType.INFERENCE_ERROR | ErrorType.INFERENCE_TIMEOUT | ErrorType.INFERENCE_OUT_OF_MEMORY;
  prompt?: string;
  modelId?: string;
  inferenceOptions?: any;
}

export interface StorageError extends AppError {
  type: ErrorType.STORAGE_ERROR | ErrorType.STORAGE_FULL | ErrorType.STORAGE_PERMISSION_DENIED;
  operation: 'read' | 'write' | 'delete';
  path?: string;
  requiredSpace?: number;
  availableSpace?: number;
}

export interface NetworkError extends AppError {
  type: ErrorType.NETWORK_ERROR | ErrorType.NETWORK_TIMEOUT | ErrorType.DOWNLOAD_FAILED;
  url?: string;
  statusCode?: number;
  responseText?: string;
}

// Error creation helpers
export const createAppError = (
  type: ErrorType,
  severity: ErrorSeverity,
  message: string,
  userMessage: string,
  details?: string,
  context?: Record<string, any>,
  recoverable: boolean = true
): AppError => ({
  id: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  type,
  severity,
  message,
  userMessage,
  details,
  timestamp: new Date(),
  context,
  recoverable,
});

export const createModelLoadError = (
  modelId: string,
  message: string,
  userMessage: string,
  modelPath?: string,
  memoryRequired?: number,
  memoryAvailable?: number
): ModelLoadError => ({
  ...createAppError(ErrorType.MODEL_LOAD_ERROR, ErrorSeverity.HIGH, message, userMessage),
  type: ErrorType.MODEL_LOAD_ERROR,
  modelId,
  modelPath,
  memoryRequired,
  memoryAvailable,
});

export const createInferenceError = (
  type: ErrorType.INFERENCE_ERROR | ErrorType.INFERENCE_TIMEOUT | ErrorType.INFERENCE_OUT_OF_MEMORY,
  message: string,
  userMessage: string,
  prompt?: string,
  modelId?: string,
  inferenceOptions?: any
): InferenceError => ({
  ...createAppError(type, ErrorSeverity.MEDIUM, message, userMessage),
  type,
  prompt,
  modelId,
  inferenceOptions,
});

export const createStorageError = (
  type: ErrorType.STORAGE_ERROR | ErrorType.STORAGE_FULL | ErrorType.STORAGE_PERMISSION_DENIED,
  operation: 'read' | 'write' | 'delete',
  message: string,
  userMessage: string,
  path?: string,
  requiredSpace?: number,
  availableSpace?: number
): StorageError => ({
  ...createAppError(type, ErrorSeverity.MEDIUM, message, userMessage),
  type,
  operation,
  path,
  requiredSpace,
  availableSpace,
});

export const createNetworkError = (
  type: ErrorType.NETWORK_ERROR | ErrorType.NETWORK_TIMEOUT | ErrorType.DOWNLOAD_FAILED,
  message: string,
  userMessage: string,
  url?: string,
  statusCode?: number,
  responseText?: string
): NetworkError => ({
  ...createAppError(type, ErrorSeverity.MEDIUM, message, userMessage),
  type,
  url,
  statusCode,
  responseText,
});

// Error recovery action helpers
export const createRetryAction = (
  label: string,
  description: string,
  retryFunction: () => Promise<void>
): ErrorRecoveryAction => ({
  type: 'retry',
  label,
  description,
  action: retryFunction,
});

export const createReloadAction = (
  label: string,
  description: string,
  reloadFunction: () => Promise<void>
): ErrorRecoveryAction => ({
  type: 'reload',
  label,
  description,
  action: reloadFunction,
});

export const createClearCacheAction = (
  label: string,
  description: string,
  clearFunction: () => Promise<void>
): ErrorRecoveryAction => ({
  type: 'clear_cache',
  label,
  description,
  action: clearFunction,
});

// Error validation functions
export const validateAppError = (error: any): error is AppError => {
  return (
    typeof error === 'object' &&
    typeof error.id === 'string' &&
    Object.values(ErrorType).includes(error.type) &&
    Object.values(ErrorSeverity).includes(error.severity) &&
    typeof error.message === 'string' &&
    typeof error.userMessage === 'string' &&
    error.timestamp instanceof Date &&
    typeof error.recoverable === 'boolean'
  );
};

export const validateModelLoadError = (error: any): error is ModelLoadError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof error.modelId === 'string' &&
    validateAppError(error) &&
    error.type === ErrorType.MODEL_LOAD_ERROR
  );
};

export const validateInferenceError = (error: any): error is InferenceError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    validateAppError(error) &&
    [ErrorType.INFERENCE_ERROR, ErrorType.INFERENCE_TIMEOUT, ErrorType.INFERENCE_OUT_OF_MEMORY].includes(error.type)
  );
};

export const validateStorageError = (error: any): error is StorageError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    typeof error.operation === 'string' &&
    ['read', 'write', 'delete'].includes(error.operation) &&
    validateAppError(error) &&
    [ErrorType.STORAGE_ERROR, ErrorType.STORAGE_FULL, ErrorType.STORAGE_PERMISSION_DENIED].includes(error.type)
  );
};

export const validateNetworkError = (error: any): error is NetworkError => {
  return (
    typeof error === 'object' &&
    error !== null &&
    validateAppError(error) &&
    [ErrorType.NETWORK_ERROR, ErrorType.NETWORK_TIMEOUT, ErrorType.DOWNLOAD_FAILED].includes(error.type)
  );
};

// User-friendly error messages
export const getUserFriendlyMessage = (error: AppError): string => {
  switch (error.type) {
    case ErrorType.MODEL_LOAD_ERROR:
      return 'Unable to load the AI model. Please try again or select a different model.';
    case ErrorType.INFERENCE_ERROR:
      return 'Failed to generate a response. Please try sending your message again.';
    case ErrorType.INFERENCE_TIMEOUT:
      return 'Response generation is taking too long. Please try again with a shorter message.';
    case ErrorType.INFERENCE_OUT_OF_MEMORY:
      return 'Not enough memory to generate a response. Try closing other apps or using a smaller model.';
    case ErrorType.STORAGE_FULL:
      return 'Storage is full. Please free up some space or delete old conversations.';
    case ErrorType.NETWORK_ERROR:
      return 'Network connection failed. Please check your internet connection and try again.';
    case ErrorType.BATTERY_LOW:
      return 'Battery is too low for AI processing. Please charge your device.';
    default:
      return error.userMessage || 'An unexpected error occurred. Please try again.';
  }
};
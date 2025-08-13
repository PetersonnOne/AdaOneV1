// Validation utility functions for data models
import { 
  Message, 
  Conversation, 
  ModelInfo, 
  PerformanceMetrics, 
  AppSettings,
  InferenceOptions,
  validateMessage,
  validateConversation,
  validateModelInfo,
  validatePerformanceMetrics,
  validateAppSettings,
  validateInferenceSettings,
} from '../types';

// General validation helpers
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const isValidId = (id: string): boolean => {
  return typeof id === 'string' && id.length > 0 && id.trim() === id;
};

export const isValidTimestamp = (timestamp: any): timestamp is Date => {
  return timestamp instanceof Date && !isNaN(timestamp.getTime());
};

// Inference options validation
export const validateInferenceOptions = (options: any): options is InferenceOptions => {
  if (typeof options !== 'object' || options === null) {
    return false;
  }

  if (options.temperature !== undefined) {
    if (typeof options.temperature !== 'number' || options.temperature < 0.1 || options.temperature > 1.0) {
      return false;
    }
  }

  if (options.topP !== undefined) {
    if (typeof options.topP !== 'number' || options.topP < 0.1 || options.topP > 1.0) {
      return false;
    }
  }

  if (options.topK !== undefined) {
    if (typeof options.topK !== 'number' || options.topK < 1 || options.topK > 100) {
      return false;
    }
  }

  if (options.maxTokens !== undefined) {
    if (typeof options.maxTokens !== 'number' || options.maxTokens < 1 || options.maxTokens > 512) {
      return false;
    }
  }

  return true;
};

// Content validation
export const isValidMessageContent = (content: string): boolean => {
  return typeof content === 'string' && content.trim().length > 0 && content.length <= 10000;
};

export const isValidConversationTitle = (title: string): boolean => {
  return typeof title === 'string' && title.trim().length > 0 && title.length <= 100;
};

// File validation
export const isValidFilePath = (path: string): boolean => {
  return typeof path === 'string' && path.length > 0 && !path.includes('..');
};

export const isValidFileSize = (size: number, maxSize: number = 5 * 1024 * 1024 * 1024): boolean => {
  return typeof size === 'number' && size > 0 && size <= maxSize; // Default 5GB max
};

// Performance validation
export const isValidMemoryUsage = (usage: number): boolean => {
  return typeof usage === 'number' && usage >= 0 && usage <= 8192; // Max 8GB
};

export const isValidCpuUsage = (usage: number): boolean => {
  return typeof usage === 'number' && usage >= 0 && usage <= 100;
};

export const isValidBatteryLevel = (level: number): boolean => {
  return typeof level === 'number' && level >= 0 && level <= 100;
};

export const isValidResponseTime = (time: number): boolean => {
  return typeof time === 'number' && time >= 0 && time <= 60000; // Max 60 seconds
};

// Model validation
export const isValidModelId = (id: string): boolean => {
  const validIds = ['gemma-2b', 'gemma-7b', 'gemma-3n'];
  return validIds.includes(id);
};

export const isValidModelVersion = (version: string): boolean => {
  const versionRegex = /^\d+\.\d+\.\d+$/;
  return versionRegex.test(version);
};

// Batch validation functions
export const validateMessageArray = (messages: any[]): messages is Message[] => {
  return Array.isArray(messages) && messages.every(validateMessage);
};

export const validateConversationArray = (conversations: any[]): conversations is Conversation[] => {
  return Array.isArray(conversations) && conversations.every(validateConversation);
};

export const validateModelInfoArray = (models: any[]): models is ModelInfo[] => {
  return Array.isArray(models) && models.every(validateModelInfo);
};

// Sanitization functions
export const sanitizeString = (input: string): string => {
  return input.trim().replace(/[<>]/g, '');
};

export const sanitizeMessageContent = (content: string): string => {
  return sanitizeString(content).substring(0, 10000);
};

export const sanitizeConversationTitle = (title: string): string => {
  return sanitizeString(title).substring(0, 100);
};

// Validation result helpers
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export const createValidationResult = (
  isValid: boolean,
  errors: string[] = [],
  warnings: string[] = []
): ValidationResult => ({
  isValid,
  errors,
  warnings,
});

export const combineValidationResults = (...results: ValidationResult[]): ValidationResult => {
  const allErrors = results.flatMap(r => r.errors);
  const allWarnings = results.flatMap(r => r.warnings);
  
  return {
    isValid: results.every(r => r.isValid),
    errors: allErrors,
    warnings: allWarnings,
  };
};

// Export all validation functions for easy access
export {
  validateMessage,
  validateConversation,
  validateModelInfo,
  validatePerformanceMetrics,
  validateAppSettings,
  validateInferenceSettings,
};
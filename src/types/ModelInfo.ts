// Model information and management types
export interface ModelInfo {
  id: string;
  name: string;
  size: string;
  description: string;
  url: string;
  isInstalled: boolean;
  path?: string;
  version: string;
  memoryRequirement: number; // in MB
  performanceTarget: PerformanceTarget;
}

export interface PerformanceTarget {
  maxResponseTime: number; // in milliseconds
  maxMemoryUsage: number; // in MB
  tokensPerSecond: number; // expected performance
}

export interface ModelDownloadProgress {
  modelId: string;
  progress: number; // 0-100
  downloadedBytes: number;
  totalBytes: number;
  status: 'downloading' | 'paused' | 'completed' | 'error';
  error?: string;
}

export interface ModelValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fileSize?: number;
  checksum?: string;
}

// Model status enumeration
export enum ModelStatus {
  NOT_INSTALLED = 'not_installed',
  DOWNLOADING = 'downloading',
  INSTALLED = 'installed',
  LOADING = 'loading',
  LOADED = 'loaded',
  ERROR = 'error',
}

// Model validation function
export const validateModelInfo = (model: any): model is ModelInfo => {
  return (
    typeof model === 'object' &&
    typeof model.id === 'string' &&
    typeof model.name === 'string' &&
    typeof model.size === 'string' &&
    typeof model.description === 'string' &&
    typeof model.url === 'string' &&
    typeof model.isInstalled === 'boolean' &&
    typeof model.version === 'string' &&
    typeof model.memoryRequirement === 'number' &&
    typeof model.performanceTarget === 'object'
  );
};

// Helper function to create model info
export const createModelInfo = (
  id: string,
  name: string,
  size: string,
  description: string,
  url: string,
  version: string,
  memoryRequirement: number,
  performanceTarget: PerformanceTarget
): ModelInfo => ({
  id,
  name,
  size,
  description,
  url,
  isInstalled: false,
  version,
  memoryRequirement,
  performanceTarget,
});

// Helper to check if model meets performance requirements
export const meetsPerformanceRequirements = (
  model: ModelInfo,
  availableMemory: number
): boolean => {
  return availableMemory >= model.memoryRequirement;
};

// Helper to get model size in bytes
export const getModelSizeInBytes = (sizeString: string): number => {
  const match = sizeString.match(/^([\d.]+)\s*(GB|MB|KB)$/i);
  if (!match) return 0;
  
  const value = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  
  switch (unit) {
    case 'GB':
      return value * 1024 * 1024 * 1024;
    case 'MB':
      return value * 1024 * 1024;
    case 'KB':
      return value * 1024;
    default:
      return value;
  }
};
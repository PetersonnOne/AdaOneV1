// Model management utility functions
import { 
  ModelInfo, 
  ModelStatus, 
  ModelDownloadProgress,
  ModelValidationResult,
} from '../types';
import { modelManager } from '../services/ModelManager';
import { APP_CONFIG } from './constants';

// Model information utilities
export const getRecommendedModel = (availableMemory: number): string => {
  // Recommend model based on available system memory
  if (availableMemory >= APP_CONFIG.GEMMA_7B_MEMORY_LIMIT) {
    return APP_CONFIG.MODELS.GEMMA_7B.id;
  }
  return APP_CONFIG.MODELS.GEMMA_2B.id;
};

export const getModelDisplayName = (modelId: string): string => {
  switch (modelId) {
    case APP_CONFIG.MODELS.GEMMA_2B.id:
      return APP_CONFIG.MODELS.GEMMA_2B.name;
    case APP_CONFIG.MODELS.GEMMA_7B.id:
      return APP_CONFIG.MODELS.GEMMA_7B.name;
    default:
      return modelId;
  }
};

export const getModelDescription = (modelId: string): string => {
  switch (modelId) {
    case APP_CONFIG.MODELS.GEMMA_2B.id:
      return APP_CONFIG.MODELS.GEMMA_2B.description;
    case APP_CONFIG.MODELS.GEMMA_7B.id:
      return APP_CONFIG.MODELS.GEMMA_7B.description;
    default:
      return 'AI language model';
  }
};

export const getModelSize = (modelId: string): string => {
  switch (modelId) {
    case APP_CONFIG.MODELS.GEMMA_2B.id:
      return APP_CONFIG.MODELS.GEMMA_2B.size;
    case APP_CONFIG.MODELS.GEMMA_7B.id:
      return APP_CONFIG.MODELS.GEMMA_7B.size;
    default:
      return 'Unknown';
  }
};

// Model status utilities
export const getModelStatusDisplay = (status: ModelStatus): {
  label: string;
  color: string;
  icon: string;
  description: string;
} => {
  switch (status) {
    case ModelStatus.NOT_INSTALLED:
      return {
        label: 'Not Installed',
        color: '#8E8E93',
        icon: '📦',
        description: 'Model is available for download',
      };
    case ModelStatus.DOWNLOADING:
      return {
        label: 'Downloading',
        color: '#007AFF',
        icon: '⬇️',
        description: 'Model is being downloaded',
      };
    case ModelStatus.INSTALLED:
      return {
        label: 'Installed',
        color: '#34C759',
        icon: '✅',
        description: 'Model is ready to use',
      };
    case ModelStatus.LOADING:
      return {
        label: 'Loading',
        color: '#FF9500',
        icon: '⏳',
        description: 'Model is being loaded into memory',
      };
    case ModelStatus.LOADED:
      return {
        label: 'Ready',
        color: '#30D158',
        icon: '🚀',
        description: 'Model is loaded and ready for inference',
      };
    case ModelStatus.ERROR:
      return {
        label: 'Error',
        color: '#FF3B30',
        icon: '❌',
        description: 'Model has encountered an error',
      };
    default:
      return {
        label: 'Unknown',
        color: '#8E8E93',
        icon: '❓',
        description: 'Model status is unknown',
      };
  }
};

export const isModelReady = (status: ModelStatus): boolean => {
  return status === ModelStatus.LOADED || status === ModelStatus.INSTALLED;
};

export const canModelBeUsed = (status: ModelStatus): boolean => {
  return status === ModelStatus.INSTALLED || status === ModelStatus.LOADED;
};

// Download progress utilities
export const formatDownloadProgress = (progress: ModelDownloadProgress): {
  percentage: string;
  downloaded: string;
  total: string;
  speed?: string;
  eta?: string;
} => {
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return {
    percentage: `${progress.progress}%`,
    downloaded: formatBytes(progress.downloadedBytes),
    total: formatBytes(progress.totalBytes),
  };
};

export const getDownloadStatusMessage = (progress: ModelDownloadProgress): string => {
  switch (progress.status) {
    case 'downloading':
      return `Downloading... ${progress.progress}%`;
    case 'paused':
      return `Paused at ${progress.progress}%`;
    case 'completed':
      return 'Download completed';
    case 'error':
      return `Download failed: ${progress.error || 'Unknown error'}`;
    default:
      return 'Unknown status';
  }
};

// Model validation utilities
export const getValidationSummary = (result: ModelValidationResult): {
  status: 'valid' | 'warning' | 'error';
  message: string;
  details: string[];
} => {
  if (!result.isValid) {
    return {
      status: 'error',
      message: 'Model validation failed',
      details: result.errors,
    };
  }

  if (result.warnings.length > 0) {
    return {
      status: 'warning',
      message: 'Model validation passed with warnings',
      details: result.warnings,
    };
  }

  return {
    status: 'valid',
    message: 'Model validation passed',
    details: [],
  };
};

// Model comparison utilities
export const compareModels = (model1: ModelInfo, model2: ModelInfo): {
  performance: 'model1' | 'model2' | 'equal';
  memory: 'model1' | 'model2' | 'equal';
  size: 'model1' | 'model2' | 'equal';
  recommendation: string;
} => {
  const performance = model1.performanceTarget.tokensPerSecond > model2.performanceTarget.tokensPerSecond 
    ? 'model1' : model1.performanceTarget.tokensPerSecond < model2.performanceTarget.tokensPerSecond 
    ? 'model2' : 'equal';

  const memory = model1.memoryRequirement < model2.memoryRequirement 
    ? 'model1' : model1.memoryRequirement > model2.memoryRequirement 
    ? 'model2' : 'equal';

  const size1 = parseFloat(model1.size);
  const size2 = parseFloat(model2.size);
  const size = size1 < size2 ? 'model1' : size1 > size2 ? 'model2' : 'equal';

  let recommendation = '';
  if (performance === 'model1' && memory === 'model1') {
    recommendation = `${model1.name} is better for performance and memory efficiency`;
  } else if (performance === 'model2' && memory === 'model2') {
    recommendation = `${model2.name} is better for performance and memory efficiency`;
  } else if (performance === 'model1') {
    recommendation = `${model1.name} is faster but uses more memory`;
  } else if (performance === 'model2') {
    recommendation = `${model2.name} is faster but uses more memory`;
  } else if (memory === 'model1') {
    recommendation = `${model1.name} uses less memory but may be slower`;
  } else if (memory === 'model2') {
    recommendation = `${model2.name} uses less memory but may be slower`;
  } else {
    recommendation = 'Both models have similar characteristics';
  }

  return { performance, memory, size, recommendation };
};

// Model management workflows
export const downloadModelWithRetry = async (
  modelId: string,
  maxRetries: number = 3,
  onProgress?: (progress: ModelDownloadProgress) => void
): Promise<string> => {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Downloading model ${modelId}, attempt ${attempt}/${maxRetries}`);
      return await modelManager.downloadModel(modelId, onProgress);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');
      console.warn(`Download attempt ${attempt} failed:`, lastError.message);
      
      if (attempt < maxRetries) {
        // Wait before retry (exponential backoff)
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Download failed after all retries');
};

export const ensureModelAvailable = async (
  modelId: string,
  onProgress?: (progress: ModelDownloadProgress) => void
): Promise<string> => {
  // Check if model is already installed
  const isInstalled = await modelManager.isModelInstalled(modelId);
  if (isInstalled) {
    const modelPath = await modelManager.getModelPath(modelId);
    if (modelPath) {
      // Verify integrity
      const isValid = await modelManager.verifyModelIntegrity(modelId);
      if (isValid) {
        return modelPath;
      } else {
        console.warn(`Model ${modelId} is corrupted, re-downloading...`);
        await modelManager.deleteModel(modelId);
      }
    }
  }

  // Download model if not available or corrupted
  return await downloadModelWithRetry(modelId, 3, onProgress);
};

export const switchModel = async (
  fromModelId: string | null,
  toModelId: string,
  onProgress?: (progress: ModelDownloadProgress) => void
): Promise<{
  success: boolean;
  modelPath?: string;
  error?: string;
}> => {
  try {
    // Ensure target model is available
    const modelPath = await ensureModelAvailable(toModelId, onProgress);
    
    // In a real implementation, you would unload the current model here
    if (fromModelId) {
      console.log(`Switching from ${fromModelId} to ${toModelId}`);
    } else {
      console.log(`Loading model ${toModelId}`);
    }

    return {
      success: true,
      modelPath,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

// Storage management utilities
export const getModelStorageInfo = async (): Promise<{
  totalUsage: number;
  formattedUsage: string;
  modelCount: number;
  largestModel?: { id: string; size: number };
}> => {
  try {
    const totalUsage = await modelManager.getModelsStorageUsage();
    const installedModels = await modelManager.getInstalledModels();
    
    const formatBytes = (bytes: number): string => {
      if (bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
    };

    let largestModel: { id: string; size: number } | undefined;
    let maxSize = 0;

    for (const model of installedModels) {
      const modelPath = await modelManager.getModelPath(model.id);
      if (modelPath) {
        // In a real implementation, get actual file size
        const estimatedSize = parseFloat(model.size) * 1024 * 1024 * 1024; // Convert GB to bytes
        if (estimatedSize > maxSize) {
          maxSize = estimatedSize;
          largestModel = { id: model.id, size: estimatedSize };
        }
      }
    }

    return {
      totalUsage,
      formattedUsage: formatBytes(totalUsage),
      modelCount: installedModels.length,
      largestModel,
    };
  } catch (error) {
    console.error('Failed to get model storage info:', error);
    return {
      totalUsage: 0,
      formattedUsage: '0 B',
      modelCount: 0,
    };
  }
};

export const optimizeModelStorage = async (): Promise<{
  cleaned: boolean;
  freedSpace: number;
  actions: string[];
}> => {
  const actions: string[] = [];
  let freedSpace = 0;

  try {
    const usageBefore = await modelManager.getModelsStorageUsage();
    
    // Clean up temp files
    await modelManager.cleanupTempFiles();
    actions.push('Cleaned up temporary download files');
    
    // Optimize storage
    await modelManager.optimizeStorage();
    actions.push('Optimized model storage');
    
    const usageAfter = await modelManager.getModelsStorageUsage();
    freedSpace = usageBefore - usageAfter;
    
    if (freedSpace > 0) {
      actions.push(`Freed ${(freedSpace / (1024 * 1024)).toFixed(1)} MB of storage`);
    }

    return {
      cleaned: actions.length > 0,
      freedSpace,
      actions,
    };
  } catch (error) {
    console.error('Failed to optimize model storage:', error);
    return {
      cleaned: false,
      freedSpace: 0,
      actions: ['Failed to optimize storage'],
    };
  }
};

// Model health utilities
export const checkModelHealth = async (modelId: string): Promise<{
  status: 'healthy' | 'warning' | 'error';
  issues: string[];
  recommendations: string[];
}> => {
  const issues: string[] = [];
  const recommendations: string[] = [];

  try {
    // Check if model exists
    const isInstalled = await modelManager.isModelInstalled(modelId);
    if (!isInstalled) {
      issues.push('Model is not installed');
      recommendations.push('Download the model');
      return { status: 'error', issues, recommendations };
    }

    // Check model integrity
    const isValid = await modelManager.verifyModelIntegrity(modelId);
    if (!isValid) {
      issues.push('Model file is corrupted');
      recommendations.push('Re-download the model');
      return { status: 'error', issues, recommendations };
    }

    // Check model path accessibility
    const modelPath = await modelManager.getModelPath(modelId);
    if (!modelPath) {
      issues.push('Model path is not accessible');
      recommendations.push('Check file permissions');
      return { status: 'error', issues, recommendations };
    }

    // All checks passed
    return { status: 'healthy', issues, recommendations };

  } catch (error) {
    issues.push(`Health check failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    recommendations.push('Try restarting the app');
    return { status: 'error', issues, recommendations };
  }
};

// Export model management utilities
export const createModelSummary = (models: ModelInfo[]): {
  total: number;
  installed: number;
  available: number;
  totalSize: string;
  recommendations: string[];
} => {
  const installed = models.filter(m => m.isInstalled);
  const available = models.filter(m => !m.isInstalled);
  
  const totalSizeBytes = installed.reduce((sum, model) => {
    return sum + parseFloat(model.size) * 1024 * 1024 * 1024; // Convert GB to bytes
  }, 0);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const recommendations: string[] = [];
  
  if (installed.length === 0) {
    recommendations.push('Download at least one model to start using the app');
  }
  
  if (installed.length > 1) {
    recommendations.push('Consider removing unused models to save storage space');
  }
  
  const storagePercentage = (totalSizeBytes / (APP_CONFIG.TOTAL_STORAGE_LIMIT * 1024 * 1024)) * 100;
  if (storagePercentage > 80) {
    recommendations.push('Storage usage is high, consider optimizing');
  }

  return {
    total: models.length,
    installed: installed.length,
    available: available.length,
    totalSize: formatBytes(totalSizeBytes),
    recommendations,
  };
};
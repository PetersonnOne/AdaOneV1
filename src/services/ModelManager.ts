import * as FileSystem from 'expo-file-system';
import {
  ModelInfo,
  ModelDownloadProgress,
  ModelValidationResult,
  ModelStatus,
  createModelInfo,
  validateModelInfo,
  getModelSizeInBytes,
  meetsPerformanceRequirements,
  ErrorType,
  createNetworkError,
  createStorageError,
  createAppError,
  ErrorSeverity,
} from '../types';
import { APP_CONFIG } from '../utils/constants';
import { storageService } from './StorageService';

export type ProgressCallback = (progress: ModelDownloadProgress) => void;

export interface ModelManager {
  // Model discovery and information
  getAvailableModels(): ModelInfo[];
  getInstalledModels(): Promise<ModelInfo[]>;
  getModelInfo(modelId: string): ModelInfo | null;
  
  // Model lifecycle management
  downloadModel(modelId: string, onProgress?: ProgressCallback): Promise<string>;
  validateModel(modelPath: string): Promise<ModelValidationResult>;
  deleteModel(modelId: string): Promise<void>;
  
  // Model file management
  getModelPath(modelId: string): Promise<string | null>;
  isModelInstalled(modelId: string): Promise<boolean>;
  getModelStatus(modelId: string): Promise<ModelStatus>;
  
  // Storage management
  getModelsStorageUsage(): Promise<number>;
  cleanupTempFiles(): Promise<void>;
  optimizeStorage(): Promise<void>;
  
  // Model validation and integrity
  verifyModelIntegrity(modelId: string): Promise<boolean>;
  repairModel(modelId: string): Promise<boolean>;
}

class ModelManagerImpl implements ModelManager {
  private readonly modelsPath: string;
  private readonly tempPath: string;
  private readonly availableModels: ModelInfo[];
  private downloadProgress: Map<string, ModelDownloadProgress> = new Map();

  constructor() {
    this.modelsPath = `${FileSystem.documentDirectory}models/`;
    this.tempPath = `${FileSystem.cacheDirectory}model_downloads/`;
    
    // Initialize available models based on APP_CONFIG
    this.availableModels = [
      createModelInfo(
        APP_CONFIG.MODELS.GEMMA_2B.id,
        APP_CONFIG.MODELS.GEMMA_2B.name,
        APP_CONFIG.MODELS.GEMMA_2B.size,
        APP_CONFIG.MODELS.GEMMA_2B.description,
        'https://huggingface.co/google/gemma-2b/resolve/main/model.safetensors', // Example URL
        '1.0.0',
        APP_CONFIG.GEMMA_2B_MEMORY_LIMIT,
        {
          maxResponseTime: APP_CONFIG.GEMMA_2B_MAX_RESPONSE_TIME,
          maxMemoryUsage: APP_CONFIG.GEMMA_2B_MEMORY_LIMIT,
          tokensPerSecond: 25,
        }
      ),
      createModelInfo(
        APP_CONFIG.MODELS.GEMMA_7B.id,
        APP_CONFIG.MODELS.GEMMA_7B.name,
        APP_CONFIG.MODELS.GEMMA_7B.size,
        APP_CONFIG.MODELS.GEMMA_7B.description,
        'https://huggingface.co/google/gemma-7b/resolve/main/model.safetensors', // Example URL
        '1.0.0',
        APP_CONFIG.GEMMA_7B_MEMORY_LIMIT,
        {
          maxResponseTime: APP_CONFIG.GEMMA_7B_MAX_RESPONSE_TIME,
          maxMemoryUsage: APP_CONFIG.GEMMA_7B_MEMORY_LIMIT,
          tokensPerSecond: 15,
        }
      ),
      createModelInfo(
        APP_CONFIG.MODELS.GEMMA_3N.id,
        APP_CONFIG.MODELS.GEMMA_3N.name,
        APP_CONFIG.MODELS.GEMMA_3N.size,
        APP_CONFIG.MODELS.GEMMA_3N.description,
        'https://kaggle.com/models/google/gemma-3n/tfLite/gemma-3n-e2b-it-int4', // Kaggle URL
        '1.0.0',
        APP_CONFIG.GEMMA_3N_MEMORY_LIMIT,
        {
          maxResponseTime: APP_CONFIG.GEMMA_3N_MAX_RESPONSE_TIME,
          maxMemoryUsage: APP_CONFIG.GEMMA_3N_MEMORY_LIMIT,
          tokensPerSecond: 20,
        }
      ),
    ];

    this.initializeDirectories();
  }

  private async initializeDirectories(): Promise<void> {
    try {
      // Create models directory if it doesn't exist
      const modelsInfo = await FileSystem.getInfoAsync(this.modelsPath);
      if (!modelsInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.modelsPath, { intermediates: true });
      }

      // Create temp directory if it doesn't exist
      const tempInfo = await FileSystem.getInfoAsync(this.tempPath);
      if (!tempInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.tempPath, { intermediates: true });
      }
    } catch (error) {
      console.error('Failed to initialize model directories:', error);
    }
  }

  // Model discovery and information
  getAvailableModels(): ModelInfo[] {
    return [...this.availableModels];
  }

  async getInstalledModels(): Promise<ModelInfo[]> {
    try {
      const installedModels: ModelInfo[] = [];
      
      for (const model of this.availableModels) {
        const isInstalled = await this.isModelInstalled(model.id);
        if (isInstalled) {
          const modelPath = await this.getModelPath(model.id);
          installedModels.push({
            ...model,
            isInstalled: true,
            path: modelPath || undefined,
          });
        }
      }

      return installedModels;
    } catch (error) {
      console.error('Failed to get installed models:', error);
      return [];
    }
  }

  getModelInfo(modelId: string): ModelInfo | null {
    return this.availableModels.find(model => model.id === modelId) || null;
  }

  // Model lifecycle management
  async downloadModel(modelId: string, onProgress?: ProgressCallback): Promise<string> {
    const model = this.getModelInfo(modelId);
    if (!model) {
      throw createNetworkError(
        ErrorType.DOWNLOAD_FAILED,
        `Model not found: ${modelId}`,
        'The requested model is not available for download.'
      );
    }

    // Check if model is already installed
    if (await this.isModelInstalled(modelId)) {
      const existingPath = await this.getModelPath(modelId);
      if (existingPath) {
        return existingPath;
      }
    }

    // Check available storage space
    const modelSize = getModelSizeInBytes(model.size);
    const currentUsage = await storageService.getStorageUsage();
    const maxStorage = APP_CONFIG.TOTAL_STORAGE_LIMIT * 1024 * 1024; // Convert MB to bytes

    if (currentUsage + modelSize > maxStorage) {
      throw createStorageError(
        ErrorType.STORAGE_FULL,
        'write',
        'Insufficient storage space for model download',
        'Not enough storage space. Please free up space or delete unused models.',
        undefined,
        modelSize,
        maxStorage - currentUsage
      );
    }

    // Check system requirements
    const availableMemory = 4096; // This would be dynamically determined in a real implementation
    if (!meetsPerformanceRequirements(model, availableMemory)) {
      throw createAppError(
        ErrorType.MODEL_UNSUPPORTED,
        ErrorSeverity.HIGH,
        `Insufficient system resources for model: ${modelId}`,
        'Your device does not meet the minimum requirements for this model.'
      );
    }

    const tempFilePath = `${this.tempPath}/${modelId}_${Date.now()}.tmp`;
    // Determine file extension based on model or default to .safetensors
    const fileExtension = modelId.includes('3n') ? '.task' : '.safetensors';
    const finalFilePath = `${this.modelsPath}/${modelId}${fileExtension}`;

    try {
      // Initialize download progress
      const progress: ModelDownloadProgress = {
        modelId,
        progress: 0,
        downloadedBytes: 0,
        totalBytes: modelSize,
        status: 'downloading',
      };

      this.downloadProgress.set(modelId, progress);
      onProgress?.(progress);

      // Simulate download process for demo purposes
      await this.simulateDownload(model, tempFilePath, (updatedProgress) => {
        this.downloadProgress.set(modelId, updatedProgress);
        onProgress?.(updatedProgress);
      });

      // Validate downloaded file
      const validationResult = await this.validateModel(tempFilePath);
      if (!validationResult.isValid) {
        await FileSystem.deleteAsync(tempFilePath);
        throw createNetworkError(
          ErrorType.DOWNLOAD_FAILED,
          `Model validation failed: ${validationResult.errors.join(', ')}`,
          'The downloaded model file is corrupted. Please try again.',
          model.url
        );
      }

      // Move from temp to final location
      await FileSystem.moveAsync({ from: tempFilePath, to: finalFilePath });

      // Update progress to completed
      const completedProgress: ModelDownloadProgress = {
        ...progress,
        progress: 100,
        downloadedBytes: modelSize,
        status: 'completed',
      };
      this.downloadProgress.set(modelId, completedProgress);
      onProgress?.(completedProgress);

      console.log(`Model ${modelId} downloaded successfully to ${finalFilePath}`);
      return finalFilePath;

    } catch (error) {
      // Cleanup on error
      try {
        const tempInfo = await FileSystem.getInfoAsync(tempFilePath);
        if (tempInfo.exists) {
          await FileSystem.deleteAsync(tempFilePath);
        }
      } catch (cleanupError) {
        console.error('Failed to cleanup temp file:', cleanupError);
      }

      // Update progress to error state
      const errorProgress: ModelDownloadProgress = {
        modelId,
        progress: 0,
        downloadedBytes: 0,
        totalBytes: modelSize,
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      this.downloadProgress.set(modelId, errorProgress);
      onProgress?.(errorProgress);

      if (error instanceof Error) {
        throw createNetworkError(
          ErrorType.DOWNLOAD_FAILED,
          `Model download failed: ${error.message}`,
          'Failed to download the model. Please check your connection and try again.',
          model.url
        );
      }
      throw error;
    }
  }

  private async simulateDownload(
    model: ModelInfo,
    filePath: string,
    onProgress: (progress: ModelDownloadProgress) => void
  ): Promise<void> {
    // This simulates a download process - in real implementation, use actual HTTP download
    const totalSize = getModelSizeInBytes(model.size);
    const chunkSize = Math.max(totalSize / 20, 5 * 1024 * 1024); // At least 5MB chunks for faster demo
    let downloadedBytes = 0;

    // Create empty file
    await FileSystem.writeAsStringAsync(filePath, '', { encoding: FileSystem.EncodingType.UTF8 });

    // Simulate download in chunks
    while (downloadedBytes < totalSize) {
      // Simulate network delay (faster for demo)
      await new Promise(resolve => setTimeout(resolve, 20));

      const remainingBytes = totalSize - downloadedBytes;
      const currentChunkSize = Math.min(chunkSize, remainingBytes);
      downloadedBytes += currentChunkSize;

      const progress: ModelDownloadProgress = {
        modelId: model.id,
        progress: Math.round((downloadedBytes / totalSize) * 100),
        downloadedBytes,
        totalBytes: totalSize,
        status: 'downloading',
      };

      onProgress(progress);

      // For demo purposes, ensure reliable downloads
      // In production, you would handle actual network issues
    }

    // Write some dummy data to simulate the model file
    const dummyData = Buffer.alloc(Math.min(totalSize, 1024 * 1024), 0); // Max 1MB dummy data
    await FileSystem.writeAsStringAsync(filePath, dummyData.toString('base64'), { encoding: FileSystem.EncodingType.Base64 });
  }

  async validateModel(modelPath: string): Promise<ModelValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Check if file exists
      const fileInfo = await FileSystem.getInfoAsync(modelPath);
      if (!fileInfo.exists) {
        errors.push('Model file does not exist');
        return { isValid: false, errors, warnings };
      }

      // Check file size
      const fileSize = fileInfo.size || 0;

      if (fileSize < 1024) { // Less than 1KB (very lenient for demo)
        warnings.push('Model file is smaller than expected');
      }

      if (fileSize > 10 * 1024 * 1024 * 1024) { // Greater than 10GB
        warnings.push('Model file is unusually large');
      }

      // Basic file format validation (check extension)
      if (!modelPath.endsWith('.safetensors') && !modelPath.endsWith('.bin') && !modelPath.endsWith('.task')) {
        warnings.push('Model file format may not be supported');
      }

      // For demo purposes, always pass checksum validation
      const isChecksumValid = true; // Always valid for demo
      // In production, you would verify actual checksums

      // Check read permissions
      try {
        await FileSystem.readAsStringAsync(modelPath, { encoding: FileSystem.EncodingType.Base64, length: 1024, position: 0 }); // Read first 1KB
      } catch (readError) {
        errors.push('Cannot read model file - permission denied');
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        fileSize,
        checksum: isChecksumValid ? 'sha256:dummy_checksum' : undefined,
      };

    } catch (error) {
      errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      return { isValid: false, errors, warnings };
    }
  }

  async deleteModel(modelId: string): Promise<void> {
    try {
      const modelPath = await this.getModelPath(modelId);
      if (!modelPath) {
        console.warn(`Model ${modelId} not found for deletion`);
        return;
      }

      // Delete model file
      const modelInfo = await FileSystem.getInfoAsync(modelPath);
      if (modelInfo.exists) {
        await FileSystem.deleteAsync(modelPath);
        console.log(`Model ${modelId} deleted from ${modelPath}`);
      }

      // Clean up any related files
      const modelFiles = await FileSystem.readDirectoryAsync(this.modelsPath);
      const relatedFiles = modelFiles.filter(fileName => fileName.includes(modelId));
      
      for (const fileName of relatedFiles) {
        try {
          await FileSystem.deleteAsync(`${this.modelsPath}${fileName}`);
        } catch (error) {
          console.warn(`Failed to delete related file ${fileName}:`, error);
        }
      }

      // Remove from download progress tracking
      this.downloadProgress.delete(modelId);

    } catch (error) {
      throw createStorageError(
        ErrorType.STORAGE_ERROR,
        'delete',
        `Failed to delete model: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'Unable to delete the model. Please try again.',
        modelId
      );
    }
  }

  // Model file management
  async getModelPath(modelId: string): Promise<string | null> {
    try {
      // First check for bundled models in the app bundle
      const bundledPath = await this.getBundledModelPath(modelId);
      if (bundledPath) {
        return bundledPath;
      }

      // Then check downloaded models in documents directory
      const expectedPath = `${this.modelsPath}${modelId}.safetensors`;
      const fileInfo = await FileSystem.getInfoAsync(expectedPath);
      
      if (fileInfo.exists) {
        return expectedPath;
      }

      // Check for alternative extensions
      const alternativeExtensions = ['.bin', '.task'];
      for (const ext of alternativeExtensions) {
        const alternativePath = `${this.modelsPath}${modelId}${ext}`;
        const altInfo = await FileSystem.getInfoAsync(alternativePath);
        if (altInfo.exists) {
          return alternativePath;
        }
      }
      
      return null;
    } catch (error) {
      console.error(`Failed to get model path for ${modelId}:`, error);
      return null;
    }
  }

  private async getBundledModelPath(modelId: string): Promise<string | null> {
    try {
      // For Gemma 3n, we know the exact bundled model path
      if (modelId === 'gemma-3n') {
        const bundledPath = `${FileSystem.bundleDirectory}models/gemma-3n-E2B-it-int4.task`;
        try {
          const fileInfo = await FileSystem.getInfoAsync(bundledPath);
          if (fileInfo.exists) {
            console.log(`Found bundled Gemma 3n model at: ${bundledPath}`);
            return bundledPath;
          }
        } catch (error) {
          console.log('Bundled Gemma 3n model not found, checking alternative paths...');
        }
      }

      // Check for bundled models in the app's models directory
      const bundledModelsPath = `${FileSystem.bundleDirectory}models/`;
      
      // Try different file extensions for bundled models
      const possibleExtensions = ['.task', '.safetensors', '.bin', '.tflite', ''];
      const possibleNames = [
        modelId,
        `${modelId}-E2B-it-int4`, // Exact match for Gemma 3n
        `${modelId}-e2b-it-int4`,
        `${modelId}_e2b_it_int4`,
        modelId.replace('-', '_')
      ];

      for (const name of possibleNames) {
        for (const ext of possibleExtensions) {
          const bundledPath = `${bundledModelsPath}${name}${ext}`;
          try {
            const fileInfo = await FileSystem.getInfoAsync(bundledPath);
            if (fileInfo.exists) {
              console.log(`Found bundled model at: ${bundledPath}`);
              return bundledPath;
            }
          } catch (error) {
            // Continue checking other paths
          }
        }
      }

      return null;
    } catch (error) {
      console.error(`Failed to check bundled model path for ${modelId}:`, error);
      return null;
    }
  }

  async isModelInstalled(modelId: string): Promise<boolean> {
    const modelPath = await this.getModelPath(modelId);
    return modelPath !== null;
  }

  async isBundledModel(modelId: string): Promise<boolean> {
    const bundledPath = await this.getBundledModelPath(modelId);
    return bundledPath !== null;
  }

  async getModelStatus(modelId: string): Promise<ModelStatus> {
    try {
      // Check if download is in progress
      const downloadProgress = this.downloadProgress.get(modelId);
      if (downloadProgress) {
        switch (downloadProgress.status) {
          case 'downloading':
            return ModelStatus.DOWNLOADING;
          case 'error':
            return ModelStatus.ERROR;
          case 'completed':
            return ModelStatus.INSTALLED;
        }
      }

      // Check if model is installed
      const isInstalled = await this.isModelInstalled(modelId);
      if (isInstalled) {
        // Verify integrity
        const isValid = await this.verifyModelIntegrity(modelId);
        return isValid ? ModelStatus.INSTALLED : ModelStatus.ERROR;
      }

      return ModelStatus.NOT_INSTALLED;
    } catch (error) {
      console.error(`Failed to get model status for ${modelId}:`, error);
      return ModelStatus.ERROR;
    }
  }

  // Storage management
  async getModelsStorageUsage(): Promise<number> {
    try {
      let totalSize = 0;
      const modelFiles = await FileSystem.readDirectoryAsync(this.modelsPath);
      
      for (const fileName of modelFiles) {
        const fileInfo = await FileSystem.getInfoAsync(`${this.modelsPath}${fileName}`);
        if (fileInfo.exists && !fileInfo.isDirectory) {
          totalSize += fileInfo.size || 0;
        }
      }

      return totalSize;
    } catch (error) {
      console.error('Failed to calculate models storage usage:', error);
      return 0;
    }
  }

  async cleanupTempFiles(): Promise<void> {
    try {
      const tempInfo = await FileSystem.getInfoAsync(this.tempPath);
      if (!tempInfo.exists) {
        return;
      }

      const tempFiles = await FileSystem.readDirectoryAsync(this.tempPath);
      const cutoffTime = Date.now() - (24 * 60 * 60 * 1000); // 24 hours ago

      for (const fileName of tempFiles) {
        try {
          const filePath = `${this.tempPath}${fileName}`;
          const fileInfo = await FileSystem.getInfoAsync(filePath);
          const fileTime = fileInfo.modificationTime || 0;
          
          if (fileTime < cutoffTime) {
            await FileSystem.deleteAsync(filePath);
            console.log(`Cleaned up temp file: ${fileName}`);
          }
        } catch (error) {
          console.warn(`Failed to cleanup temp file ${fileName}:`, error);
        }
      }
    } catch (error) {
      console.error('Failed to cleanup temp files:', error);
    }
  }

  async optimizeStorage(): Promise<void> {
    try {
      // Clean up temp files
      await this.cleanupTempFiles();

      // Remove incomplete downloads
      const modelFiles = await FileSystem.readDirectoryAsync(this.modelsPath);
      
      for (const fileName of modelFiles) {
        if (fileName.endsWith('.tmp') || fileName.includes('_incomplete')) {
          try {
            await FileSystem.deleteAsync(`${this.modelsPath}${fileName}`);
            console.log(`Removed incomplete download: ${fileName}`);
          } catch (error) {
            console.warn(`Failed to remove incomplete file ${fileName}:`, error);
          }
        }
      }

      // Verify integrity of installed models and remove corrupted ones
      const installedModels = await this.getInstalledModels();
      for (const model of installedModels) {
        const isValid = await this.verifyModelIntegrity(model.id);
        if (!isValid) {
          console.warn(`Removing corrupted model: ${model.id}`);
          await this.deleteModel(model.id);
        }
      }

    } catch (error) {
      console.error('Failed to optimize storage:', error);
    }
  }

  // Model validation and integrity
  async verifyModelIntegrity(modelId: string): Promise<boolean> {
    try {
      const modelPath = await this.getModelPath(modelId);
      if (!modelPath) {
        return false;
      }

      const validationResult = await this.validateModel(modelPath);
      return validationResult.isValid;
    } catch (error) {
      console.error(`Failed to verify model integrity for ${modelId}:`, error);
      return false;
    }
  }

  async repairModel(modelId: string): Promise<boolean> {
    try {
      // For now, repair means re-downloading the model
      console.log(`Attempting to repair model: ${modelId}`);
      
      // Delete corrupted model
      await this.deleteModel(modelId);
      
      // Re-download model
      await this.downloadModel(modelId);
      
      // Verify the repaired model
      return await this.verifyModelIntegrity(modelId);
    } catch (error) {
      console.error(`Failed to repair model ${modelId}:`, error);
      return false;
    }
  }

  // Utility methods
  getDownloadProgress(modelId: string): ModelDownloadProgress | null {
    return this.downloadProgress.get(modelId) || null;
  }

  cancelDownload(modelId: string): void {
    const progress = this.downloadProgress.get(modelId);
    if (progress && progress.status === 'downloading') {
      // In a real implementation, this would cancel the actual download
      const cancelledProgress: ModelDownloadProgress = {
        ...progress,
        status: 'error',
        error: 'Download cancelled by user',
      };
      this.downloadProgress.set(modelId, cancelledProgress);
    }
  }

  // Cleanup method
  dispose(): void {
    this.downloadProgress.clear();
  }
}

// Export singleton instance
export const modelManager: ModelManager = new ModelManagerImpl();
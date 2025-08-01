import RNFS from 'react-native-fs';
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
    this.modelsPath = `${RNFS.DocumentDirectoryPath}/models`;
    this.tempPath = `${RNFS.CachesDirectoryPath}/model_downloads`;
    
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
    ];

    this.initializeDirectories();
  }

  private async initializeDirectories(): Promise<void> {
    try {
      // Create models directory if it doesn't exist
      const modelsExists = await RNFS.exists(this.modelsPath);
      if (!modelsExists) {
        await RNFS.mkdir(this.modelsPath);
      }

      // Create temp directory if it doesn't exist
      const tempExists = await RNFS.exists(this.tempPath);
      if (!tempExists) {
        await RNFS.mkdir(this.tempPath);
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
    const finalFilePath = `${this.modelsPath}/${modelId}.safetensors`;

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

      // Simulate download process (in real implementation, this would use actual HTTP download)
      await this.simulateDownload(model, tempFilePath, (updatedProgress) => {
        this.downloadProgress.set(modelId, updatedProgress);
        onProgress?.(updatedProgress);
      });

      // Validate downloaded file
      const validationResult = await this.validateModel(tempFilePath);
      if (!validationResult.isValid) {
        await RNFS.unlink(tempFilePath);
        throw createNetworkError(
          ErrorType.DOWNLOAD_FAILED,
          `Model validation failed: ${validationResult.errors.join(', ')}`,
          'The downloaded model file is corrupted. Please try again.',
          model.url
        );
      }

      // Move from temp to final location
      await RNFS.moveFile(tempFilePath, finalFilePath);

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
        if (await RNFS.exists(tempFilePath)) {
          await RNFS.unlink(tempFilePath);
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
    const chunkSize = Math.max(totalSize / 100, 1024 * 1024); // At least 1MB chunks
    let downloadedBytes = 0;

    // Create empty file
    await RNFS.writeFile(filePath, '', 'utf8');

    // Simulate download in chunks
    while (downloadedBytes < totalSize) {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 50));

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

      // Simulate potential network interruption (5% chance)
      if (Math.random() < 0.05) {
        throw new Error('Network connection interrupted');
      }
    }

    // Write some dummy data to simulate the model file
    const dummyData = Buffer.alloc(Math.min(totalSize, 1024 * 1024), 0); // Max 1MB dummy data
    await RNFS.writeFile(filePath, dummyData.toString('base64'), 'base64');
  }

  async validateModel(modelPath: string): Promise<ModelValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      // Check if file exists
      const exists = await RNFS.exists(modelPath);
      if (!exists) {
        errors.push('Model file does not exist');
        return { isValid: false, errors, warnings };
      }

      // Check file size
      const stat = await RNFS.stat(modelPath);
      const fileSize = stat.size;

      if (fileSize < 1024 * 1024) { // Less than 1MB
        errors.push('Model file is too small to be valid');
      }

      if (fileSize > 10 * 1024 * 1024 * 1024) { // Greater than 10GB
        warnings.push('Model file is unusually large');
      }

      // Basic file format validation (check extension)
      if (!modelPath.endsWith('.safetensors') && !modelPath.endsWith('.bin')) {
        warnings.push('Model file format may not be supported');
      }

      // Simulate checksum validation (in real implementation, verify actual checksum)
      const isChecksumValid = Math.random() > 0.1; // 90% success rate
      if (!isChecksumValid) {
        errors.push('Model file checksum validation failed');
      }

      // Check read permissions
      try {
        await RNFS.read(modelPath, 1024, 0, 'base64'); // Read first 1KB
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
      if (await RNFS.exists(modelPath)) {
        await RNFS.unlink(modelPath);
        console.log(`Model ${modelId} deleted from ${modelPath}`);
      }

      // Clean up any related files
      const modelFiles = await RNFS.readDir(this.modelsPath);
      const relatedFiles = modelFiles.filter(file => file.name.includes(modelId));
      
      for (const file of relatedFiles) {
        try {
          await RNFS.unlink(file.path);
        } catch (error) {
          console.warn(`Failed to delete related file ${file.path}:`, error);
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
      const expectedPath = `${this.modelsPath}/${modelId}.safetensors`;
      const exists = await RNFS.exists(expectedPath);
      
      if (exists) {
        return expectedPath;
      }

      // Check for alternative extensions
      const alternativePath = `${this.modelsPath}/${modelId}.bin`;
      const altExists = await RNFS.exists(alternativePath);
      
      return altExists ? alternativePath : null;
    } catch (error) {
      console.error(`Failed to get model path for ${modelId}:`, error);
      return null;
    }
  }

  async isModelInstalled(modelId: string): Promise<boolean> {
    const modelPath = await this.getModelPath(modelId);
    return modelPath !== null;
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
      const modelFiles = await RNFS.readDir(this.modelsPath);
      
      for (const file of modelFiles) {
        if (file.isFile()) {
          totalSize += file.size;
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
      const tempExists = await RNFS.exists(this.tempPath);
      if (!tempExists) {
        return;
      }

      const tempFiles = await RNFS.readDir(this.tempPath);
      const cutoffTime = Date.now() - (24 * 60 * 60 * 1000); // 24 hours ago

      for (const file of tempFiles) {
        try {
          const stat = await RNFS.stat(file.path);
          const fileTime = new Date(stat.mtime).getTime();
          
          if (fileTime < cutoffTime) {
            await RNFS.unlink(file.path);
            console.log(`Cleaned up temp file: ${file.name}`);
          }
        } catch (error) {
          console.warn(`Failed to cleanup temp file ${file.name}:`, error);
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
      const modelFiles = await RNFS.readDir(this.modelsPath);
      
      for (const file of modelFiles) {
        if (file.name.endsWith('.tmp') || file.name.includes('_incomplete')) {
          try {
            await RNFS.unlink(file.path);
            console.log(`Removed incomplete download: ${file.name}`);
          } catch (error) {
            console.warn(`Failed to remove incomplete file ${file.name}:`, error);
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
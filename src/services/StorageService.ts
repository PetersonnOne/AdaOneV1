import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import {
  Conversation,
  Message,
  AppSettings,
  PerformanceMetrics,
  ModelInfo,
  StorageError,
  ErrorType,
  ErrorSeverity,
  createStorageError,
  validateConversation,
  validateMessage,
  validateAppSettings,
  validatePerformanceMetrics,
} from '../types';
import { STORAGE_KEYS, APP_CONFIG } from '../utils/constants';

export interface StorageService {
  // Conversation management
  saveConversation(conversation: Conversation): Promise<void>;
  loadConversation(conversationId: string): Promise<Conversation | null>;
  loadAllConversations(): Promise<Conversation[]>;
  deleteConversation(conversationId: string): Promise<void>;
  
  // Settings management
  saveSettings(settings: AppSettings): Promise<void>;
  loadSettings(): Promise<AppSettings | null>;
  
  // Performance metrics
  savePerformanceMetrics(metrics: PerformanceMetrics[]): Promise<void>;
  loadPerformanceMetrics(): Promise<PerformanceMetrics[]>;
  
  // File system operations
  saveModelFile(modelId: string, filePath: string, data: ArrayBuffer): Promise<string>;
  loadModelFile(modelId: string): Promise<string | null>;
  deleteModelFile(modelId: string): Promise<void>;
  getModelFilePath(modelId: string): Promise<string>;
  
  // Storage management
  getStorageUsage(): Promise<number>;
  clearCache(): Promise<void>;
  exportData(): Promise<string>;
  importData(data: string): Promise<void>;
  
  // Validation and error handling
  validateStorageIntegrity(): Promise<boolean>;
  repairCorruptedData(): Promise<void>;
}

class StorageServiceImpl implements StorageService {
  private readonly modelStoragePath: string;
  private readonly maxStorageSize = APP_CONFIG.TOTAL_STORAGE_LIMIT * 1024 * 1024; // Convert MB to bytes

  constructor() {
    this.modelStoragePath = `${FileSystem.documentDirectory}models/`;
    this.initializeStorage();
  }

  private async initializeStorage(): Promise<void> {
    try {
      // Create models directory if it doesn't exist
      const modelDirInfo = await FileSystem.getInfoAsync(this.modelStoragePath);
      if (!modelDirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.modelStoragePath, { intermediates: true });
      }
    } catch (error) {
      console.error('Failed to initialize storage:', error);
    }
  }

  // Conversation management
  async saveConversation(conversation: Conversation): Promise<void> {
    try {
      if (!validateConversation(conversation)) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          'Invalid conversation data',
          'Failed to save conversation due to invalid data',
          undefined,
          undefined,
          undefined
        );
      }

      const conversationsKey = STORAGE_KEYS.CONVERSATIONS;
      const existingConversations = await this.loadAllConversations();
      
      // Update existing conversation or add new one
      const updatedConversations = existingConversations.filter(c => c.id !== conversation.id);
      updatedConversations.push({
        ...conversation,
        updatedAt: new Date(),
      });

      await AsyncStorage.setItem(conversationsKey, JSON.stringify(updatedConversations));
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Failed to save conversation: ${error.message}`,
          'Unable to save conversation. Please try again.',
          `conversation_${conversation.id}`
        );
      }
      throw error;
    }
  }

  async loadConversation(conversationId: string): Promise<Conversation | null> {
    try {
      const conversations = await this.loadAllConversations();
      const conversation = conversations.find(c => c.id === conversationId);
      return conversation || null;
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'read',
          `Failed to load conversation: ${error.message}`,
          'Unable to load conversation. Please try again.',
          `conversation_${conversationId}`
        );
      }
      throw error;
    }
  }

  async loadAllConversations(): Promise<Conversation[]> {
    try {
      const conversationsKey = STORAGE_KEYS.CONVERSATIONS;
      const data = await AsyncStorage.getItem(conversationsKey);
      
      if (!data) {
        return [];
      }

      const parsed = JSON.parse(data);
      
      // Validate and filter valid conversations
      const validConversations = parsed.filter((conv: any) => {
        // Convert date strings back to Date objects
        if (conv.createdAt) conv.createdAt = new Date(conv.createdAt);
        if (conv.updatedAt) conv.updatedAt = new Date(conv.updatedAt);
        if (conv.messages) {
          conv.messages = conv.messages.map((msg: any) => ({
            ...msg,
            timestamp: new Date(msg.timestamp),
          }));
        }
        
        return validateConversation(conv);
      });

      return validConversations;
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'read',
          `Failed to load conversations: ${error.message}`,
          'Unable to load conversations. Please try again.'
        );
      }
      throw error;
    }
  }

  async deleteConversation(conversationId: string): Promise<void> {
    try {
      const conversations = await this.loadAllConversations();
      const filteredConversations = conversations.filter(c => c.id !== conversationId);
      
      const conversationsKey = STORAGE_KEYS.CONVERSATIONS;
      await AsyncStorage.setItem(conversationsKey, JSON.stringify(filteredConversations));
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'delete',
          `Failed to delete conversation: ${error.message}`,
          'Unable to delete conversation. Please try again.',
          `conversation_${conversationId}`
        );
      }
      throw error;
    }
  }

  // Settings management
  async saveSettings(settings: AppSettings): Promise<void> {
    try {
      const validation = validateAppSettings(settings);
      if (!validation.isValid) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Invalid settings: ${validation.errors.join(', ')}`,
          'Failed to save settings due to invalid configuration'
        );
      }

      const settingsKey = STORAGE_KEYS.SETTINGS;
      await AsyncStorage.setItem(settingsKey, JSON.stringify(settings));
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Failed to save settings: ${error.message}`,
          'Unable to save settings. Please try again.'
        );
      }
      throw error;
    }
  }

  async loadSettings(): Promise<AppSettings | null> {
    try {
      const settingsKey = STORAGE_KEYS.SETTINGS;
      const data = await AsyncStorage.getItem(settingsKey);
      
      if (!data) {
        return null;
      }

      const parsed = JSON.parse(data);
      const validation = validateAppSettings(parsed);
      
      if (!validation.isValid) {
        console.warn('Invalid settings found, returning null:', validation.errors);
        return null;
      }

      return parsed;
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'read',
          `Failed to load settings: ${error.message}`,
          'Unable to load settings. Using defaults.'
        );
      }
      throw error;
    }
  }

  // Performance metrics
  async savePerformanceMetrics(metrics: PerformanceMetrics[]): Promise<void> {
    try {
      // Validate all metrics
      const invalidMetrics = metrics.filter(m => !validatePerformanceMetrics(m));
      if (invalidMetrics.length > 0) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          'Invalid performance metrics data',
          'Failed to save performance metrics due to invalid data'
        );
      }

      // Keep only recent metrics (last 1000 entries to prevent storage bloat)
      const recentMetrics = metrics.slice(-1000);
      
      const metricsKey = STORAGE_KEYS.PERFORMANCE_METRICS;
      await AsyncStorage.setItem(metricsKey, JSON.stringify(recentMetrics));
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Failed to save performance metrics: ${error.message}`,
          'Unable to save performance data.'
        );
      }
      throw error;
    }
  }

  async loadPerformanceMetrics(): Promise<PerformanceMetrics[]> {
    try {
      const metricsKey = STORAGE_KEYS.PERFORMANCE_METRICS;
      const data = await AsyncStorage.getItem(metricsKey);
      
      if (!data) {
        return [];
      }

      const parsed = JSON.parse(data);
      
      // Convert timestamp strings back to Date objects and validate
      const validMetrics = parsed
        .map((metric: any) => ({
          ...metric,
          timestamp: new Date(metric.timestamp),
        }))
        .filter((metric: any) => validatePerformanceMetrics(metric));

      return validMetrics;
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'read',
          `Failed to load performance metrics: ${error.message}`,
          'Unable to load performance data.'
        );
      }
      throw error;
    }
  }

  // File system operations for models
  async saveModelFile(modelId: string, fileName: string, data: ArrayBuffer): Promise<string> {
    try {
      const filePath = `${this.modelStoragePath}/${modelId}_${fileName}`;
      
      // Check available storage space
      const currentUsage = await this.getStorageUsage();
      const fileSize = data.byteLength;
      
      if (currentUsage + fileSize > this.maxStorageSize) {
        throw createStorageError(
          ErrorType.STORAGE_FULL,
          'write',
          'Insufficient storage space for model file',
          'Not enough storage space. Please free up space or delete unused models.',
          filePath,
          fileSize,
          this.maxStorageSize - currentUsage
        );
      }

      // Convert ArrayBuffer to base64 for Expo FileSystem
      const uint8Array = new Uint8Array(data);
      const base64Data = Buffer.from(uint8Array).toString('base64');
      
      await FileSystem.writeAsStringAsync(filePath, base64Data, { encoding: FileSystem.EncodingType.Base64 });
      return filePath;
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Failed to save model file: ${error.message}`,
          'Unable to save model file. Please try again.',
          `${modelId}_${fileName}`
        );
      }
      throw error;
    }
  }

  async loadModelFile(modelId: string): Promise<string | null> {
    try {
      const modelFiles = await FileSystem.readDirectoryAsync(this.modelStoragePath);
      const modelFileName = modelFiles.find(fileName => fileName.startsWith(`${modelId}_`));
      
      if (!modelFileName) {
        return null;
      }

      return `${this.modelStoragePath}${modelFileName}`;
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'read',
          `Failed to load model file: ${error.message}`,
          'Unable to load model file. Please try again.',
          modelId
        );
      }
      throw error;
    }
  }

  async deleteModelFile(modelId: string): Promise<void> {
    try {
      const modelFiles = await FileSystem.readDirectoryAsync(this.modelStoragePath);
      const filesToDelete = modelFiles.filter(fileName => fileName.startsWith(`${modelId}_`));
      
      for (const fileName of filesToDelete) {
        await FileSystem.deleteAsync(`${this.modelStoragePath}${fileName}`);
      }
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'delete',
          `Failed to delete model file: ${error.message}`,
          'Unable to delete model file. Please try again.',
          modelId
        );
      }
      throw error;
    }
  }

  async getModelFilePath(modelId: string): Promise<string> {
    const filePath = await this.loadModelFile(modelId);
    if (!filePath) {
      throw createStorageError(
        ErrorType.STORAGE_ERROR,
        'read',
        `Model file not found: ${modelId}`,
        'Model file not found. Please download the model first.',
        modelId
      );
    }
    return filePath;
  }

  // Storage management
  async getStorageUsage(): Promise<number> {
    try {
      let totalSize = 0;

      // Calculate AsyncStorage usage (approximate)
      const keys = await AsyncStorage.getAllKeys();
      for (const key of keys) {
        const value = await AsyncStorage.getItem(key);
        if (value) {
          totalSize += Buffer.byteLength(value, 'utf8');
        }
      }

      // Calculate model files usage
      const modelDirInfo = await FileSystem.getInfoAsync(this.modelStoragePath);
      if (modelDirInfo.exists) {
        const modelFiles = await FileSystem.readDirectoryAsync(this.modelStoragePath);
        for (const fileName of modelFiles) {
          const fileInfo = await FileSystem.getInfoAsync(`${this.modelStoragePath}${fileName}`);
          if (fileInfo.exists && !fileInfo.isDirectory) {
            totalSize += fileInfo.size || 0;
          }
        }
      }

      return totalSize;
    } catch (error) {
      console.error('Failed to calculate storage usage:', error);
      return 0;
    }
  }

  async clearCache(): Promise<void> {
    try {
      // Clear performance metrics (keep settings and conversations)
      await AsyncStorage.removeItem(STORAGE_KEYS.PERFORMANCE_METRICS);
      
      // Clear any temporary files
      const cacheDir = FileSystem.cacheDirectory;
      if (cacheDir) {
        const tempFiles = await FileSystem.readDirectoryAsync(cacheDir);
        for (const fileName of tempFiles) {
          if (fileName.includes('temp') || fileName.includes('cache')) {
            await FileSystem.deleteAsync(`${cacheDir}${fileName}`);
          }
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'delete',
          `Failed to clear cache: ${error.message}`,
          'Unable to clear cache. Please try again.'
        );
      }
      throw error;
    }
  }

  async exportData(): Promise<string> {
    try {
      const conversations = await this.loadAllConversations();
      const settings = await this.loadSettings();
      const metrics = await this.loadPerformanceMetrics();

      const exportData = {
        conversations,
        settings,
        metrics: metrics.slice(-100), // Export only recent metrics
        exportDate: new Date().toISOString(),
        version: '1.0.0',
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'read',
          `Failed to export data: ${error.message}`,
          'Unable to export data. Please try again.'
        );
      }
      throw error;
    }
  }

  async importData(data: string): Promise<void> {
    try {
      const parsed = JSON.parse(data);
      
      if (parsed.conversations && Array.isArray(parsed.conversations)) {
        for (const conversation of parsed.conversations) {
          if (validateConversation(conversation)) {
            await this.saveConversation(conversation);
          }
        }
      }

      if (parsed.settings && validateAppSettings(parsed.settings).isValid) {
        await this.saveSettings(parsed.settings);
      }

      if (parsed.metrics && Array.isArray(parsed.metrics)) {
        const validMetrics = parsed.metrics.filter((m: any) => validatePerformanceMetrics(m));
        if (validMetrics.length > 0) {
          await this.savePerformanceMetrics(validMetrics);
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Failed to import data: ${error.message}`,
          'Unable to import data. Please check the file format.'
        );
      }
      throw error;
    }
  }

  async validateStorageIntegrity(): Promise<boolean> {
    try {
      // Validate conversations
      const conversations = await this.loadAllConversations();
      const invalidConversations = conversations.filter(c => !validateConversation(c));
      
      // Validate settings
      const settings = await this.loadSettings();
      const settingsValid = !settings || validateAppSettings(settings).isValid;
      
      // Validate performance metrics
      const metrics = await this.loadPerformanceMetrics();
      const invalidMetrics = metrics.filter(m => !validatePerformanceMetrics(m));

      return invalidConversations.length === 0 && settingsValid && invalidMetrics.length === 0;
    } catch (error) {
      console.error('Storage integrity validation failed:', error);
      return false;
    }
  }

  async repairCorruptedData(): Promise<void> {
    try {
      // Repair conversations - remove invalid ones
      const conversations = await this.loadAllConversations();
      const validConversations = conversations.filter(c => validateConversation(c));
      await AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(validConversations));

      // Repair performance metrics - remove invalid ones
      const metrics = await this.loadPerformanceMetrics();
      const validMetrics = metrics.filter(m => validatePerformanceMetrics(m));
      await this.savePerformanceMetrics(validMetrics);

      // If settings are invalid, remove them (will use defaults)
      const settings = await this.loadSettings();
      if (settings && !validateAppSettings(settings).isValid) {
        await AsyncStorage.removeItem(STORAGE_KEYS.SETTINGS);
      }
    } catch (error) {
      if (error instanceof Error) {
        throw createStorageError(
          ErrorType.STORAGE_ERROR,
          'write',
          `Failed to repair corrupted data: ${error.message}`,
          'Unable to repair data corruption. Please contact support.'
        );
      }
      throw error;
    }
  }
}

// Export singleton instance
export const storageService: StorageService = new StorageServiceImpl();
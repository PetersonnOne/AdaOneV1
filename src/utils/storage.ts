// Storage utility functions and helpers
import { storageService } from '../services/StorageService';
import { 
  Conversation, 
  Message, 
  AppSettings, 
  PerformanceMetrics,
  DEFAULT_SETTINGS,
  createConversation,
  createMessage,
} from '../types';
import { APP_CONFIG } from './constants';

// Storage size utilities
export const formatStorageSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

export const getStorageUsagePercentage = async (): Promise<number> => {
  try {
    const usage = await storageService.getStorageUsage();
    const maxSize = APP_CONFIG.TOTAL_STORAGE_LIMIT * 1024 * 1024; // Convert MB to bytes
    return Math.min((usage / maxSize) * 100, 100);
  } catch (error) {
    console.error('Failed to get storage usage percentage:', error);
    return 0;
  }
};

export const isStorageNearLimit = async (threshold: number = 80): Promise<boolean> => {
  const percentage = await getStorageUsagePercentage();
  return percentage >= threshold;
};

// Conversation utilities
export const saveConversationWithMessage = async (
  conversationId: string | null,
  userMessage: string,
  assistantResponse?: string,
  modelId?: string
): Promise<Conversation> => {
  let conversation: Conversation;

  if (conversationId) {
    // Load existing conversation
    const existing = await storageService.loadConversation(conversationId);
    if (!existing) {
      throw new Error('Conversation not found');
    }
    conversation = existing;
  } else {
    // Create new conversation
    const title = generateConversationTitle(userMessage);
    conversation = createConversation(title, DEFAULT_SETTINGS.inference);
  }

  // Add user message
  const userMsg = createMessage('user', userMessage);
  conversation.messages.push(userMsg);

  // Add assistant response if provided
  if (assistantResponse) {
    const assistantMsg = createMessage('assistant', assistantResponse, {
      modelUsed: modelId,
      responseTime: Date.now() - userMsg.timestamp.getTime(),
    });
    conversation.messages.push(assistantMsg);
  }

  // Update conversation timestamp
  conversation.updatedAt = new Date();

  // Save conversation
  await storageService.saveConversation(conversation);
  return conversation;
};

export const generateConversationTitle = (firstMessage: string): string => {
  // Generate a title from the first message (max 50 characters)
  const cleaned = firstMessage.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= 50) {
    return cleaned;
  }
  return cleaned.substring(0, 47) + '...';
};

export const getRecentConversations = async (limit: number = 10): Promise<Conversation[]> => {
  const conversations = await storageService.loadAllConversations();
  return conversations
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, limit);
};

export const searchConversations = async (query: string): Promise<Conversation[]> => {
  const conversations = await storageService.loadAllConversations();
  const lowerQuery = query.toLowerCase();
  
  return conversations.filter(conversation => {
    // Search in title
    if (conversation.title.toLowerCase().includes(lowerQuery)) {
      return true;
    }
    
    // Search in message content
    return conversation.messages.some(message => 
      message.content.toLowerCase().includes(lowerQuery)
    );
  });
};

export const deleteOldConversations = async (daysOld: number = 30): Promise<number> => {
  const conversations = await storageService.loadAllConversations();
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);
  
  const oldConversations = conversations.filter(
    conv => conv.updatedAt < cutoffDate
  );
  
  for (const conversation of oldConversations) {
    await storageService.deleteConversation(conversation.id);
  }
  
  return oldConversations.length;
};

// Settings utilities
export const loadSettingsWithDefaults = async (): Promise<AppSettings> => {
  try {
    const settings = await storageService.loadSettings();
    if (!settings) {
      // Save default settings for first time
      await storageService.saveSettings(DEFAULT_SETTINGS);
      return DEFAULT_SETTINGS;
    }
    
    // Merge with defaults to ensure all properties exist
    return {
      inference: { ...DEFAULT_SETTINGS.inference, ...settings.inference },
      ui: { ...DEFAULT_SETTINGS.ui, ...settings.ui },
      accessibility: { ...DEFAULT_SETTINGS.accessibility, ...settings.accessibility },
      performance: { ...DEFAULT_SETTINGS.performance, ...settings.performance },
      privacy: { ...DEFAULT_SETTINGS.privacy, ...settings.privacy },
      backgroundProcessing: { ...DEFAULT_SETTINGS.backgroundProcessing, ...settings.backgroundProcessing },
    };
  } catch (error) {
    console.error('Failed to load settings, using defaults:', error);
    return DEFAULT_SETTINGS;
  }
};

export const updateSettingsPartial = async (updates: Partial<AppSettings>): Promise<AppSettings> => {
  const currentSettings = await loadSettingsWithDefaults();
  const newSettings: AppSettings = {
    inference: { ...currentSettings.inference, ...updates.inference },
    ui: { ...currentSettings.ui, ...updates.ui },
    accessibility: { ...currentSettings.accessibility, ...updates.accessibility },
    performance: { ...currentSettings.performance, ...updates.performance },
    privacy: { ...currentSettings.privacy, ...updates.privacy },
    backgroundProcessing: { ...currentSettings.backgroundProcessing, ...updates.backgroundProcessing },
  };
  
  await storageService.saveSettings(newSettings);
  return newSettings;
};

// Performance metrics utilities
export const addPerformanceMetric = async (metric: PerformanceMetrics): Promise<void> => {
  try {
    const existingMetrics = await storageService.loadPerformanceMetrics();
    existingMetrics.push(metric);
    await storageService.savePerformanceMetrics(existingMetrics);
  } catch (error) {
    console.error('Failed to add performance metric:', error);
  }
};

export const getPerformanceHistory = async (hours: number = 24): Promise<PerformanceMetrics[]> => {
  try {
    const metrics = await storageService.loadPerformanceMetrics();
    const cutoffTime = new Date();
    cutoffTime.setHours(cutoffTime.getHours() - hours);
    
    return metrics.filter(metric => metric.timestamp >= cutoffTime);
  } catch (error) {
    console.error('Failed to get performance history:', error);
    return [];
  }
};

export const getAveragePerformance = async (hours: number = 24): Promise<{
  avgMemoryUsage: number;
  avgCpuUsage: number;
  avgInferenceTime: number;
  avgTokensPerSecond: number;
}> => {
  const metrics = await getPerformanceHistory(hours);
  
  if (metrics.length === 0) {
    return {
      avgMemoryUsage: 0,
      avgCpuUsage: 0,
      avgInferenceTime: 0,
      avgTokensPerSecond: 0,
    };
  }
  
  const totals = metrics.reduce(
    (acc, metric) => ({
      memoryUsage: acc.memoryUsage + metric.memoryUsage,
      cpuUsage: acc.cpuUsage + metric.cpuUsage,
      inferenceTime: acc.inferenceTime + metric.inferenceTime,
      tokensPerSecond: acc.tokensPerSecond + metric.tokensPerSecond,
    }),
    { memoryUsage: 0, cpuUsage: 0, inferenceTime: 0, tokensPerSecond: 0 }
  );
  
  return {
    avgMemoryUsage: totals.memoryUsage / metrics.length,
    avgCpuUsage: totals.cpuUsage / metrics.length,
    avgInferenceTime: totals.inferenceTime / metrics.length,
    avgTokensPerSecond: totals.tokensPerSecond / metrics.length,
  };
};

// Data export/import utilities
export const exportConversationsToText = async (): Promise<string> => {
  const conversations = await storageService.loadAllConversations();
  
  let exportText = `Gemma Mobile LLM - Conversation Export\n`;
  exportText += `Export Date: ${new Date().toISOString()}\n`;
  exportText += `Total Conversations: ${conversations.length}\n\n`;
  exportText += '=' .repeat(50) + '\n\n';
  
  for (const conversation of conversations) {
    exportText += `Title: ${conversation.title}\n`;
    exportText += `Created: ${conversation.createdAt.toISOString()}\n`;
    exportText += `Updated: ${conversation.updatedAt.toISOString()}\n`;
    exportText += `Messages: ${conversation.messages.length}\n\n`;
    
    for (const message of conversation.messages) {
      const role = message.role === 'user' ? 'You' : 'Assistant';
      exportText += `[${message.timestamp.toISOString()}] ${role}:\n`;
      exportText += `${message.content}\n\n`;
    }
    
    exportText += '-'.repeat(30) + '\n\n';
  }
  
  return exportText;
};

export const exportConversationsToJSON = async (): Promise<string> => {
  return await storageService.exportData();
};

// Storage maintenance utilities
export const performStorageMaintenance = async (): Promise<{
  cleaned: boolean;
  freedSpace: number;
  errors: string[];
}> => {
  const errors: string[] = [];
  let freedSpace = 0;
  let cleaned = false;
  
  try {
    // Check storage integrity
    const isValid = await storageService.validateStorageIntegrity();
    if (!isValid) {
      await storageService.repairCorruptedData();
      cleaned = true;
    }
    
    // Clear cache
    const usageBefore = await storageService.getStorageUsage();
    await storageService.clearCache();
    const usageAfter = await storageService.getStorageUsage();
    freedSpace = usageBefore - usageAfter;
    
    if (freedSpace > 0) {
      cleaned = true;
    }
    
  } catch (error) {
    if (error instanceof Error) {
      errors.push(error.message);
    }
  }
  
  return { cleaned, freedSpace, errors };
};

// Storage monitoring
export const getStorageInfo = async (): Promise<{
  totalUsage: number;
  usagePercentage: number;
  formattedUsage: string;
  isNearLimit: boolean;
  conversationCount: number;
  modelCount: number;
}> => {
  try {
    const totalUsage = await storageService.getStorageUsage();
    const usagePercentage = await getStorageUsagePercentage();
    const formattedUsage = formatStorageSize(totalUsage);
    const isNearLimit = await isStorageNearLimit();
    
    const conversations = await storageService.loadAllConversations();
    const conversationCount = conversations.length;
    
    // Count model files (approximate)
    let modelCount = 0;
    try {
      // This would need to be implemented based on actual model storage
      modelCount = 0; // Placeholder
    } catch {
      modelCount = 0;
    }
    
    return {
      totalUsage,
      usagePercentage,
      formattedUsage,
      isNearLimit,
      conversationCount,
      modelCount,
    };
  } catch (error) {
    console.error('Failed to get storage info:', error);
    return {
      totalUsage: 0,
      usagePercentage: 0,
      formattedUsage: '0 B',
      isNearLimit: false,
      conversationCount: 0,
      modelCount: 0,
    };
  }
};
// Performance monitoring and metrics types
export interface PerformanceMetrics {
  memoryUsage: number; // in MB
  cpuUsage: number; // percentage 0-100
  batteryLevel: number; // percentage 0-100
  inferenceTime: number; // in milliseconds
  tokensPerSecond: number;
  modelLoadTime?: number; // in milliseconds
  storageUsage: number; // in MB, track against 5GB limit
  backgroundProcessingTime?: number; // in milliseconds
  timestamp: Date;
}

export interface QualityMetrics {
  userSatisfactionRate: number; // Target: >90%
  modelLoadSuccessRate: number; // Target: >99%
  averageResponseTime: number; // in milliseconds
  contextRetentionAccuracy: number; // percentage
  totalInferences: number;
  successfulInferences: number;
  failedInferences: number;
}

export interface OptimizationSuggestion {
  type: 'memory' | 'battery' | 'performance' | 'storage';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  action?: string;
  impact: string;
}

export interface PerformanceAlert {
  id: string;
  type: 'memory_warning' | 'battery_low' | 'performance_degraded' | 'storage_full';
  message: string;
  timestamp: Date;
  isActive: boolean;
  threshold: number;
  currentValue: number;
}

export interface BackgroundTaskStatus {
  isActive: boolean;
  progress: number; // 0-100
  estimatedTimeRemaining: number; // in milliseconds
  canCancel: boolean;
  taskType: 'inference' | 'model_download' | 'data_export';
  startTime: Date;
}

// Performance validation function
export const validatePerformanceMetrics = (metrics: any): metrics is PerformanceMetrics => {
  return (
    typeof metrics === 'object' &&
    typeof metrics.memoryUsage === 'number' &&
    typeof metrics.cpuUsage === 'number' &&
    typeof metrics.batteryLevel === 'number' &&
    typeof metrics.inferenceTime === 'number' &&
    typeof metrics.tokensPerSecond === 'number' &&
    typeof metrics.storageUsage === 'number' &&
    metrics.timestamp instanceof Date
  );
};

// Helper function to create performance metrics
export const createPerformanceMetrics = (
  memoryUsage: number,
  cpuUsage: number,
  batteryLevel: number,
  inferenceTime: number,
  tokensPerSecond: number,
  storageUsage: number
): PerformanceMetrics => ({
  memoryUsage,
  cpuUsage,
  batteryLevel,
  inferenceTime,
  tokensPerSecond,
  storageUsage,
  timestamp: new Date(),
});

// Helper to check if metrics meet quality targets
export const meetsQualityTargets = (metrics: QualityMetrics): boolean => {
  return (
    metrics.userSatisfactionRate >= 0.9 && // >90%
    metrics.modelLoadSuccessRate >= 0.99    // >99%
  );
};

// Helper to create optimization suggestions
export const createOptimizationSuggestion = (
  type: OptimizationSuggestion['type'],
  severity: OptimizationSuggestion['severity'],
  message: string,
  action?: string,
  impact?: string
): OptimizationSuggestion => ({
  type,
  severity,
  message,
  action,
  impact: impact || 'Improved performance',
});

// Helper to check if performance is within acceptable limits
export const isPerformanceAcceptable = (
  metrics: PerformanceMetrics,
  modelType: '2b' | '7b'
): boolean => {
  const memoryLimit = modelType === '2b' ? 2048 : 4096; // MB
  const responseTimeLimit = modelType === '2b' ? 2000 : 5000; // ms
  
  return (
    metrics.memoryUsage <= memoryLimit &&
    metrics.inferenceTime <= responseTimeLimit &&
    metrics.batteryLevel > 10 && // Don't operate on very low battery
    metrics.storageUsage <= 5120 // 5GB limit
  );
};

// Helper to calculate performance score (0-100)
export const calculatePerformanceScore = (metrics: PerformanceMetrics): number => {
  const memoryScore = Math.max(0, 100 - (metrics.memoryUsage / 40)); // Assume 4GB max
  const cpuScore = Math.max(0, 100 - metrics.cpuUsage);
  const batteryScore = metrics.batteryLevel;
  const responseScore = Math.max(0, 100 - (metrics.inferenceTime / 50)); // 5s = 0 score
  
  return Math.round((memoryScore + cpuScore + batteryScore + responseScore) / 4);
};
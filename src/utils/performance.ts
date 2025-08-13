// Performance utility functions and helpers
import { 
  PerformanceMetrics, 
  QualityMetrics, 
  OptimizationSuggestion,
  PerformanceAlert,
  InferenceOptions,
} from '../types';
import { APP_CONFIG } from './constants';

// Performance formatting utilities
export const formatMemoryUsage = (bytes: number): string => {
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) {
    return `${mb.toFixed(1)} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
};

export const formatResponseTime = (milliseconds: number): string => {
  if (milliseconds < 1000) {
    return `${milliseconds.toFixed(0)}ms`;
  }
  const seconds = milliseconds / 1000;
  return `${seconds.toFixed(1)}s`;
};

export const formatTokensPerSecond = (tokensPerSecond: number): string => {
  return `${tokensPerSecond.toFixed(1)} tokens/s`;
};

export const formatBatteryLevel = (percentage: number): string => {
  return `${percentage.toFixed(0)}%`;
};

export const formatCpuUsage = (percentage: number): string => {
  return `${percentage.toFixed(1)}%`;
};

// Performance analysis utilities
export const getPerformanceGrade = (score: number): {
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  description: string;
  color: string;
} => {
  if (score >= 90) {
    return { grade: 'A', description: 'Excellent', color: '#34C759' };
  } else if (score >= 80) {
    return { grade: 'B', description: 'Good', color: '#30D158' };
  } else if (score >= 70) {
    return { grade: 'C', description: 'Fair', color: '#FF9500' };
  } else if (score >= 60) {
    return { grade: 'D', description: 'Poor', color: '#FF6B35' };
  } else {
    return { grade: 'F', description: 'Critical', color: '#FF3B30' };
  }
};

export const getMemoryPressureLevel = (memoryUsage: number, modelType: '2b' | '7b' | '3n'): {
  level: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  color: string;
} => {
  const limit = modelType === '2b' ? APP_CONFIG.GEMMA_2B_MEMORY_LIMIT : 
                modelType === '7b' ? APP_CONFIG.GEMMA_7B_MEMORY_LIMIT : 
                APP_CONFIG.GEMMA_3N_MEMORY_LIMIT;
  const percentage = (memoryUsage / limit) * 100;

  if (percentage < 60) {
    return { level: 'low', description: 'Normal', color: '#34C759' };
  } else if (percentage < 80) {
    return { level: 'medium', description: 'Moderate', color: '#FF9500' };
  } else if (percentage < 95) {
    return { level: 'high', description: 'High', color: '#FF6B35' };
  } else {
    return { level: 'critical', description: 'Critical', color: '#FF3B30' };
  }
};

export const getBatteryStatus = (batteryLevel: number): {
  status: 'good' | 'low' | 'critical';
  description: string;
  color: string;
  shouldOptimize: boolean;
} => {
  if (batteryLevel > 50) {
    return { 
      status: 'good', 
      description: 'Good', 
      color: '#34C759',
      shouldOptimize: false,
    };
  } else if (batteryLevel > 20) {
    return { 
      status: 'low', 
      description: 'Low', 
      color: '#FF9500',
      shouldOptimize: true,
    };
  } else {
    return { 
      status: 'critical', 
      description: 'Critical', 
      color: '#FF3B30',
      shouldOptimize: true,
    };
  }
};

// Performance target checking
export const checkResponseTimeTarget = (
  responseTime: number, 
  modelType: '2b' | '7b' | '3n'
): {
  meetsTarget: boolean;
  target: number;
  percentage: number;
} => {
  const target = modelType === '2b' 
    ? APP_CONFIG.GEMMA_2B_MAX_RESPONSE_TIME 
    : modelType === '7b' 
    ? APP_CONFIG.GEMMA_7B_MAX_RESPONSE_TIME
    : APP_CONFIG.GEMMA_3N_MAX_RESPONSE_TIME;
  
  return {
    meetsTarget: responseTime <= target,
    target,
    percentage: Math.min((responseTime / target) * 100, 200), // Cap at 200%
  };
};

export const checkMemoryTarget = (
  memoryUsage: number, 
  modelType: '2b' | '7b' | '3n'
): {
  meetsTarget: boolean;
  target: number;
  percentage: number;
} => {
  const target = modelType === '2b' 
    ? APP_CONFIG.GEMMA_2B_MEMORY_LIMIT 
    : modelType === '7b' 
    ? APP_CONFIG.GEMMA_7B_MEMORY_LIMIT
    : APP_CONFIG.GEMMA_3N_MEMORY_LIMIT;
  
  return {
    meetsTarget: memoryUsage <= target,
    target,
    percentage: (memoryUsage / target) * 100,
  };
};

export const checkQualityTargets = (metrics: QualityMetrics): {
  satisfactionMeetsTarget: boolean;
  loadSuccessMeetsTarget: boolean;
  overallMeetsTarget: boolean;
} => {
  const satisfactionMeetsTarget = metrics.userSatisfactionRate >= APP_CONFIG.USER_SATISFACTION_TARGET;
  const loadSuccessMeetsTarget = metrics.modelLoadSuccessRate >= APP_CONFIG.MODEL_LOAD_SUCCESS_TARGET;
  
  return {
    satisfactionMeetsTarget,
    loadSuccessMeetsTarget,
    overallMeetsTarget: satisfactionMeetsTarget && loadSuccessMeetsTarget,
  };
};

// Optimization utilities
export const generateOptimizationPlan = (
  metrics: PerformanceMetrics,
  modelType: '2b' | '7b' | '3n'
): {
  priority: 'high' | 'medium' | 'low';
  actions: OptimizationSuggestion[];
  estimatedImprovement: string;
} => {
  const actions: OptimizationSuggestion[] = [];
  let priority: 'high' | 'medium' | 'low' = 'low';

  // Memory optimization
  const memoryCheck = checkMemoryTarget(metrics.memoryUsage, modelType);
  if (!memoryCheck.meetsTarget) {
    priority = 'high';
    actions.push({
      type: 'memory',
      severity: memoryCheck.percentage > 120 ? 'critical' : 'high',
      message: `Memory usage (${formatMemoryUsage(metrics.memoryUsage)}) exceeds target`,
      action: modelType === '7b' ? 'Switch to Gemma 2B model' : 'Restart app to free memory',
      impact: 'Reduced memory pressure and improved stability',
    });
  }

  // Battery optimization
  const batteryStatus = getBatteryStatus(metrics.batteryLevel);
  if (batteryStatus.shouldOptimize) {
    if (priority !== 'high') priority = 'medium';
    actions.push({
      type: 'battery',
      severity: batteryStatus.status === 'critical' ? 'critical' : 'medium',
      message: `Battery level is ${batteryStatus.description.toLowerCase()}`,
      action: 'Enable power-saving mode',
      impact: 'Extended battery life with optimized performance',
    });
  }

  // Performance optimization
  const responseCheck = checkResponseTimeTarget(metrics.inferenceTime, modelType);
  if (!responseCheck.meetsTarget) {
    if (priority === 'low') priority = 'medium';
    actions.push({
      type: 'performance',
      severity: responseCheck.percentage > 150 ? 'high' : 'medium',
      message: `Response time (${formatResponseTime(metrics.inferenceTime)}) exceeds target`,
      action: 'Reduce max tokens or optimize inference settings',
      impact: 'Faster response times and better user experience',
    });
  }

  // Storage optimization
  const storagePercentage = (metrics.storageUsage / (APP_CONFIG.TOTAL_STORAGE_LIMIT * 1024 * 1024)) * 100;
  if (storagePercentage > 80) {
    if (priority === 'low') priority = 'medium';
    actions.push({
      type: 'storage',
      severity: storagePercentage > 95 ? 'critical' : 'high',
      message: `Storage usage is ${storagePercentage.toFixed(1)}% of limit`,
      action: 'Delete old conversations or clear cache',
      impact: 'More available space and improved performance',
    });
  }

  const estimatedImprovement = actions.length === 0 
    ? 'Performance is already optimal'
    : `${actions.length} optimization${actions.length > 1 ? 's' : ''} available`;

  return { priority, actions, estimatedImprovement };
};

export const calculateOptimalInferenceSettings = (
  currentMetrics: PerformanceMetrics,
  modelType: '2b' | '7b' | '3n'
): InferenceOptions => {
  const baseSettings: InferenceOptions = {
    temperature: 0.7,
    topP: 0.9,
    topK: 40,
    maxTokens: 256,
  };

  // Adjust based on memory pressure
  const memoryPressure = getMemoryPressureLevel(currentMetrics.memoryUsage, modelType);
  if (memoryPressure.level === 'high' || memoryPressure.level === 'critical') {
    baseSettings.maxTokens = Math.min(baseSettings.maxTokens || 256, 128);
    baseSettings.topK = Math.min(baseSettings.topK || 40, 20);
  }

  // Adjust based on battery level
  const batteryStatus = getBatteryStatus(currentMetrics.batteryLevel);
  if (batteryStatus.shouldOptimize) {
    baseSettings.temperature = Math.min(baseSettings.temperature || 0.7, 0.5);
    baseSettings.maxTokens = Math.min(baseSettings.maxTokens || 256, 128);
    
    if (batteryStatus.status === 'critical') {
      baseSettings.topK = Math.min(baseSettings.topK || 40, 15);
      baseSettings.maxTokens = Math.min(baseSettings.maxTokens || 128, 64);
    }
  }

  // Adjust based on response time performance
  const responseCheck = checkResponseTimeTarget(currentMetrics.inferenceTime, modelType);
  if (!responseCheck.meetsTarget) {
    baseSettings.maxTokens = Math.min(baseSettings.maxTokens || 256, 128);
    baseSettings.topK = Math.min(baseSettings.topK || 40, 25);
  }

  return baseSettings;
};

// Alert utilities
export const prioritizeAlerts = (alerts: PerformanceAlert[]): PerformanceAlert[] => {
  const priorityOrder = {
    'storage_full': 4,
    'memory_warning': 3,
    'battery_low': 2,
    'performance_degraded': 1,
  };

  return alerts.sort((a, b) => {
    const priorityA = priorityOrder[a.type] || 0;
    const priorityB = priorityOrder[b.type] || 0;
    
    if (priorityA !== priorityB) {
      return priorityB - priorityA; // Higher priority first
    }
    
    // If same priority, sort by timestamp (newest first)
    return b.timestamp.getTime() - a.timestamp.getTime();
  });
};

export const getAlertSeverity = (alert: PerformanceAlert): {
  severity: 'low' | 'medium' | 'high' | 'critical';
  color: string;
  icon: string;
} => {
  switch (alert.type) {
    case 'storage_full':
      return { severity: 'critical', color: '#FF3B30', icon: '💾' };
    case 'memory_warning':
      return { severity: 'high', color: '#FF6B35', icon: '⚠️' };
    case 'battery_low':
      return { severity: 'medium', color: '#FF9500', icon: '🔋' };
    case 'performance_degraded':
      return { severity: 'medium', color: '#FF9500', icon: '⏱️' };
    default:
      return { severity: 'low', color: '#8E8E93', icon: 'ℹ️' };
  }
};

// Performance history analysis
export const analyzePerformanceTrend = (
  metrics: PerformanceMetrics[]
): {
  trend: 'improving' | 'stable' | 'degrading';
  confidence: number;
  summary: string;
} => {
  if (metrics.length < 3) {
    return {
      trend: 'stable',
      confidence: 0,
      summary: 'Insufficient data for trend analysis',
    };
  }

  // Calculate performance scores for trend analysis
  const scores = metrics.map(m => {
    const memoryScore = Math.max(0, 100 - (m.memoryUsage / 40));
    const responseScore = Math.max(0, 100 - (m.inferenceTime / 50));
    const batteryScore = m.batteryLevel;
    return (memoryScore + responseScore + batteryScore) / 3;
  });

  // Simple linear regression to determine trend
  const n = scores.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = scores.reduce((sum, score) => sum + score, 0);
  const sumXY = scores.reduce((sum, score, index) => sum + (index * score), 0);
  const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const confidence = Math.min(Math.abs(slope) * 10, 1); // Normalize confidence

  let trend: 'improving' | 'stable' | 'degrading';
  let summary: string;

  if (slope > 0.5) {
    trend = 'improving';
    summary = 'Performance is improving over time';
  } else if (slope < -0.5) {
    trend = 'degrading';
    summary = 'Performance is degrading over time';
  } else {
    trend = 'stable';
    summary = 'Performance is stable';
  }

  return { trend, confidence, summary };
};

// Export performance monitoring utilities
export const createPerformanceReport = (
  metrics: PerformanceMetrics,
  qualityMetrics: QualityMetrics,
  modelType: '2b' | '7b'
): {
  overall: { score: number; grade: string; description: string };
  memory: { usage: string; status: string; meetsTarget: boolean };
  performance: { responseTime: string; meetsTarget: boolean };
  battery: { level: string; status: string };
  quality: { satisfaction: string; loadSuccess: string; meetsTargets: boolean };
  recommendations: OptimizationSuggestion[];
} => {
  const score = Math.round((
    Math.max(0, 100 - (metrics.memoryUsage / 40)) +
    Math.max(0, 100 - (metrics.inferenceTime / 50)) +
    metrics.batteryLevel +
    (qualityMetrics.userSatisfactionRate * 100)
  ) / 4);

  const grade = getPerformanceGrade(score);
  const memoryCheck = checkMemoryTarget(metrics.memoryUsage, modelType);
  const responseCheck = checkResponseTimeTarget(metrics.inferenceTime, modelType);
  const batteryStatus = getBatteryStatus(metrics.batteryLevel);
  const qualityCheck = checkQualityTargets(qualityMetrics);
  const optimizationPlan = generateOptimizationPlan(metrics, modelType);

  return {
    overall: {
      score,
      grade: grade.grade,
      description: grade.description,
    },
    memory: {
      usage: formatMemoryUsage(metrics.memoryUsage),
      status: getMemoryPressureLevel(metrics.memoryUsage, modelType).description,
      meetsTarget: memoryCheck.meetsTarget,
    },
    performance: {
      responseTime: formatResponseTime(metrics.inferenceTime),
      meetsTarget: responseCheck.meetsTarget,
    },
    battery: {
      level: formatBatteryLevel(metrics.batteryLevel),
      status: batteryStatus.description,
    },
    quality: {
      satisfaction: `${(qualityMetrics.userSatisfactionRate * 100).toFixed(1)}%`,
      loadSuccess: `${(qualityMetrics.modelLoadSuccessRate * 100).toFixed(1)}%`,
      meetsTargets: qualityCheck.overallMeetsTarget,
    },
    recommendations: optimizationPlan.actions,
  };
};
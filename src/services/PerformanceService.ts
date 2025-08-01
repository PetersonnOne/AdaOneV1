import { 
  PerformanceMetrics,
  QualityMetrics,
  OptimizationSuggestion,
  PerformanceAlert,
  InferenceOptions,
  createPerformanceMetrics,
  createOptimizationSuggestion,
  meetsQualityTargets,
  isPerformanceAcceptable,
  calculatePerformanceScore,
  ErrorType,
  createAppError,
  ErrorSeverity,
} from '../types';
import { APP_CONFIG } from '../utils/constants';
import { addPerformanceMetric } from '../utils/storage';

export interface PerformanceService {
  // Monitoring control
  startMonitoring(): void;
  stopMonitoring(): void;
  isMonitoring(): boolean;
  
  // Real-time metrics
  getCurrentMetrics(): Promise<PerformanceMetrics>;
  recordInference(duration: number, tokens: number, modelId?: string): Promise<void>;
  
  // Battery optimization
  optimizeForBattery(batteryLevel: number): InferenceOptions;
  
  // Quality tracking
  trackQualityMetrics(userSatisfaction: number, loadSuccess: boolean): void;
  getQualityReport(): QualityMetrics;
  
  // Performance analysis
  getOptimizationSuggestions(): OptimizationSuggestion[];
  getPerformanceAlerts(): PerformanceAlert[];
  
  // System monitoring
  getMemoryUsage(): Promise<number>;
  getCpuUsage(): Promise<number>;
  getBatteryLevel(): Promise<number>;
  getStorageUsage(): Promise<number>;
  
  // Performance scoring
  getPerformanceScore(): Promise<number>;
  isPerformanceOptimal(modelType: '2b' | '7b'): Promise<boolean>;
}

class PerformanceServiceImpl implements PerformanceService {
  private monitoringInterval: NodeJS.Timeout | null = null;
  private readonly monitoringIntervalMs = 5000; // 5 seconds
  private isMonitoringActive = false;
  
  // Performance tracking
  private currentMetrics: PerformanceMetrics | null = null;
  private qualityMetrics: QualityMetrics;
  private alerts: PerformanceAlert[] = [];
  private inferenceHistory: Array<{
    duration: number;
    tokens: number;
    timestamp: Date;
    modelId?: string;
  }> = [];

  constructor() {
    this.qualityMetrics = {
      userSatisfactionRate: 0,
      modelLoadSuccessRate: 0,
      averageResponseTime: 0,
      contextRetentionAccuracy: 0,
      totalInferences: 0,
      successfulInferences: 0,
      failedInferences: 0,
    };
  }

  // Monitoring control
  startMonitoring(): void {
    if (this.isMonitoringActive) {
      return;
    }

    this.isMonitoringActive = true;
    this.monitoringInterval = setInterval(async () => {
      try {
        const metrics = await this.getCurrentMetrics();
        this.currentMetrics = metrics;
        
        // Store metrics for historical analysis
        await addPerformanceMetric(metrics);
        
        // Check for alerts
        this.checkForAlerts(metrics);
        
      } catch (error) {
        console.error('Performance monitoring error:', error);
      }
    }, this.monitoringIntervalMs);

    console.log('Performance monitoring started');
  }

  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    this.isMonitoringActive = false;
    console.log('Performance monitoring stopped');
  }

  isMonitoring(): boolean {
    return this.isMonitoringActive;
  }

  // Real-time metrics collection
  async getCurrentMetrics(): Promise<PerformanceMetrics> {
    try {
      const [memoryUsage, cpuUsage, batteryLevel, storageUsage] = await Promise.all([
        this.getMemoryUsage(),
        this.getCpuUsage(),
        this.getBatteryLevel(),
        this.getStorageUsage(),
      ]);

      // Calculate average inference time from recent history
      const recentInferences = this.inferenceHistory.slice(-10);
      const avgInferenceTime = recentInferences.length > 0
        ? recentInferences.reduce((sum, inf) => sum + inf.duration, 0) / recentInferences.length
        : 0;

      // Calculate tokens per second
      const tokensPerSecond = avgInferenceTime > 0
        ? (recentInferences.reduce((sum, inf) => sum + inf.tokens, 0) / recentInferences.length) / (avgInferenceTime / 1000)
        : 0;

      return createPerformanceMetrics(
        memoryUsage,
        cpuUsage,
        batteryLevel,
        avgInferenceTime,
        tokensPerSecond,
        storageUsage
      );
    } catch (error) {
      throw createAppError(
        ErrorType.PERFORMANCE_DEGRADED,
        ErrorSeverity.MEDIUM,
        `Failed to collect performance metrics: ${error}`,
        'Unable to monitor performance. Some features may be limited.'
      );
    }
  }

  async recordInference(duration: number, tokens: number, modelId?: string): Promise<void> {
    try {
      // Add to inference history
      this.inferenceHistory.push({
        duration,
        tokens,
        timestamp: new Date(),
        modelId,
      });

      // Keep only recent history (last 100 inferences)
      if (this.inferenceHistory.length > 100) {
        this.inferenceHistory = this.inferenceHistory.slice(-100);
      }

      // Update quality metrics
      this.qualityMetrics.totalInferences++;
      this.qualityMetrics.successfulInferences++;
      this.qualityMetrics.averageResponseTime = 
        (this.qualityMetrics.averageResponseTime * (this.qualityMetrics.totalInferences - 1) + duration) / 
        this.qualityMetrics.totalInferences;

      // Check performance targets
      const modelType = modelId?.includes('7b') ? '7b' : '2b';
      const targetTime = modelType === '2b' ? APP_CONFIG.GEMMA_2B_MAX_RESPONSE_TIME : APP_CONFIG.GEMMA_7B_MAX_RESPONSE_TIME;
      
      if (duration > targetTime) {
        this.addAlert({
          type: 'performance_degraded',
          message: `Response time (${duration}ms) exceeded target (${targetTime}ms) for ${modelType} model`,
          threshold: targetTime,
          currentValue: duration,
        });
      }

    } catch (error) {
      console.error('Failed to record inference metrics:', error);
      this.qualityMetrics.failedInferences++;
    }
  }

  // Battery optimization
  optimizeForBattery(batteryLevel: number): InferenceOptions {
    const baseOptions: InferenceOptions = {
      temperature: 0.7,
      topP: 0.9,
      topK: 40,
      maxTokens: 256,
    };

    if (batteryLevel <= 20) {
      // Critical battery - minimal processing
      return {
        ...baseOptions,
        temperature: 0.5, // More deterministic
        topK: 20, // Reduce computation
        maxTokens: 128, // Shorter responses
      };
    } else if (batteryLevel <= 50) {
      // Low battery - moderate optimization
      return {
        ...baseOptions,
        temperature: 0.6,
        topK: 30,
        maxTokens: 200,
      };
    }

    // Normal battery - full performance
    return baseOptions;
  }

  // Quality tracking
  trackQualityMetrics(userSatisfaction: number, loadSuccess: boolean): void {
    // Update user satisfaction (rolling average)
    const totalSatisfactionEntries = Math.min(this.qualityMetrics.totalInferences, 100);
    this.qualityMetrics.userSatisfactionRate = 
      (this.qualityMetrics.userSatisfactionRate * (totalSatisfactionEntries - 1) + userSatisfaction) / 
      totalSatisfactionEntries;

    // Update load success rate
    const totalLoadAttempts = this.qualityMetrics.totalInferences;
    const successfulLoads = Math.floor(this.qualityMetrics.modelLoadSuccessRate * totalLoadAttempts);
    this.qualityMetrics.modelLoadSuccessRate = 
      (successfulLoads + (loadSuccess ? 1 : 0)) / (totalLoadAttempts + 1);

    // Check quality targets
    if (!meetsQualityTargets(this.qualityMetrics)) {
      this.addAlert({
        type: 'performance_degraded',
        message: 'Quality metrics below target thresholds',
        threshold: 0.9,
        currentValue: Math.min(this.qualityMetrics.userSatisfactionRate, this.qualityMetrics.modelLoadSuccessRate),
      });
    }
  }

  getQualityReport(): QualityMetrics {
    return { ...this.qualityMetrics };
  }

  // Performance analysis
  getOptimizationSuggestions(): OptimizationSuggestion[] {
    const suggestions: OptimizationSuggestion[] = [];

    if (!this.currentMetrics) {
      return suggestions;
    }

    // Memory optimization suggestions
    if (this.currentMetrics.memoryUsage > 3000) { // > 3GB
      suggestions.push(createOptimizationSuggestion(
        'memory',
        'high',
        'High memory usage detected. Consider using the 2B model instead of 7B.',
        'Switch to Gemma 2B model',
        'Reduced memory usage and faster responses'
      ));
    }

    // Battery optimization suggestions
    if (this.currentMetrics.batteryLevel < 30) {
      suggestions.push(createOptimizationSuggestion(
        'battery',
        'medium',
        'Low battery detected. Enabling power-saving mode.',
        'Enable battery optimization',
        'Extended battery life with slightly reduced performance'
      ));
    }

    // Performance optimization suggestions
    if (this.currentMetrics.inferenceTime > 3000) { // > 3 seconds
      suggestions.push(createOptimizationSuggestion(
        'performance',
        'medium',
        'Slow response times detected. Consider reducing max tokens or switching models.',
        'Optimize inference settings',
        'Faster response times'
      ));
    }

    // Storage optimization suggestions
    if (this.currentMetrics.storageUsage > APP_CONFIG.TOTAL_STORAGE_LIMIT * 0.8 * 1024 * 1024) { // > 80% of 5GB
      suggestions.push(createOptimizationSuggestion(
        'storage',
        'high',
        'Storage usage is high. Consider deleting old conversations or unused models.',
        'Clean up storage',
        'More available space for new data'
      ));
    }

    return suggestions;
  }

  getPerformanceAlerts(): PerformanceAlert[] {
    // Return active alerts (last 24 hours)
    const cutoffTime = new Date();
    cutoffTime.setHours(cutoffTime.getHours() - 24);
    
    return this.alerts.filter(alert => 
      alert.isActive && alert.timestamp >= cutoffTime
    );
  }

  // System monitoring (platform-specific implementations would go here)
  async getMemoryUsage(): Promise<number> {
    try {
      // In a real implementation, this would use platform-specific APIs
      // For now, we'll simulate memory usage based on typical patterns
      
      // Simulate memory usage between 500MB - 4GB based on activity
      const baseMemory = 500; // Base app memory in MB
      const variableMemory = Math.random() * 1500; // Variable usage
      const modelMemory = this.inferenceHistory.length > 0 ? 1000 : 0; // Model loaded
      
      return baseMemory + variableMemory + modelMemory;
    } catch (error) {
      console.error('Failed to get memory usage:', error);
      return 1000; // Default fallback
    }
  }

  async getCpuUsage(): Promise<number> {
    try {
      // In a real implementation, this would use platform-specific APIs
      // Simulate CPU usage based on recent inference activity
      
      const recentInferences = this.inferenceHistory.filter(
        inf => Date.now() - inf.timestamp.getTime() < 30000 // Last 30 seconds
      );
      
      if (recentInferences.length > 0) {
        return Math.min(60 + Math.random() * 30, 100); // High CPU during inference
      }
      
      return Math.random() * 20; // Low CPU when idle
    } catch (error) {
      console.error('Failed to get CPU usage:', error);
      return 25; // Default fallback
    }
  }

  async getBatteryLevel(): Promise<number> {
    try {
      // In a real implementation, this would use react-native-device-info or similar
      // For now, simulate battery level that decreases over time
      
      const baseLevel = 75;
      const variation = Math.random() * 50;
      return Math.max(Math.min(baseLevel + variation, 100), 10);
    } catch (error) {
      console.error('Failed to get battery level:', error);
      return 50; // Default fallback
    }
  }

  async getStorageUsage(): Promise<number> {
    try {
      // This would integrate with the StorageService in a real implementation
      // For now, simulate storage usage
      const baseStorage = 100 * 1024 * 1024; // 100MB base app
      const conversationStorage = this.qualityMetrics.totalInferences * 1024; // ~1KB per inference
      const modelStorage = 1.4 * 1024 * 1024 * 1024; // 1.4GB for Gemma 2B
      
      return baseStorage + conversationStorage + modelStorage;
    } catch (error) {
      console.error('Failed to get storage usage:', error);
      return 500 * 1024 * 1024; // 500MB fallback
    }
  }

  // Performance scoring
  async getPerformanceScore(): Promise<number> {
    try {
      const metrics = await this.getCurrentMetrics();
      return calculatePerformanceScore(metrics);
    } catch (error) {
      console.error('Failed to calculate performance score:', error);
      return 50; // Default score
    }
  }

  async isPerformanceOptimal(modelType: '2b' | '7b'): Promise<boolean> {
    try {
      const metrics = await this.getCurrentMetrics();
      return isPerformanceAcceptable(metrics, modelType);
    } catch (error) {
      console.error('Failed to check performance optimality:', error);
      return false;
    }
  }

  // Private helper methods
  private addAlert(alertData: {
    type: 'memory_warning' | 'battery_low' | 'performance_degraded' | 'storage_full';
    message: string;
    threshold: number;
    currentValue: number;
  }): void {
    const alert: PerformanceAlert = {
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: alertData.type,
      message: alertData.message,
      timestamp: new Date(),
      isActive: true,
      threshold: alertData.threshold,
      currentValue: alertData.currentValue,
    };

    this.alerts.push(alert);

    // Keep only recent alerts (last 50)
    if (this.alerts.length > 50) {
      this.alerts = this.alerts.slice(-50);
    }

    console.warn('Performance alert:', alert.message);
  }

  private checkForAlerts(metrics: PerformanceMetrics): void {
    // Memory warning
    if (metrics.memoryUsage > 3500) { // > 3.5GB
      this.addAlert({
        type: 'memory_warning',
        message: 'High memory usage detected',
        threshold: 3500,
        currentValue: metrics.memoryUsage,
      });
    }

    // Battery warning
    if (metrics.batteryLevel < 15) {
      this.addAlert({
        type: 'battery_low',
        message: 'Battery level is critically low',
        threshold: 15,
        currentValue: metrics.batteryLevel,
      });
    }

    // Storage warning
    if (metrics.storageUsage > APP_CONFIG.TOTAL_STORAGE_LIMIT * 0.9 * 1024 * 1024) { // > 90% of 5GB
      this.addAlert({
        type: 'storage_full',
        message: 'Storage is nearly full',
        threshold: APP_CONFIG.TOTAL_STORAGE_LIMIT * 0.9,
        currentValue: metrics.storageUsage / (1024 * 1024), // Convert to MB
      });
    }

    // Performance degradation
    if (metrics.inferenceTime > 5000) { // > 5 seconds
      this.addAlert({
        type: 'performance_degraded',
        message: 'Response times are slower than expected',
        threshold: 5000,
        currentValue: metrics.inferenceTime,
      });
    }
  }

  // Cleanup method
  dispose(): void {
    this.stopMonitoring();
    this.alerts = [];
    this.inferenceHistory = [];
    this.currentMetrics = null;
  }
}

// Export singleton instance
export const performanceService: PerformanceService = new PerformanceServiceImpl();
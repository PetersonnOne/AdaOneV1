import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import config from '../config/production';

export interface PerformanceMetrics {
  appLaunchTime: number;
  memoryUsage: number;
  batteryLevel: number;
  cameraProcessingTime: number;
  collaborationLatency: number;
  errorCount: number;
  crashCount: number;
  featureUsage: { [key: string]: number };
  personaInteractions: { [personaId: string]: number };
}

export interface UsageAnalytics {
  sessionDuration: number;
  featuresUsed: string[];
  personasUsed: string[];
  modesUsed: string[];
  errorsEncountered: string[];
  performanceIssues: string[];
}

export interface DeploymentHealth {
  appVersion: string;
  buildNumber: string;
  platform: string;
  deviceInfo: any;
  lastUpdated: string;
  uptime: number;
  stability: number;
  userSatisfaction: number;
}

export class DeploymentAnalytics extends EventEmitter {
  private static instance: DeploymentAnalytics;
  private metrics: PerformanceMetrics;
  private sessionStart: number;
  private isEnabled: boolean;
  private healthStatus: DeploymentHealth;

  private constructor() {
    super();
    
    this.sessionStart = Date.now();
    this.isEnabled = config.analytics.local.performanceMetrics;
    
    this.metrics = {
      appLaunchTime: 0,
      memoryUsage: 0,
      batteryLevel: 100,
      cameraProcessingTime: 0,
      collaborationLatency: 0,
      errorCount: 0,
      crashCount: 0,
      featureUsage: {},
      personaInteractions: {}
    };

    this.healthStatus = {
      appVersion: config.app.version,
      buildNumber: config.app.buildNumber,
      platform: Platform.OS,
      deviceInfo: this.getDeviceInfo(),
      lastUpdated: new Date().toISOString(),
      uptime: 0,
      stability: 1.0,
      userSatisfaction: 0
    };

    this.initializeAnalytics();
  }

  public static getInstance(): DeploymentAnalytics {
    if (!DeploymentAnalytics.instance) {
      DeploymentAnalytics.instance = new DeploymentAnalytics();
    }
    return DeploymentAnalytics.instance;
  }

  private async initializeAnalytics(): Promise<void> {
    if (!this.isEnabled) return;

    try {
      // Load previous metrics
      const savedMetrics = await AsyncStorage.getItem('deployment_metrics');
      if (savedMetrics) {
        const parsed = JSON.parse(savedMetrics);
        this.metrics = { ...this.metrics, ...parsed };
      }

      // Load health status
      const savedHealth = await AsyncStorage.getItem('deployment_health');
      if (savedHealth) {
        const parsed = JSON.parse(savedHealth);
        this.healthStatus = { ...this.healthStatus, ...parsed };
      }

      // Start monitoring
      this.startPerformanceMonitoring();
      
    } catch (error) {
      console.error('Failed to initialize deployment analytics:', error);
    }
  }

  private getDeviceInfo(): any {
    return {
      platform: Platform.OS,
      version: Platform.Version,
      // Additional device info would be gathered here
      timestamp: new Date().toISOString()
    };
  }

  private startPerformanceMonitoring(): void {
    if (!this.isEnabled) return;

    // Monitor every 30 seconds
    setInterval(() => {
      this.updatePerformanceMetrics();
    }, 30000);

    // Save metrics every 5 minutes
    setInterval(() => {
      this.saveMetrics();
    }, 300000);
  }

  private async updatePerformanceMetrics(): Promise<void> {
    try {
      // Update uptime
      this.healthStatus.uptime = Date.now() - this.sessionStart;
      
      // Update memory usage (would use actual memory monitoring)
      this.metrics.memoryUsage = this.getMemoryUsage();
      
      // Update battery level (would use actual battery monitoring)
      this.metrics.batteryLevel = await this.getBatteryLevel();
      
      // Calculate stability (based on error rate)
      this.healthStatus.stability = Math.max(0, 1 - (this.metrics.errorCount / 100));
      
      this.emit('metricsUpdated', this.metrics);
      
    } catch (error) {
      console.error('Failed to update performance metrics:', error);
      this.trackError('performance_monitoring_error', error);
    }
  }

  private getMemoryUsage(): number {
    // In a real implementation, this would use native modules
    // to get actual memory usage
    return Math.random() * 512; // Mock value
  }

  private async getBatteryLevel(): Promise<number> {
    // In a real implementation, this would use expo-battery
    // or native modules to get actual battery level
    return Math.random() * 100; // Mock value
  }

  // Public methods for tracking various metrics

  public trackAppLaunch(launchTime: number): void {
    if (!this.isEnabled) return;
    
    this.metrics.appLaunchTime = launchTime;
    this.emit('appLaunched', { launchTime });
  }

  public trackFeatureUsage(feature: string): void {
    if (!this.isEnabled) return;
    
    this.metrics.featureUsage[feature] = (this.metrics.featureUsage[feature] || 0) + 1;
    this.emit('featureUsed', { feature, count: this.metrics.featureUsage[feature] });
  }

  public trackPersonaInteraction(personaId: string): void {
    if (!this.isEnabled) return;
    
    this.metrics.personaInteractions[personaId] = (this.metrics.personaInteractions[personaId] || 0) + 1;
    this.emit('personaInteraction', { personaId, count: this.metrics.personaInteractions[personaId] });
  }

  public trackCameraProcessing(processingTime: number): void {
    if (!this.isEnabled) return;
    
    this.metrics.cameraProcessingTime = processingTime;
    this.emit('cameraProcessed', { processingTime });
  }

  public trackCollaborationLatency(latency: number): void {
    if (!this.isEnabled) return;
    
    this.metrics.collaborationLatency = latency;
    this.emit('collaborationLatency', { latency });
  }

  public trackError(errorType: string, error: any): void {
    if (!this.isEnabled) return;
    
    this.metrics.errorCount++;
    
    const errorInfo = {
      type: errorType,
      message: error?.message || 'Unknown error',
      timestamp: new Date().toISOString(),
      stack: error?.stack
    };
    
    this.emit('errorTracked', errorInfo);
    
    // Store error for later analysis
    this.storeError(errorInfo);
  }

  public trackCrash(crashInfo: any): void {
    if (!this.isEnabled) return;
    
    this.metrics.crashCount++;
    
    const crash = {
      ...crashInfo,
      timestamp: new Date().toISOString(),
      appVersion: this.healthStatus.appVersion,
      platform: this.healthStatus.platform
    };
    
    this.emit('crashTracked', crash);
    this.storeCrash(crash);
  }

  public trackUserSatisfaction(rating: number): void {
    if (!this.isEnabled) return;
    
    this.healthStatus.userSatisfaction = rating;
    this.emit('userSatisfactionUpdated', { rating });
  }

  private async storeError(errorInfo: any): Promise<void> {
    try {
      const errors = await this.getStoredErrors();
      errors.push(errorInfo);
      
      // Keep only last 100 errors
      const recentErrors = errors.slice(-100);
      
      await AsyncStorage.setItem('deployment_errors', JSON.stringify(recentErrors));
    } catch (error) {
      console.error('Failed to store error:', error);
    }
  }

  private async storeCrash(crashInfo: any): Promise<void> {
    try {
      const crashes = await this.getStoredCrashes();
      crashes.push(crashInfo);
      
      // Keep only last 50 crashes
      const recentCrashes = crashes.slice(-50);
      
      await AsyncStorage.setItem('deployment_crashes', JSON.stringify(recentCrashes));
    } catch (error) {
      console.error('Failed to store crash:', error);
    }
  }

  private async getStoredErrors(): Promise<any[]> {
    try {
      const errors = await AsyncStorage.getItem('deployment_errors');
      return errors ? JSON.parse(errors) : [];
    } catch (error) {
      return [];
    }
  }

  private async getStoredCrashes(): Promise<any[]> {
    try {
      const crashes = await AsyncStorage.getItem('deployment_crashes');
      return crashes ? JSON.parse(crashes) : [];
    } catch (error) {
      return [];
    }
  }

  private async saveMetrics(): Promise<void> {
    if (!this.isEnabled) return;
    
    try {
      await AsyncStorage.setItem('deployment_metrics', JSON.stringify(this.metrics));
      await AsyncStorage.setItem('deployment_health', JSON.stringify(this.healthStatus));
    } catch (error) {
      console.error('Failed to save metrics:', error);
    }
  }

  // Public getters for metrics and health status

  public getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  public getHealthStatus(): DeploymentHealth {
    return { ...this.healthStatus };
  }

  public async getUsageAnalytics(): Promise<UsageAnalytics> {
    const sessionDuration = Date.now() - this.sessionStart;
    
    return {
      sessionDuration,
      featuresUsed: Object.keys(this.metrics.featureUsage),
      personasUsed: Object.keys(this.metrics.personaInteractions),
      modesUsed: ['chat', 'camera', 'collaboration'], // Would track actual usage
      errorsEncountered: await this.getStoredErrors(),
      performanceIssues: this.identifyPerformanceIssues()
    };
  }

  private identifyPerformanceIssues(): string[] {
    const issues: string[] = [];
    
    if (this.metrics.appLaunchTime > 5000) {
      issues.push('slow_app_launch');
    }
    
    if (this.metrics.memoryUsage > 512) {
      issues.push('high_memory_usage');
    }
    
    if (this.metrics.cameraProcessingTime > 3000) {
      issues.push('slow_camera_processing');
    }
    
    if (this.metrics.collaborationLatency > 1000) {
      issues.push('high_collaboration_latency');
    }
    
    if (this.metrics.errorCount > 10) {
      issues.push('high_error_rate');
    }
    
    return issues;
  }

  public async generateDeploymentReport(): Promise<any> {
    const metrics = this.getMetrics();
    const health = this.getHealthStatus();
    const usage = await this.getUsageAnalytics();
    const errors = await this.getStoredErrors();
    const crashes = await this.getStoredCrashes();
    
    return {
      reportGenerated: new Date().toISOString(),
      appInfo: {
        version: health.appVersion,
        buildNumber: health.buildNumber,
        platform: health.platform
      },
      performance: {
        appLaunchTime: metrics.appLaunchTime,
        averageMemoryUsage: metrics.memoryUsage,
        cameraProcessingTime: metrics.cameraProcessingTime,
        collaborationLatency: metrics.collaborationLatency,
        stability: health.stability
      },
      usage: {
        sessionDuration: usage.sessionDuration,
        featuresUsed: usage.featuresUsed.length,
        personasUsed: usage.personasUsed.length,
        totalInteractions: Object.values(metrics.personaInteractions).reduce((a, b) => a + b, 0)
      },
      reliability: {
        errorCount: metrics.errorCount,
        crashCount: metrics.crashCount,
        uptime: health.uptime,
        userSatisfaction: health.userSatisfaction
      },
      issues: {
        recentErrors: errors.slice(-10),
        recentCrashes: crashes.slice(-5),
        performanceIssues: this.identifyPerformanceIssues()
      }
    };
  }

  public async exportAnalytics(): Promise<string> {
    const report = await this.generateDeploymentReport();
    return JSON.stringify(report, null, 2);
  }

  public async clearAnalytics(): Promise<void> {
    if (!this.isEnabled) return;
    
    try {
      await AsyncStorage.multiRemove([
        'deployment_metrics',
        'deployment_health',
        'deployment_errors',
        'deployment_crashes'
      ]);
      
      // Reset in-memory data
      this.metrics = {
        appLaunchTime: 0,
        memoryUsage: 0,
        batteryLevel: 100,
        cameraProcessingTime: 0,
        collaborationLatency: 0,
        errorCount: 0,
        crashCount: 0,
        featureUsage: {},
        personaInteractions: {}
      };
      
      this.emit('analyticsCleared');
      
    } catch (error) {
      console.error('Failed to clear analytics:', error);
    }
  }

  public isAnalyticsEnabled(): boolean {
    return this.isEnabled;
  }

  public setAnalyticsEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    
    if (!enabled) {
      this.clearAnalytics();
    }
  }
}

export const deploymentAnalytics = DeploymentAnalytics.getInstance();
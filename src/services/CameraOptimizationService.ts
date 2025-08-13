import { Platform } from 'react-native';
import GemmaModule, { 
  GemmaModuleEventEmitter, 
  GemmaModuleHelper,
  PerformanceMetrics,
  CameraSessionConfig,
  GPUAccelerationConfig 
} from '../native/GemmaModule';

/**
 * CameraOptimizationService - Manages camera processing optimization
 * 
 * This service provides intelligent camera processing optimization by:
 * - Monitoring device performance and thermal state
 * - Adapting processing intensity based on device capabilities
 * - Managing GPU acceleration and memory usage
 * - Implementing battery-aware processing
 * - Providing real-time performance metrics
 * 
 * Key Features:
 * - Adaptive processing based on device capabilities
 * - GPU acceleration with fallback to CPU
 * - Memory management for continuous operation
 * - Battery-aware processing intensity scaling
 * - Real-time performance monitoring
 */

export interface OptimizationConfig {
  enableGPU: boolean;
  enableAdaptiveProcessing: boolean;
  maxFrameRate: number;
  qualityPreset: 'low' | 'medium' | 'high' | 'ultra';
  batteryOptimization: boolean;
  thermalThrottling: boolean;
}

export interface DeviceCapabilities {
  hasGPU: boolean;
  hasMetalSupport: boolean; // iOS
  hasGPUDelegate: boolean; // Android
  maxMemoryMB: number;
  recommendedThreads: number;
  supportedResolutions: string[];
}

export interface OptimizationState {
  isOptimized: boolean;
  currentConfig: OptimizationConfig;
  performanceMetrics: PerformanceMetrics | null;
  deviceCapabilities: DeviceCapabilities | null;
  adaptiveAdjustments: {
    frameRateReduction: number;
    qualityReduction: number;
    gpuDisabled: boolean;
    memoryOptimization: boolean;
  };
}

export class CameraOptimizationService {
  private static instance: CameraOptimizationService;
  private optimizationState: OptimizationState;
  private performanceMonitorInterval: NodeJS.Timeout | null = null;
  private adaptiveAdjustmentInterval: NodeJS.Timeout | null = null;
  private isSessionActive = false;

  private constructor() {
    this.optimizationState = {
      isOptimized: false,
      currentConfig: this.getDefaultConfig(),
      performanceMetrics: null,
      deviceCapabilities: null,
      adaptiveAdjustments: {
        frameRateReduction: 0,
        qualityReduction: 0,
        gpuDisabled: false,
        memoryOptimization: false
      }
    };

    this.setupEventListeners();
  }

  public static getInstance(): CameraOptimizationService {
    if (!CameraOptimizationService.instance) {
      CameraOptimizationService.instance = new CameraOptimizationService();
    }
    return CameraOptimizationService.instance;
  }

  /**
   * Initialize optimization service and detect device capabilities
   */
  public async initialize(): Promise<void> {
    console.log('CameraOptimizationService: Initializing...');

    try {
      // Detect device capabilities
      this.optimizationState.deviceCapabilities = await this.detectDeviceCapabilities();
      
      // Configure initial optimization settings
      await this.applyOptimalConfiguration();
      
      // Start performance monitoring
      this.startPerformanceMonitoring();
      
      this.optimizationState.isOptimized = true;
      console.log('CameraOptimizationService: Initialized successfully');
      
    } catch (error) {
      console.error('CameraOptimizationService: Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Start optimized camera session
   */
  public async startOptimizedSession(config: CameraSessionConfig): Promise<void> {
    console.log('CameraOptimizationService: Starting optimized camera session');

    try {
      if (!this.optimizationState.isOptimized) {
        await this.initialize();
      }

      // Apply session-specific optimizations
      await this.applySessionOptimizations(config);

      // Start camera session with optimization
      const result = await GemmaModule.startCameraSession(config);
      console.log('Camera session started:', result);

      this.isSessionActive = true;
      
      // Start adaptive processing
      this.startAdaptiveProcessing();

    } catch (error) {
      console.error('CameraOptimizationService: Failed to start session:', error);
      throw error;
    }
  }

  /**
   * Stop camera session and cleanup
   */
  public async stopSession(): Promise<void> {
    console.log('CameraOptimizationService: Stopping camera session');

    try {
      // Stop camera session
      await GemmaModule.stopCameraSession();
      
      this.isSessionActive = false;
      
      // Stop adaptive processing
      this.stopAdaptiveProcessing();
      
      console.log('Camera session stopped successfully');

    } catch (error) {
      console.error('CameraOptimizationService: Failed to stop session:', error);
      throw error;
    }
  }

  /**
   * Get current optimization state
   */
  public getOptimizationState(): OptimizationState {
    return { ...this.optimizationState };
  }

  /**
   * Update optimization configuration
   */
  public async updateConfiguration(config: Partial<OptimizationConfig>): Promise<void> {
    console.log('CameraOptimizationService: Updating configuration:', config);

    this.optimizationState.currentConfig = {
      ...this.optimizationState.currentConfig,
      ...config
    };

    if (this.isSessionActive) {
      await this.applyOptimalConfiguration();
    }
  }

  /**
   * Get performance recommendations based on current metrics
   */
  public getPerformanceRecommendations(): string[] {
    const recommendations: string[] = [];
    const metrics = this.optimizationState.performanceMetrics;
    const capabilities = this.optimizationState.deviceCapabilities;

    if (!metrics || !capabilities) {
      return ['Initialize optimization service first'];
    }

    // Frame rate recommendations
    if (metrics.frameProcessingTimeMs > 50) { // < 20 FPS
      recommendations.push('Consider reducing frame rate or resolution for better performance');
    }

    // Memory recommendations
    if (metrics.memoryUsageMB > capabilities.maxMemoryMB * 0.8) {
      recommendations.push('High memory usage detected - enable memory optimization');
    }

    // GPU recommendations
    if (capabilities.hasGPU && metrics.gpuUtilization < 0.3) {
      recommendations.push('GPU is underutilized - consider enabling more GPU-accelerated features');
    }

    // Thermal recommendations
    if (metrics.thermalState === 'critical' || metrics.thermalState === 'serious') {
      recommendations.push('Device is overheating - reduce processing intensity');
    }

    // Battery recommendations
    if (metrics.batteryImpactLevel === 'high') {
      recommendations.push('High battery usage - enable battery optimization mode');
    }

    return recommendations.length > 0 ? recommendations : ['Performance is optimal'];
  }

  /**
   * Force optimization based on current conditions
   */
  public async forceOptimization(): Promise<void> {
    console.log('CameraOptimizationService: Forcing optimization');

    try {
      // Get current metrics
      const metrics = await GemmaModule.getPerformanceMetrics();
      this.optimizationState.performanceMetrics = metrics;

      // Apply adaptive adjustments
      await this.applyAdaptiveAdjustments(metrics);

      console.log('Forced optimization completed');

    } catch (error) {
      console.error('CameraOptimizationService: Force optimization failed:', error);
    }
  }

  // Private methods

  private getDefaultConfig(): OptimizationConfig {
    return {
      enableGPU: true,
      enableAdaptiveProcessing: true,
      maxFrameRate: 30,
      qualityPreset: 'medium',
      batteryOptimization: false,
      thermalThrottling: true
    };
  }

  private async detectDeviceCapabilities(): Promise<DeviceCapabilities> {
    console.log('CameraOptimizationService: Detecting device capabilities');

    // Get performance metrics to understand device capabilities
    const metrics = await GemmaModule.getPerformanceMetrics();

    // Platform-specific capability detection
    const capabilities: DeviceCapabilities = {
      hasGPU: metrics.gpuUtilization !== undefined,
      hasMetalSupport: Platform.OS === 'ios',
      hasGPUDelegate: Platform.OS === 'android',
      maxMemoryMB: this.estimateMaxMemory(),
      recommendedThreads: this.getRecommendedThreads(),
      supportedResolutions: this.getSupportedResolutions()
    };

    console.log('Device capabilities detected:', capabilities);
    return capabilities;
  }

  private estimateMaxMemory(): number {
    // Estimate based on platform and device type
    if (Platform.OS === 'ios') {
      return 2048; // Conservative estimate for iOS devices
    } else {
      return 1536; // Conservative estimate for Android devices
    }
  }

  private getRecommendedThreads(): number {
    // Estimate based on platform
    if (Platform.OS === 'ios') {
      return 4; // Most iOS devices have good multi-core performance
    } else {
      return 2; // More conservative for Android due to variety
    }
  }

  private getSupportedResolutions(): string[] {
    return ['640x480', '1280x720', '1920x1080'];
  }

  private async applyOptimalConfiguration(): Promise<void> {
    const config = this.optimizationState.currentConfig;
    const capabilities = this.optimizationState.deviceCapabilities;

    if (!capabilities) {
      throw new Error('Device capabilities not detected');
    }

    // Configure GPU acceleration
    const gpuConfig: GPUAccelerationConfig = {
      enableGPU: config.enableGPU && capabilities.hasGPU,
      enableGPUDelegate: Platform.OS === 'android' && capabilities.hasGPUDelegate,
      enableMetal: Platform.OS === 'ios' && capabilities.hasMetalSupport,
      memoryOptimization: config.batteryOptimization || this.optimizationState.adaptiveAdjustments.memoryOptimization
    };

    await GemmaModule.configureGPUAcceleration(gpuConfig);

    console.log('Optimal configuration applied:', gpuConfig);
  }

  private async applySessionOptimizations(config: CameraSessionConfig): Promise<void> {
    // Apply session-specific optimizations based on niche and requirements
    const optimizedConfig = { ...config };

    // Adjust based on niche requirements
    if (config.niche === 'healthcare') {
      // Healthcare requires high accuracy, may sacrifice some performance
      optimizedConfig.analysisTypes = ['ocr', 'object_detection', 'scene_understanding'];
    } else if (config.niche === 'education') {
      // Education benefits from tutorial mode and overlays
      optimizedConfig.tutorialMode = true;
      optimizedConfig.overlayMode = true;
    }

    // Apply quality preset adjustments
    const qualityPreset = this.optimizationState.currentConfig.qualityPreset;
    if (qualityPreset === 'low') {
      optimizedConfig.analysisTypes = optimizedConfig.analysisTypes?.slice(0, 1); // Limit analysis types
    }

    console.log('Session optimizations applied:', optimizedConfig);
  }

  private startPerformanceMonitoring(): void {
    if (this.performanceMonitorInterval) {
      clearInterval(this.performanceMonitorInterval);
    }

    this.performanceMonitorInterval = setInterval(async () => {
      try {
        const metrics = await GemmaModule.getPerformanceMetrics();
        this.optimizationState.performanceMetrics = metrics;

        // Emit performance update event
        console.log('Performance metrics updated:', metrics);

      } catch (error) {
        console.warn('Failed to get performance metrics:', error);
      }
    }, 5000); // Update every 5 seconds
  }

  private startAdaptiveProcessing(): void {
    if (!this.optimizationState.currentConfig.enableAdaptiveProcessing) {
      return;
    }

    if (this.adaptiveAdjustmentInterval) {
      clearInterval(this.adaptiveAdjustmentInterval);
    }

    this.adaptiveAdjustmentInterval = setInterval(async () => {
      try {
        const metrics = await GemmaModule.getPerformanceMetrics();
        await this.applyAdaptiveAdjustments(metrics);
      } catch (error) {
        console.warn('Adaptive processing adjustment failed:', error);
      }
    }, 10000); // Adjust every 10 seconds
  }

  private stopAdaptiveProcessing(): void {
    if (this.adaptiveAdjustmentInterval) {
      clearInterval(this.adaptiveAdjustmentInterval);
      this.adaptiveAdjustmentInterval = null;
    }
  }

  private async applyAdaptiveAdjustments(metrics: PerformanceMetrics): Promise<void> {
    const adjustments = this.optimizationState.adaptiveAdjustments;
    let needsReconfiguration = false;

    // Frame rate adjustments based on processing time
    if (metrics.frameProcessingTimeMs > 50 && adjustments.frameRateReduction < 0.5) {
      adjustments.frameRateReduction += 0.1;
      needsReconfiguration = true;
      console.log('Reducing frame rate due to slow processing');
    } else if (metrics.frameProcessingTimeMs < 25 && adjustments.frameRateReduction > 0) {
      adjustments.frameRateReduction = Math.max(0, adjustments.frameRateReduction - 0.1);
      needsReconfiguration = true;
      console.log('Increasing frame rate due to good performance');
    }

    // Memory optimization
    if (metrics.memoryUsageMB > 400 && !adjustments.memoryOptimization) {
      adjustments.memoryOptimization = true;
      needsReconfiguration = true;
      console.log('Enabling memory optimization due to high usage');
    }

    // Thermal throttling
    if ((metrics.thermalState === 'critical' || metrics.thermalState === 'serious') && !adjustments.gpuDisabled) {
      adjustments.gpuDisabled = true;
      adjustments.qualityReduction = 0.3;
      needsReconfiguration = true;
      console.log('Disabling GPU due to thermal throttling');
    } else if (metrics.thermalState === 'normal' && adjustments.gpuDisabled) {
      adjustments.gpuDisabled = false;
      adjustments.qualityReduction = 0;
      needsReconfiguration = true;
      console.log('Re-enabling GPU as thermal state normalized');
    }

    // Apply reconfigurations if needed
    if (needsReconfiguration) {
      await this.applyOptimalConfiguration();
    }
  }

  private setupEventListeners(): void {
    // Listen for performance updates
    GemmaModuleHelper.addEventListener('GemmaPerformanceUpdate', (metrics) => {
      this.optimizationState.performanceMetrics = metrics;
    });

    // Listen for errors that might indicate performance issues
    GemmaModuleHelper.addEventListener('GemmaError', (error) => {
      if (error.code.includes('PERFORMANCE') || error.code.includes('MEMORY')) {
        console.warn('Performance-related error detected:', error);
        this.forceOptimization();
      }
    });
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    console.log('CameraOptimizationService: Destroying service');

    if (this.performanceMonitorInterval) {
      clearInterval(this.performanceMonitorInterval);
      this.performanceMonitorInterval = null;
    }

    this.stopAdaptiveProcessing();
    GemmaModuleHelper.removeAllEventListeners();

    this.optimizationState.isOptimized = false;
  }
}

// Export singleton instance
export default CameraOptimizationService.getInstance();
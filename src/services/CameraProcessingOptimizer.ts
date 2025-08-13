import { Platform, Dimensions } from 'react-native';
import { AnalysisType, CameraFrame, AnalysisResult } from '../types/ExperienceAI';

// Simple EventEmitter replacement for React Native
class SimpleEventEmitter {
  private listeners: { [event: string]: Function[] } = {};

  on(event: string, listener: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  emit(event: string, ...args: any[]) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(listener => listener(...args));
    }
  }

  removeListener(event: string, listener: Function) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(l => l !== listener);
    }
  }

  off(event: string, listener: Function) {
    this.removeListener(event, listener);
  }
}

export interface DeviceCapabilities {
  hasGPU: boolean;
  totalMemory: number;
  cpuCores: number;
  batteryLevel: number;
  thermalState: 'nominal' | 'fair' | 'serious' | 'critical';
  platform: 'ios' | 'android';
}

export interface ProcessingProfile {
  id: string;
  maxConcurrentAnalysis: number;
  frameSkipRatio: number;
  analysisTimeout: number;
  useGPUAcceleration: boolean;
  memoryThreshold: number;
  batteryThreshold: number;
}

export interface ProcessingMetrics {
  averageProcessingTime: number;
  frameDropRate: number;
  memoryUsage: number;
  batteryDrain: number;
  queueLength: number;
  errorRate: number;
}

export class CameraProcessingOptimizer extends SimpleEventEmitter {
  private deviceCapabilities: DeviceCapabilities;
  private currentProfile: ProcessingProfile;
  private metrics: ProcessingMetrics;
  private frameSkipCounter: number = 0;
  private lastFrameTime: number = 0;

  constructor() {
    super();
    this.deviceCapabilities = this.detectDeviceCapabilities();
    this.currentProfile = this.selectOptimalProfile();
    this.metrics = {
      averageProcessingTime: 0,
      frameDropRate: 0,
      memoryUsage: 0,
      batteryDrain: 0,
      queueLength: 0,
      errorRate: 0
    };
  }

  private detectDeviceCapabilities(): DeviceCapabilities {
    return {
      hasGPU: true,
      totalMemory: Platform.OS === 'ios' ? 4096 : 3072,
      cpuCores: 8,
      batteryLevel: 80,
      thermalState: 'nominal',
      platform: Platform.OS as 'ios' | 'android'
    };
  }

  private selectOptimalProfile(): ProcessingProfile {
    const { totalMemory, batteryLevel } = this.deviceCapabilities;

    if (totalMemory >= 6144 && batteryLevel > 50) {
      return {
        id: 'high_performance',
        maxConcurrentAnalysis: 4,
        frameSkipRatio: 0.1,
        analysisTimeout: 3000,
        useGPUAcceleration: true,
        memoryThreshold: 1024,
        batteryThreshold: 30
      };
    }

    if (batteryLevel < 30) {
      return {
        id: 'battery_saver',
        maxConcurrentAnalysis: 1,
        frameSkipRatio: 0.6,
        analysisTimeout: 1500,
        useGPUAcceleration: false,
        memoryThreshold: 256,
        batteryThreshold: 10
      };
    }

    return {
      id: 'balanced',
      maxConcurrentAnalysis: 2,
      frameSkipRatio: 0.3,
      analysisTimeout: 2000,
      useGPUAcceleration: true,
      memoryThreshold: 512,
      batteryThreshold: 20
    };
  }

  public shouldProcessFrame(): boolean {
    const now = Date.now();
    const timeSinceLastFrame = now - this.lastFrameTime;

    if (timeSinceLastFrame < 33) { // 30 FPS limit
      return false;
    }

    this.frameSkipCounter++;
    const shouldSkip = (this.frameSkipCounter % Math.ceil(1 / (1 - this.currentProfile.frameSkipRatio))) !== 0;
    
    if (shouldSkip) {
      return false;
    }

    this.lastFrameTime = now;
    return true;
  }

  public async enableGPUAcceleration(analysisType: AnalysisType): Promise<boolean> {
    return this.deviceCapabilities.hasGPU && this.currentProfile.useGPUAcceleration;
  }

  public adaptProcessingIntensity(currentMetrics: ProcessingMetrics): void {
    if (currentMetrics.averageProcessingTime > this.currentProfile.analysisTimeout * 0.8) {
      this.currentProfile.frameSkipRatio = Math.min(0.8, this.currentProfile.frameSkipRatio + 0.1);
    }

    if (currentMetrics.memoryUsage > this.currentProfile.memoryThreshold * 0.9) {
      this.currentProfile.maxConcurrentAnalysis = Math.max(1, this.currentProfile.maxConcurrentAnalysis - 1);
    }
  }

  public getMetrics(): ProcessingMetrics {
    return { ...this.metrics };
  }

  public getCurrentProfile(): ProcessingProfile {
    return { ...this.currentProfile };
  }

  public getDeviceCapabilities(): DeviceCapabilities {
    return { ...this.deviceCapabilities };
  }
}

export const cameraProcessingOptimizer = new CameraProcessingOptimizer();
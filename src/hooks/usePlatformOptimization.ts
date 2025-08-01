import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import {
  platformOptimizationService,
  PlatformCapabilities,
  PlatformSpecificConfig,
  OptimizationResult,
} from '../services/PlatformOptimizationService';

export interface UsePlatformOptimizationOptions {
  autoInitialize?: boolean;
  enableInferenceOptimization?: boolean;
  enableMemoryOptimization?: boolean;
}

export interface UsePlatformOptimizationReturn {
  capabilities: PlatformCapabilities | null;
  config: PlatformSpecificConfig | null;
  isInitialized: boolean;
  isOptimizing: boolean;
  lastOptimizationResult: OptimizationResult | null;
  uiAdaptations: any;
  initialize: () => Promise<void>;
  optimizeInference: (modelPath: string, inputData: Float32Array) => Promise<OptimizationResult>;
  optimizeMemory: () => Promise<OptimizationResult>;
  updateConfig: (newConfig: Partial<PlatformSpecificConfig>) => void;
  getPlatformInfo: () => {
    platform: string;
    version: string;
    isIOS: boolean;
    isAndroid: boolean;
  };
}

export const usePlatformOptimization = (
  options: UsePlatformOptimizationOptions = {}
): UsePlatformOptimizationReturn => {
  const {
    autoInitialize = true,
    enableInferenceOptimization = true,
    enableMemoryOptimization = true,
  } = options;

  const [capabilities, setCapabilities] = useState<PlatformCapabilities | null>(null);
  const [config, setConfig] = useState<PlatformSpecificConfig | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [lastOptimizationResult, setLastOptimizationResult] = useState<OptimizationResult | null>(null);
  const [uiAdaptations, setUiAdaptations] = useState<any>(null);

  // Initialize platform optimizations
  const initialize = useCallback(async () => {
    if (isInitialized) return;

    try {
      await platformOptimizationService.initialize();
      
      const platformCapabilities = platformOptimizationService.getCapabilities();
      const platformConfig = platformOptimizationService.getConfig();
      const platformUIAdaptations = platformOptimizationService.getUIAdaptations();
      
      setCapabilities(platformCapabilities);
      setConfig(platformConfig);
      setUiAdaptations(platformUIAdaptations);
      setIsInitialized(true);
      
      console.log('Platform optimization initialized:', {
        platform: Platform.OS,
        capabilities: platformCapabilities,
        config: platformConfig,
      });
    } catch (error) {
      console.error('Failed to initialize platform optimization:', error);
      throw error;
    }
  }, [isInitialized]);

  // Optimize inference for current platform
  const optimizeInference = useCallback(async (
    modelPath: string,
    inputData: Float32Array
  ): Promise<OptimizationResult> => {
    if (!enableInferenceOptimization) {
      return {
        success: false,
        performanceGain: 0,
        memoryReduction: 0,
        error: 'Inference optimization disabled',
      };
    }

    setIsOptimizing(true);
    try {
      const result = await platformOptimizationService.optimizeInference(modelPath, inputData);
      setLastOptimizationResult(result);
      
      console.log('Inference optimization result:', result);
      return result;
    } catch (error) {
      const errorResult: OptimizationResult = {
        success: false,
        performanceGain: 0,
        memoryReduction: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      setLastOptimizationResult(errorResult);
      return errorResult;
    } finally {
      setIsOptimizing(false);
    }
  }, [enableInferenceOptimization]);

  // Optimize memory management for current platform
  const optimizeMemory = useCallback(async (): Promise<OptimizationResult> => {
    if (!enableMemoryOptimization) {
      return {
        success: false,
        performanceGain: 0,
        memoryReduction: 0,
        error: 'Memory optimization disabled',
      };
    }

    setIsOptimizing(true);
    try {
      const result = await platformOptimizationService.optimizeMemoryManagement();
      setLastOptimizationResult(result);
      
      console.log('Memory optimization result:', result);
      return result;
    } catch (error) {
      const errorResult: OptimizationResult = {
        success: false,
        performanceGain: 0,
        memoryReduction: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
      setLastOptimizationResult(errorResult);
      return errorResult;
    } finally {
      setIsOptimizing(false);
    }
  }, [enableMemoryOptimization]);

  // Update platform configuration
  const updateConfig = useCallback((newConfig: Partial<PlatformSpecificConfig>) => {
    platformOptimizationService.updateConfig(newConfig);
    const updatedConfig = platformOptimizationService.getConfig();
    setConfig(updatedConfig);
    
    console.log('Platform configuration updated:', updatedConfig);
  }, []);

  // Get platform information
  const getPlatformInfo = useCallback(() => {
    return {
      platform: Platform.OS,
      version: Platform.Version.toString(),
      isIOS: Platform.OS === 'ios',
      isAndroid: Platform.OS === 'android',
    };
  }, []);

  // Auto-initialize on mount if enabled
  useEffect(() => {
    if (autoInitialize && !isInitialized) {
      initialize().catch(error => {
        console.error('Auto-initialization failed:', error);
      });
    }
  }, [autoInitialize, isInitialized, initialize]);

  return {
    capabilities,
    config,
    isInitialized,
    isOptimizing,
    lastOptimizationResult,
    uiAdaptations,
    initialize,
    optimizeInference,
    optimizeMemory,
    updateConfig,
    getPlatformInfo,
  };
};

export default usePlatformOptimization;
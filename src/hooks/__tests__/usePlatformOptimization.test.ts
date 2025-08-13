import { renderHook, act } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { usePlatformOptimization } from '../usePlatformOptimization';
import { platformOptimizationService } from '../../services/PlatformOptimizationService';

// Mock the PlatformOptimizationService
jest.mock('../../services/PlatformOptimizationService');
const mockPlatformOptimizationService = platformOptimizationService as jest.Mocked<typeof platformOptimizationService>;

// Mock React Native Platform
jest.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
    Version: '15.0',
  },
}));

describe('usePlatformOptimization', () => {
  const mockCapabilities = {
    hasMetalSupport: true,
    hasNNAPISupport: false,
    hasGPUAcceleration: true,
    supportedComputeUnits: ['cpu', 'gpu', 'neural_engine'],
    maxMemoryBandwidth: 68 * 1024 * 1024 * 1024,
    preferredDataFormat: 'float16' as const,
  };

  const mockConfig = {
    useMetalShaders: true,
    useNNAPI: false,
    enableGPUAcceleration: true,
    memoryOptimizationLevel: 'medium' as const,
    computeUnitPreference: 'neural_engine' as const,
  };

  const mockUIAdaptations = {
    statusBarStyle: 'dark-content' as const,
    navigationBarStyle: {
      backgroundColor: 'transparent',
      translucent: true,
    },
    safeAreaInsets: true,
    hapticFeedbackStyle: 'impactMedium',
  };

  const mockOptimizationResult = {
    success: true,
    performanceGain: 35,
    memoryReduction: 50 * 1024 * 1024,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockPlatformOptimizationService.initialize = jest.fn().mockResolvedValue(undefined);
    mockPlatformOptimizationService.getCapabilities = jest.fn().mockReturnValue(mockCapabilities);
    mockPlatformOptimizationService.getConfig = jest.fn().mockReturnValue(mockConfig);
    mockPlatformOptimizationService.getUIAdaptations = jest.fn().mockReturnValue(mockUIAdaptations);
    mockPlatformOptimizationService.optimizeInference = jest.fn().mockResolvedValue(mockOptimizationResult);
    mockPlatformOptimizationService.optimizeMemoryManagement = jest.fn().mockResolvedValue(mockOptimizationResult);
    mockPlatformOptimizationService.updateConfig = jest.fn();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => usePlatformOptimization({ autoInitialize: false }));

    expect(result.current.capabilities).toBeNull();
    expect(result.current.config).toBeNull();
    expect(result.current.isInitialized).toBe(false);
    expect(result.current.isOptimizing).toBe(false);
    expect(result.current.lastOptimizationResult).toBeNull();
    expect(result.current.uiAdaptations).toBeNull();
  });

  it('should auto-initialize by default', async () => {
    renderHook(() => usePlatformOptimization());

    expect(mockPlatformOptimizationService.initialize).toHaveBeenCalled();
  });

  it('should not auto-initialize when disabled', () => {
    renderHook(() => usePlatformOptimization({ autoInitialize: false }));

    expect(mockPlatformOptimizationService.initialize).not.toHaveBeenCalled();
  });

  it('should initialize successfully', async () => {
    const { result, waitForNextUpdate } = renderHook(() => 
      usePlatformOptimization({ autoInitialize: false })
    );

    await act(async () => {
      await result.current.initialize();
    });

    expect(mockPlatformOptimizationService.initialize).toHaveBeenCalled();
    expect(result.current.capabilities).toEqual(mockCapabilities);
    expect(result.current.config).toEqual(mockConfig);
    expect(result.current.uiAdaptations).toEqual(mockUIAdaptations);
    expect(result.current.isInitialized).toBe(true);
  });

  it('should handle initialization errors', async () => {
    const initError = new Error('Initialization failed');
    mockPlatformOptimizationService.initialize.mockRejectedValueOnce(initError);

    const { result } = renderHook(() => 
      usePlatformOptimization({ autoInitialize: false })
    );

    await expect(result.current.initialize()).rejects.toThrow('Initialization failed');
  });

  it('should not reinitialize if already initialized', async () => {
    const { result } = renderHook(() => 
      usePlatformOptimization({ autoInitialize: false })
    );

    await act(async () => {
      await result.current.initialize();
      await result.current.initialize(); // Second call
    });

    expect(mockPlatformOptimizationService.initialize).toHaveBeenCalledTimes(1);
  });

  it('should optimize inference successfully', async () => {
    const { result } = renderHook(() => usePlatformOptimization());

    const modelPath = '/path/to/model.tflite';
    const inputData = new Float32Array([1, 2, 3, 4]);

    let optimizationResult;
    await act(async () => {
      optimizationResult = await result.current.optimizeInference(modelPath, inputData);
    });

    expect(mockPlatformOptimizationService.optimizeInference).toHaveBeenCalledWith(modelPath, inputData);
    expect(optimizationResult).toEqual(mockOptimizationResult);
    expect(result.current.lastOptimizationResult).toEqual(mockOptimizationResult);
  });

  it('should handle inference optimization errors', async () => {
    const optimizationError = new Error('Optimization failed');
    mockPlatformOptimizationService.optimizeInference.mockRejectedValueOnce(optimizationError);

    const { result } = renderHook(() => usePlatformOptimization());

    let optimizationResult;
    await act(async () => {
      optimizationResult = await result.current.optimizeInference('/path/to/model', new Float32Array([1, 2, 3, 4]));
    });

    expect(optimizationResult).toEqual({
      success: false,
      performanceGain: 0,
      memoryReduction: 0,
      error: 'Optimization failed',
    });
  });

  it('should not optimize inference when disabled', async () => {
    const { result } = renderHook(() => 
      usePlatformOptimization({ enableInferenceOptimization: false })
    );

    let optimizationResult;
    await act(async () => {
      optimizationResult = await result.current.optimizeInference('/path/to/model', new Float32Array([1, 2, 3, 4]));
    });

    expect(mockPlatformOptimizationService.optimizeInference).not.toHaveBeenCalled();
    expect(optimizationResult).toEqual({
      success: false,
      performanceGain: 0,
      memoryReduction: 0,
      error: 'Inference optimization disabled',
    });
  });

  it('should optimize memory successfully', async () => {
    const { result } = renderHook(() => usePlatformOptimization());

    let optimizationResult;
    await act(async () => {
      optimizationResult = await result.current.optimizeMemory();
    });

    expect(mockPlatformOptimizationService.optimizeMemoryManagement).toHaveBeenCalled();
    expect(optimizationResult).toEqual(mockOptimizationResult);
    expect(result.current.lastOptimizationResult).toEqual(mockOptimizationResult);
  });

  it('should handle memory optimization errors', async () => {
    const optimizationError = new Error('Memory optimization failed');
    mockPlatformOptimizationService.optimizeMemoryManagement.mockRejectedValueOnce(optimizationError);

    const { result } = renderHook(() => usePlatformOptimization());

    let optimizationResult;
    await act(async () => {
      optimizationResult = await result.current.optimizeMemory();
    });

    expect(optimizationResult).toEqual({
      success: false,
      performanceGain: 0,
      memoryReduction: 0,
      error: 'Memory optimization failed',
    });
  });

  it('should not optimize memory when disabled', async () => {
    const { result } = renderHook(() => 
      usePlatformOptimization({ enableMemoryOptimization: false })
    );

    let optimizationResult;
    await act(async () => {
      optimizationResult = await result.current.optimizeMemory();
    });

    expect(mockPlatformOptimizationService.optimizeMemoryManagement).not.toHaveBeenCalled();
    expect(optimizationResult).toEqual({
      success: false,
      performanceGain: 0,
      memoryReduction: 0,
      error: 'Memory optimization disabled',
    });
  });

  it('should update configuration', async () => {
    const { result } = renderHook(() => usePlatformOptimization());

    const newConfig = { memoryOptimizationLevel: 'high' as const };

    await act(async () => {
      result.current.updateConfig(newConfig);
    });

    expect(mockPlatformOptimizationService.updateConfig).toHaveBeenCalledWith(newConfig);
    expect(mockPlatformOptimizationService.getConfig).toHaveBeenCalled();
  });

  it('should provide platform information', () => {
    const { result } = renderHook(() => usePlatformOptimization());

    const platformInfo = result.current.getPlatformInfo();

    expect(platformInfo).toEqual({
      platform: 'ios',
      version: '15.0',
      isIOS: true,
      isAndroid: false,
    });
  });

  it('should provide Android platform information', () => {
    (Platform as any).OS = 'android';
    (Platform as any).Version = 30;

    const { result } = renderHook(() => usePlatformOptimization());

    const platformInfo = result.current.getPlatformInfo();

    expect(platformInfo).toEqual({
      platform: 'android',
      version: '30',
      isIOS: false,
      isAndroid: true,
    });
  });

  it('should track optimization state during operations', async () => {
    const { result } = renderHook(() => usePlatformOptimization());

    // Mock a delayed optimization
    mockPlatformOptimizationService.optimizeInference.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve(mockOptimizationResult), 100))
    );

    let optimizationPromise;
    await act(async () => {
      optimizationPromise = result.current.optimizeInference('/path/to/model', new Float32Array([1, 2, 3, 4]));
      
      // Should be optimizing
      expect(result.current.isOptimizing).toBe(true);
    });

    await act(async () => {
      await optimizationPromise;
      
      // Should no longer be optimizing
      expect(result.current.isOptimizing).toBe(false);
    });
  });

  it('should handle auto-initialization errors gracefully', async () => {
    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    mockPlatformOptimizationService.initialize.mockRejectedValueOnce(new Error('Auto-init failed'));

    renderHook(() => usePlatformOptimization({ autoInitialize: true }));

    // Wait for async initialization to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith('Auto-initialization failed:', expect.any(Error));
    
    consoleErrorSpy.mockRestore();
  });

  it('should maintain state consistency across re-renders', async () => {
    const { result, rerender } = renderHook(() => usePlatformOptimization());

    await act(async () => {
      await result.current.initialize();
    });

    const initialCapabilities = result.current.capabilities;
    const initialConfig = result.current.config;

    rerender();

    expect(result.current.capabilities).toBe(initialCapabilities);
    expect(result.current.config).toBe(initialConfig);
    expect(result.current.isInitialized).toBe(true);
  });

  it('should handle multiple concurrent optimizations', async () => {
    const { result } = renderHook(() => usePlatformOptimization());

    const promises = [
      result.current.optimizeInference('/model1', new Float32Array([1])),
      result.current.optimizeInference('/model2', new Float32Array([2])),
      result.current.optimizeMemory(),
    ];

    await act(async () => {
      await Promise.all(promises);
    });

    expect(mockPlatformOptimizationService.optimizeInference).toHaveBeenCalledTimes(2);
    expect(mockPlatformOptimizationService.optimizeMemoryManagement).toHaveBeenCalledTimes(1);
  });
});
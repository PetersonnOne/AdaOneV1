import { renderHook, act } from '@testing-library/react-native';
import { useCameraOptimization } from '../useCameraOptimization';
import { AnalysisType } from '../../types/ExperienceAI';

// Mock the CameraProcessingOptimizer
jest.mock('../../services/CameraProcessingOptimizer', () => ({
  cameraProcessingOptimizer: {
    getMetrics: jest.fn(() => ({
      averageProcessingTime: 100,
      frameDropRate: 0.1,
      memoryUsage: 256,
      batteryDrain: 2,
      queueLength: 1,
      errorRate: 0.05
    })),
    getCurrentProfile: jest.fn(() => ({
      id: 'balanced',
      maxConcurrentAnalysis: 2,
      frameSkipRatio: 0.3,
      analysisTimeout: 2000,
      useGPUAcceleration: true,
      memoryThreshold: 512,
      batteryThreshold: 20
    })),
    getDeviceCapabilities: jest.fn(() => ({
      hasGPU: true,
      totalMemory: 4096,
      cpuCores: 8,
      batteryLevel: 80,
      thermalState: 'nominal',
      platform: 'ios'
    })),
    shouldProcessFrame: jest.fn(() => true),
    enableGPUAcceleration: jest.fn(() => Promise.resolve(true)),
    adaptProcessingIntensity: jest.fn(),
    on: jest.fn(),
    off: jest.fn()
  }
}));

describe('useCameraOptimization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useCameraOptimization());

    expect(result.current.metrics).toEqual({
      averageProcessingTime: 100,
      frameDropRate: 0.1,
      memoryUsage: 256,
      batteryDrain: 2,
      queueLength: 1,
      errorRate: 0.05
    });

    expect(result.current.profile).toEqual({
      id: 'balanced',
      maxConcurrentAnalysis: 2,
      frameSkipRatio: 0.3,
      analysisTimeout: 2000,
      useGPUAcceleration: true,
      memoryThreshold: 512,
      batteryThreshold: 20
    });

    expect(result.current.capabilities).toEqual({
      hasGPU: true,
      totalMemory: 4096,
      cpuCores: 8,
      batteryLevel: 80,
      thermalState: 'nominal',
      platform: 'ios'
    });
  });

  it('should provide shouldProcessFrame function', () => {
    const { result } = renderHook(() => useCameraOptimization());
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');

    const shouldProcess = result.current.shouldProcessFrame();

    expect(shouldProcess).toBe(true);
    expect(cameraProcessingOptimizer.shouldProcessFrame).toHaveBeenCalled();
  });

  it('should provide enableGPUAcceleration function', async () => {
    const { result } = renderHook(() => useCameraOptimization());
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');

    const enabled = await result.current.enableGPUAcceleration(AnalysisType.OCR);

    expect(enabled).toBe(true);
    expect(cameraProcessingOptimizer.enableGPUAcceleration).toHaveBeenCalledWith(AnalysisType.OCR);
  });

  it('should provide updateMetrics function', () => {
    const { result } = renderHook(() => useCameraOptimization());
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');

    const newMetrics = { averageProcessingTime: 150 };

    act(() => {
      result.current.updateMetrics(newMetrics);
    });

    expect(cameraProcessingOptimizer.adaptProcessingIntensity).toHaveBeenCalledWith({
      ...result.current.metrics,
      ...newMetrics
    });
  });

  it('should calculate isOptimized correctly', () => {
    const { result } = renderHook(() => useCameraOptimization());

    // With default values: averageProcessingTime (100) < analysisTimeout (2000) 
    // and memoryUsage (256) < memoryThreshold (512)
    expect(result.current.isOptimized).toBe(true);
  });

  it('should calculate isOptimized as false when performance is poor', () => {
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');
    
    // Mock poor performance metrics
    cameraProcessingOptimizer.getMetrics.mockReturnValue({
      averageProcessingTime: 3000, // Higher than threshold
      frameDropRate: 0.5,
      memoryUsage: 600, // Higher than threshold
      batteryDrain: 5,
      queueLength: 5,
      errorRate: 0.2
    });

    const { result } = renderHook(() => useCameraOptimization());

    expect(result.current.isOptimized).toBe(false);
  });

  it('should set up event listeners on mount', () => {
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');

    renderHook(() => useCameraOptimization());

    expect(cameraProcessingOptimizer.on).toHaveBeenCalledWith('metricsUpdated', expect.any(Function));
    expect(cameraProcessingOptimizer.on).toHaveBeenCalledWith('profileUpdated', expect.any(Function));
  });

  it('should clean up event listeners on unmount', () => {
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');
    const { unmount } = renderHook(() => useCameraOptimization());

    unmount();

    expect(cameraProcessingOptimizer.off).toHaveBeenCalledWith('metricsUpdated', expect.any(Function));
    expect(cameraProcessingOptimizer.off).toHaveBeenCalledWith('profileUpdated', expect.any(Function));
  });

  it('should handle metrics updates from events', () => {
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');
    let metricsHandler: Function;

    cameraProcessingOptimizer.on.mockImplementation((event: string, handler: Function) => {
      if (event === 'metricsUpdated') {
        metricsHandler = handler;
      }
    });

    const { result } = renderHook(() => useCameraOptimization());

    const newMetrics = {
      averageProcessingTime: 200,
      frameDropRate: 0.2,
      memoryUsage: 300,
      batteryDrain: 3,
      queueLength: 2,
      errorRate: 0.1
    };

    act(() => {
      metricsHandler(newMetrics);
    });

    expect(result.current.metrics).toEqual(newMetrics);
  });

  it('should handle profile updates from events', () => {
    const { cameraProcessingOptimizer } = require('../../services/CameraProcessingOptimizer');
    let profileHandler: Function;

    cameraProcessingOptimizer.on.mockImplementation((event: string, handler: Function) => {
      if (event === 'profileUpdated') {
        profileHandler = handler;
      }
    });

    const { result } = renderHook(() => useCameraOptimization());

    const newProfile = {
      id: 'high_performance',
      maxConcurrentAnalysis: 4,
      frameSkipRatio: 0.1,
      analysisTimeout: 3000,
      useGPUAcceleration: true,
      memoryThreshold: 1024,
      batteryThreshold: 30
    };

    act(() => {
      profileHandler(newProfile);
    });

    expect(result.current.profile).toEqual(newProfile);
  });
});
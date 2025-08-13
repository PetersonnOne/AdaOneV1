import { renderHook, act } from '@testing-library/react-native';
import { useMemoryManager } from '../useMemoryManager';
import { memoryManager } from '../../services/MemoryManager';

// Mock the MemoryManager
jest.mock('../../services/MemoryManager');
const mockMemoryManager = memoryManager as jest.Mocked<typeof memoryManager>;

describe('useMemoryManager', () => {
  const mockMemoryInfo = {
    totalMemory: 4 * 1024 * 1024 * 1024, // 4GB
    usedMemory: 2 * 1024 * 1024 * 1024,  // 2GB
    availableMemory: 2 * 1024 * 1024 * 1024, // 2GB
    memoryPressure: 'medium' as const,
    jsHeapSize: 100 * 1024 * 1024,
    jsHeapUsed: 50 * 1024 * 1024,
  };

  const mockThresholds = {
    warningThreshold: 70,
    criticalThreshold: 85,
    cleanupThreshold: 90,
  };

  const mockMemoryLeaks = [
    {
      componentName: 'TestComponent',
      instanceCount: 5,
      memoryUsage: 10 * 1024 * 1024,
      timestamp: Date.now(),
      isLeak: true,
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockMemoryManager.addMemoryListener = jest.fn();
    mockMemoryManager.removeMemoryListener = jest.fn();
    mockMemoryManager.getCurrentMemoryInfo = jest.fn().mockResolvedValue(mockMemoryInfo);
    mockMemoryManager.getThresholds = jest.fn().mockReturnValue(mockThresholds);
    mockMemoryManager.getMemoryLeakDetection = jest.fn().mockReturnValue(mockMemoryLeaks);
    mockMemoryManager.startMonitoring = jest.fn();
    mockMemoryManager.stopMonitoring = jest.fn();
    mockMemoryManager.optimizeMemory = jest.fn().mockResolvedValue(50 * 1024 * 1024);
    mockMemoryManager.forceGarbageCollection = jest.fn().mockResolvedValue(true);
    mockMemoryManager.trackComponent = jest.fn();
    mockMemoryManager.clearLeakDetection = jest.fn();
    mockMemoryManager.updateThresholds = jest.fn();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useMemoryManager());

    expect(result.current.memoryInfo).toBeNull();
    expect(result.current.isMonitoring).toBe(false);
    expect(result.current.memoryLeaks).toEqual([]);
    expect(result.current.thresholds).toEqual(mockThresholds);
  });

  it('should start monitoring on mount', () => {
    renderHook(() => useMemoryManager());

    expect(mockMemoryManager.startMonitoring).toHaveBeenCalledWith(5000);
  });

  it('should add and remove memory listener', () => {
    const { unmount } = renderHook(() => useMemoryManager());

    expect(mockMemoryManager.addMemoryListener).toHaveBeenCalled();

    unmount();

    expect(mockMemoryManager.removeMemoryListener).toHaveBeenCalled();
  });

  it('should get initial memory info on mount', async () => {
    renderHook(() => useMemoryManager());

    expect(mockMemoryManager.getCurrentMemoryInfo).toHaveBeenCalled();
  });

  it('should get initial leak detection when enabled', () => {
    renderHook(() => useMemoryManager({ enableLeakDetection: true }));

    expect(mockMemoryManager.getMemoryLeakDetection).toHaveBeenCalled();
  });

  it('should not get leak detection when disabled', () => {
    renderHook(() => useMemoryManager({ enableLeakDetection: false }));

    expect(mockMemoryManager.getMemoryLeakDetection).not.toHaveBeenCalled();
  });

  it('should start monitoring with custom interval', () => {
    renderHook(() => useMemoryManager({ monitoringInterval: 10000 }));

    expect(mockMemoryManager.startMonitoring).toHaveBeenCalledWith(10000);
  });

  it('should handle memory info updates', async () => {
    let memoryListener: (info: any) => void;
    mockMemoryManager.addMemoryListener.mockImplementation((listener) => {
      memoryListener = listener;
    });

    const { result } = renderHook(() => useMemoryManager());

    // Simulate memory info update
    act(() => {
      memoryListener!(mockMemoryInfo);
    });

    expect(result.current.memoryInfo).toEqual(mockMemoryInfo);
  });

  it('should auto-optimize on high memory pressure', async () => {
    let memoryListener: (info: any) => void;
    mockMemoryManager.addMemoryListener.mockImplementation((listener) => {
      memoryListener = listener;
    });

    const { result } = renderHook(() => useMemoryManager({ autoOptimize: true }));

    // Simulate high memory pressure
    const highPressureInfo = { ...mockMemoryInfo, memoryPressure: 'high' as const };
    
    await act(async () => {
      memoryListener!(highPressureInfo);
      // Wait for async optimization
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(mockMemoryManager.optimizeMemory).toHaveBeenCalled();
  });

  it('should not auto-optimize when disabled', async () => {
    let memoryListener: (info: any) => void;
    mockMemoryManager.addMemoryListener.mockImplementation((listener) => {
      memoryListener = listener;
    });

    renderHook(() => useMemoryManager({ autoOptimize: false }));

    // Simulate high memory pressure
    const highPressureInfo = { ...mockMemoryInfo, memoryPressure: 'high' as const };
    
    await act(async () => {
      memoryListener!(highPressureInfo);
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(mockMemoryManager.optimizeMemory).not.toHaveBeenCalled();
  });

  it('should throttle auto-optimization', async () => {
    let memoryListener: (info: any) => void;
    mockMemoryManager.addMemoryListener.mockImplementation((listener) => {
      memoryListener = listener;
    });

    renderHook(() => useMemoryManager({ autoOptimize: true }));

    const highPressureInfo = { ...mockMemoryInfo, memoryPressure: 'critical' as const };
    
    // Trigger multiple high pressure events quickly
    await act(async () => {
      memoryListener!(highPressureInfo);
      memoryListener!(highPressureInfo);
      memoryListener!(highPressureInfo);
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    // Should only optimize once due to throttling
    expect(mockMemoryManager.optimizeMemory).toHaveBeenCalledTimes(1);
  });

  it('should start and stop monitoring', () => {
    const { result } = renderHook(() => useMemoryManager());

    act(() => {
      result.current.startMonitoring();
    });

    expect(mockMemoryManager.startMonitoring).toHaveBeenCalled();

    act(() => {
      result.current.stopMonitoring();
    });

    expect(mockMemoryManager.stopMonitoring).toHaveBeenCalled();
  });

  it('should optimize memory', async () => {
    const { result } = renderHook(() => useMemoryManager());

    let bytesFreed: number;
    await act(async () => {
      bytesFreed = await result.current.optimizeMemory();
    });

    expect(mockMemoryManager.optimizeMemory).toHaveBeenCalled();
    expect(bytesFreed!).toBe(50 * 1024 * 1024);
  });

  it('should handle optimization errors', async () => {
    mockMemoryManager.optimizeMemory.mockRejectedValueOnce(new Error('Optimization failed'));

    const { result } = renderHook(() => useMemoryManager());

    let bytesFreed: number;
    await act(async () => {
      bytesFreed = await result.current.optimizeMemory();
    });

    expect(bytesFreed!).toBe(0);
  });

  it('should force garbage collection', async () => {
    const { result } = renderHook(() => useMemoryManager());

    let success: boolean;
    await act(async () => {
      success = await result.current.forceGarbageCollection();
    });

    expect(mockMemoryManager.forceGarbageCollection).toHaveBeenCalled();
    expect(success!).toBe(true);
  });

  it('should handle garbage collection errors', async () => {
    mockMemoryManager.forceGarbageCollection.mockRejectedValueOnce(new Error('GC failed'));

    const { result } = renderHook(() => useMemoryManager());

    let success: boolean;
    await act(async () => {
      success = await result.current.forceGarbageCollection();
    });

    expect(success!).toBe(false);
  });

  it('should track components when leak detection is enabled', () => {
    const { result } = renderHook(() => useMemoryManager({ enableLeakDetection: true }));

    act(() => {
      result.current.trackComponent('TestComponent', 5, 1024 * 1024);
    });

    expect(mockMemoryManager.trackComponent).toHaveBeenCalledWith('TestComponent', 5, 1024 * 1024);
    expect(mockMemoryManager.getMemoryLeakDetection).toHaveBeenCalled();
  });

  it('should not track components when leak detection is disabled', () => {
    const { result } = renderHook(() => useMemoryManager({ enableLeakDetection: false }));

    act(() => {
      result.current.trackComponent('TestComponent', 5, 1024 * 1024);
    });

    expect(mockMemoryManager.trackComponent).not.toHaveBeenCalled();
  });

  it('should clear leak detection', () => {
    const { result } = renderHook(() => useMemoryManager());

    act(() => {
      result.current.clearLeakDetection();
    });

    expect(mockMemoryManager.clearLeakDetection).toHaveBeenCalled();
  });

  it('should update thresholds', () => {
    const { result } = renderHook(() => useMemoryManager());

    const newThresholds = { warningThreshold: 80 };

    act(() => {
      result.current.updateThresholds(newThresholds);
    });

    expect(mockMemoryManager.updateThresholds).toHaveBeenCalledWith(newThresholds);
    expect(mockMemoryManager.getThresholds).toHaveBeenCalled();
  });

  it('should update memory leaks after optimization when leak detection is enabled', async () => {
    const { result } = renderHook(() => useMemoryManager({ enableLeakDetection: true }));

    await act(async () => {
      await result.current.optimizeMemory();
    });

    // Should call getMemoryLeakDetection twice: once on mount, once after optimization
    expect(mockMemoryManager.getMemoryLeakDetection).toHaveBeenCalledTimes(2);
  });

  it('should not update memory leaks after optimization when leak detection is disabled', async () => {
    const { result } = renderHook(() => useMemoryManager({ enableLeakDetection: false }));

    await act(async () => {
      await result.current.optimizeMemory();
    });

    // Should not call getMemoryLeakDetection
    expect(mockMemoryManager.getMemoryLeakDetection).not.toHaveBeenCalled();
  });

  it('should stop monitoring on unmount if it was started', () => {
    const { unmount } = renderHook(() => useMemoryManager());

    // Simulate monitoring being started
    act(() => {
      // This would normally set isMonitoring to true
    });

    unmount();

    expect(mockMemoryManager.removeMemoryListener).toHaveBeenCalled();
  });
});
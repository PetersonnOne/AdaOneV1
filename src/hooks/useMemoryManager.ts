import { useState, useEffect, useCallback, useRef } from 'react';
import { memoryManager, MemoryInfo, MemoryThresholds, MemoryLeakDetection } from '../services/MemoryManager';

export interface UseMemoryManagerOptions {
  monitoringInterval?: number;
  autoOptimize?: boolean;
  enableLeakDetection?: boolean;
}

export interface UseMemoryManagerReturn {
  memoryInfo: MemoryInfo | null;
  isMonitoring: boolean;
  memoryLeaks: MemoryLeakDetection[];
  thresholds: MemoryThresholds;
  startMonitoring: () => void;
  stopMonitoring: () => void;
  optimizeMemory: () => Promise<number>;
  forceGarbageCollection: () => Promise<boolean>;
  trackComponent: (componentName: string, instanceCount: number, memoryUsage: number) => void;
  clearLeakDetection: () => void;
  updateThresholds: (thresholds: Partial<MemoryThresholds>) => void;
}

export const useMemoryManager = (options: UseMemoryManagerOptions = {}): UseMemoryManagerReturn => {
  const {
    monitoringInterval = 5000,
    autoOptimize = true,
    enableLeakDetection = true,
  } = options;

  const [memoryInfo, setMemoryInfo] = useState<MemoryInfo | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [memoryLeaks, setMemoryLeaks] = useState<MemoryLeakDetection[]>([]);
  const [thresholds, setThresholds] = useState<MemoryThresholds>(memoryManager.getThresholds());
  
  const lastOptimizationTime = useRef<number>(0);
  const optimizationCooldown = 30000; // 30 seconds cooldown between optimizations

  // Memory info listener
  const handleMemoryUpdate = useCallback((info: MemoryInfo) => {
    setMemoryInfo(info);

    // Auto-optimize if enabled and memory pressure is high
    if (autoOptimize && (info.memoryPressure === 'high' || info.memoryPressure === 'critical')) {
      const now = Date.now();
      if (now - lastOptimizationTime.current > optimizationCooldown) {
        lastOptimizationTime.current = now;
        memoryManager.optimizeMemory().catch(error => {
          console.error('Auto memory optimization failed:', error);
        });
      }
    }
  }, [autoOptimize]);

  // Start monitoring
  const startMonitoring = useCallback(() => {
    if (!isMonitoring) {
      memoryManager.startMonitoring(monitoringInterval);
      setIsMonitoring(true);
    }
  }, [isMonitoring, monitoringInterval]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (isMonitoring) {
      memoryManager.stopMonitoring();
      setIsMonitoring(false);
    }
  }, [isMonitoring]);

  // Optimize memory
  const optimizeMemory = useCallback(async (): Promise<number> => {
    try {
      const bytesFreed = await memoryManager.optimizeMemory();
      
      // Update memory leaks after optimization
      if (enableLeakDetection) {
        setMemoryLeaks(memoryManager.getMemoryLeakDetection());
      }
      
      return bytesFreed;
    } catch (error) {
      console.error('Memory optimization failed:', error);
      return 0;
    }
  }, [enableLeakDetection]);

  // Force garbage collection
  const forceGarbageCollection = useCallback(async (): Promise<boolean> => {
    try {
      return await memoryManager.forceGarbageCollection();
    } catch (error) {
      console.error('Garbage collection failed:', error);
      return false;
    }
  }, []);

  // Track component for leak detection
  const trackComponent = useCallback((componentName: string, instanceCount: number, memoryUsage: number) => {
    if (enableLeakDetection) {
      memoryManager.trackComponent(componentName, instanceCount, memoryUsage);
      setMemoryLeaks(memoryManager.getMemoryLeakDetection());
    }
  }, [enableLeakDetection]);

  // Clear leak detection
  const clearLeakDetection = useCallback(() => {
    memoryManager.clearLeakDetection();
    setMemoryLeaks([]);
  }, []);

  // Update thresholds
  const updateThresholds = useCallback((newThresholds: Partial<MemoryThresholds>) => {
    memoryManager.updateThresholds(newThresholds);
    setThresholds(memoryManager.getThresholds());
  }, []);

  // Setup and cleanup
  useEffect(() => {
    // Add memory listener
    memoryManager.addMemoryListener(handleMemoryUpdate);

    // Get initial memory info
    memoryManager.getCurrentMemoryInfo().then(setMemoryInfo).catch(error => {
      console.error('Failed to get initial memory info:', error);
    });

    // Get initial leak detection if enabled
    if (enableLeakDetection) {
      setMemoryLeaks(memoryManager.getMemoryLeakDetection());
    }

    return () => {
      // Remove memory listener
      memoryManager.removeMemoryListener(handleMemoryUpdate);
      
      // Stop monitoring if we started it
      if (isMonitoring) {
        memoryManager.stopMonitoring();
      }
    };
  }, [handleMemoryUpdate, enableLeakDetection, isMonitoring]);

  // Auto-start monitoring on mount if not already monitoring
  useEffect(() => {
    if (!isMonitoring) {
      startMonitoring();
    }
  }, [startMonitoring, isMonitoring]);

  return {
    memoryInfo,
    isMonitoring,
    memoryLeaks,
    thresholds,
    startMonitoring,
    stopMonitoring,
    optimizeMemory,
    forceGarbageCollection,
    trackComponent,
    clearLeakDetection,
    updateThresholds,
  };
};

export default useMemoryManager;
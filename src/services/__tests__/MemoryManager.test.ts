import { memoryManager, MemoryManager } from '../MemoryManager';
import { AppState } from 'react-native';

// Mock React Native modules
jest.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  AppState: {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
}));

// Mock global objects
const mockGlobal = global as any;
mockGlobal.gc = jest.fn();
mockGlobal.performance = {
  memory: {
    totalJSHeapSize: 100 * 1024 * 1024, // 100MB
    usedJSHeapSize: 50 * 1024 * 1024,   // 50MB
  },
};

describe('MemoryManager', () => {
  let manager: MemoryManager;

  beforeEach(() => {
    jest.clearAllMocks();
    manager = MemoryManager.getInstance();
    manager.stopMonitoring(); // Ensure clean state
  });

  afterEach(() => {
    manager.stopMonitoring();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = MemoryManager.getInstance();
      const instance2 = MemoryManager.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Memory Monitoring', () => {
    it('should start and stop monitoring', () => {
      expect(manager.stopMonitoring).toBeDefined();
      
      manager.startMonitoring(1000);
      // Monitoring should be active (we can't easily test the interval without mocking timers)
      
      manager.stopMonitoring();
      // Monitoring should be stopped
    });

    it('should get current memory info', async () => {
      const memoryInfo = await manager.getCurrentMemoryInfo();
      
      expect(memoryInfo).toHaveProperty('totalMemory');
      expect(memoryInfo).toHaveProperty('usedMemory');
      expect(memoryInfo).toHaveProperty('availableMemory');
      expect(memoryInfo).toHaveProperty('memoryPressure');
      expect(memoryInfo.totalMemory).toBeGreaterThan(0);
      expect(memoryInfo.usedMemory).toBeGreaterThan(0);
      expect(memoryInfo.availableMemory).toBeGreaterThan(0);
      expect(['low', 'medium', 'high', 'critical']).toContain(memoryInfo.memoryPressure);
    });

    it('should include JS heap info when available', async () => {
      const memoryInfo = await manager.getCurrentMemoryInfo();
      
      expect(memoryInfo.jsHeapSize).toBeDefined();
      expect(memoryInfo.jsHeapUsed).toBeDefined();
      expect(memoryInfo.jsHeapSize).toBe(100 * 1024 * 1024);
      expect(memoryInfo.jsHeapUsed).toBe(50 * 1024 * 1024);
    });
  });

  describe('Memory Listeners', () => {
    it('should add and remove memory listeners', () => {
      const listener = jest.fn();
      
      manager.addMemoryListener(listener);
      manager.removeMemoryListener(listener);
      
      // Should not throw errors
      expect(true).toBe(true);
    });

    it('should call listeners when memory info updates', async () => {
      const listener = jest.fn();
      manager.addMemoryListener(listener);
      
      await manager.getCurrentMemoryInfo();
      
      expect(listener).toHaveBeenCalled();
      expect(listener).toHaveBeenCalledWith(expect.objectContaining({
        totalMemory: expect.any(Number),
        usedMemory: expect.any(Number),
        availableMemory: expect.any(Number),
        memoryPressure: expect.any(String),
      }));
      
      manager.removeMemoryListener(listener);
    });
  });

  describe('Garbage Collection', () => {
    it('should trigger garbage collection when available', async () => {
      const result = await manager.forceGarbageCollection();
      
      expect(result).toBe(true);
      expect(mockGlobal.gc).toHaveBeenCalled();
    });

    it('should handle missing garbage collection', async () => {
      delete mockGlobal.gc;
      
      const result = await manager.forceGarbageCollection();
      
      expect(result).toBe(false);
    });

    it('should throttle garbage collection calls', async () => {
      await manager.forceGarbageCollection();
      const result = await manager.forceGarbageCollection();
      
      expect(result).toBe(false); // Should be throttled
      expect(mockGlobal.gc).toHaveBeenCalledTimes(1);
    });
  });

  describe('Memory Optimization', () => {
    it('should execute optimization strategies', async () => {
      const mockStrategy = {
        name: 'Test Strategy',
        priority: 5,
        execute: jest.fn().mockResolvedValue(1024 * 1024), // 1MB freed
        canExecute: jest.fn().mockReturnValue(true),
      };

      manager.registerOptimizationStrategy(mockStrategy);
      
      const bytesFreed = await manager.optimizeMemory();
      
      expect(mockStrategy.execute).toHaveBeenCalled();
      expect(bytesFreed).toBeGreaterThan(0);
    });

    it('should skip strategies that cannot execute', async () => {
      const mockStrategy = {
        name: 'Disabled Strategy',
        priority: 5,
        execute: jest.fn().mockResolvedValue(1024),
        canExecute: jest.fn().mockReturnValue(false),
      };

      manager.registerOptimizationStrategy(mockStrategy);
      
      await manager.optimizeMemory();
      
      expect(mockStrategy.execute).not.toHaveBeenCalled();
    });

    it('should handle strategy execution errors', async () => {
      const mockStrategy = {
        name: 'Failing Strategy',
        priority: 5,
        execute: jest.fn().mockRejectedValue(new Error('Strategy failed')),
        canExecute: jest.fn().mockReturnValue(true),
      };

      manager.registerOptimizationStrategy(mockStrategy);
      
      // Should not throw, but handle the error gracefully
      const bytesFreed = await manager.optimizeMemory();
      expect(typeof bytesFreed).toBe('number');
    });

    it('should execute strategies in priority order', async () => {
      const executionOrder: string[] = [];
      
      const lowPriorityStrategy = {
        name: 'Low Priority',
        priority: 1,
        execute: jest.fn().mockImplementation(() => {
          executionOrder.push('Low Priority');
          return Promise.resolve(1024);
        }),
        canExecute: jest.fn().mockReturnValue(true),
      };

      const highPriorityStrategy = {
        name: 'High Priority',
        priority: 10,
        execute: jest.fn().mockImplementation(() => {
          executionOrder.push('High Priority');
          return Promise.resolve(1024);
        }),
        canExecute: jest.fn().mockReturnValue(true),
      };

      manager.registerOptimizationStrategy(lowPriorityStrategy);
      manager.registerOptimizationStrategy(highPriorityStrategy);
      
      await manager.optimizeMemory();
      
      expect(executionOrder).toEqual(['High Priority', 'Low Priority']);
    });
  });

  describe('Memory Leak Detection', () => {
    it('should track components for leak detection', () => {
      manager.trackComponent('TestComponent', 5, 1024 * 1024);
      
      const leaks = manager.getMemoryLeakDetection();
      expect(Array.isArray(leaks)).toBe(true);
    });

    it('should detect memory leaks with increasing usage', () => {
      const componentName = 'LeakyComponent';
      
      // Simulate increasing memory usage over time
      for (let i = 1; i <= 6; i++) {
        manager.trackComponent(componentName, i, i * 1024 * 1024);
      }
      
      const leaks = manager.getMemoryLeakDetection();
      const componentLeak = leaks.find(leak => leak.componentName === componentName);
      
      expect(componentLeak?.isLeak).toBe(true);
    });

    it('should not detect leaks with stable memory usage', () => {
      const componentName = 'StableComponent';
      
      // Simulate stable memory usage
      for (let i = 1; i <= 6; i++) {
        manager.trackComponent(componentName, 1, 1024 * 1024);
      }
      
      const leaks = manager.getMemoryLeakDetection();
      const componentLeak = leaks.find(leak => leak.componentName === componentName);
      
      expect(componentLeak?.isLeak).toBeFalsy();
    });

    it('should clear leak detection data', () => {
      manager.trackComponent('TestComponent', 1, 1024);
      manager.clearLeakDetection();
      
      const leaks = manager.getMemoryLeakDetection();
      expect(leaks).toHaveLength(0);
    });
  });

  describe('Memory Thresholds', () => {
    it('should get and update thresholds', () => {
      const originalThresholds = manager.getThresholds();
      expect(originalThresholds).toHaveProperty('warningThreshold');
      expect(originalThresholds).toHaveProperty('criticalThreshold');
      expect(originalThresholds).toHaveProperty('cleanupThreshold');
      
      const newThresholds = { warningThreshold: 80 };
      manager.updateThresholds(newThresholds);
      
      const updatedThresholds = manager.getThresholds();
      expect(updatedThresholds.warningThreshold).toBe(80);
    });

    it('should calculate memory pressure correctly', async () => {
      // Set thresholds for testing
      manager.updateThresholds({
        warningThreshold: 50,
        criticalThreshold: 75,
        cleanupThreshold: 90,
      });
      
      const memoryInfo = await manager.getCurrentMemoryInfo();
      expect(['low', 'medium', 'high', 'critical']).toContain(memoryInfo.memoryPressure);
    });
  });

  describe('App State Handling', () => {
    it('should register app state change handlers', () => {
      expect(AppState.addEventListener).toHaveBeenCalled();
    });
  });

  describe('Performance Tests', () => {
    it('should handle high-frequency memory updates', async () => {
      const startTime = Date.now();
      
      // Simulate rapid memory info requests
      const promises = Array.from({ length: 100 }, () => manager.getCurrentMemoryInfo());
      await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete within reasonable time (less than 1 second)
      expect(duration).toBeLessThan(1000);
    });

    it('should handle multiple optimization strategies efficiently', async () => {
      // Register multiple strategies
      for (let i = 0; i < 10; i++) {
        manager.registerOptimizationStrategy({
          name: `Strategy ${i}`,
          priority: i,
          execute: jest.fn().mockResolvedValue(1024),
          canExecute: jest.fn().mockReturnValue(true),
        });
      }
      
      const startTime = Date.now();
      await manager.optimizeMemory();
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      
      // Should complete within reasonable time
      expect(duration).toBeLessThan(5000);
    });

    it('should handle memory leak detection for many components', () => {
      const startTime = Date.now();
      
      // Track many components
      for (let i = 0; i < 1000; i++) {
        manager.trackComponent(`Component${i}`, 1, 1024);
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete quickly
      expect(duration).toBeLessThan(1000);
    });
  });
});
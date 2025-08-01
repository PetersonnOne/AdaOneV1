import { memoryManager } from '../services/MemoryManager';

/**
 * Integration utilities for memory management with existing services
 */

/**
 * Register memory optimization strategies for the Gemma service
 */
export const registerGemmaMemoryStrategies = () => {
  // Strategy to unload unused models
  memoryManager.registerOptimizationStrategy({
    name: 'Unload Unused Gemma Models',
    priority: 9,
    execute: async () => {
      // In a real implementation, this would interface with GemmaService
      // to unload models that haven't been used recently
      console.log('Unloading unused Gemma models...');
      return 500 * 1024 * 1024; // Simulate 500MB freed
    },
    canExecute: () => {
      // Check if there are models that can be unloaded
      return true;
    },
  });

  // Strategy to clear model inference cache
  memoryManager.registerOptimizationStrategy({
    name: 'Clear Model Inference Cache',
    priority: 7,
    execute: async () => {
      console.log('Clearing model inference cache...');
      return 100 * 1024 * 1024; // Simulate 100MB freed
    },
    canExecute: () => true,
  });
};

/**
 * Register memory optimization strategies for conversation management
 */
export const registerConversationMemoryStrategies = () => {
  // Strategy to clear old conversation cache
  memoryManager.registerOptimizationStrategy({
    name: 'Clear Old Conversation Cache',
    priority: 6,
    execute: async () => {
      console.log('Clearing old conversation cache...');
      return 50 * 1024 * 1024; // Simulate 50MB freed
    },
    canExecute: () => true,
  });

  // Strategy to compress conversation history
  memoryManager.registerOptimizationStrategy({
    name: 'Compress Conversation History',
    priority: 5,
    execute: async () => {
      console.log('Compressing conversation history...');
      return 30 * 1024 * 1024; // Simulate 30MB freed
    },
    canExecute: () => true,
  });
};

/**
 * Register memory optimization strategies for performance monitoring
 */
export const registerPerformanceMemoryStrategies = () => {
  // Strategy to clear performance metrics history
  memoryManager.registerOptimizationStrategy({
    name: 'Clear Performance Metrics History',
    priority: 4,
    execute: async () => {
      console.log('Clearing performance metrics history...');
      return 10 * 1024 * 1024; // Simulate 10MB freed
    },
    canExecute: () => true,
  });
};

/**
 * Register memory optimization strategies for storage management
 */
export const registerStorageMemoryStrategies = () => {
  // Strategy to clear temporary files
  memoryManager.registerOptimizationStrategy({
    name: 'Clear Temporary Storage Files',
    priority: 8,
    execute: async () => {
      console.log('Clearing temporary storage files...');
      return 75 * 1024 * 1024; // Simulate 75MB freed
    },
    canExecute: () => true,
  });

  // Strategy to optimize storage cache
  memoryManager.registerOptimizationStrategy({
    name: 'Optimize Storage Cache',
    priority: 6,
    execute: async () => {
      console.log('Optimizing storage cache...');
      return 25 * 1024 * 1024; // Simulate 25MB freed
    },
    canExecute: () => true,
  });
};

/**
 * Initialize all memory optimization strategies
 */
export const initializeMemoryOptimization = () => {
  registerGemmaMemoryStrategies();
  registerConversationMemoryStrategies();
  registerPerformanceMemoryStrategies();
  registerStorageMemoryStrategies();
  
  console.log('Memory optimization strategies initialized');
};

/**
 * Component memory tracking helper
 */
export class ComponentMemoryTracker {
  private static componentCounts: Map<string, number> = new Map();
  private static componentMemory: Map<string, number> = new Map();

  /**
   * Track component mount
   */
  static trackMount(componentName: string, estimatedMemoryUsage: number = 1024): void {
    const currentCount = this.componentCounts.get(componentName) || 0;
    const currentMemory = this.componentMemory.get(componentName) || 0;
    
    this.componentCounts.set(componentName, currentCount + 1);
    this.componentMemory.set(componentName, currentMemory + estimatedMemoryUsage);
    
    memoryManager.trackComponent(
      componentName,
      currentCount + 1,
      currentMemory + estimatedMemoryUsage
    );
  }

  /**
   * Track component unmount
   */
  static trackUnmount(componentName: string, estimatedMemoryUsage: number = 1024): void {
    const currentCount = this.componentCounts.get(componentName) || 0;
    const currentMemory = this.componentMemory.get(componentName) || 0;
    
    if (currentCount > 0) {
      this.componentCounts.set(componentName, currentCount - 1);
      this.componentMemory.set(componentName, Math.max(0, currentMemory - estimatedMemoryUsage));
      
      memoryManager.trackComponent(
        componentName,
        currentCount - 1,
        Math.max(0, currentMemory - estimatedMemoryUsage)
      );
    }
  }

  /**
   * Get component statistics
   */
  static getComponentStats(): Array<{ name: string; count: number; memory: number }> {
    const stats: Array<{ name: string; count: number; memory: number }> = [];
    
    for (const [name, count] of this.componentCounts.entries()) {
      const memory = this.componentMemory.get(name) || 0;
      stats.push({ name, count, memory });
    }
    
    return stats.sort((a, b) => b.memory - a.memory);
  }

  /**
   * Clear all tracking data
   */
  static clear(): void {
    this.componentCounts.clear();
    this.componentMemory.clear();
  }
}

/**
 * React hook for component memory tracking
 */
export const useComponentMemoryTracking = (
  componentName: string,
  estimatedMemoryUsage: number = 1024
) => {
  // This would be implemented as a React hook in a real application
  // For now, we'll just provide the tracking functions
  return {
    trackMount: () => ComponentMemoryTracker.trackMount(componentName, estimatedMemoryUsage),
    trackUnmount: () => ComponentMemoryTracker.trackUnmount(componentName, estimatedMemoryUsage),
  };
};

/**
 * Memory pressure response utilities
 */
export const MemoryPressureHandler = {
  /**
   * Handle low memory pressure
   */
  handleLowPressure: () => {
    console.log('Memory pressure: LOW - Normal operation');
  },

  /**
   * Handle medium memory pressure
   */
  handleMediumPressure: () => {
    console.log('Memory pressure: MEDIUM - Consider optimization');
    // Could trigger light cleanup operations
  },

  /**
   * Handle high memory pressure
   */
  handleHighPressure: async () => {
    console.log('Memory pressure: HIGH - Executing optimization');
    await memoryManager.optimizeMemory();
  },

  /**
   * Handle critical memory pressure
   */
  handleCriticalPressure: async () => {
    console.log('Memory pressure: CRITICAL - Emergency cleanup');
    await memoryManager.optimizeMemory();
    await memoryManager.forceGarbageCollection();
  },
};

/**
 * Memory monitoring configuration
 */
export const MemoryConfig = {
  // Default monitoring interval (5 seconds)
  DEFAULT_MONITORING_INTERVAL: 5000,
  
  // Memory thresholds (percentages)
  DEFAULT_THRESHOLDS: {
    warningThreshold: 70,
    criticalThreshold: 85,
    cleanupThreshold: 90,
  },
  
  // Component memory estimates (bytes)
  COMPONENT_MEMORY_ESTIMATES: {
    ChatInterface: 5 * 1024 * 1024,      // 5MB
    MessageBubble: 50 * 1024,            // 50KB
    ModelSwitcher: 2 * 1024 * 1024,      // 2MB
    PerformanceMonitor: 1 * 1024 * 1024, // 1MB
    SettingsScreen: 500 * 1024,          // 500KB
  },
};

export default {
  initializeMemoryOptimization,
  ComponentMemoryTracker,
  MemoryPressureHandler,
  MemoryConfig,
};
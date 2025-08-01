import { Platform, AppState, AppStateStatus } from 'react-native';

export interface MemoryInfo {
  totalMemory: number;
  usedMemory: number;
  availableMemory: number;
  memoryPressure: 'low' | 'medium' | 'high' | 'critical';
  jsHeapSize?: number;
  jsHeapUsed?: number;
}

export interface MemoryThresholds {
  warningThreshold: number; // Percentage of total memory
  criticalThreshold: number; // Percentage of total memory
  cleanupThreshold: number; // Percentage of total memory
}

export interface MemoryOptimizationStrategy {
  name: string;
  priority: number;
  execute: () => Promise<number>; // Returns bytes freed
  canExecute: () => boolean;
}

export interface MemoryLeakDetection {
  componentName: string;
  instanceCount: number;
  memoryUsage: number;
  timestamp: number;
  isLeak: boolean;
}

export class MemoryManager {
  private static instance: MemoryManager;
  private memoryInfo: MemoryInfo | null = null;
  private thresholds: MemoryThresholds;
  private optimizationStrategies: MemoryOptimizationStrategy[] = [];
  private memoryMonitoringInterval: NodeJS.Timeout | null = null;
  private leakDetectionMap: Map<string, MemoryLeakDetection[]> = new Map();
  private listeners: ((info: MemoryInfo) => void)[] = [];
  private isMonitoring = false;
  private lastGCTime = 0;
  private gcThrottleMs = 5000; // Minimum time between GC calls

  private constructor() {
    this.thresholds = {
      warningThreshold: 70, // 70% of total memory
      criticalThreshold: 85, // 85% of total memory
      cleanupThreshold: 90, // 90% of total memory
    };

    this.initializeOptimizationStrategies();
    this.setupAppStateHandlers();
  }

  public static getInstance(): MemoryManager {
    if (!MemoryManager.instance) {
      MemoryManager.instance = new MemoryManager();
    }
    return MemoryManager.instance;
  }

  /**
   * Start memory monitoring
   */
  public startMonitoring(intervalMs: number = 5000): void {
    if (this.isMonitoring) return;

    this.isMonitoring = true;
    this.memoryMonitoringInterval = setInterval(async () => {
      await this.updateMemoryInfo();
      await this.checkMemoryPressure();
    }, intervalMs);

    // Initial memory check
    this.updateMemoryInfo();
  }

  /**
   * Stop memory monitoring
   */
  public stopMonitoring(): void {
    if (this.memoryMonitoringInterval) {
      clearInterval(this.memoryMonitoringInterval);
      this.memoryMonitoringInterval = null;
    }
    this.isMonitoring = false;
  }

  /**
   * Get current memory information
   */
  public async getCurrentMemoryInfo(): Promise<MemoryInfo> {
    await this.updateMemoryInfo();
    return this.memoryInfo!;
  }

  /**
   * Add memory info listener
   */
  public addMemoryListener(listener: (info: MemoryInfo) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Remove memory info listener
   */
  public removeMemoryListener(listener: (info: MemoryInfo) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Force garbage collection if available
   */
  public async forceGarbageCollection(): Promise<boolean> {
    const now = Date.now();
    if (now - this.lastGCTime < this.gcThrottleMs) {
      return false; // Throttled
    }

    try {
      // In React Native, we can suggest garbage collection
      if (global.gc) {
        global.gc();
        this.lastGCTime = now;
        console.log('Manual garbage collection triggered');
        return true;
      }

      // Alternative approach for React Native
      if (Platform.OS === 'android' && global.__DEV__) {
        // In development, we can use performance.gc if available
        if ((global as any).performance?.gc) {
          (global as any).performance.gc();
          this.lastGCTime = now;
          return true;
        }
      }

      return false;
    } catch (error) {
      console.error('Failed to trigger garbage collection:', error);
      return false;
    }
  }

  /**
   * Execute memory optimization strategies
   */
  public async optimizeMemory(): Promise<number> {
    let totalFreed = 0;
    const sortedStrategies = this.optimizationStrategies
      .filter(strategy => strategy.canExecute())
      .sort((a, b) => b.priority - a.priority);

    for (const strategy of sortedStrategies) {
      try {
        const freed = await strategy.execute();
        totalFreed += freed;
        console.log(`Memory optimization strategy '${strategy.name}' freed ${freed} bytes`);
      } catch (error) {
        console.error(`Memory optimization strategy '${strategy.name}' failed:`, error);
      }
    }

    // Force garbage collection after optimization
    await this.forceGarbageCollection();

    return totalFreed;
  }

  /**
   * Register a memory optimization strategy
   */
  public registerOptimizationStrategy(strategy: MemoryOptimizationStrategy): void {
    this.optimizationStrategies.push(strategy);
    this.optimizationStrategies.sort((a, b) => b.priority - a.priority);
  }

  /**
   * Track component for memory leak detection
   */
  public trackComponent(componentName: string, instanceCount: number, memoryUsage: number): void {
    const timestamp = Date.now();
    const detection: MemoryLeakDetection = {
      componentName,
      instanceCount,
      memoryUsage,
      timestamp,
      isLeak: false,
    };

    if (!this.leakDetectionMap.has(componentName)) {
      this.leakDetectionMap.set(componentName, []);
    }

    const history = this.leakDetectionMap.get(componentName)!;
    history.push(detection);

    // Keep only last 10 entries
    if (history.length > 10) {
      history.shift();
    }

    // Check for memory leak patterns
    this.detectMemoryLeaks(componentName, history);
  }

  /**
   * Get memory leak detection results
   */
  public getMemoryLeakDetection(): MemoryLeakDetection[] {
    const leaks: MemoryLeakDetection[] = [];
    
    for (const [componentName, history] of this.leakDetectionMap.entries()) {
      const latestEntry = history[history.length - 1];
      if (latestEntry?.isLeak) {
        leaks.push(latestEntry);
      }
    }

    return leaks;
  }

  /**
   * Clear memory leak detection data
   */
  public clearLeakDetection(): void {
    this.leakDetectionMap.clear();
  }

  /**
   * Update memory thresholds
   */
  public updateThresholds(thresholds: Partial<MemoryThresholds>): void {
    this.thresholds = { ...this.thresholds, ...thresholds };
  }

  /**
   * Get current memory thresholds
   */
  public getThresholds(): MemoryThresholds {
    return { ...this.thresholds };
  }

  private async updateMemoryInfo(): Promise<void> {
    try {
      // Get memory information based on platform
      const memoryInfo = await this.getMemoryInfo();
      this.memoryInfo = memoryInfo;

      // Notify listeners
      this.listeners.forEach(listener => {
        try {
          listener(memoryInfo);
        } catch (error) {
          console.error('Memory listener error:', error);
        }
      });
    } catch (error) {
      console.error('Failed to update memory info:', error);
    }
  }

  private async getMemoryInfo(): Promise<MemoryInfo> {
    // This is a simplified implementation
    // In a real React Native app, you'd use native modules to get actual memory info
    
    const totalMemory = this.getTotalMemory();
    const usedMemory = this.getUsedMemory();
    const availableMemory = totalMemory - usedMemory;
    const memoryPressure = this.calculateMemoryPressure(usedMemory, totalMemory);

    let jsHeapSize: number | undefined;
    let jsHeapUsed: number | undefined;

    // Get JS heap info if available
    if ((global as any).performance?.memory) {
      const memory = (global as any).performance.memory;
      jsHeapSize = memory.totalJSHeapSize;
      jsHeapUsed = memory.usedJSHeapSize;
    }

    return {
      totalMemory,
      usedMemory,
      availableMemory,
      memoryPressure,
      jsHeapSize,
      jsHeapUsed,
    };
  }

  private getTotalMemory(): number {
    // Simplified - in real app, get from native module
    if (Platform.OS === 'ios') {
      return 4 * 1024 * 1024 * 1024; // 4GB typical for modern iOS devices
    } else {
      return 6 * 1024 * 1024 * 1024; // 6GB typical for modern Android devices
    }
  }

  private getUsedMemory(): number {
    // Simplified - in real app, get from native module
    let baseUsage = 512 * 1024 * 1024; // 512MB base usage

    // Add JS heap usage if available
    if ((global as any).performance?.memory) {
      baseUsage += (global as any).performance.memory.usedJSHeapSize;
    }

    return baseUsage;
  }

  private calculateMemoryPressure(used: number, total: number): 'low' | 'medium' | 'high' | 'critical' {
    const percentage = (used / total) * 100;

    if (percentage >= this.thresholds.cleanupThreshold) {
      return 'critical';
    } else if (percentage >= this.thresholds.criticalThreshold) {
      return 'high';
    } else if (percentage >= this.thresholds.warningThreshold) {
      return 'medium';
    } else {
      return 'low';
    }
  }

  private async checkMemoryPressure(): Promise<void> {
    if (!this.memoryInfo) return;

    const { memoryPressure } = this.memoryInfo;

    switch (memoryPressure) {
      case 'critical':
        console.warn('Critical memory pressure detected - executing emergency cleanup');
        await this.optimizeMemory();
        break;
      case 'high':
        console.warn('High memory pressure detected - executing optimization');
        await this.optimizeMemory();
        break;
      case 'medium':
        console.log('Medium memory pressure detected - considering optimization');
        // Optionally run lighter optimizations
        break;
      case 'low':
        // Normal operation
        break;
    }
  }

  private detectMemoryLeaks(componentName: string, history: MemoryLeakDetection[]): void {
    if (history.length < 5) return; // Need at least 5 data points

    // Check for consistently increasing memory usage
    let increasingCount = 0;
    let totalIncrease = 0;

    for (let i = 1; i < history.length; i++) {
      const current = history[i];
      const previous = history[i - 1];

      if (current.memoryUsage > previous.memoryUsage) {
        increasingCount++;
        totalIncrease += current.memoryUsage - previous.memoryUsage;
      }
    }

    // Consider it a leak if memory consistently increases
    const leakThreshold = 0.7; // 70% of measurements show increase
    const isLeak = (increasingCount / (history.length - 1)) >= leakThreshold && totalIncrease > 1024 * 1024; // 1MB increase

    // Update the latest entry
    const latest = history[history.length - 1];
    latest.isLeak = isLeak;

    if (isLeak) {
      console.warn(`Potential memory leak detected in component: ${componentName}`);
    }
  }

  private initializeOptimizationStrategies(): void {
    // Strategy 1: Clear image caches
    this.registerOptimizationStrategy({
      name: 'Clear Image Cache',
      priority: 8,
      execute: async () => {
        // In a real app, clear image caches
        return 50 * 1024 * 1024; // Simulate 50MB freed
      },
      canExecute: () => true,
    });

    // Strategy 2: Clear conversation history cache
    this.registerOptimizationStrategy({
      name: 'Clear Conversation Cache',
      priority: 6,
      execute: async () => {
        // Clear old conversation data from memory
        return 20 * 1024 * 1024; // Simulate 20MB freed
      },
      canExecute: () => true,
    });

    // Strategy 3: Unload unused models
    this.registerOptimizationStrategy({
      name: 'Unload Unused Models',
      priority: 9,
      execute: async () => {
        // Unload models not currently in use
        return 500 * 1024 * 1024; // Simulate 500MB freed
      },
      canExecute: () => true,
    });

    // Strategy 4: Clear temporary files
    this.registerOptimizationStrategy({
      name: 'Clear Temporary Files',
      priority: 7,
      execute: async () => {
        // Clear temporary files
        return 10 * 1024 * 1024; // Simulate 10MB freed
      },
      canExecute: () => true,
    });
  }

  private setupAppStateHandlers(): void {
    AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background') {
        // App going to background - run memory optimization
        this.optimizeMemory().catch(error => {
          console.error('Background memory optimization failed:', error);
        });
      } else if (nextAppState === 'active') {
        // App becoming active - start monitoring if not already started
        if (!this.isMonitoring) {
          this.startMonitoring();
        }
      }
    });
  }
}

export const memoryManager = MemoryManager.getInstance();
// React Native compatible EventEmitter
class EventEmitter {
  private events: { [key: string]: Function[] } = {};

  on(event: string, listener: Function) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(listener);
  }

  off(event: string, listener: Function) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(l => l !== listener);
  }

  emit(event: string, ...args: any[]) {
    if (!this.events[event]) return;
    this.events[event].forEach(listener => listener(...args));
  }
}

export interface NetworkCapabilities {
  connectionType: 'wifi' | 'cellular' | 'none';
  bandwidth: number;
  latency: number;
  isMetered: boolean;
  isStable: boolean;
}

export interface OptimizationProfile {
  id: string;
  maxConnections: number;
  compressionLevel: number;
  chunkSize: number;
  maxConcurrentTransfers: number;
  enableBackgroundProcessing: boolean;
}

export interface CollaborationMetrics {
  activeConnections: number;
  averageLatency: number;
  throughput: number;
  transferSuccess: number;
  backgroundTasksActive: number;
}

export class CollaborationOptimizer extends EventEmitter {
  private networkCapabilities: NetworkCapabilities;
  private currentProfile: OptimizationProfile;
  private metrics: CollaborationMetrics;
  private activeConnections: Map<string, any> = new Map();
  private backgroundTasks: Map<string, any> = new Map();

  constructor() {
    super();
    
    this.networkCapabilities = {
      connectionType: 'wifi',
      bandwidth: 50,
      latency: 20,
      isMetered: false,
      isStable: true
    };

    this.currentProfile = this.selectOptimalProfile();
    
    this.metrics = {
      activeConnections: 0,
      averageLatency: 0,
      throughput: 0,
      transferSuccess: 100,
      backgroundTasksActive: 0
    };
  }

  private selectOptimalProfile(): OptimizationProfile {
    const { bandwidth, isMetered, isStable } = this.networkCapabilities;

    if (bandwidth > 100 && isStable) {
      return {
        id: 'high_performance',
        maxConnections: 10,
        compressionLevel: 3,
        chunkSize: 256 * 1024,
        maxConcurrentTransfers: 8,
        enableBackgroundProcessing: true
      };
    }

    if (isMetered || bandwidth < 10 || !isStable) {
      return {
        id: 'data_saver',
        maxConnections: 2,
        compressionLevel: 9,
        chunkSize: 16 * 1024,
        maxConcurrentTransfers: 1,
        enableBackgroundProcessing: false
      };
    }

    return {
      id: 'balanced',
      maxConnections: 5,
      compressionLevel: 6,
      chunkSize: 64 * 1024,
      maxConcurrentTransfers: 3,
      enableBackgroundProcessing: true
    };
  }

  public async optimizePeerDiscovery(): Promise<string[]> {
    const discoveredPeers: string[] = [];
    
    // Simulate peer discovery optimization
    const discoveryMethods = ['mdns', 'bluetooth', 'wifi_direct'];
    
    for (const method of discoveryMethods) {
      const peers = await this.discoverPeersViaMethod(method);
      discoveredPeers.push(...peers);
    }
    
    return [...new Set(discoveredPeers)]; // Remove duplicates
  }

  private async discoverPeersViaMethod(method: string): Promise<string[]> {
    // Simulate discovery method
    return new Promise(resolve => {
      setTimeout(() => {
        resolve([`peer_${method}_1`, `peer_${method}_2`]);
      }, 100);
    });
  }

  public async getOptimizedConnection(peerId: string): Promise<any> {
    let connection = this.activeConnections.get(peerId);
    
    if (!connection || !this.isConnectionHealthy(connection)) {
      connection = await this.createOptimizedConnection(peerId);
      this.activeConnections.set(peerId, connection);
      this.metrics.activeConnections = this.activeConnections.size;
    }
    
    return connection;
  }

  private async createOptimizedConnection(peerId: string): Promise<any> {
    return {
      id: peerId,
      createdAt: Date.now(),
      lastActivity: Date.now(),
      isHealthy: true,
      latency: Math.random() * 50,
      throughput: Math.random() * 1000000
    };
  }

  private isConnectionHealthy(connection: any): boolean {
    const timeSinceActivity = Date.now() - connection.lastActivity;
    return connection.isHealthy && timeSinceActivity < 60000; // 1 minute
  }

  public async optimizeContentSharing(content: any, targetPeers: string[]): Promise<void> {
    const optimizedContent = await this.compressContent(content);
    
    const { maxConcurrentTransfers } = this.currentProfile;
    const concurrentTransfers = Math.min(targetPeers.length, maxConcurrentTransfers);
    
    for (let i = 0; i < targetPeers.length; i += concurrentTransfers) {
      const batch = targetPeers.slice(i, i + concurrentTransfers);
      const transferPromises = batch.map(peerId => this.transferContent(optimizedContent, peerId));
      await Promise.all(transferPromises);
    }
  }

  private async compressContent(content: any): Promise<any> {
    const { compressionLevel } = this.currentProfile;
    
    return {
      ...content,
      compressed: true,
      compressionLevel,
      originalSize: content.size || 1000,
      compressedSize: Math.floor((content.size || 1000) * (1 - compressionLevel * 0.1))
    };
  }

  private async transferContent(content: any, peerId: string): Promise<void> {
    const connection = await this.getOptimizedConnection(peerId);
    
    // Simulate transfer with progress
    return new Promise(resolve => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 20;
        this.emit('transferProgress', { peerId, progress });
        
        if (progress >= 100) {
          clearInterval(interval);
          resolve();
        }
      }, 100);
    });
  }

  public scheduleBackgroundTask(taskId: string, task: () => Promise<void>): void {
    if (!this.currentProfile.enableBackgroundProcessing) {
      return;
    }
    
    this.backgroundTasks.set(taskId, { id: taskId, task });
    this.metrics.backgroundTasksActive = this.backgroundTasks.size;
    
    // Execute task
    task().then(() => {
      this.backgroundTasks.delete(taskId);
      this.metrics.backgroundTasksActive = this.backgroundTasks.size;
      this.emit('backgroundTaskComplete', taskId);
    }).catch(error => {
      this.backgroundTasks.delete(taskId);
      this.metrics.backgroundTasksActive = this.backgroundTasks.size;
      this.emit('backgroundTaskError', { taskId, error });
    });
  }

  public getMetrics(): CollaborationMetrics {
    return { ...this.metrics };
  }

  public getCurrentProfile(): OptimizationProfile {
    return { ...this.currentProfile };
  }

  public getNetworkCapabilities(): NetworkCapabilities {
    return { ...this.networkCapabilities };
  }

  public cleanup(): void {
    this.activeConnections.clear();
    this.backgroundTasks.clear();
  }
}

export const collaborationOptimizer = new CollaborationOptimizer();
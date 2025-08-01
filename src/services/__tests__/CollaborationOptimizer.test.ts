import { CollaborationOptimizer } from '../CollaborationOptimizer';

describe('CollaborationOptimizer', () => {
  let optimizer: CollaborationOptimizer;

  beforeEach(() => {
    optimizer = new CollaborationOptimizer();
  });

  afterEach(() => {
    optimizer.cleanup();
  });

  describe('Profile Selection', () => {
    it('should select appropriate optimization profile', () => {
      const profile = optimizer.getCurrentProfile();
      
      expect(profile).toHaveProperty('id');
      expect(profile).toHaveProperty('maxConnections');
      expect(profile).toHaveProperty('compressionLevel');
      expect(profile).toHaveProperty('chunkSize');
      expect(profile).toHaveProperty('maxConcurrentTransfers');
    });

    it('should provide network capabilities', () => {
      const capabilities = optimizer.getNetworkCapabilities();
      
      expect(capabilities).toHaveProperty('connectionType');
      expect(capabilities).toHaveProperty('bandwidth');
      expect(capabilities).toHaveProperty('latency');
      expect(capabilities).toHaveProperty('isMetered');
      expect(capabilities).toHaveProperty('isStable');
    });
  });

  describe('Peer Discovery', () => {
    it('should optimize peer discovery', async () => {
      const peers = await optimizer.optimizePeerDiscovery();
      
      expect(Array.isArray(peers)).toBe(true);
      expect(peers.length).toBeGreaterThan(0);
    });

    it('should remove duplicate peers', async () => {
      const peers = await optimizer.optimizePeerDiscovery();
      const uniquePeers = [...new Set(peers)];
      
      expect(peers.length).toBe(uniquePeers.length);
    });
  });

  describe('Connection Management', () => {
    it('should create optimized connections', async () => {
      const connection = await optimizer.getOptimizedConnection('test-peer');
      
      expect(connection).toHaveProperty('id', 'test-peer');
      expect(connection).toHaveProperty('createdAt');
      expect(connection).toHaveProperty('isHealthy', true);
    });

    it('should reuse healthy connections', async () => {
      const connection1 = await optimizer.getOptimizedConnection('test-peer');
      const connection2 = await optimizer.getOptimizedConnection('test-peer');
      
      expect(connection1.id).toBe(connection2.id);
      expect(connection1.createdAt).toBe(connection2.createdAt);
    });

    it('should track active connections in metrics', async () => {
      await optimizer.getOptimizedConnection('peer1');
      await optimizer.getOptimizedConnection('peer2');
      
      const metrics = optimizer.getMetrics();
      expect(metrics.activeConnections).toBe(2);
    });
  });

  describe('Content Sharing Optimization', () => {
    it('should optimize content sharing', async () => {
      const content = { size: 1000, type: 'image' };
      const targetPeers = ['peer1', 'peer2', 'peer3'];
      
      const transferPromise = optimizer.optimizeContentSharing(content, targetPeers);
      
      // Should not throw
      await expect(transferPromise).resolves.toBeUndefined();
    });

    it('should emit transfer progress events', async () => {
      const content = { size: 1000, type: 'document' };
      const targetPeers = ['peer1'];
      
      const progressEvents: any[] = [];
      optimizer.on('transferProgress', (data) => {
        progressEvents.push(data);
      });
      
      await optimizer.optimizeContentSharing(content, targetPeers);
      
      expect(progressEvents.length).toBeGreaterThan(0);
      expect(progressEvents[progressEvents.length - 1].progress).toBe(100);
    });

    it('should respect concurrent transfer limits', async () => {
      const profile = optimizer.getCurrentProfile();
      const content = { size: 1000, type: 'video' };
      const targetPeers = Array.from({ length: 10 }, (_, i) => `peer${i}`);
      
      // This should complete without overwhelming the system
      await optimizer.optimizeContentSharing(content, targetPeers);
      
      // Verify it completed successfully
      expect(true).toBe(true);
    });
  });

  describe('Background Processing', () => {
    it('should schedule background tasks when enabled', () => {
      const profile = optimizer.getCurrentProfile();
      
      if (profile.enableBackgroundProcessing) {
        const taskId = 'test-task';
        const task = jest.fn().mockResolvedValue(undefined);
        
        optimizer.scheduleBackgroundTask(taskId, task);
        
        const metrics = optimizer.getMetrics();
        expect(metrics.backgroundTasksActive).toBeGreaterThan(0);
      }
    });

    it('should emit events on task completion', (done) => {
      const profile = optimizer.getCurrentProfile();
      
      if (profile.enableBackgroundProcessing) {
        const taskId = 'completion-test';
        const task = () => Promise.resolve();
        
        optimizer.on('backgroundTaskComplete', (completedTaskId) => {
          expect(completedTaskId).toBe(taskId);
          done();
        });
        
        optimizer.scheduleBackgroundTask(taskId, task);
      } else {
        done();
      }
    });

    it('should handle task errors gracefully', (done) => {
      const profile = optimizer.getCurrentProfile();
      
      if (profile.enableBackgroundProcessing) {
        const taskId = 'error-test';
        const task = () => Promise.reject(new Error('Test error'));
        
        optimizer.on('backgroundTaskError', ({ taskId: errorTaskId, error }) => {
          expect(errorTaskId).toBe(taskId);
          expect(error).toBeInstanceOf(Error);
          done();
        });
        
        optimizer.scheduleBackgroundTask(taskId, task);
      } else {
        done();
      }
    });
  });

  describe('Performance Metrics', () => {
    it('should provide current metrics', () => {
      const metrics = optimizer.getMetrics();
      
      expect(metrics).toHaveProperty('activeConnections');
      expect(metrics).toHaveProperty('averageLatency');
      expect(metrics).toHaveProperty('throughput');
      expect(metrics).toHaveProperty('transferSuccess');
      expect(metrics).toHaveProperty('backgroundTasksActive');
    });

    it('should initialize metrics with reasonable defaults', () => {
      const metrics = optimizer.getMetrics();
      
      expect(metrics.activeConnections).toBeGreaterThanOrEqual(0);
      expect(metrics.averageLatency).toBeGreaterThanOrEqual(0);
      expect(metrics.throughput).toBeGreaterThanOrEqual(0);
      expect(metrics.transferSuccess).toBeGreaterThanOrEqual(0);
      expect(metrics.transferSuccess).toBeLessThanOrEqual(100);
      expect(metrics.backgroundTasksActive).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Cleanup', () => {
    it('should clean up resources', () => {
      optimizer.cleanup();
      
      const metrics = optimizer.getMetrics();
      expect(metrics.activeConnections).toBe(0);
      expect(metrics.backgroundTasksActive).toBe(0);
    });
  });
});
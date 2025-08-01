import { renderHook, act } from '@testing-library/react-native';
import { useCollaborationOptimization } from '../useCollaborationOptimization';

// Mock the CollaborationOptimizer
jest.mock('../../services/CollaborationOptimizer', () => ({
  collaborationOptimizer: {
    getMetrics: jest.fn(() => ({
      activeConnections: 2,
      averageLatency: 50,
      throughput: 1000000,
      transferSuccess: 95,
      backgroundTasksActive: 1
    })),
    getCurrentProfile: jest.fn(() => ({
      id: 'balanced',
      maxConnections: 5,
      compressionLevel: 6,
      chunkSize: 65536,
      maxConcurrentTransfers: 3,
      enableBackgroundProcessing: true
    })),
    getNetworkCapabilities: jest.fn(() => ({
      connectionType: 'wifi',
      bandwidth: 50,
      latency: 20,
      isMetered: false,
      isStable: true
    })),
    optimizePeerDiscovery: jest.fn(() => Promise.resolve(['peer1', 'peer2', 'peer3'])),
    optimizeContentSharing: jest.fn(() => Promise.resolve()),
    scheduleBackgroundTask: jest.fn(),
    on: jest.fn(),
    off: jest.fn()
  }
}));

describe('useCollaborationOptimization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useCollaborationOptimization());

    expect(result.current.metrics).toEqual({
      activeConnections: 2,
      averageLatency: 50,
      throughput: 1000000,
      transferSuccess: 95,
      backgroundTasksActive: 1
    });

    expect(result.current.profile).toEqual({
      id: 'balanced',
      maxConnections: 5,
      compressionLevel: 6,
      chunkSize: 65536,
      maxConcurrentTransfers: 3,
      enableBackgroundProcessing: true
    });

    expect(result.current.networkCapabilities).toEqual({
      connectionType: 'wifi',
      bandwidth: 50,
      latency: 20,
      isMetered: false,
      isStable: true
    });
  });

  it('should provide optimizePeerDiscovery function', async () => {
    const { result } = renderHook(() => useCollaborationOptimization());
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');

    const peers = await result.current.optimizePeerDiscovery();

    expect(peers).toEqual(['peer1', 'peer2', 'peer3']);
    expect(collaborationOptimizer.optimizePeerDiscovery).toHaveBeenCalled();
  });

  it('should provide optimizeContentSharing function', async () => {
    const { result } = renderHook(() => useCollaborationOptimization());
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');

    const content = { size: 1000, type: 'image' };
    const targetPeers = ['peer1', 'peer2'];

    await result.current.optimizeContentSharing(content, targetPeers);

    expect(collaborationOptimizer.optimizeContentSharing).toHaveBeenCalledWith(content, targetPeers);
  });

  it('should provide scheduleBackgroundTask function', () => {
    const { result } = renderHook(() => useCollaborationOptimization());
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');

    const taskId = 'test-task';
    const task = jest.fn(() => Promise.resolve());

    result.current.scheduleBackgroundTask(taskId, task);

    expect(collaborationOptimizer.scheduleBackgroundTask).toHaveBeenCalledWith(taskId, task);
  });

  it('should calculate isOptimized correctly for good performance', () => {
    const { result } = renderHook(() => useCollaborationOptimization());

    // With default values: transferSuccess (95) > 90, averageLatency (50) < 100, 
    // activeConnections (2) <= maxConnections (5)
    expect(result.current.isOptimized).toBe(true);
  });

  it('should calculate isOptimized as false for poor performance', () => {
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');
    
    // Mock poor performance metrics
    collaborationOptimizer.getMetrics.mockReturnValue({
      activeConnections: 6, // More than max connections
      averageLatency: 150, // Higher than threshold
      throughput: 500000,
      transferSuccess: 80, // Lower than threshold
      backgroundTasksActive: 2
    });

    const { result } = renderHook(() => useCollaborationOptimization());

    expect(result.current.isOptimized).toBe(false);
  });

  it('should set up event listeners on mount', () => {
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');

    renderHook(() => useCollaborationOptimization());

    expect(collaborationOptimizer.on).toHaveBeenCalledWith('metricsUpdated', expect.any(Function));
    expect(collaborationOptimizer.on).toHaveBeenCalledWith('transferProgress', expect.any(Function));
    expect(collaborationOptimizer.on).toHaveBeenCalledWith('backgroundTaskComplete', expect.any(Function));
  });

  it('should clean up event listeners on unmount', () => {
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');
    const { unmount } = renderHook(() => useCollaborationOptimization());

    unmount();

    expect(collaborationOptimizer.off).toHaveBeenCalledWith('metricsUpdated', expect.any(Function));
    expect(collaborationOptimizer.off).toHaveBeenCalledWith('transferProgress', expect.any(Function));
    expect(collaborationOptimizer.off).toHaveBeenCalledWith('backgroundTaskComplete', expect.any(Function));
  });

  it('should handle metrics updates from events', () => {
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');
    let metricsHandler: Function;

    collaborationOptimizer.on.mockImplementation((event: string, handler: Function) => {
      if (event === 'metricsUpdated') {
        metricsHandler = handler;
      }
    });

    const { result } = renderHook(() => useCollaborationOptimization());

    const newMetrics = {
      activeConnections: 3,
      averageLatency: 75,
      throughput: 1500000,
      transferSuccess: 98,
      backgroundTasksActive: 0
    };

    act(() => {
      metricsHandler(newMetrics);
    });

    expect(result.current.metrics).toEqual(newMetrics);
  });

  it('should handle transfer progress events', () => {
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');
    let transferProgressHandler: Function;

    collaborationOptimizer.on.mockImplementation((event: string, handler: Function) => {
      if (event === 'transferProgress') {
        transferProgressHandler = handler;
      }
    });

    renderHook(() => useCollaborationOptimization());

    const progressData = { peerId: 'peer1', progress: 50 };

    act(() => {
      transferProgressHandler(progressData);
    });

    // Handler should be called (implementation would update UI)
    expect(transferProgressHandler).toBeDefined();
  });

  it('should handle background task completion events', () => {
    const { collaborationOptimizer } = require('../../services/CollaborationOptimizer');
    let taskCompleteHandler: Function;

    collaborationOptimizer.on.mockImplementation((event: string, handler: Function) => {
      if (event === 'backgroundTaskComplete') {
        taskCompleteHandler = handler;
      }
    });

    renderHook(() => useCollaborationOptimization());

    const taskId = 'completed-task';

    act(() => {
      taskCompleteHandler(taskId);
    });

    // Handler should be called (implementation would update UI)
    expect(taskCompleteHandler).toBeDefined();
  });

  it('should handle async operations correctly', async () => {
    const { result } = renderHook(() => useCollaborationOptimization());

    // Test peer discovery
    const discoveryPromise = result.current.optimizePeerDiscovery();
    expect(discoveryPromise).toBeInstanceOf(Promise);
    
    const peers = await discoveryPromise;
    expect(peers).toEqual(['peer1', 'peer2', 'peer3']);

    // Test content sharing
    const content = { size: 2000, type: 'document' };
    const targetPeers = ['peer1'];
    
    const sharingPromise = result.current.optimizeContentSharing(content, targetPeers);
    expect(sharingPromise).toBeInstanceOf(Promise);
    
    await expect(sharingPromise).resolves.toBeUndefined();
  });

  it('should maintain stable references for callback functions', () => {
    const { result, rerender } = renderHook(() => useCollaborationOptimization());

    const initialOptimizePeerDiscovery = result.current.optimizePeerDiscovery;
    const initialOptimizeContentSharing = result.current.optimizeContentSharing;
    const initialScheduleBackgroundTask = result.current.scheduleBackgroundTask;

    rerender();

    expect(result.current.optimizePeerDiscovery).toBe(initialOptimizePeerDiscovery);
    expect(result.current.optimizeContentSharing).toBe(initialOptimizeContentSharing);
    expect(result.current.scheduleBackgroundTask).toBe(initialScheduleBackgroundTask);
  });
});
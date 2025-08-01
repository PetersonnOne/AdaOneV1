import { useState, useEffect, useCallback } from 'react';
import { 
  collaborationOptimizer, 
  CollaborationMetrics, 
  OptimizationProfile, 
  NetworkCapabilities 
} from '../services/CollaborationOptimizer';

export interface UseCollaborationOptimizationReturn {
  metrics: CollaborationMetrics;
  profile: OptimizationProfile;
  networkCapabilities: NetworkCapabilities;
  optimizePeerDiscovery: () => Promise<string[]>;
  optimizeContentSharing: (content: any, targetPeers: string[]) => Promise<void>;
  scheduleBackgroundTask: (taskId: string, task: () => Promise<void>) => void;
  isOptimized: boolean;
}

export const useCollaborationOptimization = (): UseCollaborationOptimizationReturn => {
  const [metrics, setMetrics] = useState<CollaborationMetrics>(collaborationOptimizer.getMetrics());
  const [profile] = useState<OptimizationProfile>(collaborationOptimizer.getCurrentProfile());
  const [networkCapabilities] = useState<NetworkCapabilities>(collaborationOptimizer.getNetworkCapabilities());

  useEffect(() => {
    const handleMetricsUpdate = (newMetrics: CollaborationMetrics) => {
      setMetrics(newMetrics);
    };

    const handleTransferProgress = (data: { peerId: string; progress: number }) => {
      // Update UI with transfer progress
    };

    const handleBackgroundTaskComplete = (taskId: string) => {
      // Handle background task completion
    };

    collaborationOptimizer.on('metricsUpdated', handleMetricsUpdate);
    collaborationOptimizer.on('transferProgress', handleTransferProgress);
    collaborationOptimizer.on('backgroundTaskComplete', handleBackgroundTaskComplete);

    return () => {
      collaborationOptimizer.off('metricsUpdated', handleMetricsUpdate);
      collaborationOptimizer.off('transferProgress', handleTransferProgress);
      collaborationOptimizer.off('backgroundTaskComplete', handleBackgroundTaskComplete);
    };
  }, []);

  const optimizePeerDiscovery = useCallback(async () => {
    return await collaborationOptimizer.optimizePeerDiscovery();
  }, []);

  const optimizeContentSharing = useCallback(async (content: any, targetPeers: string[]) => {
    await collaborationOptimizer.optimizeContentSharing(content, targetPeers);
  }, []);

  const scheduleBackgroundTask = useCallback((taskId: string, task: () => Promise<void>) => {
    collaborationOptimizer.scheduleBackgroundTask(taskId, task);
  }, []);

  const isOptimized = metrics.transferSuccess > 90 && 
                     metrics.averageLatency < 100 && 
                     metrics.activeConnections <= profile.maxConnections;

  return {
    metrics,
    profile,
    networkCapabilities,
    optimizePeerDiscovery,
    optimizeContentSharing,
    scheduleBackgroundTask,
    isOptimized
  };
};
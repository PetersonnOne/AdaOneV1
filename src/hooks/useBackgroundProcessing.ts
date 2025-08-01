import { useState, useEffect, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  backgroundProcessingService,
  BackgroundTask,
  BackgroundProcessingConfig,
  BackgroundProcessingStats,
} from '../services/BackgroundProcessingService';

export interface UseBackgroundProcessingOptions {
  autoHandleAppState?: boolean;
  enableTaskUpdates?: boolean;
  enableConfigUpdates?: boolean;
}

export interface UseBackgroundProcessingReturn {
  isEnabled: boolean;
  config: BackgroundProcessingConfig;
  stats: BackgroundProcessingStats;
  allTasks: BackgroundTask[];
  activeTasks: BackgroundTask[];
  queuedTasks: BackgroundTask[];
  isBackgroundProcessingActive: boolean;
  setEnabled: (enabled: boolean) => void;
  updateConfig: (config: Partial<BackgroundProcessingConfig>) => void;
  addInferenceTask: (prompt: string, options?: any) => string;
  addModelDownloadTask: (modelPath: string, options?: any) => string;
  addConversationSyncTask: (options?: any) => string;
  cancelTask: (taskId: string) => boolean;
  cancelAllTasks: () => void;
  getTask: (taskId: string) => BackgroundTask | null;
  resetStats: () => void;
}

export const useBackgroundProcessing = (
  options: UseBackgroundProcessingOptions = {}
): UseBackgroundProcessingReturn => {
  const {
    autoHandleAppState = true,
    enableTaskUpdates = true,
    enableConfigUpdates = true,
  } = options;

  const [isEnabled, setIsEnabledState] = useState(backgroundProcessingService.isEnabled());
  const [config, setConfig] = useState(backgroundProcessingService.getConfig());
  const [stats, setStats] = useState(backgroundProcessingService.getStats());
  const [allTasks, setAllTasks] = useState<BackgroundTask[]>([]);
  const [isBackgroundProcessingActive, setIsBackgroundProcessingActive] = useState(false);

  // Task update handler
  const handleTaskUpdate = useCallback((tasks: BackgroundTask[]) => {
    setAllTasks(tasks);
    setStats(backgroundProcessingService.getStats());
  }, []);

  // Config update handler
  const handleConfigUpdate = useCallback((newConfig: BackgroundProcessingConfig) => {
    setConfig(newConfig);
    setIsEnabledState(newConfig.enabled);
  }, []);

  // App state change handler
  const handleAppStateChange = useCallback((nextAppState: AppStateStatus) => {
    if (autoHandleAppState) {
      backgroundProcessingService.handleAppStateChange(nextAppState);
      setIsBackgroundProcessingActive(
        backgroundProcessingService.isBackgroundProcessingActive()
      );
    }
  }, [autoHandleAppState]);

  // Enable/disable background processing
  const setEnabled = useCallback((enabled: boolean) => {
    backgroundProcessingService.setEnabled(enabled);
    setIsEnabledState(enabled);
  }, []);

  // Update configuration
  const updateConfig = useCallback((newConfig: Partial<BackgroundProcessingConfig>) => {
    backgroundProcessingService.updateConfig(newConfig);
  }, []);

  // Add inference task
  const addInferenceTask = useCallback((prompt: string, options?: any): string => {
    return backgroundProcessingService.addTask('inference', {
      prompt,
      options,
      estimatedDuration: 30000, // 30 seconds estimated
    });
  }, []);

  // Add model download task
  const addModelDownloadTask = useCallback((modelPath: string, options?: any): string => {
    return backgroundProcessingService.addTask('model_download', {
      modelPath,
      options,
      estimatedDuration: 120000, // 2 minutes estimated
    });
  }, []);

  // Add conversation sync task
  const addConversationSyncTask = useCallback((options?: any): string => {
    return backgroundProcessingService.addTask('conversation_sync', {
      options,
      estimatedDuration: 10000, // 10 seconds estimated
    });
  }, []);

  // Cancel specific task
  const cancelTask = useCallback((taskId: string): boolean => {
    return backgroundProcessingService.cancelTask(taskId);
  }, []);

  // Cancel all tasks
  const cancelAllTasks = useCallback(() => {
    backgroundProcessingService.cancelAllTasks();
  }, []);

  // Get specific task
  const getTask = useCallback((taskId: string): BackgroundTask | null => {
    return backgroundProcessingService.getTask(taskId);
  }, []);

  // Reset statistics
  const resetStats = useCallback(() => {
    backgroundProcessingService.resetStats();
    setStats(backgroundProcessingService.getStats());
  }, []);

  // Derived state
  const activeTasks = allTasks.filter(task => task.status === 'running');
  const queuedTasks = allTasks.filter(task => task.status === 'pending');

  // Setup listeners and app state handling
  useEffect(() => {
    // Add task listener
    if (enableTaskUpdates) {
      backgroundProcessingService.addTaskListener(handleTaskUpdate);
    }

    // Add config listener
    if (enableConfigUpdates) {
      backgroundProcessingService.addConfigListener(handleConfigUpdate);
    }

    // Add app state listener
    let appStateSubscription: any;
    if (autoHandleAppState) {
      appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
    }

    // Initial data load
    setAllTasks(backgroundProcessingService.getAllTasks());
    setStats(backgroundProcessingService.getStats());
    setIsBackgroundProcessingActive(
      backgroundProcessingService.isBackgroundProcessingActive()
    );

    return () => {
      // Cleanup listeners
      if (enableTaskUpdates) {
        backgroundProcessingService.removeTaskListener(handleTaskUpdate);
      }
      
      if (enableConfigUpdates) {
        backgroundProcessingService.removeConfigListener(handleConfigUpdate);
      }
      
      if (appStateSubscription) {
        appStateSubscription.remove();
      }
    };
  }, [
    enableTaskUpdates,
    enableConfigUpdates,
    autoHandleAppState,
    handleTaskUpdate,
    handleConfigUpdate,
    handleAppStateChange,
  ]);

  return {
    isEnabled,
    config,
    stats,
    allTasks,
    activeTasks,
    queuedTasks,
    isBackgroundProcessingActive,
    setEnabled,
    updateConfig,
    addInferenceTask,
    addModelDownloadTask,
    addConversationSyncTask,
    cancelTask,
    cancelAllTasks,
    getTask,
    resetStats,
  };
};

export default useBackgroundProcessing;
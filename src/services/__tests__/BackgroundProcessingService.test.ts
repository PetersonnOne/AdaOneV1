import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BackgroundProcessingService, backgroundProcessingService } from '../BackgroundProcessingService';

// Mock dependencies
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
  Platform: { OS: 'ios' },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock('react-native-background-job', () => ({
  start: jest.fn(),
  stop: jest.fn(),
}));

jest.mock('react-native-push-notification', () => ({
  configure: jest.fn(),
  localNotification: jest.fn(),
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('BackgroundProcessingService', () => {
  let service: BackgroundProcessingService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = BackgroundProcessingService.getInstance();
    
    // Reset service state
    (service as any).config = (service as any).getDefaultConfig();
    (service as any).activeTasks.clear();
    (service as any).taskQueue = [];
    (service as any).stats = (service as any).getDefaultStats();
    (service as any).isProcessing = false;
    (service as any).backgroundJobStarted = false;
    (service as any).appState = 'active';
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = BackgroundProcessingService.getInstance();
      const instance2 = BackgroundProcessingService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Configuration Management', () => {
    it('should start with background processing disabled by default', () => {
      expect(service.isEnabled()).toBe(false);
    });

    it('should enable and disable background processing', () => {
      service.setEnabled(true);
      expect(service.isEnabled()).toBe(true);

      service.setEnabled(false);
      expect(service.isEnabled()).toBe(false);
    });

    it('should update configuration', () => {
      const newConfig = {
        maxConcurrentTasks: 5,
        batteryThreshold: 30,
      };

      service.updateConfig(newConfig);
      const config = service.getConfig();

      expect(config.maxConcurrentTasks).toBe(5);
      expect(config.batteryThreshold).toBe(30);
    });

    it('should persist configuration to AsyncStorage', async () => {
      const newConfig = { enableNotifications: false };
      
      service.updateConfig(newConfig);
      
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'backgroundProcessingConfig',
        expect.stringContaining('"enableNotifications":false')
      );
    });

    it('should load persisted configuration on initialization', async () => {
      const persistedConfig = {
        enabled: true,
        maxConcurrentTasks: 3,
      };

      mockAsyncStorage.getItem.mockResolvedValueOnce(JSON.stringify(persistedConfig));
      
      // Create new instance to trigger loading
      const newService = new (BackgroundProcessingService as any)();
      await new Promise(resolve => setTimeout(resolve, 0)); // Wait for async loading

      expect(newService.getConfig().maxConcurrentTasks).toBe(3);
    });
  });

  describe('Task Management', () => {
    beforeEach(() => {
      service.setEnabled(true);
    });

    it('should add inference task', () => {
      const taskId = service.addTask('inference', {
        prompt: 'Test prompt',
        estimatedDuration: 30000,
      });

      expect(taskId).toBeDefined();
      expect(typeof taskId).toBe('string');

      const tasks = service.getAllTasks();
      expect(tasks).toHaveLength(1);
      expect(tasks[0].type).toBe('inference');
      expect(tasks[0].prompt).toBe('Test prompt');
      expect(tasks[0].status).toBe('pending');
    });

    it('should add model download task', () => {
      const taskId = service.addTask('model_download', {
        modelPath: '/path/to/model',
        estimatedDuration: 120000,
      });

      const tasks = service.getAllTasks();
      expect(tasks).toHaveLength(1);
      expect(tasks[0].type).toBe('model_download');
      expect(tasks[0].modelPath).toBe('/path/to/model');
    });

    it('should add conversation sync task', () => {
      const taskId = service.addTask('conversation_sync', {
        options: { syncAll: true },
        estimatedDuration: 10000,
      });

      const tasks = service.getAllTasks();
      expect(tasks).toHaveLength(1);
      expect(tasks[0].type).toBe('conversation_sync');
    });

    it('should throw error when adding task while disabled', () => {
      service.setEnabled(false);

      expect(() => {
        service.addTask('inference', { prompt: 'Test' });
      }).toThrow('Background processing is disabled');
    });

    it('should cancel specific task', () => {
      const taskId = service.addTask('inference', { prompt: 'Test' });
      
      const cancelled = service.cancelTask(taskId);
      expect(cancelled).toBe(true);

      const task = service.getTask(taskId);
      expect(task?.status).toBe('cancelled');
    });

    it('should cancel all tasks', () => {
      service.addTask('inference', { prompt: 'Test 1' });
      service.addTask('inference', { prompt: 'Test 2' });
      service.addTask('model_download', { modelPath: '/path' });

      service.cancelAllTasks();

      const tasks = service.getAllTasks();
      expect(tasks).toHaveLength(0);
    });

    it('should get task by ID', () => {
      const taskId = service.addTask('inference', { prompt: 'Test' });
      
      const task = service.getTask(taskId);
      expect(task).toBeDefined();
      expect(task?.id).toBe(taskId);
      expect(task?.prompt).toBe('Test');
    });

    it('should return null for non-existent task', () => {
      const task = service.getTask('non-existent-id');
      expect(task).toBeNull();
    });

    it('should separate active and queued tasks', () => {
      // Add tasks
      service.addTask('inference', { prompt: 'Test 1' });
      service.addTask('inference', { prompt: 'Test 2' });

      const allTasks = service.getAllTasks();
      const queuedTasks = service.getQueuedTasks();
      const activeTasks = service.getActiveTasks();

      expect(allTasks).toHaveLength(2);
      expect(queuedTasks).toHaveLength(2);
      expect(activeTasks).toHaveLength(0);
    });
  });

  describe('Task Processing', () => {
    beforeEach(() => {
      service.setEnabled(true);
      // Mock battery level
      jest.spyOn(service as any, 'getBatteryLevel').mockResolvedValue(80);
    });

    it('should process inference task', async () => {
      const taskId = service.addTask('inference', {
        prompt: 'Test prompt',
        estimatedDuration: 1000,
      });

      // Wait for task processing
      await new Promise(resolve => setTimeout(resolve, 200));

      const task = service.getTask(taskId);
      expect(task?.status).toBe('running');
    });

    it('should complete task successfully', async () => {
      // Mock faster processing
      jest.spyOn(service as any, 'processInferenceTask').mockResolvedValue('Test response');

      const taskId = service.addTask('inference', {
        prompt: 'Test prompt',
        estimatedDuration: 100,
      });

      // Wait for task completion
      await new Promise(resolve => setTimeout(resolve, 300));

      const task = service.getTask(taskId);
      expect(task?.status).toBe('completed');
      expect(task?.result).toBe('Test response');
    });

    it('should handle task failure', async () => {
      // Mock task failure
      jest.spyOn(service as any, 'processInferenceTask').mockRejectedValue(new Error('Processing failed'));

      const taskId = service.addTask('inference', {
        prompt: 'Test prompt',
        estimatedDuration: 100,
      });

      // Wait for task failure
      await new Promise(resolve => setTimeout(resolve, 300));

      const task = service.getTask(taskId);
      expect(task?.status).toBe('failed');
      expect(task?.error).toBe('Processing failed');
    });

    it('should respect battery threshold', async () => {
      // Mock low battery
      jest.spyOn(service as any, 'getBatteryLevel').mockResolvedValue(15);

      const taskId = service.addTask('inference', {
        prompt: 'Test prompt',
        estimatedDuration: 100,
      });

      // Wait for task processing
      await new Promise(resolve => setTimeout(resolve, 200));

      const task = service.getTask(taskId);
      expect(task?.status).toBe('failed');
      expect(task?.error).toContain('Battery level too low');
    });

    it('should respect max concurrent tasks limit', () => {
      service.updateConfig({ maxConcurrentTasks: 1 });

      // Add multiple tasks
      service.addTask('inference', { prompt: 'Test 1' });
      service.addTask('inference', { prompt: 'Test 2' });
      service.addTask('inference', { prompt: 'Test 3' });

      const queuedTasks = service.getQueuedTasks();
      expect(queuedTasks.length).toBeGreaterThan(0);
    });

    it('should retry failed tasks when enabled', async () => {
      service.updateConfig({ autoRetryFailedTasks: true, maxRetryAttempts: 2 });

      // Mock task failure then success
      let callCount = 0;
      jest.spyOn(service as any, 'processInferenceTask').mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return Promise.reject(new Error('First attempt failed'));
        }
        return Promise.resolve('Success on retry');
      });

      service.addTask('inference', { prompt: 'Test' });

      // Wait for initial failure and retry
      await new Promise(resolve => setTimeout(resolve, 6000));

      expect(callCount).toBeGreaterThan(1);
    });
  });

  describe('App State Handling', () => {
    beforeEach(() => {
      service.setEnabled(true);
    });

    it('should handle app state change to background', () => {
      const startBackgroundSpy = jest.spyOn(service as any, 'startBackgroundProcessing');

      service.handleAppStateChange('background');

      expect(startBackgroundSpy).toHaveBeenCalled();
      expect(service.isBackgroundProcessingActive()).toBe(true);
    });

    it('should handle app state change to active', () => {
      // First go to background
      service.handleAppStateChange('background');
      expect(service.isBackgroundProcessingActive()).toBe(true);

      const stopBackgroundSpy = jest.spyOn(service as any, 'stopBackgroundJob');

      service.handleAppStateChange('active');

      expect(stopBackgroundSpy).toHaveBeenCalled();
      expect(service.isBackgroundProcessingActive()).toBe(false);
    });

    it('should not start background processing when disabled', () => {
      service.setEnabled(false);
      const startBackgroundSpy = jest.spyOn(service as any, 'startBackgroundProcessing');

      service.handleAppStateChange('background');

      expect(startBackgroundSpy).not.toHaveBeenCalled();
      expect(service.isBackgroundProcessingActive()).toBe(false);
    });
  });

  describe('Statistics', () => {
    beforeEach(() => {
      service.setEnabled(true);
    });

    it('should track task statistics', async () => {
      // Mock successful task
      jest.spyOn(service as any, 'processInferenceTask').mockResolvedValue('Success');

      service.addTask('inference', { prompt: 'Test' });

      // Wait for task completion
      await new Promise(resolve => setTimeout(resolve, 300));

      const stats = service.getStats();
      expect(stats.totalTasksProcessed).toBe(1);
      expect(stats.successfulTasks).toBe(1);
      expect(stats.failedTasks).toBe(0);
    });

    it('should track failed tasks', async () => {
      // Mock failed task
      jest.spyOn(service as any, 'processInferenceTask').mockRejectedValue(new Error('Failed'));

      service.addTask('inference', { prompt: 'Test' });

      // Wait for task failure
      await new Promise(resolve => setTimeout(resolve, 300));

      const stats = service.getStats();
      expect(stats.totalTasksProcessed).toBe(1);
      expect(stats.successfulTasks).toBe(0);
      expect(stats.failedTasks).toBe(1);
    });

    it('should track cancelled tasks', () => {
      const taskId = service.addTask('inference', { prompt: 'Test' });
      service.cancelTask(taskId);

      const stats = service.getStats();
      expect(stats.cancelledTasks).toBe(1);
    });

    it('should calculate average task duration', async () => {
      // Mock task with known duration
      jest.spyOn(service as any, 'processInferenceTask').mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return 'Success';
      });

      service.addTask('inference', { prompt: 'Test' });

      // Wait for task completion
      await new Promise(resolve => setTimeout(resolve, 300));

      const stats = service.getStats();
      expect(stats.averageTaskDuration).toBeGreaterThan(0);
    });

    it('should reset statistics', () => {
      // Add some stats
      service.addTask('inference', { prompt: 'Test' });
      service.cancelTask(service.getAllTasks()[0].id);

      let stats = service.getStats();
      expect(stats.cancelledTasks).toBe(1);

      service.resetStats();
      stats = service.getStats();
      expect(stats.cancelledTasks).toBe(0);
      expect(stats.totalTasksProcessed).toBe(0);
    });

    it('should persist statistics', async () => {
      const taskId = service.addTask('inference', { prompt: 'Test' });
      service.cancelTask(taskId);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'backgroundProcessingStats',
        expect.stringContaining('"cancelledTasks":1')
      );
    });
  });

  describe('Listeners', () => {
    it('should add and remove task listeners', () => {
      const listener = jest.fn();

      service.addTaskListener(listener);
      service.addTask('inference', { prompt: 'Test' });

      expect(listener).toHaveBeenCalled();

      service.removeTaskListener(listener);
      service.addTask('inference', { prompt: 'Test 2' });

      // Should not be called again after removal
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should add and remove config listeners', () => {
      const listener = jest.fn();

      service.addConfigListener(listener);
      service.updateConfig({ maxConcurrentTasks: 5 });

      expect(listener).toHaveBeenCalled();

      service.removeConfigListener(listener);
      service.updateConfig({ maxConcurrentTasks: 3 });

      // Should not be called again after removal
      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should handle listener errors gracefully', () => {
      const faultyListener = jest.fn().mockImplementation(() => {
        throw new Error('Listener error');
      });

      service.addTaskListener(faultyListener);

      // Should not throw error
      expect(() => {
        service.addTask('inference', { prompt: 'Test' });
      }).not.toThrow();
    });
  });

  describe('Error Handling', () => {
    beforeEach(() => {
      service.setEnabled(true);
    });

    it('should handle AsyncStorage errors gracefully', async () => {
      mockAsyncStorage.setItem.mockRejectedValueOnce(new Error('Storage error'));

      // Should not throw error
      expect(() => {
        service.updateConfig({ maxConcurrentTasks: 5 });
      }).not.toThrow();
    });

    it('should handle task processing errors', async () => {
      jest.spyOn(service as any, 'processTask').mockRejectedValue(new Error('Processing error'));

      service.addTask('inference', { prompt: 'Test' });

      // Wait for error handling
      await new Promise(resolve => setTimeout(resolve, 300));

      // Service should continue to function
      expect(service.getAllTasks()).toHaveLength(1);
    });

    it('should handle unknown task types', async () => {
      // Force add unknown task type
      const task = {
        id: 'test-id',
        type: 'unknown' as any,
        status: 'pending' as const,
        progress: 0,
        createdAt: new Date(),
      };

      (service as any).taskQueue.push(task);
      (service as any).processQueue();

      // Wait for processing
      await new Promise(resolve => setTimeout(resolve, 300));

      expect(task.status).toBe('failed');
      expect(task.error).toContain('Unknown task type');
    });
  });

  describe('Performance', () => {
    beforeEach(() => {
      service.setEnabled(true);
    });

    it('should handle many concurrent tasks efficiently', () => {
      const startTime = Date.now();

      // Add many tasks
      for (let i = 0; i < 100; i++) {
        service.addTask('inference', { prompt: `Test ${i}` });
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should complete quickly
      expect(duration).toBeLessThan(1000);
      expect(service.getAllTasks()).toHaveLength(100);
    });

    it('should handle rapid task cancellations', () => {
      const taskIds: string[] = [];

      // Add tasks
      for (let i = 0; i < 50; i++) {
        taskIds.push(service.addTask('inference', { prompt: `Test ${i}` }));
      }

      const startTime = Date.now();

      // Cancel all tasks
      taskIds.forEach(id => service.cancelTask(id));

      const endTime = Date.now();
      const duration = endTime - startTime;

      expect(duration).toBeLessThan(500);
      expect(service.getAllTasks()).toHaveLength(0);
    });
  });
});
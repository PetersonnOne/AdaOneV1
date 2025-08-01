import { AppState, AppStateStatus, Platform } from 'react-native';
import BackgroundJob from 'react-native-background-job';
import PushNotification from 'react-native-push-notification';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface BackgroundTask {
  id: string;
  type: 'inference' | 'model_download' | 'conversation_sync';
  prompt?: string;
  modelPath?: string;
  options?: any;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  result?: any;
  error?: string;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  estimatedDuration?: number;
  actualDuration?: number;
}

export interface BackgroundProcessingConfig {
  enabled: boolean;
  maxConcurrentTasks: number;
  maxTaskDuration: number; // milliseconds
  batteryThreshold: number; // percentage
  enableNotifications: boolean;
  enableInferenceInBackground: boolean;
  enableModelDownloadInBackground: boolean;
  autoRetryFailedTasks: boolean;
  maxRetryAttempts: number;
}

export interface BackgroundProcessingStats {
  totalTasksProcessed: number;
  successfulTasks: number;
  failedTasks: number;
  cancelledTasks: number;
  averageTaskDuration: number;
  backgroundTimeUsed: number; // milliseconds
  batteryUsageEstimate: number; // percentage
}

export class BackgroundProcessingService {
  private static instance: BackgroundProcessingService;
  private config: BackgroundProcessingConfig;
  private activeTasks: Map<string, BackgroundTask> = new Map();
  private taskQueue: BackgroundTask[] = [];
  private isProcessing = false;
  private appState: AppStateStatus = 'active';
  private backgroundJobStarted = false;
  private stats: BackgroundProcessingStats;
  private listeners: ((tasks: BackgroundTask[]) => void)[] = [];
  private configListeners: ((config: BackgroundProcessingConfig) => void)[] = [];

  private constructor() {
    this.config = this.getDefaultConfig();
    this.stats = this.getDefaultStats();
    this.initializeAppStateHandling();
    this.initializeNotifications();
    this.loadPersistedData();
  }

  public static getInstance(): BackgroundProcessingService {
    if (!BackgroundProcessingService.instance) {
      BackgroundProcessingService.instance = new BackgroundProcessingService();
    }
    return BackgroundProcessingService.instance;
  }

  /**
   * Enable or disable background processing
   */
  public setEnabled(enabled: boolean): void {
    this.config.enabled = enabled;
    this.saveConfig();
    this.notifyConfigListeners();

    if (!enabled) {
      this.cancelAllTasks();
      this.stopBackgroundJob();
    }
  }

  /**
   * Check if background processing is enabled
   */
  public isEnabled(): boolean {
    return this.config.enabled;
  }

  /**
   * Get current configuration
   */
  public getConfig(): BackgroundProcessingConfig {
    return { ...this.config };
  }

  /**
   * Update configuration
   */
  public updateConfig(newConfig: Partial<BackgroundProcessingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.saveConfig();
    this.notifyConfigListeners();
  }

  /**
   * Add a background task
   */
  public addTask(
    type: BackgroundTask['type'],
    options: {
      prompt?: string;
      modelPath?: string;
      options?: any;
      estimatedDuration?: number;
    }
  ): string {
    if (!this.config.enabled) {
      throw new Error('Background processing is disabled');
    }

    const task: BackgroundTask = {
      id: this.generateTaskId(),
      type,
      prompt: options.prompt,
      modelPath: options.modelPath,
      options: options.options,
      status: 'pending',
      progress: 0,
      createdAt: new Date(),
      estimatedDuration: options.estimatedDuration,
    };

    this.taskQueue.push(task);
    this.notifyListeners();
    this.processQueue();

    return task.id;
  }

  /**
   * Cancel a specific task
   */
  public cancelTask(taskId: string): boolean {
    // Check if task is in queue
    const queueIndex = this.taskQueue.findIndex(task => task.id === taskId);
    if (queueIndex !== -1) {
      const task = this.taskQueue[queueIndex];
      task.status = 'cancelled';
      task.completedAt = new Date();
      this.taskQueue.splice(queueIndex, 1);
      this.stats.cancelledTasks++;
      this.saveStats();
      this.notifyListeners();
      return true;
    }

    // Check if task is active
    const activeTask = this.activeTasks.get(taskId);
    if (activeTask) {
      activeTask.status = 'cancelled';
      activeTask.completedAt = new Date();
      this.activeTasks.delete(taskId);
      this.stats.cancelledTasks++;
      this.saveStats();
      this.notifyListeners();
      return true;
    }

    return false;
  }

  /**
   * Cancel all tasks
   */
  public cancelAllTasks(): void {
    // Cancel queued tasks
    this.taskQueue.forEach(task => {
      task.status = 'cancelled';
      task.completedAt = new Date();
      this.stats.cancelledTasks++;
    });
    this.taskQueue = [];

    // Cancel active tasks
    this.activeTasks.forEach(task => {
      task.status = 'cancelled';
      task.completedAt = new Date();
      this.stats.cancelledTasks++;
    });
    this.activeTasks.clear();

    this.saveStats();
    this.notifyListeners();
  }

  /**
   * Get all tasks (active and queued)
   */
  public getAllTasks(): BackgroundTask[] {
    return [
      ...Array.from(this.activeTasks.values()),
      ...this.taskQueue,
    ];
  }

  /**
   * Get active tasks
   */
  public getActiveTasks(): BackgroundTask[] {
    return Array.from(this.activeTasks.values());
  }

  /**
   * Get queued tasks
   */
  public getQueuedTasks(): BackgroundTask[] {
    return [...this.taskQueue];
  }

  /**
   * Get task by ID
   */
  public getTask(taskId: string): BackgroundTask | null {
    return this.activeTasks.get(taskId) || 
           this.taskQueue.find(task => task.id === taskId) || 
           null;
  }

  /**
   * Get processing statistics
   */
  public getStats(): BackgroundProcessingStats {
    return { ...this.stats };
  }

  /**
   * Reset statistics
   */
  public resetStats(): void {
    this.stats = this.getDefaultStats();
    this.saveStats();
  }

  /**
   * Add task listener
   */
  public addTaskListener(listener: (tasks: BackgroundTask[]) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Remove task listener
   */
  public removeTaskListener(listener: (tasks: BackgroundTask[]) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Add config listener
   */
  public addConfigListener(listener: (config: BackgroundProcessingConfig) => void): void {
    this.configListeners.push(listener);
  }

  /**
   * Remove config listener
   */
  public removeConfigListener(listener: (config: BackgroundProcessingConfig) => void): void {
    const index = this.configListeners.indexOf(listener);
    if (index > -1) {
      this.configListeners.splice(index, 1);
    }
  }

  /**
   * Handle app state changes
   */
  public handleAppStateChange(nextAppState: AppStateStatus): void {
    const previousAppState = this.appState;
    this.appState = nextAppState;

    console.log(`App state changed from ${previousAppState} to ${nextAppState}`);

    if (nextAppState === 'background' && this.config.enabled) {
      this.startBackgroundProcessing();
    } else if (nextAppState === 'active') {
      this.stopBackgroundJob();
    }
  }

  /**
   * Check if background processing is currently active
   */
  public isBackgroundProcessingActive(): boolean {
    return this.backgroundJobStarted && this.appState === 'background';
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.taskQueue.length === 0) {
      return;
    }

    if (this.activeTasks.size >= this.config.maxConcurrentTasks) {
      return;
    }

    this.isProcessing = true;

    try {
      const task = this.taskQueue.shift();
      if (!task) {
        this.isProcessing = false;
        return;
      }

      // Check battery level
      const batteryLevel = await this.getBatteryLevel();
      if (batteryLevel < this.config.batteryThreshold) {
        task.status = 'failed';
        task.error = 'Battery level too low for background processing';
        task.completedAt = new Date();
        this.stats.failedTasks++;
        this.saveStats();
        this.notifyListeners();
        this.isProcessing = false;
        return;
      }

      // Start processing task
      task.status = 'running';
      task.startedAt = new Date();
      this.activeTasks.set(task.id, task);
      this.notifyListeners();

      // Process the task
      await this.processTask(task);

    } catch (error) {
      console.error('Error processing task queue:', error);
    } finally {
      this.isProcessing = false;
      // Continue processing queue
      setTimeout(() => this.processQueue(), 100);
    }
  }

  private async processTask(task: BackgroundTask): Promise<void> {
    try {
      let result: any;

      switch (task.type) {
        case 'inference':
          result = await this.processInferenceTask(task);
          break;
        case 'model_download':
          result = await this.processModelDownloadTask(task);
          break;
        case 'conversation_sync':
          result = await this.processConversationSyncTask(task);
          break;
        default:
          throw new Error(`Unknown task type: ${task.type}`);
      }

      // Task completed successfully
      task.status = 'completed';
      task.result = result;
      task.completedAt = new Date();
      task.progress = 100;
      
      if (task.startedAt) {
        task.actualDuration = task.completedAt.getTime() - task.startedAt.getTime();
        this.updateAverageTaskDuration(task.actualDuration);
      }

      this.stats.successfulTasks++;
      this.stats.totalTasksProcessed++;

      // Send notification if enabled
      if (this.config.enableNotifications && this.appState === 'background') {
        this.sendTaskCompletionNotification(task);
      }

    } catch (error) {
      // Task failed
      task.status = 'failed';
      task.error = error instanceof Error ? error.message : 'Unknown error';
      task.completedAt = new Date();
      this.stats.failedTasks++;
      this.stats.totalTasksProcessed++;

      // Retry if enabled
      if (this.config.autoRetryFailedTasks && this.shouldRetryTask(task)) {
        setTimeout(() => {
          task.status = 'pending';
          task.error = undefined;
          this.taskQueue.push(task);
          this.processQueue();
        }, 5000); // Retry after 5 seconds
        return;
      }

      console.error(`Background task ${task.id} failed:`, error);
    } finally {
      this.activeTasks.delete(task.id);
      this.saveStats();
      this.notifyListeners();
    }
  }

  private async processInferenceTask(task: BackgroundTask): Promise<string> {
    if (!this.config.enableInferenceInBackground) {
      throw new Error('Inference in background is disabled');
    }

    // Simulate inference processing
    // In a real implementation, this would call the GemmaService
    console.log(`Processing inference task: ${task.prompt}`);
    
    // Simulate progress updates
    for (let i = 0; i <= 100; i += 10) {
      task.progress = i;
      this.notifyListeners();
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return `Response to: ${task.prompt}`;
  }

  private async processModelDownloadTask(task: BackgroundTask): Promise<string> {
    if (!this.config.enableModelDownloadInBackground) {
      throw new Error('Model download in background is disabled');
    }

    console.log(`Processing model download task: ${task.modelPath}`);
    
    // Simulate download progress
    for (let i = 0; i <= 100; i += 5) {
      task.progress = i;
      this.notifyListeners();
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    return `Model downloaded: ${task.modelPath}`;
  }

  private async processConversationSyncTask(task: BackgroundTask): Promise<string> {
    console.log('Processing conversation sync task');
    
    // Simulate sync progress
    for (let i = 0; i <= 100; i += 20) {
      task.progress = i;
      this.notifyListeners();
      await new Promise(resolve => setTimeout(resolve, 150));
    }

    return 'Conversations synced successfully';
  }

  private startBackgroundProcessing(): void {
    if (this.backgroundJobStarted || !this.config.enabled) {
      return;
    }

    console.log('Starting background processing');

    if (Platform.OS === 'ios') {
      // iOS background processing
      this.startIOSBackgroundProcessing();
    } else if (Platform.OS === 'android') {
      // Android background processing
      this.startAndroidBackgroundProcessing();
    }

    this.backgroundJobStarted = true;
  }

  private startIOSBackgroundProcessing(): void {
    // iOS background app refresh
    BackgroundJob.start({
      jobKey: 'backgroundProcessing',
      period: 15000, // 15 seconds
    });
  }

  private startAndroidBackgroundProcessing(): void {
    // Android background service
    BackgroundJob.start({
      jobKey: 'backgroundProcessing',
      period: 30000, // 30 seconds
    });
  }

  private stopBackgroundJob(): void {
    if (!this.backgroundJobStarted) {
      return;
    }

    console.log('Stopping background processing');
    BackgroundJob.stop();
    this.backgroundJobStarted = false;
  }

  private sendTaskCompletionNotification(task: BackgroundTask): void {
    let title = 'Task Completed';
    let message = '';

    switch (task.type) {
      case 'inference':
        title = 'AI Response Ready';
        message = 'Your AI response has been generated';
        break;
      case 'model_download':
        title = 'Model Downloaded';
        message = 'Model download completed successfully';
        break;
      case 'conversation_sync':
        title = 'Sync Complete';
        message = 'Conversations have been synchronized';
        break;
    }

    PushNotification.localNotification({
      title,
      message,
      userInfo: { taskId: task.id },
      soundName: 'default',
      vibrate: true,
    });
  }

  private initializeAppStateHandling(): void {
    AppState.addEventListener('change', this.handleAppStateChange.bind(this));
  }

  private initializeNotifications(): void {
    PushNotification.configure({
      onNotification: (notification) => {
        console.log('Background task notification:', notification);
        
        // Handle notification tap
        if (notification.userInteraction && notification.userInfo?.taskId) {
          // Navigate to task details or relevant screen
          console.log(`User tapped notification for task: ${notification.userInfo.taskId}`);
        }
      },
      requestPermissions: Platform.OS === 'ios',
    });
  }

  private async getBatteryLevel(): Promise<number> {
    // In a real implementation, use react-native-device-info
    return 75; // Mock 75% battery level
  }

  private shouldRetryTask(task: BackgroundTask): boolean {
    // Simple retry logic - could be more sophisticated
    return this.stats.failedTasks < this.config.maxRetryAttempts;
  }

  private updateAverageTaskDuration(duration: number): void {
    const totalDuration = this.stats.averageTaskDuration * (this.stats.totalTasksProcessed - 1);
    this.stats.averageTaskDuration = (totalDuration + duration) / this.stats.totalTasksProcessed;
  }

  private generateTaskId(): string {
    return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private notifyListeners(): void {
    const allTasks = this.getAllTasks();
    this.listeners.forEach(listener => {
      try {
        listener(allTasks);
      } catch (error) {
        console.error('Error in task listener:', error);
      }
    });
  }

  private notifyConfigListeners(): void {
    this.configListeners.forEach(listener => {
      try {
        listener(this.config);
      } catch (error) {
        console.error('Error in config listener:', error);
      }
    });
  }

  private getDefaultConfig(): BackgroundProcessingConfig {
    return {
      enabled: false, // Disabled by default
      maxConcurrentTasks: 2,
      maxTaskDuration: 5 * 60 * 1000, // 5 minutes
      batteryThreshold: 20, // 20%
      enableNotifications: true,
      enableInferenceInBackground: true,
      enableModelDownloadInBackground: false, // Disabled by default to save battery
      autoRetryFailedTasks: true,
      maxRetryAttempts: 3,
    };
  }

  private getDefaultStats(): BackgroundProcessingStats {
    return {
      totalTasksProcessed: 0,
      successfulTasks: 0,
      failedTasks: 0,
      cancelledTasks: 0,
      averageTaskDuration: 0,
      backgroundTimeUsed: 0,
      batteryUsageEstimate: 0,
    };
  }

  private async loadPersistedData(): Promise<void> {
    try {
      const configData = await AsyncStorage.getItem('backgroundProcessingConfig');
      if (configData) {
        this.config = { ...this.config, ...JSON.parse(configData) };
      }

      const statsData = await AsyncStorage.getItem('backgroundProcessingStats');
      if (statsData) {
        this.stats = { ...this.stats, ...JSON.parse(statsData) };
      }
    } catch (error) {
      console.error('Failed to load persisted background processing data:', error);
    }
  }

  private async saveConfig(): Promise<void> {
    try {
      await AsyncStorage.setItem('backgroundProcessingConfig', JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save background processing config:', error);
    }
  }

  private async saveStats(): Promise<void> {
    try {
      await AsyncStorage.setItem('backgroundProcessingStats', JSON.stringify(this.stats));
    } catch (error) {
      console.error('Failed to save background processing stats:', error);
    }
  }
}

export const backgroundProcessingService = BackgroundProcessingService.getInstance();
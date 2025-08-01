import { Platform, Linking, AppState, AppStateStatus } from 'react-native';
import PushNotification, { Importance } from 'react-native-push-notification';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface NotificationConfig {
  enabled: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  badgeEnabled: boolean;
  showPreview: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:MM format
  quietHoursEnd: string; // HH:MM format
  categories: {
    inference: boolean;
    modelDownload: boolean;
    conversationSync: boolean;
    system: boolean;
  };
}

export interface NotificationPermissions {
  granted: boolean;
  alert: boolean;
  badge: boolean;
  sound: boolean;
  provisional?: boolean; // iOS only
}

export interface PendingNotification {
  id: string;
  title: string;
  message: string;
  category: keyof NotificationConfig['categories'];
  data?: any;
  scheduledTime?: Date;
  delivered: boolean;
  interacted: boolean;
}

export interface AppStateInfo {
  current: AppStateStatus;
  previous: AppStateStatus;
  backgroundTime: number; // milliseconds spent in background
  foregroundTime: number; // milliseconds spent in foreground
  lastStateChange: Date;
  sessionStartTime: Date;
}

export class NotificationService {
  private static instance: NotificationService;
  private config: NotificationConfig;
  private permissions: NotificationPermissions | null = null;
  private pendingNotifications: Map<string, PendingNotification> = new Map();
  private appStateInfo: AppStateInfo;
  private appStateListeners: ((state: AppStateInfo) => void)[] = [];
  private notificationListeners: ((notification: any) => void)[] = [];
  private permissionListeners: ((permissions: NotificationPermissions) => void)[] = [];
  private isInitialized = false;

  private constructor() {
    this.config = this.getDefaultConfig();
    this.appStateInfo = this.getInitialAppState();
    this.initializeNotifications();
    this.initializeAppStateHandling();
    this.loadPersistedData();
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Initialize the notification service
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await this.requestPermissions();
      await this.setupNotificationChannels();
      this.isInitialized = true;
      console.log('Notification service initialized');
    } catch (error) {
      console.error('Failed to initialize notification service:', error);
      throw error;
    }
  }

  /**
   * Request notification permissions
   */
  public async requestPermissions(): Promise<NotificationPermissions> {
    return new Promise((resolve) => {
      PushNotification.requestPermissions().then((permissions) => {
        this.permissions = {
          granted: permissions.alert || permissions.badge || permissions.sound,
          alert: permissions.alert,
          badge: permissions.badge,
          sound: permissions.sound,
          provisional: permissions.provisional,
        };

        this.notifyPermissionListeners();
        this.savePermissions();
        resolve(this.permissions);
      });
    });
  }

  /**
   * Get current notification permissions
   */
  public getPermissions(): NotificationPermissions | null {
    return this.permissions;
  }

  /**
   * Check if notifications are enabled and permitted
   */
  public canSendNotifications(): boolean {
    return this.config.enabled && 
           this.permissions?.granted === true && 
           this.isInitialized;
  }

  /**
   * Get current configuration
   */
  public getConfig(): NotificationConfig {
    return { ...this.config };
  }

  /**
   * Update notification configuration
   */
  public updateConfig(newConfig: Partial<NotificationConfig>): void {
    this.config = { ...this.config, ...newConfig };
    this.saveConfig();
  }

  /**
   * Send a local notification
   */
  public sendNotification(
    title: string,
    message: string,
    category: keyof NotificationConfig['categories'],
    options: {
      data?: any;
      soundName?: string;
      largeIcon?: string;
      smallIcon?: string;
      priority?: 'high' | 'low' | 'default';
      channelId?: string;
      actions?: string[];
      scheduledTime?: Date;
    } = {}
  ): string | null {
    if (!this.canSendNotifications()) {
      console.log('Cannot send notification: service not ready or permissions denied');
      return null;
    }

    if (!this.config.categories[category]) {
      console.log(`Notifications disabled for category: ${category}`);
      return null;
    }

    if (this.isInQuietHours()) {
      console.log('Notification suppressed due to quiet hours');
      return null;
    }

    const notificationId = this.generateNotificationId();
    const notification: PendingNotification = {
      id: notificationId,
      title,
      message,
      category,
      data: options.data,
      scheduledTime: options.scheduledTime,
      delivered: false,
      interacted: false,
    };

    // Configure notification based on settings
    const notificationConfig: any = {
      id: notificationId,
      title,
      message,
      playSound: this.config.soundEnabled,
      soundName: options.soundName || 'default',
      vibrate: this.config.vibrationEnabled,
      priority: options.priority || 'high',
      importance: Importance.HIGH,
      allowWhileIdle: true,
      ignoreInForeground: false,
      userInfo: {
        category,
        notificationId,
        ...options.data,
      },
    };

    // Platform-specific configuration
    if (Platform.OS === 'android') {
      notificationConfig.channelId = options.channelId || this.getChannelId(category);
      notificationConfig.smallIcon = options.smallIcon || 'ic_notification';
      notificationConfig.largeIcon = options.largeIcon;
      notificationConfig.actions = options.actions;
    } else {
      notificationConfig.category = category;
      notificationConfig.badge = this.config.badgeEnabled;
    }

    // Schedule or send immediately
    if (options.scheduledTime) {
      notificationConfig.date = options.scheduledTime;
      PushNotification.localNotificationSchedule(notificationConfig);
    } else {
      PushNotification.localNotification(notificationConfig);
    }

    // Track notification
    this.pendingNotifications.set(notificationId, notification);
    this.savePendingNotifications();

    console.log(`Notification sent: ${title} (${category})`);
    return notificationId;
  }

  /**
   * Cancel a specific notification
   */
  public cancelNotification(notificationId: string): void {
    PushNotification.cancelLocalNotifications({ id: notificationId });
    this.pendingNotifications.delete(notificationId);
    this.savePendingNotifications();
  }

  /**
   * Cancel all notifications
   */
  public cancelAllNotifications(): void {
    PushNotification.cancelAllLocalNotifications();
    this.pendingNotifications.clear();
    this.savePendingNotifications();
  }

  /**
   * Get pending notifications
   */
  public getPendingNotifications(): PendingNotification[] {
    return Array.from(this.pendingNotifications.values());
  }

  /**
   * Handle notification interaction
   */
  public handleNotificationInteraction(notification: any): void {
    const notificationId = notification.userInfo?.notificationId;
    if (notificationId) {
      const pendingNotification = this.pendingNotifications.get(notificationId);
      if (pendingNotification) {
        pendingNotification.interacted = true;
        this.savePendingNotifications();
      }
    }

    // Handle deep linking
    this.handleDeepLink(notification);

    // Notify listeners
    this.notifyNotificationListeners(notification);
  }

  /**
   * Handle deep linking from notifications
   */
  public handleDeepLink(notification: any): void {
    const { category, conversationId, taskId } = notification.userInfo || {};

    let deepLinkUrl = 'gemmaapp://';

    switch (category) {
      case 'inference':
        if (conversationId) {
          deepLinkUrl += `conversation/${conversationId}`;
        } else {
          deepLinkUrl += 'chat';
        }
        break;
      case 'modelDownload':
        deepLinkUrl += 'models';
        break;
      case 'conversationSync':
        deepLinkUrl += 'conversations';
        break;
      case 'system':
        deepLinkUrl += 'settings';
        break;
      default:
        deepLinkUrl += 'home';
    }

    if (taskId) {
      deepLinkUrl += `?taskId=${taskId}`;
    }

    console.log(`Deep linking to: ${deepLinkUrl}`);
    
    // Handle the deep link
    Linking.openURL(deepLinkUrl).catch(error => {
      console.error('Failed to handle deep link:', error);
    });
  }

  /**
   * Get current app state information
   */
  public getAppStateInfo(): AppStateInfo {
    return { ...this.appStateInfo };
  }

  /**
   * Handle app state changes
   */
  public handleAppStateChange(nextAppState: AppStateStatus): void {
    const now = new Date();
    const previousState = this.appStateInfo.current;
    const timeDiff = now.getTime() - this.appStateInfo.lastStateChange.getTime();

    // Update time tracking
    if (previousState === 'background') {
      this.appStateInfo.backgroundTime += timeDiff;
    } else if (previousState === 'active') {
      this.appStateInfo.foregroundTime += timeDiff;
    }

    // Update state info
    this.appStateInfo.previous = previousState;
    this.appStateInfo.current = nextAppState;
    this.appStateInfo.lastStateChange = now;

    console.log(`App state changed: ${previousState} -> ${nextAppState}`);

    // Handle state-specific logic
    if (nextAppState === 'active' && previousState === 'background') {
      this.handleAppBecameActive();
    } else if (nextAppState === 'background' && previousState === 'active') {
      this.handleAppWentToBackground();
    }

    // Notify listeners
    this.notifyAppStateListeners();
    this.saveAppStateInfo();
  }

  /**
   * Add app state listener
   */
  public addAppStateListener(listener: (state: AppStateInfo) => void): void {
    this.appStateListeners.push(listener);
  }

  /**
   * Remove app state listener
   */
  public removeAppStateListener(listener: (state: AppStateInfo) => void): void {
    const index = this.appStateListeners.indexOf(listener);
    if (index > -1) {
      this.appStateListeners.splice(index, 1);
    }
  }

  /**
   * Add notification listener
   */
  public addNotificationListener(listener: (notification: any) => void): void {
    this.notificationListeners.push(listener);
  }

  /**
   * Remove notification listener
   */
  public removeNotificationListener(listener: (notification: any) => void): void {
    const index = this.notificationListeners.indexOf(listener);
    if (index > -1) {
      this.notificationListeners.splice(index, 1);
    }
  }

  /**
   * Add permission listener
   */
  public addPermissionListener(listener: (permissions: NotificationPermissions) => void): void {
    this.permissionListeners.push(listener);
  }

  /**
   * Remove permission listener
   */
  public removePermissionListener(listener: (permissions: NotificationPermissions) => void): void {
    const index = this.permissionListeners.indexOf(listener);
    if (index > -1) {
      this.permissionListeners.splice(index, 1);
    }
  }

  /**
   * Clear notification badge (iOS)
   */
  public clearBadge(): void {
    if (Platform.OS === 'ios') {
      PushNotification.setApplicationIconBadgeNumber(0);
    }
  }

  /**
   * Set notification badge count (iOS)
   */
  public setBadgeCount(count: number): void {
    if (Platform.OS === 'ios' && this.config.badgeEnabled) {
      PushNotification.setApplicationIconBadgeNumber(count);
    }
  }

  private initializeNotifications(): void {
    PushNotification.configure({
      onNotification: (notification) => {
        console.log('Notification received:', notification);
        
        if (notification.userInteraction) {
          this.handleNotificationInteraction(notification);
        }
      },
      onRegistrationError: (error) => {
        console.error('Notification registration error:', error);
      },
      requestPermissions: Platform.OS === 'ios',
      popInitialNotification: true,
    });
  }

  private initializeAppStateHandling(): void {
    AppState.addEventListener('change', this.handleAppStateChange.bind(this));
  }

  private async setupNotificationChannels(): Promise<void> {
    if (Platform.OS === 'android') {
      // Create notification channels for Android
      const channels = [
        {
          channelId: 'inference',
          channelName: 'AI Inference',
          channelDescription: 'Notifications for AI response completion',
          importance: Importance.HIGH,
        },
        {
          channelId: 'model_download',
          channelName: 'Model Downloads',
          channelDescription: 'Notifications for model download progress',
          importance: Importance.DEFAULT,
        },
        {
          channelId: 'conversation_sync',
          channelName: 'Conversation Sync',
          channelDescription: 'Notifications for conversation synchronization',
          importance: Importance.LOW,
        },
        {
          channelId: 'system',
          channelName: 'System',
          channelDescription: 'System notifications and alerts',
          importance: Importance.HIGH,
        },
      ];

      channels.forEach(channel => {
        PushNotification.createChannel(channel, () => {
          console.log(`Created notification channel: ${channel.channelId}`);
        });
      });
    }
  }

  private handleAppBecameActive(): void {
    console.log('App became active');
    
    // Clear badge when app becomes active
    this.clearBadge();
    
    // Mark delivered notifications as seen
    this.pendingNotifications.forEach(notification => {
      if (!notification.delivered) {
        notification.delivered = true;
      }
    });
    
    this.savePendingNotifications();
  }

  private handleAppWentToBackground(): void {
    console.log('App went to background');
    
    // Could trigger background processing notifications here
  }

  private isInQuietHours(): boolean {
    if (!this.config.quietHoursEnabled) {
      return false;
    }

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    const start = this.config.quietHoursStart;
    const end = this.config.quietHoursEnd;

    // Handle overnight quiet hours (e.g., 22:00 to 08:00)
    if (start > end) {
      return currentTime >= start || currentTime <= end;
    } else {
      return currentTime >= start && currentTime <= end;
    }
  }

  private getChannelId(category: keyof NotificationConfig['categories']): string {
    switch (category) {
      case 'inference': return 'inference';
      case 'modelDownload': return 'model_download';
      case 'conversationSync': return 'conversation_sync';
      case 'system': return 'system';
      default: return 'system';
    }
  }

  private generateNotificationId(): string {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private notifyAppStateListeners(): void {
    this.appStateListeners.forEach(listener => {
      try {
        listener(this.appStateInfo);
      } catch (error) {
        console.error('Error in app state listener:', error);
      }
    });
  }

  private notifyNotificationListeners(notification: any): void {
    this.notificationListeners.forEach(listener => {
      try {
        listener(notification);
      } catch (error) {
        console.error('Error in notification listener:', error);
      }
    });
  }

  private notifyPermissionListeners(): void {
    if (this.permissions) {
      this.permissionListeners.forEach(listener => {
        try {
          listener(this.permissions!);
        } catch (error) {
          console.error('Error in permission listener:', error);
        }
      });
    }
  }

  private getDefaultConfig(): NotificationConfig {
    return {
      enabled: true,
      soundEnabled: true,
      vibrationEnabled: true,
      badgeEnabled: true,
      showPreview: true,
      quietHoursEnabled: false,
      quietHoursStart: '22:00',
      quietHoursEnd: '08:00',
      categories: {
        inference: true,
        modelDownload: true,
        conversationSync: false,
        system: true,
      },
    };
  }

  private getInitialAppState(): AppStateInfo {
    return {
      current: AppState.currentState,
      previous: AppState.currentState,
      backgroundTime: 0,
      foregroundTime: 0,
      lastStateChange: new Date(),
      sessionStartTime: new Date(),
    };
  }

  private async loadPersistedData(): Promise<void> {
    try {
      const [configData, permissionsData, appStateData, notificationsData] = await Promise.all([
        AsyncStorage.getItem('notificationConfig'),
        AsyncStorage.getItem('notificationPermissions'),
        AsyncStorage.getItem('appStateInfo'),
        AsyncStorage.getItem('pendingNotifications'),
      ]);

      if (configData) {
        this.config = { ...this.config, ...JSON.parse(configData) };
      }

      if (permissionsData) {
        this.permissions = JSON.parse(permissionsData);
      }

      if (appStateData) {
        const savedAppState = JSON.parse(appStateData);
        this.appStateInfo = {
          ...this.appStateInfo,
          backgroundTime: savedAppState.backgroundTime || 0,
          foregroundTime: savedAppState.foregroundTime || 0,
        };
      }

      if (notificationsData) {
        const notifications = JSON.parse(notificationsData);
        this.pendingNotifications = new Map(notifications);
      }
    } catch (error) {
      console.error('Failed to load persisted notification data:', error);
    }
  }

  private async saveConfig(): Promise<void> {
    try {
      await AsyncStorage.setItem('notificationConfig', JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save notification config:', error);
    }
  }

  private async savePermissions(): Promise<void> {
    try {
      if (this.permissions) {
        await AsyncStorage.setItem('notificationPermissions', JSON.stringify(this.permissions));
      }
    } catch (error) {
      console.error('Failed to save notification permissions:', error);
    }
  }

  private async saveAppStateInfo(): Promise<void> {
    try {
      await AsyncStorage.setItem('appStateInfo', JSON.stringify(this.appStateInfo));
    } catch (error) {
      console.error('Failed to save app state info:', error);
    }
  }

  private async savePendingNotifications(): Promise<void> {
    try {
      const notifications = Array.from(this.pendingNotifications.entries());
      await AsyncStorage.setItem('pendingNotifications', JSON.stringify(notifications));
    } catch (error) {
      console.error('Failed to save pending notifications:', error);
    }
  }
}

export const notificationService = NotificationService.getInstance();
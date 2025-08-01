import { useState, useEffect, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import {
  notificationService,
  NotificationConfig,
  NotificationPermissions,
  PendingNotification,
  AppStateInfo,
} from '../services/NotificationService';

export interface UseNotificationsOptions {
  autoInitialize?: boolean;
  enableAppStateTracking?: boolean;
  enableNotificationTracking?: boolean;
}

export interface UseNotificationsReturn {
  config: NotificationConfig;
  permissions: NotificationPermissions | null;
  pendingNotifications: PendingNotification[];
  appStateInfo: AppStateInfo;
  isInitialized: boolean;
  canSendNotifications: boolean;
  initialize: () => Promise<void>;
  requestPermissions: () => Promise<NotificationPermissions>;
  updateConfig: (config: Partial<NotificationConfig>) => void;
  sendNotification: (
    title: string,
    message: string,
    category: keyof NotificationConfig['categories'],
    options?: any
  ) => string | null;
  cancelNotification: (id: string) => void;
  cancelAllNotifications: () => void;
  clearBadge: () => void;
  setBadgeCount: (count: number) => void;
  handleDeepLink: (notification: any) => void;
}

export const useNotifications = (
  options: UseNotificationsOptions = {}
): UseNotificationsReturn => {
  const {
    autoInitialize = true,
    enableAppStateTracking = true,
    enableNotificationTracking = true,
  } = options;

  const [config, setConfig] = useState(notificationService.getConfig());
  const [permissions, setPermissions] = useState(notificationService.getPermissions());
  const [pendingNotifications, setPendingNotifications] = useState<PendingNotification[]>([]);
  const [appStateInfo, setAppStateInfo] = useState(notificationService.getAppStateInfo());
  const [isInitialized, setIsInitialized] = useState(false);

  // App state change handler
  const handleAppStateChange = useCallback((nextAppState: AppStateStatus) => {
    if (enableAppStateTracking) {
      notificationService.handleAppStateChange(nextAppState);
    }
  }, [enableAppStateTracking]);

  // App state info update handler
  const handleAppStateInfoUpdate = useCallback((newAppStateInfo: AppStateInfo) => {
    setAppStateInfo(newAppStateInfo);
  }, []);

  // Notification interaction handler
  const handleNotificationInteraction = useCallback((notification: any) => {
    console.log('Notification interaction:', notification);
    // Update pending notifications list
    if (enableNotificationTracking) {
      setPendingNotifications(notificationService.getPendingNotifications());
    }
  }, [enableNotificationTracking]);

  // Permission update handler
  const handlePermissionUpdate = useCallback((newPermissions: NotificationPermissions) => {
    setPermissions(newPermissions);
  }, []);

  // Initialize notification service
  const initialize = useCallback(async () => {
    if (isInitialized) return;

    try {
      await notificationService.initialize();
      setIsInitialized(true);
      setConfig(notificationService.getConfig());
      setPermissions(notificationService.getPermissions());
      setPendingNotifications(notificationService.getPendingNotifications());
      setAppStateInfo(notificationService.getAppStateInfo());
    } catch (error) {
      console.error('Failed to initialize notifications:', error);
      throw error;
    }
  }, [isInitialized]);

  // Request notification permissions
  const requestPermissions = useCallback(async (): Promise<NotificationPermissions> => {
    const newPermissions = await notificationService.requestPermissions();
    setPermissions(newPermissions);
    return newPermissions;
  }, []);

  // Update notification configuration
  const updateConfig = useCallback((newConfig: Partial<NotificationConfig>) => {
    notificationService.updateConfig(newConfig);
    setConfig(notificationService.getConfig());
  }, []);

  // Send notification
  const sendNotification = useCallback((
    title: string,
    message: string,
    category: keyof NotificationConfig['categories'],
    options?: any
  ): string | null => {
    const notificationId = notificationService.sendNotification(title, message, category, options);
    
    if (notificationId && enableNotificationTracking) {
      setPendingNotifications(notificationService.getPendingNotifications());
    }
    
    return notificationId;
  }, [enableNotificationTracking]);

  // Cancel specific notification
  const cancelNotification = useCallback((id: string) => {
    notificationService.cancelNotification(id);
    
    if (enableNotificationTracking) {
      setPendingNotifications(notificationService.getPendingNotifications());
    }
  }, [enableNotificationTracking]);

  // Cancel all notifications
  const cancelAllNotifications = useCallback(() => {
    notificationService.cancelAllNotifications();
    
    if (enableNotificationTracking) {
      setPendingNotifications(notificationService.getPendingNotifications());
    }
  }, [enableNotificationTracking]);

  // Clear badge
  const clearBadge = useCallback(() => {
    notificationService.clearBadge();
  }, []);

  // Set badge count
  const setBadgeCount = useCallback((count: number) => {
    notificationService.setBadgeCount(count);
  }, []);

  // Handle deep link
  const handleDeepLink = useCallback((notification: any) => {
    notificationService.handleDeepLink(notification);
  }, []);

  // Derived state
  const canSendNotifications = notificationService.canSendNotifications();

  // Setup listeners and auto-initialization
  useEffect(() => {
    // Add app state listener
    let appStateSubscription: any;
    if (enableAppStateTracking) {
      appStateSubscription = AppState.addEventListener('change', handleAppStateChange);
      notificationService.addAppStateListener(handleAppStateInfoUpdate);
    }

    // Add notification listener
    if (enableNotificationTracking) {
      notificationService.addNotificationListener(handleNotificationInteraction);
    }

    // Add permission listener
    notificationService.addPermissionListener(handlePermissionUpdate);

    // Auto-initialize if enabled
    if (autoInitialize && !isInitialized) {
      initialize().catch(error => {
        console.error('Auto-initialization failed:', error);
      });
    }

    return () => {
      // Cleanup listeners
      if (appStateSubscription) {
        appStateSubscription.remove();
      }
      
      if (enableAppStateTracking) {
        notificationService.removeAppStateListener(handleAppStateInfoUpdate);
      }
      
      if (enableNotificationTracking) {
        notificationService.removeNotificationListener(handleNotificationInteraction);
      }
      
      notificationService.removePermissionListener(handlePermissionUpdate);
    };
  }, [
    autoInitialize,
    enableAppStateTracking,
    enableNotificationTracking,
    isInitialized,
    initialize,
    handleAppStateChange,
    handleAppStateInfoUpdate,
    handleNotificationInteraction,
    handlePermissionUpdate,
  ]);

  return {
    config,
    permissions,
    pendingNotifications,
    appStateInfo,
    isInitialized,
    canSendNotifications,
    initialize,
    requestPermissions,
    updateConfig,
    sendNotification,
    cancelNotification,
    cancelAllNotifications,
    clearBadge,
    setBadgeCount,
    handleDeepLink,
  };
};

export default useNotifications;
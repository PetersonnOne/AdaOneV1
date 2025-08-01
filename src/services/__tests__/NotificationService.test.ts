import { AppState, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import PushNotification from 'react-native-push-notification';
import { NotificationService, notificationService } from '../NotificationService';

// Mock dependencies
jest.mock('react-native', () => ({
  AppState: {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    currentState: 'active',
  },
  Linking: {
    openURL: jest.fn(),
  },
  Platform: { OS: 'ios' },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));

jest.mock('react-native-push-notification', () => ({
  configure: jest.fn(),
  requestPermissions: jest.fn(),
  localNotification: jest.fn(),
  localNotificationSchedule: jest.fn(),
  cancelLocalNotifications: jest.fn(),
  cancelAllLocalNotifications: jest.fn(),
  createChannel: jest.fn(),
  setApplicationIconBadgeNumber: jest.fn(),
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockPushNotification = PushNotification as jest.Mocked<typeof PushNotification>;
const mockLinking = Linking as jest.Mocked<typeof Linking>;

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = NotificationService.getInstance();
    
    // Reset service state
    (service as any).config = (service as any).getDefaultConfig();
    (service as any).permissions = null;
    (service as any).pendingNotifications.clear();
    (service as any).isInitialized = false;
    
    // Mock successful permission request
    mockPushNotification.requestPermissions.mockResolvedValue({
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    });
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = NotificationService.getInstance();
      const instance2 = NotificationService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      await service.initialize();
      
      expect(mockPushNotification.configure).toHaveBeenCalled();
      expect(mockPushNotification.requestPermissions).toHaveBeenCalled();
      expect(service.getPermissions()).toBeDefined();
    });

    it('should not reinitialize if already initialized', async () => {
      await service.initialize();
      const firstPermissions = service.getPermissions();
      
      await service.initialize();
      const secondPermissions = service.getPermissions();
      
      expect(firstPermissions).toBe(secondPermissions);
      expect(mockPushNotification.requestPermissions).toHaveBeenCalledTimes(1);
    });
  });

  describe('Permission Management', () => {
    it('should request permissions successfully', async () => {
      const permissions = await service.requestPermissions();
      
      expect(permissions.granted).toBe(true);
      expect(permissions.alert).toBe(true);
      expect(permissions.badge).toBe(true);
      expect(permissions.sound).toBe(true);
    });

    it('should handle denied permissions', async () => {
      mockPushNotification.requestPermissions.mockResolvedValueOnce({
        alert: false,
        badge: false,
        sound: false,
        provisional: false,
      });
      
      const permissions = await service.requestPermissions();
      
      expect(permissions.granted).toBe(false);
      expect(permissions.alert).toBe(false);
    });
  });

  describe('Notification Sending', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('should send notification successfully', () => {
      const notificationId = service.sendNotification(
        'Test Title',
        'Test Message',
        'inference'
      );
      
      expect(notificationId).toBeDefined();
      expect(mockPushNotification.localNotification).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Test Title',
          message: 'Test Message',
        })
      );
    });

    it('should not send notification when disabled', () => {
      service.updateConfig({ enabled: false });
      
      const notificationId = service.sendNotification(
        'Test Title',
        'Test Message',
        'inference'
      );
      
      expect(notificationId).toBeNull();
      expect(mockPushNotification.localNotification).not.toHaveBeenCalled();
    });
  });

  describe('App State Management', () => {
    it('should track app state changes', () => {
      const initialState = service.getAppStateInfo();
      expect(initialState.current).toBe('active');
      
      service.handleAppStateChange('background');
      
      const newState = service.getAppStateInfo();
      expect(newState.current).toBe('background');
      expect(newState.previous).toBe('active');
    });

    it('should clear badge when app becomes active', async () => {
      await service.initialize();
      
      service.handleAppStateChange('active');
      
      expect(mockPushNotification.setApplicationIconBadgeNumber).toHaveBeenCalledWith(0);
    });
  });

  describe('Deep Linking', () => {
    it('should handle inference notification deep link', () => {
      const notification = {
        userInfo: {
          category: 'inference',
          conversationId: 'conv123',
        },
      };
      
      service.handleDeepLink(notification);
      
      expect(mockLinking.openURL).toHaveBeenCalledWith('gemmaapp://conversation/conv123');
    });

    it('should handle system notification deep link', () => {
      const notification = {
        userInfo: {
          category: 'system',
          taskId: 'task123',
        },
      };
      
      service.handleDeepLink(notification);
      
      expect(mockLinking.openURL).toHaveBeenCalledWith('gemmaapp://settings?taskId=task123');
    });
  });
});
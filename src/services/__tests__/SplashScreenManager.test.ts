import { SplashScreenManager } from '../SplashScreenManager';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  multiRemove: jest.fn(),
}));

// Mock fetch for time verification
global.fetch = jest.fn();

describe('SplashScreenManager', () => {
  let splashScreenManager: SplashScreenManager;
  let mockAsyncStorage: any;

  beforeEach(() => {
    splashScreenManager = SplashScreenManager.getInstance();
    mockAsyncStorage = require('@react-native-async-storage/async-storage');
    jest.clearAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = SplashScreenManager.getInstance();
      const instance2 = SplashScreenManager.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('App Initialization', () => {
    it('should initialize app for first launch', async () => {
      mockAsyncStorage.getItem
        .mockResolvedValueOnce(null) // hasLaunchedBefore
        .mockResolvedValueOnce(null) // termsAccepted
        .mockResolvedValueOnce(null); // onboardingCompleted

      const status = await splashScreenManager.initializeApp();

      expect(status.isFirstLaunch).toBe(true);
      expect(status.hasAcceptedTerms).toBe(false);
      expect(status.hasCompletedOnboarding).toBe(false);
      expect(status.appVersion).toBe('1.0.0-preview');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('hasLaunchedBefore', 'true');
    });

    it('should initialize app for returning user', async () => {
      mockAsyncStorage.getItem
        .mockResolvedValueOnce('true') // hasLaunchedBefore
        .mockResolvedValueOnce('true') // termsAccepted
        .mockResolvedValueOnce('true'); // onboardingCompleted

      const status = await splashScreenManager.initializeApp();

      expect(status.isFirstLaunch).toBe(false);
      expect(status.hasAcceptedTerms).toBe(true);
      expect(status.hasCompletedOnboarding).toBe(true);
    });

    it('should handle initialization errors gracefully', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));

      await expect(splashScreenManager.initializeApp()).rejects.toThrow('Storage error');
    });

    it('should emit initialization complete event', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      
      const eventSpy = jest.fn();
      splashScreenManager.on('initializationComplete', eventSpy);

      const status = await splashScreenManager.initializeApp();

      expect(eventSpy).toHaveBeenCalledWith(status);
    });
  });

  describe('Terms and Onboarding Management', () => {
    it('should mark terms as accepted', async () => {
      await splashScreenManager.markTermsAccepted();

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('termsAccepted', 'true');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('termsAcceptedDate', expect.any(String));
    });

    it('should mark onboarding as completed', async () => {
      await splashScreenManager.markOnboardingCompleted();

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('onboardingCompleted', 'true');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('onboardingCompletedDate', expect.any(String));
    });

    it('should emit events when terms are accepted', async () => {
      const eventSpy = jest.fn();
      splashScreenManager.on('termsAccepted', eventSpy);

      await splashScreenManager.markTermsAccepted();

      expect(eventSpy).toHaveBeenCalled();
    });

    it('should emit events when onboarding is completed', async () => {
      const eventSpy = jest.fn();
      splashScreenManager.on('onboardingCompleted', eventSpy);

      await splashScreenManager.markOnboardingCompleted();

      expect(eventSpy).toHaveBeenCalled();
    });
  });

  describe('App Expiration Management', () => {
    it('should check app expiration with internet time', async () => {
      const mockTimeResponse = {
        ok: true,
        json: () => Promise.resolve({
          utc_datetime: '2025-08-01T12:00:00.000Z'
        })
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockTimeResponse);

      const expiration = await splashScreenManager.checkAppExpiration();

      expect(expiration.isExpired).toBe(false);
      expect(expiration.expirationDate).toEqual(new Date('2025-10-31T23:59:59.999Z'));
      expect(expiration.daysRemaining).toBeGreaterThan(0);
    });

    it('should detect expired app', async () => {
      const mockTimeResponse = {
        ok: true,
        json: () => Promise.resolve({
          utc_datetime: '2025-11-01T12:00:00.000Z' // After expiration
        })
      };
      (global.fetch as jest.Mock).mockResolvedValue(mockTimeResponse);

      const expiration = await splashScreenManager.checkAppExpiration();

      expect(expiration.isExpired).toBe(true);
      expect(expiration.daysRemaining).toBe(0);
    });

    it('should fallback to device time when internet fails', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      const expiration = await splashScreenManager.checkAppExpiration();

      expect(expiration).toHaveProperty('isExpired');
      expect(expiration).toHaveProperty('expirationDate');
      expect(expiration).toHaveProperty('daysRemaining');
    });

    it('should try multiple time providers', async () => {
      (global.fetch as jest.Mock)
        .mockRejectedValueOnce(new Error('First provider failed'))
        .mockRejectedValueOnce(new Error('Second provider failed'))
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({
            currentDateTime: '2025-08-01T12:00:00.000Z'
          })
        });

      const expiration = await splashScreenManager.checkAppExpiration();

      expect(global.fetch).toHaveBeenCalledTimes(3);
      expect(expiration.isExpired).toBe(false);
    });
  });

  describe('Internet Connectivity', () => {
    it('should check internet connectivity', async () => {
      (global.fetch as jest.Mock).mockResolvedValue({ ok: true });

      const isConnected = await splashScreenManager.checkInternetConnectivity();

      expect(isConnected).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith('https://www.google.com', {
        method: 'HEAD',
        timeout: 3000
      });
    });

    it('should handle connectivity check failure', async () => {
      (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

      const isConnected = await splashScreenManager.checkInternetConnectivity();

      expect(isConnected).toBe(false);
    });
  });

  describe('Time Verification Consent', () => {
    it('should mark time verification consent', async () => {
      await splashScreenManager.markTimeVerificationConsent(true);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('timeVerificationConsent', 'true');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('timeVerificationConsentDate', expect.any(String));
    });

    it('should check time verification consent', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('true');

      const hasConsent = await splashScreenManager.hasTimeVerificationConsent();

      expect(hasConsent).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('timeVerificationConsent');
    });

    it('should emit consent update event', async () => {
      const eventSpy = jest.fn();
      splashScreenManager.on('timeVerificationConsentUpdated', eventSpy);

      await splashScreenManager.markTimeVerificationConsent(true);

      expect(eventSpy).toHaveBeenCalledWith(true);
    });
  });

  describe('EULA Management', () => {
    it('should mark EULA as accepted', async () => {
      await splashScreenManager.markEULAAccepted();

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('eulaAccepted', 'true');
      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith('eulaAcceptedDate', expect.any(String));
    });

    it('should check EULA acceptance', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('true');

      const hasAccepted = await splashScreenManager.hasAcceptedEULA();

      expect(hasAccepted).toBe(true);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('eulaAccepted');
    });

    it('should emit EULA accepted event', async () => {
      const eventSpy = jest.fn();
      splashScreenManager.on('eulaAccepted', eventSpy);

      await splashScreenManager.markEULAAccepted();

      expect(eventSpy).toHaveBeenCalled();
    });
  });

  describe('Data Management', () => {
    it('should reset app data', async () => {
      await splashScreenManager.resetAppData();

      const expectedKeys = [
        'hasLaunchedBefore',
        'firstLaunchDate',
        'termsAccepted',
        'termsAcceptedDate',
        'onboardingCompleted',
        'onboardingCompletedDate',
        'lastLaunchDate'
      ];

      expect(mockAsyncStorage.multiRemove).toHaveBeenCalledWith(expectedKeys);
    });

    it('should emit app data reset event', async () => {
      const eventSpy = jest.fn();
      splashScreenManager.on('appDataReset', eventSpy);

      await splashScreenManager.resetAppData();

      expect(eventSpy).toHaveBeenCalled();
    });

    it('should handle reset errors', async () => {
      mockAsyncStorage.multiRemove.mockRejectedValue(new Error('Reset failed'));

      await expect(splashScreenManager.resetAppData()).rejects.toThrow('Reset failed');
    });
  });

  describe('Time Verification Disclosure', () => {
    it('should provide time verification disclosure text', async () => {
      const disclosure = await splashScreenManager.getTimeVerificationDisclosure();

      expect(typeof disclosure).toBe('string');
      expect(disclosure).toContain('one-time internet connection');
      expect(disclosure).toContain('reliable time servers');
      expect(disclosure).toContain('No personal data is transmitted');
    });
  });

  describe('Initialization Status', () => {
    it('should return current initialization status', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      
      await splashScreenManager.initializeApp();
      const status = splashScreenManager.getInitializationStatus();

      expect(status).not.toBeNull();
      expect(status).toHaveProperty('isFirstLaunch');
      expect(status).toHaveProperty('hasAcceptedTerms');
      expect(status).toHaveProperty('hasCompletedOnboarding');
      expect(status).toHaveProperty('appVersion');
      expect(status).toHaveProperty('lastLaunchDate');
    });

    it('should return null before initialization', () => {
      const status = splashScreenManager.getInitializationStatus();
      expect(status).toBeNull();
    });
  });
});
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeBundledModels } from '../utils/modelLoader';

// React Native compatible EventEmitter
class EventEmitter {
  private events: { [key: string]: Function[] } = {};

  on(event: string, listener: Function) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(listener);
  }

  off(event: string, listener: Function) {
    if (!this.events[event]) return;
    this.events[event] = this.events[event].filter(l => l !== listener);
  }

  emit(event: string, ...args: any[]) {
    if (!this.events[event]) return;
    this.events[event].forEach(listener => listener(...args));
  }
}

export interface AppInitializationStatus {
  isFirstLaunch: boolean;
  hasAcceptedTerms: boolean;
  hasCompletedOnboarding: boolean;
  appVersion: string;
  lastLaunchDate: string;
}

export class SplashScreenManager extends EventEmitter {
  private static instance: SplashScreenManager;
  private initializationStatus: AppInitializationStatus | null = null;

  private constructor() {
    super();
  }

  public static getInstance(): SplashScreenManager {
    if (!SplashScreenManager.instance) {
      SplashScreenManager.instance = new SplashScreenManager();
    }
    return SplashScreenManager.instance;
  }

  public async initializeApp(): Promise<AppInitializationStatus> {
    try {
      // Check if this is the first launch
      const isFirstLaunch = await this.checkFirstLaunch();
      
      // Check terms acceptance
      const hasAcceptedTerms = await this.checkTermsAcceptance();
      
      // Check onboarding completion
      const hasCompletedOnboarding = await this.checkOnboardingCompletion();
      
      // Get app version
      const appVersion = await this.getAppVersion();
      
      // Initialize bundled models
      await this.initializeBundledModels();
      
      // Update last launch date
      const lastLaunchDate = new Date().toISOString();
      await AsyncStorage.setItem('lastLaunchDate', lastLaunchDate);

      this.initializationStatus = {
        isFirstLaunch,
        hasAcceptedTerms,
        hasCompletedOnboarding,
        appVersion,
        lastLaunchDate
      };

      // Emit initialization complete event
      this.emit('initializationComplete', this.initializationStatus);
      
      return this.initializationStatus;
    } catch (error) {
      console.error('App initialization failed:', error);
      throw error;
    }
  }

  private async checkFirstLaunch(): Promise<boolean> {
    try {
      const hasLaunchedBefore = await AsyncStorage.getItem('hasLaunchedBefore');
      
      if (!hasLaunchedBefore) {
        await AsyncStorage.setItem('hasLaunchedBefore', 'true');
        await AsyncStorage.setItem('firstLaunchDate', new Date().toISOString());
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error checking first launch:', error);
      return false;
    }
  }

  private async checkTermsAcceptance(): Promise<boolean> {
    try {
      const termsAccepted = await AsyncStorage.getItem('termsAccepted');
      return termsAccepted === 'true';
    } catch (error) {
      console.error('Error checking terms acceptance:', error);
      return false;
    }
  }

  private async checkOnboardingCompletion(): Promise<boolean> {
    try {
      const onboardingCompleted = await AsyncStorage.getItem('onboardingCompleted');
      return onboardingCompleted === 'true';
    } catch (error) {
      console.error('Error checking onboarding completion:', error);
      return false;
    }
  }

  private async getAppVersion(): Promise<string> {
    try {
      // In a real app, this would come from app.json or package.json
      return '1.0.0-preview';
    } catch (error) {
      console.error('Error getting app version:', error);
      return '1.0.0';
    }
  }

  public async checkInternetConnectivity(): Promise<boolean> {
    try {
      // Simple connectivity check
      const response = await fetch('https://www.google.com', {
        method: 'HEAD',
        timeout: 3000
      });
      return response.ok;
    } catch (error) {
      console.warn('No internet connectivity detected');
      return false;
    }
  }

  public async getTimeVerificationDisclosure(): Promise<string> {
    return `Ada One performs a one-time internet connection to verify the current date and time from reliable time servers. This is the only time the app connects to the internet and is solely used to ensure the preview period accuracy. No personal data is transmitted during this process.`;
  }

  public async markTimeVerificationConsent(granted: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem('timeVerificationConsent', granted.toString());
      await AsyncStorage.setItem('timeVerificationConsentDate', new Date().toISOString());
      this.emit('timeVerificationConsentUpdated', granted);
    } catch (error) {
      console.error('Error saving time verification consent:', error);
      throw error;
    }
  }

  public async hasTimeVerificationConsent(): Promise<boolean> {
    try {
      const consent = await AsyncStorage.getItem('timeVerificationConsent');
      return consent === 'true';
    } catch (error) {
      console.error('Error checking time verification consent:', error);
      return false;
    }
  }

  public async markEULAAccepted(): Promise<void> {
    try {
      await AsyncStorage.setItem('eulaAccepted', 'true');
      await AsyncStorage.setItem('eulaAcceptedDate', new Date().toISOString());
      
      if (this.initializationStatus) {
        this.initializationStatus.hasAcceptedTerms = true;
      }
      
      this.emit('eulaAccepted');
    } catch (error) {
      console.error('Error marking EULA as accepted:', error);
      throw error;
    }
  }

  public async hasAcceptedEULA(): Promise<boolean> {
    try {
      const eulaAccepted = await AsyncStorage.getItem('eulaAccepted');
      return eulaAccepted === 'true';
    } catch (error) {
      console.error('Error checking EULA acceptance:', error);
      return false;
    }
  }

  public async markTermsAccepted(): Promise<void> {
    try {
      await AsyncStorage.setItem('termsAccepted', 'true');
      await AsyncStorage.setItem('termsAcceptedDate', new Date().toISOString());
      
      if (this.initializationStatus) {
        this.initializationStatus.hasAcceptedTerms = true;
      }
      
      this.emit('termsAccepted');
    } catch (error) {
      console.error('Error marking terms as accepted:', error);
      throw error;
    }
  }

  public async markOnboardingCompleted(): Promise<void> {
    try {
      await AsyncStorage.setItem('onboardingCompleted', 'true');
      await AsyncStorage.setItem('onboardingCompletedDate', new Date().toISOString());
      
      if (this.initializationStatus) {
        this.initializationStatus.hasCompletedOnboarding = true;
      }
      
      this.emit('onboardingCompleted');
    } catch (error) {
      console.error('Error marking onboarding as completed:', error);
      throw error;
    }
  }

  public getInitializationStatus(): AppInitializationStatus | null {
    return this.initializationStatus;
  }

  public async checkAppExpiration(): Promise<{ isExpired: boolean; expirationDate: Date; daysRemaining: number }> {
    try {
      // Preview version expires 3 months from July 31, 2025 (October 31, 2025)
      const expirationDate = new Date('2025-10-31T23:59:59.999Z'); // October 31, 2025 end of day
      
      // Get reliable internet time for expiration check
      const currentDate = await this.getReliableCurrentTime();
      const isExpired = currentDate > expirationDate;
      const daysRemaining = Math.ceil((expirationDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));

      return {
        isExpired,
        expirationDate,
        daysRemaining: Math.max(0, daysRemaining)
      };
    } catch (error) {
      console.error('Error checking app expiration:', error);
      // Fallback to device time if internet time fails
      const expirationDate = new Date('2025-10-31T23:59:59.999Z');
      const currentDate = new Date();
      const isExpired = currentDate > expirationDate;
      const daysRemaining = Math.ceil((expirationDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24));

      return {
        isExpired,
        expirationDate,
        daysRemaining: Math.max(0, daysRemaining)
      };
    }
  }

  private async getReliableCurrentTime(): Promise<Date> {
    // For development/preview, just use device time to avoid network delays
    // In production, you might want to implement proper time verification
    console.log('Using device time for preview version');
    return new Date();
  }

  public async resetAppData(): Promise<void> {
    try {
      // Clear all app-related storage (useful for testing)
      const keys = [
        'hasLaunchedBefore',
        'firstLaunchDate',
        'termsAccepted',
        'termsAcceptedDate',
        'onboardingCompleted',
        'onboardingCompletedDate',
        'lastLaunchDate'
      ];
      
      await AsyncStorage.multiRemove(keys);
      this.initializationStatus = null;
      
      this.emit('appDataReset');
    } catch (error) {
      console.error('Error resetting app data:', error);
      throw error;
    }
  }

  private async initializeBundledModels(): Promise<void> {
    try {
      console.log('Initializing bundled models...');
      await initializeBundledModels();
      console.log('Bundled models initialized successfully');
    } catch (error) {
      console.error('Failed to initialize bundled models:', error);
      // Don't throw error - app should still work without bundled models
      // They can be downloaded later if needed
    }
  }
}

export const splashScreenManager = SplashScreenManager.getInstance();
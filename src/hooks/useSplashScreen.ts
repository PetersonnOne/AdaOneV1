import { useState, useEffect } from 'react';
import { splashScreenManager, AppInitializationStatus } from '../services/SplashScreenManager';

export interface UseSplashScreenReturn {
  isLoading: boolean;
  showSplash: boolean;
  showEULA: boolean;
  initializationStatus: AppInitializationStatus | null;
  appExpiration: {
    isExpired: boolean;
    expirationDate: Date;
    daysRemaining: number;
  } | null;
  error: string | null;
  hideSplash: () => void;
  acceptEULA: () => void;
}

export const useSplashScreen = (): UseSplashScreenReturn => {
  const [isLoading, setIsLoading] = useState(true);
  const [showSplash, setShowSplash] = useState(true);
  const [showEULA, setShowEULA] = useState(false);
  const [initializationStatus, setInitializationStatus] = useState<AppInitializationStatus | null>(null);
  const [appExpiration, setAppExpiration] = useState<{
    isExpired: boolean;
    expirationDate: Date;
    daysRemaining: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Initialize app and get status
      const status = await splashScreenManager.initializeApp();
      setInitializationStatus(status);

      // Check app expiration
      const expiration = await splashScreenManager.checkAppExpiration();
      setAppExpiration(expiration);

      // If app is expired, we might want to handle this differently
      if (expiration.isExpired) {
        console.warn('App has expired');
        return; // Don't proceed if expired
      }

      // Check if EULA has been accepted
      const eulaAccepted = await splashScreenManager.hasAcceptedEULA();
      if (!eulaAccepted) {
        setShowEULA(true);
      }

    } catch (err) {
      console.error('Failed to initialize app:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize app');
    } finally {
      setIsLoading(false);
    }
  };

  const hideSplash = () => {
    setShowSplash(false);
  };

  const acceptEULA = async () => {
    try {
      await splashScreenManager.markEULAAccepted();
      setShowEULA(false);
    } catch (error) {
      console.error('Failed to accept EULA:', error);
      setError('Failed to accept terms');
    }
  };

  // Set up event listeners
  useEffect(() => {
    const handleInitializationComplete = (status: AppInitializationStatus) => {
      setInitializationStatus(status);
    };

    const handleTermsAccepted = () => {
      // Update status when terms are accepted
      const currentStatus = splashScreenManager.getInitializationStatus();
      if (currentStatus) {
        setInitializationStatus({ ...currentStatus, hasAcceptedTerms: true });
      }
    };

    const handleOnboardingCompleted = () => {
      // Update status when onboarding is completed
      const currentStatus = splashScreenManager.getInitializationStatus();
      if (currentStatus) {
        setInitializationStatus({ ...currentStatus, hasCompletedOnboarding: true });
      }
    };

    splashScreenManager.on('initializationComplete', handleInitializationComplete);
    splashScreenManager.on('termsAccepted', handleTermsAccepted);
    splashScreenManager.on('onboardingCompleted', handleOnboardingCompleted);

    return () => {
      splashScreenManager.off('initializationComplete', handleInitializationComplete);
      splashScreenManager.off('termsAccepted', handleTermsAccepted);
      splashScreenManager.off('onboardingCompleted', handleOnboardingCompleted);
    };
  }, []);

  return {
    isLoading,
    showSplash,
    showEULA,
    initializationStatus,
    appExpiration,
    error,
    hideSplash,
    acceptEULA
  };
};
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import { SplashScreen } from './src/screens/SplashScreen';
import { useSplashScreen } from './src/hooks/useSplashScreen';
import { AppExpirationScreen } from './src/screens/AppExpirationScreen';
import { EULAModal } from './src/screens/EULAModal';
import { ErrorBoundary } from './src/components/ErrorBoundary';

export default function App() {
  const { 
    isLoading, 
    showSplash, 
    showEULA,
    initializationStatus, 
    appExpiration, 
    error, 
    hideSplash,
    acceptEULA
  } = useSplashScreen();

  // Show splash screen while loading or if explicitly showing splash
  if (isLoading || showSplash) {
    return <SplashScreen onFinish={hideSplash} />;
  }

  // Show error screen if initialization failed
  if (error) {
    return (
      <ErrorBoundary>
        <AppNavigator />
      </ErrorBoundary>
    );
  }

  // Show expiration screen if app has expired
  if (appExpiration?.isExpired) {
    return <AppExpirationScreen expiration={appExpiration} />;
  }

  // Show main app
  return (
    <ErrorBoundary>
      <AppNavigator />
      <EULAModal visible={showEULA} onAccept={acceptEULA} />
      <StatusBar style="auto" />
    </ErrorBoundary>
  );
}

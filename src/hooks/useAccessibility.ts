import { useState, useEffect, useCallback, useRef } from 'react';
import { AccessibilityInfo } from 'react-native';
import { accessibilityService, AccessibilitySettings, AccessibilityAnnouncement } from '../services/AccessibilityService';

export interface UseAccessibilityOptions {
  autoLoadSettings?: boolean;
  enableAnnouncements?: boolean;
}

export interface UseAccessibilityReturn {
  // Settings
  settings: AccessibilitySettings | null;
  isLoading: boolean;
  error: string | null;
  
  // System state
  isScreenReaderEnabled: boolean;
  isReduceMotionEnabled: boolean;
  isHighContrastEnabled: boolean;
  isBoldTextEnabled: boolean;
  
  // Settings management
  updateSettings: (settings: Partial<AccessibilitySettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  
  // Announcements
  announce: (message: string, priority?: 'low' | 'medium' | 'high') => Promise<void>;
  announceError: (message: string) => Promise<void>;
  announceSuccess: (message: string) => Promise<void>;
  
  // Focus management
  setFocus: (elementRef: React.RefObject<any>) => void;
  announceForAccessibility: (message: string) => void;
  
  // Styling helpers
  getScaledSize: (baseSize: number) => number;
  getScaledSpacing: (baseSpacing: number) => number;
  getMinimumTouchTarget: () => { width: number; height: number };
  
  // Voice control
  registerVoiceCommand: (command: string, action: () => void) => void;
  unregisterVoiceCommand: (command: string) => void;
  
  // Validation
  validateComponent: (component: any) => { isValid: boolean; warnings: string[]; errors: string[] };
}

export const useAccessibility = (options: UseAccessibilityOptions = {}): UseAccessibilityReturn => {
  const { autoLoadSettings = true, enableAnnouncements = true } = options;

  // State
  const [settings, setSettings] = useState<AccessibilitySettings | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // System state
  const [isScreenReaderEnabled, setIsScreenReaderEnabled] = useState(false);
  const [isReduceMotionEnabled, setIsReduceMotionEnabled] = useState(false);
  const [isHighContrastEnabled, setIsHighContrastEnabled] = useState(false);
  const [isBoldTextEnabled, setIsBoldTextEnabled] = useState(false);

  // Refs for cleanup
  const voiceCommandsRef = useRef<Map<string, () => void>>(new Map());

  // Load settings on mount
  useEffect(() => {
    if (autoLoadSettings) {
      refreshSettings();
    }
    const cleanupListeners = setupSystemListeners();

    return () => {
      cleanupListeners();
      cleanupVoiceCommands();
    };
  }, [autoLoadSettings, refreshSettings, setupSystemListeners, cleanupVoiceCommands]);

  // Load system accessibility state
  const loadSystemAccessibilityState = useCallback(async () => {
    try {
      const [screenReader, reduceMotion, boldText] = await Promise.all([
        accessibilityService.isScreenReaderEnabled(),
        accessibilityService.isReduceMotionEnabled(),
        accessibilityService.isBoldTextEnabled(),
      ]);

      setIsScreenReaderEnabled(screenReader);
      setIsReduceMotionEnabled(reduceMotion);
      setIsBoldTextEnabled(boldText);
    } catch (err) {
      console.error('Failed to load system accessibility state:', err);
    }
  }, []);

  // Setup system listeners
  const setupSystemListeners = useCallback(() => {
    const handleScreenReaderChange = (enabled: boolean) => {
      setIsScreenReaderEnabled(enabled);
    };

    const handleReduceMotionChange = (enabled: boolean) => {
      setIsReduceMotionEnabled(enabled);
    };

    const handleBoldTextChange = (enabled: boolean) => {
      setIsBoldTextEnabled(enabled);
    };

    AccessibilityInfo.addEventListener('screenReaderChanged', handleScreenReaderChange);
    AccessibilityInfo.addEventListener('reduceMotionChanged', handleReduceMotionChange);
    AccessibilityInfo.addEventListener('boldTextChanged', handleBoldTextChange);

    return () => {
      AccessibilityInfo.removeEventListener('screenReaderChanged', handleScreenReaderChange);
      AccessibilityInfo.removeEventListener('reduceMotionChanged', handleReduceMotionChange);
      AccessibilityInfo.removeEventListener('boldTextChanged', handleBoldTextChange);
    };
  }, []);

  const cleanupSystemListeners = useCallback(() => {
    // Cleanup is handled in the return function of setupSystemListeners
  }, []);

  const cleanupVoiceCommands = useCallback(() => {
    voiceCommandsRef.current.forEach((_, command) => {
      accessibilityService.unregisterVoiceCommand(command);
    });
    voiceCommandsRef.current.clear();
  }, []);

  // Settings management
  const refreshSettings = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      const [currentSettings, screenReader, reduceMotion, boldText] = await Promise.all([
        accessibilityService.getSettings(),
        accessibilityService.isScreenReaderEnabled(),
        accessibilityService.isReduceMotionEnabled(),
        accessibilityService.isBoldTextEnabled(),
      ]);
      setSettings(currentSettings);
      setIsHighContrastEnabled(currentSettings.highContrastMode);
      setIsScreenReaderEnabled(screenReader);
      setIsReduceMotionEnabled(reduceMotion);
      setIsBoldTextEnabled(boldText);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load accessibility settings';
      setError(errorMessage);
      console.error('Failed to refresh accessibility settings:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (newSettings: Partial<AccessibilitySettings>): Promise<void> => {
    try {
      await accessibilityService.updateSettings(newSettings);
      const updatedSettings = await accessibilityService.getSettings();
      setSettings(updatedSettings);
      
      // Update local state for high contrast
      if (newSettings.highContrastMode !== undefined) {
        setIsHighContrastEnabled(newSettings.highContrastMode);
      }

      if (enableAnnouncements && updatedSettings.announceMessages) {
        await announce('Settings updated', 'low');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update accessibility settings';
      setError(errorMessage);
      console.error('Failed to update accessibility settings:', err);
      throw err;
    }
  }, [enableAnnouncements]);

  const resetSettings = useCallback(async (): Promise<void> => {
    try {
      await accessibilityService.resetToDefaults();
      await refreshSettings();
      
      if (enableAnnouncements) {
        await announce('Settings reset to defaults', 'medium');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to reset accessibility settings';
      setError(errorMessage);
      console.error('Failed to reset accessibility settings:', err);
      throw err;
    }
  }, [refreshSettings, enableAnnouncements]);

  // Announcements
  const announce = useCallback(async (
    message: string, 
    priority: 'low' | 'medium' | 'high' = 'medium'
  ): Promise<void> => {
    if (!enableAnnouncements) {
      return;
    }

    try {
      await accessibilityService.announceMessage(message, priority);
    } catch (err) {
      console.error('Failed to announce message:', err);
    }
  }, [enableAnnouncements]);

  const announceError = useCallback(async (message: string): Promise<void> => {
    if (settings?.announceErrors && settings?.announceMessages) {
      await announce(`Error: ${message}`, 'high');
    }
  }, [announce, settings]);

  const announceSuccess = useCallback(async (message: string): Promise<void> => {
    await announce(`Success: ${message}`, 'medium');
  }, [announce]);

  // Focus management
  const setFocus = useCallback((elementRef: React.RefObject<any>): void => {
    if (elementRef.current) {
      accessibilityService.setAccessibilityFocus(elementRef);
    }
  }, []);

  const announceForAccessibility = useCallback((message: string): void => {
    accessibilityService.announceForAccessibility(message);
  }, []);

  // Styling helpers
  const getScaledSize = useCallback((baseSize: number): number => {
    return accessibilityService.getScaledSize(baseSize);
  }, []);

  const getScaledSpacing = useCallback((baseSpacing: number): number => {
    return accessibilityService.getScaledSpacing(baseSpacing);
  }, []);

  const getMinimumTouchTarget = useCallback((): { width: number; height: number } => {
    return accessibilityService.getMinimumTouchTarget();
  }, []);

  // Voice control
  const registerVoiceCommand = useCallback((command: string, action: () => void): void => {
    accessibilityService.registerVoiceCommand(command, action);
    voiceCommandsRef.current.set(command, action);
  }, []);

  const unregisterVoiceCommand = useCallback((command: string): void => {
    accessibilityService.unregisterVoiceCommand(command);
    voiceCommandsRef.current.delete(command);
  }, []);

  // Validation
  const validateComponent = useCallback((component: any) => {
    const result = accessibilityService.validateAccessibility(component);
    return {
      isValid: result.isValid,
      warnings: result.warnings,
      errors: result.errors,
    };
  }, []);

  return {
    // Settings
    settings,
    isLoading,
    error,
    
    // System state
    isScreenReaderEnabled,
    isReduceMotionEnabled,
    isHighContrastEnabled,
    isBoldTextEnabled,
    
    // Settings management
    updateSettings,
    resetSettings,
    refreshSettings,
    
    // Announcements
    announce,
    announceError,
    announceSuccess,
    
    // Focus management
    setFocus,
    announceForAccessibility,
    
    // Styling helpers
    getScaledSize,
    getScaledSpacing,
    getMinimumTouchTarget,
    
    // Voice control
    registerVoiceCommand,
    unregisterVoiceCommand,
    
    // Validation
    validateComponent,
  };
};
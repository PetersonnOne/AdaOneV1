import { AccessibilityInfo, Dimensions } from 'react-native';
import { storageService } from './StorageService';

export interface AccessibilitySettings {
  // Screen reader settings
  screenReaderEnabled: boolean;
  announceMessages: boolean;
  announceTyping: boolean;
  announceErrors: boolean;
  
  // Visual settings
  highContrastMode: boolean;
  textSize: 'small' | 'medium' | 'large' | 'extra-large';
  boldText: boolean;
  reducedMotion: boolean;
  
  // Motor accessibility
  largerTouchTargets: boolean;
  gestureAlternatives: boolean;
  longPressDelay: number; // in milliseconds
  
  // Voice control
  voiceControlEnabled: boolean;
  voiceCommands: Record<string, string>;
  
  // Focus management
  focusRingVisible: boolean;
  skipToContentEnabled: boolean;
  
  // Audio feedback
  soundFeedback: boolean;
  hapticFeedback: boolean;
}

export interface AccessibilityAnnouncement {
  message: string;
  priority: 'low' | 'medium' | 'high';
  interrupt?: boolean;
}

export interface AccessibilityService {
  // Settings management
  getSettings(): Promise<AccessibilitySettings>;
  updateSettings(settings: Partial<AccessibilitySettings>): Promise<void>;
  resetToDefaults(): Promise<void>;
  
  // System accessibility detection
  isScreenReaderEnabled(): Promise<boolean>;
  isReduceMotionEnabled(): Promise<boolean>;
  isHighContrastEnabled(): Promise<boolean>;
  isBoldTextEnabled(): Promise<boolean>;
  
  // Announcements
  announce(announcement: AccessibilityAnnouncement): Promise<void>;
  announceMessage(message: string, priority?: 'low' | 'medium' | 'high'): Promise<void>;
  
  // Focus management
  setAccessibilityFocus(elementRef: any): void;
  announceForAccessibility(message: string): void;
  
  // Text scaling
  getScaledSize(baseSize: number): number;
  getScaledSpacing(baseSpacing: number): number;
  
  // Touch target sizing
  getMinimumTouchTarget(): { width: number; height: number };
  
  // Voice control
  registerVoiceCommand(command: string, action: () => void): void;
  unregisterVoiceCommand(command: string): void;
  
  // Validation
  validateAccessibility(component: any): AccessibilityValidationResult;
}

export interface AccessibilityValidationResult {
  isValid: boolean;
  warnings: string[];
  errors: string[];
  suggestions: string[];
}

class AccessibilityServiceImpl implements AccessibilityService {
  private readonly SETTINGS_KEY = 'accessibility_settings';
  private settings: AccessibilitySettings;
  private voiceCommands: Map<string, () => void> = new Map();
  private announcementQueue: AccessibilityAnnouncement[] = [];
  private isProcessingAnnouncements = false;

  constructor() {
    this.settings = this.getDefaultSettings();
    this.loadSettings();
    this.setupSystemListeners();
  }

  private getDefaultSettings(): AccessibilitySettings {
    return {
      // Screen reader settings
      screenReaderEnabled: false,
      announceMessages: true,
      announceTyping: true,
      announceErrors: true,
      
      // Visual settings
      highContrastMode: false,
      textSize: 'medium',
      boldText: false,
      reducedMotion: false,
      
      // Motor accessibility
      largerTouchTargets: false,
      gestureAlternatives: true,
      longPressDelay: 500,
      
      // Voice control
      voiceControlEnabled: false,
      voiceCommands: {
        'send message': 'SEND_MESSAGE',
        'new conversation': 'NEW_CONVERSATION',
        'go back': 'GO_BACK',
        'open settings': 'OPEN_SETTINGS',
        'clear conversation': 'CLEAR_CONVERSATION',
      },
      
      // Focus management
      focusRingVisible: true,
      skipToContentEnabled: true,
      
      // Audio feedback
      soundFeedback: false,
      hapticFeedback: true,
    };
  }

  private async setupSystemListeners(): Promise<void> {
    try {
      // Listen for system accessibility changes
      AccessibilityInfo.addEventListener('screenReaderChanged', this.handleScreenReaderChange);
      AccessibilityInfo.addEventListener('reduceMotionChanged', this.handleReduceMotionChange);
      AccessibilityInfo.addEventListener('boldTextChanged', this.handleBoldTextChange);
      
      // Initial system state check
      const screenReaderEnabled = await AccessibilityInfo.isScreenReaderEnabled();
      const reduceMotionEnabled = await AccessibilityInfo.isReduceMotionEnabled();
      const boldTextEnabled = await AccessibilityInfo.isBoldTextEnabled();
      
      await this.updateSettings({
        screenReaderEnabled,
        reducedMotion: reduceMotionEnabled,
        boldText: boldTextEnabled,
      });
    } catch (error) {
      console.error('Failed to setup accessibility listeners:', error);
    }
  }

  private handleScreenReaderChange = async (enabled: boolean) => {
    await this.updateSettings({ screenReaderEnabled: enabled });
    if (enabled) {
      await this.announceMessage('Screen reader enabled', 'medium');
    }
  };

  private handleReduceMotionChange = async (enabled: boolean) => {
    await this.updateSettings({ reducedMotion: enabled });
  };

  private handleBoldTextChange = async (enabled: boolean) => {
    await this.updateSettings({ boldText: enabled });
  };

  // Settings management
  async getSettings(): Promise<AccessibilitySettings> {
    return { ...this.settings };
  }

  async updateSettings(newSettings: Partial<AccessibilitySettings>): Promise<void> {
    this.settings = { ...this.settings, ...newSettings };
    await this.saveSettings();
  }

  async resetToDefaults(): Promise<void> {
    this.settings = this.getDefaultSettings();
    await this.saveSettings();
  }

  private async loadSettings(): Promise<void> {
    try {
      const savedSettings = await storageService.loadSettings();
      const accessibilitySettings = (savedSettings as any)?.[this.SETTINGS_KEY];
      
      if (accessibilitySettings) {
        this.settings = { ...this.settings, ...accessibilitySettings };
      }
    } catch (error) {
      console.error('Failed to load accessibility settings:', error);
    }
  }

  private async saveSettings(): Promise<void> {
    try {
      const currentSettings = await storageService.loadSettings() || {};
      (currentSettings as any)[this.SETTINGS_KEY] = this.settings;
      await storageService.saveSettings(currentSettings);
    } catch (error) {
      console.error('Failed to save accessibility settings:', error);
    }
  }

  // System accessibility detection
  async isScreenReaderEnabled(): Promise<boolean> {
    try {
      return await AccessibilityInfo.isScreenReaderEnabled();
    } catch (error) {
      console.error('Failed to check screen reader status:', error);
      return false;
    }
  }

  async isReduceMotionEnabled(): Promise<boolean> {
    try {
      return await AccessibilityInfo.isReduceMotionEnabled();
    } catch (error) {
      console.error('Failed to check reduce motion status:', error);
      return false;
    }
  }

  async isHighContrastEnabled(): Promise<boolean> {
    // React Native doesn't have built-in high contrast detection
    // We'll use our own setting
    return this.settings.highContrastMode;
  }

  async isBoldTextEnabled(): Promise<boolean> {
    try {
      return await AccessibilityInfo.isBoldTextEnabled();
    } catch (error) {
      console.error('Failed to check bold text status:', error);
      return false;
    }
  }

  // Announcements
  async announce(announcement: AccessibilityAnnouncement): Promise<void> {
    if (!this.settings.screenReaderEnabled) {
      return;
    }

    this.announcementQueue.push(announcement);
    
    if (!this.isProcessingAnnouncements) {
      await this.processAnnouncementQueue();
    }
  }

  async announceMessage(message: string, priority: 'low' | 'medium' | 'high' = 'medium'): Promise<void> {
    await this.announce({ message, priority });
  }

  private async processAnnouncementQueue(): Promise<void> {
    this.isProcessingAnnouncements = true;

    while (this.announcementQueue.length > 0) {
      // Sort by priority (high -> medium -> low)
      this.announcementQueue.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });

      const announcement = this.announcementQueue.shift()!;
      
      try {
        AccessibilityInfo.announceForAccessibility(announcement.message);
        
        // Wait a bit between announcements to avoid overwhelming the user
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        console.error('Failed to announce message:', error);
      }
    }

    this.isProcessingAnnouncements = false;
  }

  // Focus management
  setAccessibilityFocus(elementRef: any): void {
    if (elementRef && elementRef.current) {
      AccessibilityInfo.setAccessibilityFocus(elementRef.current);
    }
  }

  announceForAccessibility(message: string): void {
    AccessibilityInfo.announceForAccessibility(message);
  }

  // Text scaling
  getScaledSize(baseSize: number): number {
    const scalingFactors = {
      small: 0.85,
      medium: 1.0,
      large: 1.15,
      'extra-large': 1.3,
    };

    return baseSize * scalingFactors[this.settings.textSize];
  }

  getScaledSpacing(baseSpacing: number): number {
    // Spacing scales less aggressively than text
    const scalingFactors = {
      small: 0.9,
      medium: 1.0,
      large: 1.1,
      'extra-large': 1.2,
    };

    return baseSpacing * scalingFactors[this.settings.textSize];
  }

  // Touch target sizing
  getMinimumTouchTarget(): { width: number; height: number } {
    const baseSize = 44; // iOS HIG minimum
    const androidSize = 48; // Android minimum
    const minSize = Math.max(baseSize, androidSize);

    if (this.settings.largerTouchTargets) {
      return {
        width: minSize * 1.2,
        height: minSize * 1.2,
      };
    }

    return {
      width: minSize,
      height: minSize,
    };
  }

  // Voice control
  registerVoiceCommand(command: string, action: () => void): void {
    this.voiceCommands.set(command.toLowerCase(), action);
  }

  unregisterVoiceCommand(command: string): void {
    this.voiceCommands.delete(command.toLowerCase());
  }

  // Validation
  validateAccessibility(component: any): AccessibilityValidationResult {
    const warnings: string[] = [];
    const errors: string[] = [];
    const suggestions: string[] = [];

    // Check for accessibility label
    if (!component.accessibilityLabel && !component.accessibilityLabelledBy) {
      errors.push('Component missing accessibility label');
    }

    // Check for accessibility role
    if (!component.accessibilityRole) {
      warnings.push('Component missing accessibility role');
    }

    // Check touch target size
    if (component.style && (component.style.width < 44 || component.style.height < 44)) {
      warnings.push('Touch target may be too small (minimum 44x44)');
    }

    // Check color contrast (simplified check)
    if (component.style && component.style.color && component.style.backgroundColor) {
      // This would need a proper contrast ratio calculation
      suggestions.push('Verify color contrast meets WCAG guidelines');
    }

    // Check for keyboard navigation support
    if (component.onPress && !component.accessible) {
      warnings.push('Interactive component should be accessible');
    }

    return {
      isValid: errors.length === 0,
      warnings,
      errors,
      suggestions,
    };
  }

  // Cleanup
  destroy(): void {
    AccessibilityInfo.removeEventListener('screenReaderChanged', this.handleScreenReaderChange);
    AccessibilityInfo.removeEventListener('reduceMotionChanged', this.handleReduceMotionChange);
    AccessibilityInfo.removeEventListener('boldTextChanged', this.handleBoldTextChange);
    this.voiceCommands.clear();
    this.announcementQueue = [];
  }
}

export const accessibilityService: AccessibilityService = new AccessibilityServiceImpl();
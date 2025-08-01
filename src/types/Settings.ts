// Application settings and configuration types
export interface AppSettings {
  inference: InferenceSettings;
  ui: UISettings;
  accessibility: AccessibilitySettings;
  performance: PerformanceSettings;
  privacy: PrivacySettings;
  backgroundProcessing: BackgroundProcessingSettings;
}

export interface InferenceSettings {
  temperature: number; // 0.1-1.0
  topP: number; // 0.1-1.0
  topK: number; // 1-100
  maxTokens: number; // 1-512
  defaultModel: string; // model ID
  contextWindow: number; // minimum 10 messages
}

export interface UISettings {
  theme: 'light' | 'dark' | 'auto';
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  animations: boolean;
  soundEffects: boolean;
  hapticFeedback: boolean;
}

export interface AccessibilitySettings {
  screenReader: boolean;
  highContrast: boolean;
  largeText: boolean;
  voiceControl: boolean;
  reducedMotion: boolean;
  colorBlindFriendly: boolean;
}

export interface PerformanceSettings {
  batteryOptimization: boolean;
  memoryOptimization: boolean;
  backgroundProcessing: boolean;
  performanceMonitoring: boolean;
  autoOptimization: boolean;
  lowPowerMode: boolean;
}

export interface PrivacySettings {
  dataCollection: boolean;
  crashReporting: boolean;
  analyticsEnabled: boolean;
  conversationBackup: boolean;
  autoDeleteOldConversations: boolean;
  retentionDays: number;
}

export interface BackgroundProcessingSettings {
  enabled: boolean;
  notificationsEnabled: boolean;
  batteryThreshold: number; // Don't process below this battery level
  wifiOnly: boolean;
  maxProcessingTime: number; // in minutes
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

// Default settings
export const DEFAULT_SETTINGS: AppSettings = {
  inference: {
    temperature: 0.7,
    topP: 0.9,
    topK: 40,
    maxTokens: 256,
    defaultModel: 'gemma-2b',
    contextWindow: 10,
  },
  ui: {
    theme: 'auto',
    fontSize: 'medium',
    animations: true,
    soundEffects: false,
    hapticFeedback: true,
  },
  accessibility: {
    screenReader: false,
    highContrast: false,
    largeText: false,
    voiceControl: false,
    reducedMotion: false,
    colorBlindFriendly: false,
  },
  performance: {
    batteryOptimization: true,
    memoryOptimization: true,
    backgroundProcessing: true,
    performanceMonitoring: true,
    autoOptimization: true,
    lowPowerMode: false,
  },
  privacy: {
    dataCollection: false,
    crashReporting: true,
    analyticsEnabled: false,
    conversationBackup: true,
    autoDeleteOldConversations: false,
    retentionDays: 30,
  },
  backgroundProcessing: {
    enabled: true,
    notificationsEnabled: true,
    batteryThreshold: 20,
    wifiOnly: false,
    maxProcessingTime: 10,
  },
};

// Settings validation functions
export const validateInferenceSettings = (settings: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (typeof settings.temperature !== 'number' || settings.temperature < 0.1 || settings.temperature > 1.0) {
    errors.push('Temperature must be between 0.1 and 1.0');
  }

  if (typeof settings.topP !== 'number' || settings.topP < 0.1 || settings.topP > 1.0) {
    errors.push('TopP must be between 0.1 and 1.0');
  }

  if (typeof settings.topK !== 'number' || settings.topK < 1 || settings.topK > 100) {
    errors.push('TopK must be between 1 and 100');
  }

  if (typeof settings.maxTokens !== 'number' || settings.maxTokens < 1 || settings.maxTokens > 512) {
    errors.push('MaxTokens must be between 1 and 512');
  }

  if (typeof settings.contextWindow !== 'number' || settings.contextWindow < 10) {
    errors.push('Context window must be at least 10 messages');
  }

  if (settings.temperature > 0.8) {
    warnings.push('High temperature may produce less coherent responses');
  }

  if (settings.maxTokens > 400) {
    warnings.push('High token count may impact performance');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

export const validateAppSettings = (settings: any): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate inference settings
  if (settings.inference) {
    const inferenceValidation = validateInferenceSettings(settings.inference);
    errors.push(...inferenceValidation.errors);
    warnings.push(...inferenceValidation.warnings);
  } else {
    errors.push('Inference settings are required');
  }

  // Validate UI settings
  if (settings.ui) {
    if (!['light', 'dark', 'auto'].includes(settings.ui.theme)) {
      errors.push('Theme must be light, dark, or auto');
    }
    if (!['small', 'medium', 'large', 'extra-large'].includes(settings.ui.fontSize)) {
      errors.push('Font size must be small, medium, large, or extra-large');
    }
  }

  // Validate background processing settings
  if (settings.backgroundProcessing) {
    if (typeof settings.backgroundProcessing.batteryThreshold !== 'number' || 
        settings.backgroundProcessing.batteryThreshold < 5 || 
        settings.backgroundProcessing.batteryThreshold > 50) {
      errors.push('Battery threshold must be between 5% and 50%');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

// Helper functions
export const mergeSettings = (current: AppSettings, updates: Partial<AppSettings>): AppSettings => {
  return {
    inference: { ...current.inference, ...updates.inference },
    ui: { ...current.ui, ...updates.ui },
    accessibility: { ...current.accessibility, ...updates.accessibility },
    performance: { ...current.performance, ...updates.performance },
    privacy: { ...current.privacy, ...updates.privacy },
    backgroundProcessing: { ...current.backgroundProcessing, ...updates.backgroundProcessing },
  };
};

export const resetToDefaults = (): AppSettings => {
  return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
};
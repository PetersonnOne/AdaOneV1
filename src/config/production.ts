export const ProductionConfig = {
  // App Information
  app: {
    name: 'Ada One',
    version: '1.0.0-preview',
    buildNumber: '1',
    bundleId: 'com.everydaygate.adaone',
    displayName: 'Ada One - EveryDay LM™',
    description: 'Asset-on Device AI Assistant Platform',
    website: 'https://www.everydaygate.com',
    supportEmail: 'support@everydaygate.com',
    privacyEmail: 'privacy@everydaygate.com',
    legalEmail: 'legal@everydaygate.com'
  },

  // Preview Configuration
  preview: {
    enabled: true,
    expirationDate: '2025-10-31T23:59:59.999Z',
    warningDays: 7, // Show warning 7 days before expiration
    gracePeriodDays: 0 // No grace period for preview
  },

  // Feature Flags
  features: {
    // Core Features
    personas: {
      enabled: true,
      customPersonas: true,
      adaPersona: true,
      maxCustomPersonas: 10
    },
    
    // ExperienceAI Features
    experienceAI: {
      enabled: true,
      cameraAnalysis: true,
      ocrAnalysis: true,
      objectDetection: true,
      sceneUnderstanding: true,
      tutorialMode: true,
      audioFeedback: true,
      hapticFeedback: true
    },

    // Collaboration Features
    collaboration: {
      enabled: true,
      peerToPeer: true,
      qrCodeSharing: true,
      linkSharing: true,
      fileSharing: true,
      teacherStudentTools: true,
      classroomManagement: true,
      maxParticipants: 25
    },

    // Privacy Features
    privacy: {
      enabled: true,
      granularControls: true,
      dataRetention: true,
      consentManagement: true,
      complianceReporting: true,
      dataExport: true,
      dataDeletion: true
    },

    // Performance Features
    performance: {
      cameraOptimization: true,
      collaborationOptimization: true,
      gpuAcceleration: true,
      adaptiveProcessing: true,
      batteryOptimization: true,
      memoryManagement: true
    }
  },

  // Performance Limits
  performance: {
    // Camera Processing
    camera: {
      maxFrameRate: 30,
      maxConcurrentAnalysis: 4,
      maxMemoryUsage: 512, // MB
      batteryThreshold: 15, // %
      thermalThrottling: true
    },

    // Collaboration
    collaboration: {
      maxConnections: 10,
      maxFileSize: 100 * 1024 * 1024, // 100MB
      maxConcurrentTransfers: 5,
      connectionTimeout: 30000, // 30 seconds
      transferTimeout: 300000 // 5 minutes
    },

    // Chat
    chat: {
      maxMessages: 1000,
      maxMessageLength: 2000,
      responseTimeout: 30000, // 30 seconds
      maxContextLength: 4000
    }
  },

  // Security Configuration
  security: {
    encryption: {
      defaultLevel: 'enhanced',
      allowBasic: false,
      forceMaximum: false
    },
    
    privacy: {
      defaultDataRetention: 365, // days
      minDataRetention: 30, // days
      maxDataRetention: 1095, // 3 years
      anonymizeByDefault: true,
      shareWithThirdParties: false
    },

    // Time verification for app expiration
    timeVerification: {
      enabled: true,
      providers: [
        'https://worldtimeapi.org/api/timezone/Etc/UTC',
        'https://timeapi.io/api/Time/current/zone?timeZone=UTC',
        'http://worldclockapi.com/api/json/utc/now'
      ],
      timeout: 5000,
      fallbackToDeviceTime: true
    }
  },

  // Analytics Configuration
  analytics: {
    enabled: false, // Disabled by default for privacy
    crashReporting: false,
    performanceMonitoring: true, // Local only
    usageTracking: false,
    
    // Local analytics only
    local: {
      personaUsage: true,
      featureUsage: true,
      performanceMetrics: true,
      errorTracking: true
    }
  },

  // Development/Debug Settings
  debug: {
    enabled: __DEV__,
    showPerformanceOverlay: __DEV__,
    enableLogging: __DEV__,
    logLevel: __DEV__ ? 'debug' : 'error',
    showMemoryUsage: __DEV__,
    enableTestMode: __DEV__
  },

  // API Configuration (for future use)
  api: {
    baseUrl: 'https://api.everydaygate.com',
    timeout: 10000,
    retryAttempts: 3,
    retryDelay: 1000
  },

  // Storage Configuration
  storage: {
    maxStorageSize: 1024 * 1024 * 1024, // 1GB
    cleanupThreshold: 0.9, // Clean up when 90% full
    backupEnabled: true,
    encryptionEnabled: true
  },

  // Accessibility
  accessibility: {
    enabled: true,
    screenReader: true,
    highContrast: true,
    largeText: true,
    voiceControl: true,
    hapticFeedback: true
  },

  // Localization
  localization: {
    defaultLanguage: 'en',
    supportedLanguages: ['en'],
    rtlSupport: false,
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h'
  },

  // Legal
  legal: {
    termsVersion: '1.0',
    privacyVersion: '1.0',
    eulaVersion: '1.0',
    lastUpdated: '2025-07-31',
    jurisdiction: 'United States',
    copyrightYear: '2025',
    copyrightHolder: 'EveryDayGate.com'
  }
};

// Environment-specific overrides
export const getConfig = () => {
  const config = { ...ProductionConfig };
  
  // Development overrides
  if (__DEV__) {
    config.preview.expirationDate = '2026-07-31T23:59:59.999Z'; // Extended for development
    config.debug.enabled = true;
    config.analytics.enabled = false; // Never enable analytics in development
  }

  return config;
};

export default getConfig();
import '@testing-library/jest-native/extend-expect';

// Keep a reference to the original timer functions
const originalSetTimeout = global.setTimeout;
const originalClearTimeout = global.clearTimeout;
const originalSetInterval = global.setInterval;
const originalClearInterval = global.clearInterval;

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  // Suppress console output in tests to reduce noise
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  debug: jest.fn(),
};

// Global test utilities
global.fetch = jest.fn().mockResolvedValue({
  ok: true,
  status: 200,
  json: jest.fn().mockResolvedValue({}),
  text: jest.fn().mockResolvedValue(''),
});

// Mock timers to avoid recursion and execute immediately.
global.setTimeout = jest.fn().mockImplementation((callback, delay) => {
  return originalSetTimeout(callback, 0); // Execute immediately in tests
});
global.clearTimeout = jest.fn().mockImplementation(id => originalClearTimeout(id));
global.setInterval = jest.fn().mockImplementation((callback, delay) => {
  return originalSetInterval(callback, 0); // Execute immediately in tests
});
global.clearInterval = jest.fn().mockImplementation(id => originalClearInterval(id));

// Mock localStorage for web compatibility
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
    length: 0,
    key: jest.fn(),
  },
  writable: true,
});

// Mock performance API
Object.defineProperty(global, 'performance', {
  value: {
    now: jest.fn().mockReturnValue(Date.now()),
    mark: jest.fn(),
    measure: jest.fn(),
    getEntriesByName: jest.fn().mockReturnValue([]),
    getEntriesByType: jest.fn().mockReturnValue([]),
  },
  writable: true,
});

// Mock URL and URLSearchParams for web compatibility
global.URL = class URL {
  constructor(url: string) {
    this.href = url;
    this.origin = 'https://example.com';
    this.protocol = 'https:';
    this.host = 'example.com';
    this.pathname = '/';
    this.search = '';
    this.hash = '';
  }
  href: string;
  origin: string;
  protocol: string;
  host: string;
  pathname: string;
  search: string;
  hash: string;
};

global.URLSearchParams = class URLSearchParams {
  constructor() {}
  get = jest.fn();
  set = jest.fn();
  append = jest.fn();
  delete = jest.fn();
  has = jest.fn();
  toString = jest.fn().mockReturnValue('');
};

// Mock React Native modules that aren't available in test environment
jest.mock('react-native/Libraries/EventEmitter/NativeEventEmitter');

// Mock our custom native modules
jest.mock('./native/GemmaModule', () => ({
  __esModule: true,
  default: {
    loadModel: jest.fn().mockResolvedValue({
      success: true,
      modelId: 'gemma-3n-test',
      loadTimeMs: 1500,
      message: 'Model loaded successfully'
    }),
    unloadModel: jest.fn().mockResolvedValue({
      success: true,
      message: 'Model unloaded successfully'
    }),
    setPerformanceMode: jest.fn().mockResolvedValue({
      success: true,
      message: 'Performance mode set'
    }),
    inferText: jest.fn().mockResolvedValue({
      text: 'Hello! How can I help you today?',
      tokens: ['Hello!', 'How', 'can', 'I', 'help', 'you', 'today?'],
      responseTimeMs: 500,
      tokensPerSecond: 14,
      persona: 'Ada',
      modelId: 'gemma-3n-test'
    }),
    inferImage: jest.fn().mockResolvedValue({
      text: 'I can see this image contains various elements.',
      responseTimeMs: 800,
      persona: 'Ada',
      imageAnalysis: {
        objects: [],
        text: [],
        scene: { description: 'Test scene', confidence: 0.9 }
      }
    }),
    inferMultimodal: jest.fn().mockResolvedValue({
      text: 'Multimodal analysis complete.',
      responseTimeMs: 1200,
      persona: 'Ada'
    }),
    startAudioStream: jest.fn().mockResolvedValue({
      success: true,
      sampleRate: 16000,
      message: 'Audio stream started'
    }),
    stopAudioStream: jest.fn().mockResolvedValue({
      success: true,
      message: 'Audio stream stopped'
    }),
    activatePersona: jest.fn().mockResolvedValue({
      success: true,
      personaId: 'ada-v1',
      message: 'Persona activated'
    }),
    deactivatePersona: jest.fn().mockResolvedValue({
      success: true,
      message: 'Persona deactivated'
    }),
    startCameraSession: jest.fn().mockResolvedValue({
      success: true,
      message: 'Camera session started'
    }),
    stopCameraSession: jest.fn().mockResolvedValue({
      success: true,
      message: 'Camera session stopped'
    }),
    configureGPUAcceleration: jest.fn().mockResolvedValue({
      success: true,
      message: 'GPU acceleration configured'
    }),
    getPerformanceMetrics: jest.fn().mockResolvedValue({
      frameProcessingTimeMs: 33.0,
      memoryUsageMB: 256.0,
      batteryImpactLevel: 'moderate',
      gpuUtilization: 0.4,
      cpuUtilization: 0.6,
      thermalState: 'normal'
    }),
  },
  GemmaModuleHelper: {
    loadModelWithRetry: jest.fn().mockResolvedValue({
      success: true,
      modelId: 'gemma-3n-test'
    }),
    performInferenceWithFallback: jest.fn().mockResolvedValue({
      text: 'Fallback response',
      tokens: ['Fallback', 'response'],
      responseTimeMs: 100,
      tokensPerSecond: 20,
      persona: 'Ada',
      modelId: 'fallback'
    }),
    isModelSupported: jest.fn().mockResolvedValue(true),
    addEventListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
    removeAllEventListeners: jest.fn(),
  },
  GemmaModuleEventEmitter: {
    addListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
    removeAllListeners: jest.fn(),
  },
}));

// Mock GemmaNative (legacy module)
jest.mock('./native/GemmaNative', () => ({
  __esModule: true,
  default: {
    loadModel: jest.fn().mockResolvedValue({ success: true }),
    generateText: jest.fn().mockResolvedValue({ text: 'Generated text' }),
    startAudioStream: jest.fn().mockResolvedValue({ success: true }),
    stopAudioStream: jest.fn().mockResolvedValue({ success: true }),
  },
}));

// Mock common services
jest.mock('./services/StorageService', () => ({
  __esModule: true,
  default: {
    initialize: jest.fn().mockResolvedValue(undefined),
    store: jest.fn().mockResolvedValue(undefined),
    retrieve: jest.fn().mockResolvedValue(null),
    remove: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
    exists: jest.fn().mockResolvedValue(false),
    getSize: jest.fn().mockResolvedValue(0),
  },
  StorageServiceImpl: jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue(undefined),
    store: jest.fn().mockResolvedValue(undefined),
    retrieve: jest.fn().mockResolvedValue(null),
    remove: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
    exists: jest.fn().mockResolvedValue(false),
    getSize: jest.fn().mockResolvedValue(0),
  })),
}));

jest.mock('./services/PersonaManager', () => ({
  __esModule: true,
  PersonaManager: {
    getInstance: jest.fn(() => ({
      initialize: jest.fn().mockResolvedValue(undefined),
      getPersona: jest.fn().mockResolvedValue({
        id: 'ada-v1',
        name: 'Ada',
        description: 'Test persona'
      }),
      createCustomPersona: jest.fn().mockResolvedValue({
        id: 'custom-1',
        name: 'Custom',
        description: 'Custom persona'
      }),
      updatePersona: jest.fn().mockResolvedValue(undefined),
      deletePersona: jest.fn().mockResolvedValue(undefined),
      getAvailablePersonas: jest.fn().mockResolvedValue([]),
      setActivePersona: jest.fn().mockResolvedValue(undefined),
      getActivePersona: jest.fn().mockResolvedValue(null),
      validatePersonaConfig: jest.fn(() => ({ isValid: true, errors: [], warnings: [] })),
      trackPersonaUsage: jest.fn().mockResolvedValue(undefined),
      getPersonaAnalytics: jest.fn().mockResolvedValue({}),
      getUsageStatistics: jest.fn().mockResolvedValue({}),
    })),
  },
}));

jest.mock('./services/GemmaService', () => ({
  __esModule: true,
  default: {
    initialize: jest.fn().mockResolvedValue(undefined),
    generateText: jest.fn().mockResolvedValue('Generated text'),
    isModelLoaded: jest.fn().mockReturnValue(false),
    loadModel: jest.fn().mockResolvedValue(undefined),
    unloadModel: jest.fn().mockResolvedValue(undefined),
  },
}));

jest.mock('./utils/gemmaInitializer', () => ({
  gemmaInitializer: {
    initialize: jest.fn().mockResolvedValue({
      success: true,
      loadTimeMs: 1500,
      message: 'Model loaded successfully'
    }),
    getStatus: jest.fn().mockReturnValue({
      isModelLoaded: false,
      modelId: null
    }),
  },
}));

// Mock hooks
jest.mock('./hooks/useCollaborationOptimization', () => ({
  useCollaborationOptimization: jest.fn().mockReturnValue({
    isOptimized: false,
    optimize: jest.fn(),
    getMetrics: jest.fn().mockReturnValue({}),
  }),
}));

jest.mock('./hooks/usePrivacyControls', () => ({
  usePrivacyControls: jest.fn().mockReturnValue({
    privacySettings: {},
    updatePrivacySetting: jest.fn(),
    exportData: jest.fn(),
    deleteData: jest.fn(),
  }),
}));

jest.mock('./hooks/useCameraOptimization', () => ({
  useCameraOptimization: jest.fn().mockReturnValue({
    isOptimized: false,
    optimize: jest.fn(),
    getPerformanceMetrics: jest.fn().mockReturnValue({}),
  }),
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  getAllKeys: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
}));

// Mock expo-file-system
jest.mock('expo-file-system', () => ({
  documentDirectory: '/mock/documents/',
  cacheDirectory: '/mock/cache/',
  bundleDirectory: '/mock/bundle/',
  exists: jest.fn().mockResolvedValue(true),
  getInfoAsync: jest.fn().mockResolvedValue({
    exists: true,
    isDirectory: false,
    size: 1024,
    modificationTime: Date.now(),
    uri: '/mock/file.txt'
  }),
  readAsStringAsync: jest.fn().mockResolvedValue('mock file content'),
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  deleteAsync: jest.fn().mockResolvedValue(undefined),
  moveAsync: jest.fn().mockResolvedValue(undefined),
  copyAsync: jest.fn().mockResolvedValue(undefined),
  makeDirectoryAsync: jest.fn().mockResolvedValue(undefined),
  readDirectoryAsync: jest.fn().mockResolvedValue(['file1.txt', 'file2.txt']),
  downloadAsync: jest.fn().mockResolvedValue({ uri: '/mock/downloaded.txt' }),
  createDownloadResumable: jest.fn().mockReturnValue({
    downloadAsync: jest.fn().mockResolvedValue({ uri: '/mock/downloaded.txt' }),
    pauseAsync: jest.fn(),
    resumeAsync: jest.fn(),
  }),
  // Legacy methods for backward compatibility
  mkdir: jest.fn().mockResolvedValue(undefined),
  readDir: jest.fn().mockResolvedValue(['file1.txt', 'file2.txt']),
  readFile: jest.fn().mockResolvedValue('mock file content'),
  writeFile: jest.fn().mockResolvedValue(undefined),
  unlink: jest.fn().mockResolvedValue(undefined),
  stat: jest.fn().mockResolvedValue({
    isFile: () => true,
    isDirectory: () => false,
    size: 1024,
    mtime: new Date(),
  }),
}));

// Mock Expo modules
jest.mock('expo-status-bar', () => ({
  StatusBar: 'StatusBar',
}));

// Mock expo-linear-gradient
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: 'LinearGradient',
}));

// Mock expo-camera
jest.mock('expo-camera', () => ({
  Camera: {
    Constants: {
      Type: {
        back: 'back',
        front: 'front',
      },
      FlashMode: {
        on: 'on',
        off: 'off',
        auto: 'auto',
      },
    },
    requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    requestMicrophonePermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  },
}));

// Mock expo-av
jest.mock('expo-av', () => ({
  Audio: {
    requestPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
    setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
    Recording: jest.fn().mockImplementation(() => ({
      prepareToRecordAsync: jest.fn().mockResolvedValue(undefined),
      startAsync: jest.fn().mockResolvedValue(undefined),
      stopAndUnloadAsync: jest.fn().mockResolvedValue({ uri: '/mock/recording.m4a' }),
      getStatusAsync: jest.fn().mockResolvedValue({ isRecording: false }),
    })),
  },
  Video: 'Video',
}));

// Mock expo-speech
jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(),
  pause: jest.fn(),
  resume: jest.fn(),
  getAvailableVoicesAsync: jest.fn().mockResolvedValue([]),
  isSpeakingAsync: jest.fn().mockResolvedValue(false),
}));

// Mock expo-haptics
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: {
    Light: 'light',
    Medium: 'medium',
    Heavy: 'heavy',
  },
  NotificationFeedbackType: {
    Success: 'success',
    Warning: 'warning',
    Error: 'error',
  },
}));

// Mock expo-sharing
jest.mock('expo-sharing', () => ({
  shareAsync: jest.fn().mockResolvedValue(undefined),
  isAvailableAsync: jest.fn().mockResolvedValue(true),
}));

// Mock expo-sensors
jest.mock('expo-sensors', () => ({
  Accelerometer: {
    addListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
    removeAllListeners: jest.fn(),
    setUpdateInterval: jest.fn(),
  },
  Gyroscope: {
    addListener: jest.fn().mockReturnValue({ remove: jest.fn() }),
    removeAllListeners: jest.fn(),
    setUpdateInterval: jest.fn(),
  },
}));

// Mock navigation
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
    goBack: jest.fn(),
    dispatch: jest.fn(),
    addListener: jest.fn(),
  }),
  useRoute: () => ({
    params: {},
  }),
  NavigationContainer: ({ children }: any) => children,
}));

jest.mock('@react-navigation/stack', () => ({
  createStackNavigator: () => ({
    Navigator: ({ children }: any) => children,
    Screen: ({ children }: any) => children,
  }),
}));

jest.mock('@react-navigation/bottom-tabs', () => ({
  createBottomTabNavigator: () => ({
    Navigator: ({ children }: any) => children,
    Screen: ({ children }: any) => children,
  }),
}));

// Mock safe area context
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: any) => children,
  SafeAreaView: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialIcons', () => 'MaterialIcons');
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-vector-icons/FontAwesome', () => 'FontAwesome');
jest.mock('react-native-vector-icons/Feather', () => 'Feather');

// Mock react-native-svg
jest.mock('react-native-svg', () => ({
  Svg: 'Svg',
  Circle: 'Circle',
  Path: 'Path',
  G: 'G',
  Rect: 'Rect',
  Line: 'Line',
  Text: 'Text',
}));

// Mock react-native-gesture-handler
jest.mock('react-native-gesture-handler', () => ({
  TouchableOpacity: 'TouchableOpacity',
  TouchableHighlight: 'TouchableHighlight',
  TouchableWithoutFeedback: 'TouchableWithoutFeedback',
  ScrollView: 'ScrollView',
  FlatList: 'FlatList',
  Switch: 'Switch',
  TextInput: 'TextInput',
  State: {},
  PanGestureHandler: 'PanGestureHandler',
  TapGestureHandler: 'TapGestureHandler',
  LongPressGestureHandler: 'LongPressGestureHandler',
}));

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => ({
  default: {
    View: 'Animated.View',
    Text: 'Animated.Text',
    ScrollView: 'Animated.ScrollView',
    Value: jest.fn(() => ({
      setValue: jest.fn(),
      addListener: jest.fn(),
      removeListener: jest.fn(),
    })),
    timing: jest.fn(() => ({
      start: jest.fn(),
    })),
    spring: jest.fn(() => ({
      start: jest.fn(),
    })),
    sequence: jest.fn(),
    parallel: jest.fn(),
    loop: jest.fn(),
    decay: jest.fn(),
  },
  useSharedValue: jest.fn(() => ({ value: 0 })),
  useAnimatedStyle: jest.fn(() => ({})),
  withTiming: jest.fn((value) => value),
  withSpring: jest.fn((value) => value),
  withDelay: jest.fn((delay, animation) => animation),
  withRepeat: jest.fn((animation) => animation),
  runOnJS: jest.fn((fn) => fn),
  interpolate: jest.fn(),
}));

// Mock react-native-share
jest.mock('react-native-share', () => ({
  default: {
    open: jest.fn().mockResolvedValue(undefined),
    shareSingle: jest.fn().mockResolvedValue(undefined),
  },
}));

// Mock react-native-device-info
jest.mock('react-native-device-info', () => ({
  getModel: jest.fn().mockResolvedValue('iPhone'),
  getSystemVersion: jest.fn().mockResolvedValue('15.0'),
  getVersion: jest.fn().mockResolvedValue('1.0.0'),
  getBuildNumber: jest.fn().mockResolvedValue('1'),
  getBundleId: jest.fn().mockResolvedValue('com.example.app'),
  getDeviceId: jest.fn().mockResolvedValue('device-id'),
  getSystemName: jest.fn().mockResolvedValue('iOS'),
  isEmulator: jest.fn().mockResolvedValue(false),
  getTotalMemory: jest.fn().mockResolvedValue(4000000000),
  getUsedMemory: jest.fn().mockResolvedValue(2000000000),
  getBatteryLevel: jest.fn().mockResolvedValue(0.8),
  isLocationEnabled: jest.fn().mockResolvedValue(true),
  hasNotch: jest.fn().mockResolvedValue(false),
}));

// Mock crypto-js
jest.mock('crypto-js', () => ({
  AES: {
    encrypt: jest.fn().mockReturnValue({ toString: () => 'encrypted-data' }),
    decrypt: jest.fn().mockReturnValue({ toString: () => 'decrypted-data' }),
  },
  enc: {
    Utf8: {
      parse: jest.fn(),
      stringify: jest.fn(),
    },
  },
}));

// Mock react-native-background-job
jest.mock('react-native-background-job', () => ({
  default: {
    start: jest.fn(),
    stop: jest.fn(),
    isRunning: jest.fn().mockReturnValue(false),
  },
}));

// Mock react-native-push-notification
jest.mock('react-native-push-notification', () => ({
  configure: jest.fn(),
  requestPermissions: jest.fn(),
  localNotification: jest.fn(),
  cancelAllLocalNotifications: jest.fn(),
  setApplicationIconBadgeNumber: jest.fn(),
  default: {
    configure: jest.fn(),
    requestPermissions: jest.fn(),
    localNotification: jest.fn(),
    cancelAllLocalNotifications: jest.fn(),
    setApplicationIconBadgeNumber: jest.fn(),
  },
}));

// Note: @testing-library/react-hooks is deprecated in favor of @testing-library/react-native
// The renderHook functionality is now built into @testing-library/react-native

// Mock @react-native-community/netinfo
jest.mock('@react-native-community/netinfo', () => ({
  default: {
    fetch: jest.fn().mockResolvedValue({
      type: 'wifi',
      isConnected: true,
      isInternetReachable: true,
    }),
    addEventListener: jest.fn(() => jest.fn()),
    useNetInfo: jest.fn(() => ({
      type: 'wifi',
      isConnected: true,
      isInternetReachable: true,
    })),
  },
}));

// Mock react-native-image-picker
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
  launchCamera: jest.fn(),
  MediaType: {
    photo: 'photo',
    video: 'video',
    mixed: 'mixed',
  },
}));

// Mock react-native-document-picker
jest.mock('react-native-document-picker', () => ({
  pick: jest.fn(),
  types: {
    allFiles: 'public.data',
    images: 'public.image',
    plainText: 'public.plain-text',
    audio: 'public.audio',
    pdf: 'com.adobe.pdf',
  },
}));

// Mock react-native-permissions
jest.mock('react-native-permissions', () => ({
  check: jest.fn().mockResolvedValue('granted'),
  request: jest.fn().mockResolvedValue('granted'),
  openSettings: jest.fn().mockResolvedValue(undefined),
  PERMISSIONS: {
    IOS: {
      CAMERA: 'ios.permission.CAMERA',
      MICROPHONE: 'ios.permission.MICROPHONE',
      PHOTO_LIBRARY: 'ios.permission.PHOTO_LIBRARY',
    },
    ANDROID: {
      CAMERA: 'android.permission.CAMERA',
      RECORD_AUDIO: 'android.permission.RECORD_AUDIO',
      READ_EXTERNAL_STORAGE: 'android.permission.READ_EXTERNAL_STORAGE',
      WRITE_EXTERNAL_STORAGE: 'android.permission.WRITE_EXTERNAL_STORAGE',
    },
  },
  RESULTS: {
    UNAVAILABLE: 'unavailable',
    DENIED: 'denied',
    LIMITED: 'limited',
    GRANTED: 'granted',
    BLOCKED: 'blocked',
  },
}));

// Mock React Native components and APIs
jest.mock('react-native', () => ({
  // Core components
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  FlatList: 'FlatList',
  SectionList: 'SectionList',
  TouchableOpacity: 'TouchableOpacity',
  TouchableHighlight: 'TouchableHighlight',
  TouchableWithoutFeedback: 'TouchableWithoutFeedback',
  Pressable: 'Pressable',
  Image: 'Image',
  TextInput: 'TextInput',
  Switch: 'Switch',
  Button: 'Button',
  ActivityIndicator: 'ActivityIndicator',
  Modal: 'Modal',
  SafeAreaView: 'SafeAreaView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  RefreshControl: 'RefreshControl',
  
  // Layout components
  Dimensions: {
    get: jest.fn().mockReturnValue({ width: 375, height: 812 }),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
  
  // Platform info
  Platform: {
    OS: 'ios',
    Version: '15.0',
    select: jest.fn((obj) => obj.ios || obj.default),
  },
  
  // APIs
  Alert: {
    alert: jest.fn(),
    prompt: jest.fn(),
  },
  
  Linking: {
    openURL: jest.fn().mockResolvedValue(undefined),
    canOpenURL: jest.fn().mockResolvedValue(true),
    getInitialURL: jest.fn().mockResolvedValue(null),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
  
  Vibration: {
    vibrate: jest.fn(),
    cancel: jest.fn(),
  },
  
  AppState: {
    currentState: 'active',
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
  
  // Styling
  StyleSheet: {
    create: jest.fn((styles) => styles),
    flatten: jest.fn((style) => style),
    compose: jest.fn((style1, style2) => [style1, style2]),
  },
  
  // Animation
  Animated: {
    View: 'Animated.View',
    Text: 'Animated.Text',
    ScrollView: 'Animated.ScrollView',
    FlatList: 'Animated.FlatList',
    Image: 'Animated.Image',
    Value: jest.fn(() => ({
      setValue: jest.fn(),
      setOffset: jest.fn(),
      flattenOffset: jest.fn(),
      extractOffset: jest.fn(),
      addListener: jest.fn(() => 'listener-id'),
      removeListener: jest.fn(),
      removeAllListeners: jest.fn(),
      stopAnimation: jest.fn(),
      resetAnimation: jest.fn(),
      interpolate: jest.fn(() => 'interpolated-value'),
    })),
    ValueXY: jest.fn(() => ({
      setValue: jest.fn(),
      setOffset: jest.fn(),
      flattenOffset: jest.fn(),
      extractOffset: jest.fn(),
      x: { setValue: jest.fn(), addListener: jest.fn() },
      y: { setValue: jest.fn(), addListener: jest.fn() },
    })),
    timing: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    spring: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    decay: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    sequence: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    parallel: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    stagger: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    loop: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    delay: jest.fn(() => ({
      start: jest.fn(),
      stop: jest.fn(),
      reset: jest.fn(),
    })),
    event: jest.fn(),
    createAnimatedComponent: jest.fn((component) => component),
    Easing: {
      linear: jest.fn(),
      ease: jest.fn(),
      quad: jest.fn(),
      cubic: jest.fn(),
      poly: jest.fn(),
      sin: jest.fn(),
      circle: jest.fn(),
      exp: jest.fn(),
      elastic: jest.fn(),
      back: jest.fn(),
      bounce: jest.fn(),
      bezier: jest.fn(),
      in: jest.fn(),
      out: jest.fn(),
      inOut: jest.fn(),
    },
  },
  
  // Layout
  PixelRatio: {
    get: jest.fn(() => 2),
    getFontScale: jest.fn(() => 1),
    getPixelSizeForLayoutSize: jest.fn((size) => size * 2),
    roundToNearestPixel: jest.fn((size) => size),
  },
  
  // Native modules (empty to avoid TurboModule issues)
  NativeModules: {},
  NativeEventEmitter: jest.fn(() => ({
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    removeAllListeners: jest.fn(),
    removeSubscription: jest.fn(),
  })),
  
  // DeviceEventEmitter
  DeviceEventEmitter: {
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    removeAllListeners: jest.fn(),
    emit: jest.fn(),
  },
  
  // Keyboard
  Keyboard: {
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    removeListener: jest.fn(),
    removeAllListeners: jest.fn(),
    dismiss: jest.fn(),
  },
  
  // AccessibilityInfo
  AccessibilityInfo: {
    isScreenReaderEnabled: jest.fn().mockResolvedValue(false),
    isReduceMotionEnabled: jest.fn().mockResolvedValue(false),
    isBoldTextEnabled: jest.fn().mockResolvedValue(false),
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    removeEventListener: jest.fn(),
    announceForAccessibility: jest.fn(),
    setAccessibilityFocus: jest.fn(),
  },
  
  // StatusBar
  StatusBar: {
    setBarStyle: jest.fn(),
    setBackgroundColor: jest.fn(),
    setHidden: jest.fn(),
    setTranslucent: jest.fn(),
  },
  
  // PanResponder
  PanResponder: {
    create: jest.fn(() => ({
      panHandlers: {},
    })),
  },
  
  // InteractionManager
  InteractionManager: {
    runAfterInteractions: jest.fn((callback) => {
      callback();
      return { cancel: jest.fn() };
    }),
    createInteractionHandle: jest.fn(() => 1),
    clearInteractionHandle: jest.fn(),
  },
  
  // BackHandler
  BackHandler: {
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    removeEventListener: jest.fn(),
    exitApp: jest.fn(),
  },
  
  // PermissionsAndroid
  PermissionsAndroid: {
    request: jest.fn().mockResolvedValue('granted'),
    check: jest.fn().mockResolvedValue(true),
    requestMultiple: jest.fn().mockResolvedValue({}),
    PERMISSIONS: {},
    RESULTS: {
      GRANTED: 'granted',
      DENIED: 'denied',
      NEVER_ASK_AGAIN: 'never_ask_again',
    },
  },
  
  // Share
  Share: {
    share: jest.fn().mockResolvedValue({ action: 'sharedAction' }),
  },
  
  // ActionSheetIOS
  ActionSheetIOS: {
    showActionSheetWithOptions: jest.fn(),
    showShareActionSheetWithOptions: jest.fn(),
  },
  
  // CameraRoll
  CameraRoll: {
    save: jest.fn().mockResolvedValue('saved'),
    getPhotos: jest.fn().mockResolvedValue({ edges: [] }),
  },
  
  // Settings
  Settings: {
    get: jest.fn(),
    set: jest.fn(),
    watchKeys: jest.fn(() => ({ remove: jest.fn() })),
    clearWatch: jest.fn(),
  },
}));

// Mock react-native-fs
jest.mock('react-native-fs', () => ({
  mkdir: jest.fn(),
  moveFile: jest.fn(),
  copyFile: jest.fn(),
  pathForBundle: jest.fn(),
  pathForGroup: jest.fn(),
  getFSInfo: jest.fn(),
  getAllExternalFilesDirs: jest.fn(),
  unlink: jest.fn(),
  exists: jest.fn(),
  stopDownload: jest.fn(),
  resumeDownload: jest.fn(),
  isResumable: jest.fn(),
  stopUpload: jest.fn(),
  completeHandlerIOS: jest.fn(),
  readDir: jest.fn(),
  read: jest.fn(),
  readFile: jest.fn(),
  readFileAssets: jest.fn(),
  hash: jest.fn(),
  copyFileAssets: jest.fn(),
  copyFileAssetsIOS: jest.fn(),
  copyAssetsVideoIOS: jest.fn(),
  writeFile: jest.fn(),
  appendFile: jest.fn(),
  write: jest.fn(),
  downloadFile: jest.fn(),
  uploadFiles: jest.fn(),
  touch: jest.fn(),
  MainBundlePath: '',
  CachesDirectoryPath: '',
  DocumentDirectoryPath: '',
  ExternalDirectoryPath: '',
  ExternalStorageDirectoryPath: '',
  TemporaryDirectoryPath: '',
  LibraryDirectoryPath: '',
  PicturesDirectoryPath: '',
}));
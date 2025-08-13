import { GemmaWrapper } from '../GemmaWrapper';
import { NativeModules } from 'react-native';

// Mock the native module
jest.mock('react-native', () => ({
  NativeModules: {
    GemmaModule: {
      loadModel: jest.fn(),
      unloadModel: jest.fn(),
      setPerformanceMode: jest.fn(),
      inferText: jest.fn(),
      inferImage: jest.fn(),
      inferMultimodal: jest.fn(),
      startAudioStream: jest.fn(),
      stopAudioStream: jest.fn(),
      activatePersona: jest.fn(),
      deactivatePersona: jest.fn(),
      startCameraSession: jest.fn(),
      stopCameraSession: jest.fn(),
      getPerformanceMetrics: jest.fn(),
    }
  },
  NativeEventEmitter: jest.fn(() => ({
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    removeAllListeners: jest.fn(),
  })),
  Platform: {
    OS: 'ios'
  }
}));

// Mock the GemmaModule
jest.mock('../../native/GemmaModule', () => ({
  __esModule: true,
  default: {
    loadModel: jest.fn(),
    unloadModel: jest.fn(),
    setPerformanceMode: jest.fn(),
    inferText: jest.fn(),
    inferImage: jest.fn(),
    inferMultimodal: jest.fn(),
    startAudioStream: jest.fn(),
    stopAudioStream: jest.fn(),
    activatePersona: jest.fn(),
    deactivatePersona: jest.fn(),
    startCameraSession: jest.fn(),
    stopCameraSession: jest.fn(),
    getPerformanceMetrics: jest.fn(),
  },
  GemmaModuleHelper: {
    loadModelWithRetry: jest.fn(),
    performInferenceWithFallback: jest.fn(),
    isModelSupported: jest.fn(),
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
    removeAllEventListeners: jest.fn(),
  }
}));

describe('GemmaWrapper', () => {
  let gemmaWrapper: GemmaWrapper;
  let mockGemmaModule: any;
  let mockGemmaModuleHelper: any;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Get fresh instance
    gemmaWrapper = GemmaWrapper.getInstance();
    
    // Get mock references
    mockGemmaModule = require('../../native/GemmaModule').default;
    mockGemmaModuleHelper = require('../../native/GemmaModule').GemmaModuleHelper;
  });

  afterEach(() => {
    gemmaWrapper.destroy();
  });

  describe('Model Management', () => {
    it('should load model successfully', async () => {
      const mockResult = {
        success: true,
        modelId: 'gemma-3n-test',
        loadTimeMs: 1500,
        message: 'Model loaded successfully'
      };

      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue(mockResult);

      const result = await gemmaWrapper.loadModel('models/test.task', {
        modelId: 'gemma-3n-test'
      });

      expect(mockGemmaModuleHelper.loadModelWithRetry).toHaveBeenCalledWith(
        'models/test.task',
        { modelId: 'gemma-3n-test' },
        3
      );
      expect(result).toEqual(mockResult);
      expect(gemmaWrapper.getState().isModelLoaded).toBe(true);
      expect(gemmaWrapper.getState().currentModelId).toBe('gemma-3n-test');
    });

    it('should throw error when loading model twice', async () => {
      // First load
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');

      // Second load should throw
      await expect(gemmaWrapper.loadModel('models/test.task')).rejects.toThrow(
        'Model is already loaded'
      );
    });

    it('should unload model successfully', async () => {
      // Load model first
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');

      // Unload model
      const mockUnloadResult = { success: true, message: 'Model unloaded' };
      mockGemmaModule.unloadModel.mockResolvedValue(mockUnloadResult);

      const result = await gemmaWrapper.unloadModel();

      expect(mockGemmaModule.unloadModel).toHaveBeenCalled();
      expect(result).toEqual(mockUnloadResult);
      expect(gemmaWrapper.getState().isModelLoaded).toBe(false);
      expect(gemmaWrapper.getState().currentModelId).toBe(null);
    });

    it('should throw error when unloading without loaded model', async () => {
      await expect(gemmaWrapper.unloadModel()).rejects.toThrow(
        'No model is currently loaded'
      );
    });
  });

  describe('Text Inference', () => {
    beforeEach(async () => {
      // Load model for inference tests
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');
    });

    it('should perform text inference successfully', async () => {
      const mockRequest = {
        text: 'Hello Ada',
        persona: 'Ada',
        stream: false
      };

      const mockResult = {
        text: 'Hello! How can I help you today?',
        tokens: ['Hello!', 'How', 'can', 'I', 'help', 'you', 'today?'],
        responseTimeMs: 500,
        tokensPerSecond: 14,
        persona: 'Ada',
        modelId: 'gemma-3n-test',
        metadata: {
          temperature: 0.7,
          maxTokens: 512,
          topP: 0.9,
          topK: 40
        }
      };

      mockGemmaModuleHelper.performInferenceWithFallback.mockResolvedValue(mockResult);

      const result = await gemmaWrapper.inferText(mockRequest);

      expect(mockGemmaModuleHelper.performInferenceWithFallback).toHaveBeenCalledWith(mockRequest);
      expect(result).toEqual(mockResult);
    });

    it('should throw error when inferring without loaded model', async () => {
      // Unload model
      mockGemmaModule.unloadModel.mockResolvedValue({ success: true });
      await gemmaWrapper.unloadModel();

      await expect(gemmaWrapper.inferText({
        text: 'Hello',
        persona: 'Ada'
      })).rejects.toThrow('Model must be loaded before inference');
    });
  });

  describe('Image Inference', () => {
    beforeEach(async () => {
      // Load model for inference tests
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');
    });

    it('should perform image inference successfully', async () => {
      const mockRequest = {
        base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
        textPrompt: 'What do you see?',
        persona: 'Ada'
      };

      const mockResult = {
        text: 'I can see a small red pixel in this image.',
        responseTimeMs: 800,
        persona: 'Ada',
        imageAnalysis: {
          objects: [],
          text: [],
          scene: { description: 'Simple image', confidence: 0.9 },
          dimensions: { width: 1, height: 1 }
        },
        modalities: {
          image: {
            width: 1,
            height: 1,
            objects: [],
            text: [],
            overlayElements: []
          }
        }
      };

      mockGemmaModule.inferImage.mockResolvedValue(mockResult);

      const result = await gemmaWrapper.inferImage(mockRequest);

      expect(mockGemmaModule.inferImage).toHaveBeenCalledWith(mockRequest);
      expect(result).toEqual(mockResult);
    });
  });

  describe('Audio Streaming', () => {
    beforeEach(async () => {
      // Load model for audio tests
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');
    });

    it('should start audio stream successfully', async () => {
      const mockResult = {
        success: true,
        sampleRate: 16000,
        channels: 1,
        format: 'pcm16',
        message: 'Audio stream started'
      };

      mockGemmaModule.startAudioStream.mockResolvedValue(mockResult);

      const result = await gemmaWrapper.startAudioStream(16000);

      expect(mockGemmaModule.startAudioStream).toHaveBeenCalledWith(16000);
      expect(result).toEqual(mockResult);
      expect(gemmaWrapper.getState().isAudioStreaming).toBe(true);
    });

    it('should stop audio stream successfully', async () => {
      // Start stream first
      mockGemmaModule.startAudioStream.mockResolvedValue({
        success: true,
        message: 'Audio stream started'
      });
      await gemmaWrapper.startAudioStream();

      // Stop stream
      const mockStopResult = {
        success: true,
        message: 'Audio stream stopped'
      };
      mockGemmaModule.stopAudioStream.mockResolvedValue(mockStopResult);

      const result = await gemmaWrapper.stopAudioStream();

      expect(mockGemmaModule.stopAudioStream).toHaveBeenCalled();
      expect(result).toEqual(mockStopResult);
      expect(gemmaWrapper.getState().isAudioStreaming).toBe(false);
    });

    it('should throw error when starting audio stream twice', async () => {
      // Start stream first
      mockGemmaModule.startAudioStream.mockResolvedValue({
        success: true,
        message: 'Audio stream started'
      });
      await gemmaWrapper.startAudioStream();

      // Try to start again
      await expect(gemmaWrapper.startAudioStream()).rejects.toThrow(
        'Audio stream is already active'
      );
    });
  });

  describe('Persona Management', () => {
    beforeEach(async () => {
      // Load model for persona tests
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');
    });

    it('should activate persona successfully', async () => {
      const mockPersona = {
        id: 'ada-v1',
        name: 'Ada',
        description: 'Friendly AI assistant',
        personality: {
          confidence: 8,
          friendliness: 9,
          nurturing: 9,
          formality: 6,
          creativity: 7,
          analyticalThinking: 8
        },
        expertise: [],
        systemPrompt: 'You are Ada...',
        responseStyle: {},
        conversationSettings: {},
        isCustom: false,
        createdAt: new Date(),
        specializations: []
      };

      const mockResult = {
        success: true,
        personaId: 'ada-v1',
        personaName: 'Ada',
        message: 'Persona activated'
      };

      mockGemmaModule.activatePersona.mockResolvedValue(mockResult);

      const result = await gemmaWrapper.activatePersona(mockPersona);

      expect(mockGemmaModule.activatePersona).toHaveBeenCalledWith(mockPersona);
      expect(result).toEqual(mockResult);
      expect(gemmaWrapper.getState().activePersona).toBe('ada-v1');
    });

    it('should deactivate persona successfully', async () => {
      // Activate persona first
      const mockPersona = {
        id: 'ada-v1',
        name: 'Ada',
        description: 'Friendly AI assistant',
        personality: {
          confidence: 8,
          friendliness: 9,
          nurturing: 9,
          formality: 6,
          creativity: 7,
          analyticalThinking: 8
        },
        expertise: [],
        systemPrompt: 'You are Ada...',
        responseStyle: {},
        conversationSettings: {},
        isCustom: false,
        createdAt: new Date(),
        specializations: []
      };

      mockGemmaModule.activatePersona.mockResolvedValue({
        success: true,
        personaId: 'ada-v1'
      });
      await gemmaWrapper.activatePersona(mockPersona);

      // Deactivate persona
      const mockDeactivateResult = {
        success: true,
        message: 'Persona deactivated'
      };
      mockGemmaModule.deactivatePersona.mockResolvedValue(mockDeactivateResult);

      const result = await gemmaWrapper.deactivatePersona();

      expect(mockGemmaModule.deactivatePersona).toHaveBeenCalled();
      expect(result).toEqual(mockDeactivateResult);
      expect(gemmaWrapper.getState().activePersona).toBe(null);
    });
  });

  describe('Camera Session', () => {
    beforeEach(async () => {
      // Load model for camera tests
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task');
    });

    it('should start camera session successfully', async () => {
      const mockConfig = {
        niche: 'healthcare',
        analysisTypes: ['ocr', 'object_detection']
      };

      const mockResult = {
        success: true,
        sessionPreset: '1920x1080',
        optimizations: {
          gpuAcceleration: true,
          frameDropping: true,
          adaptiveProcessing: true
        },
        message: 'Camera session started'
      };

      mockGemmaModule.startCameraSession.mockResolvedValue(mockResult);

      const result = await gemmaWrapper.startCameraSession(mockConfig);

      expect(mockGemmaModule.startCameraSession).toHaveBeenCalledWith(mockConfig);
      expect(result).toEqual(mockResult);
      expect(gemmaWrapper.getState().isCameraActive).toBe(true);
    });

    it('should stop camera session successfully', async () => {
      // Start session first
      mockGemmaModule.startCameraSession.mockResolvedValue({
        success: true,
        message: 'Camera session started'
      });
      await gemmaWrapper.startCameraSession();

      // Stop session
      const mockStopResult = {
        success: true,
        message: 'Camera session stopped'
      };
      mockGemmaModule.stopCameraSession.mockResolvedValue(mockStopResult);

      const result = await gemmaWrapper.stopCameraSession();

      expect(mockGemmaModule.stopCameraSession).toHaveBeenCalled();
      expect(result).toEqual(mockStopResult);
      expect(gemmaWrapper.getState().isCameraActive).toBe(false);
    });
  });

  describe('Performance Metrics', () => {
    it('should get performance metrics successfully', async () => {
      const mockMetrics = {
        frameProcessingTimeMs: 33.0,
        memoryUsageMB: 256.0,
        batteryImpactLevel: 'moderate',
        gpuUtilization: 0.4,
        cpuUtilization: 0.6,
        thermalState: 'normal',
        optimizations: {
          adaptiveProcessing: true,
          frameDropping: true,
          backgroundProcessing: true
        }
      };

      mockGemmaModule.getPerformanceMetrics.mockResolvedValue(mockMetrics);

      const result = await gemmaWrapper.getPerformanceMetrics();

      expect(mockGemmaModule.getPerformanceMetrics).toHaveBeenCalled();
      expect(result).toEqual(mockMetrics);
    });
  });

  describe('Module Availability', () => {
    it('should check if module is available', async () => {
      mockGemmaModuleHelper.isModelSupported.mockResolvedValue(true);

      const result = await gemmaWrapper.isModuleAvailable();

      expect(mockGemmaModuleHelper.isModelSupported).toHaveBeenCalled();
      expect(result).toBe(true);
    });
  });

  describe('State Management', () => {
    it('should return correct initial state', () => {
      const state = gemmaWrapper.getState();

      expect(state).toEqual({
        isModelLoaded: false,
        currentModelId: null,
        activePersona: null,
        isAudioStreaming: false,
        isCameraActive: false
      });
    });

    it('should update state correctly during operations', async () => {
      // Load model
      mockGemmaModuleHelper.loadModelWithRetry.mockResolvedValue({
        success: true,
        modelId: 'gemma-3n-test'
      });
      await gemmaWrapper.loadModel('models/test.task', { modelId: 'gemma-3n-test' });

      let state = gemmaWrapper.getState();
      expect(state.isModelLoaded).toBe(true);
      expect(state.currentModelId).toBe('gemma-3n-test');

      // Start audio stream
      mockGemmaModule.startAudioStream.mockResolvedValue({
        success: true,
        message: 'Audio stream started'
      });
      await gemmaWrapper.startAudioStream();

      state = gemmaWrapper.getState();
      expect(state.isAudioStreaming).toBe(true);

      // Start camera session
      mockGemmaModule.startCameraSession.mockResolvedValue({
        success: true,
        message: 'Camera session started'
      });
      await gemmaWrapper.startCameraSession();

      state = gemmaWrapper.getState();
      expect(state.isCameraActive).toBe(true);
    });
  });
});
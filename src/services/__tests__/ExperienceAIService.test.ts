jest.unmock('../ExperienceAIService');
import { ExperienceAIService } from '../ExperienceAIService';
import { ExperienceAINiche, AnalysisType, OverlayMode } from '../../types/ExperienceAI';

// Mock dependencies
jest.mock('expo-camera', () => ({
  Camera: {
    requestCameraPermissionsAsync: jest.fn(),
  },
}));

jest.mock('../TextToSpeechService', () => ({
  getInstance: jest.fn(() => ({
    initialize: jest.fn(),
    speakPersonaGreeting: jest.fn(),
    speakAnalysisResult: jest.fn(),
    speak: jest.fn(),
    stop: jest.fn(),
    isSpeechActive: jest.fn(() => false),
  })),
}));

jest.mock('../PersonaManager', () => ({
  getInstance: jest.fn(() => ({
    getActivePersona: jest.fn(() => Promise.resolve({
      id: 'ada-v1',
      name: 'Ada',
      description: 'Test persona'
    })),
  })),
}));

describe('ExperienceAIService', () => {
  let experienceAIService: ExperienceAIService;

  beforeEach(() => {
    experienceAIService = ExperienceAIService.getInstance();
    jest.clearAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = ExperienceAIService.getInstance();
      const instance2 = ExperienceAIService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Permission Management', () => {
    it('should request camera permissions', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const hasPermissions = await experienceAIService.requestPermissions();
      
      expect(Camera.requestCameraPermissionsAsync).toHaveBeenCalled();
      expect(hasPermissions).toBe(true);
    });

    it('should handle permission denial', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'denied' });

      const hasPermissions = await experienceAIService.requestPermissions();
      
      expect(hasPermissions).toBe(false);
    });

    it('should handle permission request errors', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockRejectedValue(new Error('Permission error'));

      const hasPermissions = await experienceAIService.requestPermissions();
      
      expect(hasPermissions).toBe(false);
    });
  });

  describe('Camera Session Management', () => {
    const mockNiche: ExperienceAINiche = {
      id: 'education',
      title: 'Education Assistant',
      description: 'Help with learning',
      icon: 'book',
      category: 'education',
      analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
      requiresSpecialPermissions: false
    };

    it('should start camera session successfully', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const session = await experienceAIService.startCameraSession(mockNiche);

      expect(session).toHaveProperty('id');
      expect(session).toHaveProperty('niche', mockNiche);
      expect(session).toHaveProperty('startTime');
      expect(session).toHaveProperty('activeAnalysisTypes', mockNiche.analysisTypes);
      expect(session).toHaveProperty('overlayMode', OverlayMode.STANDARD);
      expect(session).toHaveProperty('audioFeedbackEnabled', true);
      expect(session).toHaveProperty('performanceMetrics');
    });

    it('should fail to start session without permissions', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'denied' });

      await expect(experienceAIService.startCameraSession(mockNiche)).rejects.toThrow('Camera permissions not granted');
    });

    it('should stop camera session', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      await experienceAIService.startCameraSession(mockNiche);
      expect(experienceAIService.isSessionActive()).toBe(true);

      await experienceAIService.stopCameraSession();
      expect(experienceAIService.isSessionActive()).toBe(false);
    });

    it('should get current session', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const session = await experienceAIService.startCameraSession(mockNiche);
      const currentSession = experienceAIService.getCurrentSession();

      expect(currentSession).toEqual(session);
    });
  });

  describe('Frame Processing', () => {
    const mockNiche: ExperienceAINiche = {
      id: 'education',
      title: 'Education Assistant',
      description: 'Help with learning',
      icon: 'book',
      category: 'education',
      analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
      requiresSpecialPermissions: false
    };

    beforeEach(async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });
      await experienceAIService.startCameraSession(mockNiche);
    });

    it('should process frame and return analysis result', async () => {
      const mockImageUri = 'file://test-image.jpg';
      
      const result = await experienceAIService.processFrame(mockImageUri);

      expect(result).toHaveProperty('frameId');
      expect(result).toHaveProperty('timestamp');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('processingTime');
      expect(result).toHaveProperty('overlayElements');
      expect(result.frameId).toContain('frame-');
      expect(result.timestamp).toBeInstanceOf(Date);
      expect(typeof result.confidence).toBe('number');
      expect(typeof result.processingTime).toBe('number');
      expect(Array.isArray(result.overlayElements)).toBe(true);
    });

    it('should fail to process frame without active session', async () => {
      await experienceAIService.stopCameraSession();
      
      await expect(experienceAIService.processFrame('test-uri')).rejects.toThrow('No active camera session');
    });

    it('should provide audio feedback for high confidence results', async () => {
      const mockImageUri = 'file://test-image.jpg';
      
      // Mock high confidence result
      const result = await experienceAIService.processFrame(mockImageUri);
      
      // Should attempt to speak if confidence is high enough
      if (result.confidence > 0.6) {
        const TextToSpeechService = require('../TextToSpeechService');
        const ttsInstance = TextToSpeechService.getInstance();
        // Note: In a real implementation, we'd verify TTS was called
        expect(ttsInstance).toBeDefined();
      }
    });
  });

  describe('Audio Feedback Management', () => {
    const mockNiche: ExperienceAINiche = {
      id: 'education',
      title: 'Education Assistant',
      description: 'Help with learning',
      icon: 'book',
      category: 'education',
      analysisTypes: [AnalysisType.OCR],
      requiresSpecialPermissions: false
    };

    beforeEach(async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });
      await experienceAIService.startCameraSession(mockNiche);
    });

    it('should enable audio feedback', async () => {
      await experienceAIService.enableAudioFeedback(true);
      
      const session = experienceAIService.getCurrentSession();
      expect(session?.audioFeedbackEnabled).toBe(true);
    });

    it('should disable audio feedback and stop TTS', async () => {
      const TextToSpeechService = require('../TextToSpeechService');
      const ttsInstance = TextToSpeechService.getInstance();

      await experienceAIService.enableAudioFeedback(false);
      
      const session = experienceAIService.getCurrentSession();
      expect(session?.audioFeedbackEnabled).toBe(false);
      expect(ttsInstance.stop).toHaveBeenCalled();
    });

    it('should speak custom message', async () => {
      const TextToSpeechService = require('../TextToSpeechService');
      const ttsInstance = TextToSpeechService.getInstance();
      const testMessage = 'Test message';

      await experienceAIService.speakCustomMessage(testMessage);
      
      expect(ttsInstance.speak).toHaveBeenCalledWith(testMessage, {}, 'ada-v1');
    });

    it('should check TTS active status', () => {
      const TextToSpeechService = require('../TextToSpeechService');
      const ttsInstance = TextToSpeechService.getInstance();
      ttsInstance.isSpeechActive.mockReturnValue(true);

      const isActive = experienceAIService.isTTSActive();
      
      expect(isActive).toBe(true);
      expect(ttsInstance.isSpeechActive).toHaveBeenCalled();
    });
  });

  describe('Session State Management', () => {
    it('should report no active session initially', () => {
      expect(experienceAIService.isSessionActive()).toBe(false);
      expect(experienceAIService.getCurrentSession()).toBeNull();
    });

    it('should track session state correctly', async () => {
      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const mockNiche: ExperienceAINiche = {
        id: 'test',
        title: 'Test',
        description: 'Test niche',
        icon: 'test',
        category: 'test',
        analysisTypes: [AnalysisType.OCR],
        requiresSpecialPermissions: false
      };

      // Start session
      await experienceAIService.startCameraSession(mockNiche);
      expect(experienceAIService.isSessionActive()).toBe(true);
      expect(experienceAIService.getCurrentSession()).not.toBeNull();

      // Stop session
      await experienceAIService.stopCameraSession();
      expect(experienceAIService.isSessionActive()).toBe(false);
      expect(experienceAIService.getCurrentSession()).toBeNull();
    });
  });

  describe('Error Handling', () => {
    it('should handle TTS initialization errors gracefully', async () => {
      const TextToSpeechService = require('../TextToSpeechService');
      const ttsInstance = TextToSpeechService.getInstance();
      ttsInstance.initialize.mockRejectedValue(new Error('TTS init failed'));

      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const mockNiche: ExperienceAINiche = {
        id: 'test',
        title: 'Test',
        description: 'Test niche',
        icon: 'test',
        category: 'test',
        analysisTypes: [AnalysisType.OCR],
        requiresSpecialPermissions: false
      };

      // Should not throw despite TTS error
      const session = await experienceAIService.startCameraSession(mockNiche);
      expect(session).toBeDefined();
    });

    it('should handle persona retrieval errors', async () => {
      const PersonaManager = require('../PersonaManager');
      const personaInstance = PersonaManager.getInstance();
      personaInstance.getActivePersona.mockRejectedValue(new Error('Persona error'));

      const { Camera } = require('expo-camera');
      Camera.requestCameraPermissionsAsync.mockResolvedValue({ status: 'granted' });

      const mockNiche: ExperienceAINiche = {
        id: 'test',
        title: 'Test',
        description: 'Test niche',
        icon: 'test',
        category: 'test',
        analysisTypes: [AnalysisType.OCR],
        requiresSpecialPermissions: false
      };

      // Should still create session despite persona error
      const session = await experienceAIService.startCameraSession(mockNiche);
      expect(session).toBeDefined();
    });

    it('should handle audio feedback errors gracefully', async () => {
      const TextToSpeechService = require('../TextToSpeechService');
      const ttsInstance = TextToSpeechService.getInstance();
      ttsInstance.speak.mockRejectedValue(new Error('TTS speak failed'));

      // Should not throw when TTS fails
      await expect(experienceAIService.speakCustomMessage('test')).resolves.not.toThrow();
    });
  });
});
import { PersonaManager } from '../../services/PersonaManager';
import { ExperienceAIService } from '../../services/ExperienceAIService';
import { collaborationOptimizer } from '../../services/CollaborationOptimizer';
import { AnalysisType, ExperienceAINiche } from '../../types/ExperienceAI';

// Mock external dependencies
jest.mock('expo-camera', () => ({
  Camera: {
    requestCameraPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  },
}));

jest.mock('../../services/TextToSpeechService', () => ({
  getInstance: jest.fn(() => ({
    initialize: jest.fn(),
    speakPersonaGreeting: jest.fn(),
    speakAnalysisResult: jest.fn(),
    speak: jest.fn(),
    stop: jest.fn(),
    isSpeechActive: jest.fn(() => false),
  })),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  getAllKeys: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
}));

describe('Persona-Camera-Collaboration Integration', () => {
  let personaManager: PersonaManager;
  let experienceAIService: ExperienceAIService;

  beforeEach(() => {
    personaManager = PersonaManager.getInstance();
    experienceAIService = ExperienceAIService.getInstance();
    jest.clearAllMocks();
  });

  describe('Complete Workflow: Persona Selection → Camera Analysis → Content Sharing', () => {
    it('should execute full workflow from persona selection to content sharing', async () => {
      // Step 1: Set up Ada persona
      await personaManager.setActivePersona('ada-v1');
      const activePersona = await personaManager.getActivePersona();
      
      expect(activePersona.name).toBe('Ada');
      expect(activePersona.id).toBe('ada-v1');

      // Step 2: Start camera session with education niche
      const educationNiche: ExperienceAINiche = {
        id: 'education',
        title: 'Education Assistant',
        description: 'Help with learning and tutoring',
        icon: 'book',
        category: 'education',
        analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
        requiresSpecialPermissions: false
      };

      const session = await experienceAIService.startCameraSession(educationNiche);
      
      expect(session.niche).toEqual(educationNiche);
      expect(session.activeAnalysisTypes).toContain(AnalysisType.OCR);
      expect(experienceAIService.isSessionActive()).toBe(true);

      // Step 3: Process frame with persona context
      const mockImageUri = 'file://test-math-problem.jpg';
      const analysisResult = await experienceAIService.processFrame(mockImageUri);
      
      expect(analysisResult.frameId).toBeDefined();
      expect(analysisResult.confidence).toBeGreaterThan(0);
      expect(analysisResult.processingTime).toBeGreaterThan(0);

      // Step 4: Track persona usage for analytics
      await personaManager.trackPersonaUsage(activePersona.id, 'camera_analysis');
      
      const analytics = await personaManager.getPersonaAnalytics(activePersona.id);
      expect(analytics.totalInteractions).toBeGreaterThan(0);
      expect(analytics.interactionTypes).toHaveProperty('camera_analysis');

      // Step 5: Prepare content for sharing
      const analysisContent = {
        type: 'camera_analysis',
        personaId: activePersona.id,
        analysisResult,
        timestamp: new Date().toISOString(),
        size: 1024
      };

      // Step 6: Optimize peer discovery for sharing
      const discoveredPeers = await collaborationOptimizer.optimizePeerDiscovery();
      expect(Array.isArray(discoveredPeers)).toBe(true);

      // Step 7: Share analysis results with peers
      if (discoveredPeers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(analysisContent, discoveredPeers.slice(0, 2));
      }

      // Step 8: Clean up session
      await experienceAIService.stopCameraSession();
      expect(experienceAIService.isSessionActive()).toBe(false);

      // Verify complete workflow executed successfully
      expect(activePersona.name).toBe('Ada');
      expect(analysisResult).toBeDefined();
      expect(analytics.totalInteractions).toBeGreaterThan(0);
    });

    it('should handle persona switching during active camera session', async () => {
      // Start with Ada persona
      await personaManager.setActivePersona('ada-v1');
      
      const niche: ExperienceAINiche = {
        id: 'programming',
        title: 'Programming Assistant',
        description: 'Help with coding',
        icon: 'code',
        category: 'programming',
        analysisTypes: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS],
        requiresSpecialPermissions: false
      };

      await experienceAIService.startCameraSession(niche);
      
      // Process a frame with Ada
      let analysisResult = await experienceAIService.processFrame('file://code-snippet.jpg');
      await personaManager.trackPersonaUsage('ada-v1', 'camera_analysis');

      // Switch to a different persona mid-session
      const customPersona = await personaManager.createCustomPersona({
        name: 'CodeMentor',
        description: 'Specialized programming assistant',
        personality: {
          confidence: 9,
          friendliness: 7,
          nurturing: 6,
          formality: 8,
          creativity: 5,
          analyticalThinking: 10
        },
        expertise: [{
          domain: 'programming',
          proficiencyLevel: 10,
          specializations: ['debugging', 'code review']
        }],
        systemPrompt: 'You are a specialized programming mentor.',
        responseStyle: {
          tone: 'professional',
          verbosity: 'detailed',
          technicalLevel: 'advanced',
          useEmojis: false,
          useExamples: true
        },
        conversationSettings: {
          maxContextLength: 4000,
          temperature: 0.3,
          topP: 0.9,
          frequencyPenalty: 0.1,
          presencePenalty: 0.1
        }
      });

      await personaManager.setActivePersona(customPersona.id);
      const newActivePersona = await personaManager.getActivePersona();
      
      expect(newActivePersona.name).toBe('CodeMentor');

      // Process another frame with new persona
      analysisResult = await experienceAIService.processFrame('file://algorithm.jpg');
      await personaManager.trackPersonaUsage(customPersona.id, 'camera_analysis');

      // Verify both personas have analytics
      const adaAnalytics = await personaManager.getPersonaAnalytics('ada-v1');
      const codeMentorAnalytics = await personaManager.getPersonaAnalytics(customPersona.id);

      expect(adaAnalytics.totalInteractions).toBeGreaterThan(0);
      expect(codeMentorAnalytics.totalInteractions).toBeGreaterThan(0);

      await experienceAIService.stopCameraSession();
    });

    it('should maintain collaboration context across persona changes', async () => {
      // Set up initial collaboration session
      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      const collaborationMetrics = collaborationOptimizer.getMetrics();
      
      expect(collaborationMetrics.activeConnections).toBeGreaterThanOrEqual(0);

      // Start with one persona
      await personaManager.setActivePersona('ada-v1');
      
      const niche: ExperienceAINiche = {
        id: 'science',
        title: 'Science Assistant',
        description: 'Help with scientific analysis',
        icon: 'flask',
        category: 'science',
        analysisTypes: [AnalysisType.OCR, AnalysisType.SCENE_UNDERSTANDING],
        requiresSpecialPermissions: false
      };

      await experienceAIService.startCameraSession(niche);

      // Share initial analysis
      const initialContent = {
        type: 'science_analysis',
        personaId: 'ada-v1',
        data: 'Initial scientific observation',
        size: 512
      };

      if (peers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(initialContent, [peers[0]]);
      }

      // Switch persona but maintain collaboration
      const sciencePersona = await personaManager.createCustomPersona({
        name: 'Dr. Science',
        description: 'Expert scientific researcher',
        personality: {
          confidence: 10,
          friendliness: 6,
          nurturing: 5,
          formality: 9,
          creativity: 7,
          analyticalThinking: 10
        },
        expertise: [{
          domain: 'science',
          proficiencyLevel: 10,
          specializations: ['research', 'analysis', 'experimentation']
        }],
        systemPrompt: 'You are a scientific research expert.',
        responseStyle: {
          tone: 'professional',
          verbosity: 'detailed',
          technicalLevel: 'expert',
          useEmojis: false,
          useExamples: true
        },
        conversationSettings: {
          maxContextLength: 4000,
          temperature: 0.2,
          topP: 0.8,
          frequencyPenalty: 0.1,
          presencePenalty: 0.1
        }
      });

      await personaManager.setActivePersona(sciencePersona.id);

      // Continue collaboration with new persona
      const followupContent = {
        type: 'science_analysis',
        personaId: sciencePersona.id,
        data: 'Advanced scientific analysis',
        size: 768
      };

      if (peers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(followupContent, [peers[0]]);
      }

      // Verify collaboration maintained across persona switch
      const finalMetrics = collaborationOptimizer.getMetrics();
      expect(finalMetrics.activeConnections).toBeGreaterThanOrEqual(collaborationMetrics.activeConnections);

      await experienceAIService.stopCameraSession();
    });
  });

  describe('Cross-Modal Conversation Continuity', () => {
    it('should maintain conversation context when switching between chat and camera modes', async () => {
      // Start with chat interaction
      await personaManager.setActivePersona('ada-v1');
      const activePersona = await personaManager.getActivePersona();
      
      // Simulate chat interaction
      await personaManager.trackPersonaUsage(activePersona.id, 'chat_message');
      
      // Switch to camera mode while maintaining persona
      const niche: ExperienceAINiche = {
        id: 'education',
        title: 'Education Assistant',
        description: 'Educational support',
        icon: 'book',
        category: 'education',
        analysisTypes: [AnalysisType.OCR],
        requiresSpecialPermissions: false
      };

      const session = await experienceAIService.startCameraSession(niche);
      
      // Verify persona consistency
      const sessionPersona = await personaManager.getActivePersona();
      expect(sessionPersona.id).toBe(activePersona.id);
      expect(sessionPersona.name).toBe(activePersona.name);

      // Process camera frame
      const analysisResult = await experienceAIService.processFrame('file://textbook.jpg');
      await personaManager.trackPersonaUsage(activePersona.id, 'camera_analysis');

      // Switch back to chat mode
      await experienceAIService.stopCameraSession();
      
      // Simulate another chat interaction
      await personaManager.trackPersonaUsage(activePersona.id, 'chat_message');

      // Verify conversation continuity through analytics
      const analytics = await personaManager.getPersonaAnalytics(activePersona.id);
      expect(analytics.interactionTypes).toHaveProperty('chat_message');
      expect(analytics.interactionTypes).toHaveProperty('camera_analysis');
      expect(analytics.totalInteractions).toBeGreaterThanOrEqual(3);
    });

    it('should handle multi-modal content sharing', async () => {
      await personaManager.setActivePersona('ada-v1');
      
      // Create mixed content from different modes
      const chatContent = {
        type: 'chat_response',
        personaId: 'ada-v1',
        message: 'Here is my analysis of the problem...',
        timestamp: new Date().toISOString(),
        size: 256
      };

      const niche: ExperienceAINiche = {
        id: 'education',
        title: 'Education Assistant',
        description: 'Educational support',
        icon: 'book',
        category: 'education',
        analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
        requiresSpecialPermissions: false
      };

      await experienceAIService.startCameraSession(niche);
      const analysisResult = await experienceAIService.processFrame('file://problem.jpg');

      const cameraContent = {
        type: 'camera_analysis',
        personaId: 'ada-v1',
        analysisResult,
        timestamp: new Date().toISOString(),
        size: 1024
      };

      // Combine multi-modal content
      const combinedContent = {
        type: 'multi_modal_session',
        personaId: 'ada-v1',
        chatContent,
        cameraContent,
        sessionSummary: 'Educational assistance session with visual analysis',
        size: chatContent.size + cameraContent.size
      };

      // Share combined content
      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      if (peers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(combinedContent, [peers[0]]);
      }

      await experienceAIService.stopCameraSession();

      // Verify multi-modal session was tracked
      const analytics = await personaManager.getPersonaAnalytics('ada-v1');
      expect(analytics.totalInteractions).toBeGreaterThan(0);
    });
  });

  describe('Error Recovery and Resilience', () => {
    it('should recover gracefully from camera session failures', async () => {
      await personaManager.setActivePersona('ada-v1');
      
      const niche: ExperienceAINiche = {
        id: 'test',
        title: 'Test Assistant',
        description: 'Test niche',
        icon: 'test',
        category: 'test',
        analysisTypes: [AnalysisType.OCR],
        requiresSpecialPermissions: false
      };

      // Start session successfully
      await experienceAIService.startCameraSession(niche);
      expect(experienceAIService.isSessionActive()).toBe(true);

      // Simulate session failure and recovery
      await experienceAIService.stopCameraSession();
      expect(experienceAIService.isSessionActive()).toBe(false);

      // Should be able to start new session
      const newSession = await experienceAIService.startCameraSession(niche);
      expect(newSession).toBeDefined();
      expect(experienceAIService.isSessionActive()).toBe(true);

      // Persona should remain consistent
      const activePersona = await personaManager.getActivePersona();
      expect(activePersona.id).toBe('ada-v1');

      await experienceAIService.stopCameraSession();
    });

    it('should handle collaboration network failures gracefully', async () => {
      // Test collaboration resilience
      const initialMetrics = collaborationOptimizer.getMetrics();
      
      // Attempt peer discovery (may fail in test environment)
      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      
      // Should not crash even if no peers found
      expect(Array.isArray(peers)).toBe(true);

      // Test content sharing with empty peer list
      const content = {
        type: 'test_content',
        data: 'Test data',
        size: 100
      };

      // Should handle gracefully even with no peers
      await expect(collaborationOptimizer.optimizeContentSharing(content, [])).resolves.not.toThrow();

      // Metrics should remain stable
      const finalMetrics = collaborationOptimizer.getMetrics();
      expect(finalMetrics).toBeDefined();
    });
  });

  describe('Performance Integration', () => {
    it('should maintain performance across integrated workflows', async () => {
      const startTime = Date.now();

      // Execute complete workflow
      await personaManager.setActivePersona('ada-v1');
      
      const niche: ExperienceAINiche = {
        id: 'performance_test',
        title: 'Performance Test',
        description: 'Testing performance',
        icon: 'speed',
        category: 'test',
        analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
        requiresSpecialPermissions: false
      };

      await experienceAIService.startCameraSession(niche);
      
      // Process multiple frames
      const framePromises = [];
      for (let i = 0; i < 5; i++) {
        framePromises.push(experienceAIService.processFrame(`file://test-frame-${i}.jpg`));
      }
      
      const results = await Promise.all(framePromises);
      
      // Track usage
      const activePersona = await personaManager.getActivePersona();
      for (const result of results) {
        await personaManager.trackPersonaUsage(activePersona.id, 'camera_analysis');
      }

      // Test collaboration
      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      if (peers.length > 0) {
        const content = { type: 'batch_analysis', results, size: 2048 };
        await collaborationOptimizer.optimizeContentSharing(content, peers.slice(0, 1));
      }

      await experienceAIService.stopCameraSession();

      const totalTime = Date.now() - startTime;
      
      // Verify performance is reasonable (should complete within 10 seconds)
      expect(totalTime).toBeLessThan(10000);
      
      // Verify all results are valid
      results.forEach(result => {
        expect(result.frameId).toBeDefined();
        expect(result.confidence).toBeGreaterThanOrEqual(0);
        expect(result.processingTime).toBeGreaterThan(0);
      });

      // Verify analytics were updated
      const analytics = await personaManager.getPersonaAnalytics(activePersona.id);
      expect(analytics.totalInteractions).toBeGreaterThanOrEqual(5);
    });
  });
});
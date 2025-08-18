import { collaborationOptimizer } from '../../services/CollaborationOptimizer';
import { PersonaManager } from '../../services/PersonaManager';
import { ExperienceAIService } from '../../services/ExperienceAIService';
import { privacyControlService } from '../../services/PrivacyControlService';
import { AnalysisType, ExperienceAINiche } from '../../types/ExperienceAI';

// Mock dependencies
jest.mock('expo-camera', () => ({
  Camera: { requestCameraPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })) }
}));

jest.mock('../../services/TextToSpeechService', () => ({
  getInstance: jest.fn(() => ({
    initialize: jest.fn(), speakPersonaGreeting: jest.fn(), speakAnalysisResult: jest.fn(),
    speak: jest.fn(), stop: jest.fn(), isSpeechActive: jest.fn(() => false)
  }))
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn(),
  getAllKeys: jest.fn(), multiGet: jest.fn(), multiSet: jest.fn(), multiRemove: jest.fn()
}));

describe('Teacher-Student Collaboration Integration', () => {
  let personaManager: PersonaManager;
  let experienceAIService: ExperienceAIService;

  beforeEach(() => {
    personaManager = PersonaManager.getInstance();
    experienceAIService = ExperienceAIService.getInstance();
    jest.clearAllMocks();
  });

  describe('Classroom Management Workflow', () => {
    it('should create and manage classroom session', async () => {
      const teacherId = 'teacher-001';
      const studentIds = ['student-001', 'student-002'];

      await personaManager.setActivePersona('ada-v1');
      const teacherPersona = await personaManager.getActivePersona();
      
      expect(teacherPersona.name).toBe('Ada');

      const classroomContent = {
        type: 'classroom_session',
        teacherId, studentIds,
        subject: 'Mathematics',
        personaId: teacherPersona.id,
        size: 1024
      };

      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      if (peers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(classroomContent, peers.slice(0, 2));
      }

      await personaManager.trackPersonaUsage(teacherPersona.id, 'classroom_management');
      const analytics = await personaManager.getPersonaAnalytics(teacherPersona.id);
      
      expect(analytics.totalInteractions).toBeGreaterThan(0);
      expect(analytics.interactionTypes).toHaveProperty('classroom_management');
    });

    it('should handle assignment distribution', async () => {
      await personaManager.setActivePersona('ada-v1');
      
      const assignment = {
        type: 'assignment',
        id: 'math-001',
        title: 'Algebra Practice',
        questions: ['Solve: x² + 5x + 6 = 0'],
        size: 2048
      };

      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      if (peers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(assignment, peers.slice(0, 1));
      }

      const activePersona = await personaManager.getActivePersona();
      await personaManager.trackPersonaUsage(activePersona.id, 'assignment_management');
      
      const analytics = await personaManager.getPersonaAnalytics(activePersona.id);
      expect(analytics.interactionTypes).toHaveProperty('assignment_management');
    });
  });

  describe('Interactive Learning with Camera', () => {
    it('should support collaborative learning with visual analysis', async () => {
      await personaManager.setActivePersona('ada-v1');
      
      const scienceNiche: ExperienceAINiche = {
        id: 'science_education',
        title: 'Science Education',
        description: 'Interactive science learning',
        icon: 'flask',
        category: 'education',
        analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
        requiresSpecialPermissions: false
      };

      const session = await experienceAIService.startCameraSession(scienceNiche);
      const analysis = await experienceAIService.processFrame('file://experiment.jpg');
      
      expect(analysis.frameId).toBeDefined();

      const lessonContent = {
        type: 'interactive_lesson',
        subject: 'Chemistry',
        cameraAnalysis: analysis,
        size: 3072
      };

      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      if (peers.length > 0) {
        await collaborationOptimizer.optimizeContentSharing(lessonContent, peers.slice(0, 1));
      }

      await experienceAIService.stopCameraSession();

      const activePersona = await personaManager.getActivePersona();
      await personaManager.trackPersonaUsage(activePersona.id, 'collaborative_learning');
      
      const analytics = await personaManager.getPersonaAnalytics(activePersona.id);
      expect(analytics.interactionTypes).toHaveProperty('collaborative_learning');
    });
  });

  describe('Privacy in Educational Settings', () => {
    it('should enforce privacy controls for students', async () => {
      const studentId = 'student-003';

      await privacyControlService.updatePrivacySettings(studentId, {
        dataRetentionDays: 90,
        allowAnalytics: false,
        shareWithThirdParties: false,
        encryptionLevel: 'maximum',
        anonymizeData: true,
        deleteOnRequest: true
      });

      await privacyControlService.recordConsent({
        userId: studentId,
        consentType: 'educational_use',
        granted: true,
        timestamp: new Date(),
        version: '1.0'
      });

      const settings = await privacyControlService.getPrivacySettings(studentId);
      expect(settings.encryptionLevel).toBe('maximum');
      expect(settings.shareWithThirdParties).toBe(false);

      const hasConsent = await privacyControlService.hasValidConsent(studentId, 'educational_use');
      expect(hasConsent).toBe(true);
    });

    it('should handle educational data retention', async () => {
      const educationalPolicy = {
        category: 'educational_content',
        retentionDays: 180,
        autoDelete: true,
        encryptionRequired: true
      };

      await privacyControlService.setRetentionPolicy(educationalPolicy);

      const policies = await privacyControlService.getRetentionPolicies();
      const policyExists = policies.some(p => 
        p.category === 'educational_content' && p.retentionDays === 180
      );
      
      expect(policyExists).toBe(true);
    });
  });

  describe('Performance with Large Classes', () => {
    it('should handle large classroom sessions efficiently', async () => {
      const largeClassSize = 25;
      const studentIds = Array.from({ length: largeClassSize }, (_, i) => `student-${100 + i}`);
      const startTime = Date.now();

      await personaManager.setActivePersona('ada-v1');
      
      const largeClassroom = {
        type: 'large_classroom_session',
        studentIds,
        classSize: largeClassSize,
        subject: 'Computer Science',
        size: largeClassSize * 100
      };

      const peers = await collaborationOptimizer.optimizePeerDiscovery();
      
      // Batch processing for efficiency
      const batchSize = 5;
      for (let i = 0; i < studentIds.length; i += batchSize) {
        const batch = studentIds.slice(i, i + batchSize);
        if (peers.length > 0) {
          await collaborationOptimizer.optimizeContentSharing(
            { ...largeClassroom, studentIds: batch }, 
            peers.slice(0, 1)
          );
        }
      }

      const totalTime = Date.now() - startTime;
      expect(totalTime).toBeLessThan(15000); // Should complete within 15 seconds

      const activePersona = await personaManager.getActivePersona();
      await personaManager.trackPersonaUsage(activePersona.id, 'large_classroom_management');
      
      const analytics = await personaManager.getPersonaAnalytics(activePersona.id);
      expect(analytics.interactionTypes).toHaveProperty('large_classroom_management');
    });
  });
});
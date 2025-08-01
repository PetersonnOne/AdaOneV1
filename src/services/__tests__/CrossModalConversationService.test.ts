import CrossModalConversationService from '../CrossModalConversationService';
import PersonaManager from '../PersonaManager';
import ConversationHistoryService from '../ConversationHistoryService';
import { AIPersona } from '../../types/Persona';
import { InteractionMode, TransitionTrigger, TransitionReason } from '../CrossModalConversationService';

// Mock dependencies
jest.mock('../PersonaManager');
jest.mock('../ConversationHistoryService');
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
}));
jest.mock('crypto-js', () => ({
  AES: {
    encrypt: jest.fn().mockReturnValue({ toString: () => 'encrypted-data' }),
    decrypt: jest.fn().mockReturnValue({ toString: () => '{"activeContexts":[],"transitionHistory":[]}' }),
  },
  enc: {
    Utf8: 'utf8',
  },
}));

const MockedPersonaManager = PersonaManager as jest.MockedClass<typeof PersonaManager>;
const MockedConversationHistoryService = ConversationHistoryService as jest.MockedClass<typeof ConversationHistoryService>;

describe('CrossModalConversationService', () => {
  let service: CrossModalConversationService;
  let mockPersonaManager: jest.Mocked<PersonaManager>;
  let mockConversationHistory: jest.Mocked<ConversationHistoryService>;

  const mockPersona: AIPersona = {
    id: 'ada-v1',
    name: 'Ada',
    description: 'Friendly AI assistant',
    personality: {
      confidence: 8,
      friendliness: 9,
      nurturing: 7,
      formality: 4,
      creativity: 6,
      analyticalThinking: 8,
    },
    expertise: [{
      domain: 'education',
      proficiencyLevel: 9,
      specializations: ['tutoring', 'learning strategies'],
    }],
    systemPrompt: 'You are Ada, a helpful assistant.',
    responseStyle: {
      verbosity: 'moderate',
      technicalDepth: 'intermediate',
      personalityAdaptation: 0.8,
      domainSpecialization: 0.9,
    },
    conversationSettings: {
      contextWindow: 4000,
      temperature: 0.7,
      maxTokens: 500,
      stopSequences: [],
    },
    isCustom: false,
    createdAt: new Date('2024-01-01'),
    specializations: ['education', 'tutoring'],
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockPersonaManager = {
      getInstance: jest.fn().mockReturnThis(),
      getActivePersona: jest.fn().mockResolvedValue(mockPersona),
    } as any;

    mockConversationHistory = {
      getInstance: jest.fn().mockReturnThis(),
      addMessage: jest.fn().mockResolvedValue(undefined),
      getMessages: jest.fn().mockResolvedValue([]),
    } as any;

    MockedPersonaManager.getInstance.mockReturnValue(mockPersonaManager);
    MockedConversationHistoryService.getInstance.mockReturnValue(mockConversationHistory);

    service = CrossModalConversationService.getInstance();
  });

  afterEach(async () => {
    await service.cleanup();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = CrossModalConversationService.getInstance();
      const instance2 = CrossModalConversationService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Context Preservation', () => {
    it('should preserve conversation context successfully', async () => {
      const conversationId = 'conv-1';
      const content = 'Hello, can you help me with math?';

      await service.preserveConversationContext(
        conversationId,
        InteractionMode.CHAT,
        content
      );

      const context = service.getActiveContext(conversationId);
      expect(context).toBeDefined();
      expect(context?.conversationId).toBe(conversationId);
      expect(context?.currentMode).toBe(InteractionMode.CHAT);
      expect(context?.contextHistory).toHaveLength(1);
    });

    it('should throw error when no active persona found', async () => {
      mockPersonaManager.getActivePersona.mockResolvedValue(null);

      await expect(
        service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test')
      ).rejects.toThrow('No active persona found');
    });

    it('should emit contextPreserved event', async () => {
      const eventSpy = jest.fn();
      service.on('contextPreserved', eventSpy);

      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test');

      expect(eventSpy).toHaveBeenCalled();
    });
  });

  describe('Mode Transitions', () => {
    beforeEach(async () => {
      // Setup initial context
      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'initial message');
    });

    it('should transition mode successfully', async () => {
      const transition = await service.transitionMode(
        'conv-1',
        InteractionMode.CHAT,
        InteractionMode.CAMERA,
        TransitionTrigger.MANUAL,
        TransitionReason.USER_INITIATED
      );

      expect(transition).toBeDefined();
      expect(transition.fromMode).toBe(InteractionMode.CHAT);
      expect(transition.toMode).toBe(InteractionMode.CAMERA);
      expect(transition.trigger).toBe(TransitionTrigger.MANUAL);

      const context = service.getActiveContext('conv-1');
      expect(context?.currentMode).toBe(InteractionMode.CAMERA);
    });

    it('should throw error for non-existent conversation', async () => {
      await expect(
        service.transitionMode(
          'non-existent',
          InteractionMode.CHAT,
          InteractionMode.CAMERA
        )
      ).rejects.toThrow('No active conversation context found');
    });

    it('should emit modeTransitioned event', async () => {
      const eventSpy = jest.fn();
      service.on('modeTransitioned', eventSpy);

      await service.transitionMode('conv-1', InteractionMode.CHAT, InteractionMode.CAMERA);

      expect(eventSpy).toHaveBeenCalled();
    });
  });

  describe('Cross-Modal Messages', () => {
    it('should add cross-modal message successfully', async () => {
      const message = {
        content: 'Test message',
        role: 'user' as const,
        modalityType: 'text' as const,
      };

      const result = await service.addCrossModalMessage('conv-1', message);

      expect(result).toBeDefined();
      expect(result.content).toBe('Test message');
      expect(result.modalityType).toBe('text');
      expect(result.id).toBeDefined();
      expect(result.timestamp).toBeDefined();
      expect(mockConversationHistory.addMessage).toHaveBeenCalled();
    });

    it('should get cross-modal history', async () => {
      const mockMessages = [
        {
          id: 'msg-1',
          content: 'Hello',
          role: 'user' as const,
          timestamp: new Date(),
        },
      ];
      mockConversationHistory.getMessages.mockResolvedValue(mockMessages);

      const history = await service.getCrossModalHistory('conv-1');

      expect(history).toHaveLength(1);
      expect(history[0].modalityType).toBeDefined();
    });
  });

  describe('Context Suggestions', () => {
    beforeEach(async () => {
      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'What is machine learning?');
    });

    it('should generate context suggestions', async () => {
      const suggestions = await service.generateContextSuggestions('conv-1', InteractionMode.CHAT);

      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
    });

    it('should return empty array for non-existent conversation', async () => {
      const suggestions = await service.generateContextSuggestions('non-existent', InteractionMode.CHAT);

      expect(suggestions).toEqual([]);
    });

    it('should sort suggestions by relevance', async () => {
      const suggestions = await service.generateContextSuggestions('conv-1', InteractionMode.CHAT);

      if (suggestions.length > 1) {
        for (let i = 1; i < suggestions.length; i++) {
          const prevScore = suggestions[i - 1].confidence * suggestions[i - 1].personaRelevance;
          const currScore = suggestions[i].confidence * suggestions[i].personaRelevance;
          expect(prevScore).toBeGreaterThanOrEqual(currScore);
        }
      }
    });
  });

  describe('Persona Adaptation', () => {
    beforeEach(async () => {
      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test');
    });

    it('should adapt persona for different modes', async () => {
      const context = service.getActiveContext('conv-1')!;
      const adaptation = await service.adaptPersonaForMode(
        mockPersona,
        InteractionMode.CAMERA,
        context
      );

      expect(adaptation).toBeDefined();
      expect(adaptation.traitAdjustments).toBeDefined();
      expect(adaptation.responseStyleChanges).toBeDefined();
      expect(adaptation.expertiseEmphasis).toBeDefined();
    });

    it('should provide different adaptations for different modes', async () => {
      const context = service.getActiveContext('conv-1')!;
      
      const cameraAdaptation = await service.adaptPersonaForMode(mockPersona, InteractionMode.CAMERA, context);
      const chatAdaptation = await service.adaptPersonaForMode(mockPersona, InteractionMode.CHAT, context);

      expect(cameraAdaptation.responseStyleChanges).not.toEqual(chatAdaptation.responseStyleChanges);
    });
  });

  describe('Data Management', () => {
    it('should get active context', async () => {
      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test');
      
      const context = service.getActiveContext('conv-1');
      expect(context).toBeDefined();
      expect(context?.conversationId).toBe('conv-1');
    });

    it('should return undefined for non-existent context', () => {
      const context = service.getActiveContext('non-existent');
      expect(context).toBeUndefined();
    });

    it('should get transition history', async () => {
      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test');
      await service.transitionMode('conv-1', InteractionMode.CHAT, InteractionMode.CAMERA);
      
      const history = service.getTransitionHistory();
      expect(history).toHaveLength(1);
      expect(history[0].fromMode).toBe(InteractionMode.CHAT);
      expect(history[0].toMode).toBe(InteractionMode.CAMERA);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup all data', async () => {
      await service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test');
      expect(service.getActiveContext('conv-1')).toBeDefined();

      await service.cleanup();
      
      expect(service.getActiveContext('conv-1')).toBeUndefined();
      expect(service.getTransitionHistory()).toHaveLength(0);
    });
  });

  describe('Error Handling', () => {
    it('should emit error events on context preservation failure', async () => {
      mockPersonaManager.getActivePersona.mockRejectedValue(new Error('Persona error'));
      
      const errorSpy = jest.fn();
      service.on('contextPreservationError', errorSpy);

      await expect(
        service.preserveConversationContext('conv-1', InteractionMode.CHAT, 'test')
      ).rejects.toThrow();

      expect(errorSpy).toHaveBeenCalled();
    });

    it('should emit error events on mode transition failure', async () => {
      const errorSpy = jest.fn();
      service.on('modeTransitionError', errorSpy);

      await expect(
        service.transitionMode('non-existent', InteractionMode.CHAT, InteractionMode.CAMERA)
      ).rejects.toThrow();

      expect(errorSpy).toHaveBeenCalled();
    });
  });
});
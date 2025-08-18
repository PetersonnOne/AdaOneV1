jest.unmock('../PersonaManager');

import { PersonaManager } from '../PersonaManager';
import { AIPersona, PersonalityTraits, ExpertiseDomain } from '../../types/Persona';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  getAllKeys: jest.fn(),
  multiGet: jest.fn(),
  multiSet: jest.fn(),
  multiRemove: jest.fn(),
}));

describe('PersonaManager', () => {
  let personaManager: PersonaManager;

  beforeEach(() => {
    personaManager = PersonaManager.getInstance();
    jest.clearAllMocks();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = PersonaManager.getInstance();
      const instance2 = PersonaManager.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Persona Management', () => {
    const mockPersona: AIPersona = {
      id: 'test-persona',
      name: 'Test Persona',
      description: 'A test persona',
      personality: {
        confidence: 8,
        friendliness: 9,
        nurturing: 7,
        formality: 5,
        creativity: 6,
        analyticalThinking: 8
      },
      expertise: [
        {
          domain: 'education',
          proficiencyLevel: 9,
          specializations: ['tutoring', 'learning strategies']
        }
      ],
      systemPrompt: 'You are a helpful test persona.',
      responseStyle: {
        tone: 'friendly',
        verbosity: 'balanced',
        technicalLevel: 'intermediate',
        useEmojis: false,
        useExamples: true
      },
      conversationSettings: {
        maxContextLength: 4000,
        temperature: 0.7,
        topP: 0.9,
        frequencyPenalty: 0.1,
        presencePenalty: 0.1
      },
      isCustom: true,
      createdAt: new Date(),
      specializations: ['testing', 'validation']
    };

    it('should create a custom persona', async () => {
      const createdPersona = await personaManager.createCustomPersona({
        name: mockPersona.name,
        description: mockPersona.description,
        personality: mockPersona.personality,
        expertise: mockPersona.expertise,
        systemPrompt: mockPersona.systemPrompt,
        responseStyle: mockPersona.responseStyle,
        conversationSettings: mockPersona.conversationSettings
      });

      expect(createdPersona).toMatchObject({
        name: mockPersona.name,
        description: mockPersona.description,
        isCustom: true
      });
      expect(createdPersona.id).toBeDefined();
      expect(createdPersona.createdAt).toBeInstanceOf(Date);
    });

    it('should get available personas including Ada', async () => {
      const personas = await personaManager.getAvailablePersonas();
      
      expect(Array.isArray(personas)).toBe(true);
      expect(personas.length).toBeGreaterThan(0);
      
      // Should include Ada persona
      const adaPersona = personas.find(p => p.id === 'ada-v1');
      expect(adaPersona).toBeDefined();
      expect(adaPersona?.name).toBe('Ada');
    });

    it('should get persona by id', async () => {
      const personas = await personaManager.getAvailablePersonas();
      const adaPersona = personas.find(p => p.id === 'ada-v1');
      
      if (adaPersona) {
        const retrievedPersona = await personaManager.getPersona(adaPersona.id);
        expect(retrievedPersona).toEqual(adaPersona);
      }
    });

    it('should throw error for non-existent persona', async () => {
      await expect(personaManager.getPersona('non-existent')).rejects.toThrow('Persona not found');
    });

    it('should update persona', async () => {
      const personas = await personaManager.getAvailablePersonas();
      const testPersona = personas[0];
      
      const updates = {
        description: 'Updated description',
        personality: {
          ...testPersona.personality,
          confidence: 10
        }
      };

      await personaManager.updatePersona(testPersona.id, updates);
      const updatedPersona = await personaManager.getPersona(testPersona.id);
      
      expect(updatedPersona.description).toBe(updates.description);
      expect(updatedPersona.personality.confidence).toBe(10);
    });

    it('should delete custom persona', async () => {
      const customPersona = await personaManager.createCustomPersona({
        name: 'Delete Test',
        description: 'To be deleted',
        personality: mockPersona.personality,
        expertise: mockPersona.expertise,
        systemPrompt: 'Test prompt',
        responseStyle: mockPersona.responseStyle,
        conversationSettings: mockPersona.conversationSettings
      });

      await personaManager.deletePersona(customPersona.id);
      
      await expect(personaManager.getPersona(customPersona.id)).rejects.toThrow('Persona not found');
    });

    it('should not delete built-in personas', async () => {
      await expect(personaManager.deletePersona('ada-v1')).rejects.toThrow('Cannot delete built-in persona');
    });
  });

  describe('Active Persona Management', () => {
    it('should set and get active persona', async () => {
      const personas = await personaManager.getAvailablePersonas();
      const testPersona = personas[0];

      await personaManager.setActivePersona(testPersona.id);
      const activePersona = await personaManager.getActivePersona();

      expect(activePersona).toEqual(testPersona);
    });

    it('should return Ada as default active persona', async () => {
      // Clear any active persona
      await personaManager.setActivePersona('');
      
      const activePersona = await personaManager.getActivePersona();
      expect(activePersona.id).toBe('ada-v1');
      expect(activePersona.name).toBe('Ada');
    });
  });

  describe('Persona Validation', () => {
    it('should validate persona configuration', () => {
      const validConfig = {
        name: 'Valid Persona',
        description: 'A valid persona description',
        personality: {
          confidence: 5,
          friendliness: 5,
          nurturing: 5,
          formality: 5,
          creativity: 5,
          analyticalThinking: 5
        },
        expertise: [
          {
            domain: 'education' as const,
            proficiencyLevel: 8,
            specializations: ['teaching']
          }
        ],
        systemPrompt: 'You are a helpful assistant.',
        responseStyle: {
          tone: 'friendly',
          verbosity: 'balanced',
          technicalLevel: 'intermediate',
          useEmojis: false,
          useExamples: true
        },
        conversationSettings: {
          maxContextLength: 4000,
          temperature: 0.7,
          topP: 0.9,
          frequencyPenalty: 0.1,
          presencePenalty: 0.1
        }
      };

      expect(() => personaManager.validatePersonaConfig(validConfig)).not.toThrow();
    });

    it('should reject invalid personality traits', () => {
      const invalidConfig = {
        name: 'Invalid Persona',
        description: 'Invalid personality values',
        personality: {
          confidence: 15, // Invalid: > 10
          friendliness: -1, // Invalid: < 1
          nurturing: 5,
          formality: 5,
          creativity: 5,
          analyticalThinking: 5
        },
        expertise: [],
        systemPrompt: 'Test',
        responseStyle: {
          tone: 'friendly',
          verbosity: 'balanced',
          technicalLevel: 'intermediate',
          useEmojis: false,
          useExamples: true
        },
        conversationSettings: {
          maxContextLength: 4000,
          temperature: 0.7,
          topP: 0.9,
          frequencyPenalty: 0.1,
          presencePenalty: 0.1
        }
      };

      expect(() => personaManager.validatePersonaConfig(invalidConfig)).toThrow();
    });

    it('should reject empty name or description', () => {
      const invalidConfig = {
        name: '', // Invalid: empty
        description: 'Valid description',
        personality: mockPersona.personality,
        expertise: mockPersona.expertise,
        systemPrompt: 'Test',
        responseStyle: mockPersona.responseStyle,
        conversationSettings: mockPersona.conversationSettings
      };

      expect(() => personaManager.validatePersonaConfig(invalidConfig)).toThrow();
    });
  });

  describe('Persona Analytics', () => {
    it('should track persona usage', async () => {
      const personas = await personaManager.getAvailablePersonas();
      const testPersona = personas[0];

      await personaManager.trackPersonaUsage(testPersona.id, 'chat_message');
      await personaManager.trackPersonaUsage(testPersona.id, 'camera_analysis');

      const analytics = await personaManager.getPersonaAnalytics(testPersona.id);
      
      expect(analytics.totalInteractions).toBeGreaterThanOrEqual(2);
      expect(analytics.interactionTypes).toHaveProperty('chat_message');
      expect(analytics.interactionTypes).toHaveProperty('camera_analysis');
    });

    it('should get usage statistics for all personas', async () => {
      const stats = await personaManager.getUsageStatistics();
      
      expect(stats).toHaveProperty('totalPersonas');
      expect(stats).toHaveProperty('activePersonas');
      expect(stats).toHaveProperty('customPersonas');
      expect(stats).toHaveProperty('totalInteractions');
      expect(typeof stats.totalPersonas).toBe('number');
    });
  });

  describe('Error Handling', () => {
    it('should handle storage errors gracefully', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem.mockRejectedValueOnce(new Error('Storage error'));

      // Should not throw, should return default personas
      const personas = await personaManager.getAvailablePersonas();
      expect(Array.isArray(personas)).toBe(true);
    });

    it('should handle invalid JSON in storage', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      AsyncStorage.getItem.mockResolvedValueOnce('invalid json');

      const personas = await personaManager.getAvailablePersonas();
      expect(Array.isArray(personas)).toBe(true);
    });
  });
});
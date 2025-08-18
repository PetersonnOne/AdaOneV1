import PersonaAwareCameraService, { PersonaAwareCameraUtils } from '../PersonaAwareCameraService';
import { ExperienceAIService } from '../ExperienceAIService';
import { PersonaManager } from '../PersonaManager';
import {
  AnalysisResult,
  CameraFrame,
  AnalysisType,
} from '../../types/ExperienceAI';
import {
  AIPersona,
  PersonalityTraits,
  ExpertiseDomain,
} from '../../types/Persona';

// Mock dependencies
jest.mock('../ExperienceAIService');
jest.mock('../PersonaManager');

const MockedExperienceAIService = ExperienceAIService as jest.MockedClass<typeof ExperienceAIService>;
const MockedPersonaManager = PersonaManager as jest.MockedClass<typeof PersonaManager>;

describe('PersonaAwareCameraService', () => {
  let service: PersonaAwareCameraService;
  let mockExperienceAI: jest.Mocked<ExperienceAIService>;
  let mockPersonaManager: jest.Mocked<PersonaManager>;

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
    
    mockExperienceAI = {
      getInstance: jest.fn().mockReturnThis(),
      processFrame: jest.fn().mockResolvedValue({
        frameId: 'frame-1',
        timestamp: new Date(),
        confidence: 0.9,
        processingTime: 1500,
        overlayElements: [],
      }),
    } as any;

    mockPersonaManager = {
      getInstance: jest.fn().mockReturnThis(),
      getActivePersona: jest.fn().mockResolvedValue(mockPersona),
    } as any;

    MockedExperienceAIService.getInstance.mockReturnValue(mockExperienceAI);
    MockedPersonaManager.getInstance.mockReturnValue(mockPersonaManager);

    service = PersonaAwareCameraService.getInstance();
  });

  afterEach(async () => {
    await service.cleanup();
  });

  it('should be a singleton', () => {
    const instance1 = PersonaAwareCameraService.getInstance();
    const instance2 = PersonaAwareCameraService.getInstance();
    expect(instance1).toBe(instance2);
  });

  it('should analyze frame with persona context', async () => {
    const mockFrame: CameraFrame = {
      id: 'frame-1',
      timestamp: new Date(),
      imageData: 'base64-image-data',
      width: 1920,
      height: 1080,
      format: 'jpeg',
      metadata: {
        deviceOrientation: 'portrait',
        cameraPosition: 'back',
        flashMode: 'off',
        focusMode: 'auto',
      },
    };

    const result = await service.analyzeFrameWithPersona(
      mockFrame, 
      [AnalysisType.OCR], 
      'education'
    );

    expect(result).toBeDefined();
    expect(result.personaContext).toBeDefined();
    expect(result.personaContext.activePersona).toEqual(mockPersona);
  });

  it('should throw error when no active persona', async () => {
    mockPersonaManager.getActivePersona.mockResolvedValue(null);

    const mockFrame: CameraFrame = {
      id: 'frame-1',
      timestamp: new Date(),
      imageData: 'base64-image-data',
      width: 1920,
      height: 1080,
      format: 'jpeg',
      metadata: {
        deviceOrientation: 'portrait',
        cameraPosition: 'back',
        flashMode: 'off',
        focusMode: 'auto',
      },
    };

    await expect(
      service.analyzeFrameWithPersona(mockFrame, [AnalysisType.OCR])
    ).rejects.toThrow('No active persona found');
  });
});
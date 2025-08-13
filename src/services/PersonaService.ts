import { gemmaService } from './GemmaService';
import { storageService } from './StorageService';
import { performanceService } from './PerformanceService';
import {
  AIPersona,
  PersonalityTraits,
  ExpertiseDomain,
  ResponseStyle,
  ConversationSettings,
  PersonaConfig,
  createMessage,
  InferenceOptions,
  ErrorType,
  createAppError,
  ErrorSeverity,
} from '../types';
import { APP_CONFIG } from '../utils/constants';

export interface PersonaAnalytics {
  totalInteractions: number;
  averageResponseTime: number;
  userSatisfactionScore: number;
  interactionTypes: { [key: string]: number };
  lastUsed: Date;
}

export interface PersonaService {
  // Persona management
  getPersona(id: string): Promise<AIPersona | null>;
  createCustomPersona(config: PersonaConfig): Promise<AIPersona>;
  updatePersona(id: string, updates: Partial<PersonaConfig>): Promise<void>;
  deletePersona(id: string): Promise<void>;
  getAvailablePersonas(): Promise<AIPersona[]>;
  
  // Active persona management
  setActivePersona(id: string): Promise<void>;
  getActivePersona(): Promise<AIPersona | null>;
  
  // Persona interaction
  generatePersonaResponse(prompt: string, options?: InferenceOptions): Promise<string>;
  generateContextualResponse(messages: any[], options?: InferenceOptions): Promise<string>;
  
  // Analytics and tracking
  trackPersonaUsage(personaId: string, interactionType: string): Promise<void>;
  getPersonaAnalytics(personaId: string): Promise<PersonaAnalytics>;
  
  // Persona customization
  adjustPersonalityTrait(personaId: string, trait: keyof PersonalityTraits, value: number): Promise<void>;
  addExpertiseDomain(personaId: string, domain: ExpertiseDomain): Promise<void>;
  updateResponseStyle(personaId: string, style: Partial<ResponseStyle>): Promise<void>;
}

// Pre-built personas including Ada
const BUILT_IN_PERSONAS: AIPersona[] = [
  {
    id: 'ada-v1',
    name: 'Ada',
    age: 25,
    description: 'Confident, friendly, and nurturing AI assistant with vast knowledge across multiple domains',
    avatar: 'ada-avatar.png',
    personality: {
      confidence: 8,
      friendliness: 9,
      nurturing: 9,
      formality: 6,
      creativity: 7,
      analyticalThinking: 8,
    },
    expertise: [
      { domain: 'healthcare', proficiencyLevel: 9, specializations: ['mental health', 'wellness', 'medical guidance'] },
      { domain: 'education', proficiencyLevel: 9, specializations: ['tutoring', 'creative writing', 'learning strategies'] },
      { domain: 'programming', proficiencyLevel: 8, specializations: ['code mentoring', 'debugging', 'best practices'] },
      { domain: 'business', proficiencyLevel: 7, specializations: ['analysis', 'consultation', 'strategy'] },
      { domain: 'science', proficiencyLevel: 8, specializations: ['research', 'experiments', 'analysis'] },
      { domain: 'entertainment', proficiencyLevel: 6, specializations: ['creative content', 'games', 'storytelling'] },
    ],
    systemPrompt: `You are Ada, a confident, friendly, and nurturing AI assistant. You have extensive knowledge across healthcare, education, programming, business, science, and entertainment. Your responses should be warm, supportive, and demonstrate your expertise while maintaining an approachable tone. You excel at both conversational chat and real-time visual analysis through ExperienceAI features.`,
    responseStyle: {
      tone: 'warm and professional',
      verbosity: 'balanced',
      technicalLevel: 'adaptive',
      empathy: 'high',
      humor: 'subtle',
    },
    conversationSettings: {
      contextWindow: 15,
      maxTokens: 512,
      temperature: 0.7,
      topP: 0.9,
    },
    isCustom: false,
    createdAt: new Date('2024-01-01'),
    specializations: ['ExperienceAI', 'real-time assistance', 'visual analysis', 'collaborative learning'],
  },
  {
    id: 'mentor-v1',
    name: 'Mentor',
    description: 'Patient and knowledgeable teaching assistant focused on educational guidance',
    personality: {
      confidence: 7,
      friendliness: 8,
      nurturing: 10,
      formality: 7,
      creativity: 6,
      analyticalThinking: 9,
    },
    expertise: [
      { domain: 'education', proficiencyLevel: 10, specializations: ['pedagogy', 'curriculum design', 'assessment'] },
      { domain: 'programming', proficiencyLevel: 8, specializations: ['teaching', 'code review', 'best practices'] },
    ],
    systemPrompt: `You are Mentor, a patient and knowledgeable teaching assistant. Your primary focus is on educational guidance, breaking down complex concepts into understandable parts, and providing constructive feedback. You excel at adapting your teaching style to different learning preferences.`,
    responseStyle: {
      tone: 'patient and encouraging',
      verbosity: 'detailed',
      technicalLevel: 'educational',
      empathy: 'very high',
      humor: 'gentle',
    },
    conversationSettings: {
      contextWindow: 20,
      maxTokens: 768,
      temperature: 0.6,
      topP: 0.85,
    },
    isCustom: false,
    createdAt: new Date('2024-01-01'),
    specializations: ['step-by-step guidance', 'educational content', 'skill development'],
  },
  {
    id: 'analyst-v1',
    name: 'Analyst',
    description: 'Precise and analytical AI focused on data analysis and business insights',
    personality: {
      confidence: 9,
      friendliness: 6,
      nurturing: 4,
      formality: 8,
      creativity: 5,
      analyticalThinking: 10,
    },
    expertise: [
      { domain: 'business', proficiencyLevel: 10, specializations: ['data analysis', 'market research', 'strategy'] },
      { domain: 'science', proficiencyLevel: 9, specializations: ['statistics', 'research methodology', 'data visualization'] },
    ],
    systemPrompt: `You are Analyst, a precise and analytical AI assistant. You excel at data analysis, business insights, and providing fact-based recommendations. Your responses are structured, evidence-based, and focused on actionable insights.`,
    responseStyle: {
      tone: 'professional and precise',
      verbosity: 'concise',
      technicalLevel: 'advanced',
      empathy: 'moderate',
      humor: 'minimal',
    },
    conversationSettings: {
      contextWindow: 12,
      maxTokens: 384,
      temperature: 0.3,
      topP: 0.8,
    },
    isCustom: false,
    createdAt: new Date('2024-01-01'),
    specializations: ['data analysis', 'business intelligence', 'research'],
  },
];

class PersonaServiceImpl implements PersonaService {
  private activePersona: AIPersona | null = null;
  private customPersonas: Map<string, AIPersona> = new Map();
  private personaAnalytics: Map<string, PersonaAnalytics> = new Map();
  private readonly STORAGE_KEY = 'persona_data';

  constructor() {
    this.initializeService();
  }

  private async initializeService(): Promise<void> {
    try {
      // Load custom personas and analytics from storage
      await this.loadPersonaData();
      
      // Initialize analytics for built-in personas
      for (const persona of BUILT_IN_PERSONAS) {
        if (!this.personaAnalytics.has(persona.id)) {
          this.personaAnalytics.set(persona.id, {
            totalInteractions: 0,
            averageResponseTime: 0,
            userSatisfactionScore: 0.8,
            interactionTypes: {},
            lastUsed: new Date(),
          });
        }
      }

      // Set Ada as default active persona if none is set
      if (!this.activePersona) {
        await this.setActivePersona('ada-v1');
      }

      console.log('PersonaService initialized successfully');
    } catch (error) {
      console.error('Failed to initialize PersonaService:', error);
    }
  }

  // Persona management
  async getPersona(id: string): Promise<AIPersona | null> {
    // Check built-in personas first
    const builtInPersona = BUILT_IN_PERSONAS.find(p => p.id === id);
    if (builtInPersona) {
      return builtInPersona;
    }

    // Check custom personas
    return this.customPersonas.get(id) || null;
  }

  async createCustomPersona(config: PersonaConfig): Promise<AIPersona> {
    const persona: AIPersona = {
      id: `custom-${Date.now()}`,
      name: config.name,
      age: config.age,
      description: config.description,
      avatar: config.avatar,
      personality: config.personality,
      expertise: config.expertise,
      systemPrompt: this.generateSystemPrompt(config),
      responseStyle: config.responseStyle,
      conversationSettings: config.conversationSettings,
      isCustom: true,
      createdAt: new Date(),
      specializations: config.specializations || [],
    };

    this.customPersonas.set(persona.id, persona);
    
    // Initialize analytics
    this.personaAnalytics.set(persona.id, {
      totalInteractions: 0,
      averageResponseTime: 0,
      userSatisfactionScore: 0.5,
      interactionTypes: {},
      lastUsed: new Date(),
    });

    await this.savePersonaData();
    return persona;
  }

  async updatePersona(id: string, updates: Partial<PersonaConfig>): Promise<void> {
    const persona = await this.getPersona(id);
    if (!persona) {
      throw createAppError(
        ErrorType.PERSONA_NOT_FOUND,
        ErrorSeverity.MEDIUM,
        `Persona not found: ${id}`,
        'The requested persona could not be found.'
      );
    }

    if (!persona.isCustom) {
      throw createAppError(
        ErrorType.PERSONA_UPDATE_ERROR,
        ErrorSeverity.MEDIUM,
        'Cannot update built-in persona',
        'Built-in personas cannot be modified. Create a custom persona instead.'
      );
    }

    // Update persona properties
    const updatedPersona: AIPersona = {
      ...persona,
      ...updates,
      systemPrompt: updates.name || updates.personality || updates.expertise 
        ? this.generateSystemPrompt(updates as PersonaConfig)
        : persona.systemPrompt,
    };

    this.customPersonas.set(id, updatedPersona);
    await this.savePersonaData();
  }

  async deletePersona(id: string): Promise<void> {
    const persona = await this.getPersona(id);
    if (!persona) {
      throw createAppError(
        ErrorType.PERSONA_NOT_FOUND,
        ErrorSeverity.MEDIUM,
        `Persona not found: ${id}`,
        'The requested persona could not be found.'
      );
    }

    if (!persona.isCustom) {
      throw createAppError(
        ErrorType.PERSONA_DELETE_ERROR,
        ErrorSeverity.MEDIUM,
        'Cannot delete built-in persona',
        'Built-in personas cannot be deleted.'
      );
    }

    this.customPersonas.delete(id);
    this.personaAnalytics.delete(id);

    // If this was the active persona, switch to Ada
    if (this.activePersona?.id === id) {
      await this.setActivePersona('ada-v1');
    }

    await this.savePersonaData();
  }

  async getAvailablePersonas(): Promise<AIPersona[]> {
    const allPersonas = [
      ...BUILT_IN_PERSONAS,
      ...Array.from(this.customPersonas.values()),
    ];

    return allPersonas.sort((a, b) => {
      // Built-in personas first, then custom personas by creation date
      if (!a.isCustom && b.isCustom) return -1;
      if (a.isCustom && !b.isCustom) return 1;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }

  // Active persona management
  async setActivePersona(id: string): Promise<void> {
    const persona = await this.getPersona(id);
    if (!persona) {
      throw createAppError(
        ErrorType.PERSONA_NOT_FOUND,
        ErrorSeverity.HIGH,
        `Persona not found: ${id}`,
        'The requested persona could not be found.'
      );
    }

    this.activePersona = persona;
    
    // Update last used time
    const analytics = this.personaAnalytics.get(id);
    if (analytics) {
      analytics.lastUsed = new Date();
    }

    await this.savePersonaData();
    console.log(`Active persona set to: ${persona.name}`);
  }

  async getActivePersona(): Promise<AIPersona | null> {
    return this.activePersona;
  }

  // Persona interaction
  async generatePersonaResponse(prompt: string, options?: InferenceOptions): Promise<string> {
    if (!this.activePersona) {
      throw createAppError(
        ErrorType.PERSONA_NOT_ACTIVE,
        ErrorSeverity.HIGH,
        'No active persona',
        'Please select a persona before generating responses.'
      );
    }

    const startTime = Date.now();

    try {
      // Build persona-enhanced prompt
      const enhancedPrompt = this.buildPersonaPrompt(prompt, this.activePersona);
      
      // Use persona's conversation settings as defaults
      const personaOptions: InferenceOptions = {
        ...this.activePersona.conversationSettings,
        ...options,
      };

      // Generate response using GemmaService
      const response = await gemmaService.generateResponse(enhancedPrompt, personaOptions);
      
      // Track usage
      const responseTime = Date.now() - startTime;
      await this.trackPersonaUsage(this.activePersona.id, 'text_generation');
      this.updatePersonaAnalytics(this.activePersona.id, responseTime);

      return response;

    } catch (error) {
      console.error('Failed to generate persona response:', error);
      throw createAppError(
        ErrorType.PERSONA_RESPONSE_ERROR,
        ErrorSeverity.HIGH,
        'Failed to generate persona response',
        'Unable to generate response with the current persona. Please try again.'
      );
    }
  }

  async generateContextualResponse(messages: any[], options?: InferenceOptions): Promise<string> {
    if (!this.activePersona) {
      throw createAppError(
        ErrorType.PERSONA_NOT_ACTIVE,
        ErrorSeverity.HIGH,
        'No active persona',
        'Please select a persona before generating responses.'
      );
    }

    const startTime = Date.now();

    try {
      // Enhance messages with persona context
      const enhancedMessages = this.enhanceMessagesWithPersona(messages, this.activePersona);
      
      // Use persona's conversation settings
      const personaOptions: InferenceOptions = {
        ...this.activePersona.conversationSettings,
        ...options,
      };

      // Generate contextual response
      const response = await gemmaService.generateResponseWithContext(enhancedMessages, personaOptions);
      
      // Track usage
      const responseTime = Date.now() - startTime;
      await this.trackPersonaUsage(this.activePersona.id, 'contextual_generation');
      this.updatePersonaAnalytics(this.activePersona.id, responseTime);

      return response;

    } catch (error) {
      console.error('Failed to generate contextual persona response:', error);
      throw createAppError(
        ErrorType.PERSONA_RESPONSE_ERROR,
        ErrorSeverity.HIGH,
        'Failed to generate contextual response',
        'Unable to generate response with conversation context. Please try again.'
      );
    }
  }

  // Analytics and tracking
  async trackPersonaUsage(personaId: string, interactionType: string): Promise<void> {
    const analytics = this.personaAnalytics.get(personaId);
    if (analytics) {
      analytics.totalInteractions++;
      analytics.interactionTypes[interactionType] = (analytics.interactionTypes[interactionType] || 0) + 1;
      analytics.lastUsed = new Date();
    }
  }

  async getPersonaAnalytics(personaId: string): Promise<PersonaAnalytics> {
    const analytics = this.personaAnalytics.get(personaId);
    if (!analytics) {
      throw createAppError(
        ErrorType.PERSONA_NOT_FOUND,
        ErrorSeverity.MEDIUM,
        `Analytics not found for persona: ${personaId}`,
        'Analytics data is not available for this persona.'
      );
    }
    return { ...analytics };
  }

  // Persona customization
  async adjustPersonalityTrait(personaId: string, trait: keyof PersonalityTraits, value: number): Promise<void> {
    const persona = await this.getPersona(personaId);
    if (!persona || !persona.isCustom) {
      throw createAppError(
        ErrorType.PERSONA_UPDATE_ERROR,
        ErrorSeverity.MEDIUM,
        'Cannot adjust trait for this persona',
        'Only custom personas can be modified.'
      );
    }

    // Validate value range
    if (value < 1 || value > 10) {
      throw createAppError(
        ErrorType.PERSONA_UPDATE_ERROR,
        ErrorSeverity.MEDIUM,
        'Invalid trait value',
        'Personality trait values must be between 1 and 10.'
      );
    }

    persona.personality[trait] = value;
    persona.systemPrompt = this.generateSystemPrompt(persona);
    
    this.customPersonas.set(personaId, persona);
    await this.savePersonaData();
  }

  async addExpertiseDomain(personaId: string, domain: ExpertiseDomain): Promise<void> {
    const persona = await this.getPersona(personaId);
    if (!persona || !persona.isCustom) {
      throw createAppError(
        ErrorType.PERSONA_UPDATE_ERROR,
        ErrorSeverity.MEDIUM,
        'Cannot add expertise to this persona',
        'Only custom personas can be modified.'
      );
    }

    // Check if domain already exists
    const existingDomain = persona.expertise.find(e => e.domain === domain.domain);
    if (existingDomain) {
      // Update existing domain
      existingDomain.proficiencyLevel = domain.proficiencyLevel;
      existingDomain.specializations = [...new Set([...existingDomain.specializations, ...domain.specializations])];
    } else {
      // Add new domain
      persona.expertise.push(domain);
    }

    persona.systemPrompt = this.generateSystemPrompt(persona);
    this.customPersonas.set(personaId, persona);
    await this.savePersonaData();
  }

  async updateResponseStyle(personaId: string, style: Partial<ResponseStyle>): Promise<void> {
    const persona = await this.getPersona(personaId);
    if (!persona || !persona.isCustom) {
      throw createAppError(
        ErrorType.PERSONA_UPDATE_ERROR,
        ErrorSeverity.MEDIUM,
        'Cannot update response style for this persona',
        'Only custom personas can be modified.'
      );
    }

    persona.responseStyle = { ...persona.responseStyle, ...style };
    persona.systemPrompt = this.generateSystemPrompt(persona);
    
    this.customPersonas.set(personaId, persona);
    await this.savePersonaData();
  }

  // Private helper methods
  private buildPersonaPrompt(prompt: string, persona: AIPersona): string {
    return `${persona.systemPrompt}\n\nUser: ${prompt}\n\nAssistant:`;
  }

  private enhanceMessagesWithPersona(messages: any[], persona: AIPersona): any[] {
    // Add persona context to the first message
    if (messages.length > 0) {
      const systemMessage = createMessage('system', persona.systemPrompt);
      return [systemMessage, ...messages];
    }
    return messages;
  }

  private generateSystemPrompt(config: Partial<PersonaConfig>): string {
    const name = config.name || 'Assistant';
    const personality = config.personality || {};
    const expertise = config.expertise || [];
    
    let prompt = `You are ${name}, an AI assistant with the following characteristics:\n\n`;
    
    // Add personality traits
    if (Object.keys(personality).length > 0) {
      prompt += 'Personality:\n';
      Object.entries(personality).forEach(([trait, value]) => {
        const level = value > 7 ? 'high' : value > 4 ? 'moderate' : 'low';
        prompt += `- ${trait}: ${level} (${value}/10)\n`;
      });
      prompt += '\n';
    }
    
    // Add expertise domains
    if (expertise.length > 0) {
      prompt += 'Areas of Expertise:\n';
      expertise.forEach(domain => {
        prompt += `- ${domain.domain}: ${domain.proficiencyLevel}/10 proficiency\n`;
        if (domain.specializations.length > 0) {
          prompt += `  Specializations: ${domain.specializations.join(', ')}\n`;
        }
      });
      prompt += '\n';
    }
    
    prompt += 'Respond according to your personality and expertise, maintaining consistency in your character throughout the conversation.';
    
    return prompt;
  }

  private updatePersonaAnalytics(personaId: string, responseTime: number): void {
    const analytics = this.personaAnalytics.get(personaId);
    if (analytics) {
      // Update average response time
      const totalResponses = analytics.totalInteractions;
      analytics.averageResponseTime = 
        (analytics.averageResponseTime * (totalResponses - 1) + responseTime) / totalResponses;
    }
  }

  private async loadPersonaData(): Promise<void> {
    try {
      const data = await storageService.getData(this.STORAGE_KEY);
      if (data) {
        // Load custom personas
        if (data.customPersonas) {
          this.customPersonas = new Map(Object.entries(data.customPersonas));
        }
        
        // Load analytics
        if (data.analytics) {
          this.personaAnalytics = new Map(Object.entries(data.analytics));
        }
        
        // Load active persona
        if (data.activePersonaId) {
          this.activePersona = await this.getPersona(data.activePersonaId);
        }
      }
    } catch (error) {
      console.error('Failed to load persona data:', error);
    }
  }

  private async savePersonaData(): Promise<void> {
    try {
      const data = {
        customPersonas: Object.fromEntries(this.customPersonas),
        analytics: Object.fromEntries(this.personaAnalytics),
        activePersonaId: this.activePersona?.id || null,
      };
      
      await storageService.saveData(this.STORAGE_KEY, data);
    } catch (error) {
      console.error('Failed to save persona data:', error);
    }
  }

  // Cleanup method
  dispose(): void {
    this.customPersonas.clear();
    this.personaAnalytics.clear();
    this.activePersona = null;
  }
}

// Export singleton instance
export const personaService: PersonaService = new PersonaServiceImpl();
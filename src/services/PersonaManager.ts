import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  AIPersona, 
  PersonaConfig, 
  PersonaValidationResult, 
  AdaPersona 
} from '../types/Persona';

class PersonaManager {
  private static instance: PersonaManager;
  private activePersona: AIPersona | null = null;
  private personas: Map<string, AIPersona> = new Map();
  private readonly STORAGE_KEY = 'ai_personas';
  private readonly ACTIVE_PERSONA_KEY = 'active_persona_id';

  private constructor() {
    this.initializeDefaultPersonas();
  }

  public static getInstance(): PersonaManager {
    if (!PersonaManager.instance) {
      PersonaManager.instance = new PersonaManager();
    }
    return PersonaManager.instance;
  }

  private initializeDefaultPersonas(): void {
    // Add Ada as the default persona
    this.personas.set(AdaPersona.id, AdaPersona);
    
    // Add other pre-built personas
    const defaultPersonas = this.createDefaultPersonas();
    defaultPersonas.forEach(persona => {
      this.personas.set(persona.id, persona);
    });
  }

  private createDefaultPersonas(): AIPersona[] {
    return [
      {
        id: 'professional-assistant',
        name: 'Professional Assistant',
        description: 'Formal, analytical assistant focused on business and professional tasks',
        personality: {
          confidence: 9,
          friendliness: 6,
          nurturing: 4,
          formality: 9,
          creativity: 5,
          analyticalThinking: 9,
        },
        expertise: [
          {
            domain: 'business',
            proficiencyLevel: 9,
            specializations: ['strategy', 'analysis', 'presentations', 'consulting'],
          },
        ],
        systemPrompt: 'You are a professional business assistant. Provide formal, analytical responses focused on efficiency and results.',
        responseStyle: {
          tone: 'professional',
          verbosity: 'concise',
          technicalDepth: 'advanced',
          exampleUsage: 'minimal',
        },
        conversationSettings: {
          maxTokens: 256,
          temperature: 0.3,
          topP: 0.8,
          topK: 30,
          contextWindow: 8,
        },
        isCustom: false,
        createdAt: new Date(),
        specializations: ['business analysis', 'professional communication'],
      },
      {
        id: 'creative-companion',
        name: 'Creative Companion',
        description: 'Imaginative, inspiring assistant for creative projects and artistic endeavors',
        personality: {
          confidence: 7,
          friendliness: 9,
          nurturing: 8,
          formality: 3,
          creativity: 10,
          analyticalThinking: 6,
        },
        expertise: [
          {
            domain: 'entertainment',
            proficiencyLevel: 9,
            specializations: ['creative writing', 'brainstorming', 'artistic inspiration'],
          },
        ],
        systemPrompt: 'You are a creative companion who inspires and supports artistic endeavors. Be imaginative, encouraging, and think outside the box.',
        responseStyle: {
          tone: 'casual',
          verbosity: 'detailed',
          technicalDepth: 'basic',
          exampleUsage: 'extensive',
        },
        conversationSettings: {
          maxTokens: 512,
          temperature: 0.9,
          topP: 0.95,
          topK: 50,
          contextWindow: 12,
        },
        isCustom: false,
        createdAt: new Date(),
        specializations: ['creative writing', 'artistic inspiration', 'brainstorming'],
      },
    ];
  }

  public async getPersona(id: string): Promise<AIPersona | null> {
    try {
      // First check in-memory cache
      if (this.personas.has(id)) {
        return this.personas.get(id)!;
      }

      // If not in cache, try to load from storage
      await this.loadPersonasFromStorage();
      return this.personas.get(id) || null;
    } catch (error) {
      console.error('Error getting persona:', error);
      return null;
    }
  }

  public async createCustomPersona(config: PersonaConfig): Promise<AIPersona> {
    try {
      const validation = this.validatePersonaConfig(config);
      if (!validation.isValid) {
        throw new Error(`Invalid persona configuration: ${validation.errors.join(', ')}`);
      }

      const persona: AIPersona = {
        id: `custom-${Date.now()}`,
        ...config,
        isCustom: true,
        createdAt: new Date(),
      };

      this.personas.set(persona.id, persona);
      await this.savePersonasToStorage();

      return persona;
    } catch (error) {
      console.error('Error creating custom persona:', error);
      throw error;
    }
  }

  public async updatePersona(id: string, updates: Partial<PersonaConfig>): Promise<void> {
    try {
      const existingPersona = await this.getPersona(id);
      if (!existingPersona) {
        throw new Error(`Persona with id ${id} not found`);
      }

      if (!existingPersona.isCustom) {
        throw new Error('Cannot update built-in personas');
      }

      const updatedPersona: AIPersona = {
        ...existingPersona,
        ...updates,
      };

      const validation = this.validatePersonaConfig(updatedPersona);
      if (!validation.isValid) {
        throw new Error(`Invalid persona configuration: ${validation.errors.join(', ')}`);
      }

      this.personas.set(id, updatedPersona);
      await this.savePersonasToStorage();
    } catch (error) {
      console.error('Error updating persona:', error);
      throw error;
    }
  }

  public async deletePersona(id: string): Promise<void> {
    try {
      const persona = await this.getPersona(id);
      if (!persona) {
        throw new Error(`Persona with id ${id} not found`);
      }

      if (!persona.isCustom) {
        throw new Error('Cannot delete built-in personas');
      }

      this.personas.delete(id);
      
      // If this was the active persona, switch to Ada
      if (this.activePersona?.id === id) {
        await this.setActivePersona(AdaPersona.id);
      }

      await this.savePersonasToStorage();
    } catch (error) {
      console.error('Error deleting persona:', error);
      throw error;
    }
  }

  public async getAvailablePersonas(): Promise<AIPersona[]> {
    try {
      await this.loadPersonasFromStorage();
      return Array.from(this.personas.values());
    } catch (error) {
      console.error('Error getting available personas:', error);
      return [AdaPersona]; // Return at least Ada as fallback
    }
  }

  public async setActivePersona(id: string): Promise<void> {
    try {
      const persona = await this.getPersona(id);
      if (!persona) {
        throw new Error(`Persona with id ${id} not found`);
      }

      this.activePersona = persona;
      await AsyncStorage.setItem(this.ACTIVE_PERSONA_KEY, id);
    } catch (error) {
      console.error('Error setting active persona:', error);
      throw error;
    }
  }

  public async getActivePersona(): Promise<AIPersona> {
    try {
      if (this.activePersona) {
        return this.activePersona;
      }

      // Try to load from storage
      const activePersonaId = await AsyncStorage.getItem(this.ACTIVE_PERSONA_KEY);
      if (activePersonaId) {
        const persona = await this.getPersona(activePersonaId);
        if (persona) {
          this.activePersona = persona;
          return persona;
        }
      }

      // Default to Ada
      this.activePersona = AdaPersona;
      await this.setActivePersona(AdaPersona.id);
      return AdaPersona;
    } catch (error) {
      console.error('Error getting active persona:', error);
      // Fallback to Ada
      this.activePersona = AdaPersona;
      return AdaPersona;
    }
  }

  public validatePersonaConfig(config: Partial<PersonaConfig> | AIPersona): PersonaValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required fields validation
    if (!config.name || config.name.trim().length === 0) {
      errors.push('Name is required');
    }

    if (!config.description || config.description.trim().length === 0) {
      errors.push('Description is required');
    }

    // Personality traits validation
    if (config.personality) {
      const traits = config.personality;
      const traitNames = ['confidence', 'friendliness', 'nurturing', 'formality', 'creativity', 'analyticalThinking'];
      
      for (const trait of traitNames) {
        const value = traits[trait as keyof typeof traits];
        if (typeof value !== 'number' || value < 1 || value > 10) {
          errors.push(`${trait} must be a number between 1 and 10`);
        }
      }
    } else {
      errors.push('Personality traits are required');
    }

    // Expertise validation
    if (!config.expertise || config.expertise.length === 0) {
      errors.push('At least one expertise domain is required');
    } else {
      config.expertise.forEach((domain, index) => {
        if (!domain.domain) {
          errors.push(`Expertise domain ${index + 1} must have a domain specified`);
        }
        if (typeof domain.proficiencyLevel !== 'number' || domain.proficiencyLevel < 1 || domain.proficiencyLevel > 10) {
          errors.push(`Expertise domain ${index + 1} proficiency level must be between 1 and 10`);
        }
      });
    }

    // Response style validation
    if (config.responseStyle) {
      const validTones = ['formal', 'casual', 'friendly', 'professional'];
      const validVerbosity = ['concise', 'balanced', 'detailed'];
      const validTechnicalDepth = ['basic', 'intermediate', 'advanced'];
      const validExampleUsage = ['minimal', 'moderate', 'extensive'];

      if (!validTones.includes(config.responseStyle.tone)) {
        errors.push('Invalid response tone');
      }
      if (!validVerbosity.includes(config.responseStyle.verbosity)) {
        errors.push('Invalid response verbosity');
      }
      if (!validTechnicalDepth.includes(config.responseStyle.technicalDepth)) {
        errors.push('Invalid technical depth');
      }
      if (!validExampleUsage.includes(config.responseStyle.exampleUsage)) {
        errors.push('Invalid example usage');
      }
    }

    // Conversation settings validation
    if (config.conversationSettings) {
      const settings = config.conversationSettings;
      if (settings.maxTokens < 1 || settings.maxTokens > 2048) {
        warnings.push('Max tokens should be between 1 and 2048');
      }
      if (settings.temperature < 0 || settings.temperature > 2) {
        errors.push('Temperature must be between 0 and 2');
      }
      if (settings.topP < 0 || settings.topP > 1) {
        errors.push('Top P must be between 0 and 1');
      }
      if (settings.topK < 1 || settings.topK > 100) {
        warnings.push('Top K should be between 1 and 100');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private async loadPersonasFromStorage(): Promise<void> {
    try {
      const storedPersonas = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (storedPersonas) {
        const parsedPersonas: AIPersona[] = JSON.parse(storedPersonas);
        parsedPersonas.forEach(persona => {
          // Only load custom personas from storage (built-ins are initialized separately)
          if (persona.isCustom) {
            this.personas.set(persona.id, {
              ...persona,
              createdAt: new Date(persona.createdAt),
            });
          }
        });
      }
    } catch (error) {
      console.error('Error loading personas from storage:', error);
    }
  }

  private async savePersonasToStorage(): Promise<void> {
    try {
      // Only save custom personas to storage
      const customPersonas = Array.from(this.personas.values()).filter(p => p.isCustom);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(customPersonas));
    } catch (error) {
      console.error('Error saving personas to storage:', error);
      throw error;
    }
  }

  public async exportPersona(id: string): Promise<string> {
    try {
      const persona = await this.getPersona(id);
      if (!persona) {
        throw new Error(`Persona with id ${id} not found`);
      }

      return JSON.stringify(persona, null, 2);
    } catch (error) {
      console.error('Error exporting persona:', error);
      throw error;
    }
  }

  public async importPersona(personaJson: string): Promise<AIPersona> {
    try {
      const personaData = JSON.parse(personaJson);
      
      // Validate the imported data
      const validation = this.validatePersonaConfig(personaData);
      if (!validation.isValid) {
        throw new Error(`Invalid persona data: ${validation.errors.join(', ')}`);
      }

      // Create new persona with new ID and mark as custom
      const importedPersona: AIPersona = {
        ...personaData,
        id: `imported-${Date.now()}`,
        isCustom: true,
        createdAt: new Date(),
      };

      this.personas.set(importedPersona.id, importedPersona);
      await this.savePersonasToStorage();

      return importedPersona;
    } catch (error) {
      console.error('Error importing persona:', error);
      throw error;
    }
  }

  public getPersonaAnalytics(id: string): Promise<any> {
    // TODO: Implement persona usage analytics
    return Promise.resolve({
      usageCount: 0,
      averageResponseTime: 0,
      userSatisfactionRating: 0,
      mostUsedFeatures: [],
    });
  }
}

export default PersonaManager;
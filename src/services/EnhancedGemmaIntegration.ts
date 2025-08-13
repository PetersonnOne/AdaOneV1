// src/services/EnhancedGemmaIntegration.ts
// Integration service that connects Gemma 3n with all Enhanced AI Platform features

import { gemmaService } from './GemmaService';
import { PersonaService } from './PersonaService';
import { ExperienceAIService } from './ExperienceAIService';
import { CollaborationService } from './CollaborationService';
import { TextToSpeechService } from './TextToSpeechService';
import { gemmaInitializer } from '../utils/gemmaInitializer';
import GemmaNative from '../native/GemmaNative';
import type {
  PersonaConfig,
  TextInferenceRequest,
  MultimodalRequest,
  InferenceResult,
  ExperienceAIConfig
} from '../native/GemmaNative.types';
import type { AIPersona } from '../types/Persona';
import type { ExperienceAINiche, AnalysisResult } from '../types/ExperienceAI';

export interface EnhancedInferenceOptions {
  // Text options
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  
  // Persona options
  persona?: string | PersonaConfig;
  niche?: string;
  
  // ExperienceAI options
  analysisTypes?: Array<'ocr' | 'object_detection' | 'scene_understanding' | 'text_analysis'>;
  overlayMode?: boolean;
  tutorialMode?: boolean;
  
  // Audio options
  enableTTS?: boolean;
  voiceSettings?: {
    rate?: number;
    pitch?: number;
    language?: string;
  };
  
  // Collaboration options
  shareResults?: boolean;
  sessionId?: string;
  
  // Streaming options
  stream?: boolean;
  onToken?: (token: string) => void;
  onComplete?: (result: InferenceResult) => void;
}

export interface ChatTemplateConfig {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  persona: PersonaConfig;
  niche: string;
  suggestedQuestions: string[];
}

class EnhancedGemmaIntegrationService {
  private isInitialized = false;
  private activePersona: PersonaConfig | null = null;
  private currentNiche: string | null = null;
  private audioStreamActive = false;

  // Chat templates with Gemma 3n integration
  private chatTemplates: ChatTemplateConfig[] = [
    {
      id: 'healthcare-advisor',
      name: 'Healthcare Advisor',
      description: 'Medical guidance, wellness tips, and mental health support',
      niche: 'healthcare',
      systemPrompt: 'You are a knowledgeable healthcare advisor. Provide helpful medical information, wellness guidance, and mental health support. Always remind users to consult healthcare professionals for serious concerns.',
      persona: {
        id: 'Ada',  // Always use "Ada" for native module
        name: 'Ada',
        systemPrompt: 'You are Ada — friendly, concise, helpful',
        personality: {
          confidence: 8,
          friendliness: 9,
          nurturing: 10,
          formality: 7,
          creativity: 6,
          analyticalThinking: 9
        },
        expertise: [{
          domain: 'healthcare',
          proficiencyLevel: 10,
          specializations: ['medical guidance', 'mental health', 'wellness', 'nutrition']
        }],
        promptTemplate: {
          systemPrefix: 'You are Ada — friendly, concise, helpful',
          userPrefix: 'User:',
          assistantPrefix: 'Ada:'
        }
      },
      suggestedQuestions: [
        'What are some effective stress management techniques?',
        'How can I improve my sleep quality?',
        'What are the benefits of regular exercise?',
        'How do I maintain good mental health?'
      ]
    },
    {
      id: 'study-tutor',
      name: 'Study Tutor',
      description: 'Homework help, learning strategies, and academic support',
      niche: 'education',
      systemPrompt: 'You are an experienced tutor and educator. Help students with homework, explain complex concepts clearly, and provide effective learning strategies.',
      persona: {
        id: 'Ada',  // Always use "Ada" for native module
        name: 'Ada',
        systemPrompt: 'You are Ada — friendly, concise, helpful',
        personality: {
          confidence: 8,
          friendliness: 10,
          nurturing: 10,
          formality: 6,
          creativity: 8,
          analyticalThinking: 8
        },
        expertise: [{
          domain: 'education',
          proficiencyLevel: 10,
          specializations: ['tutoring', 'learning strategies', 'curriculum design', 'assessment']
        }],
        promptTemplate: {
          systemPrefix: 'You are Ada — friendly, concise, helpful',
          userPrefix: 'User:',
          assistantPrefix: 'Ada:'
        }
      },
      suggestedQuestions: [
        'How can I improve my study habits?',
        'Explain photosynthesis in simple terms',
        'What are effective note-taking strategies?',
        'Help me understand algebra concepts'
      ]
    },
    {
      id: 'code-mentor',
      name: 'Code Mentor',
      description: 'Programming guidance, debugging help, and best practices',
      niche: 'programming',
      systemPrompt: 'You are an experienced software developer and mentor. Help with coding problems, explain programming concepts, and share best practices.',
      persona: {
        id: 'Ada',  // Always use "Ada" for native module
        name: 'Ada',
        systemPrompt: 'You are Ada — friendly, concise, helpful',
        personality: {
          confidence: 9,
          friendliness: 8,
          nurturing: 8,
          formality: 6,
          creativity: 7,
          analyticalThinking: 10
        },
        expertise: [{
          domain: 'programming',
          proficiencyLevel: 9,
          specializations: ['debugging', 'code review', 'architecture', 'best practices']
        }],
        promptTemplate: {
          systemPrefix: 'You are Ada — friendly, concise, helpful',
          userPrefix: 'User:',
          assistantPrefix: 'Ada:'
        }
      },
      suggestedQuestions: [
        'How do I debug this JavaScript function?',
        'What are React best practices?',
        'Explain object-oriented programming',
        'How do I optimize database queries?'
      ]
    }
  ];

  constructor() {
    this.initialize();
  }

  private async initialize(): Promise<void> {
    try {
      console.log('🚀 Initializing Enhanced Gemma Integration...');
      
      // Initialize Gemma 3n model
      const initResult = await gemmaInitializer.initialize({
        activateAda: true,
        performanceMode: 'balanced'
      });

      if (!initResult.success) {
        throw new Error(`Failed to initialize Gemma: ${initResult.message}`);
      }

      this.isInitialized = true;
      console.log('✅ Enhanced Gemma Integration initialized successfully');

    } catch (error) {
      console.error('❌ Failed to initialize Enhanced Gemma Integration:', error);
      throw error;
    }
  }

  // Chat system integration
  async generateChatResponse(
    message: string,
    options?: EnhancedInferenceOptions
  ): Promise<{
    text: string;
    audioUrl?: string;
    metadata: {
      responseTime: number;
      tokensPerSecond: number;
      persona: string;
      niche: string;
    };
  }> {
    if (!this.isInitialized) {
      throw new Error('Enhanced Gemma Integration not initialized');
    }

    const startTime = Date.now();

    try {
      // Set persona if specified
      if (options?.persona) {
        await this.setPersona(options.persona);
      }

      // Set niche context
      if (options?.niche) {
        this.currentNiche = options.niche;
      }

      // Generate response with Gemma 3n
      let response: string;
      
      if (options?.stream && options?.onToken) {
        response = await gemmaService.generateStreamingResponse(
          message,
          {
            maxTokens: options.maxTokens,
            temperature: options.temperature,
            topP: options.topP,
            topK: options.topK
          },
          options.onToken
        );
      } else {
        response = await gemmaService.generateResponse(message, {
          maxTokens: options.maxTokens,
          temperature: options.temperature,
          topP: options.topP,
          topK: options.topK
        });
      }

      const responseTime = Date.now() - startTime;
      const tokenCount = response.split(' ').length;
      const tokensPerSecond = tokenCount / (responseTime / 1000);

      // Generate audio if requested
      let audioUrl: string | undefined;
      if (options?.enableTTS) {
        try {
          audioUrl = await TextToSpeechService.speak(response, options.voiceSettings);
        } catch (error) {
          console.warn('TTS generation failed:', error);
        }
      }

      // Share results if requested
      if (options?.shareResults && options?.sessionId) {
        try {
          await CollaborationService.shareContent({
            type: 'chat_response',
            content: response,
            sessionId: options.sessionId,
            metadata: {
              persona: this.activePersona?.name,
              niche: this.currentNiche,
              responseTime
            }
          });
        } catch (error) {
          console.warn('Failed to share results:', error);
        }
      }

      return {
        text: response,
        audioUrl,
        metadata: {
          responseTime,
          tokensPerSecond,
          persona: this.activePersona?.name || 'Default',
          niche: this.currentNiche || 'General'
        }
      };

    } catch (error) {
      console.error('Chat response generation failed:', error);
      throw error;
    }
  }

  // ExperienceAI integration
  async analyzeImage(
    imageUri: string,
    textPrompt?: string,
    options?: EnhancedInferenceOptions
  ): Promise<{
    text: string;
    visualAnalysis: any;
    overlayElements: any[];
    audioUrl?: string;
  }> {
    if (!this.isInitialized) {
      throw new Error('Enhanced Gemma Integration not initialized');
    }

    try {
      // Set persona for visual analysis
      if (options?.persona) {
        await this.setPersona(options.persona);
      }

      // Generate multimodal response
      const result = await gemmaService.generateMultimodalResponse(
        textPrompt,
        imageUri,
        {
          analysisTypes: options?.analysisTypes || ['ocr', 'object_detection', 'scene_understanding'],
          overlayMode: options?.overlayMode || true,
          tutorialMode: options?.tutorialMode || false
        }
      );

      // Generate audio description if requested
      let audioUrl: string | undefined;
      if (options?.enableTTS && result.text) {
        try {
          audioUrl = await TextToSpeechService.speak(result.text, options.voiceSettings);
        } catch (error) {
          console.warn('TTS generation failed:', error);
        }
      }

      return {
        text: result.text,
        visualAnalysis: result.visualAnalysis,
        overlayElements: result.overlayElements || [],
        audioUrl
      };

    } catch (error) {
      console.error('Image analysis failed:', error);
      throw error;
    }
  }

  // Audio processing integration
  async startAudioConversation(options?: {
    sampleRate?: number;
    enableTTS?: boolean;
    persona?: string | PersonaConfig;
    onTranscript?: (transcript: string) => void;
    onResponse?: (response: string) => void;
  }): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Enhanced Gemma Integration not initialized');
    }

    try {
      // Set persona if specified
      if (options?.persona) {
        await this.setPersona(options.persona);
      }

      // Start audio stream
      await gemmaService.startAudioStream(options?.sampleRate || 16000);
      this.audioStreamActive = true;

      // Set up transcript listener
      if (options?.onTranscript) {
        GemmaNative.addTranscriptListener(options.onTranscript);
      }

      // Set up response listener
      if (options?.onResponse) {
        GemmaNative.addInferenceResultListener((result) => {
          if (result.text) {
            options.onResponse!(result.text);
            
            // Generate TTS if enabled
            if (options?.enableTTS) {
              TextToSpeechService.speak(result.text).catch(console.warn);
            }
          }
        });
      }

      console.log('Audio conversation started');

    } catch (error) {
      console.error('Failed to start audio conversation:', error);
      throw error;
    }
  }

  async stopAudioConversation(): Promise<void> {
    try {
      if (this.audioStreamActive) {
        await gemmaService.stopAudioStream();
        this.audioStreamActive = false;
        console.log('Audio conversation stopped');
      }
    } catch (error) {
      console.error('Failed to stop audio conversation:', error);
    }
  }

  // Persona management
  async setPersona(persona: string | PersonaConfig): Promise<void> {
    try {
      let personaConfig: PersonaConfig;

      if (typeof persona === 'string') {
        // Find persona by ID or name
        const template = this.chatTemplates.find(t => 
          t.id === persona || t.persona.id === persona || t.persona.name === persona
        );
        
        if (template) {
          personaConfig = template.persona;
        } else {
          // Try to get from PersonaService
          const savedPersona = await PersonaService.getPersona(persona);
          if (savedPersona) {
            personaConfig = this.convertAIPersonaToPersonaConfig(savedPersona);
          } else {
            throw new Error(`Persona not found: ${persona}`);
          }
        }
      } else {
        personaConfig = persona;
      }

      await gemmaService.activatePersona(personaConfig);
      this.activePersona = personaConfig;
      
      console.log(`Persona activated: ${personaConfig.name}`);

    } catch (error) {
      console.error('Failed to set persona:', error);
      throw error;
    }
  }

  // Chat template management
  getChatTemplates(): ChatTemplateConfig[] {
    return [...this.chatTemplates];
  }

  getChatTemplate(id: string): ChatTemplateConfig | null {
    return this.chatTemplates.find(template => template.id === id) || null;
  }

  async activateChatTemplate(templateId: string): Promise<void> {
    const template = this.getChatTemplate(templateId);
    if (!template) {
      throw new Error(`Chat template not found: ${templateId}`);
    }

    await this.setPersona(template.persona);
    this.currentNiche = template.niche;
    
    console.log(`Chat template activated: ${template.name}`);
  }

  // Utility methods
  isReady(): boolean {
    return this.isInitialized && gemmaInitializer.isReady();
  }

  getStatus(): {
    isInitialized: boolean;
    activePersona: PersonaConfig | null;
    currentNiche: string | null;
    audioStreamActive: boolean;
    modelStatus: any;
  } {
    return {
      isInitialized: this.isInitialized,
      activePersona: this.activePersona,
      currentNiche: this.currentNiche,
      audioStreamActive: this.audioStreamActive,
      modelStatus: gemmaInitializer.getStatus()
    };
  }

  async performanceTest(): Promise<any> {
    return gemmaInitializer.performanceTest();
  }

  // Helper method to convert AIPersona to PersonaConfig
  private convertAIPersonaToPersonaConfig(aiPersona: AIPersona): PersonaConfig {
    return {
      id: aiPersona.id,
      name: aiPersona.name,
      systemPrompt: aiPersona.systemPrompt,
      personality: aiPersona.personality,
      expertise: aiPersona.expertise
    };
  }

  // Cleanup
  async dispose(): Promise<void> {
    try {
      if (this.audioStreamActive) {
        await this.stopAudioConversation();
      }
      
      await gemmaInitializer.cleanup();
      this.isInitialized = false;
      this.activePersona = null;
      this.currentNiche = null;
      
      console.log('Enhanced Gemma Integration disposed');
    } catch (error) {
      console.error('Error during disposal:', error);
    }
  }
}

// Export singleton instance
export const enhancedGemmaIntegration = new EnhancedGemmaIntegrationService();

// Export types and interfaces
export type { EnhancedInferenceOptions, ChatTemplateConfig };
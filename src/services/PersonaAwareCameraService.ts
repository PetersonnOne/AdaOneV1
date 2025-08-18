import { EventEmitter } from 'events';
import { ExperienceAIService } from './ExperienceAIService';
import { PersonaManager } from './PersonaManager';
import {
  AnalysisResult,
  CameraFrame,
  AnalysisType,
  OverlayElement,
} from '../types/ExperienceAI';
import {
  AIPersona,
  PersonalityTraits,
  ExpertiseDomain,
} from '../types/Persona';

interface PersonaAwareAnalysisResult extends AnalysisResult {
  personaContext: PersonaAnalysisContext;
  personaResponse: PersonaResponse;
  adaptedOverlays: OverlayElement[];
  personaSpecificInsights: PersonaInsight[];
}

interface PersonaAnalysisContext {
  activePersona: AIPersona;
  relevantExpertise: ExpertiseDomain[];
  personalityInfluence: PersonalityInfluence;
  contextualPrompt: string;
  analysisApproach: AnalysisApproach;
}

interface PersonaResponse {
  textResponse: string;
  audioResponse?: string;
  visualAnnotations: VisualAnnotation[];
  suggestedActions: SuggestedAction[];
  confidenceLevel: number;
  responseStyle: ResponseStyleApplication;
}

interface PersonaInsight {
  type: 'expertise' | 'personality' | 'contextual' | 'educational';
  content: string;
  relevanceScore: number;
  source: string;
  actionable: boolean;
}

interface PersonalityInfluence {
  analysisDepth: 'surface' | 'moderate' | 'deep';
  explanationStyle: 'concise' | 'detailed' | 'conversational';
  encouragementLevel: number;
  technicalLevel: 'beginner' | 'intermediate' | 'advanced';
  interactionTone: 'formal' | 'casual' | 'nurturing' | 'professional';
}

interface AnalysisApproach {
  prioritizedAnalysisTypes: AnalysisType[];
  focusAreas: string[];
  contextualFilters: string[];
  expertiseWeighting: Record<string, number>;
}

interface VisualAnnotation {
  id: string;
  type: 'highlight' | 'explanation' | 'suggestion' | 'warning' | 'encouragement';
  position: { x: number; y: number; width?: number; height?: number };
  content: string;
  style: AnnotationStyle;
  personaInfluenced: boolean;
}

interface AnnotationStyle {
  color: string;
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  backgroundColor?: string;
  borderColor?: string;
  opacity: number;
}

interface SuggestedAction {
  id: string;
  title: string;
  description: string;
  type: 'analysis' | 'tutorial' | 'share' | 'save' | 'research';
  priority: 'low' | 'medium' | 'high';
  personaRecommended: boolean;
  executionContext?: any;
}

interface ResponseStyleApplication {
  verbosity: 'minimal' | 'moderate' | 'verbose';
  technicalDepth: 'basic' | 'intermediate' | 'advanced';
  encouragementFrequency: number;
  personalizedElements: string[];
  adaptedLanguage: string;
}

interface PersonaPerformanceMetrics {
  personaId: string;
  analysisCount: number;
  averageConfidence: number;
  userSatisfactionScore: number;
  expertiseUtilization: Record<string, number>;
  responseTimeMs: number;
  accuracyScore: number;
}

class PersonaAwareCameraService extends EventEmitter {
  private static instance: PersonaAwareCameraService;
  private experienceAI: ExperienceAIService;
  private personaManager: PersonaManager;
  private performanceMetrics: Map<string, PersonaPerformanceMetrics> = new Map();
  private analysisHistory: PersonaAwareAnalysisResult[] = [];
  private maxHistorySize = 100;

  private constructor() {
    super();
    this.experienceAI = ExperienceAIService.getInstance();
    this.personaManager = PersonaManager.getInstance();
    this.setupEventHandlers();
  }

  public static getInstance(): PersonaAwareCameraService {
    if (!PersonaAwareCameraService.instance) {
      PersonaAwareCameraService.instance = new PersonaAwareCameraService();
    }
    return PersonaAwareCameraService.instance;
  }

  // Main Analysis Method
  public async analyzeFrameWithPersona(
    frame: CameraFrame,
    analysisTypes: AnalysisType[],
    niche?: string
  ): Promise<PersonaAwareAnalysisResult> {
    const startTime = Date.now();
    
    try {
      const activePersona = await this.personaManager.getActivePersona();
      if (!activePersona) {
        throw new Error('No active persona found');
      }

      const personaContext = await this.createPersonaContext(activePersona, analysisTypes, niche);
      const baseAnalysis = await this.performPersonaInfluencedAnalysis(frame, analysisTypes, personaContext);
      const personaResponse = await this.generatePersonaResponse(baseAnalysis, personaContext);
      const adaptedOverlays = await this.createPersonaAdaptedOverlays(baseAnalysis.overlayElements, personaContext);
      const personaSpecificInsights = await this.generatePersonaInsights(baseAnalysis, personaContext);

      const result: PersonaAwareAnalysisResult = {
        ...baseAnalysis,
        personaContext,
        personaResponse,
        adaptedOverlays,
        personaSpecificInsights,
        processingTime: Date.now() - startTime,
      };

      await this.updatePerformanceMetrics(activePersona.id, result);
      this.addToHistory(result);
      this.emit('personaAwareAnalysisComplete', result);
      
      return result;
    } catch (error) {
      console.error('Persona-aware analysis failed:', error);
      this.emit('personaAwareAnalysisError', { error, frame, analysisTypes });
      throw error;
    }
  }

  // Persona Context Creation
  private async createPersonaContext(
    persona: AIPersona,
    analysisTypes: AnalysisType[],
    niche?: string
  ): Promise<PersonaAnalysisContext> {
    const relevantExpertise = this.findRelevantExpertise(persona.expertise, analysisTypes, niche);
    const personalityInfluence = this.calculatePersonalityInfluence(persona.personality);
    const contextualPrompt = this.generateContextualPrompt(persona, relevantExpertise, niche);
    const analysisApproach = this.determineAnalysisApproach(persona, relevantExpertise, analysisTypes);

    return {
      activePersona: persona,
      relevantExpertise,
      personalityInfluence,
      contextualPrompt,
      analysisApproach,
    };
  }

  private findRelevantExpertise(
    expertise: ExpertiseDomain[],
    analysisTypes: AnalysisType[],
    niche?: string
  ): ExpertiseDomain[] {
    return expertise.filter(domain => {
      if (niche && domain.domain === niche) return true;
      const relevantAnalysisTypes = this.getRelevantAnalysisTypes(domain.domain);
      return analysisTypes.some(type => relevantAnalysisTypes.includes(type));
    }).sort((a, b) => b.proficiencyLevel - a.proficiencyLevel);
  }

  private getRelevantAnalysisTypes(domain: string): AnalysisType[] {
    const domainAnalysisMap: Record<string, AnalysisType[]> = {
      healthcare: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING],
      education: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.TUTORIAL_MODE],
      programming: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.CONTEXT_ANALYSIS],
      business: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.SCENE_UNDERSTANDING],
      science: [AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING, AnalysisType.CONTEXT_ANALYSIS],
    };
    
    return domainAnalysisMap[domain] || Object.values(AnalysisType);
  }

  private calculatePersonalityInfluence(personality: PersonalityTraits): PersonalityInfluence {
    return {
      analysisDepth: personality.analyticalThinking > 7 ? 'deep' : 
                    personality.analyticalThinking > 4 ? 'moderate' : 'surface',
      explanationStyle: personality.confidence > 7 ? 'detailed' :
                       personality.friendliness > 7 ? 'conversational' : 'concise',
      encouragementLevel: Math.round((personality.nurturing + personality.friendliness) / 2),
      technicalLevel: personality.analyticalThinking > 7 ? 'advanced' :
                     personality.analyticalThinking > 4 ? 'intermediate' : 'beginner',
      interactionTone: personality.formality > 7 ? 'formal' :
                      personality.nurturing > 7 ? 'nurturing' :
                      personality.friendliness > 7 ? 'casual' : 'professional',
    };
  }

  private generateContextualPrompt(
    persona: AIPersona,
    relevantExpertise: ExpertiseDomain[],
    niche?: string
  ): string {
    const expertiseContext = relevantExpertise
      .map(e => `${e.domain} (proficiency: ${e.proficiencyLevel}/10)`)
      .join(', ');
    
    return `You are ${persona.name}, an AI assistant with expertise in: ${expertiseContext}. 
            ${niche ? `You are currently helping with ${niche}-related tasks. ` : ''}
            Your personality traits: confidence (${persona.personality.confidence}/10), 
            friendliness (${persona.personality.friendliness}/10), 
            nurturing (${persona.personality.nurturing}/10). 
            Analyze the visual content and provide insights that reflect your expertise and personality.`;
  }

  private determineAnalysisApproach(
    persona: AIPersona,
    relevantExpertise: ExpertiseDomain[],
    requestedTypes: AnalysisType[]
  ): AnalysisApproach {
    const prioritizedTypes = requestedTypes.sort((a, b) => {
      const aRelevance = this.calculateAnalysisTypeRelevance(a, relevantExpertise);
      const bRelevance = this.calculateAnalysisTypeRelevance(b, relevantExpertise);
      return bRelevance - aRelevance;
    });

    const focusAreas = relevantExpertise.flatMap(e => e.specializations);
    const contextualFilters = this.createContextualFilters(persona, relevantExpertise);
    const expertiseWeighting = relevantExpertise.reduce((acc, expertise) => {
      acc[expertise.domain] = expertise.proficiencyLevel / 10;
      return acc;
    }, {} as Record<string, number>);

    return {
      prioritizedAnalysisTypes: prioritizedTypes,
      focusAreas,
      contextualFilters,
      expertiseWeighting,
    };
  }

  private calculateAnalysisTypeRelevance(
    analysisType: AnalysisType,
    expertise: ExpertiseDomain[]
  ): number {
    return expertise.reduce((total, domain) => {
      const relevantTypes = this.getRelevantAnalysisTypes(domain.domain);
      const isRelevant = relevantTypes.includes(analysisType);
      return total + (isRelevant ? domain.proficiencyLevel : 0);
    }, 0);
  }

  private createContextualFilters(
    persona: AIPersona,
    expertise: ExpertiseDomain[]
  ): string[] {
    const filters: string[] = [];
    
    if (persona.personality.nurturing > 7) {
      filters.push('supportive', 'encouraging');
    }
    
    if (persona.personality.analyticalThinking > 7) {
      filters.push('detailed', 'technical');
    }
    
    expertise.forEach(domain => {
      filters.push(domain.domain);
      filters.push(...domain.specializations);
    });
    
    return filters;
  }

  // Analysis Processing
  private async performPersonaInfluencedAnalysis(
    frame: CameraFrame,
    analysisTypes: AnalysisType[],
    context: PersonaAnalysisContext
  ): Promise<AnalysisResult> {
    const adjustedTypes = context.analysisApproach.prioritizedAnalysisTypes;
    const baseResult = await this.experienceAI.processFrame(frame);
    
    return {
      ...baseResult,
      confidence: this.adjustConfidenceWithPersona(baseResult.confidence, context),
      overlayElements: await this.enhanceOverlaysWithPersona(baseResult.overlayElements, context),
    };
  }

  private adjustConfidenceWithPersona(
    baseConfidence: number,
    context: PersonaAnalysisContext
  ): number {
    const expertiseBoost = context.relevantExpertise.reduce((boost, expertise) => {
      return boost + (expertise.proficiencyLevel / 10) * 0.1;
    }, 0);
    
    const personalityAdjustment = (context.activePersona.personality.confidence / 10) * 0.05;
    
    return Math.min(1.0, baseConfidence + expertiseBoost + personalityAdjustment);
  }

  private async enhanceOverlaysWithPersona(
    baseOverlays: OverlayElement[],
    context: PersonaAnalysisContext
  ): Promise<OverlayElement[]> {
    return baseOverlays.map(overlay => ({
      ...overlay,
      content: this.personalizeOverlayContent(overlay.content, context),
      style: this.adjustOverlayStyle(overlay.style, context),
    }));
  }

  private personalizeOverlayContent(content: string, context: PersonaAnalysisContext): string {
    const personality = context.activePersona.personality;
    
    if (personality.nurturing > 7) {
      const encouragements = ['Great!', 'Excellent!', 'Well done!', 'Perfect!'];
      const randomEncouragement = encouragements[Math.floor(Math.random() * encouragements.length)];
      content = `${randomEncouragement} ${content}`;
    }
    
    if (personality.formality < 4) {
      content = content.replace(/\b(you are|you have)\b/gi, "you're");
      content = content.replace(/\b(it is|it has)\b/gi, "it's");
    }
    
    return content;
  }

  private adjustOverlayStyle(style: any, context: PersonaAnalysisContext): any {
    const personality = context.activePersona.personality;
    
    if (personality.friendliness > 7) {
      return { ...style, color: '#4CAF50' };
    } else if (personality.confidence > 7) {
      return { ...style, color: '#2196F3' };
    }
    
    return style;
  }

  // Public API Methods
  public getPerformanceMetrics(personaId: string): PersonaPerformanceMetrics | undefined {
    return this.performanceMetrics.get(personaId);
  }

  public getAnalysisHistory(): PersonaAwareAnalysisResult[] {
    return [...this.analysisHistory];
  }

  public clearHistory(): void {
    this.analysisHistory = [];
  }

  private setupEventHandlers(): void {
    // Setup event handlers for integration with other services
  }

  public async cleanup(): Promise<void> {
    this.performanceMetrics.clear();
    this.analysisHistory = [];
    this.removeAllListeners();
  }

  // Additional methods will be added in the next part
  private async generatePersonaResponse(
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<PersonaResponse> {
    // Implementation will be added
    return {} as PersonaResponse;
  }

  private async createPersonaAdaptedOverlays(
    baseOverlays: OverlayElement[],
    context: PersonaAnalysisContext
  ): Promise<OverlayElement[]> {
    // Implementation will be added
    return baseOverlays;
  }

  private async generatePersonaInsights(
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<PersonaInsight[]> {
    // Implementation will be added
    return [];
  }

  private async updatePerformanceMetrics(
    personaId: string,
    result: PersonaAwareAnalysisResult
  ): Promise<void> {
    // Implementation will be added
  }

  private addToHistory(result: PersonaAwareAnalysisResult): void {
    this.analysisHistory.push(result);
    if (this.analysisHistory.length > this.maxHistorySize) {
      this.analysisHistory.shift();
    }
  }
}

export default PersonaAwareCameraService;

// Additional implementation methods
export const PersonaAwareCameraUtils = {
  // Response Generation
  generatePersonaResponse: async (
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<PersonaResponse> => {
    const textResponse = await PersonaAwareCameraUtils.generatePersonalizedTextResponse(analysis, context);
    const visualAnnotations = await PersonaAwareCameraUtils.createPersonalizedAnnotations(analysis, context);
    const suggestedActions = await PersonaAwareCameraUtils.generatePersonalizedActions(analysis, context);
    const responseStyle = PersonaAwareCameraUtils.determineResponseStyle(context);
    
    return {
      textResponse,
      visualAnnotations,
      suggestedActions,
      confidenceLevel: analysis.confidence,
      responseStyle,
    };
  },

  generatePersonalizedTextResponse: async (
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<string> => {
    const persona = context.activePersona;
    let response = '';
    
    if (persona.personality.friendliness > 7) {
      response += "Hi there! ";
    } else if (persona.personality.formality > 7) {
      response += "Good day. ";
    }
    
    if (analysis.ocrResults && analysis.ocrResults.length > 0) {
      response += PersonaAwareCameraUtils.generateOCRResponse(analysis.ocrResults, context);
    }
    
    if (analysis.objectDetections && analysis.objectDetections.length > 0) {
      response += PersonaAwareCameraUtils.generateObjectDetectionResponse(analysis.objectDetections, context);
    }
    
    if (persona.personality.nurturing > 7) {
      response += " I'm here to help if you need any clarification!";
    }
    
    return response;
  },

  generateOCRResponse: (ocrResults: any[], context: PersonaAnalysisContext): string => {
    const expertise = context.relevantExpertise;
    const influence = context.personalityInfluence;
    
    let response = "I can see text in the image. ";
    
    if (expertise.some(e => e.domain === 'education')) {
      response += "This looks like educational content. ";
    } else if (expertise.some(e => e.domain === 'programming')) {
      response += "I notice this contains code or technical text. ";
    }
    
    if (influence.explanationStyle === 'detailed') {
      response += `I've identified ${ocrResults.length} text regions with high confidence. `;
    }
    
    return response;
  },

  generateObjectDetectionResponse: (objects: any[], context: PersonaAnalysisContext): string => {
    const expertise = context.relevantExpertise;
    
    let response = `I can identify ${objects.length} objects in this image. `;
    
    if (expertise.some(e => e.domain === 'healthcare')) {
      const medicalObjects = objects.filter(obj => 
        ['pill', 'medicine', 'thermometer', 'stethoscope'].includes(obj.label.toLowerCase())
      );
      if (medicalObjects.length > 0) {
        response += "I notice some medical-related items. ";
      }
    }
    
    return response;
  },

  createPersonalizedAnnotations: async (
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<VisualAnnotation[]> => {
    const annotations: VisualAnnotation[] = [];
    const personality = context.activePersona.personality;
    
    if (analysis.overlayElements) {
      analysis.overlayElements.forEach((overlay, index) => {
        annotations.push({
          id: `annotation-${index}`,
          type: PersonaAwareCameraUtils.determineAnnotationType(overlay, context),
          position: overlay.position,
          content: overlay.content,
          style: PersonaAwareCameraUtils.createPersonalizedAnnotationStyle(personality),
          personaInfluenced: true,
        });
      });
    }
    
    return annotations;
  },

  determineAnnotationType: (
    overlay: OverlayElement,
    context: PersonaAnalysisContext
  ): VisualAnnotation['type'] => {
    const personality = context.activePersona.personality;
    
    if (personality.nurturing > 7) {
      return 'encouragement';
    } else if (personality.analyticalThinking > 7) {
      return 'explanation';
    } else {
      return 'highlight';
    }
  },

  createPersonalizedAnnotationStyle: (personality: PersonalityTraits): AnnotationStyle => {
    return {
      color: personality.friendliness > 7 ? '#4CAF50' : '#2196F3',
      fontSize: personality.confidence > 7 ? 16 : 14,
      fontWeight: personality.confidence > 7 ? 'bold' : 'normal',
      backgroundColor: personality.nurturing > 7 ? '#E8F5E8' : '#E3F2FD',
      borderColor: personality.formality > 7 ? '#666666' : '#CCCCCC',
      opacity: 0.9,
    };
  },

  generatePersonalizedActions: async (
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<SuggestedAction[]> => {
    const actions: SuggestedAction[] = [];
    const expertise = context.relevantExpertise;
    const personality = context.activePersona.personality;
    
    if (expertise.some(e => e.domain === 'education')) {
      actions.push({
        id: 'tutorial-action',
        title: 'Start Tutorial',
        description: 'Get step-by-step guidance on this topic',
        type: 'tutorial',
        priority: 'high',
        personaRecommended: true,
      });
    }
    
    if (expertise.some(e => e.domain === 'programming')) {
      actions.push({
        id: 'code-analysis',
        title: 'Analyze Code',
        description: 'Get detailed code review and suggestions',
        type: 'analysis',
        priority: 'high',
        personaRecommended: true,
      });
    }
    
    if (personality.nurturing > 7) {
      actions.push({
        id: 'save-progress',
        title: 'Save Progress',
        description: 'Save this analysis for later review',
        type: 'save',
        priority: 'medium',
        personaRecommended: true,
      });
    }
    
    return actions;
  },

  determineResponseStyle: (context: PersonaAnalysisContext): ResponseStyleApplication => {
    const personality = context.activePersona.personality;
    const influence = context.personalityInfluence;
    
    return {
      verbosity: influence.explanationStyle === 'detailed' ? 'verbose' :
                influence.explanationStyle === 'conversational' ? 'moderate' : 'minimal',
      technicalDepth: influence.technicalLevel,
      encouragementFrequency: influence.encouragementLevel,
      personalizedElements: PersonaAwareCameraUtils.getPersonalizedElements(context),
      adaptedLanguage: influence.interactionTone,
    };
  },

  getPersonalizedElements: (context: PersonaAnalysisContext): string[] => {
    const elements: string[] = [];
    const personality = context.activePersona.personality;
    
    if (personality.friendliness > 7) elements.push('friendly-greeting');
    if (personality.nurturing > 7) elements.push('encouraging-language');
    if (personality.confidence > 7) elements.push('assertive-statements');
    if (personality.creativity > 7) elements.push('creative-analogies');
    
    return elements;
  },

  // Overlay Adaptation
  createPersonaAdaptedOverlays: async (
    baseOverlays: OverlayElement[],
    context: PersonaAnalysisContext
  ): Promise<OverlayElement[]> => {
    return baseOverlays.map(overlay => ({
      ...overlay,
      content: PersonaAwareCameraUtils.adaptOverlayForPersona(overlay.content, context),
      style: {
        ...overlay.style,
        ...PersonaAwareCameraUtils.getPersonaOverlayStyle(context),
      },
    }));
  },

  adaptOverlayForPersona: (content: string, context: PersonaAnalysisContext): string => {
    const personality = context.activePersona.personality;
    
    if (personality.nurturing > 7 && !content.includes('!')) {
      content += '!';
    }
    
    if (personality.friendliness > 7) {
      content = content.replace(/^/, '✨ ');
    }
    
    return content;
  },

  getPersonaOverlayStyle: (context: PersonaAnalysisContext): Partial<any> => {
    const personality = context.activePersona.personality;
    
    return {
      color: personality.friendliness > 7 ? '#4CAF50' : '#2196F3',
      fontWeight: personality.confidence > 7 ? 'bold' : 'normal',
    };
  },

  // Insights Generation
  generatePersonaInsights: async (
    analysis: AnalysisResult,
    context: PersonaAnalysisContext
  ): Promise<PersonaInsight[]> => {
    const insights: PersonaInsight[] = [];
    
    // Generate expertise-based insights
    for (const expertise of context.relevantExpertise) {
      insights.push({
        type: 'expertise',
        content: `Based on my ${expertise.domain} expertise, I can provide specialized guidance on this content.`,
        relevanceScore: expertise.proficiencyLevel / 10,
        source: expertise.domain,
        actionable: true,
      });
    }
    
    // Generate personality-based insights
    const personality = context.activePersona.personality;
    if (personality.nurturing > 7) {
      insights.push({
        type: 'personality',
        content: 'I notice you might benefit from some encouragement and support with this task.',
        relevanceScore: 0.8,
        source: 'nurturing personality',
        actionable: true,
      });
    }
    
    if (personality.analyticalThinking > 7) {
      insights.push({
        type: 'personality',
        content: 'I can provide detailed technical analysis and break down complex concepts.',
        relevanceScore: 0.9,
        source: 'analytical personality',
        actionable: true,
      });
    }
    
    return insights.sort((a, b) => b.relevanceScore - a.relevanceScore);
  },

  // Performance Metrics
  updatePerformanceMetrics: async (
    personaId: string,
    result: PersonaAwareAnalysisResult,
    metricsMap: Map<string, PersonaPerformanceMetrics>
  ): Promise<void> => {
    const existing = metricsMap.get(personaId) || {
      personaId,
      analysisCount: 0,
      averageConfidence: 0,
      userSatisfactionScore: 0,
      expertiseUtilization: {},
      responseTimeMs: 0,
      accuracyScore: 0,
    };

    existing.analysisCount++;
    existing.averageConfidence = (existing.averageConfidence * (existing.analysisCount - 1) + result.confidence) / existing.analysisCount;
    existing.responseTimeMs = (existing.responseTimeMs * (existing.analysisCount - 1) + result.processingTime) / existing.analysisCount;

    result.personaContext.relevantExpertise.forEach(expertise => {
      existing.expertiseUtilization[expertise.domain] = (existing.expertiseUtilization[expertise.domain] || 0) + 1;
    });

    metricsMap.set(personaId, existing);
  },

  // Validation and Utilities
  validatePersonaContext: (context: PersonaAnalysisContext): boolean => {
    return !!(
      context.activePersona &&
      context.relevantExpertise &&
      context.personalityInfluence &&
      context.contextualPrompt &&
      context.analysisApproach
    );
  },

  calculatePersonaCompatibility: (
    persona: AIPersona,
    analysisTypes: AnalysisType[],
    niche?: string
  ): number => {
    let compatibility = 0;
    
    // Check expertise relevance
    const relevantExpertise = persona.expertise.filter(domain => {
      if (niche && domain.domain === niche) return true;
      return analysisTypes.some(type => {
        const relevantTypes = PersonaAwareCameraUtils.getRelevantAnalysisTypesForDomain(domain.domain);
        return relevantTypes.includes(type);
      });
    });
    
    if (relevantExpertise.length > 0) {
      compatibility += relevantExpertise.reduce((sum, exp) => sum + exp.proficiencyLevel, 0) / relevantExpertise.length / 10;
    }
    
    // Personality factors
    compatibility += persona.personality.confidence / 20; // Confidence helps with analysis
    compatibility += persona.personality.analyticalThinking / 20; // Analytical thinking is valuable
    
    return Math.min(1.0, compatibility);
  },

  getRelevantAnalysisTypesForDomain: (domain: string): AnalysisType[] => {
    const domainAnalysisMap: Record<string, AnalysisType[]> = {
      healthcare: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING],
      education: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.TUTORIAL_MODE],
      programming: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.CONTEXT_ANALYSIS],
      business: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.SCENE_UNDERSTANDING],
      science: [AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING, AnalysisType.CONTEXT_ANALYSIS],
    };
    
    return domainAnalysisMap[domain] || Object.values(AnalysisType);
  },
};

// Export types for external use
export type {
  PersonaAwareAnalysisResult,
  PersonaAnalysisContext,
  PersonaResponse,
  PersonaInsight,
  PersonalityInfluence,
  AnalysisApproach,
  VisualAnnotation,
  SuggestedAction,
  ResponseStyleApplication,
  PersonaPerformanceMetrics,
};
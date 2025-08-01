import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import { Message, Conversation } from '../types/Conversation';
import { AIPersona } from '../types/Persona';
import { AnalysisResult } from '../types/ExperienceAI';
import PersonaManager from './PersonaManager';
import ConversationHistoryService from './ConversationHistoryService';

interface CrossModalMessage extends Message {
  modalityType: 'text' | 'visual' | 'audio' | 'multimodal';
  visualContent?: VisualContent;
  analysisContext?: AnalysisContext;
  transitionMetadata?: TransitionMetadata;
  personaContext?: PersonaContext;
}

interface VisualContent {
  imageData?: string;
  analysisResults?: AnalysisResult;
  overlayElements?: any[];
  cameraMetadata?: {
    timestamp: Date;
    deviceOrientation: string;
    cameraPosition: string;
  };
}

interface AnalysisContext {
  analysisTypes: string[];
  confidence: number;
  processingTime: number;
  niche?: string;
  insights: string[];
}

interface TransitionMetadata {
  fromMode: InteractionMode;
  toMode: InteractionMode;
  transitionReason: TransitionReason;
  contextPreserved: boolean;
  timestamp: Date;
}

interface PersonaContext {
  personaId: string;
  personaName: string;
  adaptationLevel: number;
  consistencyScore: number;
  modeSpecificTraits?: Record<string, any>;
}

interface ConversationContext {
  conversationId: string;
  currentMode: InteractionMode;
  activePersona: AIPersona;
  contextHistory: ContextSnapshot[];
  continuityScore: number;
  lastTransition?: TransitionMetadata;
}

interface ContextSnapshot {
  timestamp: Date;
  mode: InteractionMode;
  content: string;
  personaState: PersonaContext;
  userIntent?: string;
  topicContext?: string[];
}

interface ModeTransition {
  id: string;
  fromMode: InteractionMode;
  toMode: InteractionMode;
  trigger: TransitionTrigger;
  contextBridge: ContextBridge;
  personaAdaptation: PersonaAdaptation;
}

interface ContextBridge {
  preservedElements: string[];
  adaptedElements: string[];
  lostElements: string[];
  bridgeQuality: number;
}

interface PersonaAdaptation {
  traitAdjustments: Record<string, number>;
  responseStyleChanges: string[];
  expertiseEmphasis: string[];
  adaptationReason: string;
}

interface ConversationSuggestion {
  id: string;
  type: 'continuation' | 'clarification' | 'expansion' | 'mode_switch';
  content: string;
  targetMode?: InteractionMode;
  confidence: number;
  personaRelevance: number;
}

enum InteractionMode {
  CHAT = 'chat',
  CAMERA = 'camera',
  COLLABORATION = 'collaboration',
  TUTORIAL = 'tutorial',
  HYBRID = 'hybrid'
}

enum TransitionReason {
  USER_INITIATED = 'user_initiated',
  CONTEXT_DRIVEN = 'context_driven',
  PERSONA_SUGGESTED = 'persona_suggested',
  TASK_COMPLETION = 'task_completion',
  ERROR_RECOVERY = 'error_recovery'
}

enum TransitionTrigger {
  MANUAL = 'manual',
  AUTOMATIC = 'automatic',
  SMART_SUGGESTION = 'smart_suggestion',
  CONTEXT_AWARE = 'context_aware'
}

class CrossModalConversationService extends EventEmitter {
  private static instance: CrossModalConversationService;
  private personaManager: PersonaManager;
  private conversationHistory: ConversationHistoryService;
  private activeContexts: Map<string, ConversationContext> = new Map();
  private transitionHistory: ModeTransition[] = [];
  private encryptionKey = 'cross_modal_conversation_key';
  private storageKey = 'cross_modal_data';
  private maxContextHistory = 50;
  private maxTransitionHistory = 100;

  private constructor() {
    super();
    this.personaManager = PersonaManager.getInstance();
    this.conversationHistory = ConversationHistoryService.getInstance();
    this.loadPersistedData();
    this.setupEventHandlers();
  }

  public static getInstance(): CrossModalConversationService {
    if (!CrossModalConversationService.instance) {
      CrossModalConversationService.instance = new CrossModalConversationService();
    }
    return CrossModalConversationService.instance;
  }

  // Context Preservation
  public async preserveConversationContext(
    conversationId: string,
    currentMode: InteractionMode,
    content: string,
    additionalContext?: any
  ): Promise<void> {
    try {
      const activePersona = await this.personaManager.getActivePersona();
      if (!activePersona) {
        throw new Error('No active persona found');
      }

      let context = this.activeContexts.get(conversationId);
      if (!context) {
        context = {
          conversationId,
          currentMode,
          activePersona,
          contextHistory: [],
          continuityScore: 1.0,
        };
        this.activeContexts.set(conversationId, context);
      }

      const snapshot: ContextSnapshot = {
        timestamp: new Date(),
        mode: currentMode,
        content,
        personaState: {
          personaId: activePersona.id,
          personaName: activePersona.name,
          adaptationLevel: this.calculateAdaptationLevel(activePersona, currentMode),
          consistencyScore: this.calculateConsistencyScore(context, activePersona),
        },
        userIntent: this.extractUserIntent(content, currentMode),
        topicContext: this.extractTopicContext(content, context.contextHistory),
      };

      context.contextHistory.push(snapshot);
      if (context.contextHistory.length > this.maxContextHistory) {
        context.contextHistory.shift();
      }

      context.continuityScore = this.calculateContinuityScore(context);
      await this.persistData();

      this.emit('contextPreserved', { conversationId, snapshot, context });
    } catch (error) {
      console.error('Failed to preserve conversation context:', error);
      this.emit('contextPreservationError', { conversationId, error });
    }
  }

  // Mode Transitions
  public async transitionMode(
    conversationId: string,
    fromMode: InteractionMode,
    toMode: InteractionMode,
    trigger: TransitionTrigger = TransitionTrigger.MANUAL,
    reason: TransitionReason = TransitionReason.USER_INITIATED
  ): Promise<ModeTransition> {
    try {
      const context = this.activeContexts.get(conversationId);
      if (!context) {
        throw new Error('No active conversation context found');
      }

      const contextBridge = await this.createContextBridge(context, fromMode, toMode);
      const personaAdaptation = await this.adaptPersonaForMode(context.activePersona, toMode, context);

      const transition: ModeTransition = {
        id: this.generateTransitionId(),
        fromMode,
        toMode,
        trigger,
        contextBridge,
        personaAdaptation,
      };

      const transitionMetadata: TransitionMetadata = {
        fromMode,
        toMode,
        transitionReason: reason,
        contextPreserved: contextBridge.bridgeQuality > 0.7,
        timestamp: new Date(),
      };

      context.currentMode = toMode;
      context.lastTransition = transitionMetadata;
      context.continuityScore = this.updateContinuityScore(context, contextBridge.bridgeQuality);

      this.transitionHistory.push(transition);
      if (this.transitionHistory.length > this.maxTransitionHistory) {
        this.transitionHistory.shift();
      }

      await this.persistData();

      this.emit('modeTransitioned', { conversationId, transition, context });
      return transition;
    } catch (error) {
      console.error('Failed to transition mode:', error);
      this.emit('modeTransitionError', { conversationId, fromMode, toMode, error });
      throw error;
    }
  }

  // Unified Conversation History
  public async addCrossModalMessage(
    conversationId: string,
    message: Omit<CrossModalMessage, 'id' | 'timestamp'>
  ): Promise<CrossModalMessage> {
    try {
      const fullMessage: CrossModalMessage = {
        ...message,
        id: this.generateMessageId(),
        timestamp: new Date(),
      };

      // Add to conversation history
      await this.conversationHistory.addMessage(conversationId, fullMessage);

      // Update context
      await this.preserveConversationContext(
        conversationId,
        message.modalityType === 'visual' ? InteractionMode.CAMERA : InteractionMode.CHAT,
        message.content
      );

      this.emit('crossModalMessageAdded', { conversationId, message: fullMessage });
      return fullMessage;
    } catch (error) {
      console.error('Failed to add cross-modal message:', error);
      this.emit('messageAddError', { conversationId, error });
      throw error;
    }
  }

  public async getCrossModalHistory(conversationId: string): Promise<CrossModalMessage[]> {
    try {
      const messages = await this.conversationHistory.getMessages(conversationId);
      return messages.map(msg => ({
        ...msg,
        modalityType: this.inferModalityType(msg),
      })) as CrossModalMessage[];
    } catch (error) {
      console.error('Failed to get cross-modal history:', error);
      return [];
    }
  }

  // Context-Aware Suggestions
  public async generateContextSuggestions(
    conversationId: string,
    currentMode: InteractionMode
  ): Promise<ConversationSuggestion[]> {
    try {
      const context = this.activeContexts.get(conversationId);
      if (!context) {
        return [];
      }

      const suggestions: ConversationSuggestion[] = [];

      // Generate continuation suggestions
      const continuationSuggestions = await this.generateContinuationSuggestions(context, currentMode);
      suggestions.push(...continuationSuggestions);

      // Generate mode switch suggestions
      const modeSwitchSuggestions = await this.generateModeSwitchSuggestions(context, currentMode);
      suggestions.push(...modeSwitchSuggestions);

      // Generate clarification suggestions
      const clarificationSuggestions = await this.generateClarificationSuggestions(context);
      suggestions.push(...clarificationSuggestions);

      // Sort by relevance and confidence
      suggestions.sort((a, b) => {
        const scoreA = a.confidence * a.personaRelevance;
        const scoreB = b.confidence * b.personaRelevance;
        return scoreB - scoreA;
      });

      return suggestions.slice(0, 5); // Return top 5 suggestions
    } catch (error) {
      console.error('Failed to generate context suggestions:', error);
      return [];
    }
  }

  // Persona Adaptation
  public async adaptPersonaForMode(
    persona: AIPersona,
    targetMode: InteractionMode,
    context: ConversationContext
  ): Promise<PersonaAdaptation> {
    const adaptation: PersonaAdaptation = {
      traitAdjustments: {},
      responseStyleChanges: [],
      expertiseEmphasis: [],
      adaptationReason: `Adapting for ${targetMode} mode`,
    };

    switch (targetMode) {
      case InteractionMode.CAMERA:
        adaptation.traitAdjustments.analyticalThinking = 0.2;
        adaptation.traitAdjustments.confidence = 0.1;
        adaptation.responseStyleChanges.push('more_visual_descriptions');
        adaptation.responseStyleChanges.push('step_by_step_guidance');
        break;

      case InteractionMode.CHAT:
        adaptation.traitAdjustments.friendliness = 0.1;
        adaptation.traitAdjustments.nurturing = 0.1;
        adaptation.responseStyleChanges.push('conversational_tone');
        adaptation.responseStyleChanges.push('empathetic_responses');
        break;

      case InteractionMode.COLLABORATION:
        adaptation.traitAdjustments.formality = 0.1;
        adaptation.responseStyleChanges.push('collaborative_language');
        adaptation.responseStyleChanges.push('group_awareness');
        break;

      case InteractionMode.TUTORIAL:
        adaptation.traitAdjustments.nurturing = 0.2;
        adaptation.traitAdjustments.analyticalThinking = 0.1;
        adaptation.responseStyleChanges.push('educational_tone');
        adaptation.responseStyleChanges.push('encouraging_feedback');
        break;
    }

    // Emphasize relevant expertise
    const relevantExpertise = this.getRelevantExpertiseForMode(persona, targetMode);
    adaptation.expertiseEmphasis = relevantExpertise.map(exp => exp.domain);

    return adaptation;
  }

  // Utility Methods
  private calculateAdaptationLevel(persona: AIPersona, mode: InteractionMode): number {
    const relevantExpertise = this.getRelevantExpertiseForMode(persona, mode);
    if (relevantExpertise.length === 0) return 0.5;

    const avgProficiency = relevantExpertise.reduce((sum, exp) => sum + exp.proficiencyLevel, 0) / relevantExpertise.length;
    return avgProficiency / 10;
  }

  private calculateConsistencyScore(context: ConversationContext, persona: AIPersona): number {
    if (context.contextHistory.length < 2) return 1.0;

    const recentSnapshots = context.contextHistory.slice(-5);
    const personaConsistency = recentSnapshots.filter(s => s.personaState.personaId === persona.id).length / recentSnapshots.length;
    
    return personaConsistency;
  }

  private calculateContinuityScore(context: ConversationContext): number {
    if (context.contextHistory.length < 2) return 1.0;

    let continuitySum = 0;
    for (let i = 1; i < context.contextHistory.length; i++) {
      const prev = context.contextHistory[i - 1];
      const curr = context.contextHistory[i];
      
      // Calculate topic continuity
      const topicOverlap = this.calculateTopicOverlap(prev.topicContext || [], curr.topicContext || []);
      
      // Calculate persona consistency
      const personaConsistency = prev.personaState.personaId === curr.personaState.personaId ? 1 : 0.5;
      
      // Calculate temporal continuity
      const timeDiff = curr.timestamp.getTime() - prev.timestamp.getTime();
      const temporalContinuity = Math.max(0, 1 - (timeDiff / (1000 * 60 * 30))); // 30 minutes max
      
      continuitySum += (topicOverlap + personaConsistency + temporalContinuity) / 3;
    }

    return continuitySum / (context.contextHistory.length - 1);
  }

  private updateContinuityScore(context: ConversationContext, bridgeQuality: number): number {
    const currentScore = context.continuityScore;
    const newScore = (currentScore * 0.8) + (bridgeQuality * 0.2);
    return Math.max(0, Math.min(1, newScore));
  }

  private async createContextBridge(
    context: ConversationContext,
    fromMode: InteractionMode,
    toMode: InteractionMode
  ): Promise<ContextBridge> {
    const recentContext = context.contextHistory.slice(-3);
    const preservedElements: string[] = [];
    const adaptedElements: string[] = [];
    const lostElements: string[] = [];

    // Analyze what can be preserved across modes
    for (const snapshot of recentContext) {
      if (snapshot.topicContext) {
        for (const topic of snapshot.topicContext) {
          if (this.isTopicRelevantForMode(topic, toMode)) {
            preservedElements.push(topic);
          } else if (this.canTopicBeAdapted(topic, fromMode, toMode)) {
            adaptedElements.push(topic);
          } else {
            lostElements.push(topic);
          }
        }
      }
    }

    const totalElements = preservedElements.length + adaptedElements.length + lostElements.length;
    const bridgeQuality = totalElements > 0 ? 
      (preservedElements.length + adaptedElements.length * 0.7) / totalElements : 0.5;

    return {
      preservedElements,
      adaptedElements,
      lostElements,
      bridgeQuality,
    };
  }

  private extractUserIntent(content: string, mode: InteractionMode): string {
    // Simple intent extraction - in a real implementation, this would be more sophisticated
    const intentKeywords = {
      question: ['what', 'how', 'why', 'when', 'where', 'who', '?'],
      request: ['please', 'can you', 'could you', 'help me'],
      instruction: ['show me', 'explain', 'tell me', 'describe'],
      analysis: ['analyze', 'examine', 'look at', 'check'],
    };

    const lowerContent = content.toLowerCase();
    for (const [intent, keywords] of Object.entries(intentKeywords)) {
      if (keywords.some(keyword => lowerContent.includes(keyword))) {
        return intent;
      }
    }

    return 'unknown';
  }

  private extractTopicContext(content: string, history: ContextSnapshot[]): string[] {
    // Simple topic extraction - in a real implementation, this would use NLP
    const topics: string[] = [];
    
    // Extract from current content
    const words = content.toLowerCase().split(/\s+/);
    const topicWords = words.filter(word => word.length > 4 && !this.isStopWord(word));
    topics.push(...topicWords.slice(0, 3));

    // Consider recent history for context
    const recentTopics = history.slice(-2).flatMap(h => h.topicContext || []);
    const continuingTopics = recentTopics.filter(topic => 
      content.toLowerCase().includes(topic.toLowerCase())
    );
    topics.push(...continuingTopics);

    return [...new Set(topics)]; // Remove duplicates
  }

  private isStopWord(word: string): boolean {
    const stopWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    return stopWords.includes(word.toLowerCase());
  }

  private calculateTopicOverlap(topics1: string[], topics2: string[]): number {
    if (topics1.length === 0 && topics2.length === 0) return 1;
    if (topics1.length === 0 || topics2.length === 0) return 0;

    const set1 = new Set(topics1.map(t => t.toLowerCase()));
    const set2 = new Set(topics2.map(t => t.toLowerCase()));
    const intersection = new Set([...set1].filter(x => set2.has(x)));
    const union = new Set([...set1, ...set2]);

    return intersection.size / union.size;
  }

  private isTopicRelevantForMode(topic: string, mode: InteractionMode): boolean {
    const modeRelevance = {
      [InteractionMode.CHAT]: ['conversation', 'question', 'help', 'advice'],
      [InteractionMode.CAMERA]: ['visual', 'image', 'analyze', 'detect', 'recognize'],
      [InteractionMode.COLLABORATION]: ['share', 'collaborate', 'team', 'group'],
      [InteractionMode.TUTORIAL]: ['learn', 'teach', 'guide', 'step', 'tutorial'],
      [InteractionMode.HYBRID]: [], // All topics relevant
    };

    const relevantKeywords = modeRelevance[mode] || [];
    return relevantKeywords.some(keyword => topic.toLowerCase().includes(keyword));
  }

  private canTopicBeAdapted(topic: string, fromMode: InteractionMode, toMode: InteractionMode): boolean {
    // Topics can generally be adapted between related modes
    const relatedModes = {
      [InteractionMode.CHAT]: [InteractionMode.TUTORIAL, InteractionMode.COLLABORATION],
      [InteractionMode.CAMERA]: [InteractionMode.TUTORIAL, InteractionMode.COLLABORATION],
      [InteractionMode.COLLABORATION]: [InteractionMode.CHAT, InteractionMode.CAMERA],
      [InteractionMode.TUTORIAL]: [InteractionMode.CHAT, InteractionMode.CAMERA],
    };

    return relatedModes[fromMode]?.includes(toMode) || false;
  }

  private getRelevantExpertiseForMode(persona: AIPersona, mode: InteractionMode) {
    // Filter expertise based on mode relevance
    return persona.expertise.filter(exp => {
      switch (mode) {
        case InteractionMode.CAMERA:
          return ['healthcare', 'science', 'programming', 'education'].includes(exp.domain);
        case InteractionMode.CHAT:
          return true; // All expertise relevant for chat
        case InteractionMode.COLLABORATION:
          return ['education', 'business'].includes(exp.domain);
        case InteractionMode.TUTORIAL:
          return ['education', 'programming', 'science'].includes(exp.domain);
        default:
          return true;
      }
    });
  }

  private inferModalityType(message: Message): CrossModalMessage['modalityType'] {
    // Simple inference based on message content
    if (message.content.includes('image') || message.content.includes('camera')) {
      return 'visual';
    }
    if (message.content.includes('audio') || message.content.includes('voice')) {
      return 'audio';
    }
    return 'text';
  }

  // Suggestion Generation Methods
  private async generateContinuationSuggestions(
    context: ConversationContext,
    currentMode: InteractionMode
  ): Promise<ConversationSuggestion[]> {
    const suggestions: ConversationSuggestion[] = [];
    const recentContext = context.contextHistory.slice(-2);

    if (recentContext.length > 0) {
      const lastSnapshot = recentContext[recentContext.length - 1];
      
      if (lastSnapshot.userIntent === 'question') {
        suggestions.push({
          id: this.generateSuggestionId(),
          type: 'continuation',
          content: 'Would you like me to elaborate on that topic?',
          confidence: 0.8,
          personaRelevance: 0.9,
        });
      }

      if (lastSnapshot.topicContext && lastSnapshot.topicContext.length > 0) {
        suggestions.push({
          id: this.generateSuggestionId(),
          type: 'expansion',
          content: `Let's explore more about ${lastSnapshot.topicContext[0]}`,
          confidence: 0.7,
          personaRelevance: 0.8,
        });
      }
    }

    return suggestions;
  }

  private async generateModeSwitchSuggestions(
    context: ConversationContext,
    currentMode: InteractionMode
  ): Promise<ConversationSuggestion[]> {
    const suggestions: ConversationSuggestion[] = [];

    if (currentMode === InteractionMode.CHAT) {
      suggestions.push({
        id: this.generateSuggestionId(),
        type: 'mode_switch',
        content: 'Would you like to use the camera to show me what you\'re working on?',
        targetMode: InteractionMode.CAMERA,
        confidence: 0.6,
        personaRelevance: 0.7,
      });
    }

    if (currentMode === InteractionMode.CAMERA) {
      suggestions.push({
        id: this.generateSuggestionId(),
        type: 'mode_switch',
        content: 'Let\'s continue our conversation in chat mode',
        targetMode: InteractionMode.CHAT,
        confidence: 0.6,
        personaRelevance: 0.7,
      });
    }

    return suggestions;
  }

  private async generateClarificationSuggestions(
    context: ConversationContext
  ): Promise<ConversationSuggestion[]> {
    const suggestions: ConversationSuggestion[] = [];

    if (context.continuityScore < 0.7) {
      suggestions.push({
        id: this.generateSuggestionId(),
        type: 'clarification',
        content: 'I want to make sure I understand correctly. Could you clarify what you\'re looking for?',
        confidence: 0.8,
        personaRelevance: 0.9,
      });
    }

    return suggestions;
  }

  // Data Persistence
  private async persistData(): Promise<void> {
    try {
      const data = {
        activeContexts: Array.from(this.activeContexts.entries()),
        transitionHistory: this.transitionHistory,
      };

      const encryptedData = CryptoJS.AES.encrypt(
        JSON.stringify(data),
        this.encryptionKey
      ).toString();

      await AsyncStorage.setItem(this.storageKey, encryptedData);
    } catch (error) {
      console.error('Failed to persist cross-modal data:', error);
    }
  }

  private async loadPersistedData(): Promise<void> {
    try {
      const encryptedData = await AsyncStorage.getItem(this.storageKey);
      if (encryptedData) {
        const decryptedData = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey).toString(CryptoJS.enc.Utf8);
        const data = JSON.parse(decryptedData);

        // Restore active contexts
        this.activeContexts = new Map(data.activeContexts || []);
        
        // Restore transition history
        this.transitionHistory = data.transitionHistory || [];
      }
    } catch (error) {
      console.error('Failed to load persisted cross-modal data:', error);
    }
  }

  // ID Generation
  private generateTransitionId(): string {
    return `transition_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateSuggestionId(): string {
    return `suggestion_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  // Event Handlers
  private setupEventHandlers(): void {
    // Setup event handlers for integration with other services
  }

  // Public API Methods
  public getActiveContext(conversationId: string): ConversationContext | undefined {
    return this.activeContexts.get(conversationId);
  }

  public getTransitionHistory(): ModeTransition[] {
    return [...this.transitionHistory];
  }

  public async cleanup(): Promise<void> {
    this.activeContexts.clear();
    this.transitionHistory = [];
    await this.persistData();
    this.removeAllListeners();
  }
}

export default CrossModalConversationService;
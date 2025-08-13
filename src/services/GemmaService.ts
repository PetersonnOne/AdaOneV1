import {
  InferenceOptions,
  Message,
  ConversationContext,
  ModelInfo,
  createMessage,
  createConversationContext,
  isContextValid,
  trimContextToWindow,
  ErrorType,
  createInferenceError,
  createModelLoadError,
  createAppError,
  ErrorSeverity,
} from '../types';
import { APP_CONFIG, DEFAULT_INFERENCE_OPTIONS } from '../utils/constants';
import { modelManager } from './ModelManager';
import { performanceService } from './PerformanceService';
import GemmaNative, { EVENTS } from '../native/GemmaNative';
import type { 
  TextInferenceRequest, 
  InferenceResult as NativeInferenceResult,
  PerformanceMode,
  PersonaConfig,
  StreamingTokenEvent
} from '../native/GemmaNative.types';

export interface GemmaService {
  // Model lifecycle
  loadModel(modelPath: string): Promise<void>;
  unloadModel(): Promise<void>;
  isModelLoaded(): boolean;
  getModelInfo(): ModelInfo | null;
  
  // Text generation
  generateResponse(prompt: string, options?: InferenceOptions): Promise<string>;
  generateResponseWithContext(
    messages: Message[], 
    options?: InferenceOptions
  ): Promise<string>;
  
  // Context management
  createContext(messages: Message[]): ConversationContext;
  updateContext(context: ConversationContext, newMessage: Message): ConversationContext;
  validateContext(context: ConversationContext): boolean;
  
  // Model management
  switchModel(modelId: string): Promise<void>;
  getCurrentModelId(): string | null;
  
  // Performance monitoring
  getInferenceStats(): InferenceStats;
  resetStats(): void;
}

export interface InferenceStats {
  totalInferences: number;
  successfulInferences: number;
  failedInferences: number;
  averageResponseTime: number;
  averageTokensPerSecond: number;
  totalTokensGenerated: number;
  contextRetentionAccuracy: number;
}

class GemmaServiceImpl implements GemmaService {
  private currentModel: ModelInfo | null = null;
  private currentModelId: string | null = null;
  private isLoaded = false;
  private modelPath: string | null = null;
  private activePersona: PersonaConfig | null = null;
  
  // Inference statistics
  private stats: InferenceStats = {
    totalInferences: 0,
    successfulInferences: 0,
    failedInferences: 0,
    averageResponseTime: 0,
    averageTokensPerSecond: 0,
    totalTokensGenerated: 0,
    contextRetentionAccuracy: 1.0,
  };

  // Context management
  private activeContexts: Map<string, ConversationContext> = new Map();
  
  // Native bridge listeners
  private nativeListeners: any[] = [];
  private streamingCallbacks: Map<string, (token: string) => void> = new Map();

  constructor() {
    // Initialize service with native bridge
    this.initializeService();
    this.setupNativeListeners();
  }

  private async initializeService(): Promise<void> {
    try {
      console.log('GemmaService initialized with native bridge integration');
      
      // Set optimal performance mode for mobile devices
      const performanceMode: PerformanceMode = {
        useGPU: true,
        useNNAPI: true, // Android
        metalDelegate: true, // iOS
        cpuThreads: 4,
        memoryOptimization: true
      };
      
      await GemmaNative.setPerformanceMode(performanceMode);
      console.log('Performance mode configured for mobile optimization');
    } catch (error) {
      console.error('Failed to initialize GemmaService:', error);
    }
  }

  private setupNativeListeners(): void {
    // Set up streaming token listener
    const tokenListener = GemmaNative.addStreamingTokenListener((event: StreamingTokenEvent) => {
      const callback = this.streamingCallbacks.get('current');
      if (callback) {
        callback(event.token);
      }
    });
    this.nativeListeners.push(tokenListener);

    // Set up inference result listener
    const resultListener = GemmaNative.addInferenceResultListener((result: NativeInferenceResult) => {
      // Update statistics with real metrics
      if (result.responseTimeMs && result.tokensPerSecond) {
        this.updateInferenceStats(result.responseTimeMs, result.tokens?.length || 0, true);
      }
    });
    this.nativeListeners.push(resultListener);

    // Set up performance monitoring
    const performanceListener = GemmaNative.addPerformanceUpdateListener((metrics) => {
      // Integration with existing performance service
      performanceService.recordInference(
        metrics.inferenceTimeMs,
        0, // token count handled separately
        this.currentModelId || undefined
      );
    });
    this.nativeListeners.push(performanceListener);

    // Set up error handling
    const errorListener = GemmaNative.addErrorListener((error) => {
      console.error('Native Gemma Error:', error);
      this.stats.failedInferences++;
    });
    this.nativeListeners.push(errorListener);
  }

  // Model lifecycle - Now using native bridge
  async loadModel(modelPath: string): Promise<void> {
    try {
      if (this.isLoaded && this.modelPath === modelPath) {
        console.log('Model already loaded at the same path');
        return;
      }

      // Unload current model if loaded
      if (this.isLoaded) {
        await this.unloadModel();
      }

      console.log(`Loading Gemma 3n model from: ${modelPath}`);
      const startTime = Date.now();

      // Get model info
      const modelId = this.extractModelIdFromPath(modelPath);
      const modelInfo = modelManager.getModelInfo(modelId);
      
      if (!modelInfo) {
        throw createModelLoadError(
          modelId,
          'Model information not found',
          'Unable to load model information.',
          modelPath
        );
      }

      // Check system requirements
      const hasEnoughMemory = await this.checkMemoryRequirements(modelInfo);
      if (!hasEnoughMemory) {
        throw createModelLoadError(
          modelId,
          'Insufficient memory for model',
          'Not enough memory to load this model. Try closing other apps or using a smaller model.',
          modelPath,
          modelInfo.memoryRequirement,
          await this.getAvailableMemory()
        );
      }

      // Load model using native bridge
      const loadResult = await GemmaNative.loadModel(modelPath, {
        useAsset: true,
        modelId: modelId,
        performanceMode: {
          useGPU: true,
          useNNAPI: true,
          metalDelegate: true,
          cpuThreads: 4,
          memoryOptimization: true
        }
      });

      if (!loadResult.success) {
        throw createModelLoadError(
          modelId,
          loadResult.message || 'Model loading failed',
          'Failed to load the AI model through native bridge.',
          modelPath
        );
      }

      // Update state
      this.currentModel = modelInfo;
      this.currentModelId = modelId;
      this.modelPath = modelPath;
      this.isLoaded = true;

      const loadTime = Date.now() - startTime;
      console.log(`Gemma 3n model loaded successfully in ${loadTime}ms`);
      console.log(`Memory usage: ${loadResult.memoryUsageMB}MB`);

      // Record performance metrics
      await performanceService.recordInference(loadTime, 0, modelId);
      
      // Track quality metrics
      performanceService.trackQualityMetrics(1.0, true); // Successful load

      // Validate load time against targets
      const target = APP_CONFIG.GEMMA_3N_MAX_RESPONSE_TIME;
      
      if (loadTime > APP_CONFIG.MODEL_LOADING_TIME) {
        console.warn(`Model loading time (${loadTime}ms) exceeded target (${APP_CONFIG.MODEL_LOADING_TIME}ms)`);
      }

    } catch (error) {
      this.isLoaded = false;
      this.currentModel = null;
      this.currentModelId = null;
      this.modelPath = null;

      // Track failed load
      performanceService.trackQualityMetrics(0, false);
      this.stats.failedInferences++;

      if (error instanceof Error) {
        throw createModelLoadError(
          this.currentModelId || 'unknown',
          `Model loading failed: ${error.message}`,
          'Failed to load the AI model. Please try again or select a different model.',
          modelPath
        );
      }
      throw error;
    }
  }

  async unloadModel(): Promise<void> {
    try {
      if (!this.isLoaded) {
        console.log('No model to unload');
        return;
      }

      console.log(`Unloading model: ${this.currentModelId}`);

      // Unload model using native bridge
      await GemmaNative.unloadModel();

      // Clear state
      this.currentModel = null;
      this.currentModelId = null;
      this.modelPath = null;
      this.isLoaded = false;
      this.activePersona = null;

      // Clear active contexts
      this.activeContexts.clear();

      console.log('Gemma 3n model unloaded successfully');

    } catch (error) {
      console.error('Error during model unloading:', error);
      // Force clear state even if unloading fails
      this.isLoaded = false;
      this.currentModel = null;
      this.currentModelId = null;
      this.modelPath = null;
      this.activePersona = null;
    }
  }

  isModelLoaded(): boolean {
    return this.isLoaded;
  }

  getModelInfo(): ModelInfo | null {
    return this.currentModel;
  }

  // Text generation - Now using real Gemma 3n inference
  async generateResponse(prompt: string, options?: InferenceOptions): Promise<string> {
    if (!this.isLoaded || !this.currentModel) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'No model loaded',
        'Please load a model before generating responses.',
        prompt,
        this.currentModelId || undefined
      );
    }

    const startTime = Date.now();
    const inferenceOptions = { ...DEFAULT_INFERENCE_OPTIONS, ...options };

    try {
      // Validate input
      if (!prompt || prompt.trim().length === 0) {
        throw createInferenceError(
          ErrorType.INFERENCE_ERROR,
          'Empty prompt provided',
          'Please provide a valid message.',
          prompt,
          this.currentModelId || undefined
        );
      }

      if (prompt.length > 10000) {
        throw createInferenceError(
          ErrorType.INFERENCE_ERROR,
          'Prompt too long',
          'Please provide a shorter message.',
          prompt,
          this.currentModelId || undefined
        );
      }

      // Check performance conditions
      await this.checkInferenceConditions();

      // Build request for native bridge - always include "Ada" persona
      const request: TextInferenceRequest = {
        text: prompt,
        persona: "Ada", // Always use "Ada" as specified for native module
        stream: false, // Non-streaming for this method
        maxTokens: inferenceOptions.maxTokens,
        temperature: inferenceOptions.temperature,
        topP: inferenceOptions.topP,
        topK: inferenceOptions.topK
      };

      // Generate response using native Gemma 3n
      const result = await GemmaNative.inferText(request);
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      const tokenCount = result.tokens?.length || this.estimateTokenCount(result.text || '');

      // Update statistics with real metrics
      this.updateInferenceStats(
        result.responseTimeMs || responseTime, 
        tokenCount, 
        true
      );

      // Record performance metrics
      await performanceService.recordInference(
        result.responseTimeMs || responseTime, 
        tokenCount, 
        this.currentModelId || undefined
      );

      // Validate response time against targets
      const target = APP_CONFIG.GEMMA_3N_MAX_RESPONSE_TIME;

      if ((result.responseTimeMs || responseTime) > target) {
        console.warn(`Response time (${result.responseTimeMs || responseTime}ms) exceeded target (${target}ms)`);
      }

      // Log performance metrics
      if (result.tokensPerSecond) {
        console.log(`Gemma 3n inference: ${result.tokensPerSecond.toFixed(2)} tokens/sec`);
      }

      return result.text || '';

    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.updateInferenceStats(responseTime, 0, false);

      if (error instanceof Error) {
        // Check for timeout
        if (responseTime > 30000) { // 30 second timeout
          throw createInferenceError(
            ErrorType.INFERENCE_TIMEOUT,
            'Response generation timed out',
            'The response is taking too long. Please try a shorter message.',
            prompt,
            this.currentModelId || undefined,
            inferenceOptions
          );
        }

        // Check for memory issues
        if (error.message.includes('memory') || error.message.includes('OOM')) {
          throw createInferenceError(
            ErrorType.INFERENCE_OUT_OF_MEMORY,
            'Out of memory during inference',
            'Not enough memory to generate response. Try closing other apps or using a smaller model.',
            prompt,
            this.currentModelId || undefined,
            inferenceOptions
          );
        }

        throw createInferenceError(
          ErrorType.INFERENCE_ERROR,
          `Gemma 3n inference failed: ${error.message}`,
          'Failed to generate response. Please try again.',
          prompt,
          this.currentModelId || undefined,
          inferenceOptions
        );
      }
      throw error;
    }
  }

  async generateResponseWithContext(
    messages: Message[], 
    options?: InferenceOptions
  ): Promise<string> {
    if (!this.isLoaded || !this.currentModel) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'No model loaded',
        'Please load a model before generating responses.'
      );
    }

    try {
      // Create or update context
      const context = this.createContext(messages);
      
      // Validate context
      if (!this.validateContext(context)) {
        throw createInferenceError(
          ErrorType.INFERENCE_ERROR,
          'Invalid conversation context',
          'Unable to process conversation history.'
        );
      }

      // Build prompt from context
      const prompt = this.buildPromptFromContext(context);
      
      // Generate response
      const response = await this.generateResponse(prompt, options);
      
      // Update context with response
      const assistantMessage = createMessage('assistant', response);
      this.updateContext(context, assistantMessage);

      return response;

    } catch (error) {
      if (error instanceof Error) {
        throw createInferenceError(
          ErrorType.INFERENCE_ERROR,
          `Context-based inference failed: ${error.message}`,
          'Failed to generate response with conversation context.'
        );
      }
      throw error;
    }
  }

  // Context management
  createContext(messages: Message[]): ConversationContext {
    const contextWindow = Math.max(APP_CONFIG.MIN_CONTEXT_MESSAGES, 10);
    return createConversationContext(messages, contextWindow);
  }

  updateContext(context: ConversationContext, newMessage: Message): ConversationContext {
    const updatedMessages = [...context.messageHistory, newMessage];
    return {
      ...context,
      messageHistory: updatedMessages.slice(-context.contextWindow),
      contextTokens: this.calculateContextTokens(updatedMessages.slice(-context.contextWindow)),
      lastAccessTime: new Date(),
    };
  }

  validateContext(context: ConversationContext): boolean {
    return isContextValid(context) && context.messageHistory.length > 0;
  }

  // Model management
  async switchModel(modelId: string): Promise<void> {
    try {
      console.log(`Switching to model: ${modelId}`);

      // Get model path
      const modelPath = await modelManager.getModelPath(modelId);
      if (!modelPath) {
        throw createAppError(
          ErrorType.MODEL_NOT_FOUND,
          ErrorSeverity.HIGH,
          `Model not found: ${modelId}`,
          'The requested model is not installed. Please download it first.'
        );
      }

      // Load the new model
      await this.loadModel(modelPath);

      console.log(`Successfully switched to model: ${modelId}`);

    } catch (error) {
      if (error instanceof Error) {
        throw createAppError(
          ErrorType.MODEL_LOAD_ERROR,
          ErrorSeverity.HIGH,
          `Failed to switch model: ${error.message}`,
          'Unable to switch to the requested model. Please try again.'
        );
      }
      throw error;
    }
  }

  getCurrentModelId(): string | null {
    return this.currentModelId;
  }

  // New methods for enhanced functionality
  
  // Streaming response generation
  async generateStreamingResponse(
    prompt: string, 
    options?: InferenceOptions,
    onToken?: (token: string) => void
  ): Promise<string> {
    if (!this.isLoaded || !this.currentModel) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'No model loaded',
        'Please load a model before generating responses.',
        prompt,
        this.currentModelId || undefined
      );
    }

    try {
      const inferenceOptions = { ...DEFAULT_INFERENCE_OPTIONS, ...options };
      let fullResponse = '';

      // Set up streaming callback
      if (onToken) {
        this.streamingCallbacks.set('current', (token: string) => {
          fullResponse += token;
          onToken(token);
        });
      }

      // Build streaming request - always include "Ada" persona
      const request: TextInferenceRequest = {
        text: prompt,
        persona: "Ada", // Always use "Ada" as specified for native module
        stream: true,
        maxTokens: inferenceOptions.maxTokens,
        temperature: inferenceOptions.temperature,
        topP: inferenceOptions.topP,
        topK: inferenceOptions.topK
      };

      // Generate streaming response
      const result = await GemmaNative.inferText(request);
      
      // Clean up callback
      this.streamingCallbacks.delete('current');

      // Update statistics
      const tokenCount = result.tokens?.length || this.estimateTokenCount(result.text || '');
      this.updateInferenceStats(result.responseTimeMs || 0, tokenCount, true);

      return result.text || fullResponse;

    } catch (error) {
      this.streamingCallbacks.delete('current');
      throw error;
    }
  }

  // Persona management
  async activatePersona(persona: PersonaConfig): Promise<void> {
    if (!this.isLoaded) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'No model loaded',
        'Please load a model before activating a persona.'
      );
    }

    try {
      await GemmaNative.activatePersona(persona);
      this.activePersona = persona;
      console.log(`Persona activated: ${persona.name}`);
    } catch (error) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        `Failed to activate persona: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'Unable to activate the selected persona.'
      );
    }
  }

  async deactivatePersona(): Promise<void> {
    try {
      await GemmaNative.deactivatePersona();
      this.activePersona = null;
      console.log('Persona deactivated');
    } catch (error) {
      console.warn('Failed to deactivate persona:', error);
    }
  }

  getActivePersona(): PersonaConfig | null {
    return this.activePersona;
  }

  // Multimodal inference for ExperienceAI
  async generateMultimodalResponse(
    text?: string,
    imageUri?: string,
    options?: InferenceOptions & {
      analysisTypes?: Array<'ocr' | 'object_detection' | 'scene_understanding'>;
      overlayMode?: boolean;
      tutorialMode?: boolean;
    }
  ): Promise<{
    text: string;
    visualAnalysis?: any;
    overlayElements?: any[];
  }> {
    if (!this.isLoaded || !this.currentModel) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'No model loaded',
        'Please load a model before generating responses.'
      );
    }

    try {
      const request = {
        text,
        image: imageUri ? { uri: imageUri } : undefined,
        persona: "Ada", // Always use "Ada" as specified for native module
        stream: false,
        analysisTypes: options?.analysisTypes || ['ocr', 'object_detection', 'scene_understanding'],
        overlayMode: options?.overlayMode || false,
        tutorialMode: options?.tutorialMode || false
      };

      const result = await GemmaNative.inferMultimodal(request);

      return {
        text: result.text || '',
        visualAnalysis: result.modalities?.image,
        overlayElements: result.modalities?.image?.overlayElements
      };

    } catch (error) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        `Multimodal inference failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'Failed to process multimodal input.'
      );
    }
  }

  // Audio processing
  async startAudioStream(sampleRate: number = 16000): Promise<void> {
    if (!this.isLoaded) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'No model loaded',
        'Please load a model before starting audio stream.'
      );
    }

    try {
      await GemmaNative.startAudioStream({
        sampleRate,
        channels: 1,
        bufferSizeMs: 100,
        enableVAD: true,
        noiseReduction: true
      });
      console.log('Audio stream started');
    } catch (error) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        `Failed to start audio stream: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'Unable to start audio processing.'
      );
    }
  }

  async stopAudioStream(): Promise<void> {
    try {
      await GemmaNative.stopAudioStream();
      console.log('Audio stream stopped');
    } catch (error) {
      console.warn('Failed to stop audio stream:', error);
    }
  }

  async processAudioFrame(pcmData: string, sampleRate: number): Promise<boolean> {
    try {
      return await GemmaNative.pushAudioFrame({
        pcmBase64: pcmData,
        sampleRate,
        channels: 1,
        timestamp: Date.now()
      });
    } catch (error) {
      console.error('Failed to process audio frame:', error);
      return false;
    }
  }

  // Performance monitoring
  getInferenceStats(): InferenceStats {
    return { ...this.stats };
  }

  resetStats(): void {
    this.stats = {
      totalInferences: 0,
      successfulInferences: 0,
      failedInferences: 0,
      averageResponseTime: 0,
      averageTokensPerSecond: 0,
      totalTokensGenerated: 0,
      contextRetentionAccuracy: 1.0,
    };
  }

  // Private helper methods
  private async validateModelFile(modelPath: string): Promise<boolean> {
    try {
      // In a real implementation, this would check file existence and accessibility
      // For now, simulate validation
      return Math.random() > 0.1; // 90% success rate
    } catch (error) {
      return false;
    }
  }

  private extractModelIdFromPath(modelPath: string): string {
    // Extract model ID from file path
    const filename = modelPath.split('/').pop() || '';
    if (filename.includes('3n')) return APP_CONFIG.MODELS.GEMMA_3N.id;
    if (filename.includes('2b')) return APP_CONFIG.MODELS.GEMMA_2B.id;
    if (filename.includes('7b')) return APP_CONFIG.MODELS.GEMMA_7B.id;
    return 'unknown';
  }

  private async checkMemoryRequirements(modelInfo: ModelInfo): Promise<boolean> {
    const availableMemory = await this.getAvailableMemory();
    return availableMemory >= modelInfo.memoryRequirement;
  }

  private async getAvailableMemory(): Promise<number> {
    // In a real implementation, this would check actual available memory
    // For now, simulate available memory
    return 3000; // 3GB available
  }

  // Removed simulation methods - now using real native bridge

  private async checkInferenceConditions(): Promise<void> {
    // Check battery level
    const currentMetrics = await performanceService.getCurrentMetrics();
    
    if (currentMetrics.batteryLevel < 5) {
      throw createInferenceError(
        ErrorType.INFERENCE_ERROR,
        'Battery too low for inference',
        'Battery level is too low. Please charge your device.'
      );
    }

    // Check memory pressure
    const memoryLimit = this.currentModelId?.includes('7b') 
      ? APP_CONFIG.GEMMA_7B_MEMORY_LIMIT 
      : this.currentModelId?.includes('3n')
      ? APP_CONFIG.GEMMA_3N_MEMORY_LIMIT
      : APP_CONFIG.GEMMA_2B_MEMORY_LIMIT;

    if (currentMetrics.memoryUsage > memoryLimit * 0.9) {
      throw createInferenceError(
        ErrorType.INFERENCE_OUT_OF_MEMORY,
        'Memory pressure too high',
        'Not enough memory available. Try closing other apps.'
      );
    }
  }

  // Removed simulation method - now using real Gemma 3n inference

  private buildPromptFromContext(context: ConversationContext): string {
    // Build a prompt from conversation history
    let prompt = "Conversation history:\n";
    
    context.messageHistory.forEach((message, index) => {
      const role = message.role === 'user' ? 'Human' : 'Assistant';
      prompt += `${role}: ${message.content}\n`;
    });

    prompt += "Assistant:";
    return prompt;
  }

  private calculateContextTokens(messages: Message[]): number {
    // Rough estimation: 1 token ≈ 4 characters
    return messages.reduce((total, message) => {
      return total + Math.ceil(message.content.length / 4);
    }, 0);
  }

  private estimateTokenCount(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  private updateInferenceStats(responseTime: number, tokenCount: number, success: boolean): void {
    this.stats.totalInferences++;
    
    if (success) {
      this.stats.successfulInferences++;
      this.stats.totalTokensGenerated += tokenCount;
      
      // Update average response time
      this.stats.averageResponseTime = 
        (this.stats.averageResponseTime * (this.stats.successfulInferences - 1) + responseTime) / 
        this.stats.successfulInferences;
      
      // Update average tokens per second
      if (responseTime > 0) {
        const tokensPerSecond = (tokenCount / responseTime) * 1000;
        this.stats.averageTokensPerSecond = 
          (this.stats.averageTokensPerSecond * (this.stats.successfulInferences - 1) + tokensPerSecond) / 
          this.stats.successfulInferences;
      }
    } else {
      this.stats.failedInferences++;
    }
  }

  // Cleanup method
  dispose(): void {
    // Clean up native listeners
    this.nativeListeners.forEach(listener => {
      GemmaNative.removeListener(listener);
    });
    this.nativeListeners = [];
    
    // Clean up streaming callbacks
    this.streamingCallbacks.clear();
    
    // Unload model and clean up
    this.unloadModel();
    this.activeContexts.clear();
    this.resetStats();
    
    // Dispose native bridge
    GemmaNative.dispose();
  }
}

// Export singleton instance
export const gemmaService: GemmaService = new GemmaServiceImpl();
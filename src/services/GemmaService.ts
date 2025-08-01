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

  constructor() {
    // Initialize service
    this.initializeService();
  }

  private async initializeService(): Promise<void> {
    try {
      // In a real implementation, this would initialize TensorFlow Lite
      console.log('GemmaService initialized');
    } catch (error) {
      console.error('Failed to initialize GemmaService:', error);
    }
  }

  // Model lifecycle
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

      console.log(`Loading model from: ${modelPath}`);
      const startTime = Date.now();

      // Validate model file exists and is accessible
      const modelExists = await this.validateModelFile(modelPath);
      if (!modelExists) {
        throw createModelLoadError(
          this.currentModelId || 'unknown',
          'Model file not found or inaccessible',
          'The model file could not be found. Please ensure it is downloaded.',
          modelPath
        );
      }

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

      // Simulate model loading (in real implementation, use TensorFlow Lite)
      await this.simulateModelLoading(modelInfo);

      // Update state
      this.currentModel = modelInfo;
      this.currentModelId = modelId;
      this.modelPath = modelPath;
      this.isLoaded = true;

      const loadTime = Date.now() - startTime;
      console.log(`Model loaded successfully in ${loadTime}ms`);

      // Record performance metrics
      await performanceService.recordInference(loadTime, 0, modelId);
      
      // Track quality metrics
      performanceService.trackQualityMetrics(1.0, true); // Successful load

      // Validate load time against targets
      const target = modelId.includes('7b') 
        ? APP_CONFIG.GEMMA_7B_MAX_RESPONSE_TIME 
        : APP_CONFIG.GEMMA_2B_MAX_RESPONSE_TIME;
      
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

      // In a real implementation, this would free TensorFlow Lite resources
      await this.simulateModelUnloading();

      // Clear state
      this.currentModel = null;
      this.currentModelId = null;
      this.modelPath = null;
      this.isLoaded = false;

      // Clear active contexts
      this.activeContexts.clear();

      console.log('Model unloaded successfully');

    } catch (error) {
      console.error('Error during model unloading:', error);
      // Force clear state even if unloading fails
      this.isLoaded = false;
      this.currentModel = null;
      this.currentModelId = null;
      this.modelPath = null;
    }
  }

  isModelLoaded(): boolean {
    return this.isLoaded;
  }

  getModelInfo(): ModelInfo | null {
    return this.currentModel;
  }

  // Text generation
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

      // Generate response (simulated)
      const response = await this.simulateInference(prompt, inferenceOptions);
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      const tokenCount = this.estimateTokenCount(response);

      // Update statistics
      this.updateInferenceStats(responseTime, tokenCount, true);

      // Record performance metrics
      await performanceService.recordInference(responseTime, tokenCount, this.currentModelId || undefined);

      // Validate response time against targets
      const target = this.currentModelId?.includes('7b') 
        ? APP_CONFIG.GEMMA_7B_MAX_RESPONSE_TIME 
        : APP_CONFIG.GEMMA_2B_MAX_RESPONSE_TIME;

      if (responseTime > target) {
        console.warn(`Response time (${responseTime}ms) exceeded target (${target}ms)`);
      }

      return response;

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
          `Inference failed: ${error.message}`,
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

  private async simulateModelLoading(modelInfo: ModelInfo): Promise<void> {
    // Simulate loading time based on model size
    const loadingTime = modelInfo.id.includes('7b') ? 2000 : 1000; // 2s for 7B, 1s for 2B
    
    await new Promise(resolve => setTimeout(resolve, loadingTime));
    
    // Simulate potential loading failure (5% chance)
    if (Math.random() < 0.05) {
      throw new Error('Model loading failed due to memory constraints');
    }
  }

  private async simulateModelUnloading(): Promise<void> {
    // Simulate unloading time
    await new Promise(resolve => setTimeout(resolve, 500));
  }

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
      : APP_CONFIG.GEMMA_2B_MEMORY_LIMIT;

    if (currentMetrics.memoryUsage > memoryLimit * 0.9) {
      throw createInferenceError(
        ErrorType.INFERENCE_OUT_OF_MEMORY,
        'Memory pressure too high',
        'Not enough memory available. Try closing other apps.'
      );
    }
  }

  private async simulateInference(prompt: string, options: InferenceOptions): Promise<string> {
    // Simulate inference time based on model and settings
    const baseTime = this.currentModelId?.includes('7b') ? 3000 : 1500;
    const tokenMultiplier = (options.maxTokens || 256) / 256;
    const inferenceTime = baseTime * tokenMultiplier;

    await new Promise(resolve => setTimeout(resolve, inferenceTime));

    // Simulate potential inference failure (2% chance)
    if (Math.random() < 0.02) {
      throw new Error('Inference failed due to model error');
    }

    // Generate simulated response
    const responses = [
      "I understand your question. Let me provide a helpful response based on the context you've provided.",
      "That's an interesting point. Here's my perspective on the matter you've raised.",
      "I can help you with that. Based on what you've shared, I would suggest the following approach.",
      "Thank you for your question. Let me break this down and provide a comprehensive answer.",
      "I see what you're asking about. Here's some information that might be useful for your situation.",
    ];

    const baseResponse = responses[Math.floor(Math.random() * responses.length)];
    
    // Adjust response length based on maxTokens
    const targetLength = Math.min((options.maxTokens || 256) * 4, 1000); // Rough token-to-char conversion
    if (baseResponse.length < targetLength) {
      return baseResponse + " " + "This is additional content to match the requested response length. ".repeat(
        Math.floor((targetLength - baseResponse.length) / 80)
      );
    }

    return baseResponse.substring(0, targetLength);
  }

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
    this.unloadModel();
    this.activeContexts.clear();
    this.resetStats();
  }
}

// Export singleton instance
export const gemmaService: GemmaService = new GemmaServiceImpl();
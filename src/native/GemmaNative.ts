// src/native/GemmaNative.ts
// Native wrapper for Gemma 3n integration with Enhanced AI Platform
// Integrates with existing services and architecture
//
// Sample Usage:
//
// // Load model
// const result = await GemmaNative.loadModel('models/gemma-3n-e2b-it-int4.task', {
//   useAsset: true,
//   modelId: 'gemma-3n'
// });
//
// // Text inference with Ada persona
// const response = await GemmaNative.inferText({
//   text: "Hello Ada, how are you today?",
//   persona: "Ada",
//   stream: true,
//   temperature: 0.7
// });
//
// // Image analysis for ExperienceAI
// const analysis = await GemmaNative.inferMultimodal({
//   text: "What do you see in this image?",
//   image: { uri: "file://path/to/image.jpg" },
//   persona: "Ada",
//   analysisTypes: ['ocr', 'object_detection', 'scene_understanding'],
//   overlayMode: true
// });
//
// // Audio streaming for voice conversations
// await GemmaNative.startAudioStream({ sampleRate: 16000, channels: 1 });
// await GemmaNative.pushAudioFrame({ pcmBase64: audioData, sampleRate: 16000, channels: 1 });
// await GemmaNative.stopAudioStream();
//
// // Event listeners for streaming responses
// const tokenListener = GemmaNative.addStreamingTokenListener((event) => {
//   console.log('Token:', event.token, 'Index:', event.tokenIndex);
// });
//
// const resultListener = GemmaNative.addInferenceResultListener((result) => {
//   console.log('Final result:', result.text);
// });
//
// // Cleanup
// GemmaNative.removeListener(tokenListener);
// GemmaNative.removeListener(resultListener);

import { NativeModules, NativeEventEmitter, Platform } from 'react-native';
import type {
  ModelLoadResult,
  ImageInput,
  AudioFrame,
  TextInferenceRequest,
  MultimodalRequest,
  PerformanceMode,
  StreamingTokenEvent,
  InferenceResult,
  PersonaConfig,
  ExperienceAIConfig,
  AudioStreamConfig,
  ModelInfo,
  GemmaNativeError,
  PerformanceMetrics,
  EnhancedInferenceRequest
} from './GemmaNative.types';

// Ensure native modules are registered
const { GemmaModule } = NativeModules;

if (!GemmaModule) {
  throw new Error(
    'GemmaModule native module is not available. ' +
    'Make sure the native module is properly linked and built.'
  );
}

const emitter = new NativeEventEmitter(GemmaModule);

// Event names (must match native side)
export const EVENTS = {
  STREAM_TOKEN: 'GemmaStreamToken',
  STREAM_TRANSCRIPT: 'GemmaStreamTranscript',
  INFERENCE_RESULT: 'GemmaInferenceResult',
  MODEL_LOADED: 'GemmaModelLoaded',
  MODEL_UNLOADED: 'GemmaModelUnloaded',
  PERFORMANCE_UPDATE: 'GemmaPerformanceUpdate',
  ERROR: 'GemmaError',
  AUDIO_FRAME_PROCESSED: 'GemmaAudioFrameProcessed',
  EXPERIENCE_AI_RESULT: 'GemmaExperienceAIResult',
  PERSONA_ACTIVATED: 'GemmaPersonaActivated',
} as const;

// Enhanced Gemma Native API adapted for our architecture
class GemmaNativeAPI {
  private isInitialized = false;
  private currentModelId: string | null = null;
  private activePersona: string | null = null;
  private performanceMode: PerformanceMode = {};
  private listeners: Map<string, any> = new Map();

  constructor() {
    this.initializeErrorHandling();
  }

  private initializeErrorHandling(): void {
    // Global error listener for native module errors
    this.addErrorListener((error: GemmaNativeError) => {
      console.error('GemmaNative Error:', error);
      // Integration with our existing error handling
      if (error.recoverable) {
        console.warn('Recoverable error, attempting to continue:', error.message);
      }
    });
  }

  // Model lifecycle - Enhanced for our architecture
  async loadModel(
    assetPath: string, 
    options?: { 
      useAsset?: boolean;
      modelId?: string;
      persona?: PersonaConfig;
      performanceMode?: PerformanceMode;
    }
  ): Promise<ModelLoadResult> {
    try {
      console.log(`Loading Gemma model from: ${assetPath}`);
      const startTime = Date.now();

      // Set performance mode if provided
      if (options?.performanceMode) {
        await this.setPerformanceMode(options.performanceMode);
      }

      const result = await GemmaModule.loadModel(assetPath, {
        useAsset: options?.useAsset ?? true,
        modelId: options?.modelId ?? 'gemma-3n',
        ...options
      });

      if (result.success) {
        this.isInitialized = true;
        this.currentModelId = options?.modelId ?? 'gemma-3n';
        result.loadTimeMs = Date.now() - startTime;
        
        console.log(`Model loaded successfully in ${result.loadTimeMs}ms`);
        
        // Activate default persona if provided
        if (options?.persona) {
          await this.activatePersona(options.persona);
        }
      }

      return result;
    } catch (error) {
      console.error('Failed to load model:', error);
      throw this.createError('MODEL_LOAD_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  async unloadModel(): Promise<void> {
    try {
      if (!this.isInitialized) {
        console.warn('No model to unload');
        return;
      }

      await GemmaModule.unloadModel();
      this.isInitialized = false;
      this.currentModelId = null;
      this.activePersona = null;
      
      console.log('Model unloaded successfully');
    } catch (error) {
      console.error('Failed to unload model:', error);
      throw this.createError('MODEL_UNLOAD_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  async setPerformanceMode(mode: PerformanceMode): Promise<void> {
    try {
      this.performanceMode = { ...this.performanceMode, ...mode };
      await GemmaModule.setPerformanceMode(this.performanceMode);
      console.log('Performance mode updated:', this.performanceMode);
    } catch (error) {
      console.error('Failed to set performance mode:', error);
      throw this.createError('PERFORMANCE_MODE_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  // Text inference - Enhanced with persona and context support
  async inferText(request: TextInferenceRequest): Promise<InferenceResult> {
    this.validateInitialized();
    
    try {
      const startTime = Date.now();
      
      // Enhance request with current persona and context
      const enhancedRequest = {
        ...request,
        persona: request.persona || this.activePersona,
        modelId: this.currentModelId,
        timestamp: startTime
      };

      const result = await GemmaModule.inferText(enhancedRequest);
      
      // Add performance metrics
      result.responseTimeMs = Date.now() - startTime;
      result.tokensPerSecond = result.tokens ? 
        (result.tokens.length / (result.responseTimeMs / 1000)) : 0;

      return result;
    } catch (error) {
      console.error('Text inference failed:', error);
      throw this.createError('TEXT_INFERENCE_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  // Image inference - Enhanced for ExperienceAI integration
  async inferImage(
    image: ImageInput & { 
      textPrompt?: string; 
      persona?: string;
      experienceAI?: ExperienceAIConfig;
    }
  ): Promise<InferenceResult> {
    this.validateInitialized();
    
    try {
      const startTime = Date.now();
      
      const enhancedRequest = {
        ...image,
        persona: image.persona || this.activePersona,
        modelId: this.currentModelId,
        experienceAI: image.experienceAI || {
          analysisTypes: ['ocr', 'object_detection', 'scene_understanding'],
          overlayMode: true,
          tutorialMode: false,
          niche: 'general',
          confidenceThreshold: 0.7
        }
      };

      const result = await GemmaModule.inferImage(enhancedRequest);
      result.responseTimeMs = Date.now() - startTime;

      return result;
    } catch (error) {
      console.error('Image inference failed:', error);
      throw this.createError('IMAGE_INFERENCE_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  // Multimodal inference - Full integration with all platform features
  async inferMultimodal(request: MultimodalRequest): Promise<InferenceResult> {
    this.validateInitialized();
    
    try {
      const startTime = Date.now();
      
      const enhancedRequest = {
        ...request,
        persona: request.persona || this.activePersona,
        modelId: this.currentModelId,
        timestamp: startTime
      };

      const result = await GemmaModule.inferMultimodal(enhancedRequest);
      result.responseTimeMs = Date.now() - startTime;

      return result;
    } catch (error) {
      console.error('Multimodal inference failed:', error);
      throw this.createError('MULTIMODAL_INFERENCE_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  // Enhanced inference method that combines all features
  async inferEnhanced(request: EnhancedInferenceRequest): Promise<InferenceResult> {
    this.validateInitialized();
    
    try {
      const startTime = Date.now();
      
      // Set performance mode if specified
      if (request.performanceMode) {
        await this.setPerformanceMode(request.performanceMode);
      }

      // Build comprehensive request
      const enhancedRequest = {
        ...request,
        persona: request.persona || this.activePersona,
        modelId: this.currentModelId,
        timestamp: startTime,
        platformVersion: '1.0.0' // Enhanced AI Platform version
      };

      const result = await GemmaModule.inferEnhanced?.(enhancedRequest) || 
                     await this.fallbackInference(enhancedRequest);
      
      result.responseTimeMs = Date.now() - startTime;
      result.metadata = {
        ...result.metadata,
        modelId: this.currentModelId,
        persona: this.activePersona,
        performanceMode: this.performanceMode
      };

      return result;
    } catch (error) {
      console.error('Enhanced inference failed:', error);
      throw this.createError('ENHANCED_INFERENCE_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  // Audio streaming - Enhanced for real-time processing
  async startAudioStream(config: AudioStreamConfig = {
    sampleRate: 16000,
    channels: 1,
    bufferSizeMs: 100
  }): Promise<void> {
    this.validateInitialized();
    
    try {
      await GemmaModule.startAudioStream(config);
      console.log('Audio stream started with config:', config);
    } catch (error) {
      console.error('Failed to start audio stream:', error);
      throw this.createError('AUDIO_STREAM_START_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  async pushAudioFrame(frame: AudioFrame): Promise<boolean> {
    this.validateInitialized();
    
    try {
      return await GemmaModule.pushAudioFrame(frame);
    } catch (error) {
      console.error('Failed to push audio frame:', error);
      return false;
    }
  }

  async stopAudioStream(): Promise<void> {
    try {
      await GemmaModule.stopAudioStream();
      console.log('Audio stream stopped');
    } catch (error) {
      console.error('Failed to stop audio stream:', error);
      throw this.createError('AUDIO_STREAM_STOP_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  // Persona management - Integration with our persona system
  async activatePersona(persona: PersonaConfig): Promise<void> {
    this.validateInitialized();
    
    try {
      await GemmaModule.activatePersona(persona);
      this.activePersona = persona.id;
      console.log(`Persona activated: ${persona.name}`);
    } catch (error) {
      console.error('Failed to activate persona:', error);
      throw this.createError('PERSONA_ACTIVATION_FAILED', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  async deactivatePersona(): Promise<void> {
    try {
      await GemmaModule.deactivatePersona();
      this.activePersona = null;
      console.log('Persona deactivated');
    } catch (error) {
      console.error('Failed to deactivate persona:', error);
    }
  }

  // Performance monitoring
  async getPerformanceMetrics(): Promise<PerformanceMetrics> {
    try {
      return await GemmaModule.getPerformanceMetrics();
    } catch (error) {
      console.error('Failed to get performance metrics:', error);
      return {
        inferenceTimeMs: 0,
        tokensPerSecond: 0,
        memoryUsageMB: 0,
        cpuUsagePercent: 0,
        batteryImpact: 0
      };
    }
  }

  // Model information
  async getModelInfo(): Promise<ModelInfo | null> {
    try {
      if (!this.isInitialized) return null;
      return await GemmaModule.getModelInfo();
    } catch (error) {
      console.error('Failed to get model info:', error);
      return null;
    }
  }

  // Event listeners - Enhanced for all platform features
  addStreamingTokenListener(callback: (event: StreamingTokenEvent) => void) {
    const subscription = emitter.addListener(EVENTS.STREAM_TOKEN, callback);
    this.listeners.set('streamToken', subscription);
    return subscription;
  }

  addTranscriptListener(callback: (transcript: string) => void) {
    const subscription = emitter.addListener(EVENTS.STREAM_TRANSCRIPT, callback);
    this.listeners.set('transcript', subscription);
    return subscription;
  }

  addInferenceResultListener(callback: (result: InferenceResult) => void) {
    const subscription = emitter.addListener(EVENTS.INFERENCE_RESULT, callback);
    this.listeners.set('inferenceResult', subscription);
    return subscription;
  }

  addPerformanceUpdateListener(callback: (metrics: PerformanceMetrics) => void) {
    const subscription = emitter.addListener(EVENTS.PERFORMANCE_UPDATE, callback);
    this.listeners.set('performance', subscription);
    return subscription;
  }

  addErrorListener(callback: (error: GemmaNativeError) => void) {
    const subscription = emitter.addListener(EVENTS.ERROR, callback);
    this.listeners.set('error', subscription);
    return subscription;
  }

  addExperienceAIListener(callback: (result: InferenceResult) => void) {
    const subscription = emitter.addListener(EVENTS.EXPERIENCE_AI_RESULT, callback);
    this.listeners.set('experienceAI', subscription);
    return subscription;
  }

  removeListener(subscription: any): void {
    subscription?.remove();
  }

  removeAllListeners(): void {
    this.listeners.forEach((subscription) => {
      subscription.remove();
    });
    this.listeners.clear();
  }

  // Utility methods
  isModelLoaded(): boolean {
    return this.isInitialized;
  }

  getCurrentModelId(): string | null {
    return this.currentModelId;
  }

  getActivePersona(): string | null {
    return this.activePersona;
  }

  getPerformanceMode(): PerformanceMode {
    return { ...this.performanceMode };
  }

  // Private helper methods
  private validateInitialized(): void {
    if (!this.isInitialized) {
      throw this.createError('MODEL_NOT_LOADED', 'Model must be loaded before inference');
    }
  }

  private createError(code: string, message: string): GemmaNativeError {
    return {
      code,
      message,
      recoverable: code.includes('PERFORMANCE') || code.includes('AUDIO')
    };
  }

  private async fallbackInference(request: any): Promise<InferenceResult> {
    // Fallback to individual inference methods if enhanced method not available
    if (request.multimodal?.image && request.text) {
      return await this.inferMultimodal({
        text: request.text,
        image: request.multimodal.image,
        persona: request.persona,
        stream: request.stream
      });
    } else if (request.multimodal?.image) {
      return await this.inferImage({
        ...request.multimodal.image,
        textPrompt: request.text,
        persona: request.persona
      });
    } else {
      return await this.inferText(request);
    }
  }

  // Cleanup
  dispose(): void {
    this.removeAllListeners();
    if (this.isInitialized) {
      this.unloadModel().catch(console.error);
    }
  }
}

// Export singleton instance
const GemmaNative = new GemmaNativeAPI();
export default GemmaNative;

// Export events for external use
export { EVENTS };

// Export types for convenience
export type {
  ModelLoadResult,
  ImageInput,
  AudioFrame,
  TextInferenceRequest,
  MultimodalRequest,
  PerformanceMode,
  StreamingTokenEvent,
  InferenceResult,
  PersonaConfig,
  ExperienceAIConfig,
  GemmaNativeError,
  PerformanceMetrics,
  EnhancedInferenceRequest
};
import { NativeModules, NativeEventEmitter } from 'react-native';

/**
 * TypeScript interface for the native Gemma module
 * Provides type-safe access to iOS and Android native implementations
 * for AI inference, camera processing, and audio streaming
 */

export interface ModelLoadOptions {
  modelId?: string;
  useAsset?: boolean;
  performanceMode?: PerformanceMode;
}

export interface PerformanceMode {
  useGPU?: boolean;
  useMetalDelegate?: boolean; // iOS only
  useGPUDelegate?: boolean; // Android only
  cpuThreads?: number;
  memoryOptimization?: boolean;
}

export interface TextInferenceRequest {
  text: string;
  persona?: string;
  stream?: boolean;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
}

export interface TextInferenceResult {
  text: string;
  tokens: string[];
  responseTimeMs: number;
  tokensPerSecond: number;
  persona: string;
  modelId: string;
  metadata: {
    temperature: number;
    maxTokens: number;
    topP: number;
    topK: number;
  };
}

export interface ImageInferenceRequest {
  uri?: string;
  base64?: string;
  textPrompt?: string;
  persona?: string;
}

export interface ImageInferenceResult {
  text: string;
  responseTimeMs: number;
  persona: string;
  imageAnalysis: ImageAnalysis;
  modalities: {
    image: {
      width: number;
      height: number;
      objects: ObjectDetection[];
      text: OCRResult[];
      overlayElements: OverlayElement[];
    };
  };
}

export interface MultimodalInferenceRequest {
  text: string;
  image?: {
    uri?: string;
    base64?: string;
  };
  persona?: string;
  stream?: boolean;
  analysisTypes?: string[];
  overlayMode?: boolean;
  tutorialMode?: boolean;
}

export interface MultimodalInferenceResult {
  text: string;
  responseTimeMs: number;
  persona: string;
  tutorialMode: boolean;
  overlayMode: boolean;
  modalities: {
    image?: ImageAnalysis;
    text: {
      analysis: string;
      entities: any[];
    };
  };
  overlayElements?: OverlayElement[];
  tutorialSteps?: TutorialStep[];
}

export interface ImageAnalysis {
  objects: ObjectDetection[];
  text: OCRResult[];
  scene: {
    description: string;
    confidence: number;
  };
  dimensions: {
    width: number;
    height: number;
  };
}

export interface ObjectDetection {
  label: string;
  confidence: number;
  bbox: [number, number, number, number]; // [x, y, width, height]
}

export interface OCRResult {
  content: string;
  confidence: number;
  bbox: [number, number, number, number];
}

export interface OverlayElement {
  id: string;
  type: 'bounding_box' | 'text_label' | 'arrow' | 'highlight' | 'annotation';
  position: {
    x: number;
    y: number;
    width?: number;
    height?: number;
  };
  content: string;
  style: {
    color?: string;
    fontSize?: number;
    thickness?: number;
  };
  duration?: number;
}

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  duration: number;
}

export interface PersonaConfig {
  id: string;
  name: string;
  age?: number;
  description: string;
  avatar?: string;
  personality: {
    confidence: number;
    friendliness: number;
    nurturing: number;
    formality: number;
    creativity: number;
    analyticalThinking: number;
  };
  expertise: Array<{
    domain: string;
    proficiencyLevel: number;
    specializations: string[];
  }>;
  systemPrompt: string;
  responseStyle: any;
  conversationSettings: any;
  isCustom: boolean;
  createdAt: Date;
  specializations: string[];
}

export interface CameraSessionConfig {
  niche?: string;
  analysisTypes?: string[];
  overlayMode?: boolean;
  audioFeedback?: boolean;
  tutorialMode?: boolean;
}

export interface CameraSessionResult {
  success: boolean;
  sessionPreset: string;
  optimizations: {
    gpuAcceleration: boolean;
    gpuDelegate?: boolean; // Android
    metalDelegate?: boolean; // iOS
    frameDropping: boolean;
    adaptiveProcessing: boolean;
  };
  message: string;
}

export interface GPUAccelerationConfig {
  enableGPU: boolean;
  enableGPUDelegate?: boolean; // Android
  enableMetal?: boolean; // iOS
  memoryOptimization: boolean;
}

export interface PerformanceMetrics {
  frameProcessingTimeMs: number;
  memoryUsageMB: number;
  batteryImpactLevel: string;
  gpuUtilization: number;
  cpuUtilization: number;
  thermalState: string;
  optimizations: {
    adaptiveProcessing: boolean;
    frameDropping: boolean;
    backgroundProcessing: boolean;
  };
}

export interface AudioStreamConfig {
  sampleRate: number;
  channels?: number;
  format?: string;
}

export interface AudioStreamResult {
  success: boolean;
  sampleRate: number;
  channels: number;
  format: string;
  message: string;
}

// Event types for native event emitter
export interface GemmaModuleEvents {
  GemmaStreamToken: {
    token: string;
    index: number;
    timestamp: number;
  };
  GemmaStreamTranscript: {
    transcript: string;
    isFinal: boolean;
    confidence: number;
  };
  GemmaInferenceResult: TextInferenceResult;
  GemmaModelLoaded: {
    success: boolean;
    modelId: string;
    modelPath: string;
    loadTimeMs: number;
    memoryUsageMB: number;
    message: string;
  };
  GemmaModelUnloaded: {
    success: boolean;
    message: string;
  };
  GemmaPerformanceUpdate: PerformanceMetrics;
  GemmaError: {
    error: boolean;
    code: string;
    message: string;
    timestamp: number;
  };
  GemmaAudioFrameProcessed: {
    frameLength?: number; // iOS
    bytesRead?: number; // Android
    sampleRate: number;
    timestamp: number;
  };
  GemmaExperienceAIResult: ImageInferenceResult | MultimodalInferenceResult;
  GemmaPersonaActivated: {
    success: boolean;
    personaId: string;
    personaName: string;
    message: string;
  };
}

// Native module interface
export interface IGemmaModule {
  // Model lifecycle
  loadModel(assetPath: string, options: ModelLoadOptions): Promise<any>;
  unloadModel(): Promise<any>;
  setPerformanceMode(options: PerformanceMode): Promise<any>;

  // Text inference
  inferText(request: TextInferenceRequest): Promise<TextInferenceResult>;

  // Image processing
  inferImage(imageMap: ImageInferenceRequest): Promise<ImageInferenceResult>;
  inferMultimodal(request: MultimodalInferenceRequest): Promise<MultimodalInferenceResult>;

  // Audio streaming
  startAudioStream(sampleRate: number): Promise<AudioStreamResult>;
  pushAudioFrame?(frameData: any): Promise<boolean>; // iOS only
  stopAudioStream(): Promise<any>;

  // Persona management
  activatePersona(personaConfig: PersonaConfig): Promise<any>;
  deactivatePersona(): Promise<any>;

  // Camera processing optimization
  startCameraSession(config: CameraSessionConfig): Promise<CameraSessionResult>;
  stopCameraSession(): Promise<any>;
  configureGPUAcceleration(config: GPUAccelerationConfig): Promise<any>;
  getPerformanceMetrics(): Promise<PerformanceMetrics>;
}

// Get the native module
const { GemmaModule } = NativeModules;

// Create event emitter for native events
export const GemmaModuleEventEmitter = new NativeEventEmitter(GemmaModule);

// Export typed native module
export default GemmaModule as IGemmaModule;

// Utility functions for working with the module
export class GemmaModuleHelper {
  private static eventListeners: Map<string, any> = new Map();

  /**
   * Add event listener with automatic cleanup
   */
  static addEventListener<K extends keyof GemmaModuleEvents>(
    eventName: K,
    listener: (event: GemmaModuleEvents[K]) => void
  ) {
    const subscription = GemmaModuleEventEmitter.addListener(eventName, listener);
    this.eventListeners.set(eventName, subscription);
    return subscription;
  }

  /**
   * Remove event listener
   */
  static removeEventListener(eventName: keyof GemmaModuleEvents) {
    const subscription = this.eventListeners.get(eventName);
    if (subscription) {
      subscription.remove();
      this.eventListeners.delete(eventName);
    }
  }

  /**
   * Remove all event listeners
   */
  static removeAllEventListeners() {
    this.eventListeners.forEach((subscription) => {
      subscription.remove();
    });
    this.eventListeners.clear();
  }

  /**
   * Check if model is supported on current platform
   */
  static async isModelSupported(): Promise<boolean> {
    try {
      // Try to get performance metrics as a way to check if module is available
      await GemmaModule.getPerformanceMetrics();
      return true;
    } catch (error) {
      console.warn('GemmaModule not available:', error);
      return false;
    }
  }

  /**
   * Load model with error handling and retry logic
   */
  static async loadModelWithRetry(
    assetPath: string,
    options: ModelLoadOptions,
    maxRetries: number = 3
  ): Promise<any> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Loading model attempt ${attempt}/${maxRetries}`);
        const result = await GemmaModule.loadModel(assetPath, options);
        console.log('Model loaded successfully:', result);
        return result;
      } catch (error) {
        lastError = error as Error;
        console.warn(`Model loading attempt ${attempt} failed:`, error);
        
        if (attempt < maxRetries) {
          // Wait before retry with exponential backoff
          const delay = Math.pow(2, attempt - 1) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError || new Error('Failed to load model after all retries');
  }

  /**
   * Perform inference with automatic error handling
   */
  static async performInferenceWithFallback(
    request: TextInferenceRequest
  ): Promise<TextInferenceResult> {
    try {
      return await GemmaModule.inferText(request);
    } catch (error) {
      console.warn('Native inference failed, using fallback:', error);
      
      // Fallback response
      return {
        text: "I apologize, but I'm experiencing technical difficulties. Please try again.",
        tokens: ["I", "apologize,", "but", "I'm", "experiencing", "technical", "difficulties.", "Please", "try", "again."],
        responseTimeMs: 100,
        tokensPerSecond: 10,
        persona: request.persona || "Ada",
        modelId: "fallback",
        metadata: {
          temperature: request.temperature || 0.7,
          maxTokens: request.maxTokens || 512,
          topP: request.topP || 0.9,
          topK: request.topK || 40
        }
      };
    }
  }
}
import GemmaModule, { 
  GemmaModuleHelper, 
  TextInferenceRequest, 
  TextInferenceResult,
  ImageInferenceRequest,
  ImageInferenceResult,
  MultimodalInferenceRequest,
  MultimodalInferenceResult,
  ModelLoadOptions,
  PerformanceMode,
  PersonaConfig
} from '../native/GemmaModule';

/**
 * GemmaWrapper - High-level service wrapper for Gemma native module
 * 
 * This service provides a clean, typed interface for interacting with the
 * native Gemma module, including error handling, retry logic, and state management.
 */

export interface GemmaState {
  isModelLoaded: boolean;
  currentModelId: string | null;
  activePersona: string | null;
  isAudioStreaming: boolean;
  isCameraActive: boolean;
}

export class GemmaWrapper {
  private static instance: GemmaWrapper;
  private state: GemmaState = {
    isModelLoaded: false,
    currentModelId: null,
    activePersona: null,
    isAudioStreaming: false,
    isCameraActive: false
  };

  private constructor() {
    this.setupEventListeners();
  }

  public static getInstance(): GemmaWrapper {
    if (!GemmaWrapper.instance) {
      GemmaWrapper.instance = new GemmaWrapper();
    }
    return GemmaWrapper.instance;
  }

  /**
   * Get current state
   */
  public getState(): GemmaState {
    return { ...this.state };
  }

  /**
   * Load model with error handling and retry logic
   */
  public async loadModel(
    assetPath: string, 
    options: ModelLoadOptions = {},
    maxRetries: number = 3
  ): Promise<any> {
    if (this.state.isModelLoaded) {
      throw new Error('Model is already loaded');
    }

    try {
      const result = await GemmaModuleHelper.loadModelWithRetry(assetPath, options, maxRetries);
      
      this.state.isModelLoaded = true;
      this.state.currentModelId = options.modelId || 'gemma-3n';
      
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to load model:', error);
      throw error;
    }
  }

  /**
   * Unload model
   */
  public async unloadModel(): Promise<any> {
    if (!this.state.isModelLoaded) {
      throw new Error('No model is currently loaded');
    }

    try {
      const result = await GemmaModule.unloadModel();
      
      this.state.isModelLoaded = false;
      this.state.currentModelId = null;
      this.state.activePersona = null;
      
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to unload model:', error);
      throw error;
    }
  }

  /**
   * Set performance mode
   */
  public async setPerformanceMode(options: PerformanceMode): Promise<any> {
    try {
      return await GemmaModule.setPerformanceMode(options);
    } catch (error) {
      console.error('GemmaWrapper: Failed to set performance mode:', error);
      throw error;
    }
  }

  /**
   * Perform text inference with fallback
   */
  public async inferText(request: TextInferenceRequest): Promise<TextInferenceResult> {
    if (!this.state.isModelLoaded) {
      throw new Error('Model must be loaded before inference');
    }

    try {
      return await GemmaModuleHelper.performInferenceWithFallback(request);
    } catch (error) {
      console.error('GemmaWrapper: Text inference failed:', error);
      throw error;
    }
  }

  /**
   * Perform image inference
   */
  public async inferImage(request: ImageInferenceRequest): Promise<ImageInferenceResult> {
    if (!this.state.isModelLoaded) {
      throw new Error('Model must be loaded before inference');
    }

    try {
      return await GemmaModule.inferImage(request);
    } catch (error) {
      console.error('GemmaWrapper: Image inference failed:', error);
      throw error;
    }
  }

  /**
   * Perform multimodal inference
   */
  public async inferMultimodal(request: MultimodalInferenceRequest): Promise<MultimodalInferenceResult> {
    if (!this.state.isModelLoaded) {
      throw new Error('Model must be loaded before inference');
    }

    try {
      return await GemmaModule.inferMultimodal(request);
    } catch (error) {
      console.error('GemmaWrapper: Multimodal inference failed:', error);
      throw error;
    }
  }

  /**
   * Start audio streaming
   */
  public async startAudioStream(sampleRate: number = 16000): Promise<any> {
    if (!this.state.isModelLoaded) {
      throw new Error('Model must be loaded before audio streaming');
    }

    if (this.state.isAudioStreaming) {
      throw new Error('Audio stream is already active');
    }

    try {
      const result = await GemmaModule.startAudioStream(sampleRate);
      this.state.isAudioStreaming = true;
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to start audio stream:', error);
      throw error;
    }
  }

  /**
   * Stop audio streaming
   */
  public async stopAudioStream(): Promise<any> {
    if (!this.state.isAudioStreaming) {
      throw new Error('Audio stream is not active');
    }

    try {
      const result = await GemmaModule.stopAudioStream();
      this.state.isAudioStreaming = false;
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to stop audio stream:', error);
      throw error;
    }
  }

  /**
   * Activate persona
   */
  public async activatePersona(persona: PersonaConfig): Promise<any> {
    if (!this.state.isModelLoaded) {
      throw new Error('Model must be loaded before activating persona');
    }

    try {
      const result = await GemmaModule.activatePersona(persona);
      this.state.activePersona = persona.id;
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to activate persona:', error);
      throw error;
    }
  }

  /**
   * Deactivate persona
   */
  public async deactivatePersona(): Promise<any> {
    try {
      const result = await GemmaModule.deactivatePersona();
      this.state.activePersona = null;
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to deactivate persona:', error);
      throw error;
    }
  }

  /**
   * Start camera session
   */
  public async startCameraSession(config: any = {}): Promise<any> {
    if (!this.state.isModelLoaded) {
      throw new Error('Model must be loaded before camera session');
    }

    if (this.state.isCameraActive) {
      throw new Error('Camera session is already active');
    }

    try {
      const result = await GemmaModule.startCameraSession(config);
      this.state.isCameraActive = true;
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to start camera session:', error);
      throw error;
    }
  }

  /**
   * Stop camera session
   */
  public async stopCameraSession(): Promise<any> {
    if (!this.state.isCameraActive) {
      throw new Error('Camera session is not active');
    }

    try {
      const result = await GemmaModule.stopCameraSession();
      this.state.isCameraActive = false;
      return result;
    } catch (error) {
      console.error('GemmaWrapper: Failed to stop camera session:', error);
      throw error;
    }
  }

  /**
   * Get performance metrics
   */
  public async getPerformanceMetrics(): Promise<any> {
    try {
      return await GemmaModule.getPerformanceMetrics();
    } catch (error) {
      console.error('GemmaWrapper: Failed to get performance metrics:', error);
      throw error;
    }
  }

  /**
   * Check if module is available
   */
  public async isModuleAvailable(): Promise<boolean> {
    return await GemmaModuleHelper.isModelSupported();
  }

  /**
   * Setup event listeners
   */
  private setupEventListeners(): void {
    // Listen for model loaded events
    GemmaModuleHelper.addEventListener('GemmaModelLoaded', (event) => {
      this.state.isModelLoaded = true;
      this.state.currentModelId = event.modelId;
    });

    // Listen for model unloaded events
    GemmaModuleHelper.addEventListener('GemmaModelUnloaded', (event) => {
      this.state.isModelLoaded = false;
      this.state.currentModelId = null;
      this.state.activePersona = null;
    });

    // Listen for persona activation events
    GemmaModuleHelper.addEventListener('GemmaPersonaActivated', (event) => {
      this.state.activePersona = event.personaId;
    });

    // Listen for errors
    GemmaModuleHelper.addEventListener('GemmaError', (error) => {
      console.error('GemmaWrapper: Native module error:', error);
    });
  }

  /**
   * Cleanup resources
   */
  public destroy(): void {
    GemmaModuleHelper.removeAllEventListeners();
    
    // Reset state
    this.state = {
      isModelLoaded: false,
      currentModelId: null,
      activePersona: null,
      isAudioStreaming: false,
      isCameraActive: false
    };
  }
}

// Export singleton instance
export default GemmaWrapper.getInstance();
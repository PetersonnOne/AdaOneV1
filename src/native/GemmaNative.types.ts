// src/native/GemmaNative.types.ts
// TypeScript definitions for Gemma Native Bridge integration
// Adapted for Enhanced AI Platform architecture

export type PerformanceMode = {
  useGPU?: boolean;
  useNNAPI?: boolean; // Android Neural Networks API
  metalDelegate?: boolean; // iOS Metal Performance Shaders
  cpuThreads?: number; // Number of CPU threads to use
  memoryOptimization?: boolean; // Enable memory optimization
};

export type ModelLoadResult = {
  success: boolean;
  message?: string;
  memoryUsageMB?: number;
  modelId?: string;
  loadTimeMs?: number;
};

export type ImageInput = {
  // Prefer passing binary bytes or local file path for performance
  uri?: string;          // local file path or content uri
  base64?: string;       // optional, avoid large base64 in RN bridge where possible
  width?: number;
  height?: number;
  rotation?: number;     // degrees
  format?: 'rgba' | 'rgb' | 'nv21' | 'yuv' | 'jpeg' | 'png';
};

export type AudioFrame = {
  // Raw PCM Float32Array encoded as base64 for the bridge
  pcmBase64: string;
  sampleRate: number;    // e.g., 16000
  channels: number;      // 1 or 2
  frameMs?: number;      // duration of this frame (ms)
  timestamp?: number;    // timestamp for synchronization
};

export type TextInferenceRequest = {
  text: string;
  persona?: string;      // e.g., "Ada" - REQUIRED for persona-aware inference
  stream?: boolean;      // streaming tokens if true
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  topK?: number;
  contextMessages?: Array<{role: 'user' | 'assistant', content: string}>; // conversation context
  niche?: string;        // chat template niche (healthcare, education, etc.)
  // Native will map persona to prompt template: [System: You are Ada — friendly, concise, helpful] [User: <user text>]
};

export type MultimodalRequest = {
  text?: string;
  image?: ImageInput;
  audio?: { 
    transcript?: string; 
    audioBase64?: string;
    sampleRate?: number;
  };
  persona?: string;      // e.g., "Ada" - REQUIRED for persona-aware multimodal inference
  stream?: boolean;
  analysisTypes?: Array<'ocr' | 'object_detection' | 'scene_understanding' | 'text_analysis'>; // ExperienceAI integration
  overlayMode?: boolean; // Generate overlay annotations
  tutorialMode?: boolean; // Tutorial guidance mode
  // Native will map persona to prompt template for multimodal: [System: You are Ada — friendly, concise, helpful] [User: <description of image/audio> <user text>]
};

export type StreamingTokenEvent = {
  token: string;
  tokenIndex: number;
  isFinal?: boolean;
  confidence?: number;
  persona?: string;      // Which persona generated this token
  timestamp?: number;
};

export type InferenceResult = {
  text?: string;
  tokens?: string[];
  score?: number;
  confidence?: number;
  responseTimeMs?: number;
  tokensPerSecond?: number;
  modalities?: {
    image?: {
      ocrResults?: Array<{
        text: string;
        confidence: number;
        boundingBox: { x: number, y: number, width: number, height: number };
      }>;
      objectDetections?: Array<{
        label: string;
        confidence: number;
        boundingBox: { x: number, y: number, width: number, height: number };
      }>;
      sceneDescription?: string;
      overlayElements?: Array<{
        type: 'bounding_box' | 'text_label' | 'arrow' | 'highlight';
        position: { x: number, y: number, width?: number, height?: number };
        content: string;
      }>;
    };
    audio?: {
      transcript?: string;
      confidence?: number;
      language?: string;
    };
  };
  metadata?: {
    modelId?: string;
    persona?: string;
    niche?: string;
    memoryUsageMB?: number;
    processingSteps?: string[];
  };
};

export type PersonaConfig = {
  id: string;
  name: string;
  systemPrompt: string;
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
  // Native prompt template configuration
  promptTemplate?: {
    systemPrefix: string;  // e.g., "You are Ada — friendly, concise, helpful"
    userPrefix: string;    // e.g., "User:"
    assistantPrefix: string; // e.g., "Ada:"
  };
};

export type ExperienceAIConfig = {
  analysisTypes: Array<'ocr' | 'object_detection' | 'scene_understanding' | 'text_analysis'>;
  overlayMode: boolean;
  tutorialMode: boolean;
  niche: string;
  confidenceThreshold: number;
};

export type AudioStreamConfig = {
  sampleRate: number;
  channels: number;
  bufferSizeMs: number;
  enableVAD?: boolean; // Voice Activity Detection
  noiseReduction?: boolean;
};

export type ModelInfo = {
  id: string;
  name: string;
  version: string;
  size: string;
  memoryRequirement: number;
  isLoaded: boolean;
  loadTimeMs?: number;
  supportedModalities: Array<'text' | 'image' | 'audio' | 'multimodal'>;
};

// Error types for better error handling
export type GemmaNativeError = {
  code: string;
  message: string;
  details?: any;
  recoverable?: boolean;
};

// Performance metrics for monitoring
export type PerformanceMetrics = {
  inferenceTimeMs: number;
  tokensPerSecond: number;
  memoryUsageMB: number;
  cpuUsagePercent: number;
  batteryImpact: number;
  modelLoadTimeMs?: number;
};

// Collaboration features integration
export type CollaborationContext = {
  sessionId?: string;
  participants?: string[];
  sharedContent?: boolean;
  educationalMode?: boolean;
};

// Enhanced request type that combines all features
export type EnhancedInferenceRequest = TextInferenceRequest & {
  multimodal?: Omit<MultimodalRequest, 'text' | 'persona' | 'stream'>;
  experienceAI?: ExperienceAIConfig;
  collaboration?: CollaborationContext;
  performanceMode?: PerformanceMode;
};
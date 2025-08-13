// src/native/index.ts
// Export all native bridge components for Gemma 3n integration

export { default as GemmaNative, EVENTS } from './GemmaNative';
export * from './GemmaNative.types';

// Re-export commonly used types for convenience
export type {
  ModelLoadResult,
  TextInferenceRequest,
  MultimodalRequest,
  InferenceResult,
  PersonaConfig,
  StreamingTokenEvent,
  PerformanceMode,
  EnhancedInferenceRequest
} from './GemmaNative.types';
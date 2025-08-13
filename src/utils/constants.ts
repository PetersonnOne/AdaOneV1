// Application constants
export const APP_CONFIG = {
  // Performance targets from requirements
  GEMMA_2B_MAX_RESPONSE_TIME: 2000, // 2 seconds for 50 tokens
  GEMMA_7B_MAX_RESPONSE_TIME: 5000, // 5 seconds for 50 tokens
  GEMMA_3N_MAX_RESPONSE_TIME: 3000, // 3 seconds for 50 tokens
  APP_STARTUP_TIME: 3000, // 3 seconds
  MODEL_LOADING_TIME: 30000, // 30 seconds
  BATTERY_USAGE_TARGET: 10, // 10% per hour
  
  // Memory limits
  GEMMA_2B_MEMORY_LIMIT: 2048, // 2GB in MB
  GEMMA_7B_MEMORY_LIMIT: 4096, // 4GB in MB
  GEMMA_3N_MEMORY_LIMIT: 2560, // 2.5GB in MB
  TOTAL_STORAGE_LIMIT: 5120, // 5GB in MB
  
  // Quality targets
  USER_SATISFACTION_TARGET: 0.9, // >90%
  MODEL_LOAD_SUCCESS_TARGET: 0.99, // >99%
  
  // Context management
  MIN_CONTEXT_MESSAGES: 10, // Minimum 10 messages in context
  MAX_TOKENS_DEFAULT: 512,
  
  // Model information
  MODELS: {
    GEMMA_2B: {
      id: 'gemma-2b',
      name: 'Gemma 2B',
      size: '1.4GB',
      description: 'Faster responses, lower memory usage',
    },
    GEMMA_7B: {
      id: 'gemma-7b', 
      name: 'Gemma 7B',
      size: '4.2GB',
      description: 'Higher quality responses, more memory usage',
    },
    GEMMA_3N: {
      id: 'gemma-3n',
      name: 'Gemma 3n',
      size: '2.1GB',
      description: 'Latest Gemma model with improved performance and efficiency',
    },
  },
} as const;

// Default inference settings
export const DEFAULT_INFERENCE_OPTIONS = {
  temperature: 0.7,
  topP: 0.9,
  topK: 40,
  maxTokens: 256,
} as const;

// Storage keys
export const STORAGE_KEYS = {
  CONVERSATIONS: 'conversations',
  SETTINGS: 'settings',
  PERFORMANCE_METRICS: 'performance_metrics',
  MODEL_CACHE: 'model_cache',
} as const;
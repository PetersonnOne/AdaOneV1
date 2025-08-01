// Inference and text generation utility functions
import {
  InferenceOptions,
  Message,
  ConversationContext,
} from '../types';
import { DEFAULT_INFERENCE_OPTIONS } from './constants';
import { gemmaService, InferenceStats } from '../services/GemmaService';
import { APP_CONFIG } from './constants';

// Inference options utilities
export const validateAndSanitizeInferenceOptions = (options: InferenceOptions): {
  isValid: boolean;
  errors: string[];
  sanitized: InferenceOptions;
} => {
  const errors: string[] = [];
  const sanitized: InferenceOptions = { ...DEFAULT_INFERENCE_OPTIONS, ...options };

  // Validate temperature
  if (sanitized.temperature !== undefined) {
    if (sanitized.temperature < 0.1 || sanitized.temperature > 1.0) {
      errors.push('Temperature must be between 0.1 and 1.0');
      sanitized.temperature = Math.max(0.1, Math.min(1.0, sanitized.temperature));
    }
  }

  // Validate topP
  if (sanitized.topP !== undefined) {
    if (sanitized.topP < 0.1 || sanitized.topP > 1.0) {
      errors.push('TopP must be between 0.1 and 1.0');
      sanitized.topP = Math.max(0.1, Math.min(1.0, sanitized.topP));
    }
  }

  // Validate topK
  if (sanitized.topK !== undefined) {
    if (sanitized.topK < 1 || sanitized.topK > 100) {
      errors.push('TopK must be between 1 and 100');
      sanitized.topK = Math.max(1, Math.min(100, sanitized.topK));
    }
  }

  // Validate maxTokens
  if (sanitized.maxTokens !== undefined) {
    if (sanitized.maxTokens < 1 || sanitized.maxTokens > 512) {
      errors.push('MaxTokens must be between 1 and 512');
      sanitized.maxTokens = Math.max(1, Math.min(512, sanitized.maxTokens));
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitized,
  };
};

export const getOptimalInferenceOptions = (
  modelId: string,
  batteryLevel: number,
  memoryUsage: number
): InferenceOptions => {
  const baseOptions: InferenceOptions = {
    temperature: DEFAULT_INFERENCE_OPTIONS.temperature,
    topP: DEFAULT_INFERENCE_OPTIONS.topP,
    topK: DEFAULT_INFERENCE_OPTIONS.topK,
    maxTokens: DEFAULT_INFERENCE_OPTIONS.maxTokens,
  };
  
  // Adjust based on model type
  if (modelId.includes('7b')) {
    // 7B model - can handle more complex settings
    baseOptions.temperature = 0.8;
    baseOptions.topK = 50;
    baseOptions.maxTokens = 300;
  } else {
    // 2B model - optimize for speed
    baseOptions.temperature = 0.7;
    baseOptions.topK = 40;
    baseOptions.maxTokens = 256;
  }

  // Adjust based on battery level
  if (batteryLevel < 30) {
    baseOptions.temperature = Math.min(baseOptions.temperature || 0.7, 0.5);
    baseOptions.topK = Math.min(baseOptions.topK || 40, 20);
    baseOptions.maxTokens = Math.min(baseOptions.maxTokens || 256, 128);
  }

  // Adjust based on memory pressure
  const memoryLimit = modelId.includes('7b') 
    ? APP_CONFIG.GEMMA_7B_MEMORY_LIMIT 
    : APP_CONFIG.GEMMA_2B_MEMORY_LIMIT;
  
  const memoryPressure = memoryUsage / memoryLimit;
  if (memoryPressure > 0.8) {
    baseOptions.maxTokens = Math.min(baseOptions.maxTokens || 256, 128);
    baseOptions.topK = Math.min(baseOptions.topK || 40, 25);
  }

  return baseOptions;
};

// Text processing utilities
export const preprocessPrompt = (prompt: string): string => {
  // Clean and prepare prompt for inference
  return prompt
    .trim()
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/[^\w\s.,!?;:()\-'"]/g, '') // Remove special characters
    .substring(0, 2000); // Limit length
};

export const postprocessResponse = (response: string): string => {
  // Clean and format response
  return response
    .trim()
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/\n{3,}/g, '\n\n') // Limit consecutive newlines
    .replace(/^\s*Assistant:\s*/i, '') // Remove assistant prefix if present
    .replace(/^\s*AI:\s*/i, '') // Remove AI prefix if present
    .trim();
};

export const estimateResponseTime = (
  prompt: string,
  options: InferenceOptions,
  modelId: string
): number => {
  // Estimate response time based on various factors
  const baseTime = modelId.includes('7b') 
    ? APP_CONFIG.GEMMA_7B_MAX_RESPONSE_TIME 
    : APP_CONFIG.GEMMA_2B_MAX_RESPONSE_TIME;

  const promptLength = prompt.length;
  const maxTokens = options.maxTokens || 256;
  
  // Adjust based on prompt length (longer prompts take more time)
  const promptFactor = Math.min(promptLength / 1000, 2); // Max 2x for very long prompts
  
  // Adjust based on max tokens (more tokens take more time)
  const tokenFactor = maxTokens / 256;
  
  // Adjust based on temperature (higher temperature can be slower)
  const temperatureFactor = (options.temperature || 0.7) > 0.8 ? 1.2 : 1.0;

  return Math.round(baseTime * promptFactor * tokenFactor * temperatureFactor);
};

// Context management utilities
export const optimizeContextForInference = (
  context: ConversationContext,
  maxTokens: number = 2048
): ConversationContext => {
  let currentTokens = context.contextTokens;
  let messages = [...context.messageHistory];

  // Remove oldest messages if context is too long
  while (currentTokens > maxTokens && messages.length > 2) {
    const removedMessage = messages.shift();
    if (removedMessage) {
      currentTokens -= Math.ceil(removedMessage.content.length / 4);
    }
  }

  return {
    ...context,
    messageHistory: messages,
    contextTokens: currentTokens,
    lastAccessTime: new Date(),
  };
};

export const buildSystemPrompt = (modelId: string): string => {
  // Build system prompt based on model capabilities
  const basePrompt = "You are a helpful AI assistant. Provide accurate, helpful, and concise responses.";
  
  if (modelId.includes('7b')) {
    return basePrompt + " You can provide detailed explanations and handle complex topics.";
  } else {
    return basePrompt + " Keep responses concise and focused.";
  }
};

export const formatConversationForInference = (
  messages: Message[],
  systemPrompt?: string
): string => {
  let prompt = systemPrompt ? `System: ${systemPrompt}\n\n` : '';
  
  messages.forEach((message, index) => {
    const role = message.role === 'user' ? 'Human' : 'Assistant';
    prompt += `${role}: ${message.content}\n`;
    
    // Add separator between messages for clarity
    if (index < messages.length - 1) {
      prompt += '\n';
    }
  });

  prompt += '\nAssistant:';
  return prompt;
};

// Performance utilities
export const formatInferenceStats = (stats: InferenceStats): {
  successRate: string;
  avgResponseTime: string;
  avgTokensPerSecond: string;
  totalTokens: string;
  efficiency: string;
} => {
  const successRate = stats.totalInferences > 0 
    ? ((stats.successfulInferences / stats.totalInferences) * 100).toFixed(1)
    : '0.0';

  const avgResponseTime = stats.averageResponseTime > 0
    ? `${(stats.averageResponseTime / 1000).toFixed(1)}s`
    : '0.0s';

  const avgTokensPerSecond = stats.averageTokensPerSecond > 0
    ? stats.averageTokensPerSecond.toFixed(1)
    : '0.0';

  const totalTokens = stats.totalTokensGenerated.toLocaleString();

  // Calculate efficiency score (tokens per second per memory GB)
  const currentModel = gemmaService.getModelInfo();
  const memoryGB = currentModel ? currentModel.memoryRequirement / 1024 : 1;
  const efficiency = stats.averageTokensPerSecond > 0
    ? (stats.averageTokensPerSecond / memoryGB).toFixed(1)
    : '0.0';

  return {
    successRate: `${successRate}%`,
    avgResponseTime,
    avgTokensPerSecond,
    totalTokens,
    efficiency,
  };
};

export const getInferenceHealthScore = (stats: InferenceStats): {
  score: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  issues: string[];
  recommendations: string[];
} => {
  const issues: string[] = [];
  const recommendations: string[] = [];
  let score = 100;

  // Check success rate
  const successRate = stats.totalInferences > 0 
    ? (stats.successfulInferences / stats.totalInferences) * 100 
    : 100;

  if (successRate < 95) {
    score -= (95 - successRate) * 2;
    issues.push(`Low success rate: ${successRate.toFixed(1)}%`);
    recommendations.push('Check model integrity and system resources');
  }

  // Check response time
  const currentModel = gemmaService.getModelInfo();
  if (currentModel) {
    const target = currentModel.performanceTarget.maxResponseTime;
    if (stats.averageResponseTime > target) {
      score -= Math.min(((stats.averageResponseTime - target) / target) * 30, 30);
      issues.push(`Slow response time: ${(stats.averageResponseTime / 1000).toFixed(1)}s`);
      recommendations.push('Reduce max tokens or optimize inference settings');
    }
  }

  // Check tokens per second
  if (stats.averageTokensPerSecond < 10) {
    score -= 20;
    issues.push(`Low token generation rate: ${stats.averageTokensPerSecond.toFixed(1)} tokens/s`);
    recommendations.push('Check system performance and close other apps');
  }

  // Check context retention
  if (stats.contextRetentionAccuracy < 0.9) {
    score -= (0.9 - stats.contextRetentionAccuracy) * 100;
    issues.push(`Poor context retention: ${(stats.contextRetentionAccuracy * 100).toFixed(1)}%`);
    recommendations.push('Optimize context window size');
  }

  score = Math.max(0, Math.min(100, score));

  let grade: 'A' | 'B' | 'C' | 'D' | 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';
  else grade = 'F';

  return { score: Math.round(score), grade, issues, recommendations };
};

// Inference workflow utilities
export const generateResponseSafely = async (
  prompt: string,
  options?: InferenceOptions,
  retries: number = 2
): Promise<{
  success: boolean;
  response?: string;
  error?: string;
  responseTime: number;
  tokenCount: number;
}> => {
  const startTime = Date.now();
  let lastError: string | undefined;

  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      const processedPrompt = preprocessPrompt(prompt);
      const validatedOptions = validateAndSanitizeInferenceOptions(options || {});
      
      const response = await gemmaService.generateResponse(
        processedPrompt, 
        validatedOptions.sanitized
      );
      
      const processedResponse = postprocessResponse(response);
      const responseTime = Date.now() - startTime;
      const tokenCount = Math.ceil(processedResponse.length / 4);

      return {
        success: true,
        response: processedResponse,
        responseTime,
        tokenCount,
      };

    } catch (error) {
      lastError = error instanceof Error ? error.message : 'Unknown error';
      
      if (attempt <= retries) {
        console.warn(`Inference attempt ${attempt} failed, retrying:`, lastError);
        // Wait before retry with exponential backoff
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  return {
    success: false,
    error: lastError,
    responseTime: Date.now() - startTime,
    tokenCount: 0,
  };
};

export const generateResponseWithContext = async (
  messages: Message[],
  options?: InferenceOptions
): Promise<{
  success: boolean;
  response?: string;
  error?: string;
  context?: ConversationContext;
}> => {
  try {
    if (!gemmaService.isModelLoaded()) {
      return {
        success: false,
        error: 'No model loaded. Please load a model first.',
      };
    }

    // Create and optimize context
    const context = gemmaService.createContext(messages);
    const optimizedContext = optimizeContextForInference(context);

    // Generate response with context
    const response = await gemmaService.generateResponseWithContext(
      optimizedContext.messageHistory,
      options
    );

    return {
      success: true,
      response: postprocessResponse(response),
      context: optimizedContext,
    };

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

// Model switching utilities
export const switchModelSafely = async (
  modelId: string,
  onProgress?: (status: string) => void
): Promise<{
  success: boolean;
  error?: string;
  modelInfo?: any;
}> => {
  try {
    onProgress?.('Checking model availability...');
    
    // Check if model is installed
    const isInstalled = await gemmaService.isModelLoaded(); // This would be enhanced in real implementation
    if (!isInstalled) {
      return {
        success: false,
        error: 'Model is not installed. Please download it first.',
      };
    }

    onProgress?.('Switching model...');
    
    // Switch to the new model
    await gemmaService.switchModel(modelId);
    
    onProgress?.('Model switched successfully');
    
    const modelInfo = gemmaService.getModelInfo();
    
    return {
      success: true,
      modelInfo,
    };

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
};

// Export inference utilities
export const createInferenceSummary = (
  prompt: string,
  response: string,
  options: InferenceOptions,
  responseTime: number
): {
  promptLength: number;
  responseLength: number;
  estimatedTokens: number;
  actualResponseTime: number;
  estimatedResponseTime: number;
  efficiency: number;
  settings: InferenceOptions;
} => {
  const promptLength = prompt.length;
  const responseLength = response.length;
  const estimatedTokens = Math.ceil(response.length / 4);
  const currentModel = gemmaService.getModelInfo();
  const estimatedResponseTime = currentModel 
    ? estimateResponseTime(prompt, options, currentModel.id)
    : 0;
  
  const efficiency = responseTime > 0 ? (estimatedTokens / responseTime) * 1000 : 0;

  return {
    promptLength,
    responseLength,
    estimatedTokens,
    actualResponseTime: responseTime,
    estimatedResponseTime,
    efficiency,
    settings: options,
  };
};
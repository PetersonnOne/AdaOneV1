// src/utils/gemmaInitializer.ts
// Utility for initializing Gemma 3n model with Enhanced AI Platform integration

import { gemmaService } from '../services/GemmaService';
import { PersonaConfig } from '../native/GemmaNative.types';
import { APP_CONFIG } from './constants';

export interface InitializationResult {
  success: boolean;
  message: string;
  loadTimeMs?: number;
  memoryUsageMB?: number;
  modelId?: string;
}

export class GemmaInitializer {
  private static instance: GemmaInitializer;
  private isInitialized = false;
  private initializationPromise: Promise<InitializationResult> | null = null;

  static getInstance(): GemmaInitializer {
    if (!GemmaInitializer.instance) {
      GemmaInitializer.instance = new GemmaInitializer();
    }
    return GemmaInitializer.instance;
  }

  // Ada persona configuration for production use - optimized for native prompt template
  private getAdaPersona(): PersonaConfig {
    return {
      id: 'Ada',  // Use simple "Ada" as specified
      name: 'Ada',
      systemPrompt: 'You are Ada — friendly, concise, helpful', // Concise system prompt for native template
      personality: {
        confidence: 8,
        friendliness: 9,
        nurturing: 9,
        formality: 6,
        creativity: 7,
        analyticalThinking: 8
      },
      expertise: [
        {
          domain: 'healthcare',
          proficiencyLevel: 9,
          specializations: ['mental health', 'wellness', 'medical guidance', 'health education']
        },
        {
          domain: 'education',
          proficiencyLevel: 9,
          specializations: ['tutoring', 'creative writing', 'learning strategies', 'curriculum design']
        },
        {
          domain: 'programming',
          proficiencyLevel: 8,
          specializations: ['code mentoring', 'debugging', 'best practices', 'architecture']
        },
        {
          domain: 'business',
          proficiencyLevel: 8,
          specializations: ['strategy', 'analysis', 'consultation', 'project management']
        },
        {
          domain: 'science',
          proficiencyLevel: 8,
          specializations: ['research assistance', 'data analysis', 'experimental design']
        }
      ],
      // Native prompt template configuration
      promptTemplate: {
        systemPrefix: 'You are Ada — friendly, concise, helpful',
        userPrefix: 'User:',
        assistantPrefix: 'Ada:'
      }
    };
  }

  // Initialize Gemma 3n model with production configuration
  async initialize(options?: {
    modelPath?: string;
    activateAda?: boolean;
    customPersona?: PersonaConfig;
    performanceMode?: 'balanced' | 'performance' | 'efficiency';
  }): Promise<InitializationResult> {
    // Return existing initialization if in progress
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    // Return success if already initialized
    if (this.isInitialized) {
      return {
        success: true,
        message: 'Gemma 3n model already initialized',
        modelId: 'gemma-3n'
      };
    }

    // Start initialization
    this.initializationPromise = this.performInitialization(options);
    return this.initializationPromise;
  }

  private async performInitialization(options?: {
    modelPath?: string;
    activateAda?: boolean;
    customPersona?: PersonaConfig;
    performanceMode?: 'balanced' | 'performance' | 'efficiency';
  }): Promise<InitializationResult> {
    const startTime = Date.now();

    try {
      console.log('🚀 Initializing Gemma 3n model for production use...');

      // Determine model path
      const modelPath = options?.modelPath || 'models/gemma-3n-e2b-it-int4.task';
      
      // Load the model
      console.log(`📥 Loading model from: ${modelPath}`);
      await gemmaService.loadModel(modelPath);

      const loadTime = Date.now() - startTime;
      console.log(`✅ Model loaded successfully in ${loadTime}ms`);

      // Activate persona if requested
      if (options?.activateAda !== false) {
        const persona = options?.customPersona || this.getAdaPersona();
        console.log(`🎭 Activating persona: ${persona.name}`);
        await gemmaService.activatePersona(persona);
        console.log(`✅ Persona ${persona.name} activated`);
      }

      // Perform a test inference to ensure everything is working
      console.log('🧪 Performing test inference...');
      const testResponse = await gemmaService.generateResponse(
        'Hello! Please confirm you are working correctly.',
        { maxTokens: 50, temperature: 0.7 }
      );
      
      if (!testResponse || testResponse.length < 10) {
        throw new Error('Test inference failed - response too short or empty');
      }

      console.log('✅ Test inference successful');
      console.log(`📊 Test response: "${testResponse.substring(0, 100)}..."`);

      this.isInitialized = true;
      this.initializationPromise = null;

      const result: InitializationResult = {
        success: true,
        message: 'Gemma 3n model initialized successfully',
        loadTimeMs: loadTime,
        modelId: 'gemma-3n'
      };

      console.log('🎉 Gemma 3n initialization complete!');
      return result;

    } catch (error) {
      console.error('❌ Gemma 3n initialization failed:', error);
      
      this.isInitialized = false;
      this.initializationPromise = null;

      return {
        success: false,
        message: `Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        loadTimeMs: Date.now() - startTime
      };
    }
  }

  // Check if model is ready for use
  isReady(): boolean {
    return this.isInitialized && gemmaService.isModelLoaded();
  }

  // Get current model status
  getStatus(): {
    isInitialized: boolean;
    isModelLoaded: boolean;
    currentModelId: string | null;
    activePersona: any;
  } {
    return {
      isInitialized: this.isInitialized,
      isModelLoaded: gemmaService.isModelLoaded(),
      currentModelId: gemmaService.getCurrentModelId(),
      activePersona: gemmaService.getActivePersona()
    };
  }

  // Reinitialize if needed
  async reinitialize(): Promise<InitializationResult> {
    console.log('🔄 Reinitializing Gemma 3n model...');
    
    // Reset state
    this.isInitialized = false;
    this.initializationPromise = null;

    // Unload current model
    try {
      await gemmaService.unloadModel();
    } catch (error) {
      console.warn('Warning during model unload:', error);
    }

    // Initialize again
    return this.initialize();
  }

  // Cleanup
  async cleanup(): Promise<void> {
    try {
      console.log('🧹 Cleaning up Gemma 3n resources...');
      
      if (this.isInitialized) {
        await gemmaService.unloadModel();
      }
      
      this.isInitialized = false;
      this.initializationPromise = null;
      
      console.log('✅ Cleanup complete');
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  // Performance testing
  async performanceTest(): Promise<{
    averageResponseTime: number;
    tokensPerSecond: number;
    memoryUsage: number;
    testsPassed: number;
    totalTests: number;
  }> {
    if (!this.isReady()) {
      throw new Error('Model not ready for performance testing');
    }

    console.log('🏃‍♂️ Running performance tests...');

    const testPrompts = [
      'What is artificial intelligence?',
      'Explain the benefits of exercise for mental health.',
      'How do I debug a JavaScript function?',
      'What are the key principles of good business strategy?',
      'Describe the process of photosynthesis.'
    ];

    const results = [];
    let testsPassed = 0;

    for (let i = 0; i < testPrompts.length; i++) {
      try {
        const startTime = Date.now();
        const response = await gemmaService.generateResponse(testPrompts[i], {
          maxTokens: 100,
          temperature: 0.7
        });
        const responseTime = Date.now() - startTime;
        
        if (response && response.length > 20) {
          testsPassed++;
          const tokenCount = response.split(' ').length;
          const tokensPerSecond = tokenCount / (responseTime / 1000);
          
          results.push({
            responseTime,
            tokensPerSecond,
            tokenCount
          });
          
          console.log(`✅ Test ${i + 1}: ${responseTime}ms, ${tokensPerSecond.toFixed(1)} tokens/sec`);
        } else {
          console.log(`❌ Test ${i + 1}: Response too short or empty`);
        }
      } catch (error) {
        console.log(`❌ Test ${i + 1}: Failed - ${error}`);
      }
    }

    const averageResponseTime = results.reduce((sum, r) => sum + r.responseTime, 0) / results.length;
    const averageTokensPerSecond = results.reduce((sum, r) => sum + r.tokensPerSecond, 0) / results.length;

    const performanceResult = {
      averageResponseTime,
      tokensPerSecond: averageTokensPerSecond,
      memoryUsage: 0, // Would be provided by native bridge
      testsPassed,
      totalTests: testPrompts.length
    };

    console.log('📊 Performance test results:', performanceResult);
    return performanceResult;
  }
}

// Export singleton instance
export const gemmaInitializer = GemmaInitializer.getInstance();

// Convenience functions
export const initializeGemma = (options?: Parameters<typeof gemmaInitializer.initialize>[0]) => 
  gemmaInitializer.initialize(options);

export const isGemmaReady = () => gemmaInitializer.isReady();

export const getGemmaStatus = () => gemmaInitializer.getStatus();

export const reinitializeGemma = () => gemmaInitializer.reinitialize();

export const cleanupGemma = () => gemmaInitializer.cleanup();

export const testGemmaPerformance = () => gemmaInitializer.performanceTest();
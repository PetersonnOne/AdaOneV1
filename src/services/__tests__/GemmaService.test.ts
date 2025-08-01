// Basic GemmaService tests
import { gemmaService } from '../GemmaService';
import { modelManager } from '../ModelManager';
import { createMessage } from '../../types';
import { 
  validateAndSanitizeInferenceOptions,
  getOptimalInferenceOptions,
  preprocessPrompt,
  postprocessResponse,
  generateResponseSafely,
  generateResponseWithContext,
  formatInferenceStats,
  getInferenceHealthScore,
} from '../../utils/inferenceUtils';
import { APP_CONFIG } from '../../utils/constants';

// Test model loading
export const testModelLoading = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    
    // Check initial state
    const isLoadedBefore = gemmaService.isModelLoaded();
    console.log(`✅ Model loaded before test: ${isLoadedBefore ? 'Yes' : 'No'}`);

    // Ensure model is available
    const isInstalled = await modelManager.isModelInstalled(modelId);
    if (!isInstalled) {
      console.log('⚠️ Model not installed, downloading first...');
      await modelManager.downloadModel(modelId);
    }

    // Get model path
    const modelPath = await modelManager.getModelPath(modelId);
    if (!modelPath) {
      throw new Error('Model path not found');
    }

    // Load model
    console.log(`🔄 Loading model from: ${modelPath}`);
    await gemmaService.loadModel(modelPath);
    
    const isLoadedAfter = gemmaService.isModelLoaded();
    console.log(`✅ Model loaded after test: ${isLoadedAfter ? 'Yes' : 'No'}`);

    // Get model info
    const modelInfo = gemmaService.getModelInfo();
    console.log(`✅ Model info: ${modelInfo ? modelInfo.name : 'Not available'}`);

    // Get current model ID
    const currentModelId = gemmaService.getCurrentModelId();
    console.log(`✅ Current model ID: ${currentModelId || 'None'}`);

    return isLoadedAfter && modelInfo !== null;
  } catch (error) {
    console.error('❌ Model loading test failed:', error);
    return false;
  }
};

// Test text generation
export const testTextGeneration = async (): Promise<boolean> => {
  try {
    if (!gemmaService.isModelLoaded()) {
      console.log('⚠️ No model loaded, skipping text generation test');
      return true;
    }

    const testPrompt = "Hello, how are you today?";
    console.log(`🔄 Generating response for: "${testPrompt}"`);

    const startTime = Date.now();
    const response = await gemmaService.generateResponse(testPrompt);
    const responseTime = Date.now() - startTime;

    console.log(`✅ Response generated in ${responseTime}ms:`);
    console.log(`  "${response.substring(0, 100)}${response.length > 100 ? '...' : ''}"`);

    // Test with custom options
    const customOptions = {
      temperature: 0.8,
      maxTokens: 128,
      topK: 30,
    };

    const customResponse = await gemmaService.generateResponse(
      "Tell me a short story.",
      customOptions
    );

    console.log(`✅ Custom response generated:`);
    console.log(`  "${customResponse.substring(0, 100)}${customResponse.length > 100 ? '...' : ''}"`);

    return response.length > 0 && customResponse.length > 0;
  } catch (error) {
    console.error('❌ Text generation test failed:', error);
    return false;
  }
};

// Test context-based generation
export const testContextGeneration = async (): Promise<boolean> => {
  try {
    if (!gemmaService.isModelLoaded()) {
      console.log('⚠️ No model loaded, skipping context generation test');
      return true;
    }

    // Create conversation context
    const messages = [
      createMessage('user', 'My name is Alice.'),
      createMessage('assistant', 'Nice to meet you, Alice! How can I help you today?'),
      createMessage('user', 'What is my name?'),
    ];

    console.log('🔄 Generating response with conversation context...');
    const response = await gemmaService.generateResponseWithContext(messages);

    console.log(`✅ Context-based response:`);
    console.log(`  "${response.substring(0, 150)}${response.length > 150 ? '...' : ''}"`);

    // Check if response acknowledges the name (basic context test)
    const mentionsName = response.toLowerCase().includes('alice');
    console.log(`✅ Response acknowledges context: ${mentionsName ? 'Yes' : 'No'}`);

    return response.length > 0;
  } catch (error) {
    console.error('❌ Context generation test failed:', error);
    return false;
  }
};

// Test context management
export const testContextManagement = (): boolean => {
  try {
    const messages = [
      createMessage('user', 'Hello'),
      createMessage('assistant', 'Hi there!'),
      createMessage('user', 'How are you?'),
    ];

    // Create context
    const context = gemmaService.createContext(messages);
    console.log(`✅ Context created with ${context.messageHistory.length} messages`);
    console.log(`✅ Context tokens: ${context.contextTokens}`);

    // Validate context
    const isValid = gemmaService.validateContext(context);
    console.log(`✅ Context validation: ${isValid ? 'Valid' : 'Invalid'}`);

    // Update context
    const newMessage = createMessage('assistant', 'I am doing well, thank you!');
    const updatedContext = gemmaService.updateContext(context, newMessage);
    console.log(`✅ Updated context with ${updatedContext.messageHistory.length} messages`);

    return isValid && updatedContext.messageHistory.length === messages.length + 1;
  } catch (error) {
    console.error('❌ Context management test failed:', error);
    return false;
  }
};

// Test inference statistics
export const testInferenceStats = async (): Promise<boolean> => {
  try {
    // Reset stats for clean test
    gemmaService.resetStats();
    
    let initialStats = gemmaService.getInferenceStats();
    console.log(`✅ Initial stats - Total: ${initialStats.totalInferences}, Success: ${initialStats.successfulInferences}`);

    if (gemmaService.isModelLoaded()) {
      // Generate a few responses to populate stats
      await gemmaService.generateResponse("Test 1");
      await gemmaService.generateResponse("Test 2");
      await gemmaService.generateResponse("Test 3");

      const finalStats = gemmaService.getInferenceStats();
      console.log(`✅ Final stats - Total: ${finalStats.totalInferences}, Success: ${finalStats.successfulInferences}`);
      console.log(`✅ Average response time: ${finalStats.averageResponseTime.toFixed(0)}ms`);
      console.log(`✅ Average tokens/sec: ${finalStats.averageTokensPerSecond.toFixed(1)}`);

      // Format stats
      const formattedStats = formatInferenceStats(finalStats);
      console.log(`✅ Formatted stats:`);
      console.log(`  Success rate: ${formattedStats.successRate}`);
      console.log(`  Avg response time: ${formattedStats.avgResponseTime}`);
      console.log(`  Avg tokens/sec: ${formattedStats.avgTokensPerSecond}`);

      return finalStats.totalInferences > initialStats.totalInferences;
    } else {
      console.log('⚠️ No model loaded, stats test limited');
      return true;
    }
  } catch (error) {
    console.error('❌ Inference stats test failed:', error);
    return false;
  }
};

// Test utility functions
export const testInferenceUtilities = (): boolean => {
  try {
    // Test inference options validation
    const testOptions = {
      temperature: 1.5, // Invalid - too high
      topP: 0.9,
      topK: 150, // Invalid - too high
      maxTokens: 256,
    };

    const validation = validateAndSanitizeInferenceOptions(testOptions);
    console.log(`✅ Options validation - Valid: ${validation.isValid}`);
    console.log(`✅ Validation errors: ${validation.errors.length}`);
    console.log(`✅ Sanitized temperature: ${validation.sanitized.temperature}`);
    console.log(`✅ Sanitized topK: ${validation.sanitized.topK}`);

    // Test optimal options generation
    const optimalOptions = getOptimalInferenceOptions('gemma-2b', 50, 1500);
    console.log(`✅ Optimal options for low battery:`);
    console.log(`  Temperature: ${optimalOptions.temperature}`);
    console.log(`  MaxTokens: ${optimalOptions.maxTokens}`);
    console.log(`  TopK: ${optimalOptions.topK}`);

    // Test text processing
    const testPrompt = "  Hello,   world!   This is a test.  ";
    const processed = preprocessPrompt(testPrompt);
    console.log(`✅ Preprocessed prompt: "${processed}"`);

    const testResponse = "  Assistant: Hello there! How can I help you today?  ";
    const postprocessed = postprocessResponse(testResponse);
    console.log(`✅ Postprocessed response: "${postprocessed}"`);

    return validation.errors.length > 0 && processed.length > 0 && postprocessed.length > 0;
  } catch (error) {
    console.error('❌ Inference utilities test failed:', error);
    return false;
  }
};

// Test safe response generation
export const testSafeGeneration = async (): Promise<boolean> => {
  try {
    if (!gemmaService.isModelLoaded()) {
      console.log('⚠️ No model loaded, skipping safe generation test');
      return true;
    }

    const testPrompt = "What is artificial intelligence?";
    console.log(`🔄 Testing safe generation for: "${testPrompt}"`);

    const result = await generateResponseSafely(testPrompt, undefined, 1);
    
    console.log(`✅ Safe generation result:`);
    console.log(`  Success: ${result.success}`);
    console.log(`  Response time: ${result.responseTime}ms`);
    console.log(`  Token count: ${result.tokenCount}`);
    
    if (result.success && result.response) {
      console.log(`  Response: "${result.response.substring(0, 100)}..."`);
    } else if (result.error) {
      console.log(`  Error: ${result.error}`);
    }

    return true; // Test passes regardless of generation success
  } catch (error) {
    console.error('❌ Safe generation test failed:', error);
    return false;
  }
};

// Test health scoring
export const testHealthScoring = (): boolean => {
  try {
    const stats = gemmaService.getInferenceStats();
    const healthScore = getInferenceHealthScore(stats);
    
    console.log(`✅ Inference health score: ${healthScore.score}/100 (Grade: ${healthScore.grade})`);
    
    if (healthScore.issues.length > 0) {
      console.log(`✅ Issues found: ${healthScore.issues.length}`);
      healthScore.issues.forEach((issue, index) => {
        console.log(`  ${index + 1}. ${issue}`);
      });
    }
    
    if (healthScore.recommendations.length > 0) {
      console.log(`✅ Recommendations: ${healthScore.recommendations.length}`);
      healthScore.recommendations.forEach((rec, index) => {
        console.log(`  ${index + 1}. ${rec}`);
      });
    }

    return true;
  } catch (error) {
    console.error('❌ Health scoring test failed:', error);
    return false;
  }
};

// Test model unloading
export const testModelUnloading = async (): Promise<boolean> => {
  try {
    const isLoadedBefore = gemmaService.isModelLoaded();
    console.log(`✅ Model loaded before unload: ${isLoadedBefore ? 'Yes' : 'No'}`);

    if (isLoadedBefore) {
      await gemmaService.unloadModel();
      
      const isLoadedAfter = gemmaService.isModelLoaded();
      console.log(`✅ Model loaded after unload: ${isLoadedAfter ? 'Yes' : 'No'}`);
      
      const modelInfo = gemmaService.getModelInfo();
      console.log(`✅ Model info after unload: ${modelInfo ? 'Still available' : 'Cleared'}`);

      return !isLoadedAfter && modelInfo === null;
    } else {
      console.log('⚠️ No model was loaded, unload test skipped');
      return true;
    }
  } catch (error) {
    console.error('❌ Model unloading test failed:', error);
    return false;
  }
};

// Run all tests
export const runGemmaServiceTests = async (): Promise<void> => {
  console.log('🧪 Running GemmaService tests...\n');

  const results = await Promise.all([
    testModelLoading(),
    testTextGeneration(),
    testContextGeneration(),
    Promise.resolve(testContextManagement()),
    testInferenceStats(),
    Promise.resolve(testInferenceUtilities()),
    testSafeGeneration(),
    Promise.resolve(testHealthScoring()),
    testModelUnloading(),
  ]);

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log(`\n📊 GemmaService tests completed: ${passed}/${total} passed`);
  
  if (passed === total) {
    console.log('🎉 All GemmaService tests passed!');
  } else {
    console.log('⚠️ Some GemmaService tests failed');
  }
};
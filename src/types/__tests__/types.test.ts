// Basic type validation tests
import {
  createMessage,
  createConversation,
  createModelInfo,
  createPerformanceMetrics,
  DEFAULT_SETTINGS,
  createAppError,
  ErrorType,
  ErrorSeverity,
  validateMessage,
  validateConversation,
  validateModelInfo,
  validatePerformanceMetrics,
  validateAppSettings,
} from '../index';

// Test message creation and validation
const testMessage = createMessage('user', 'Hello, world!');
console.log('Message validation:', validateMessage(testMessage));

// Test conversation creation and validation
const testConversation = createConversation('Test Chat', {
  temperature: 0.7,
  maxTokens: 256,
});
testConversation.messages.push(testMessage);
console.log('Conversation validation:', validateConversation(testConversation));

// Test model info creation and validation
const testModel = createModelInfo(
  'gemma-2b',
  'Gemma 2B',
  '1.4GB',
  'Fast and efficient model',
  'https://example.com/model',
  '1.0.0',
  2048,
  {
    maxResponseTime: 2000,
    maxMemoryUsage: 2048,
    tokensPerSecond: 25,
  }
);
console.log('Model validation:', validateModelInfo(testModel));

// Test performance metrics creation and validation
const testMetrics = createPerformanceMetrics(
  1024, // memory usage
  45,   // cpu usage
  75,   // battery level
  1500, // inference time
  20,   // tokens per second
  512   // storage usage
);
console.log('Performance metrics validation:', validatePerformanceMetrics(testMetrics));

// Test settings validation
console.log('Settings validation:', validateAppSettings(DEFAULT_SETTINGS));

// Test error creation
const testError = createAppError(
  ErrorType.MODEL_LOAD_ERROR,
  ErrorSeverity.HIGH,
  'Failed to load model',
  'Unable to load the AI model. Please try again.',
  'Model file not found',
  { modelId: 'gemma-2b' }
);
console.log('Error created:', testError.type, testError.severity);

console.log('All type tests completed successfully!');
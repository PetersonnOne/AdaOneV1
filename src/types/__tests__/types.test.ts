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

describe('Type System', () => {
  it('should create and validate a message', () => {
    const testMessage = createMessage('user', 'Hello, world!');
    expect(validateMessage(testMessage).isValid).toBe(true);
  });

  it('should create and validate a conversation', () => {
    const testConversation = createConversation('Test Chat', {
      temperature: 0.7,
      maxTokens: 256,
    });
    const testMessage = createMessage('user', 'Hello, world!');
    testConversation.messages.push(testMessage);
    expect(validateConversation(testConversation).isValid).toBe(true);
  });

  it('should create and validate model info', () => {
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
    expect(validateModelInfo(testModel).isValid).toBe(true);
  });

  it('should create and validate performance metrics', () => {
    const testMetrics = createPerformanceMetrics(
      1024, // memory usage
      45,   // cpu usage
      75,   // battery level
      1500, // inference time
      20,   // tokens per second
      512   // storage usage
    );
    expect(validatePerformanceMetrics(testMetrics).isValid).toBe(true);
  });

  it('should validate default settings', () => {
    expect(validateAppSettings(DEFAULT_SETTINGS).isValid).toBe(true);
  });

  it('should create an app error', () => {
    const testError = createAppError(
      ErrorType.MODEL_LOAD_ERROR,
      ErrorSeverity.HIGH,
      'Failed to load model',
      'Unable to load the AI model. Please try again.',
      'Model file not found',
      { modelId: 'gemma-2b' }
    );
    expect(testError.type).toBe(ErrorType.MODEL_LOAD_ERROR);
    expect(testError.severity).toBe(ErrorSeverity.HIGH);
  });
});
// Basic StorageService tests
import { storageService } from '../StorageService';
import { 
  createConversation, 
  createMessage, 
  DEFAULT_SETTINGS,
  createPerformanceMetrics,
} from '../../types';

// Test conversation storage
export const testConversationStorage = async (): Promise<boolean> => {
  try {
    // Create test conversation
    const conversation = createConversation('Test Conversation', DEFAULT_SETTINGS.inference);
    const message = createMessage('user', 'Hello, this is a test message');
    conversation.messages.push(message);

    // Save conversation
    await storageService.saveConversation(conversation);
    console.log('✅ Conversation saved successfully');

    // Load conversation
    const loaded = await storageService.loadConversation(conversation.id);
    if (!loaded) {
      throw new Error('Failed to load conversation');
    }
    console.log('✅ Conversation loaded successfully');

    // Load all conversations
    const allConversations = await storageService.loadAllConversations();
    console.log(`✅ Loaded ${allConversations.length} conversations`);

    // Delete conversation
    await storageService.deleteConversation(conversation.id);
    console.log('✅ Conversation deleted successfully');

    return true;
  } catch (error) {
    console.error('❌ Conversation storage test failed:', error);
    return false;
  }
};

// Test settings storage
export const testSettingsStorage = async (): Promise<boolean> => {
  try {
    // Save settings
    await storageService.saveSettings(DEFAULT_SETTINGS);
    console.log('✅ Settings saved successfully');

    // Load settings
    const loaded = await storageService.loadSettings();
    if (!loaded) {
      throw new Error('Failed to load settings');
    }
    console.log('✅ Settings loaded successfully');

    return true;
  } catch (error) {
    console.error('❌ Settings storage test failed:', error);
    return false;
  }
};

// Test performance metrics storage
export const testPerformanceMetricsStorage = async (): Promise<boolean> => {
  try {
    // Create test metrics
    const metrics = [
      createPerformanceMetrics(1024, 45, 75, 1500, 20, 512),
      createPerformanceMetrics(1100, 50, 70, 1600, 18, 520),
    ];

    // Save metrics
    await storageService.savePerformanceMetrics(metrics);
    console.log('✅ Performance metrics saved successfully');

    // Load metrics
    const loaded = await storageService.loadPerformanceMetrics();
    console.log(`✅ Loaded ${loaded.length} performance metrics`);

    return true;
  } catch (error) {
    console.error('❌ Performance metrics storage test failed:', error);
    return false;
  }
};

// Test storage management
export const testStorageManagement = async (): Promise<boolean> => {
  try {
    // Get storage usage
    const usage = await storageService.getStorageUsage();
    console.log(`✅ Storage usage: ${usage} bytes`);

    // Test data export
    const exportData = await storageService.exportData();
    console.log(`✅ Data exported: ${exportData.length} characters`);

    // Test storage integrity
    const isValid = await storageService.validateStorageIntegrity();
    console.log(`✅ Storage integrity: ${isValid ? 'Valid' : 'Invalid'}`);

    // Clear cache
    await storageService.clearCache();
    console.log('✅ Cache cleared successfully');

    return true;
  } catch (error) {
    console.error('❌ Storage management test failed:', error);
    return false;
  }
};

// Run all tests
export const runStorageServiceTests = async (): Promise<void> => {
  console.log('🧪 Running StorageService tests...\n');

  const results = await Promise.all([
    testConversationStorage(),
    testSettingsStorage(),
    testPerformanceMetricsStorage(),
    testStorageManagement(),
  ]);

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log(`\n📊 StorageService tests completed: ${passed}/${total} passed`);
  
  if (passed === total) {
    console.log('🎉 All StorageService tests passed!');
  } else {
    console.log('⚠️ Some StorageService tests failed');
  }
};
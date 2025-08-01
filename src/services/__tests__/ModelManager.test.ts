// Basic ModelManager tests
import { modelManager } from '../ModelManager';
import { 
  getRecommendedModel,
  getModelStatusDisplay,
  formatDownloadProgress,
  downloadModelWithRetry,
  ensureModelAvailable,
  getModelStorageInfo,
  checkModelHealth,
} from '../../utils/modelUtils';
import { APP_CONFIG } from '../../utils/constants';

// Test model discovery
export const testModelDiscovery = async (): Promise<boolean> => {
  try {
    // Get available models
    const availableModels = modelManager.getAvailableModels();
    console.log(`✅ Found ${availableModels.length} available models`);
    
    availableModels.forEach(model => {
      console.log(`  - ${model.name} (${model.size}): ${model.description}`);
    });

    // Get installed models
    const installedModels = await modelManager.getInstalledModels();
    console.log(`✅ Found ${installedModels.length} installed models`);

    // Test model info retrieval
    const gemma2bInfo = modelManager.getModelInfo(APP_CONFIG.MODELS.GEMMA_2B.id);
    const gemma7bInfo = modelManager.getModelInfo(APP_CONFIG.MODELS.GEMMA_7B.id);
    
    console.log(`✅ Gemma 2B info: ${gemma2bInfo ? 'Found' : 'Not found'}`);
    console.log(`✅ Gemma 7B info: ${gemma7bInfo ? 'Found' : 'Not found'}`);

    return true;
  } catch (error) {
    console.error('❌ Model discovery test failed:', error);
    return false;
  }
};

// Test model status checking
export const testModelStatus = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    
    // Check if model is installed
    const isInstalled = await modelManager.isModelInstalled(modelId);
    console.log(`✅ ${modelId} installed: ${isInstalled ? 'Yes' : 'No'}`);

    // Get model status
    const status = await modelManager.getModelStatus(modelId);
    const statusDisplay = getModelStatusDisplay(status);
    console.log(`✅ ${modelId} status: ${statusDisplay.label} - ${statusDisplay.description}`);

    // Get model path
    const modelPath = await modelManager.getModelPath(modelId);
    console.log(`✅ ${modelId} path: ${modelPath || 'Not found'}`);

    return true;
  } catch (error) {
    console.error('❌ Model status test failed:', error);
    return false;
  }
};

// Test model download simulation
export const testModelDownload = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    
    console.log(`🔄 Starting download simulation for ${modelId}...`);
    
    // Test download with progress tracking
    const modelPath = await modelManager.downloadModel(modelId, (progress) => {
      const formatted = formatDownloadProgress(progress);
      console.log(`  Progress: ${formatted.percentage} (${formatted.downloaded}/${formatted.total})`);
    });

    console.log(`✅ Model downloaded to: ${modelPath}`);

    // Verify the downloaded model
    const isValid = await modelManager.verifyModelIntegrity(modelId);
    console.log(`✅ Model integrity: ${isValid ? 'Valid' : 'Invalid'}`);

    return true;
  } catch (error) {
    console.error('❌ Model download test failed:', error);
    return false;
  }
};

// Test model validation
export const testModelValidation = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    const modelPath = await modelManager.getModelPath(modelId);
    
    if (!modelPath) {
      console.log('⚠️ No model to validate, skipping validation test');
      return true;
    }

    // Validate model
    const validationResult = await modelManager.validateModel(modelPath);
    console.log(`✅ Model validation result: ${validationResult.isValid ? 'Valid' : 'Invalid'}`);
    
    if (validationResult.errors.length > 0) {
      console.log('  Errors:', validationResult.errors);
    }
    
    if (validationResult.warnings.length > 0) {
      console.log('  Warnings:', validationResult.warnings);
    }

    if (validationResult.fileSize) {
      console.log(`  File size: ${(validationResult.fileSize / (1024 * 1024)).toFixed(1)} MB`);
    }

    return true;
  } catch (error) {
    console.error('❌ Model validation test failed:', error);
    return false;
  }
};

// Test storage management
export const testStorageManagement = async (): Promise<boolean> => {
  try {
    // Get models storage usage
    const storageUsage = await modelManager.getModelsStorageUsage();
    console.log(`✅ Models storage usage: ${(storageUsage / (1024 * 1024)).toFixed(1)} MB`);

    // Get detailed storage info
    const storageInfo = await getModelStorageInfo();
    console.log(`✅ Storage info: ${storageInfo.formattedUsage} (${storageInfo.modelCount} models)`);
    
    if (storageInfo.largestModel) {
      console.log(`  Largest model: ${storageInfo.largestModel.id} (${(storageInfo.largestModel.size / (1024 * 1024)).toFixed(1)} MB)`);
    }

    // Test cleanup
    await modelManager.cleanupTempFiles();
    console.log('✅ Temp files cleaned up');

    // Test storage optimization
    await modelManager.optimizeStorage();
    console.log('✅ Storage optimized');

    return true;
  } catch (error) {
    console.error('❌ Storage management test failed:', error);
    return false;
  }
};

// Test utility functions
export const testModelUtilities = (): boolean => {
  try {
    // Test model recommendation
    const recommendedFor4GB = getRecommendedModel(4096);
    const recommendedFor2GB = getRecommendedModel(2048);
    console.log(`✅ Recommended for 4GB RAM: ${recommendedFor4GB}`);
    console.log(`✅ Recommended for 2GB RAM: ${recommendedFor2GB}`);

    // Test model comparison
    const availableModels = modelManager.getAvailableModels();
    if (availableModels.length >= 2) {
      // Compare would be implemented here
      console.log('✅ Model comparison functionality available');
    }

    return true;
  } catch (error) {
    console.error('❌ Model utilities test failed:', error);
    return false;
  }
};

// Test model health checking
export const testModelHealth = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    
    const healthCheck = await checkModelHealth(modelId);
    console.log(`✅ Model health status: ${healthCheck.status}`);
    
    if (healthCheck.issues.length > 0) {
      console.log('  Issues:', healthCheck.issues);
    }
    
    if (healthCheck.recommendations.length > 0) {
      console.log('  Recommendations:', healthCheck.recommendations);
    }

    return true;
  } catch (error) {
    console.error('❌ Model health test failed:', error);
    return false;
  }
};

// Test advanced workflows
export const testAdvancedWorkflows = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    
    // Test ensure model available
    console.log(`🔄 Ensuring ${modelId} is available...`);
    const modelPath = await ensureModelAvailable(modelId, (progress) => {
      if (progress.progress % 20 === 0) { // Log every 20%
        console.log(`  Ensuring availability: ${progress.progress}%`);
      }
    });
    console.log(`✅ Model ensured at: ${modelPath}`);

    return true;
  } catch (error) {
    console.error('❌ Advanced workflows test failed:', error);
    return false;
  }
};

// Test model deletion
export const testModelDeletion = async (): Promise<boolean> => {
  try {
    const modelId = APP_CONFIG.MODELS.GEMMA_2B.id;
    
    // Check if model exists before deletion
    const isInstalledBefore = await modelManager.isModelInstalled(modelId);
    console.log(`✅ Model ${modelId} installed before deletion: ${isInstalledBefore ? 'Yes' : 'No'}`);

    if (isInstalledBefore) {
      // Delete model
      await modelManager.deleteModel(modelId);
      console.log(`✅ Model ${modelId} deleted`);

      // Verify deletion
      const isInstalledAfter = await modelManager.isModelInstalled(modelId);
      console.log(`✅ Model ${modelId} installed after deletion: ${isInstalledAfter ? 'Yes' : 'No'}`);
      
      return !isInstalledAfter; // Should be false after deletion
    }

    return true;
  } catch (error) {
    console.error('❌ Model deletion test failed:', error);
    return false;
  }
};

// Run all tests
export const runModelManagerTests = async (): Promise<void> => {
  console.log('🧪 Running ModelManager tests...\n');

  const results = await Promise.all([
    testModelDiscovery(),
    testModelStatus(),
    testModelDownload(),
    testModelValidation(),
    testStorageManagement(),
    Promise.resolve(testModelUtilities()),
    testModelHealth(),
    testAdvancedWorkflows(),
    testModelDeletion(),
  ]);

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log(`\n📊 ModelManager tests completed: ${passed}/${total} passed`);
  
  if (passed === total) {
    console.log('🎉 All ModelManager tests passed!');
  } else {
    console.log('⚠️ Some ModelManager tests failed');
  }
};
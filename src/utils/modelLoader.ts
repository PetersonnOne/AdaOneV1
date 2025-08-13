import * as FileSystem from 'expo-file-system';
import { Asset } from 'expo-asset';
import { modelManager } from '../services/ModelManager';
import { APP_CONFIG } from './constants';

export interface BundledModelInfo {
  modelId: string;
  bundledPath: string;
  targetPath: string;
  size: string;
}

// Configuration for bundled models
export const BUNDLED_MODELS: BundledModelInfo[] = [
  {
    modelId: APP_CONFIG.MODELS.GEMMA_3N.id,
    bundledPath: 'models/gemma-3n-e2b-it-int4.task', // Updated to match actual file
    targetPath: `${FileSystem.documentDirectory}models/gemma-3n.task`,
    size: APP_CONFIG.MODELS.GEMMA_3N.size,
  },
];

/**
 * Copy bundled model from app bundle to document directory
 */
export const copyBundledModel = async (modelId: string): Promise<string> => {
  const bundledModel = BUNDLED_MODELS.find(m => m.modelId === modelId);
  if (!bundledModel) {
    throw new Error(`Bundled model not found: ${modelId}`);
  }

  try {
    // Ensure models directory exists
    const modelsDir = `${FileSystem.documentDirectory}models/`;
    const dirInfo = await FileSystem.getInfoAsync(modelsDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(modelsDir, { intermediates: true });
    }

    // Check if model already exists in target location
    const targetInfo = await FileSystem.getInfoAsync(bundledModel.targetPath);
    if (targetInfo.exists) {
      console.log(`Model ${modelId} already exists at ${bundledModel.targetPath}`);
      return bundledModel.targetPath;
    }

    // Copy from bundle to document directory
    console.log(`Copying bundled model ${modelId} to ${bundledModel.targetPath}`);
    
    // For bundled assets, we need to use Asset.fromModule or similar
    // This is a simplified approach - you may need to adjust based on how you bundle the model
    const bundledAssetPath = `${FileSystem.bundleDirectory}${bundledModel.bundledPath}`;
    
    // Check if bundled file exists
    const bundledInfo = await FileSystem.getInfoAsync(bundledAssetPath);
    if (!bundledInfo.exists) {
      throw new Error(`Bundled model file not found at: ${bundledAssetPath}`);
    }

    // Copy the file
    await FileSystem.copyAsync({
      from: bundledAssetPath,
      to: bundledModel.targetPath,
    });

    console.log(`Successfully copied model ${modelId} to ${bundledModel.targetPath}`);
    return bundledModel.targetPath;

  } catch (error) {
    console.error(`Failed to copy bundled model ${modelId}:`, error);
    throw new Error(`Failed to copy bundled model: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};

/**
 * Initialize all bundled models on app startup
 */
export const initializeBundledModels = async (): Promise<void> => {
  console.log('Initializing bundled models...');
  
  for (const bundledModel of BUNDLED_MODELS) {
    try {
      await copyBundledModel(bundledModel.modelId);
      console.log(`Initialized bundled model: ${bundledModel.modelId}`);
    } catch (error) {
      console.error(`Failed to initialize bundled model ${bundledModel.modelId}:`, error);
      // Continue with other models even if one fails
    }
  }
  
  console.log('Bundled models initialization complete');
};

/**
 * Check if a model is available as a bundled asset
 */
export const isBundledModel = (modelId: string): boolean => {
  return BUNDLED_MODELS.some(m => m.modelId === modelId);
};

/**
 * Get bundled model info
 */
export const getBundledModelInfo = (modelId: string): BundledModelInfo | null => {
  return BUNDLED_MODELS.find(m => m.modelId === modelId) || null;
};

/**
 * Load a bundled model into the app
 */
export const loadBundledModel = async (modelId: string): Promise<string> => {
  if (!isBundledModel(modelId)) {
    throw new Error(`Model ${modelId} is not available as a bundled model`);
  }

  // First copy the model to the document directory
  const modelPath = await copyBundledModel(modelId);
  
  // Validate the copied model
  const validationResult = await modelManager.validateModel(modelPath);
  if (!validationResult.isValid) {
    throw new Error(`Bundled model validation failed: ${validationResult.errors.join(', ')}`);
  }

  return modelPath;
};
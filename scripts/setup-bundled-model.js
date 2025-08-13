#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

/**
 * Script to help set up bundled Gemma models
 * This script checks for model files and provides guidance on proper placement
 */

const MODELS_DIR = path.join(__dirname, '..', 'models');
const EXPECTED_MODELS = {
  'gemma-3n': {
    possibleNames: [
      'gemma-3n.safetensors',
      'gemma-3n.bin',
      'gemma-3n.tflite',
      'gemma-3n-e2b-it-int4.safetensors',
      'gemma-3n-e2b-it-int4.bin',
      'gemma-3n-e2b-it-int4.tflite',
      'gemma_3n_e2b_it_int4.tflite'
    ],
    description: 'Gemma 3n model (latest version with improved performance)'
  },
  'gemma-2b': {
    possibleNames: [
      'gemma-2b.safetensors',
      'gemma-2b.bin',
      'gemma-2b.tflite'
    ],
    description: 'Gemma 2B model (faster, lower memory)'
  },
  'gemma-7b': {
    possibleNames: [
      'gemma-7b.safetensors',
      'gemma-7b.bin',
      'gemma-7b.tflite'
    ],
    description: 'Gemma 7B model (higher quality, more memory)'
  }
};

function checkModelsDirectory() {
  console.log('🔍 Checking models directory...');
  
  if (!fs.existsSync(MODELS_DIR)) {
    console.log('📁 Creating models directory...');
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }

  const files = fs.readdirSync(MODELS_DIR);
  console.log(`📂 Models directory: ${MODELS_DIR}`);
  console.log(`📄 Found ${files.length} files:`, files);

  return files;
}

function analyzeFoundModels(files) {
  console.log('\n🔍 Analyzing found models...');
  
  const foundModels = {};
  
  for (const [modelId, config] of Object.entries(EXPECTED_MODELS)) {
    const matchingFiles = files.filter(file => 
      config.possibleNames.some(name => 
        file.toLowerCase().includes(name.toLowerCase()) ||
        name.toLowerCase().includes(file.toLowerCase())
      )
    );

    if (matchingFiles.length > 0) {
      foundModels[modelId] = {
        files: matchingFiles,
        config: config
      };
    }
  }

  return foundModels;
}

function validateModelFiles(foundModels) {
  console.log('\n✅ Validating model files...');
  
  for (const [modelId, data] of Object.entries(foundModels)) {
    console.log(`\n📋 ${modelId.toUpperCase()}:`);
    console.log(`   Description: ${data.config.description}`);
    
    for (const file of data.files) {
      const filePath = path.join(MODELS_DIR, file);
      const stats = fs.statSync(filePath);
      const sizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
      
      console.log(`   ✓ ${file}`);
      console.log(`     Size: ${sizeInMB} MB`);
      console.log(`     Modified: ${stats.mtime.toISOString()}`);
      
      // Basic validation
      if (stats.size < 1024 * 1024) { // Less than 1MB
        console.log(`     ⚠️  Warning: File seems too small for a model`);
      }
      
      if (stats.size > 10 * 1024 * 1024 * 1024) { // Greater than 10GB
        console.log(`     ⚠️  Warning: File seems unusually large`);
      }
    }
  }
}

function provideGuidance(files, foundModels) {
  console.log('\n📋 SETUP GUIDANCE:');
  console.log('==================');

  if (Object.keys(foundModels).length === 0) {
    console.log('\n❌ No model files found!');
    console.log('\n📥 To add the Gemma 3n model from Kaggle:');
    console.log('   1. Download the model from: https://kaggle.com/models/google/gemma-3n/tfLite/gemma-3n-e2b-it-int4');
    console.log('   2. Place the downloaded file in: ' + MODELS_DIR);
    console.log('   3. Rename it to one of these names:');
    EXPECTED_MODELS['gemma-3n'].possibleNames.forEach(name => {
      console.log(`      - ${name}`);
    });
    console.log('   4. Run this script again to verify');
  } else {
    console.log('\n✅ Found models:');
    Object.keys(foundModels).forEach(modelId => {
      console.log(`   ✓ ${modelId}`);
    });

    const missingModels = Object.keys(EXPECTED_MODELS).filter(
      modelId => !foundModels[modelId]
    );

    if (missingModels.length > 0) {
      console.log('\n📥 Missing models (optional):');
      missingModels.forEach(modelId => {
        console.log(`   - ${modelId}: ${EXPECTED_MODELS[modelId].description}`);
      });
    }
  }

  console.log('\n🚀 Next steps:');
  console.log('   1. Ensure your model files are in the correct location');
  console.log('   2. Run your React Native app: npm start or expo start');
  console.log('   3. The app will automatically detect bundled models');
  console.log('\n💡 Note: Bundled models are loaded faster than downloaded models!');
}

function main() {
  console.log('🤖 Gemma Model Setup Script');
  console.log('============================\n');

  try {
    const files = checkModelsDirectory();
    const foundModels = analyzeFoundModels(files);
    
    if (Object.keys(foundModels).length > 0) {
      validateModelFiles(foundModels);
    }
    
    provideGuidance(files, foundModels);

  } catch (error) {
    console.error('❌ Error during setup:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { checkModelsDirectory, analyzeFoundModels, validateModelFiles };
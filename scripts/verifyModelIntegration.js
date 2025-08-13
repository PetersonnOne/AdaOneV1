#!/usr/bin/env node

/**
 * Model Integration Verification Script
 * 
 * This script verifies that all AI modules are properly configured
 * to work with the Gemma 3n model (gemma-3n-e2b-it-int4.task)
 */

const fs = require('fs');
const path = require('path');

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function checkFileExists(filePath, description) {
  const fullPath = path.join(__dirname, '..', filePath);
  const exists = fs.existsSync(fullPath);
  
  if (exists) {
    log(`✅ ${description}: Found at ${filePath}`, colors.green);
    return true;
  } else {
    log(`❌ ${description}: Missing at ${filePath}`, colors.red);
    return false;
  }
}

function checkFileContent(filePath, searchTerms, description) {
  const fullPath = path.join(__dirname, '..', filePath);
  
  if (!fs.existsSync(fullPath)) {
    log(`❌ ${description}: File not found at ${filePath}`, colors.red);
    return false;
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  const foundTerms = [];
  const missingTerms = [];

  searchTerms.forEach(term => {
    if (content.includes(term)) {
      foundTerms.push(term);
    } else {
      missingTerms.push(term);
    }
  });

  if (missingTerms.length === 0) {
    log(`✅ ${description}: All required configurations found`, colors.green);
    return true;
  } else {
    log(`⚠️  ${description}: Missing configurations: ${missingTerms.join(', ')}`, colors.yellow);
    return false;
  }
}

function main() {
  log(`${colors.bold}🔍 Verifying Gemma 3n Model Integration${colors.reset}\n`);

  let allChecksPass = true;

  // 1. Check if model file exists
  log(`${colors.blue}1. Checking Model File...${colors.reset}`);
  const modelExists = checkFileExists('models/gemma-3n-e2b-it-int4.task', 'Gemma 3n Model File');
  if (!modelExists) {
    log(`   📥 Please download the model from Kaggle and place it at: models/gemma-3n-e2b-it-int4.task`, colors.yellow);
    allChecksPass = false;
  }

  // 2. Check model loader configuration
  log(`\n${colors.blue}2. Checking Model Loader Configuration...${colors.reset}`);
  const modelLoaderOk = checkFileContent(
    'src/utils/modelLoader.ts',
    [
      'gemma-3n-e2b-it-int4.task',
      'bundledPath: \'models/gemma-3n-e2b-it-int4.task\'',
      'targetPath: `${FileSystem.documentDirectory}models/gemma-3n.task`'
    ],
    'Model Loader Configuration'
  );
  if (!modelLoaderOk) allChecksPass = false;

  // 3. Check model manager configuration
  log(`\n${colors.blue}3. Checking Model Manager Configuration...${colors.reset}`);
  const modelManagerOk = checkFileContent(
    'src/services/ModelManager.ts',
    [
      '.task',
      'APP_CONFIG.MODELS.GEMMA_3N',
      'GEMMA_3N_MEMORY_LIMIT',
      'GEMMA_3N_MAX_RESPONSE_TIME'
    ],
    'Model Manager Configuration'
  );
  if (!modelManagerOk) allChecksPass = false;

  // 4. Check constants configuration
  log(`\n${colors.blue}4. Checking Constants Configuration...${colors.reset}`);
  const constantsOk = checkFileContent(
    'src/utils/constants.ts',
    [
      'GEMMA_3N_MAX_RESPONSE_TIME: 3000',
      'GEMMA_3N_MEMORY_LIMIT: 2560',
      'GEMMA_3N: {',
      'id: \'gemma-3n\'',
      'name: \'Gemma 3n\'',
      'size: \'2.1GB\''
    ],
    'Constants Configuration'
  );
  if (!constantsOk) allChecksPass = false;

  // 5. Check GemmaService integration
  log(`\n${colors.blue}5. Checking GemmaService Integration...${colors.reset}`);
  const gemmaServiceOk = checkFileContent(
    'src/services/GemmaService.ts',
    [
      'extractModelIdFromPath',
      'APP_CONFIG.MODELS.GEMMA_3N.id',
      'GEMMA_3N_MAX_RESPONSE_TIME',
      'modelManager.getModelInfo'
    ],
    'GemmaService Integration'
  );
  if (!gemmaServiceOk) allChecksPass = false;

  // 6. Check splash screen initialization
  log(`\n${colors.blue}6. Checking App Initialization...${colors.reset}`);
  const initOk = checkFileContent(
    'src/services/SplashScreenManager.ts',
    [
      'initializeBundledModels',
      'await this.initializeBundledModels()'
    ],
    'App Initialization'
  );
  if (!initOk) allChecksPass = false;

  // 7. Check persona system integration
  log(`\n${colors.blue}7. Checking AI Persona System...${colors.reset}`);
  const personaExists = checkFileExists('src/services/PersonaService.ts', 'Persona Service');
  if (!personaExists) allChecksPass = false;

  // 8. Check ExperienceAI system
  log(`\n${colors.blue}8. Checking ExperienceAI System...${colors.reset}`);
  const experienceAIExists = checkFileExists('src/services/ExperienceAIService.ts', 'ExperienceAI Service');
  if (!experienceAIExists) allChecksPass = false;

  // 9. Check collaboration system
  log(`\n${colors.blue}9. Checking Collaboration System...${colors.reset}`);
  const collaborationExists = checkFileExists('src/services/CollaborationService.ts', 'Collaboration Service');
  if (!collaborationExists) allChecksPass = false;

  // 10. Check navigation system
  log(`\n${colors.blue}10. Checking Navigation System...${colors.reset}`);
  const navigationExists = checkFileExists('src/components/navigation/StickyMenuBar.tsx', 'Sticky Menu Bar');
  if (!navigationExists) allChecksPass = false;

  // Summary
  log(`\n${colors.bold}📋 Verification Summary${colors.reset}`);
  if (allChecksPass) {
    log(`🎉 All AI modules are properly configured for Gemma 3n model!`, colors.green);
    log(`\n${colors.bold}Next Steps:${colors.reset}`);
    log(`1. Ensure the model file is downloaded and placed correctly`);
    log(`2. Build and run your app: npm run android or npm run ios`);
    log(`3. The model will be automatically initialized on first launch`);
  } else {
    log(`⚠️  Some configurations need attention. Please review the issues above.`, colors.yellow);
    log(`\n${colors.bold}Troubleshooting:${colors.reset}`);
    log(`1. Make sure you've downloaded the Gemma 3n model from Kaggle`);
    log(`2. Place it at: GemmaApp/models/gemma-3n-e2b-it-int4.task`);
    log(`3. Ensure all service files are properly implemented`);
    log(`4. Check that the model configuration matches the actual file`);
  }

  // Additional information
  log(`\n${colors.bold}📚 Model Information:${colors.reset}`);
  log(`• Model ID: gemma-3n`);
  log(`• File Name: gemma-3n-e2b-it-int4.task`);
  log(`• Expected Size: ~2.1GB`);
  log(`• Memory Limit: 2.5GB`);
  log(`• Max Response Time: 3 seconds`);
  log(`• Format: TensorFlow Lite (.task)`);

  log(`\n${colors.bold}🔗 Integration Points:${colors.reset}`);
  log(`• Model Loader: Handles bundled model copying`);
  log(`• Model Manager: Manages model lifecycle and validation`);
  log(`• Gemma Service: Provides inference capabilities`);
  log(`• Persona System: Uses model for personalized responses`);
  log(`• ExperienceAI: Uses model for camera-based analysis`);
  log(`• Collaboration: Uses model for shared AI experiences`);

  process.exit(allChecksPass ? 0 : 1);
}

if (require.main === module) {
  main();
}

module.exports = { checkFileExists, checkFileContent };
#!/usr/bin/env node

/**
 * Ada One Deployment Validation Script
 * 
 * This script validates that all components are ready for deployment
 * and checks for common issues that could affect the production build.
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

function logSuccess(message) {
  log(`✅ ${message}`, colors.green);
}

function logError(message) {
  log(`❌ ${message}`, colors.red);
}

function logWarning(message) {
  log(`⚠️  ${message}`, colors.yellow);
}

function logInfo(message) {
  log(`ℹ️  ${message}`, colors.blue);
}

class DeploymentValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.projectRoot = path.resolve(__dirname, '..');
  }

  // Check if file exists
  fileExists(filePath) {
    return fs.existsSync(path.join(this.projectRoot, filePath));
  }

  // Read JSON file
  readJsonFile(filePath) {
    try {
      const fullPath = path.join(this.projectRoot, filePath);
      const content = fs.readFileSync(fullPath, 'utf8');
      return JSON.parse(content);
    } catch (error) {
      return null;
    }
  }

  // Read text file
  readTextFile(filePath) {
    try {
      const fullPath = path.join(this.projectRoot, filePath);
      return fs.readFileSync(fullPath, 'utf8');
    } catch (error) {
      return null;
    }
  }

  // Validate package.json
  validatePackageJson() {
    logInfo('Validating package.json...');
    
    const packageJson = this.readJsonFile('package.json');
    if (!packageJson) {
      this.errors.push('package.json not found');
      return;
    }

    // Check required fields
    const requiredFields = ['name', 'version', 'main', 'scripts'];
    requiredFields.forEach(field => {
      if (!packageJson[field]) {
        this.errors.push(`package.json missing required field: ${field}`);
      }
    });

    // Check required scripts
    const requiredScripts = ['start', 'test'];
    requiredScripts.forEach(script => {
      if (!packageJson.scripts || !packageJson.scripts[script]) {
        this.warnings.push(`package.json missing recommended script: ${script}`);
      }
    });

    // Check dependencies
    const requiredDeps = [
      'expo',
      'react',
      'react-native',
      '@react-native-async-storage/async-storage',
      'expo-camera',
      'expo-speech'
    ];

    requiredDeps.forEach(dep => {
      if (!packageJson.dependencies || !packageJson.dependencies[dep]) {
        this.errors.push(`Missing required dependency: ${dep}`);
      }
    });

    logSuccess('package.json validation completed');
  }

  // Validate app.json/expo configuration
  validateExpoConfig() {
    logInfo('Validating Expo configuration...');
    
    const appJson = this.readJsonFile('app.json');
    if (!appJson || !appJson.expo) {
      this.errors.push('app.json or expo configuration not found');
      return;
    }

    const expo = appJson.expo;

    // Check required fields
    const requiredFields = ['name', 'slug', 'version', 'orientation', 'icon'];
    requiredFields.forEach(field => {
      if (!expo[field]) {
        this.errors.push(`Expo config missing required field: ${field}`);
      }
    });

    // Check platform-specific configs
    if (!expo.ios || !expo.ios.bundleIdentifier) {
      this.errors.push('iOS bundle identifier not configured');
    }

    if (!expo.android || !expo.android.package) {
      this.errors.push('Android package name not configured');
    }

    // Check permissions
    if (expo.ios && expo.ios.infoPlist) {
      const requiredPermissions = [
        'NSCameraUsageDescription',
        'NSMicrophoneUsageDescription'
      ];
      
      requiredPermissions.forEach(permission => {
        if (!expo.ios.infoPlist[permission]) {
          this.warnings.push(`iOS permission description missing: ${permission}`);
        }
      });
    }

    logSuccess('Expo configuration validation completed');
  }

  // Validate TypeScript configuration
  validateTypeScript() {
    logInfo('Validating TypeScript configuration...');
    
    const tsConfig = this.readJsonFile('tsconfig.json');
    if (!tsConfig) {
      this.warnings.push('tsconfig.json not found - TypeScript not configured');
      return;
    }

    // Check compiler options
    if (!tsConfig.compilerOptions) {
      this.errors.push('TypeScript compilerOptions not configured');
      return;
    }

    const compilerOptions = tsConfig.compilerOptions;
    
    // Recommended settings for React Native
    const recommendedSettings = {
      strict: true,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      jsx: 'react-native'
    };

    Object.entries(recommendedSettings).forEach(([key, value]) => {
      if (compilerOptions[key] !== value) {
        this.warnings.push(`TypeScript: Recommended setting ${key}: ${value}`);
      }
    });

    logSuccess('TypeScript configuration validation completed');
  }

  // Validate core source files
  validateSourceFiles() {
    logInfo('Validating core source files...');
    
    const requiredFiles = [
      'src/screens/SplashScreen.tsx',
      'src/screens/EULAModal.tsx',
      'src/screens/AppExpirationScreen.tsx',
      'src/screens/EnhancedMainScreen.tsx',
      'src/services/PersonaManager.ts',
      'src/services/ExperienceAIService.ts',
      'src/services/SplashScreenManager.ts',
      'src/services/PrivacyControlService.ts',
      'src/services/IntegratedServiceManager.ts',
      'src/config/production.ts'
    ];

    requiredFiles.forEach(file => {
      if (!this.fileExists(file)) {
        this.errors.push(`Required source file missing: ${file}`);
      }
    });

    // Check for test files
    const testDirectories = [
      'src/__tests__',
      'src/services/__tests__',
      'src/hooks/__tests__'
    ];

    testDirectories.forEach(dir => {
      if (!this.fileExists(dir)) {
        this.warnings.push(`Test directory missing: ${dir}`);
      }
    });

    logSuccess('Source files validation completed');
  }

  // Validate production configuration
  validateProductionConfig() {
    logInfo('Validating production configuration...');
    
    const configContent = this.readTextFile('src/config/production.ts');
    if (!configContent) {
      this.errors.push('Production configuration file missing');
      return;
    }

    // Check for required configuration sections
    const requiredSections = [
      'app:',
      'preview:',
      'features:',
      'performance:',
      'security:',
      'legal:'
    ];

    requiredSections.forEach(section => {
      if (!configContent.includes(section)) {
        this.warnings.push(`Production config missing section: ${section}`);
      }
    });

    // Check for sensitive data (should not be in config)
    const sensitivePatterns = [
      /api[_-]?key/i,
      /secret/i,
      /password/i,
      /token/i
    ];

    sensitivePatterns.forEach(pattern => {
      if (pattern.test(configContent)) {
        this.warnings.push('Potential sensitive data found in production config');
      }
    });

    logSuccess('Production configuration validation completed');
  }

  // Validate documentation
  validateDocumentation() {
    logInfo('Validating documentation...');
    
    const requiredDocs = [
      'README.md',
      'DEPLOYMENT.md',
      'USER_GUIDE.md'
    ];

    requiredDocs.forEach(doc => {
      if (!this.fileExists(doc)) {
        this.warnings.push(`Documentation file missing: ${doc}`);
      }
    });

    // Check README content
    const readme = this.readTextFile('README.md');
    if (readme) {
      const requiredSections = [
        '# Ada One',
        'Installation',
        'Usage',
        'Features'
      ];

      requiredSections.forEach(section => {
        if (!readme.includes(section)) {
          this.warnings.push(`README missing section: ${section}`);
        }
      });
    }

    logSuccess('Documentation validation completed');
  }

  // Validate assets
  validateAssets() {
    logInfo('Validating assets...');
    
    const requiredAssets = [
      'assets/icon.png',
      'assets/splash.png',
      'assets/adaptive-icon.png'
    ];

    requiredAssets.forEach(asset => {
      if (!this.fileExists(asset)) {
        this.errors.push(`Required asset missing: ${asset}`);
      }
    });

    logSuccess('Assets validation completed');
  }

  // Validate security settings
  validateSecurity() {
    logInfo('Validating security settings...');
    
    // Check for common security issues
    const packageJson = this.readJsonFile('package.json');
    if (packageJson && packageJson.dependencies) {
      // Check for known vulnerable packages (this would be more comprehensive in real implementation)
      const potentiallyVulnerable = ['lodash', 'moment'];
      
      potentiallyVulnerable.forEach(pkg => {
        if (packageJson.dependencies[pkg]) {
          this.warnings.push(`Consider updating potentially vulnerable package: ${pkg}`);
        }
      });
    }

    // Check for debug code in production files
    const productionFiles = [
      'src/config/production.ts',
      'src/services/IntegratedServiceManager.ts'
    ];

    productionFiles.forEach(file => {
      const content = this.readTextFile(file);
      if (content && content.includes('console.log')) {
        this.warnings.push(`Debug code found in production file: ${file}`);
      }
    });

    logSuccess('Security validation completed');
  }

  // Validate preview version settings
  validatePreviewVersion() {
    logInfo('Validating preview version settings...');
    
    const configContent = this.readTextFile('src/config/production.ts');
    if (!configContent) {
      return;
    }

    // Check expiration date
    if (!configContent.includes('2025-10-31')) {
      this.warnings.push('Preview expiration date may not be set correctly');
    }

    // Check preview enabled
    if (!configContent.includes('preview: {')) {
      this.errors.push('Preview configuration section missing');
    }

    // Check for preview indicators
    const splashContent = this.readTextFile('src/screens/SplashScreen.tsx');
    if (splashContent && !splashContent.includes('Preview')) {
      this.warnings.push('Preview version indicator may be missing from splash screen');
    }

    logSuccess('Preview version validation completed');
  }

  // Run all validations
  async validate() {
    log(`${colors.bold}🚀 Ada One Deployment Validation${colors.reset}\n`);
    
    this.validatePackageJson();
    this.validateExpoConfig();
    this.validateTypeScript();
    this.validateSourceFiles();
    this.validateProductionConfig();
    this.validateDocumentation();
    this.validateAssets();
    this.validateSecurity();
    this.validatePreviewVersion();

    // Summary
    log(`\n${colors.bold}📊 Validation Summary${colors.reset}`);
    
    if (this.errors.length === 0 && this.warnings.length === 0) {
      logSuccess('All validations passed! ✨');
      logInfo('Your Ada One app is ready for deployment! 🚀');
    } else {
      if (this.errors.length > 0) {
        log(`\n${colors.bold}❌ Errors (${this.errors.length}):${colors.reset}`);
        this.errors.forEach(error => logError(error));
      }

      if (this.warnings.length > 0) {
        log(`\n${colors.bold}⚠️  Warnings (${this.warnings.length}):${colors.reset}`);
        this.warnings.forEach(warning => logWarning(warning));
      }

      if (this.errors.length > 0) {
        log(`\n${colors.red}${colors.bold}❌ Deployment validation failed. Please fix the errors above.${colors.reset}`);
        process.exit(1);
      } else {
        log(`\n${colors.yellow}${colors.bold}⚠️  Deployment validation passed with warnings. Consider addressing them before deployment.${colors.reset}`);
      }
    }

    // Deployment readiness checklist
    log(`\n${colors.bold}📋 Deployment Readiness Checklist${colors.reset}`);
    log('□ All validation errors fixed');
    log('□ App tested on target devices');
    log('□ Performance benchmarks met');
    log('□ Privacy policy and terms reviewed');
    log('□ App store metadata prepared');
    log('□ Screenshots and preview videos ready');
    log('□ Support documentation updated');
    log('□ Monitoring and analytics configured');
    
    log(`\n${colors.blue}For detailed deployment instructions, see DEPLOYMENT.md${colors.reset}`);
  }
}

// Run validation
const validator = new DeploymentValidator();
validator.validate().catch(error => {
  logError(`Validation failed: ${error.message}`);
  process.exit(1);
});
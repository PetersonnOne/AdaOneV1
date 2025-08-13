const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add web support
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Handle platform-specific extensions
config.resolver.sourceExts = [...config.resolver.sourceExts, 'web.js', 'web.ts', 'web.tsx'];

// Add support for model files
config.resolver.assetExts = [...config.resolver.assetExts, 'safetensors', 'bin', 'onnx'];

// Increase max file size for model assets (default is 10MB, we need more for models)
config.transformer.maxWorkerCount = 1; // Use single worker for large files
config.transformer.minifierConfig = {
  keep_fnames: true,
  mangle: {
    keep_fnames: true,
  },
};

module.exports = config;
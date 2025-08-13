# Ejection Checklist: Replace Dummy Inference with Real TensorFlow Lite Task API

This document provides step-by-step instructions for replacing the placeholder/dummy inference implementations with real TensorFlow Lite Task API calls for production use.

## Overview

The current implementation uses placeholder responses and simulated processing to enable development and testing without requiring actual model files. This checklist guides you through implementing real AI inference using TensorFlow Lite Task API.

## Prerequisites

### iOS Dependencies
Add these dependencies to your `ios/Podfile`:

```ruby
# TensorFlow Lite Task API
pod 'TensorFlowLiteTaskText', '~> 0.4.4'
pod 'TensorFlowLiteTaskVision', '~> 0.4.4'
pod 'TensorFlowLiteTaskAudio', '~> 0.4.4'

# GPU Delegate for Metal acceleration
pod 'TensorFlowLiteGpuDelegate', '~> 2.13.0'

# MediaPipe for advanced AI capabilities
pod 'MediaPipeTasksGenAI', '~> 0.10.8'
```

### Android Dependencies
Add these dependencies to your `android/app/build.gradle`:

```gradle
dependencies {
    // TensorFlow Lite Task API
    implementation 'org.tensorflow:tensorflow-lite-task-text:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-task-vision:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-task-audio:0.4.4'
    
    // GPU Delegate
    implementation 'org.tensorflow:tensorflow-lite-gpu-delegate-plugin:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-gpu:2.13.0'
    
    // MediaPipe GenAI
    implementation 'com.google.mediapipe:tasks-genai:0.10.8'
}
```

## Step 1: iOS Implementation - Replace Dummy Model Loading

### File: `GemmaApp/ios/GemmaModule.swift`

**Current Code (Line ~85-120):**
```swift
// TODO: Implement actual TensorFlow Lite Task API model loading
// Placeholder implementation - simulate model loading
Thread.sleep(forTimeInterval: 2.0) // Simulate loading time
```

**Replace With:**
```swift
import TensorFlowLiteTaskText

// Add these properties to the class
private var textGenerator: TFLTextGenerator?
private var metalDelegate: TFLMetalDelegate?

// Replace the placeholder implementation
do {
    // Configure Metal delegate for GPU acceleration
    if self.useMetalDelegate {
        let metalOptions = TFLMetalDelegateOptions()
        metalOptions.allowsPrecisionLoss = true
        metalOptions.waitType = .passive
        self.metalDelegate = TFLMetalDelegate(options: metalOptions)
    }
    
    // Configure base options
    let baseOptions = TFLBaseOptions()
    baseOptions.useGPU = self.useGPU
    baseOptions.useNNAPI = false
    if let metalDelegate = self.metalDelegate {
        baseOptions.delegates = [metalDelegate]
    }
    
    // Configure text generator options
    let options = TFLTextGeneratorOptions()
    options.baseOptions = baseOptions
    options.maxTokens = 512
    options.temperature = 0.7
    options.topK = 40
    options.topP = 0.9
    
    // Load model from bundle
    guard let modelPath = Bundle.main.path(forResource: assetPath, ofType: nil) else {
        throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Model file not found in bundle"])
    }
    
    // Create text generator
    self.textGenerator = try TFLTextGenerator(modelPath: modelPath, options: options)
    
    // Update state
    self.isModelLoaded = true
    self.currentModelPath = assetPath
    self.currentModelId = modelId
    
} catch {
    throw error
}
```## Ste
p 2: iOS Implementation - Replace Dummy Text Inference

### File: `GemmaApp/ios/GemmaModule.swift`

**Current Code (Line ~200-250):**
```swift
// TODO: Implement actual text generation with TFLite Task API
// Placeholder implementation with streaming simulation
let responseText = self.generatePlaceholderResponse(text: text, persona: persona)
```

**Replace With:**
```swift
guard let textGenerator = self.textGenerator else {
    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Text generator not initialized"])
}

// Build persona-enhanced prompt
let enhancedPrompt = self.buildPersonaPrompt(text: text, persona: persona)

// Configure generation options
let generationOptions = TFLTextGeneratorOptions()
generationOptions.maxTokens = maxTokens
generationOptions.temperature = Float(temperature)
generationOptions.topK = topK
generationOptions.topP = Float(topP)

if stream {
    // Streaming generation
    var streamedTokens: [String] = []
    
    try textGenerator.generateAsync(prompt: enhancedPrompt, options: generationOptions) { [weak self] token, index in
        streamedTokens.append(token)
        
        DispatchQueue.main.async {
            self?.emitStreamingToken(token: token, index: index)
        }
    }
    
    // Wait for completion and get final result
    let responseText = streamedTokens.joined(separator: " ")
    
} else {
    // Single response generation
    let result = try textGenerator.generate(prompt: enhancedPrompt, options: generationOptions)
    let responseText = result.text
}
```

## Step 3: Android Implementation - Replace Dummy Model Loading

### File: `GemmaApp/android/app/src/main/java/com/gemmaapp/GemmaModule.java`

**Current Code (Line ~150-200):**
```java
// TODO: Implement actual TensorFlow Lite Task API model loading
// Placeholder implementation - simulate model loading
Thread.sleep(2000); // Simulate loading time
```

**Replace With:**
```java
import org.tensorflow.lite.task.text.nlclassifier.TextGenerator;
import org.tensorflow.lite.task.core.BaseOptions;
import org.tensorflow.lite.gpu.GpuDelegate;

// Add these fields to the class
private TextGenerator textGenerator;
private GpuDelegate gpuDelegate;

// Replace placeholder implementation
try {
    // Configure GPU delegate if enabled
    if (useGPUDelegate) {
        GpuDelegate.Options gpuOptions = new GpuDelegate.Options();
        gpuOptions.setPrecisionLossAllowed(true);
        gpuOptions.setInferencePreference(GpuDelegate.Options.INFERENCE_PREFERENCE_FAST_SINGLE_ANSWER);
        gpuDelegate = new GpuDelegate(gpuOptions);
    }
    
    // Configure base options
    BaseOptions.Builder baseOptionsBuilder = BaseOptions.builder();
    if (gpuDelegate != null) {
        baseOptionsBuilder.useGpu(gpuDelegate);
    }
    baseOptionsBuilder.setNumThreads(cpuThreads);
    
    // Configure text generator options
    TextGenerator.TextGeneratorOptions options = TextGenerator.TextGeneratorOptions.builder()
        .setBaseOptions(baseOptionsBuilder.build())
        .setMaxTokens(512)
        .setTemperature(0.7f)
        .setTopK(40)
        .setTopP(0.9f)
        .build();
    
    // Load model from assets
    String modelPath;
    if (useAsset) {
        // Copy from assets to cache directory
        modelPath = copyAssetToCache(assetPath);
    } else {
        modelPath = assetPath;
    }
    
    // Create text generator
    textGenerator = TextGenerator.createFromFileAndOptions(modelPath, options);
    
    // Update state
    isModelLoaded = true;
    currentModelPath = assetPath;
    currentModelId = modelId;
    
} catch (Exception e) {
    throw e;
}
```

## Step 4: Required Model Files

### Model File Locations
Place these model files in the appropriate directories:

**iOS (Bundle Resources):**
- `ios/GemmaApp/models/gemma-3n-e2b-it-int4.task`
- `ios/GemmaApp/models/object_detection_model.tflite`
- `ios/GemmaApp/models/image_classifier_model.tflite`

**Android (Assets):**
- `android/app/src/main/assets/models/gemma-3n-e2b-it-int4.task`
- `android/app/src/main/assets/models/object_detection_model.tflite`
- `android/app/src/main/assets/models/image_classifier_model.tflite`

## Step 5: Validation Checklist

Before deploying to production, verify:

- [ ] All model files are properly bundled and accessible
- [ ] GPU acceleration is working on supported devices
- [ ] Memory usage is within acceptable limits
- [ ] Inference times meet performance requirements
- [ ] Error handling works correctly for edge cases
- [ ] Fallback mechanisms are in place
- [ ] All unit tests pass with real implementations
- [ ] Integration tests work with actual model inference
- [ ] Performance metrics are being collected correctly
- [ ] Privacy requirements are maintained (on-device processing)

## Documentation References

- [TensorFlow Lite Task API - Text Generation](https://www.tensorflow.org/lite/inference_with_metadata/task_library/text_generator)
- [TensorFlow Lite Task API - Image Classification](https://www.tensorflow.org/lite/inference_with_metadata/task_library/image_classifier)
- [MediaPipe GenAI iOS Guide](https://developers.google.com/mediapipe/solutions/genai/multimodal_generation/ios)
- [MediaPipe GenAI Android Guide](https://developers.google.com/mediapipe/solutions/genai/multimodal_generation/android)
- [TensorFlow Lite GPU Delegate](https://www.tensorflow.org/lite/performance/gpu)

This checklist provides the essential steps for transitioning from placeholder implementations to production-ready AI inference using TensorFlow Lite Task API.
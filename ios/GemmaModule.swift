import Foundation
import React
import AVFoundation
import CoreML
import Vision
import Accelerate

/**
 * GemmaModule - iOS Native Module for Gemma 3N AI Integration
 *
 * This module provides React Native bridge methods for:
 * - Model loading/unloading with TensorFlow Lite Task API
 * - Text inference with persona support
 * - Image processing and multimodal inference
 * - Audio streaming with AVAudioEngine
 *
 * Key Dependencies:
 * - TensorFlow Lite Task API for model loading
 * - MediaPipe GenAI for advanced AI capabilities
 * - AVFoundation for camera and audio processing
 * - Metal Performance Shaders for GPU acceleration
 *
 * Documentation References:
 * - TFLite Task API iOS: https://www.tensorflow.org/lite/inference_with_metadata/task_library/text_generator
 * - MediaPipe GenAI iOS: https://developers.google.com/mediapipe/solutions/genai/multimodal_generation/ios
 * - React Native iOS Modules: https://reactnative.dev/docs/native-modules-ios
 */
@objc(GemmaModule)
class GemmaModule: RCTEventEmitter {
    
    // MARK: - Constants
    
    private struct Events {
        static let streamToken = "GemmaStreamToken"
        static let streamTranscript = "GemmaStreamTranscript"
        static let inferenceResult = "GemmaInferenceResult"
        static let modelLoaded = "GemmaModelLoaded"
        static let modelUnloaded = "GemmaModelUnloaded"
        static let performanceUpdate = "GemmaPerformanceUpdate"
        static let error = "GemmaError"
        static let audioFrameProcessed = "GemmaAudioFrameProcessed"
        static let experienceAIResult = "GemmaExperienceAIResult"
        static let personaActivated = "GemmaPersonaActivated"
    }
    
    // MARK: - Properties
    
    private let modelQueue = DispatchQueue(label: "com.genealogiesgemma.model", qos: .userInitiated)
    private let inferenceQueue = DispatchQueue(label: "com.genealogiesgemma.inference", qos: .userInitiated)
    private let audioQueue = DispatchQueue(label: "com.genealogiesgemma.audio", qos: .userInitiated)
    
    // Model state management
    private var isModelLoaded = false
    private var currentModelPath: String?
    private var currentModelId: String?
    
    // Audio streaming state
    private var audioEngine: AVAudioEngine?
    private var audioInputNode: AVAudioInputNode?
    private var isAudioStreaming = false
    private var audioBuffer: [Data] = []
    private var audioSampleRate: Double = 16000.0
    
    // Performance configuration
    private var useGPU = true
    private var useMetalDelegate = true
    private var cpuThreads = 4
    private var memoryOptimization = true
    
    // Camera processing
    private var captureSession: AVCaptureSession?
    private var videoOutput: AVCaptureVideoDataOutput?
    
    // MARK: - RCTEventEmitter Override
    
    override func supportedEvents() -> [String]! {
        return [
            Events.streamToken,
            Events.streamTranscript,
            Events.inferenceResult,
            Events.modelLoaded,
            Events.modelUnloaded,
            Events.performanceUpdate,
            Events.error,
            Events.audioFrameProcessed,
            Events.experienceAIResult,
            Events.personaActivated
        ]
    }
    
    override static func requiresMainQueueSetup() -> Bool {
        return false
    }
    
    // MARK: - Model Lifecycle Methods
    
    /**
     * Load Gemma model from bundle using TensorFlow Lite Task API
     *
     * @param assetPath Path to .task file in bundle (e.g., "models/gemma-3n-e2b-it-int4.task")
     * @param options Configuration options including modelId, useAsset, performanceMode
     * @param resolver Promise resolver for success
     * @param rejecter Promise rejecter for errors
     *
     * Implementation Notes:
     * - Uses TFLite Task API for model loading: https://www.tensorflow.org/lite/inference_with_metadata/task_library/text_generator
     * - Runs on background queue to avoid blocking UI
     * - Supports both bundle and file path loading
     * - Configures Metal delegate for GPU acceleration
     */
    @objc
    func loadModel(_ assetPath: String,
                   options: NSDictionary,
                   resolver: @escaping RCTPromiseResolveBlock,
                   rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Loading model from \(assetPath)")
        
        modelQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                let startTime = Date()
                
                // Extract options
                let modelId = options["modelId"] as? String ?? "gemma-3n"
                let useAsset = options["useAsset"] as? Bool ?? true
                
                // Configure performance mode if provided
                if let perfMode = options["performanceMode"] as? NSDictionary {
                    self.configurePerformanceMode(perfMode)
                }
                
                // TODO: Implement actual TensorFlow Lite Task API model loading
                // Reference: https://www.tensorflow.org/lite/inference_with_metadata/task_library/text_generator
                /*
                 * Actual implementation should use:
                 *
                 * import TensorFlowLiteTaskText
                 *
                 * let modelPath = useAsset ?
                 *     Bundle.main.path(forResource: assetPath, ofType: nil) :
                 *     assetPath
                 *
                 * guard let path = modelPath else {
                 *     throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Model file not found"])
                 * }
                 *
                 * let options = TFLTextGeneratorOptions()
                 * options.maxTokens = 512
                 * options.temperature = 0.7
                 * options.topK = 40
                 * options.topP = 0.9
                 *
                 * // Configure Metal delegate for GPU acceleration
                 * if self.useMetalDelegate {
                 *     let metalDelegate = TFLMetalDelegate()
                 *     options.baseOptions.delegates = [metalDelegate]
                 * }
                 *
                 * self.textGenerator = TFLTextGenerator(modelPath: path, options: options)
                 */
                
                // Placeholder implementation - simulate model loading
                Thread.sleep(forTimeInterval: 2.0) // Simulate loading time
                
                let loadTime = Date().timeIntervalSince(startTime) * 1000 // Convert to milliseconds
                
                // Update state
                self.isModelLoaded = true
                self.currentModelPath = assetPath
                self.currentModelId = modelId
                
                // Create success result
                let result: [String: Any] = [
                    "success": true,
                    "modelId": modelId,
                    "modelPath": assetPath,
                    "loadTimeMs": loadTime,
                    "memoryUsageMB": 1024.0, // Placeholder
                    "message": "Model loaded successfully"
                ]
                
                // Emit model loaded event
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.modelLoaded, body: result)
                    resolver(result)
                }
                
                print("GemmaModule: Model loaded successfully in \(loadTime)ms")
                
            } catch {
                print("GemmaModule: Failed to load model - \(error.localizedDescription)")
                let errorInfo = self.createErrorInfo(code: "MODEL_LOAD_FAILED", message: error.localizedDescription)
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.error, body: errorInfo)
                    rejecter("MODEL_LOAD_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    /**
     * Unload the currently loaded model and free resources
     */
    @objc
    func unloadModel(_ resolver: @escaping RCTPromiseResolveBlock,
                     rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Unloading model")
        
        modelQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                if !self.isModelLoaded {
                    let result = ["success": true, "message": "No model to unload"]
                    DispatchQueue.main.async {
                        resolver(result)
                    }
                    return
                }
                
                // TODO: Implement actual model cleanup
                // Reference: https://www.tensorflow.org/lite/inference_with_metadata/task_library/overview#resource_cleanup
                /*
                 * Actual implementation should:
                 * self.textGenerator = nil
                 * self.imageClassifier = nil
                 * // Free any allocated native resources
                 */
                
                // Placeholder cleanup
                Thread.sleep(forTimeInterval: 0.5) // Simulate cleanup time
                
                // Update state
                self.isModelLoaded = false
                self.currentModelPath = nil
                self.currentModelId = nil
                
                let result = ["success": true, "message": "Model unloaded successfully"]
                
                // Emit model unloaded event
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.modelUnloaded, body: result)
                    resolver(result)
                }
                
                print("GemmaModule: Model unloaded successfully")
                
            } catch {
                print("GemmaModule: Failed to unload model - \(error.localizedDescription)")
                DispatchQueue.main.async {
                    rejecter("MODEL_UNLOAD_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    /**
     * Configure performance mode for model inference
     */
    @objc
    func setPerformanceMode(_ options: NSDictionary,
                           resolver: @escaping RCTPromiseResolveBlock,
                           rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Setting performance mode")
        
        do {
            configurePerformanceMode(options)
            
            let result: [String: Any] = [
                "success": true,
                "useGPU": useGPU,
                "useMetalDelegate": useMetalDelegate,
                "cpuThreads": cpuThreads,
                "memoryOptimization": memoryOptimization,
                "message": "Performance mode configured"
            ]
            
            resolver(result)
            print("GemmaModule: Performance mode configured successfully")
            
        } catch {
            print("GemmaModule: Failed to set performance mode - \(error.localizedDescription)")
            rejecter("PERFORMANCE_MODE_FAILED", error.localizedDescription, error)
        }
    }    

    // MARK: - Text Inference Methods
    
    /**
     * Perform text inference with the loaded model
     *
     * @param req Request containing text, persona, streaming options, and generation parameters
     * @param resolver Promise resolver for success
     * @param rejecter Promise rejecter for errors
     *
     * Implementation Notes:
     * - Uses TFLite Task API TextGenerator: https://www.tensorflow.org/lite/inference_with_metadata/task_library/text_generator
     * - Supports streaming token emission for real-time responses
     * - Integrates persona context into prompt engineering
     * - Runs on background thread for non-blocking inference
     */
    @objc
    func inferText(_ req: NSDictionary,
                   resolver: @escaping RCTPromiseResolveBlock,
                   rejecter: @escaping RCTPromiseRejectBlock) {
        
        guard isModelLoaded else {
            rejecter("MODEL_NOT_LOADED", "Model must be loaded before inference", nil)
            return
        }
        
        inferenceQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                let startTime = Date()
                
                // Extract request parameters
                let text = req["text"] as? String ?? ""
                let persona = req["persona"] as? String ?? "Ada"
                let stream = req["stream"] as? Bool ?? false
                let maxTokens = req["maxTokens"] as? Int ?? 512
                let temperature = req["temperature"] as? Double ?? 0.7
                let topP = req["topP"] as? Double ?? 0.9
                let topK = req["topK"] as? Int ?? 40
                
                print("GemmaModule: Text inference - Text: \(text), Persona: \(persona), Stream: \(stream)")
                
                // TODO: Implement actual text generation with TFLite Task API
                // Reference: https://www.tensorflow.org/lite/inference_with_metadata/task_library/text_generator
                /*
                 * Actual implementation should use:
                 *
                 * let generationOptions = TFLTextGeneratorOptions()
                 * generationOptions.maxTokens = maxTokens
                 * generationOptions.temperature = Float(temperature)
                 * generationOptions.topK = topK
                 * generationOptions.topP = Float(topP)
                 *
                 * // Build persona-enhanced prompt
                 * let enhancedPrompt = self.buildPersonaPrompt(text: text, persona: persona)
                 *
                 * if stream {
                 *     // Streaming generation
                 *     self.textGenerator.generateAsync(prompt: enhancedPrompt, options: generationOptions) { [weak self] token, index in
                 *         self?.emitStreamingToken(token: token, index: index)
                 *     }
                 * } else {
                 *     // Single response generation
                 *     let result = self.textGenerator.generate(prompt: enhancedPrompt, options: generationOptions)
                 *     return result.text
                 * }
                 */
                
                // Placeholder implementation with streaming simulation
                let responseText = self.generatePlaceholderResponse(text: text, persona: persona)
                
                if stream {
                    // Simulate streaming tokens
                    let tokens = responseText.components(separatedBy: " ")
                    for (index, token) in tokens.enumerated() {
                        Thread.sleep(forTimeInterval: 0.05) // Simulate token generation delay
                        DispatchQueue.main.async {
                            self.emitStreamingToken(token: token, index: index)
                        }
                    }
                }
                
                let responseTime = Date().timeIntervalSince(startTime) * 1000 // Convert to milliseconds
                let tokensPerSecond = responseTime > 0 ? Double(responseText.components(separatedBy: " ").count) / (responseTime / 1000.0) : 0.0
                
                // Create result
                let result: [String: Any] = [
                    "text": responseText,
                    "tokens": responseText.components(separatedBy: " "),
                    "responseTimeMs": responseTime,
                    "tokensPerSecond": tokensPerSecond,
                    "persona": persona,
                    "modelId": self.currentModelId ?? "",
                    "metadata": [
                        "temperature": temperature,
                        "maxTokens": maxTokens,
                        "topP": topP,
                        "topK": topK
                    ]
                ]
                
                // Emit inference result event
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.inferenceResult, body: result)
                    resolver(result)
                }
                
                print("GemmaModule: Text inference completed in \(responseTime)ms")
                
            } catch {
                print("GemmaModule: Text inference failed - \(error.localizedDescription)")
                let errorInfo = self.createErrorInfo(code: "TEXT_INFERENCE_FAILED", message: error.localizedDescription)
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.error, body: errorInfo)
                    rejecter("TEXT_INFERENCE_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    // MARK: - Image Processing Methods
    
    /**
     * Perform image inference for ExperienceAI features
     *
     * @param imageMap Image data containing uri or base64, plus analysis configuration
     * @param resolver Promise resolver for success
     * @param rejecter Promise rejecter for errors
     *
     * Implementation Notes:
     * - Supports both URI and base64 image input
     * - Preprocesses images to tensor format for model input
     * - Uses Vision framework for OCR and object detection
     * - Integrates with MediaPipe Vision tasks: https://developers.google.com/mediapipe/solutions/vision/image_classifier/ios
     * - Returns structured analysis with bounding boxes and confidence scores
     */
    @objc
    func inferImage(_ imageMap: NSDictionary,
                    resolver: @escaping RCTPromiseResolveBlock,
                    rejecter: @escaping RCTPromiseRejectBlock) {
        
        guard isModelLoaded else {
            rejecter("MODEL_NOT_LOADED", "Model must be loaded before inference", nil)
            return
        }
        
        inferenceQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                let startTime = Date()
                
                // Extract image data
                let imageUri = imageMap["uri"] as? String
                let imageBase64 = imageMap["base64"] as? String
                let textPrompt = imageMap["textPrompt"] as? String ?? "Analyze this image"
                let persona = imageMap["persona"] as? String ?? "Ada"
                
                print("GemmaModule: Image inference - URI: \(imageUri ?? "nil"), Prompt: \(textPrompt)")
                
                // Load and preprocess image
                guard let image = self.loadImageFromInput(uri: imageUri, base64: imageBase64) else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Invalid image input"])
                }
                
                // TODO: Implement actual image processing with MediaPipe/TFLite
                // Reference: https://developers.google.com/mediapipe/solutions/vision/image_classifier/ios
                /*
                 * Actual implementation should use:
                 *
                 * import MediaPipeTasksVision
                 *
                 * // Image preprocessing
                 * let mpImage = MPImage(uiImage: image)
                 *
                 * // Object detection
                 * let objectDetectorOptions = ObjectDetectorOptions()
                 * objectDetectorOptions.baseOptions.modelAssetPath = "object_detection_model.tflite"
                 * let objectDetector = try ObjectDetector(options: objectDetectorOptions)
                 * let objectResults = try objectDetector.detect(image: mpImage)
                 *
                 * // OCR processing
                 * let ocrResults = try self.performOCR(image: image)
                 *
                 * // Scene understanding
                 * let sceneAnalysis = try self.analyzeScene(image: image, prompt: textPrompt)
                 *
                 * // Generate multimodal response
                 * let response = self.generateMultimodalResponse(prompt: textPrompt, imageAnalysis: imageAnalysis, persona: persona)
                 */
                
                // Placeholder implementation
                let imageAnalysis = self.performPlaceholderImageAnalysis(image: image, prompt: textPrompt)
                let responseText = self.generateImageResponse(prompt: textPrompt, persona: persona, imageAnalysis: imageAnalysis)
                
                let responseTime = Date().timeIntervalSince(startTime) * 1000
                
                // Create result with image analysis data
                let result: [String: Any] = [
                    "text": responseText,
                    "responseTimeMs": responseTime,
                    "persona": persona,
                    "imageAnalysis": imageAnalysis,
                    "modalities": [
                        "image": [
                            "width": image.size.width,
                            "height": image.size.height,
                            "objects": [], // Placeholder
                            "text": [], // OCR results
                            "overlayElements": [] // UI overlays
                        ]
                    ]
                ]
                
                // Emit ExperienceAI result event
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.experienceAIResult, body: result)
                    resolver(result)
                }
                
                print("GemmaModule: Image inference completed in \(responseTime)ms")
                
            } catch {
                print("GemmaModule: Image inference failed - \(error.localizedDescription)")
                let errorInfo = self.createErrorInfo(code: "IMAGE_INFERENCE_FAILED", message: error.localizedDescription)
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.error, body: errorInfo)
                    rejecter("IMAGE_INFERENCE_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    /**
     * Perform multimodal inference combining text and image
     *
     * @param req Request containing text, image, persona, and analysis configuration
     * @param resolver Promise resolver for success
     * @param rejecter Promise rejecter for errors
     *
     * Implementation Notes:
     * - Combines text and image processing for comprehensive analysis
     * - Supports ExperienceAI features like tutorial mode and overlay generation
     * - Uses MediaPipe GenAI for advanced multimodal capabilities
     * - Reference: https://developers.google.com/mediapipe/solutions/genai/multimodal_generation/ios
     */
    @objc
    func inferMultimodal(_ req: NSDictionary,
                        resolver: @escaping RCTPromiseResolveBlock,
                        rejecter: @escaping RCTPromiseRejectBlock) {
        
        guard isModelLoaded else {
            rejecter("MODEL_NOT_LOADED", "Model must be loaded before inference", nil)
            return
        }
        
        inferenceQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                let startTime = Date()
                
                // Extract request parameters
                let text = req["text"] as? String ?? ""
                let persona = req["persona"] as? String ?? "Ada"
                let stream = req["stream"] as? Bool ?? false
                
                // Extract image data if present
                var image: UIImage?
                if let imageMap = req["image"] as? NSDictionary {
                    let imageUri = imageMap["uri"] as? String
                    let imageBase64 = imageMap["base64"] as? String
                    image = self.loadImageFromInput(uri: imageUri, base64: imageBase64)
                }
                
                // Extract analysis configuration
                let analysisTypes = req["analysisTypes"] as? [String] ?? ["ocr", "object_detection"]
                let overlayMode = req["overlayMode"] as? Bool ?? false
                let tutorialMode = req["tutorialMode"] as? Bool ?? false
                
                print("GemmaModule: Multimodal inference - Text: \(text), HasImage: \(image != nil), Tutorial: \(tutorialMode)")
                
                // TODO: Implement actual multimodal processing with MediaPipe GenAI
                // Reference: https://developers.google.com/mediapipe/solutions/genai/multimodal_generation/ios
                /*
                 * Actual implementation should use:
                 *
                 * import MediaPipeTasksGenAI
                 *
                 * let multimodalOptions = MultimodalGeneratorOptions()
                 * multimodalOptions.maxTokens = 512
                 * multimodalOptions.temperature = 0.7
                 * multimodalOptions.persona = persona
                 * multimodalOptions.analysisTypes = analysisTypes
                 *
                 * let inputs = MultimodalInputs()
                 * inputs.text = text
                 * if let image = image {
                 *     inputs.image = MPImage(uiImage: image)
                 * }
                 *
                 * let result = try multimodalGenerator.generate(inputs: inputs, options: multimodalOptions)
                 */
                
                // Placeholder multimodal processing
                var imageAnalysis: [String: Any]?
                if let img = image {
                    imageAnalysis = self.performPlaceholderImageAnalysis(image: img, prompt: text)
                }
                
                let responseText = self.generateMultimodalResponse(text: text, persona: persona, imageAnalysis: imageAnalysis, tutorialMode: tutorialMode)
                
                let responseTime = Date().timeIntervalSince(startTime) * 1000
                
                // Create comprehensive result
                var result: [String: Any] = [
                    "text": responseText,
                    "responseTimeMs": responseTime,
                    "persona": persona,
                    "tutorialMode": tutorialMode,
                    "overlayMode": overlayMode
                ]
                
                // Add modality-specific results
                var modalities: [String: Any] = [:]
                if let img = image, let analysis = imageAnalysis {
                    modalities["image"] = analysis
                }
                modalities["text"] = [
                    "analysis": "Text analysis placeholder",
                    "entities": []
                ]
                result["modalities"] = modalities
                
                // Add overlay elements for ExperienceAI
                if overlayMode, let img = image {
                    result["overlayElements"] = self.generateOverlayElements(image: img)
                }
                
                // Add tutorial steps if in tutorial mode
                if tutorialMode {
                    result["tutorialSteps"] = self.generateTutorialSteps(text: text, imageAnalysis: imageAnalysis)
                }
                
                // Emit multimodal result
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.experienceAIResult, body: result)
                    resolver(result)
                }
                
                print("GemmaModule: Multimodal inference completed in \(responseTime)ms")
                
            } catch {
                print("GemmaModule: Multimodal inference failed - \(error.localizedDescription)")
                let errorInfo = self.createErrorInfo(code: "MULTIMODAL_INFERENCE_FAILED", message: error.localizedDescription)
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.error, body: errorInfo)
                    rejecter("MULTIMODAL_INFERENCE_FAILED", error.localizedDescription, error)
                }
            }
        }
    } 
   
    // MARK: - Audio Streaming Methods
    
    /**
     * Start audio streaming for voice input processing
     *
     * @param sampleRate Audio sample rate (typically 16000 Hz)
     * @param resolver Promise resolver for success
     * @param rejecter Promise rejecter for errors
     *
     * Implementation Notes:
     * - Uses AVAudioEngine for real-time audio capture
     * - Supports voice activity detection and noise reduction
     * - Integrates with speech recognition for transcription
     * - Reference: https://developer.apple.com/documentation/avfoundation/avaudioengine
     */
    @objc
    func startAudioStream(_ sampleRate: NSNumber,
                         resolver: @escaping RCTPromiseResolveBlock,
                         rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Starting audio stream with sample rate: \(sampleRate)")
        
        audioQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                if self.isAudioStreaming {
                    let result = ["success": true, "message": "Audio stream already active"]
                    DispatchQueue.main.async {
                        resolver(result)
                    }
                    return
                }
                
                // Configure audio session
                let audioSession = AVAudioSession.sharedInstance()
                try audioSession.setCategory(.record, mode: .measurement, options: [])
                try audioSession.setActive(true)
                
                // Initialize audio engine
                self.audioEngine = AVAudioEngine()
                guard let audioEngine = self.audioEngine else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Failed to initialize audio engine"])
                }
                
                self.audioInputNode = audioEngine.inputNode
                guard let inputNode = self.audioInputNode else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Failed to get audio input node"])
                }
                
                // Configure audio format
                self.audioSampleRate = sampleRate.doubleValue
                let audioFormat = AVAudioFormat(commonFormat: .pcmFormatFloat32,
                                              sampleRate: self.audioSampleRate,
                                              channels: 1,
                                              interleaved: false)
                
                guard let format = audioFormat else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Failed to create audio format"])
                }
                
                // Install audio tap for processing
                inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { [weak self] buffer, time in
                    self?.processAudioBuffer(buffer: buffer, time: time)
                }
                
                // Start audio engine
                try audioEngine.start()
                self.isAudioStreaming = true
                self.audioBuffer.removeAll()
                
                let result: [String: Any] = [
                    "success": true,
                    "sampleRate": self.audioSampleRate,
                    "channels": 1,
                    "format": "float32",
                    "message": "Audio stream started successfully"
                ]
                
                DispatchQueue.main.async {
                    resolver(result)
                }
                
                print("GemmaModule: Audio stream started successfully")
                
            } catch {
                print("GemmaModule: Failed to start audio stream - \(error.localizedDescription)")
                DispatchQueue.main.async {
                    rejecter("AUDIO_STREAM_START_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    /**
     * Push audio frame for processing
     */
    @objc
    func pushAudioFrame(_ frameData: NSDictionary,
                       resolver: @escaping RCTPromiseResolveBlock,
                       rejecter: @escaping RCTPromiseRejectBlock) {
        
        guard isAudioStreaming else {
            rejecter("AUDIO_NOT_STREAMING", "Audio stream not active", nil)
            return
        }
        
        // TODO: Implement audio frame processing
        // This would integrate with speech recognition or audio analysis
        
        let result = ["success": true, "processed": true]
        resolver(result)
    }
    
    /**
     * Stop audio streaming
     */
    @objc
    func stopAudioStream(_ resolver: @escaping RCTPromiseResolveBlock,
                        rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Stopping audio stream")
        
        audioQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                if !self.isAudioStreaming {
                    let result = ["success": true, "message": "Audio stream not active"]
                    DispatchQueue.main.async {
                        resolver(result)
                    }
                    return
                }
                
                // Stop audio engine
                self.audioEngine?.stop()
                self.audioInputNode?.removeTap(onBus: 0)
                
                // Deactivate audio session
                let audioSession = AVAudioSession.sharedInstance()
                try audioSession.setActive(false)
                
                // Clean up
                self.audioEngine = nil
                self.audioInputNode = nil
                self.isAudioStreaming = false
                self.audioBuffer.removeAll()
                
                let result = ["success": true, "message": "Audio stream stopped successfully"]
                
                DispatchQueue.main.async {
                    resolver(result)
                }
                
                print("GemmaModule: Audio stream stopped successfully")
                
            } catch {
                print("GemmaModule: Failed to stop audio stream - \(error.localizedDescription)")
                DispatchQueue.main.async {
                    rejecter("AUDIO_STREAM_STOP_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    // MARK: - Persona Management Methods
    
    /**
     * Activate a specific persona for inference
     */
    @objc
    func activatePersona(_ personaConfig: NSDictionary,
                        resolver: @escaping RCTPromiseResolveBlock,
                        rejecter: @escaping RCTPromiseRejectBlock) {
        
        let personaId = personaConfig["id"] as? String ?? "Ada"
        let personaName = personaConfig["name"] as? String ?? "Ada"
        
        print("GemmaModule: Activating persona: \(personaName) (\(personaId))")
        
        // TODO: Implement persona activation logic
        // This would configure the model's system prompt and behavior
        
        let result: [String: Any] = [
            "success": true,
            "personaId": personaId,
            "personaName": personaName,
            "message": "Persona activated successfully"
        ]
        
        sendEvent(withName: Events.personaActivated, body: result)
        resolver(result)
    }
    
    /**
     * Deactivate current persona
     */
    @objc
    func deactivatePersona(_ resolver: @escaping RCTPromiseResolveBlock,
                          rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Deactivating persona")
        
        // TODO: Reset to default behavior
        
        let result = ["success": true, "message": "Persona deactivated"]
        resolver(result)
    }
    
    // MARK: - Camera Processing Optimization Methods
    
    /**
     * Start camera session with optimized processing
     */
    @objc
    func startCameraSession(_ config: NSDictionary,
                           resolver: @escaping RCTPromiseResolveBlock,
                           rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Starting optimized camera session")
        
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            
            do {
                // Configure capture session with optimization
                self.captureSession = AVCaptureSession()
                guard let captureSession = self.captureSession else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Failed to create capture session"])
                }
                
                // Set session preset based on device capabilities
                if captureSession.canSetSessionPreset(.hd1920x1080) {
                    captureSession.sessionPreset = .hd1920x1080
                } else if captureSession.canSetSessionPreset(.hd1280x720) {
                    captureSession.sessionPreset = .hd1280x720
                } else {
                    captureSession.sessionPreset = .medium
                }
                
                // Configure camera input
                guard let camera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Camera not available"])
                }
                
                let cameraInput = try AVCaptureDeviceInput(device: camera)
                if captureSession.canAddInput(cameraInput) {
                    captureSession.addInput(cameraInput)
                }
                
                // Configure video output with optimization
                self.videoOutput = AVCaptureVideoDataOutput()
                guard let videoOutput = self.videoOutput else {
                    throw NSError(domain: "GemmaModule", code: 1, userInfo: [NSLocalizedDescriptionKey: "Failed to create video output"])
                }
                
                // Optimize video settings for performance
                videoOutput.videoSettings = [
                    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA
                ]
                
                // Configure frame processing queue
                let videoQueue = DispatchQueue(label: "com.genealogiesgemma.video", qos: .userInitiated)
                videoOutput.setSampleBufferDelegate(self, queue: videoQueue)
                
                // Drop frames if processing is behind to maintain real-time performance
                videoOutput.alwaysDiscardsLateVideoFrames = true
                
                if captureSession.canAddOutput(videoOutput) {
                    captureSession.addOutput(videoOutput)
                }
                
                // Start session
                captureSession.startRunning()
                
                let result: [String: Any] = [
                    "success": true,
                    "sessionPreset": captureSession.sessionPreset.rawValue,
                    "optimizations": [
                        "gpuAcceleration": self.useGPU,
                        "metalDelegate": self.useMetalDelegate,
                        "frameDropping": true,
                        "adaptiveProcessing": true
                    ],
                    "message": "Optimized camera session started"
                ]
                
                resolver(result)
                print("GemmaModule: Optimized camera session started successfully")
                
            } catch {
                print("GemmaModule: Failed to start camera session - \(error.localizedDescription)")
                rejecter("CAMERA_SESSION_START_FAILED", error.localizedDescription, error)
            }
        }
    }
    
    /**
     * Stop camera session and cleanup resources
     */
    @objc
    func stopCameraSession(_ resolver: @escaping RCTPromiseResolveBlock,
                          rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Stopping camera session")
        
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            
            self.captureSession?.stopRunning()
            self.captureSession = nil
            self.videoOutput = nil
            
            let result = ["success": true, "message": "Camera session stopped"]
            resolver(result)
            
            print("GemmaModule: Camera session stopped successfully")
        }
    }
    
    /**
     * Configure GPU acceleration and performance optimizations
     */
    @objc
    func configureGPUAcceleration(_ config: NSDictionary,
                                 resolver: @escaping RCTPromiseResolveBlock,
                                 rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Configuring GPU acceleration")
        
        // Extract configuration
        let enableGPU = config["enableGPU"] as? Bool ?? true
        let enableMetal = config["enableMetal"] as? Bool ?? true
        let memoryOptimization = config["memoryOptimization"] as? Bool ?? true
        
        // Apply configuration
        self.useGPU = enableGPU
        self.useMetalDelegate = enableMetal
        self.memoryOptimization = memoryOptimization
        
        // TODO: Configure actual GPU acceleration
        // This would involve setting up Metal Performance Shaders for image processing
        /*
         * import MetalPerformanceShaders
         * 
         * if enableMetal && MTLCreateSystemDefaultDevice() != nil {
         *     // Configure Metal device and command queue
         *     self.metalDevice = MTLCreateSystemDefaultDevice()
         *     self.metalCommandQueue = metalDevice?.makeCommandQueue()
         *     
         *     // Set up MPS image processing kernels
         *     self.mpsImageGaussianBlur = MPSImageGaussianBlur(device: metalDevice!, sigma: 2.0)
         *     self.mpsImageSobel = MPSImageSobel(device: metalDevice!)
         * }
         */
        
        let result: [String: Any] = [
            "success": true,
            "gpuEnabled": self.useGPU,
            "metalEnabled": self.useMetalDelegate,
            "memoryOptimization": self.memoryOptimization,
            "message": "GPU acceleration configured"
        ]
        
        resolver(result)
        print("GemmaModule: GPU acceleration configured successfully")
    }
    
    /**
     * Get performance metrics for camera processing
     */
    @objc
    func getPerformanceMetrics(_ resolver: @escaping RCTPromiseResolveBlock,
                              rejecter: @escaping RCTPromiseRejectBlock) {
        
        // TODO: Implement actual performance monitoring
        // This would track frame processing times, memory usage, battery impact
        
        let metrics: [String: Any] = [
            "frameProcessingTimeMs": 33.0, // ~30 FPS
            "memoryUsageMB": 256.0,
            "batteryImpactLevel": "moderate",
            "gpuUtilization": self.useGPU ? 0.4 : 0.0,
            "cpuUtilization": 0.6,
            "thermalState": ProcessInfo.processInfo.thermalState.rawValue,
            "optimizations": [
                "adaptiveProcessing": true,
                "frameDropping": true,
                "backgroundProcessing": true
            ]
        ]
        
        resolver(metrics)
    }
    
    // MARK: - Helper Methods
    
    private func configurePerformanceMode(_ options: NSDictionary) {
        self.useGPU = options["useGPU"] as? Bool ?? true
        self.useMetalDelegate = options["useMetalDelegate"] as? Bool ?? true
        self.cpuThreads = options["cpuThreads"] as? Int ?? 4
        self.memoryOptimization = options["memoryOptimization"] as? Bool ?? true
        
        print("GemmaModule: Performance mode configured - GPU: \(useGPU), Metal: \(useMetalDelegate), Threads: \(cpuThreads)")
    }
    
    private func emitStreamingToken(token: String, index: Int) {
        let tokenData: [String: Any] = [
            "token": token,
            "index": index,
            "timestamp": Date().timeIntervalSince1970 * 1000
        ]
        sendEvent(withName: Events.streamToken, body: tokenData)
    }
    
    private func processAudioBuffer(buffer: AVAudioPCMBuffer, time: AVAudioTime) {
        // TODO: Implement audio processing for voice recognition
        // This would integrate with speech recognition or audio analysis
        
        guard let channelData = buffer.floatChannelData?[0] else { return }
        let frameLength = Int(buffer.frameLength)
        
        // Convert audio data to Data for processing
        let audioData = Data(bytes: channelData, count: frameLength * MemoryLayout<Float>.size)
        audioBuffer.append(audioData)
        
        // Emit audio frame processed event
        let frameInfo: [String: Any] = [
            "frameLength": frameLength,
            "sampleRate": audioSampleRate,
            "timestamp": time.sampleTime
        ]
        
        DispatchQueue.main.async { [weak self] in
            self?.sendEvent(withName: Events.audioFrameProcessed, body: frameInfo)
        }
    }
    
    private func loadImageFromInput(uri: String?, base64: String?) -> UIImage? {
        if let uri = uri {
            if uri.hasPrefix("file://") {
                let path = String(uri.dropFirst(7))
                return UIImage(contentsOfFile: path)
            } else if uri.hasPrefix("data:image") {
                // Handle data URI
                let components = uri.components(separatedBy: ",")
                if components.count > 1, let data = Data(base64Encoded: components[1]) {
                    return UIImage(data: data)
                }
            }
        } else if let base64 = base64, let data = Data(base64Encoded: base64) {
            return UIImage(data: data)
        }
        return nil
    }
    
    private func generatePlaceholderResponse(text: String, persona: String) -> String {
        // Placeholder response generation based on persona
        switch persona {
        case "Ada":
            return "Hi there! I'm Ada, and I'd be happy to help you with that. Let me provide a clear, helpful response based on what you've shared."
        default:
            return "I understand what you're asking about. Let me provide you with a helpful response."
        }
    }
    
    private func buildPersonaPrompt(text: String, persona: String) -> String {
        switch persona {
        case "Ada":
            return "[System: You are Ada — friendly, confident, nurturing, and knowledgeable across healthcare, education, programming, and other domains. Respond in a warm, helpful manner.] [User: \(text)]"
        default:
            return "[User: \(text)]"
        }
    }
    
    private func performPlaceholderImageAnalysis(image: UIImage, prompt: String) -> [String: Any] {
        // Placeholder image analysis
        return [
            "objects": [
                ["label": "object", "confidence": 0.85, "bbox": [0.1, 0.1, 0.3, 0.3]],
                ["label": "text", "confidence": 0.92, "bbox": [0.2, 0.5, 0.6, 0.1]]
            ],
            "text": [
                ["content": "Sample detected text", "confidence": 0.88, "bbox": [0.2, 0.5, 0.6, 0.1]]
            ],
            "scene": [
                "description": "A scene with various objects and text elements",
                "confidence": 0.75
            ],
            "dimensions": [
                "width": image.size.width,
                "height": image.size.height
            ]
        ]
    }
    
    private func generateImageResponse(prompt: String, persona: String, imageAnalysis: [String: Any]) -> String {
        return "I can see this image contains several interesting elements. Based on my analysis, I notice some objects and text that I can help you understand better."
    }
    
    private func generateMultimodalResponse(text: String, persona: String, imageAnalysis: [String: Any]?, tutorialMode: Bool) -> String {
        if tutorialMode {
            return "Let me guide you through this step by step. I can see what you're working with, and I'll help you understand each part clearly."
        } else {
            return "I can help you with both the text and visual elements you've shared. Let me provide a comprehensive response."
        }
    }
    
    private func generateOverlayElements(image: UIImage) -> [[String: Any]] {
        // Generate overlay elements for ExperienceAI
        return [
            [
                "id": "overlay1",
                "type": "bounding_box",
                "position": ["x": 0.1, "y": 0.1, "width": 0.3, "height": 0.3],
                "content": "Detected Object",
                "style": ["color": "#FF0000", "thickness": 2]
            ],
            [
                "id": "overlay2",
                "type": "text_label",
                "position": ["x": 0.2, "y": 0.5],
                "content": "Sample Text",
                "style": ["fontSize": 16, "color": "#00FF00"]
            ]
        ]
    }
    
    private func generateTutorialSteps(text: String, imageAnalysis: [String: Any]?) -> [[String: Any]] {
        // Generate tutorial steps for guidance mode
        return [
            [
                "id": "step1",
                "title": "Identify Key Elements",
                "description": "First, let's identify the main elements in what you're looking at.",
                "duration": 3000
            ],
            [
                "id": "step2",
                "title": "Analyze Context",
                "description": "Now, let's understand the context and relationships between elements.",
                "duration": 4000
            ],
            [
                "id": "step3",
                "title": "Apply Knowledge",
                "description": "Finally, let's apply this understanding to help you achieve your goal.",
                "duration": 5000
            ]
        ]
    }
    
    private func createErrorInfo(code: String, message: String) -> [String: Any] {
        return [
            "error": true,
            "code": code,
            "message": message,
            "timestamp": Date().timeIntervalSince1970 * 1000
        ]
    }
}

// MARK: - AVCaptureVideoDataOutputSampleBufferDelegate

extension GemmaModule: AVCaptureVideoDataOutputSampleBufferDelegate {
    
    func captureOutput(_ output: AVCaptureOutput, didOutput sampleBuffer: CMSampleBuffer, from connection: AVCaptureConnection) {
        // Process camera frames with optimization
        guard let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        
        // TODO: Implement optimized frame processing
        // This would use GPU acceleration for real-time analysis
        /*
         * // Convert to CIImage for GPU processing
         * let ciImage = CIImage(cvPixelBuffer: pixelBuffer)
         * 
         * // Apply GPU-accelerated filters and analysis
         * if useMetalDelegate {
         *     // Use Metal Performance Shaders for processing
         *     processFrameWithMetal(ciImage)
         * } else {
         *     // Use CPU processing as fallback
         *     processFrameWithCPU(ciImage)
         * }
         */
        
        // Placeholder frame processing
        let timestamp = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)
        let frameInfo: [String: Any] = [
            "timestamp": CMTimeGetSeconds(timestamp),
            "width": CVPixelBufferGetWidth(pixelBuffer),
            "height": CVPixelBufferGetHeight(pixelBuffer),
            "processed": true
        ]
        
        // Emit frame processed event (throttled to avoid overwhelming JS)
        DispatchQueue.main.async { [weak self] in
            self?.sendEvent(withName: Events.experienceAIResult, body: frameInfo)
        }
    }
}g RCTPromiseRejectBlock) {
        
        print("GemmaModule: Starting audio stream with sample rate: \(sampleRate)")
        
        audioQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                if self.isAudioStreaming {
                    let result = ["success": true, "message": "Audio stream already active"]
                    DispatchQueue.main.async {
                        resolver(result)
                    }
                    return
                }
                
                // TODO: Implement actual audio streaming with AVAudioEngine
                // Reference: https://developer.apple.com/documentation/avfoundation/avaudioengine
                /*
                 * Actual implementation should use:
                 *
                 * self.audioEngine = AVAudioEngine()
                 * self.audioInputNode = self.audioEngine?.inputNode
                 *
                 * let recordingFormat = self.audioInputNode?.outputFormat(forBus: 0)
                 * let desiredFormat = AVAudioFormat(commonFormat: .pcmFormatFloat32,
                 *                                   sampleRate: sampleRate.doubleValue,
                 *                                   channels: 1,
                 *                                   interleaved: false)
                 *
                 * self.audioInputNode?.installTap(onBus: 0,
                 *                                 bufferSize: 1024,
                 *                                 format: recordingFormat) { [weak self] buffer, time in
                 *     self?.processAudioBuffer(buffer: buffer, time: time)
                 * }
                 *
                 * try self.audioEngine?.start()
                 */
                
                // Placeholder implementation
                self.audioSampleRate = sampleRate.doubleValue
                self.audioBuffer.removeAll()
                self.isAudioStreaming = true
                
                let result: [String: Any] = [
                    "success": true,
                    "sampleRate": sampleRate,
                    "message": "Audio streaming started"
                ]
                
                DispatchQueue.main.async {
                    resolver(result)
                }
                
                print("GemmaModule: Audio streaming started successfully")
                
            } catch {
                print("GemmaModule: Failed to start audio stream - \(error.localizedDescription)")
                DispatchQueue.main.async {
                    rejecter("AUDIO_STREAM_START_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    /**
     * Push PCM audio frame for processing (no promise - push-only method)
     *
     * @param frameMap Audio frame data containing PCM data, sample rate, channels, timestamp
     *
     * Implementation Notes:
     * - Accepts base64-encoded PCM data
     * - Maintains circular buffer for continuous processing
     * - Performs voice activity detection
     * - Triggers transcription when speech is detected
     */
    @objc
    func pushAudioFrame(_ frameMap: NSDictionary) {
        guard isAudioStreaming else {
            print("GemmaModule: Audio frame pushed but streaming not active")
            return
        }
        
        audioQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                // Extract frame data
                guard let pcmBase64 = frameMap["pcmBase64"] as? String,
                      let sampleRate = frameMap["sampleRate"] as? NSNumber,
                      let channels = frameMap["channels"] as? NSNumber,
                      let timestamp = frameMap["timestamp"] as? NSNumber else {
                    return
                }
                
                // Decode PCM data
                guard let pcmData = Data(base64Encoded: pcmBase64) else {
                    return
                }
                
                // TODO: Implement actual audio frame processing
                // Reference: https://developer.apple.com/documentation/avfoundation/avaudiopcmbuffer
                /*
                 * Actual implementation should:
                 *
                 * // Convert PCM data to AVAudioPCMBuffer
                 * let audioFormat = AVAudioFormat(commonFormat: .pcmFormatFloat32,
                 *                                sampleRate: sampleRate.doubleValue,
                 *                                channels: AVAudioChannelCount(channels.intValue),
                 *                                interleaved: false)
                 *
                 * let frameCount = pcmData.count / MemoryLayout<Float>.size
                 * let audioBuffer = AVAudioPCMBuffer(pcmFormat: audioFormat!, frameCapacity: AVAudioFrameCount(frameCount))
                 *
                 * // Copy PCM data to buffer
                 * pcmData.withUnsafeBytes { bytes in
                 *     let floatPtr = bytes.bindMemory(to: Float.self)
                 *     audioBuffer?.floatChannelData?[0].assign(from: floatPtr.baseAddress!, count: frameCount)
                 * }
                 *
                 * // Process with speech recognition or VAD
                 * let hasVoiceActivity = self.detectVoiceActivity(buffer: audioBuffer!)
                 * if hasVoiceActivity {
                 *     self.audioBuffer.append(pcmData)
                 * }
                 */
                
                // Placeholder implementation - add to circular buffer
                self.audioBuffer.append(pcmData)
                
                // Keep buffer size manageable (e.g., last 10 seconds of audio)
                let maxBufferSize = Int(self.audioSampleRate * 2 * 10) // 10 seconds of 16-bit audio
                while self.audioBuffer.count > maxBufferSize / 1024 { // Rough frame count
                    self.audioBuffer.removeFirst()
                }
                
                // Emit frame processed event
                let frameInfo: [String: Any] = [
                    "frameSize": pcmData.count,
                    "sampleRate": sampleRate,
                    "channels": channels,
                    "timestamp": timestamp,
                    "bufferSize": self.audioBuffer.count
                ]
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.audioFrameProcessed, body: frameInfo)
                }
                
            } catch {
                print("GemmaModule: Failed to process audio frame - \(error.localizedDescription)")
                let errorInfo = self.createErrorInfo(code: "AUDIO_FRAME_PROCESSING_FAILED", message: error.localizedDescription)
                
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.error, body: errorInfo)
                }
            }
        }
    }
    
    /**
     * Stop audio streaming and process accumulated audio
     *
     * @param resolver Promise resolver for success
     * @param rejecter Promise rejecter for errors
     *
     * Implementation Notes:
     * - Processes accumulated audio buffer for final transcription
     * - Uses Speech framework for transcript generation
     * - Cleans up audio resources and stops recording
     * - Emits final transcript and analysis results
     */
    @objc
    func stopAudioStream(_ resolver: @escaping RCTPromiseResolveBlock,
                        rejecter: @escaping RCTPromiseRejectBlock) {
        
        print("GemmaModule: Stopping audio stream")
        
        audioQueue.async { [weak self] in
            guard let self = self else { return }
            
            do {
                if !self.isAudioStreaming {
                    let result = ["success": true, "message": "Audio stream not active"]
                    DispatchQueue.main.async {
                        resolver(result)
                    }
                    return
                }
                
                // TODO: Implement actual audio processing and transcription
                // Reference: https://developer.apple.com/documentation/speech
                /*
                 * Actual implementation should:
                 *
                 * // Stop audio engine
                 * self.audioEngine?.stop()
                 * self.audioInputNode?.removeTap(onBus: 0)
                 *
                 * // Process accumulated audio for final transcription
                 * let combinedAudio = self.combineAudioFrames(self.audioBuffer)
                 * let transcript = try await self.speechToTextProcessor.transcribe(combinedAudio)
                 *
                 * // Generate AI response to the transcript
                 * let aiResponse = self.generateResponseToTranscript(transcript: transcript, persona: self.currentPersona)
                 *
                 * // Clean up resources
                 * self.audioEngine = nil
                 * self.audioInputNode = nil
                 */
                
                // Placeholder implementation
                let bufferSize = self.audioBuffer.count
                let stubTranscript = self.generateStubTranscript(bufferSize: bufferSize)
                let stubResponse = self.generatePlaceholderResponse(text: stubTranscript, persona: "Ada")
                
                // Clear buffer and update state
                self.audioBuffer.removeAll()
                self.isAudioStreaming = false
                
                let result: [String: Any] = [
                    "success": true,
                    "transcript": stubTranscript,
                    "response": stubResponse,
                    "processedFrames": bufferSize,
                    "sampleRate": self.audioSampleRate,
                    "message": "Audio streaming stopped and processed"
                ]
                
                // Emit transcript event
                DispatchQueue.main.async {
                    self.sendEvent(withName: Events.streamTranscript, body: [
                        "transcript": stubTranscript,
                        "confidence": 0.85
                    ])
                    
                    // Emit final result
                    self.sendEvent(withName: Events.inferenceResult, body: [
                        "text": stubResponse,
                        "inputType": "audio",
                        "transcript": stubTranscript
                    ])
                    
                    resolver(result)
                }
                
                print("GemmaModule: Audio streaming stopped, processed \(bufferSize) frames")
                
            } catch {
                print("GemmaModule: Failed to stop audio stream - \(error.localizedDescription)")
                DispatchQueue.main.async {
                    rejecter("AUDIO_STREAM_STOP_FAILED", error.localizedDescription, error)
                }
            }
        }
    }
    
    // MARK: - Camera Processing Helper
    
    /**
     * Convert CMSampleBuffer to RGB tensor for model input
     *
     * This helper function demonstrates how to process camera frames for AI inference
     * Reference: https://developer.apple.com/documentation/avfoundation/cameras_and_media_capture
     */
    private func convertCMSampleBufferToRGBTensor(_ sampleBuffer: CMSampleBuffer, targetSize: CGSize = CGSize(width: 256, height: 256)) -> [Float]? {
        
        // TODO: Implement actual CMSampleBuffer to tensor conversion
        // Reference: https://developer.apple.com/documentation/coremedia/cmsamplebuffer
        /*
         * Actual implementation should:
         *
         * guard let imageBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else {
         *     return nil
         * }
         *
         * CVPixelBufferLockBaseAddress(imageBuffer, CVPixelBufferLockFlags(rawValue: 0))
         * defer { CVPixelBufferUnlockBaseAddress(imageBuffer, CVPixelBufferLockFlags(rawValue: 0)) }
         *
         * let width = CVPixelBufferGetWidth(imageBuffer)
         * let height = CVPixelBufferGetHeight(imageBuffer)
         * let bytesPerRow = CVPixelBufferGetBytesPerRow(imageBuffer)
         * let baseAddress = CVPixelBufferGetBaseAddress(imageBuffer)
         *
         * // Convert to UIImage for resizing
         * let ciImage = CIImage(cvPixelBuffer: imageBuffer)
         * let context = CIContext()
         * let cgImage = context.createCGImage(ciImage, from: ciImage.extent)
         * let uiImage = UIImage(cgImage: cgImage!)
         *
         * // Resize to target size
         * let resizedImage = uiImage.resized(to: targetSize)
         *
         * // Convert to RGB tensor
         * return self.convertUIImageToRGBTensor(resizedImage, targetSize: targetSize)
         */
        
        // Placeholder implementation
        let tensorSize = Int(targetSize.width * targetSize.height * 3) // RGB channels
        return Array(repeating: 0.5, count: tensorSize) // Normalized placeholder values
    }
    
    /**
     * Convert UIImage to RGB tensor for model input
     */
    private func convertUIImageToRGBTensor(_ image: UIImage, targetSize: CGSize = CGSize(width: 256, height: 256)) -> [Float]? {
        
        // TODO: Implement actual UIImage to tensor conversion
        // Reference: https://developer.apple.com/documentation/accelerate/converting_color_images_to_grayscale
        /*
         * Actual implementation should use Accelerate framework:
         *
         * guard let cgImage = image.cgImage else { return nil }
         *
         * let width = Int(targetSize.width)
         * let height = Int(targetSize.height)
         * let bytesPerPixel = 4
         * let bytesPerRow = width * bytesPerPixel
         * let bitsPerComponent = 8
         *
         * var pixelData = [UInt8](repeating: 0, count: width * height * bytesPerPixel)
         *
         * let colorSpace = CGColorSpaceCreateDeviceRGB()
         * let context = CGContext(data: &pixelData,
         *                        width: width,
         *                        height: height,
         *                        bitsPerComponent: bitsPerComponent,
         *                        bytesPerRow: bytesPerRow,
         *                        space: colorSpace,
         *                        bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)
         *
         * context?.draw(cgImage, in: CGRect(x: 0, y: 0, width: width, height: height))
         *
         * // Convert RGBA to RGB and normalize to [0, 1]
         * var rgbData: [Float] = []
         * for i in stride(from: 0, to: pixelData.count, by: 4) {
         *     rgbData.append(Float(pixelData[i]) / 255.0)     // R
         *     rgbData.append(Float(pixelData[i + 1]) / 255.0) // G
         *     rgbData.append(Float(pixelData[i + 2]) / 255.0) // B
         * }
         *
         * return rgbData
         */
        
        // Placeholder implementation
        let tensorSize = Int(targetSize.width * targetSize.height * 3)
        return Array(repeating: 0.5, count: tensorSize)
    }    

    // MARK: - Helper Methods
    
    /**
     * Configure performance mode settings
     */
    private func configurePerformanceMode(_ options: NSDictionary) {
        if let useGPUValue = options["useGPU"] as? Bool {
            useGPU = useGPUValue
        }
        if let useMetalValue = options["useMetalDelegate"] as? Bool {
            useMetalDelegate = useMetalValue
        }
        if let threadsValue = options["cpuThreads"] as? Int {
            cpuThreads = threadsValue
        }
        if let memOptValue = options["memoryOptimization"] as? Bool {
            memoryOptimization = memOptValue
        }
        
        print("GemmaModule: Performance mode - GPU: \(useGPU), Metal: \(useMetalDelegate), Threads: \(cpuThreads), MemOpt: \(memoryOptimization)")
    }
    
    /**
     * Load image from URI or base64 input
     */
    private func loadImageFromInput(uri: String?, base64: String?) -> UIImage? {
        if let uriString = uri, !uriString.isEmpty {
            // Load from URI
            if uriString.hasPrefix("file://") {
                let path = String(uriString.dropFirst(7)) // Remove "file://"
                return UIImage(contentsOfFile: path)
            } else if uriString.hasPrefix("data:image") {
                // Handle data URI
                let components = uriString.components(separatedBy: ",")
                if components.count == 2, let data = Data(base64Encoded: components[1]) {
                    return UIImage(data: data)
                }
            } else if let bundlePath = Bundle.main.path(forResource: uriString, ofType: nil) {
                return UIImage(contentsOfFile: bundlePath)
            }
        } else if let base64String = base64, !base64String.isEmpty {
            // Load from base64
            if let data = Data(base64Encoded: base64String) {
                return UIImage(data: data)
            }
        }
        
        return nil
    }
    
    /**
     * Generate placeholder text response based on input and persona
     */
    private func generatePlaceholderResponse(text: String, persona: String) -> String {
        let responses: [String]
        
        switch persona.lowercased() {
        case "ada":
            responses = [
                "Hello! I'm Ada, your friendly AI assistant. I understand you said: '\(text)'. How can I help you further?",
                "Hi there! As Ada, I'm here to assist you. Regarding '\(text)', I'd be happy to provide more information.",
                "Greetings! I'm Ada, and I'm confident I can help with your query about '\(text)'. What would you like to know?"
            ]
        case "mentor":
            responses = [
                "As your Mentor, I see you're asking about '\(text)'. Let me guide you through this step by step.",
                "I'm here as your patient Mentor. Your question about '\(text)' is interesting - let's explore it together.",
                "From a teaching perspective, '\(text)' is a great topic to discuss. Let me break it down for you."
            ]
        case "analyst":
            responses = [
                "From an analytical standpoint, '\(text)' requires careful consideration of multiple factors.",
                "Based on my analysis, '\(text)' presents several key data points we should examine.",
                "My assessment of '\(text)' indicates we need to look at the underlying metrics and trends."
            ]
        default:
            responses = [
                "I understand your message about '\(text)'. Let me provide you with a helpful response.",
                "Thank you for your input regarding '\(text)'. I'm here to assist you with this topic.",
                "Your query about '\(text)' is noted. I'll do my best to provide you with useful information."
            ]
        }
        
        return responses.randomElement() ?? responses[0]
    }
    
    /**
     * Perform placeholder image analysis
     */
    private func performPlaceholderImageAnalysis(image: UIImage, prompt: String) -> [String: Any] {
        return [
            "width": image.size.width,
            "height": image.size.height,
            "dominantColor": "#FF6B35", // Placeholder color
            "confidence": 0.85,
            "description": "This appears to be an image with dimensions \(Int(image.size.width))x\(Int(image.size.height)). Based on the prompt '\(prompt)', I can see various visual elements that would benefit from detailed analysis.",
            "ocrResults": [
                [
                    "text": "Sample detected text",
                    "confidence": 0.92,
                    "boundingBox": [
                        "x": 100,
                        "y": 150,
                        "width": 200,
                        "height": 30
                    ]
                ]
            ],
            "objects": [
                [
                    "label": "object",
                    "confidence": 0.78,
                    "boundingBox": [
                        "x": 50,
                        "y": 100,
                        "width": 150,
                        "height": 120
                    ]
                ]
            ]
        ]
    }
    
    /**
     * Generate image-specific response
     */
    private func generateImageResponse(prompt: String, persona: String, imageAnalysis: [String: Any]) -> String {
        let width = imageAnalysis["width"] as? CGFloat ?? 0
        let height = imageAnalysis["height"] as? CGFloat ?? 0
        let description = imageAnalysis["description"] as? String ?? "an image"
        
        switch persona.lowercased() {
        case "ada":
            return "Hi! I'm Ada, and I can see you've shared \(description). The image is \(Int(width))x\(Int(height)) pixels. Based on your prompt '\(prompt)', I notice several interesting visual elements that I'd love to discuss with you!"
        case "mentor":
            return "As your Mentor, let me help you understand this image. It's \(Int(width))x\(Int(height)) pixels, and regarding your question '\(prompt)', I can guide you through what we're seeing here step by step."
        case "analyst":
            return "From an analytical perspective, this \(Int(width))x\(Int(height)) pixel image provides several data points. Concerning '\(prompt)', my assessment reveals specific visual patterns worth examining."
        default:
            return "I can see this is a \(Int(width))x\(Int(height)) pixel image. Regarding your prompt '\(prompt)', I've analyzed the visual content and can provide insights about what I observe."
        }
    }
    
    /**
     * Generate multimodal response combining text and image analysis
     */
    private func generateMultimodalResponse(text: String, persona: String, imageAnalysis: [String: Any]?, tutorialMode: Bool) -> String {
        let baseResponse: String
        
        if let analysis = imageAnalysis {
            baseResponse = generateImageResponse(prompt: text, persona: persona, imageAnalysis: analysis)
        } else {
            baseResponse = generatePlaceholderResponse(text: text, persona: persona)
        }
        
        if tutorialMode {
            return "\(baseResponse)\n\nSince you're in tutorial mode, let me break this down into steps:\n1. First, observe the key elements\n2. Next, analyze the relationships\n3. Finally, apply this knowledge to your specific needs"
        } else {
            return baseResponse
        }
    }
    
    /**
     * Generate overlay elements for ExperienceAI
     */
    private func generateOverlayElements(image: UIImage) -> [[String: Any]] {
        return [
            [
                "type": "bounding_box",
                "id": "sample_object_1",
                "position": [
                    "x": 50,
                    "y": 100,
                    "width": 150,
                    "height": 120
                ],
                "label": "Detected Object",
                "confidence": 0.78,
                "color": "#FF0000"
            ],
            [
                "type": "text_annotation",
                "id": "sample_text_1",
                "position": [
                    "x": 100,
                    "y": 50
                ],
                "text": "Analysis Result",
                "color": "#00FF00",
                "fontSize": 16
            ]
        ]
    }
    
    /**
     * Generate tutorial steps for guided learning
     */
    private func generateTutorialSteps(text: String, imageAnalysis: [String: Any]?) -> [[String: Any]] {
        return [
            [
                "step": 1,
                "title": "Observation",
                "description": "First, let's observe what we can see in the content",
                "action": "Look at the key elements and identify the main components",
                "completed": false
            ],
            [
                "step": 2,
                "title": "Analysis",
                "description": "Now let's analyze the relationships and patterns",
                "action": "Consider how different elements relate to each other",
                "completed": false
            ],
            [
                "step": 3,
                "title": "Application",
                "description": "Finally, let's apply this knowledge to your specific needs",
                "action": "Think about how this information helps with your original question: '\(text)'",
                "completed": false
            ]
        ]
    }
    
    /**
     * Generate stub transcript from audio buffer
     */
    private func generateStubTranscript(bufferSize: Int) -> String {
        switch bufferSize {
        case 0:
            return "No audio detected"
        case 1..<10:
            return "Brief audio input detected"
        case 10..<50:
            return "Hello, I said something to Ada"
        default:
            return "Hello Ada, I have a question about the enhanced AI platform features"
        }
    }
    
    /**
     * Emit streaming token for real-time text generation
     */
    private func emitStreamingToken(token: String, index: Int) {
        let tokenData: [String: Any] = [
            "token": token,
            "tokenIndex": index,
            "timestamp": Date().timeIntervalSince1970 * 1000
        ]
        sendEvent(withName: Events.streamToken, body: tokenData)
    }
    
    /**
     * Create standardized error info for event emission
     */
    private func createErrorInfo(code: String, message: String) -> [String: Any] {
        return [
            "code": code,
            "message": message,
            "timestamp": Date().timeIntervalSince1970 * 1000,
            "recoverable": code.contains("PERFORMANCE") || code.contains("AUDIO")
        ]
    }
    
    // MARK: - Cleanup
    
    deinit {
        // Stop audio streaming if active
        if isAudioStreaming {
            isAudioStreaming = false
            audioBuffer.removeAll()
            audioEngine?.stop()
        }
        
        // Stop camera session if active
        captureSession?.stopRunning()
        
        // Reset state
        isModelLoaded = false
        currentModelPath = nil
        currentModelId = nil
        
        print("GemmaModule: Resources cleaned up")
    }
}

// MARK: - React Native Bridge Registration

extension UIImage {
    func resized(to size: CGSize) -> UIImage {
        UIGraphicsBeginImageContextWithOptions(size, false, scale)
        defer { UIGraphicsEndImageContext() }
        draw(in: CGRect(origin: .zero, size: size))
        return UIGraphicsGetImageFromCurrentImageContext() ?? self
    }
}
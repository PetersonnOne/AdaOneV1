    /**
     * Perform image inference for ExperienceAI features
     * 
     * @param imageMap Image data containing uri or base64, plus analysis configuration
     * @param promise Promise to resolve with image analysis result
     */
    @ReactMethod
    fun inferImage(imageMap: ReadableMap, promise: Promise) {
        if (!isModelLoaded.get()) {
            promise.reject("MODEL_NOT_LOADED", "Model must be loaded before inference")
            return
        }
        
        inferenceExecutor.execute {
            try {
                val startTime = System.currentTimeMillis()
                
                // Extract image data
                val imageUri = imageMap.getString("uri")
                val imageBase64 = imageMap.getString("base64")
                val textPrompt = imageMap.getString("textPrompt") ?: "Analyze this image"
                val persona = imageMap.getString("persona") ?: "Ada"
                
                Log.d(TAG, "Image inference - URI: $imageUri, Prompt: $textPrompt")
                
                // Load and preprocess image
                val bitmap = loadImageFromInput(imageUri, imageBase64)
                    ?: throw IllegalArgumentException("Invalid image input")
                
                // Placeholder implementation
                val imageAnalysis = performPlaceholderImageAnalysis(bitmap, textPrompt)
                val responseText = generateImageResponse(textPrompt, persona, imageAnalysis)
                
                val responseTime = System.currentTimeMillis() - startTime
                
                // Create result with image analysis data
                val result = Arguments.createMap().apply {
                    putString("text", responseText)
                    putDouble("responseTimeMs", responseTime.toDouble())
                    putString("persona", persona)
                    putMap("imageAnalysis", imageAnalysis)
                    putMap("modalities", Arguments.createMap().apply {
                        putMap("image", Arguments.createMap().apply {
                            putInt("width", bitmap.width)
                            putInt("height", bitmap.height)
                            putArray("objects", Arguments.createArray())
                            putArray("text", Arguments.createArray())
                            putArray("overlayElements", Arguments.createArray())
                        })
                    })
                }
                
                emitEvent(EVENT_EXPERIENCE_AI_RESULT, result)
                promise.resolve(result)
                Log.d(TAG, "Image inference completed in ${responseTime}ms")
                
            } catch (e: Exception) {
                Log.e(TAG, "Image inference failed", e)
                val error = createErrorMap("IMAGE_INFERENCE_FAILED", e.message ?: "Unknown error")
                emitEvent(EVENT_ERROR, error)
                promise.reject("IMAGE_INFERENCE_FAILED", e.message, e)
            }
        }
    }

    /**
     * Perform multimodal inference combining text and image
     */
    @ReactMethod
    fun inferMultimodal(req: ReadableMap, promise: Promise) {
        if (!isModelLoaded.get()) {
            promise.reject("MODEL_NOT_LOADED", "Model must be loaded before inference")
            return
        }
        
        inferenceExecutor.execute {
            try {
                val startTime = System.currentTimeMillis()
                
                val text = req.getString("text") ?: ""
                val persona = req.getString("persona") ?: "Ada"
                val stream = req.getBoolean("stream")
                
                val imageMap = req.getMap("image")
                val bitmap = imageMap?.let { 
                    loadImageFromInput(it.getString("uri"), it.getString("base64"))
                }
                
                val analysisTypes = req.getArray("analysisTypes")?.toArrayList() ?: listOf("ocr", "object_detection")
                val overlayMode = req.getBoolean("overlayMode")
                val tutorialMode = req.getBoolean("tutorialMode")
                
                Log.d(TAG, "Multimodal inference - Text: $text, HasImage: ${bitmap != null}, Tutorial: $tutorialMode")
                
                // Placeholder multimodal processing
                val imageAnalysis = bitmap?.let { performPlaceholderImageAnalysis(it, text) }
                val responseText = generateMultimodalResponse(text, persona, imageAnalysis, tutorialMode)
                
                val responseTime = System.currentTimeMillis() - startTime
                
                val result = Arguments.createMap().apply {
                    putString("text", responseText)
                    putDouble("responseTimeMs", responseTime.toDouble())
                    putString("persona", persona)
                    putBoolean("tutorialMode", tutorialMode)
                    putBoolean("overlayMode", overlayMode)
                    
                    putMap("modalities", Arguments.createMap().apply {
                        if (bitmap != null && imageAnalysis != null) {
                            putMap("image", imageAnalysis)
                        }
                        putMap("text", Arguments.createMap().apply {
                            putString("analysis", "Text analysis placeholder")
                            putArray("entities", Arguments.createArray())
                        })
                    })
                    
                    if (overlayMode && bitmap != null) {
                        putArray("overlayElements", generateOverlayElements(bitmap))
                    }
                    
                    if (tutorialMode) {
                        putArray("tutorialSteps", generateTutorialSteps(text, imageAnalysis))
                    }
                }
                
                emitEvent(EVENT_EXPERIENCE_AI_RESULT, result)
                promise.resolve(result)
                Log.d(TAG, "Multimodal inference completed in ${responseTime}ms")
                
            } catch (e: Exception) {
                Log.e(TAG, "Multimodal inference failed", e)
                val error = createErrorMap("MULTIMODAL_INFERENCE_FAILED", e.message ?: "Unknown error")
                emitEvent(EVENT_ERROR, error)
                promise.reject("MULTIMODAL_INFERENCE_FAILED", e.message, e)
            }
        }
    } 
   /**
     * Start audio streaming for voice input processing
     * 
     * @param sampleRate Audio sample rate (typically 16000 Hz)
     * @param promise Promise to resolve when streaming starts
     * 
     * Implementation Notes:
     * - Uses MediaPipe Audio tasks: https://developers.google.com/mediapipe/solutions/audio/audio_classifier
     * - Maintains circular buffer for PCM frames
     * - Supports real-time voice activity detection (VAD)
     * - Integrates with speech recognition for transcription
     */
    @ReactMethod
    fun startAudioStream(sampleRate: Int, promise: Promise) {
        Log.d(TAG, "Starting audio stream with sample rate: $sampleRate")
        
        try {
            if (isAudioStreaming.get()) {
                promise.resolve(Arguments.createMap().apply {
                    putBoolean("success", true)
                    putString("message", "Audio stream already active")
                })
                return
            }
            
            // TODO: Implement actual audio streaming with MediaPipe
            // Reference: https://developers.google.com/mediapipe/solutions/audio/audio_classifier/android
            /*
             * Actual implementation should use:
             * 
             * import com.google.mediapipe.tasks.audio.audioclassifier.AudioClassifier
             * import com.google.mediapipe.tasks.audio.core.AudioRecord
             * 
             * val audioClassifierOptions = AudioClassifier.AudioClassifierOptions.builder()
             *     .setBaseOptions(BaseOptions.builder()
             *         .setModelAssetPath("audio_model.tflite")
             *         .build())
             *     .setRunningMode(RunningMode.AUDIO_STREAM)
             *     .setResultListener { result, timestampMs ->
             *         processAudioResult(result, timestampMs)
             *     }
             *     .build()
             * 
             * audioClassifier = AudioClassifier.createFromOptions(reactContext, audioClassifierOptions)
             * 
             * // Start audio recording
             * audioRecord = AudioRecord.Builder()
             *     .setSampleRate(sampleRate)
             *     .setChannelConfig(AudioFormat.CHANNEL_IN_MONO)
             *     .setAudioFormat(AudioFormat.ENCODING_PCM_16BIT)
             *     .build()
             * 
             * audioRecord.startRecording()
             */
            
            // Placeholder implementation
            audioSampleRate = sampleRate
            audioBuffer.clear()
            isAudioStreaming.set(true)
            
            val result = Arguments.createMap().apply {
                putBoolean("success", true)
                putInt("sampleRate", sampleRate)
                putString("message", "Audio streaming started")
            }
            
            promise.resolve(result)
            Log.d(TAG, "Audio streaming started successfully")
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start audio stream", e)
            promise.reject("AUDIO_STREAM_START_FAILED", e.message, e)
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
    @ReactMethod
    fun pushAudioFrame(frameMap: ReadableMap) {
        if (!isAudioStreaming.get()) {
            Log.w(TAG, "Audio frame pushed but streaming not active")
            return
        }
        
        try {
            // Extract frame data
            val pcmBase64 = frameMap.getString("pcmBase64") ?: return
            val sampleRate = frameMap.getInt("sampleRate")
            val channels = frameMap.getInt("channels")
            val timestamp = frameMap.getDouble("timestamp").toLong()
            
            // Decode PCM data
            val pcmData = Base64.decode(pcmBase64, Base64.DEFAULT)
            
            // TODO: Implement actual audio frame processing
            // Reference: https://developers.google.com/mediapipe/solutions/audio/audio_classifier/android#process_audio_stream
            /*
             * Actual implementation should:
             * 
             * // Convert PCM data to AudioData format
             * val audioData = AudioData.create(
             *     TensorAudio.create(
             *         TensorAudio.TensorAudioFormat.builder()
             *             .setSampleRate(sampleRate)
             *             .setChannels(channels)
             *             .build(),
             *         pcmData
             *     ),
             *     timestamp
             * )
             * 
             * // Process with MediaPipe audio classifier
             * audioClassifier.classifyAsync(audioData, timestamp)
             * 
             * // Perform voice activity detection
             * val hasVoiceActivity = detectVoiceActivity(pcmData)
             * if (hasVoiceActivity) {
             *     // Add to transcription buffer
             *     transcriptionBuffer.add(pcmData)
             * }
             */
            
            // Placeholder implementation - add to circular buffer
            audioBuffer.offer(pcmData)
            
            // Keep buffer size manageable (e.g., last 10 seconds of audio)
            val maxBufferSize = (audioSampleRate * 2 * 10) // 10 seconds of 16-bit audio
            while (audioBuffer.size > maxBufferSize / 1024) { // Rough frame count
                audioBuffer.poll()
            }
            
            // Emit frame processed event
            val frameInfo = Arguments.createMap().apply {
                putInt("frameSize", pcmData.size)
                putInt("sampleRate", sampleRate)
                putInt("channels", channels)
                putDouble("timestamp", timestamp.toDouble())
                putInt("bufferSize", audioBuffer.size)
            }
            
            emitEvent(EVENT_AUDIO_FRAME_PROCESSED, frameInfo)
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to process audio frame", e)
            val error = createErrorMap("AUDIO_FRAME_PROCESSING_FAILED", e.message ?: "Unknown error")
            emitEvent(EVENT_ERROR, error)
        }
    }

    /**
     * Stop audio streaming and process accumulated audio
     * 
     * @param promise Promise to resolve with final transcription and analysis
     * 
     * Implementation Notes:
     * - Processes accumulated audio buffer for final transcription
     * - Uses speech-to-text for transcript generation
     * - Cleans up audio resources and stops recording
     * - Emits final transcript and analysis results
     */
    @ReactMethod
    fun stopAudioStream(promise: Promise) {
        Log.d(TAG, "Stopping audio stream")
        
        try {
            if (!isAudioStreaming.get()) {
                promise.resolve(Arguments.createMap().apply {
                    putBoolean("success", true)
                    putString("message", "Audio stream not active")
                })
                return
            }
            
            // TODO: Implement actual audio processing and transcription
            // Reference: https://developers.google.com/mediapipe/solutions/audio/audio_classifier/android#stop_processing
            /*
             * Actual implementation should:
             * 
             * // Stop audio recording
             * audioRecord?.stop()
             * audioRecord?.release()
             * 
             * // Process accumulated audio for final transcription
             * val combinedAudio = combineAudioFrames(audioBuffer)
             * val transcript = speechToTextProcessor.transcribe(combinedAudio)
             * 
             * // Generate AI response to the transcript
             * val aiResponse = generateResponseToTranscript(transcript, currentPersona)
             * 
             * // Clean up resources
             * audioClassifier?.close()
             */
            
            // Placeholder implementation
            val bufferSize = audioBuffer.size
            val stubTranscript = generateStubTranscript(bufferSize)
            val stubResponse = generatePlaceholderResponse(stubTranscript, "Ada")
            
            // Clear buffer and update state
            audioBuffer.clear()
            isAudioStreaming.set(false)
            
            val result = Arguments.createMap().apply {
                putBoolean("success", true)
                putString("transcript", stubTranscript)
                putString("response", stubResponse)
                putInt("processedFrames", bufferSize)
                putInt("sampleRate", audioSampleRate)
                putString("message", "Audio streaming stopped and processed")
            }
            
            // Emit transcript event
            emitEvent(EVENT_STREAM_TRANSCRIPT, Arguments.createMap().apply {
                putString("transcript", stubTranscript)
                putString("confidence", "0.85")
            })
            
            // Emit final result
            emitEvent(EVENT_INFERENCE_RESULT, Arguments.createMap().apply {
                putString("text", stubResponse)
                putString("inputType", "audio")
                putString("transcript", stubTranscript)
            })
            
            promise.resolve(result)
            Log.d(TAG, "Audio streaming stopped, processed $bufferSize frames")
            
        } catch (e: Exception) {
            Log.e(TAG, "Failed to stop audio stream", e)
            promise.reject("AUDIO_STREAM_STOP_FAILED", e.message, e)
        }
    } 
   // ========== HELPER METHODS ==========

    /**
     * Configure performance mode settings
     */
    private fun configurePerformanceMode(options: ReadableMap) {
        if (options.hasKey("useGPU")) {
            useGPU = options.getBoolean("useGPU")
        }
        if (options.hasKey("useNNAPI")) {
            useNNAPI = options.getBoolean("useNNAPI")
        }
        if (options.hasKey("cpuThreads")) {
            cpuThreads = options.getInt("cpuThreads")
        }
        if (options.hasKey("memoryOptimization")) {
            memoryOptimization = options.getBoolean("memoryOptimization")
        }
        
        Log.d(TAG, "Performance mode: GPU=$useGPU, NNAPI=$useNNAPI, Threads=$cpuThreads, MemOpt=$memoryOptimization")
    }

    /**
     * Load image from URI or base64 input
     */
    private fun loadImageFromInput(uri: String?, base64: String?): Bitmap? {
        return try {
            when {
                !uri.isNullOrEmpty() -> {
                    // Load from URI
                    val inputStream: InputStream = if (uri.startsWith("content://") || uri.startsWith("file://")) {
                        reactContext.contentResolver.openInputStream(Uri.parse(uri))
                    } else {
                        reactContext.assets.open(uri)
                    } ?: return null
                    
                    BitmapFactory.decodeStream(inputStream).also {
                        inputStream.close()
                    }
                }
                !base64.isNullOrEmpty() -> {
                    // Load from base64
                    val imageBytes = Base64.decode(base64, Base64.DEFAULT)
                    BitmapFactory.decodeByteArray(imageBytes, 0, imageBytes.size)
                }
                else -> null
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to load image", e)
            null
        }
    }

    /**
     * Generate placeholder text response based on input and persona
     */
    private fun generatePlaceholderResponse(text: String, persona: String): String {
        val responses = when (persona.lowercase()) {
            "ada" -> listOf(
                "Hello! I'm Ada, your friendly AI assistant. I understand you said: '$text'. How can I help you further?",
                "Hi there! As Ada, I'm here to assist you. Regarding '$text', I'd be happy to provide more information.",
                "Greetings! I'm Ada, and I'm confident I can help with your query about '$text'. What would you like to know?"
            )
            "mentor" -> listOf(
                "As your Mentor, I see you're asking about '$text'. Let me guide you through this step by step.",
                "I'm here as your patient Mentor. Your question about '$text' is interesting - let's explore it together.",
                "From a teaching perspective, '$text' is a great topic to discuss. Let me break it down for you."
            )
            "analyst" -> listOf(
                "From an analytical standpoint, '$text' requires careful consideration of multiple factors.",
                "Based on my analysis, '$text' presents several key data points we should examine.",
                "My assessment of '$text' indicates we need to look at the underlying metrics and trends."
            )
            else -> listOf(
                "I understand your message about '$text'. Let me provide you with a helpful response.",
                "Thank you for your input regarding '$text'. I'm here to assist you with this topic.",
                "Your query about '$text' is noted. I'll do my best to provide you with useful information."
            )
        }
        
        return responses.random()
    }

    /**
     * Perform placeholder image analysis
     */
    private fun performPlaceholderImageAnalysis(bitmap: Bitmap, prompt: String): ReadableMap {
        return Arguments.createMap().apply {
            putInt("width", bitmap.width)
            putInt("height", bitmap.height)
            putString("dominantColor", "#${Integer.toHexString(bitmap.getPixel(bitmap.width/2, bitmap.height/2))}")
            putDouble("confidence", 0.85)
            putString("description", "This appears to be an image with dimensions ${bitmap.width}x${bitmap.height}. Based on the prompt '$prompt', I can see various visual elements that would benefit from detailed analysis.")
            
            // Placeholder OCR results
            putArray("ocrResults", Arguments.createArray().apply {
                pushMap(Arguments.createMap().apply {
                    putString("text", "Sample detected text")
                    putDouble("confidence", 0.92)
                    putMap("boundingBox", Arguments.createMap().apply {
                        putInt("x", 100)
                        putInt("y", 150)
                        putInt("width", 200)
                        putInt("height", 30)
                    })
                })
            })
            
            // Placeholder object detection
            putArray("objects", Arguments.createArray().apply {
                pushMap(Arguments.createMap().apply {
                    putString("label", "object")
                    putDouble("confidence", 0.78)
                    putMap("boundingBox", Arguments.createMap().apply {
                        putInt("x", 50)
                        putInt("y", 100)
                        putInt("width", 150)
                        putInt("height", 120)
                    })
                })
            })
        }
    }

    /**
     * Generate image-specific response
     */
    private fun generateImageResponse(prompt: String, persona: String, imageAnalysis: ReadableMap): String {
        val width = imageAnalysis.getInt("width")
        val height = imageAnalysis.getInt("height")
        val description = imageAnalysis.getString("description") ?: "an image"
        
        return when (persona.lowercase()) {
            "ada" -> "Hi! I'm Ada, and I can see you've shared $description. The image is ${width}x${height} pixels. Based on your prompt '$prompt', I notice several interesting visual elements that I'd love to discuss with you!"
            "mentor" -> "As your Mentor, let me help you understand this image. It's ${width}x${height} pixels, and regarding your question '$prompt', I can guide you through what we're seeing here step by step."
            "analyst" -> "From an analytical perspective, this ${width}x${height} pixel image provides several data points. Concerning '$prompt', my assessment reveals specific visual patterns worth examining."
            else -> "I can see this is a ${width}x${height} pixel image. Regarding your prompt '$prompt', I've analyzed the visual content and can provide insights about what I observe."
        }
    }

    /**
     * Generate multimodal response combining text and image analysis
     */
    private fun generateMultimodalResponse(text: String, persona: String, imageAnalysis: ReadableMap?, tutorialMode: Boolean): String {
        val baseResponse = if (imageAnalysis != null) {
            generateImageResponse(text, persona, imageAnalysis)
        } else {
            generatePlaceholderResponse(text, persona)
        }
        
        return if (tutorialMode) {
            "$baseResponse\n\nSince you're in tutorial mode, let me break this down into steps:\n1. First, observe the key elements\n2. Next, analyze the relationships\n3. Finally, apply this knowledge to your specific needs"
        } else {
            baseResponse
        }
    }

    /**
     * Generate overlay elements for ExperienceAI
     */
    private fun generateOverlayElements(bitmap: Bitmap): ReadableArray {
        return Arguments.createArray().apply {
            // Sample bounding box overlay
            pushMap(Arguments.createMap().apply {
                putString("type", "bounding_box")
                putString("id", "sample_object_1")
                putMap("position", Arguments.createMap().apply {
                    putInt("x", 50)
                    putInt("y", 100)
                    putInt("width", 150)
                    putInt("height", 120)
                })
                putString("label", "Detected Object")
                putDouble("confidence", 0.78)
                putString("color", "#FF0000")
            })
            
            // Sample text annotation
            pushMap(Arguments.createMap().apply {
                putString("type", "text_annotation")
                putString("id", "sample_text_1")
                putMap("position", Arguments.createMap().apply {
                    putInt("x", 100)
                    putInt("y", 50)
                })
                putString("text", "Analysis Result")
                putString("color", "#00FF00")
                putInt("fontSize", 16)
            })
        }
    }

    /**
     * Generate tutorial steps for guided learning
     */
    private fun generateTutorialSteps(text: String, imageAnalysis: ReadableMap?): ReadableArray {
        return Arguments.createArray().apply {
            pushMap(Arguments.createMap().apply {
                putInt("step", 1)
                putString("title", "Observation")
                putString("description", "First, let's observe what we can see in the content")
                putString("action", "Look at the key elements and identify the main components")
                putBoolean("completed", false)
            })
            
            pushMap(Arguments.createMap().apply {
                putInt("step", 2)
                putString("title", "Analysis")
                putString("description", "Now let's analyze the relationships and patterns")
                putString("action", "Consider how different elements relate to each other")
                putBoolean("completed", false)
            })
            
            pushMap(Arguments.createMap().apply {
                putInt("step", 3)
                putString("title", "Application")
                putString("description", "Finally, let's apply this knowledge to your specific needs")
                putString("action", "Think about how this information helps with your original question: '$text'")
                putBoolean("completed", false)
            })
        }
    }

    /**
     * Generate stub transcript from audio buffer
     */
    private fun generateStubTranscript(bufferSize: Int): String {
        return when {
            bufferSize == 0 -> "No audio detected"
            bufferSize < 10 -> "Brief audio input detected"
            bufferSize < 50 -> "Hello, I said something to Ada"
            else -> "Hello Ada, I have a question about the enhanced AI platform features"
        }
    }

    /**
     * Emit streaming token for real-time text generation
     */
    private fun emitStreamingToken(token: String, index: Int) {
        val tokenData = Arguments.createMap().apply {
            putString("token", token)
            putInt("tokenIndex", index)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
        }
        emitEvent(EVENT_STREAM_TOKEN, tokenData)
    }

    /**
     * Emit event to React Native JavaScript
     */
    private fun emitEvent(eventName: String, data: ReadableMap) {
        reactContext
            .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            .emit(eventName, data)
    }

    /**
     * Create standardized error map for event emission
     */
    private fun createErrorMap(code: String, message: String): ReadableMap {
        return Arguments.createMap().apply {
            putString("code", code)
            putString("message", message)
            putDouble("timestamp", System.currentTimeMillis().toDouble())
            putBoolean("recoverable", code.contains("PERFORMANCE") || code.contains("AUDIO"))
        }
    }

    /**
     * Cleanup resources when module is destroyed
     */
    override fun onCatalystInstanceDestroy() {
        super.onCatalystInstanceDestroy()
        
        // Stop audio streaming if active
        if (isAudioStreaming.get()) {
            isAudioStreaming.set(false)
            audioBuffer.clear()
        }
        
        // Shutdown executors
        modelExecutor.shutdown()
        inferenceExecutor.shutdown()
        
        // Reset state
        isModelLoaded.set(false)
        currentModelPath = null
        currentModelId = null
        
        Log.d(TAG, "GemmaModule resources cleaned up")
    }
}
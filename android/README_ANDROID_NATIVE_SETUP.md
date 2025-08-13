# Android Native Module Setup for Gemma 3N

This guide covers the complete setup of the Android native module for Gemma 3N AI integration.

## 📁 File Structure

After setup, your Android directory should look like this:

```
android/
├── app/
│   ├── src/main/
│   │   ├── assets/models/
│   │   │   ├── gemma-3n-e2b-it-int4.task    # Your model file
│   │   │   └── README.md
│   │   ├── java/com/genealogiesgemma/
│   │   │   ├── GemmaModule.kt               # Main native module
│   │   │   ├── GemmaPackage.kt              # Package registration
│   │   │   └── MainApplication.java         # Modified app entry
│   │   ├── res/xml/
│   │   │   └── network_security_config.xml  # Network config
│   │   └── AndroidManifest.xml              # Updated with permissions
│   ├── build.gradle                         # Updated with dependencies
│   └── proguard-rules.pro                   # Updated with rules
└── build.gradle                             # Project level
```

## 🚀 Setup Steps

### 1. Copy Native Module Files

Copy the following files to your Android project:

```bash
# Main module implementation
cp GemmaModule.kt android/app/src/main/java/com/genealogiesgemma/
cp GemmaPackage.kt android/app/src/main/java/com/genealogiesgemma/

# Create assets directory
mkdir -p android/app/src/main/assets/models/
```

### 2. Update build.gradle (App Level)

Add to `android/app/build.gradle`:

```gradle
dependencies {
    // TensorFlow Lite Task API
    implementation 'org.tensorflow:tensorflow-lite-task-text:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-task-vision:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-task-audio:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-gpu-delegate-plugin:0.4.4'
    implementation 'org.tensorflow:tensorflow-lite-gpu:2.14.0'
    
    // MediaPipe (optional)
    implementation 'com.google.mediapipe:tasks-genai:0.10.8'
    implementation 'com.google.mediapipe:tasks-vision:0.10.8'
    implementation 'com.google.mediapipe:tasks-audio:0.10.8'
    
    // Support libraries
    implementation 'org.tensorflow:tensorflow-lite-support:0.4.4'
    implementation 'androidx.camera:camera-core:1.3.1'
    implementation 'androidx.media:media:1.7.0'
}

android {
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_1_8
        targetCompatibility JavaVersion.VERSION_1_8
    }
    
    kotlinOptions {
        jvmTarget = '1.8'
    }
    
    aaptOptions {
        noCompress "task", "tflite", "lite"
    }
    
    packagingOptions {
        pickFirst '**/libc++_shared.so'
        pickFirst '**/libjsc.so'
        pickFirst '**/libtensorflowlite_jni.so'
        pickFirst '**/libtensorflowlite_gpu_jni.so'
    }
}
```

### 3. Update AndroidManifest.xml

Add permissions to `android/app/src/main/AndroidManifest.xml`:

```xml
<!-- Audio permissions -->
<uses-permission android:name="android.permission.RECORD_AUDIO" />
<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />

<!-- Camera permissions -->
<uses-permission android:name="android.permission.CAMERA" />

<!-- File access -->
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />

<!-- Network (for model downloads if needed) -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

<!-- Hardware features -->
<uses-feature android:name="android.hardware.camera" android:required="false" />
<uses-feature android:name="android.hardware.microphone" android:required="false" />
```

Update the application tag:

```xml
<application
    android:name=".MainApplication"
    android:networkSecurityConfig="@xml/network_security_config"
    android:hardwareAccelerated="true"
    android:largeHeap="true">
    <!-- Your existing content -->
</application>
```

### 4. Create Network Security Config

Create `android/app/src/main/res/xml/network_security_config.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <domain-config cleartextTrafficPermitted="true">
        <domain includeSubdomains="true">localhost</domain>
        <domain includeSubdomains="true">10.0.2.2</domain>
        <domain includeSubdomains="true">10.0.3.2</domain>
    </domain-config>
    
    <debug-overrides>
        <trust-anchors>
            <certificates src="user"/>
            <certificates src="system"/>
        </trust-anchors>
    </debug-overrides>
</network-security-config>
```

### 5. Update ProGuard Rules

Add to `android/app/proguard-rules.pro`:

```proguard
# Keep TensorFlow Lite classes
-keep class org.tensorflow.lite.** { *; }
-keep class org.tensorflow.lite.task.** { *; }

# Keep MediaPipe classes
-keep class com.google.mediapipe.** { *; }

# Keep GemmaModule
-keep class com.genealogiesgemma.GemmaModule { *; }
-keepclassmembers class com.genealogiesgemma.GemmaModule {
    @com.facebook.react.bridge.ReactMethod <methods>;
}

# Keep React Native bridge
-keep class com.facebook.react.bridge.** { *; }
```

### 6. Update MainApplication.java

Modify your `MainApplication.java`:

```java
package com.genealogiesgemma; // Update to your package

import com.facebook.react.PackageList;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactNativeHost;
import com.facebook.react.ReactPackage;
import com.facebook.react.defaults.DefaultReactNativeHost;
import java.util.List;

public class MainApplication extends Application implements ReactApplication {
    private final ReactNativeHost mReactNativeHost = new DefaultReactNativeHost(this) {
        @Override
        protected List<ReactPackage> getPackages() {
            List<ReactPackage> packages = new PackageList(this).getPackages();
            
            // Add GemmaPackage
            packages.add(new GemmaPackage());
            
            return packages;
        }
        
        // ... rest of your configuration
    };
    
    // ... rest of your MainApplication
}
```

### 7. Add Model File

1. Download your Gemma 3N model file (`.task` format)
2. Place it in `android/app/src/main/assets/models/`
3. Ensure the filename matches what you use in JavaScript (e.g., `gemma-3n-e2b-it-int4.task`)

## 🧪 Testing the Module

### 1. Build and Run

```bash
cd android
./gradlew clean
cd ..
npx react-native run-android
```

### 2. Test in JavaScript

```javascript
import GemmaNative from './src/native/GemmaNative';

// Test model loading
const loadResult = await GemmaNative.loadModel('models/gemma-3n-e2b-it-int4.task', {
    useAsset: true,
    modelId: 'gemma-3n'
});
console.log('Load result:', loadResult);

// Test text inference
const textResult = await GemmaNative.inferText({
    text: "Hello Ada, how are you?",
    persona: "Ada",
    stream: false,
    temperature: 0.7
});
console.log('Text result:', textResult);
```

### 3. Check Logs

Monitor Android logs for module activity:

```bash
adb logcat | grep GemmaModule
```

## 🔧 Troubleshooting

### Common Issues

1. **Module not found**
   - Ensure `GemmaPackage` is added to `MainApplication.java`
   - Check package name matches your app's package

2. **Model loading fails**
   - Verify model file is in `assets/models/` directory
   - Check model file is valid `.task` format
   - Ensure `aaptOptions.noCompress` includes "task"

3. **Memory errors**
   - Add `android:largeHeap="true"` to AndroidManifest.xml
   - Use INT4 quantized models for better memory usage
   - Enable memory optimization in performance mode

4. **Permission errors**
   - Request runtime permissions for camera/microphone
   - Check all required permissions are in AndroidManifest.xml

5. **Build errors**
   - Clean and rebuild: `./gradlew clean`
   - Check all dependencies are compatible
   - Verify ProGuard rules are correct

### Debug Logging

Enable verbose logging in the module:

```kotlin
// In GemmaModule.kt, set log level
private const val DEBUG = true

// Add debug logs
if (DEBUG) {
    Log.d(TAG, "Debug: $message")
}
```

## 📊 Performance Optimization

### GPU Acceleration

Enable GPU acceleration for better performance:

```javascript
await GemmaNative.setPerformanceMode({
    useGPU: true,
    useNNAPI: true,
    cpuThreads: 4,
    memoryOptimization: true
});
```

### Model Selection

Choose the right model for your needs:

- **Gemma 2B INT4**: Fastest, lowest memory (~1GB)
- **Gemma 3N INT4**: Balanced performance (~2GB) 
- **Gemma 7B INT4**: Highest quality (~4GB)

### Memory Management

Monitor memory usage:

```javascript
const metrics = await GemmaNative.getPerformanceMetrics();
console.log('Memory usage:', metrics.memoryUsageMB);
```

## 🔒 Security Considerations

- All model inference happens on-device
- No network access required for inference
- Model files are bundled and cannot be modified
- Audio/camera data never leaves the device
- Use network security config for development only

## 📚 Documentation References

- [TensorFlow Lite Task API](https://www.tensorflow.org/lite/inference_with_metadata/task_library/overview)
- [MediaPipe GenAI](https://developers.google.com/mediapipe/solutions/genai)
- [React Native Native Modules](https://reactnative.dev/docs/native-modules-android)
- [Android Camera API](https://developer.android.com/training/camera)
- [Android Audio API](https://developer.android.com/guide/topics/media/audio-capture)

## ✅ Verification Checklist

- [ ] GemmaModule.kt copied to correct package directory
- [ ] GemmaPackage.kt created and registered in MainApplication
- [ ] build.gradle updated with all required dependencies
- [ ] AndroidManifest.xml updated with permissions and config
- [ ] Network security config created
- [ ] ProGuard rules added
- [ ] Model file placed in assets/models/ directory
- [ ] App builds successfully with `npx react-native run-android`
- [ ] Module methods callable from JavaScript
- [ ] Model loading works without errors
- [ ] Text inference returns expected results
- [ ] Audio streaming functions (if using audio features)
- [ ] Image processing works (if using camera features)

Once all items are checked, your Android native module should be fully functional!
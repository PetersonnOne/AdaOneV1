package com.genealogiesgemma

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/**
 * GemmaPackage - React Native package registration for GemmaModule
 * 
 * This package registers the GemmaModule with React Native bridge
 * to make it available to JavaScript code.
 * 
 * Usage in MainApplication.java:
 * ```java
 * @Override
 * protected List<ReactPackage> getPackages() {
 *     return Arrays.<ReactPackage>asList(
 *         new MainReactPackage(),
 *         new GemmaPackage()  // Add this line
 *     );
 * }
 * ```
 */
class GemmaPackage : ReactPackage {

    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(GemmaModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}
//
//  GemmaModule.h
//  GemmaApp
//
//  Native iOS module for Gemma 3n AI inference
//  Provides bridge between React Native and TensorFlow Lite for on-device AI
//

#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

@interface GemmaModule : RCTEventEmitter <RCTBridgeModule>

@end
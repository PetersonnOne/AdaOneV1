//
//  GemmaModule.m
//  GemmaApp
//
//  Native iOS module for Gemma 3n AI inference
//

#import "GemmaModule.h"
#import <React/RCTLog.h>

@implementation GemmaModule {
    BOOL _isModelLoaded;
    NSString *_activePersona;
}

RCT_EXPORT_MODULE();

// Event names (must match JavaScript and Android)
static NSString *const EVENT_STREAM_TOKEN = @"GemmaStreamToken";
static NSString *const EVENT_INFERENCE_RESULT = @"GemmaInferenceResult";
static NSString *const EVENT_MODEL_LOADED = @"GemmaModelLoaded";
static NSString *const EVENT_ERROR = @"GemmaError";

- (NSArray<NSString *> *)supportedEvents {
    return @[EVENT_STREAM_TOKEN, EVENT_INFERENCE_RESULT, EVENT_MODEL_LOADED, EVENT_ERROR];
}

- (instancetype)init {
    self = [super init];
    if (self) {
        _isModelLoaded = NO;
        _activePersona = nil;
        RCTLogInfo(@"GemmaModule initialized");
    }
    return self;
}

RCT_EXPORT_METHOD(loadModel:(NSString *)modelPath
                  options:(NSDictionary *)options
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    
    RCTLogInfo(@"Loading Gemma 3n model from: %@", modelPath);
    
    dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
        @try {
            // TODO: Implement actual TensorFlow Lite model loading
            [NSThread sleepForTimeInterval:1.0]; // Simulate loading
            
            self->_isModelLoaded = YES;
            
            NSDictionary *result = @{
                @"success": @YES,
                @"message": @"Gemma 3n model loaded successfully",
                @"memoryUsageMB": @2048.0
            };
            
            [self sendEventWithName:EVENT_MODEL_LOADED body:result];
            
            dispatch_async(dispatch_get_main_queue(), ^{
                resolve(result);
            });
            
        } @catch (NSException *exception) {
            dispatch_async(dispatch_get_main_queue(), ^{
                reject(@"MODEL_LOAD_ERROR", exception.reason, nil);
            });
        }
    });
}

RCT_EXPORT_METHOD(unloadModel:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    _isModelLoaded = NO;
    _activePersona = nil;
    resolve([NSNull null]);
}

RCT_EXPORT_METHOD(setPerformanceMode:(NSDictionary *)performanceMode
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // TODO: Implement performance configuration
    resolve([NSNull null]);
}

RCT_EXPORT_METHOD(inferText:(NSDictionary *)request
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    
    NSString *text = request[@"text"];
    NSString *persona = request[@"persona"] ?: @"Ada";
    
    if (!_isModelLoaded) {
        reject(@"MODEL_NOT_LOADED", @"Model must be loaded before inference", nil);
        return;
    }
    
    dispatch_async(dispatch_get_global_queue(DISPATCH_QUEUE_PRIORITY_DEFAULT, 0), ^{
        @try {
            // Build Ada prompt template: [System: You are Ada — friendly, concise, helpful] [User: <text>]
            NSString *promptTemplate = [self buildAdaPromptTemplate:text persona:persona];
            
            // TODO: Implement actual Gemma 3n inference
            NSString *response = @"I'd be happy to help you with that! Let me provide a clear, helpful response.";
            
            NSDictionary *result = @{
                @"text": response,
                @"responseTimeMs": @1000.0,
                @"tokensPerSecond": @20.0
            };
            
            [self sendEventWithName:EVENT_INFERENCE_RESULT body:result];
            
            dispatch_async(dispatch_get_main_queue(), ^{
                resolve(result);
            });
            
        } @catch (NSException *exception) {
            dispatch_async(dispatch_get_main_queue(), ^{
                reject(@"INFERENCE_ERROR", exception.reason, nil);
            });
        }
    });
}

RCT_EXPORT_METHOD(inferMultimodal:(NSDictionary *)request
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    
    if (!_isModelLoaded) {
        reject(@"MODEL_NOT_LOADED", @"Model must be loaded before inference", nil);
        return;
    }
    
    // TODO: Implement multimodal inference
    NSDictionary *result = @{
        @"text": @"Multimodal analysis with Ada persona",
        @"responseTimeMs": @1500.0
    };
    
    resolve(result);
}

RCT_EXPORT_METHOD(activatePersona:(NSDictionary *)persona
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    _activePersona = persona[@"id"];
    resolve([NSNull null]);
}

RCT_EXPORT_METHOD(deactivatePersona:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    _activePersona = nil;
    resolve([NSNull null]);
}

RCT_EXPORT_METHOD(startAudioStream:(NSDictionary *)config
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    // TODO: Implement audio stream
    resolve([NSNull null]);
}

RCT_EXPORT_METHOD(pushAudioFrame:(NSDictionary *)frame
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    resolve(@YES);
}

RCT_EXPORT_METHOD(stopAudioStream:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
    resolve([NSNull null]);
}

// Helper method
- (NSString *)buildAdaPromptTemplate:(NSString *)userText persona:(NSString *)persona {
    if ([persona isEqualToString:@"Ada"]) {
        return [NSString stringWithFormat:@"[System: You are Ada — friendly, concise, helpful] [User: %@]", userText];
    }
    return [NSString stringWithFormat:@"[User: %@]", userText];
}

@end
# Logging, Metrics & Crash Reporting Guide - Ada One

## 📊 Performance Metrics Collection

### Core Performance Metrics
```typescript
interface ProductionMetrics {
  // Model Performance
  modelLoadTime: number;           // ms - Time to load model
  inferenceLatency: number;        // ms - Average inference time
  tokensPerSecond: number;         // Throughput metric
  memoryUsage: number;             // MB - Current memory usage
  peakMemoryUsage: number;         // MB - Maximum memory used
  
  // System Performance
  cpuUtilization: number;          // % - Average CPU usage
  gpuUtilization: number;          // % - GPU usage (if available)
  batteryDrainRate: number;        // %/hour - Battery consumption
  thermalState: string;            // normal/fair/serious/critical
  networkLatency: number;          // ms - Network response time
  
  // User Experience
  responseLatency: number;         // ms - User-perceived response time
  errorRate: number;               // % - Error occurrence rate
  crashRate: number;               // crashes/session
  sessionDuration: number;         // seconds - Average session length
  featureUsage: Record<string, number>; // Feature adoption rates
  
  // Quality Metrics
  accuracyScore: number;           // % - Model accuracy
  userSatisfaction: number;        // 1-5 rating
  taskCompletionRate: number;      // % - Successful task completion
  retryRate: number;               // % - User retry attempts
}

const metricsCollector = {
  collectSystemMetrics: (): SystemMetrics => {
    return {
      cpuUsage: getCPUUsage(),
      memoryUsage: getMemoryUsage(),
      batteryLevel: getBatteryLevel(),
      thermalState: getThermalState(),
      networkStatus: getNetworkStatus(),
      storageUsage: getStorageUsage()
    };
  },
  
  collectPerformanceMetrics: (): PerformanceMetrics => {
    return {
      modelLoadTime: getAverageModelLoadTime(),
      inferenceLatency: getAverageInferenceTime(),
      tokensPerSecond: calculateTokensPerSecond(),
      responseLatency: getAverageResponseLatency(),
      errorRate: calculateErrorRate(),
      crashRate: calculateCrashRate()
    };
  },
  
  collectUserMetrics: (): UserMetrics => {
    return {
      sessionDuration: getAverageSessionDuration(),
      featureUsage: getFeatureUsageStats(),
      userSatisfaction: getUserSatisfactionScore(),
      taskCompletionRate: getTaskCompletionRate(),
      retryRate: getRetryRate()
    };
  },
  
  aggregateMetrics: (): ProductionMetrics => {
    return {
      ...this.collectSystemMetrics(),
      ...this.collectPerformanceMetrics(),
      ...this.collectUserMetrics(),
      timestamp: Date.now(),
      deviceInfo: getDeviceInfo(),
      appVersion: getAppVersion()
    };
  }
};
```

### Real-Time Monitoring
```typescript
const realTimeMonitor = {
  startMonitoring: () => {
    // Collect metrics every 30 seconds
    setInterval(() => {
      const metrics = metricsCollector.aggregateMetrics();
      this.processMetrics(metrics);
    }, 30000);
    
    // Collect critical metrics every 5 seconds
    setInterval(() => {
      const criticalMetrics = {
        memoryUsage: getMemoryUsage(),
        thermalState: getThermalState(),
        batteryLevel: getBatteryLevel()
      };
      this.processCriticalMetrics(criticalMetrics);
    }, 5000);
  },
  
  processMetrics: (metrics: ProductionMetrics) => {
    // Check for anomalies
    const anomalies = this.detectAnomalies(metrics);
    if (anomalies.length > 0) {
      logger.warn('Performance anomalies detected', { anomalies, metrics });
    }
    
    // Send to analytics
    analytics.track('performance_metrics', metrics);
    
    // Store locally for offline analysis
    localStorage.storeMetrics(metrics);
  },
  
  detectAnomalies: (metrics: ProductionMetrics) => {
    const anomalies = [];
    
    // Memory usage anomaly
    if (metrics.memoryUsage > 3000) { // 3GB threshold
      anomalies.push({
        type: 'high_memory_usage',
        value: metrics.memoryUsage,
        threshold: 3000
      });
    }
    
    // Response time anomaly
    if (metrics.responseLatency > 5000) { // 5 second threshold
      anomalies.push({
        type: 'slow_response',
        value: metrics.responseLatency,
        threshold: 5000
      });
    }
    
    // Error rate anomaly
    if (metrics.errorRate > 5) { // 5% threshold
      anomalies.push({
        type: 'high_error_rate',
        value: metrics.errorRate,
        threshold: 5
      });
    }
    
    return anomalies;
  }
};
```

## 📝 Structured Logging Strategy

### Log Levels & Categories
```typescript
enum LogLevel {
  DEBUG = 0,    // Development debugging
  INFO = 1,     // General information
  WARN = 2,     // Warning conditions
  ERROR = 3,    // Error conditions
  FATAL = 4     // Fatal errors
}

enum LogCategory {
  MODEL = 'model',           // Model loading/inference
  UI = 'ui',                 // User interface events
  PERFORMANCE = 'perf',      // Performance metrics
  SECURITY = 'security',     // Security events
  USER = 'user',             // User interactions
  SYSTEM = 'system',         // System events
  NETWORK = 'network',       // Network operations
  STORAGE = 'storage'        // Storage operations
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  category: LogCategory;
  message: string;
  context?: any;
  userId?: string;
  sessionId: string;
  deviceInfo: DeviceInfo;
  appVersion: string;
  buildNumber: string;
}

const logger = {
  log: (level: LogLevel, category: LogCategory, message: string, context?: any) => {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      category,
      message,
      context,
      userId: getCurrentUserId(),
      sessionId: getSessionId(),
      deviceInfo: getDeviceInfo(),
      appVersion: getAppVersion(),
      buildNumber: getBuildNumber()
    };
    
    // Console logging for development
    if (__DEV__) {
      console.log(JSON.stringify(logEntry, null, 2));
    }
    
    // Local storage for offline analysis
    localLogger.store(logEntry);
    
    // Remote logging for production (WARN and above)
    if (level >= LogLevel.WARN) {
      remoteLogger.send(logEntry);
    }
  },
  
  // Convenience methods
  debug: (category: LogCategory, message: string, context?: any) => 
    logger.log(LogLevel.DEBUG, category, message, context),
  info: (category: LogCategory, message: string, context?: any) => 
    logger.log(LogLevel.INFO, category, message, context),
  warn: (category: LogCategory, message: string, context?: any) => 
    logger.log(LogLevel.WARN, category, message, context),
  error: (category: LogCategory, message: string, context?: any) => 
    logger.log(LogLevel.ERROR, category, message, context),
  fatal: (category: LogCategory, message: string, context?: any) => 
    logger.log(LogLevel.FATAL, category, message, context)
};
```

### Contextual Logging Examples
```typescript
// Model operations
logger.info(LogCategory.MODEL, 'Model loading started', {
  modelPath: 'gemma-3n-e2b-int4.task',
  deviceClass: 'mid-range',
  availableMemory: 2048
});

// Performance monitoring
logger.warn(LogCategory.PERFORMANCE, 'Slow inference detected', {
  inferenceTime: 3500,
  threshold: 2000,
  modelVariant: 'e2b',
  useGPU: true
});

// User interactions
logger.info(LogCategory.USER, 'Feature activated', {
  feature: 'experience_ai',
  niche: 'healthcare',
  persona: 'ada'
});

// Error conditions
logger.error(LogCategory.MODEL, 'Model inference failed', {
  error: error.message,
  stack: error.stack,
  inputLength: 150,
  retryAttempt: 2
});
```

## 🚨 Crash Reporting & Error Handling

### React Error Boundary
```typescript
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: React.ErrorInfo;
}

class ProductionErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  ErrorBoundaryState
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }
  
  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error
    };
  }
  
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log the crash
    logger.fatal(LogCategory.UI, 'React component crash', {
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name
      },
      errorInfo: {
        componentStack: errorInfo.componentStack
      },
      userAgent: navigator.userAgent,
      url: window.location.href
    });
    
    // Report to crash analytics
    crashReporter.reportCrash({
      type: 'react_error_boundary',
      error,
      errorInfo,
      severity: 'fatal',
      context: {
        component: 'ErrorBoundary',
        props: this.props
      }
    });
    
    // Update state for error UI
    this.setState({
      hasError: true,
      error,
      errorInfo
    });
  }
  
  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallbackComponent
          error={this.state.error}
          onRetry={() => this.setState({ hasError: false })}
          onReport={() => this.reportError()}
        />
      );
    }
    
    return this.props.children;
  }
  
  private reportError() {
    // Allow user to provide additional context
    const userReport = {
      description: 'User-provided error description',
      stepsToReproduce: 'User-provided steps',
      expectedBehavior: 'User-provided expected behavior'
    };
    
    crashReporter.reportUserFeedback({
      error: this.state.error,
      userReport,
      timestamp: Date.now()
    });
  }
}
```

### Native Crash Handling

#### iOS Crash Handler
```swift
// In AppDelegate.swift
func setupCrashReporting() {
    // Uncaught exception handler
    NSSetUncaughtExceptionHandler { exception in
        let crashReport = [
            "type": "uncaught_exception",
            "name": exception.name.rawValue,
            "reason": exception.reason ?? "Unknown",
            "callStack": exception.callStackSymbols,
            "timestamp": Date().timeIntervalSince1970,
            "deviceInfo": getDeviceInfo(),
            "appVersion": getAppVersion()
        ]
        
        // Store crash report locally
        storeCrashReport(crashReport)
        
        // Send to crash reporting service
        sendCrashReport(crashReport)
    }
    
    // Signal handlers
    signal(SIGABRT, signalHandler)
    signal(SIGILL, signalHandler)
    signal(SIGSEGV, signalHandler)
    signal(SIGFPE, signalHandler)
    signal(SIGBUS, signalHandler)
    signal(SIGPIPE, signalHandler)
}

func signalHandler(signal: Int32) {
    let crashReport = [
        "type": "signal_crash",
        "signal": signal,
        "timestamp": Date().timeIntervalSince1970,
        "stackTrace": Thread.callStackSymbols,
        "deviceInfo": getDeviceInfo(),
        "appVersion": getAppVersion()
    ]
    
    storeCrashReport(crashReport)
    sendCrashReport(crashReport)
    
    // Re-raise signal for system handling
    signal(signal, SIG_DFL)
    raise(signal)
}
```

#### Android Crash Handler
```java
public class CrashHandler implements Thread.UncaughtExceptionHandler {
    private Thread.UncaughtExceptionHandler defaultHandler;
    
    public CrashHandler() {
        defaultHandler = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(this);
    }
    
    @Override
    public void uncaughtException(Thread thread, Throwable throwable) {
        try {
            // Create crash report
            JSONObject crashReport = new JSONObject();
            crashReport.put("type", "uncaught_exception");
            crashReport.put("message", throwable.getMessage());
            crashReport.put("stackTrace", getStackTrace(throwable));
            crashReport.put("thread", thread.getName());
            crashReport.put("timestamp", System.currentTimeMillis());
            crashReport.put("deviceInfo", getDeviceInfo());
            crashReport.put("appVersion", getAppVersion());
            
            // Store locally
            storeCrashReport(crashReport);
            
            // Send to crash reporting service
            sendCrashReport(crashReport);
            
        } catch (Exception e) {
            // Fallback logging
            Log.e("CrashHandler", "Failed to handle crash", e);
        } finally {
            // Let system handle the crash
            if (defaultHandler != null) {
                defaultHandler.uncaughtException(thread, throwable);
            }
        }
    }
    
    private String getStackTrace(Throwable throwable) {
        StringWriter sw = new StringWriter();
        PrintWriter pw = new PrintWriter(sw);
        throwable.printStackTrace(pw);
        return sw.toString();
    }
}
```

### Crash Analytics Integration
```typescript
const crashReporter = {
  initialize: () => {
    // Initialize crash reporting service (e.g., Crashlytics, Sentry)
    if (!__DEV__) {
      crashlytics.initialize({
        apiKey: process.env.CRASHLYTICS_API_KEY,
        enableInDevMode: false,
        enablePromises: true
      });
    }
  },
  
  reportCrash: (crashData: CrashData) => {
    try {
      // Add custom attributes
      crashlytics.setAttributes({
        userId: getCurrentUserId(),
        sessionId: getSessionId(),
        deviceClass: getDeviceClass(),
        modelVariant: getCurrentModelVariant(),
        featureFlags: getActiveFeatureFlags()
      });
      
      // Record crash
      crashlytics.recordError(crashData.error, {
        context: crashData.context,
        severity: crashData.severity,
        timestamp: Date.now()
      });
      
      // Log locally as backup
      logger.fatal(LogCategory.SYSTEM, 'Application crash', crashData);
      
    } catch (error) {
      // Fallback logging if crash reporting fails
      console.error('Failed to report crash:', error);
      localLogger.storeCrash(crashData);
    }
  },
  
  reportNonFatalError: (error: Error, context?: any) => {
    crashlytics.recordError(error, {
      context,
      severity: 'error',
      fatal: false
    });
    
    logger.error(LogCategory.SYSTEM, 'Non-fatal error', {
      error: error.message,
      stack: error.stack,
      context
    });
  },
  
  setUserContext: (userId: string, userData?: any) => {
    crashlytics.setUserId(userId);
    if (userData) {
      crashlytics.setAttributes(userData);
    }
  }
};
```

## 📈 Analytics & User Behavior Tracking

### User Journey Analytics
```typescript
const analyticsTracker = {
  trackUserJourney: (event: string, properties?: any) => {
    const eventData = {
      event,
      properties: {
        ...properties,
        timestamp: Date.now(),
        sessionId: getSessionId(),
        userId: getCurrentUserId(),
        deviceInfo: getDeviceInfo(),
        appVersion: getAppVersion()
      }
    };
    
    // Send to analytics service
    analytics.track(eventData);
    
    // Store locally for offline analysis
    localAnalytics.store(eventData);
  },
  
  trackFeatureUsage: (feature: string, action: string, context?: any) => {
    this.trackUserJourney('feature_used', {
      feature,
      action,
      context,
      duration: context?.duration,
      success: context?.success
    });
  },
  
  trackPerformanceEvent: (metric: string, value: number, context?: any) => {
    this.trackUserJourney('performance_metric', {
      metric,
      value,
      context,
      deviceClass: getDeviceClass(),
      modelVariant: getCurrentModelVariant()
    });
  },
  
  trackError: (error: string, severity: string, context?: any) => {
    this.trackUserJourney('error_occurred', {
      error,
      severity,
      context,
      recoverable: context?.recoverable
    });
  }
};

// Usage examples
analyticsTracker.trackFeatureUsage('experience_ai', 'camera_opened', {
  niche: 'healthcare',
  persona: 'ada'
});

analyticsTracker.trackPerformanceEvent('inference_time', 1500, {
  modelVariant: 'e2b',
  useGPU: true,
  inputLength: 150
});
```

---

**Version**: 1.0.0  
**Last Updated**: January 2025  
**Maintained By**: Ada One Development Team
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { AppError, ErrorType, ErrorSeverity } from '../types/Errors';
import { colors, spacing, typography } from '../styles';

// Generic error fallback props
interface ErrorFallbackProps {
  error: AppError;
  onRetry?: () => void;
  onDismiss?: () => void;
}

// Chat-specific error fallback
export const ChatErrorFallback: React.FC<ErrorFallbackProps> = ({ error, onRetry, onDismiss }) => {
  const getErrorMessage = () => {
    switch (error.type) {
      case ErrorType.INFERENCE_ERROR:
        return 'Failed to generate response. The AI model encountered an issue.';
      case ErrorType.INFERENCE_TIMEOUT:
        return 'Response generation timed out. Please try with a shorter message.';
      case ErrorType.INFERENCE_OUT_OF_MEMORY:
        return 'Not enough memory to generate response. Try closing other apps.';
      case ErrorType.MODEL_LOAD_ERROR:
        return 'AI model failed to load. Please check your model settings.';
      default:
        return error.userMessage;
    }
  };

  return (
    <View style={styles.chatErrorContainer}>
      <View style={styles.errorBubble}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Message Failed</Text>
        <Text style={styles.errorMessage}>{getErrorMessage()}</Text>
        
        <View style={styles.chatActions}>
          {onRetry && (
            <TouchableOpacity style={styles.retryButton} onPress={onRetry}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          )}
          {onDismiss && (
            <TouchableOpacity style={styles.dismissButton} onPress={onDismiss}>
              <Text style={styles.dismissButtonText}>Dismiss</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

// Model loading error fallback
export const ModelLoadingErrorFallback: React.FC<ErrorFallbackProps & { isLoading?: boolean }> = ({ 
  error, 
  onRetry, 
  isLoading = false 
}) => {
  return (
    <View style={styles.modelErrorContainer}>
      <View style={styles.modelErrorContent}>
        <Text style={styles.modelErrorIcon}>🤖</Text>
        <Text style={styles.modelErrorTitle}>Model Loading Failed</Text>
        <Text style={styles.modelErrorMessage}>
          {error.type === ErrorType.MODEL_NOT_FOUND 
            ? 'The selected AI model was not found. Please download it first.'
            : error.type === ErrorType.MODEL_CORRUPTED
            ? 'The AI model file is corrupted. Please re-download the model.'
            : 'Failed to load the AI model. Please try again or select a different model.'
          }
        </Text>
        
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Retrying...</Text>
          </View>
        ) : (
          <View style={styles.modelActions}>
            {onRetry && (
              <TouchableOpacity style={styles.primaryButton} onPress={onRetry}>
                <Text style={styles.primaryButtonText}>Retry Loading</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Select Different Model</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

// Network error fallback
export const NetworkErrorFallback: React.FC<ErrorFallbackProps> = ({ error, onRetry }) => {
  const isOffline = error.type === ErrorType.NETWORK_UNAVAILABLE;
  
  return (
    <View style={styles.networkErrorContainer}>
      <Text style={styles.networkErrorIcon}>{isOffline ? '📡' : '🌐'}</Text>
      <Text style={styles.networkErrorTitle}>
        {isOffline ? 'No Internet Connection' : 'Network Error'}
      </Text>
      <Text style={styles.networkErrorMessage}>
        {isOffline 
          ? 'Please check your internet connection and try again.'
          : 'Failed to connect to the server. Please try again later.'
        }
      </Text>
      
      {onRetry && (
        <TouchableOpacity style={styles.primaryButton} onPress={onRetry}>
          <Text style={styles.primaryButtonText}>Try Again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// Storage error fallback
export const StorageErrorFallback: React.FC<ErrorFallbackProps> = ({ error, onRetry }) => {
  const getStorageMessage = () => {
    switch (error.type) {
      case ErrorType.STORAGE_FULL:
        return 'Device storage is full. Please free up some space and try again.';
      case ErrorType.STORAGE_PERMISSION_DENIED:
        return 'Storage permission denied. Please check app permissions.';
      case ErrorType.STORAGE_CORRUPTED:
        return 'Storage data is corrupted. The app will attempt to repair it.';
      default:
        return 'Storage operation failed. Please try again.';
    }
  };

  return (
    <View style={styles.storageErrorContainer}>
      <Text style={styles.storageErrorIcon}>💾</Text>
      <Text style={styles.storageErrorTitle}>Storage Issue</Text>
      <Text style={styles.storageErrorMessage}>{getStorageMessage()}</Text>
      
      <View style={styles.storageActions}>
        {onRetry && (
          <TouchableOpacity style={styles.primaryButton} onPress={onRetry}>
            <Text style={styles.primaryButtonText}>Try Again</Text>
          </TouchableOpacity>
        )}
        {error.type === ErrorType.STORAGE_FULL && (
          <TouchableOpacity style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Manage Storage</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

// Performance error fallback
export const PerformanceErrorFallback: React.FC<ErrorFallbackProps> = ({ error, onRetry }) => {
  const getPerformanceMessage = () => {
    switch (error.type) {
      case ErrorType.MEMORY_ERROR:
        return 'Not enough memory available. Please close other apps and try again.';
      case ErrorType.BATTERY_LOW:
        return 'Battery is too low for AI processing. Please charge your device.';
      case ErrorType.PERFORMANCE_DEGRADED:
        return 'System performance is degraded. Consider using a smaller model.';
      default:
        return 'Performance issue detected. Please try again.';
    }
  };

  return (
    <View style={styles.performanceErrorContainer}>
      <Text style={styles.performanceErrorIcon}>⚡</Text>
      <Text style={styles.performanceErrorTitle}>Performance Issue</Text>
      <Text style={styles.performanceErrorMessage}>{getPerformanceMessage()}</Text>
      
      <View style={styles.performanceActions}>
        {error.type !== ErrorType.BATTERY_LOW && onRetry && (
          <TouchableOpacity style={styles.primaryButton} onPress={onRetry}>
            <Text style={styles.primaryButtonText}>Try Again</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.secondaryButton}>
          <Text style={styles.secondaryButtonText}>Optimize Settings</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

// Loading error fallback (for when something fails to load)
export const LoadingErrorFallback: React.FC<ErrorFallbackProps & { 
  title?: string;
  isRetrying?: boolean;
}> = ({ 
  error, 
  onRetry, 
  title = 'Loading Failed',
  isRetrying = false 
}) => {
  return (
    <View style={styles.loadingErrorContainer}>
      <Text style={styles.loadingErrorIcon}>📱</Text>
      <Text style={styles.loadingErrorTitle}>{title}</Text>
      <Text style={styles.loadingErrorMessage}>{error.userMessage}</Text>
      
      {isRetrying ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Retrying...</Text>
        </View>
      ) : onRetry ? (
        <TouchableOpacity style={styles.primaryButton} onPress={onRetry}>
          <Text style={styles.primaryButtonText}>Retry</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

// Minimal inline error (for small components)
export const InlineErrorFallback: React.FC<ErrorFallbackProps> = ({ error, onRetry }) => {
  return (
    <View style={styles.inlineErrorContainer}>
      <Text style={styles.inlineErrorText}>⚠️ {error.userMessage}</Text>
      {onRetry && (
        <TouchableOpacity onPress={onRetry}>
          <Text style={styles.inlineRetryText}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  // Chat error styles
  chatErrorContainer: {
    padding: spacing.sm,
    marginVertical: spacing.xs,
  },
  errorBubble: {
    backgroundColor: colors.errorBackground,
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: 'center',
  },
  errorIcon: {
    fontSize: 24,
    marginBottom: spacing.xs,
  },
  errorTitle: {
    ...typography.subtitle,
    color: colors.error,
    marginBottom: spacing.xs,
  },
  errorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  chatActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  retryButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  retryButtonText: {
    ...typography.button,
    color: colors.white,
    fontSize: 14,
  },
  dismissButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  dismissButtonText: {
    ...typography.button,
    color: colors.textSecondary,
    fontSize: 14,
  },

  // Model error styles
  modelErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  modelErrorContent: {
    alignItems: 'center',
    maxWidth: 300,
  },
  modelErrorIcon: {
    fontSize: 64,
    marginBottom: spacing.md,
  },
  modelErrorTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  modelErrorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  modelActions: {
    width: '100%',
    gap: spacing.sm,
  },

  // Network error styles
  networkErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  networkErrorIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  networkErrorTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  networkErrorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },

  // Storage error styles
  storageErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  storageErrorIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  storageErrorTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  storageErrorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  storageActions: {
    width: '100%',
    maxWidth: 250,
    gap: spacing.sm,
  },

  // Performance error styles
  performanceErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  performanceErrorIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  performanceErrorTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  performanceErrorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  performanceActions: {
    width: '100%',
    maxWidth: 250,
    gap: spacing.sm,
  },

  // Loading error styles
  loadingErrorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  loadingErrorIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  loadingErrorTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  loadingErrorMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },

  // Inline error styles
  inlineErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.errorBackground,
    borderColor: colors.error,
    borderWidth: 1,
    borderRadius: 6,
    padding: spacing.sm,
    marginVertical: spacing.xs,
  },
  inlineErrorText: {
    ...typography.caption,
    color: colors.error,
    flex: 1,
  },
  inlineRetryText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: 'bold',
  },

  // Common button styles
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    ...typography.button,
    color: colors.white,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  secondaryButtonText: {
    ...typography.button,
    color: colors.textPrimary,
  },

  // Loading styles
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
});

export default {
  ChatErrorFallback,
  ModelLoadingErrorFallback,
  NetworkErrorFallback,
  StorageErrorFallback,
  PerformanceErrorFallback,
  LoadingErrorFallback,
  InlineErrorFallback,
};
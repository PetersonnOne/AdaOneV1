import React, { Component, ReactNode, ErrorInfo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { AppError, ErrorType, ErrorSeverity, createAppError } from '../types/Errors';
import { errorHandler } from '../services/ErrorHandler';
import { colors, spacing, typography } from '../styles';

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: (error: AppError, retry: () => void) => ReactNode;
  onError?: (error: AppError, errorInfo: ErrorInfo) => void;
  enableRetry?: boolean;
  enableReporting?: boolean;
  level?: 'component' | 'screen' | 'app';
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error: AppError | null;
  errorInfo: ErrorInfo | null;
  retryCount: number;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private readonly maxRetries = 3;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Convert JavaScript error to AppError
    const appError = createAppError(
      ErrorType.UNKNOWN_ERROR,
      ErrorSeverity.HIGH,
      error.message,
      'Something went wrong. Please try again.',
      error.stack,
      { componentError: true },
      true
    );

    return {
      hasError: true,
      error: appError,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { onError, enableReporting = true } = this.props;
    
    // Create detailed app error
    const appError = createAppError(
      this.categorizeComponentError(error),
      this.determineSeverity(error),
      error.message,
      this.getUserFriendlyMessage(error),
      error.stack,
      {
        componentError: true,
        componentStack: errorInfo.componentStack,
        level: this.props.level || 'component',
        retryCount: this.state.retryCount,
      },
      true
    );

    this.setState({
      error: appError,
      errorInfo,
    });

    // Call custom error handler if provided
    if (onError) {
      onError(appError, errorInfo);
    }

    // Report error through error handler service
    if (enableReporting) {
      errorHandler.handleError(appError, {
        showToUser: false, // We'll handle UI ourselves
        logError: true,
        reportError: true,
      });
    }
  }

  private categorizeComponentError(error: Error): ErrorType {
    const message = error.message.toLowerCase();
    const stack = error.stack?.toLowerCase() || '';

    if (message.includes('network') || message.includes('fetch')) {
      return ErrorType.NETWORK_ERROR;
    }
    if (message.includes('memory') || stack.includes('memory')) {
      return ErrorType.MEMORY_ERROR;
    }
    if (message.includes('render') || stack.includes('render')) {
      return ErrorType.UNKNOWN_ERROR; // Could add RENDER_ERROR type
    }
    if (message.includes('permission')) {
      return ErrorType.STORAGE_PERMISSION_DENIED;
    }

    return ErrorType.UNKNOWN_ERROR;
  }

  private determineSeverity(error: Error): ErrorSeverity {
    const { level = 'component' } = this.props;
    
    // App-level errors are always critical
    if (level === 'app') {
      return ErrorSeverity.CRITICAL;
    }
    
    // Screen-level errors are high severity
    if (level === 'screen') {
      return ErrorSeverity.HIGH;
    }

    // Component-level errors vary based on content
    const message = error.message.toLowerCase();
    if (message.includes('memory') || message.includes('fatal')) {
      return ErrorSeverity.HIGH;
    }

    return ErrorSeverity.MEDIUM;
  }

  private getUserFriendlyMessage(error: Error): string {
    const { level = 'component' } = this.props;
    const message = error.message.toLowerCase();

    if (level === 'app') {
      return 'The app encountered a critical error. Please restart the application.';
    }

    if (level === 'screen') {
      return 'This screen encountered an error. Please try navigating back and returning.';
    }

    if (message.includes('network')) {
      return 'Network connection failed. Please check your connection and try again.';
    }

    if (message.includes('memory')) {
      return 'Not enough memory available. Please close other apps and try again.';
    }

    return 'Something went wrong with this component. Please try again.';
  }

  private handleRetry = () => {
    const { retryCount } = this.state;
    
    if (retryCount < this.maxRetries) {
      this.setState({
        hasError: false,
        error: null,
        errorInfo: null,
        retryCount: retryCount + 1,
      });
    }
  };

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0,
    });
  };

  private handleReportIssue = async () => {
    const { error } = this.state;
    if (error) {
      // This could open a feedback form or send to crash reporting
      await errorHandler.handleError(error, {
        showToUser: true,
        logError: true,
        reportError: true,
      });
    }
  };

  render() {
    const { hasError, error, retryCount } = this.state;
    const { children, fallback, enableRetry = true, level = 'component' } = this.props;

    if (hasError && error) {
      // Use custom fallback if provided
      if (fallback) {
        return fallback(error, this.handleRetry);
      }

      // Use default fallback UI
      return (
        <ErrorFallbackUI
          error={error}
          onRetry={enableRetry && retryCount < this.maxRetries ? this.handleRetry : undefined}
          onReset={this.handleReset}
          onReportIssue={this.handleReportIssue}
          level={level}
          retryCount={retryCount}
          maxRetries={this.maxRetries}
        />
      );
    }

    return children;
  }
}

interface ErrorFallbackUIProps {
  error: AppError;
  onRetry?: () => void;
  onReset: () => void;
  onReportIssue: () => void;
  level: 'component' | 'screen' | 'app';
  retryCount: number;
  maxRetries: number;
}

const ErrorFallbackUI: React.FC<ErrorFallbackUIProps> = ({
  error,
  onRetry,
  onReset,
  onReportIssue,
  level,
  retryCount,
  maxRetries,
}) => {
  const getIcon = () => {
    switch (error.severity) {
      case ErrorSeverity.CRITICAL:
        return '🚨';
      case ErrorSeverity.HIGH:
        return '⚠️';
      case ErrorSeverity.MEDIUM:
        return '⚡';
      default:
        return '❗';
    }
  };

  const getTitle = () => {
    switch (level) {
      case 'app':
        return 'Application Error';
      case 'screen':
        return 'Screen Error';
      default:
        return 'Component Error';
    }
  };

  return (
    <View style={[styles.container, level === 'app' && styles.fullScreen]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.icon}>{getIcon()}</Text>
          <Text style={styles.title}>{getTitle()}</Text>
        </View>

        <View style={styles.messageContainer}>
          <Text style={styles.message}>{error.userMessage}</Text>
          
          {error.severity === ErrorSeverity.CRITICAL && (
            <Text style={styles.criticalNote}>
              This is a critical error that may require restarting the app.
            </Text>
          )}

          {retryCount > 0 && (
            <Text style={styles.retryInfo}>
              Retry attempt {retryCount} of {maxRetries}
            </Text>
          )}
        </View>

        <View style={styles.actions}>
          {onRetry && (
            <TouchableOpacity style={styles.primaryButton} onPress={onRetry}>
              <Text style={styles.primaryButtonText}>Try Again</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.secondaryButton} onPress={onReset}>
            <Text style={styles.secondaryButtonText}>Reset</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.tertiaryButton} onPress={onReportIssue}>
            <Text style={styles.tertiaryButtonText}>Report Issue</Text>
          </TouchableOpacity>
        </View>

        {__DEV__ && (
          <View style={styles.debugInfo}>
            <Text style={styles.debugTitle}>Debug Information:</Text>
            <Text style={styles.debugText}>Type: {error.type}</Text>
            <Text style={styles.debugText}>Severity: {error.severity}</Text>
            <Text style={styles.debugText}>ID: {error.id}</Text>
            {error.details && (
              <Text style={styles.debugText}>Details: {error.details}</Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  fullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  icon: {
    fontSize: 48,
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h2,
    color: colors.error,
    textAlign: 'center',
  },
  messageContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  message: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  criticalNote: {
    ...typography.caption,
    color: colors.error,
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: spacing.sm,
  },
  retryInfo: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    maxWidth: 300,
    gap: spacing.sm,
  },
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
  tertiaryButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  tertiaryButtonText: {
    ...typography.button,
    color: colors.primary,
  },
  debugInfo: {
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 8,
    width: '100%',
    maxWidth: 400,
  },
  debugTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  debugText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontFamily: 'monospace',
    marginBottom: spacing.xs,
  },
});

export default ErrorBoundary;
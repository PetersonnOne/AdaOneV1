import React, { ComponentType, ReactNode } from 'react';
import ErrorBoundary, { ErrorBoundaryProps } from './ErrorBoundary';
import { AppError } from '../types/Errors';

export interface WithErrorBoundaryOptions {
  fallback?: (error: AppError, retry: () => void) => ReactNode;
  onError?: (error: AppError, errorInfo: React.ErrorInfo) => void;
  enableRetry?: boolean;
  enableReporting?: boolean;
  level?: 'component' | 'screen' | 'app';
  displayName?: string;
}

/**
 * Higher-order component that wraps a component with an error boundary
 */
export function withErrorBoundary<P extends object>(
  Component: ComponentType<P>,
  options: WithErrorBoundaryOptions = {}
): ComponentType<P> {
  const {
    fallback,
    onError,
    enableRetry = true,
    enableReporting = true,
    level = 'component',
    displayName,
  } = options;

  const WrappedComponent: ComponentType<P> = (props: P) => {
    return (
      <ErrorBoundary
        fallback={fallback}
        onError={onError}
        enableRetry={enableRetry}
        enableReporting={enableReporting}
        level={level}
      >
        <Component {...props} />
      </ErrorBoundary>
    );
  };

  // Set display name for debugging
  WrappedComponent.displayName = displayName || `withErrorBoundary(${Component.displayName || Component.name})`;

  return WrappedComponent;
}

/**
 * Decorator version of withErrorBoundary for class components
 */
export function ErrorBoundaryDecorator(options: WithErrorBoundaryOptions = {}) {
  return function <P extends object>(Component: ComponentType<P>): ComponentType<P> {
    return withErrorBoundary(Component, options);
  };
}

/**
 * Hook for creating error boundary props
 */
export function useErrorBoundaryProps(options: WithErrorBoundaryOptions = {}): ErrorBoundaryProps {
  return {
    fallback: options.fallback,
    onError: options.onError,
    enableRetry: options.enableRetry ?? true,
    enableReporting: options.enableReporting ?? true,
    level: options.level ?? 'component',
    children: null, // Will be set by the consuming component
  };
}

/**
 * Predefined error boundary configurations for common use cases
 */
export const ErrorBoundaryConfigs = {
  // For critical app-level components
  app: {
    level: 'app' as const,
    enableRetry: false,
    enableReporting: true,
  },

  // For screen-level components
  screen: {
    level: 'screen' as const,
    enableRetry: true,
    enableReporting: true,
  },

  // For regular components
  component: {
    level: 'component' as const,
    enableRetry: true,
    enableReporting: true,
  },

  // For components that should fail silently
  silent: {
    level: 'component' as const,
    enableRetry: false,
    enableReporting: false,
    fallback: () => null,
  },

  // For development/debugging
  debug: {
    level: 'component' as const,
    enableRetry: true,
    enableReporting: true,
    onError: (error: AppError, errorInfo: React.ErrorInfo) => {
      console.group('🚨 Error Boundary Caught Error');
      console.error('Error:', error);
      console.error('Error Info:', errorInfo);
      console.error('Component Stack:', errorInfo.componentStack);
      console.groupEnd();
    },
  },
} as const;

/**
 * Convenience functions for common error boundary patterns
 */
export const withAppErrorBoundary = <P extends object>(Component: ComponentType<P>) =>
  withErrorBoundary(Component, ErrorBoundaryConfigs.app);

export const withScreenErrorBoundary = <P extends object>(Component: ComponentType<P>) =>
  withErrorBoundary(Component, ErrorBoundaryConfigs.screen);

export const withComponentErrorBoundary = <P extends object>(Component: ComponentType<P>) =>
  withErrorBoundary(Component, ErrorBoundaryConfigs.component);

export const withSilentErrorBoundary = <P extends object>(Component: ComponentType<P>) =>
  withErrorBoundary(Component, ErrorBoundaryConfigs.silent);

export const withDebugErrorBoundary = <P extends object>(Component: ComponentType<P>) =>
  withErrorBoundary(Component, ErrorBoundaryConfigs.debug);

export default withErrorBoundary;
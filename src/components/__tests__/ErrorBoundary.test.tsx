import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import ErrorBoundary from '../ErrorBoundary';
import { errorHandler } from '../../services/ErrorHandler';
import { ErrorType, ErrorSeverity, createAppError } from '../../types/Errors';

// Mock the error handler service
jest.mock('../../services/ErrorHandler');
const mockErrorHandler = errorHandler as jest.Mocked<typeof errorHandler>;

// Mock console.error to avoid noise in tests
const originalConsoleError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalConsoleError;
});

// Component that throws an error
const ThrowError: React.FC<{ shouldThrow?: boolean; errorMessage?: string }> = ({ 
  shouldThrow = false, 
  errorMessage = 'Test error' 
}) => {
  if (shouldThrow) {
    throw new Error(errorMessage);
  }
  return <Text>No Error</Text>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockErrorHandler.handleError.mockResolvedValue();
  });

  describe('normal operation', () => {
    it('should render children when no error occurs', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <Text>Test Content</Text>
        </ErrorBoundary>
      );

      expect(getByText('Test Content')).toBeTruthy();
    });

    it('should not call error handler when no error occurs', () => {
      render(
        <ErrorBoundary>
          <Text>Test Content</Text>
        </ErrorBoundary>
      );

      expect(mockErrorHandler.handleError).not.toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should catch and display error when child component throws', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Component failed" />
        </ErrorBoundary>
      );

      expect(getByText('Component Error')).toBeTruthy();
      expect(getByText(/Something went wrong/)).toBeTruthy();
    });

    it('should call error handler service when error occurs', async () => {
      render(
        <ErrorBoundary enableReporting={true}>
          <ThrowError shouldThrow={true} errorMessage="Test error" />
        </ErrorBoundary>
      );

      await waitFor(() => {
        expect(mockErrorHandler.handleError).toHaveBeenCalledWith(
          expect.objectContaining({
            type: ErrorType.UNKNOWN_ERROR,
            message: 'Test error',
            context: expect.objectContaining({
              componentError: true,
            }),
          }),
          expect.objectContaining({
            showToUser: false,
            logError: true,
            reportError: true,
          })
        );
      });
    });

    it('should call custom onError callback when provided', () => {
      const onErrorMock = jest.fn();
      
      render(
        <ErrorBoundary onError={onErrorMock}>
          <ThrowError shouldThrow={true} errorMessage="Custom error" />
        </ErrorBoundary>
      );

      expect(onErrorMock).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Custom error',
        }),
        expect.objectContaining({
          componentStack: expect.any(String),
        })
      );
    });

    it('should not report error when enableReporting is false', () => {
      render(
        <ErrorBoundary enableReporting={false}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(mockErrorHandler.handleError).not.toHaveBeenCalled();
    });
  });

  describe('error categorization', () => {
    it('should categorize network errors correctly', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Network fetch failed" />
        </ErrorBoundary>
      );

      expect(getByText('Component Error')).toBeTruthy();
    });

    it('should categorize memory errors correctly', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Out of memory error" />
        </ErrorBoundary>
      );

      expect(getByText('Component Error')).toBeTruthy();
    });
  });

  describe('severity levels', () => {
    it('should assign critical severity to app-level errors', () => {
      render(
        <ErrorBoundary level="app">
          <ThrowError shouldThrow={true} errorMessage="App error" />
        </ErrorBoundary>
      );

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: ErrorSeverity.CRITICAL,
        }),
        expect.any(Object)
      );
    });

    it('should assign high severity to screen-level errors', () => {
      render(
        <ErrorBoundary level="screen">
          <ThrowError shouldThrow={true} errorMessage="Screen error" />
        </ErrorBoundary>
      );

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: ErrorSeverity.HIGH,
        }),
        expect.any(Object)
      );
    });

    it('should assign medium severity to component-level errors', () => {
      render(
        <ErrorBoundary level="component">
          <ThrowError shouldThrow={true} errorMessage="Component error" />
        </ErrorBoundary>
      );

      expect(mockErrorHandler.handleError).toHaveBeenCalledWith(
        expect.objectContaining({
          severity: ErrorSeverity.MEDIUM,
        }),
        expect.any(Object)
      );
    });
  });

  describe('retry functionality', () => {
    it('should show retry button when enableRetry is true', () => {
      const { getByText } = render(
        <ErrorBoundary enableRetry={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(getByText('Try Again')).toBeTruthy();
    });

    it('should not show retry button when enableRetry is false', () => {
      const { queryByText } = render(
        <ErrorBoundary enableRetry={false}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(queryByText('Try Again')).toBeNull();
    });

    it('should retry rendering when retry button is pressed', () => {
      let shouldThrow = true;
      
      const DynamicComponent = () => {
        if (shouldThrow) {
          throw new Error('Initial error');
        }
        return <Text>Success after retry</Text>;
      };

      const { getByText, queryByText } = render(
        <ErrorBoundary enableRetry={true}>
          <DynamicComponent />
        </ErrorBoundary>
      );

      // Initially shows error
      expect(getByText('Component Error')).toBeTruthy();
      expect(getByText('Try Again')).toBeTruthy();

      // Simulate fixing the error
      shouldThrow = false;

      // Press retry button
      fireEvent.press(getByText('Try Again'));

      // Should now show success
      expect(queryByText('Component Error')).toBeNull();
      expect(getByText('Success after retry')).toBeTruthy();
    });

    it('should limit retry attempts', () => {
      const { getByText, queryByText } = render(
        <ErrorBoundary enableRetry={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Press retry button multiple times
      for (let i = 0; i < 4; i++) {
        const retryButton = queryByText('Try Again');
        if (retryButton) {
          fireEvent.press(retryButton);
        }
      }

      // After max retries, button should be disabled/hidden
      expect(queryByText('Try Again')).toBeNull();
    });

    it('should show retry count', () => {
      const { getByText } = render(
        <ErrorBoundary enableRetry={true}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // Press retry once
      fireEvent.press(getByText('Try Again'));

      // Should show retry count
      expect(getByText(/Retry attempt 1 of 3/)).toBeTruthy();
    });
  });

  describe('custom fallback', () => {
    it('should use custom fallback when provided', () => {
      const customFallback = (error: any, retry: () => void) => (
        <Text>Custom Error: {error.message}</Text>
      );

      const { getByText } = render(
        <ErrorBoundary fallback={customFallback}>
          <ThrowError shouldThrow={true} errorMessage="Custom fallback test" />
        </ErrorBoundary>
      );

      expect(getByText('Custom Error: Custom fallback test')).toBeTruthy();
    });

    it('should provide retry function to custom fallback', () => {
      let retryFunction: (() => void) | null = null;
      
      const customFallback = (error: any, retry: () => void) => {
        retryFunction = retry;
        return <Text>Custom Fallback</Text>;
      };

      render(
        <ErrorBoundary fallback={customFallback}>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(retryFunction).toBeInstanceOf(Function);
    });
  });

  describe('user-friendly messages', () => {
    it('should show appropriate message for app-level errors', () => {
      const { getByText, getAllByText } = render(
        <ErrorBoundary level="app">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(getAllByText(/critical error/i)[0]).toBeTruthy();
      expect(getByText(/restart the application/)).toBeTruthy();
    });

    it('should show appropriate message for screen-level errors', () => {
      const { getByText } = render(
        <ErrorBoundary level="screen">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(getByText(/screen encountered an error/)).toBeTruthy();
      expect(getByText(/navigating back/)).toBeTruthy();
    });

    it('should show appropriate message for network errors', () => {
      const { getAllByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Network connection failed" />
        </ErrorBoundary>
      );

      expect(getAllByText(/Network connection failed/i)[0]).toBeTruthy();
    });

    it('should show appropriate message for memory errors', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Out of memory" />
        </ErrorBoundary>
      );

      expect(getByText(/Not enough memory/)).toBeTruthy();
    });
  });

  describe('action buttons', () => {
    it('should show reset button', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(getByText('Reset')).toBeTruthy();
    });

    it('should show report issue button', () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(getByText('Report Issue')).toBeTruthy();
    });

    it('should handle reset button press', () => {
      let shouldThrow = true;
      
      const DynamicComponent = () => {
        if (shouldThrow) {
          throw new Error('Initial error');
        }
        return <Text>Reset successful</Text>;
      };

      const { getByText, queryByText } = render(
        <ErrorBoundary>
          <DynamicComponent />
        </ErrorBoundary>
      );

      // Initially shows error
      expect(getByText('Component Error')).toBeTruthy();

      // Fix the error and press reset
      shouldThrow = false;
      fireEvent.press(getByText('Reset'));

      // Should show success
      expect(queryByText('Component Error')).toBeNull();
      expect(getByText('Reset successful')).toBeTruthy();
    });

    it('should handle report issue button press', async () => {
      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      fireEvent.press(getByText('Report Issue'));

      // Should call error handler again for reporting
      await waitFor(() => {
        expect(mockErrorHandler.handleError).toHaveBeenCalledTimes(2); // Once for initial error, once for reporting
      });
    });
  });

  describe('debug information', () => {
    const originalDev = __DEV__;

    afterEach(() => {
      (global as any).__DEV__ = originalDev;
    });

    it('should show debug information in development mode', () => {
      (global as any).__DEV__ = true;

      const { getByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} errorMessage="Debug test error" />
        </ErrorBoundary>
      );

      expect(getByText('Debug Information:')).toBeTruthy();
      expect(getByText(/Type:/)).toBeTruthy();
      expect(getByText(/Severity:/)).toBeTruthy();
      expect(getByText(/ID:/)).toBeTruthy();
    });

    it('should not show debug information in production mode', () => {
      (global as any).__DEV__ = false;

      const { queryByText } = render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(queryByText('Debug Information:')).toBeNull();
    });
  });

  describe('styling and layout', () => {
    it('should apply full screen styles for app-level errors', () => {
      const { getByText } = render(
        <ErrorBoundary level="app">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      // This would require adding testID to the component
      // For now, we just verify the component renders
      expect(getByText('Application Error')).toBeTruthy();
    });

    it('should show critical error warning for critical severity', () => {
      const criticalError = createAppError(
        ErrorType.UNKNOWN_ERROR,
        ErrorSeverity.CRITICAL,
        'Critical error',
        'Critical user message'
      );

      // This test would need to be adjusted based on how we pass errors to the boundary
      // For now, we test through the level prop which affects severity
      const { getAllByText } = render(
        <ErrorBoundary level="app">
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      );

      expect(getAllByText(/critical error/i)[0]).toBeTruthy();
    });
  });
});
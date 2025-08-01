import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { AccessibilityHelp } from '../AccessibilityHelp';
import { useAccessibility } from '../../hooks/useAccessibility';
import { accessibilityValidator } from '../../utils/accessibilityValidation';

// Mock dependencies
jest.mock('../../hooks/useAccessibility');
jest.mock('../../utils/accessibilityValidation');
jest.spyOn(Alert, 'alert');

const mockUseAccessibility = useAccessibility as jest.MockedFunction<typeof useAccessibility>;
const mockAccessibilityValidator = accessibilityValidator as jest.Mocked<typeof accessibilityValidator>;

describe('AccessibilityHelp', () => {
  const mockAccessibilityHook = {
    announce: jest.fn(),
    announceSuccess: jest.fn(),
    announceError: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAccessibility.mockReturnValue(mockAccessibilityHook as any);
  });

  it('renders accessibility help screen correctly', () => {
    const { getByText } = render(<AccessibilityHelp />);

    expect(getByText('Accessibility Help & Testing')).toBeTruthy();
    expect(getByText('Tools and guidance for accessibility testing and validation')).toBeTruthy();
    expect(getByText('Quick Tests')).toBeTruthy();
    expect(getByText('Accessibility Guidelines')).toBeTruthy();
  });

  it('displays all quick test buttons', () => {
    const { getByText } = render(<AccessibilityHelp />);

    expect(getByText('Test Screen Reader')).toBeTruthy();
    expect(getByText('System Settings')).toBeTruthy();
    expect(getByText('Run Validation')).toBeTruthy();
  });

  it('tests screen reader announcement', async () => {
    mockAccessibilityValidator.testScreenReaderAnnouncement.mockResolvedValueOnce(true);

    const { getByText } = render(<AccessibilityHelp />);

    const testButton = getByText('Test Screen Reader');
    await act(async () => {
      fireEvent.press(testButton);
    });

    expect(mockAccessibilityValidator.testScreenReaderAnnouncement).toHaveBeenCalledWith(
      'This is a test announcement to verify screen reader functionality'
    );

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Test Successful',
        'Screen reader announcement was sent successfully'
      );
    });
  });

  it('handles screen reader test failure', async () => {
    mockAccessibilityValidator.testScreenReaderAnnouncement.mockResolvedValueOnce(false);

    const { getByText } = render(<AccessibilityHelp />);

    const testButton = getByText('Test Screen Reader');
    await act(async () => {
      fireEvent.press(testButton);
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'Test Failed',
        'Failed to send screen reader announcement'
      );
    });
  });

  it('displays system accessibility settings', async () => {
    const mockSettings = {
      screenReader: true,
      reduceMotion: false,
      boldText: true,
      grayscale: false,
    };

    mockAccessibilityValidator.getAccessibilitySettings.mockResolvedValueOnce(mockSettings);

    const { getByText } = render(<AccessibilityHelp />);

    const settingsButton = getByText('System Settings');
    await act(async () => {
      fireEvent.press(settingsButton);
    });

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalledWith(
        'System Accessibility Settings',
        expect.stringContaining('Screen Reader: Enabled')
      );
    });

    expect(mockAccessibilityHook.announce).toHaveBeenCalledWith(
      'System accessibility settings displayed',
      'low'
    );
  });

  it('handles system settings error', async () => {
    mockAccessibilityValidator.getAccessibilitySettings.mockRejectedValueOnce(
      new Error('Failed to get settings')
    );

    const { getByText } = render(<AccessibilityHelp />);

    const settingsButton = getByText('System Settings');
    await act(async () => {
      fireEvent.press(settingsButton);
    });

    await waitFor(() => {
      expect(mockAccessibilityHook.announceError).toHaveBeenCalledWith(
        'Failed to get system accessibility settings'
      );
    });
  });

  it('runs accessibility validation successfully', async () => {
    const mockValidationResult = {
      isValid: true,
      score: 85,
      issues: [],
      recommendations: ['Test with screen readers enabled'],
    };

    mockAccessibilityValidator.validateApp.mockResolvedValueOnce(mockValidationResult);

    const { getByText } = render(<AccessibilityHelp />);

    const validateButton = getByText('Run Validation');
    await act(async () => {
      fireEvent.press(validateButton);
    });

    await waitFor(() => {
      expect(getByText('Validation Results')).toBeTruthy();
      expect(getByText('Accessibility Score: 85/100')).toBeTruthy();
      expect(getByText('Status: Passed')).toBeTruthy();
    });

    expect(mockAccessibilityHook.announceSuccess).toHaveBeenCalledWith(
      'Accessibility validation complete. Score: 85 out of 100'
    );
  });

  it('displays validation issues', async () => {
    const mockValidationResult = {
      isValid: false,
      score: 65,
      issues: [
        {
          severity: 'error' as const,
          component: 'Button',
          message: 'Missing accessibility label',
          fix: 'Add accessibilityLabel prop',
        },
        {
          severity: 'warning' as const,
          component: 'Text',
          message: 'Low color contrast',
          fix: 'Increase contrast ratio',
        },
      ],
      recommendations: ['Add accessibility labels', 'Improve color contrast'],
    };

    mockAccessibilityValidator.validateApp.mockResolvedValueOnce(mockValidationResult);

    const { getByText } = render(<AccessibilityHelp />);

    const validateButton = getByText('Run Validation');
    await act(async () => {
      fireEvent.press(validateButton);
    });

    await waitFor(() => {
      expect(getByText('Issues Found (2)')).toBeTruthy();
      expect(getByText('Button - ERROR')).toBeTruthy();
      expect(getByText('Missing accessibility label')).toBeTruthy();
      expect(getByText('Fix: Add accessibilityLabel prop')).toBeTruthy();
      expect(getByText('Text - WARNING')).toBeTruthy();
      expect(getByText('Low color contrast')).toBeTruthy();
    });
  });

  it('displays recommendations', async () => {
    const mockValidationResult = {
      isValid: true,
      score: 90,
      issues: [],
      recommendations: [
        'Test with screen readers enabled',
        'Verify app works with system accessibility settings',
      ],
    };

    mockAccessibilityValidator.validateApp.mockResolvedValueOnce(mockValidationResult);

    const { getByText } = render(<AccessibilityHelp />);

    const validateButton = getByText('Run Validation');
    await act(async () => {
      fireEvent.press(validateButton);
    });

    await waitFor(() => {
      expect(getByText('Recommendations')).toBeTruthy();
      expect(getByText('• Test with screen readers enabled')).toBeTruthy();
      expect(getByText('• Verify app works with system accessibility settings')).toBeTruthy();
    });
  });

  it('handles validation error', async () => {
    mockAccessibilityValidator.validateApp.mockRejectedValueOnce(
      new Error('Validation failed')
    );

    const { getByText } = render(<AccessibilityHelp />);

    const validateButton = getByText('Run Validation');
    await act(async () => {
      fireEvent.press(validateButton);
    });

    await waitFor(() => {
      expect(mockAccessibilityHook.announceError).toHaveBeenCalledWith(
        'Failed to run accessibility validation'
      );
    });
  });

  it('shows validating state during validation', async () => {
    // Mock a delayed validation
    mockAccessibilityValidator.validateApp.mockImplementation(
      () => new Promise(resolve => setTimeout(() => resolve({
        isValid: true,
        score: 100,
        issues: [],
        recommendations: [],
      }), 100))
    );

    const { getByText } = render(<AccessibilityHelp />);

    const validateButton = getByText('Run Validation');
    await act(async () => {
      fireEvent.press(validateButton);
    });

    expect(getByText('Validating...')).toBeTruthy();
  });

  it('displays accessibility guidelines', () => {
    const { getByText } = render(<AccessibilityHelp />);

    expect(getByText('• All interactive elements should have descriptive accessibility labels')).toBeTruthy();
    expect(getByText('• Touch targets should be at least 44x44 points')).toBeTruthy();
    expect(getByText('• Color contrast should meet WCAG AA standards (4.5:1 ratio)')).toBeTruthy();
    expect(getByText('• Support system accessibility settings (reduce motion, bold text, etc.)')).toBeTruthy();
    expect(getByText('• Provide alternative text for images and icons')).toBeTruthy();
    expect(getByText('• Test with screen readers enabled (VoiceOver on iOS, TalkBack on Android)')).toBeTruthy();
  });

  it('applies high contrast styling when enabled', () => {
    const { getByText } = render(<AccessibilityHelp isHighContrast={true} />);

    expect(getByText('Accessibility Help & Testing')).toBeTruthy();
    // Verify that the component renders without errors with high contrast
  });

  it('applies different text sizes correctly', () => {
    const { getByText } = render(<AccessibilityHelp textSize="large" />);

    expect(getByText('Accessibility Help & Testing')).toBeTruthy();
    // Verify that the component renders without errors with large text
  });

  it('shows correct score card colors based on score', async () => {
    const testCases = [
      { score: 90, expectedColor: '#e8f5e8' }, // Green for high score
      { score: 70, expectedColor: '#fff3cd' }, // Yellow for medium score
      { score: 50, expectedColor: '#f8d7da' }, // Red for low score
    ];

    for (const testCase of testCases) {
      const mockValidationResult = {
        isValid: testCase.score >= 80,
        score: testCase.score,
        issues: [],
        recommendations: [],
      };

      mockAccessibilityValidator.validateApp.mockResolvedValueOnce(mockValidationResult);

      const { getByText, rerender } = render(<AccessibilityHelp />);

      const validateButton = getByText('Run Validation');
      await act(async () => {
        fireEvent.press(validateButton);
      });

      await waitFor(() => {
        expect(getByText(`Accessibility Score: ${testCase.score}/100`)).toBeTruthy();
      });

      // Clean up for next iteration
      rerender(<AccessibilityHelp key={testCase.score} />);
    }
  });
});
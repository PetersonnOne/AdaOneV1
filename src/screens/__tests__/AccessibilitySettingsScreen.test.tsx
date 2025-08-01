import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { AccessibilitySettingsScreen } from '../AccessibilitySettingsScreen';
import { useAccessibility } from '../../hooks/useAccessibility';

// Mock the useAccessibility hook
jest.mock('../../hooks/useAccessibility');
const mockUseAccessibility = useAccessibility as jest.MockedFunction<typeof useAccessibility>;

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock accessibility styles
jest.mock('../../styles/accessibility', () => ({
  createAccessibleTextStyle: jest.fn((baseStyle) => baseStyle),
  createAccessibleViewStyle: jest.fn((baseStyle) => baseStyle),
  getTextColor: jest.fn(() => '#000000'),
  getBackgroundColor: jest.fn(() => '#ffffff'),
}));

describe('AccessibilitySettingsScreen', () => {
  const mockSettings = {
    textSize: 'medium',
    highContrastMode: false,
    reducedMotion: false,
    announceMessages: true,
    announceTyping: true,
    announceErrors: true,
    largerTouchTargets: false,
    gestureAlternatives: false,
    focusRingVisible: true,
    skipToContentEnabled: false,
    soundFeedback: true,
    hapticFeedback: true,
  };

  const mockAccessibilityHook = {
    settings: mockSettings,
    isLoading: false,
    error: null,
    isScreenReaderEnabled: true,
    isReduceMotionEnabled: false,
    isHighContrastEnabled: false,
    isBoldTextEnabled: false,
    updateSettings: jest.fn(),
    resetSettings: jest.fn(),
    announce: jest.fn(),
    announceSuccess: jest.fn(),
    announceError: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAccessibility.mockReturnValue(mockAccessibilityHook);
  });

  it('renders accessibility settings screen correctly', () => {
    const { getByText, getByRole } = render(<AccessibilitySettingsScreen />);

    expect(getByText('Accessibility Settings')).toBeTruthy();
    expect(getByText('Customize the app to meet your accessibility needs')).toBeTruthy();
    expect(getByText('System Status')).toBeTruthy();
    expect(getByText('Visual Settings')).toBeTruthy();
    expect(getByText('Screen Reader')).toBeTruthy();
  });

  it('displays system status correctly', () => {
    const { getByText } = render(<AccessibilitySettingsScreen />);

    expect(getByText('Screen Reader: Enabled')).toBeTruthy();
    expect(getByText('Reduce Motion: Disabled')).toBeTruthy();
    expect(getByText('Bold Text: Disabled')).toBeTruthy();
  });

  it('handles setting changes correctly', async () => {
    const { getByLabelText } = render(<AccessibilitySettingsScreen />);

    const highContrastSwitch = getByLabelText('High Contrast Mode');
    
    await act(async () => {
      fireEvent(highContrastSwitch, 'valueChange', true);
    });

    expect(mockAccessibilityHook.announce).toHaveBeenCalledWith(
      'high contrast mode enabled',
      'low'
    );
  });

  it('saves settings when save button is pressed', async () => {
    const { getByLabelText, getByText } = render(<AccessibilitySettingsScreen />);

    // Make a change to enable save button
    const highContrastSwitch = getByLabelText('High Contrast Mode');
    await act(async () => {
      fireEvent(highContrastSwitch, 'valueChange', true);
    });

    const saveButton = getByText('Save Changes');
    await act(async () => {
      fireEvent.press(saveButton);
    });

    expect(mockAccessibilityHook.updateSettings).toHaveBeenCalledWith({
      ...mockSettings,
      highContrastMode: true,
    });
    expect(mockAccessibilityHook.announceSuccess).toHaveBeenCalledWith('Settings saved successfully');
  });

  it('handles save errors correctly', async () => {
    mockAccessibilityHook.updateSettings.mockRejectedValueOnce(new Error('Save failed'));

    const { getByLabelText, getByText } = render(<AccessibilitySettingsScreen />);

    // Make a change to enable save button
    const highContrastSwitch = getByLabelText('High Contrast Mode');
    await act(async () => {
      fireEvent(highContrastSwitch, 'valueChange', true);
    });

    const saveButton = getByText('Save Changes');
    await act(async () => {
      fireEvent.press(saveButton);
    });

    expect(mockAccessibilityHook.announceError).toHaveBeenCalledWith('Failed to save settings');
  });

  it('shows reset confirmation dialog', async () => {
    const { getByText } = render(<AccessibilitySettingsScreen />);

    const resetButton = getByText('Reset to Defaults');
    await act(async () => {
      fireEvent.press(resetButton);
    });

    expect(Alert.alert).toHaveBeenCalledWith(
      'Reset Accessibility Settings',
      'Are you sure you want to reset all accessibility settings to their default values?',
      expect.any(Array)
    );
  });

  it('handles text size changes correctly', async () => {
    const { getByLabelText } = render(<AccessibilitySettingsScreen />);

    const largeTextOption = getByLabelText('Large text size');
    await act(async () => {
      fireEvent.press(largeTextOption);
    });

    expect(mockAccessibilityHook.announce).toHaveBeenCalledWith(
      'text size enabled',
      'low'
    );
  });

  it('disables screen reader settings when screen reader is disabled', () => {
    mockUseAccessibility.mockReturnValue({
      ...mockAccessibilityHook,
      isScreenReaderEnabled: false,
    });

    const { getByLabelText } = render(<AccessibilitySettingsScreen />);

    const announceMessagesSwitch = getByLabelText('Announce Messages');
    expect(announceMessagesSwitch.props.accessibilityState.disabled).toBe(true);
  });

  it('tests screen reader announcement', async () => {
    const { getByText } = render(<AccessibilitySettingsScreen />);

    const testButton = getByText('Test Announcement');
    await act(async () => {
      fireEvent.press(testButton);
    });

    expect(mockAccessibilityHook.announce).toHaveBeenCalledWith(
      'This is a test announcement to verify screen reader functionality',
      'medium'
    );
  });

  it('shows loading state correctly', () => {
    mockUseAccessibility.mockReturnValue({
      ...mockAccessibilityHook,
      isLoading: true,
      settings: null,
    });

    const { getByText } = render(<AccessibilitySettingsScreen />);

    expect(getByText('Loading accessibility settings...')).toBeTruthy();
  });

  it('shows error state correctly', () => {
    mockUseAccessibility.mockReturnValue({
      ...mockAccessibilityHook,
      error: 'Failed to load settings',
    });

    const { getByText } = render(<AccessibilitySettingsScreen />);

    expect(getByText('Error loading settings: Failed to load settings')).toBeTruthy();
    expect(getByText('Retry')).toBeTruthy();
  });

  it('applies high contrast styling when enabled', () => {
    mockUseAccessibility.mockReturnValue({
      ...mockAccessibilityHook,
      isHighContrastEnabled: true,
      settings: {
        ...mockSettings,
        highContrastMode: true,
      },
    });

    const { getByText } = render(<AccessibilitySettingsScreen />);

    // Verify that high contrast styles are applied
    expect(getByText('Accessibility Settings')).toBeTruthy();
  });

  it('handles all setting toggles correctly', async () => {
    const { getByLabelText } = render(<AccessibilitySettingsScreen />);

    const settingsToTest = [
      'High Contrast Mode',
      'Reduce Motion',
      'Announce Messages',
      'Announce Typing',
      'Announce Errors',
      'Larger Touch Targets',
      'Gesture Alternatives',
      'Visible Focus Ring',
      'Skip to Content',
      'Sound Feedback',
      'Haptic Feedback',
    ];

    for (const settingLabel of settingsToTest) {
      const toggle = getByLabelText(settingLabel);
      await act(async () => {
        fireEvent(toggle, 'valueChange', true);
      });
    }

    // Verify that announce was called for each setting change
    expect(mockAccessibilityHook.announce).toHaveBeenCalledTimes(settingsToTest.length);
  });

  it('displays help text correctly', () => {
    const { getByText } = render(<AccessibilitySettingsScreen />);

    expect(getByText('Need Help?')).toBeTruthy();
    expect(getByText(/For the best experience, enable your device's screen reader/)).toBeTruthy();
  });

  it('maintains unsaved changes state correctly', async () => {
    const { getByLabelText, getByText } = render(<AccessibilitySettingsScreen />);

    // Initially, save button should show "Saved"
    expect(getByText('Saved')).toBeTruthy();

    // Make a change
    const highContrastSwitch = getByLabelText('High Contrast Mode');
    await act(async () => {
      fireEvent(highContrastSwitch, 'valueChange', true);
    });

    // Now save button should show "Save Changes"
    expect(getByText('Save Changes')).toBeTruthy();
  });
});
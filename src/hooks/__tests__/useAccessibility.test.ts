import { renderHook, act, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { useAccessibility } from '../useAccessibility';
import { accessibilityService } from '../../services/AccessibilityService';

// Mock React Native AccessibilityInfo
jest.mock('react-native', () => ({
  AccessibilityInfo: {
    isScreenReaderEnabled: jest.fn(),
    isReduceMotionEnabled: jest.fn(),
    isBoldTextEnabled: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
}));

// Mock the accessibility service
jest.mock('../../services/AccessibilityService');
const mockAccessibilityService = accessibilityService as jest.Mocked<typeof accessibilityService>;
const mockAccessibilityInfo = AccessibilityInfo as jest.Mocked<typeof AccessibilityInfo>;

describe('useAccessibility', () => {
  const mockSettings = {
    screenReaderEnabled: false,
    announceMessages: true,
    announceTyping: true,
    announceErrors: true,
    highContrastMode: false,
    textSize: 'medium' as const,
    boldText: false,
    reducedMotion: false,
    largerTouchTargets: false,
    gestureAlternatives: true,
    longPressDelay: 500,
    voiceControlEnabled: false,
    voiceCommands: {},
    focusRingVisible: true,
    skipToContentEnabled: true,
    soundFeedback: false,
    hapticFeedback: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockAccessibilityService.getSettings.mockResolvedValue(mockSettings);
    mockAccessibilityService.updateSettings.mockResolvedValue();
    mockAccessibilityService.resetToDefaults.mockResolvedValue();
    mockAccessibilityService.isScreenReaderEnabled.mockResolvedValue(false);
    mockAccessibilityService.isReduceMotionEnabled.mockResolvedValue(false);
    mockAccessibilityService.isBoldTextEnabled.mockResolvedValue(false);
    mockAccessibilityService.announceMessage.mockResolvedValue();
    mockAccessibilityService.setAccessibilityFocus.mockImplementation(() => {});
    mockAccessibilityService.announceForAccessibility.mockImplementation(() => {});
    mockAccessibilityService.getScaledSize.mockImplementation((size) => size);
    mockAccessibilityService.getScaledSpacing.mockImplementation((spacing) => spacing);
    mockAccessibilityService.getMinimumTouchTarget.mockReturnValue({ width: 44, height: 44 });
    mockAccessibilityService.registerVoiceCommand.mockImplementation(() => {});
    mockAccessibilityService.unregisterVoiceCommand.mockImplementation(() => {});
    mockAccessibilityService.validateAccessibility.mockReturnValue({
      isValid: true,
      warnings: [],
      errors: [],
      suggestions: [],
    });

    mockAccessibilityInfo.addEventListener.mockImplementation(() => {});
    mockAccessibilityInfo.removeEventListener.mockImplementation(() => {});
  });

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useAccessibility({ autoLoadSettings: false }));

      expect(result.current.settings).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
      expect(result.current.isScreenReaderEnabled).toBe(false);
      expect(result.current.isReduceMotionEnabled).toBe(false);
      expect(result.current.isHighContrastEnabled).toBe(false);
      expect(result.current.isBoldTextEnabled).toBe(false);
    });

    it('should auto-load settings when enabled', async () => {
      const { result } = renderHook(() =>
        useAccessibility({ autoLoadSettings: true })
      );

      await waitFor(() => expect(result.current.settings).toEqual(mockSettings));

      expect(mockAccessibilityService.getSettings).toHaveBeenCalled();
    });

    it('should load system accessibility state on mount', async () => {
      mockAccessibilityService.isScreenReaderEnabled.mockResolvedValue(true);
      mockAccessibilityService.isReduceMotionEnabled.mockResolvedValue(true);
      mockAccessibilityService.isBoldTextEnabled.mockResolvedValue(true);

      const { result } = renderHook(() => useAccessibility());

      await waitFor(() => {
        expect(result.current.isScreenReaderEnabled).toBe(true);
        expect(result.current.isReduceMotionEnabled).toBe(true);
        expect(result.current.isBoldTextEnabled).toBe(true);
      });
    });

    it('should set up system event listeners', () => {
      renderHook(() => useAccessibility());

      expect(mockAccessibilityInfo.addEventListener).toHaveBeenCalledWith(
        'screenReaderChanged',
        expect.any(Function)
      );
      expect(mockAccessibilityInfo.addEventListener).toHaveBeenCalledWith(
        'reduceMotionChanged',
        expect.any(Function)
      );
      expect(mockAccessibilityInfo.addEventListener).toHaveBeenCalledWith(
        'boldTextChanged',
        expect.any(Function)
      );
    });
  });

  describe('settings management', () => {
    it('should refresh settings', async () => {
      const { result } = renderHook(() => useAccessibility({ autoLoadSettings: false }));

      await act(async () => {
        await result.current.refreshSettings();
      });

      expect(result.current.settings).toEqual(mockSettings);
      expect(result.current.isLoading).toBe(false);
      expect(mockAccessibilityService.getSettings).toHaveBeenCalled();
    });

    it('should handle settings loading error', async () => {
      const error = new Error('Failed to load settings');
      mockAccessibilityService.getSettings.mockRejectedValue(error);

      const { result } = renderHook(() => useAccessibility({ autoLoadSettings: false }));

      await act(async () => {
        await result.current.refreshSettings();
      });

      expect(result.current.error).toBe('Failed to load settings');
      expect(result.current.isLoading).toBe(false);
    });

    it('should update settings', async () => {
      const { result } = renderHook(() => useAccessibility());
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      const newSettings = { textSize: 'large' as const, highContrastMode: true };
      const updatedSettings = { ...mockSettings, ...newSettings };
      mockAccessibilityService.getSettings.mockResolvedValue(updatedSettings);

      await act(async () => {
        await result.current.updateSettings(newSettings);
      });

      expect(mockAccessibilityService.updateSettings).toHaveBeenCalledWith(newSettings);
      expect(result.current.settings).toEqual(updatedSettings);
      expect(result.current.isHighContrastEnabled).toBe(true);
    });

    it('should handle settings update error', async () => {
      const { result } = renderHook(() => useAccessibility());
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      const error = new Error('Update failed');
      mockAccessibilityService.updateSettings.mockRejectedValue(error);

      await act(async () => {
        try {
          await result.current.updateSettings({ textSize: 'large' });
        } catch (e) {
          // Expected to throw
        }
      });

      expect(result.current.error).toBe('Update failed');
    });

    it('should reset settings', async () => {
      const { result } = renderHook(() => useAccessibility());
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.resetSettings();
      });

      expect(mockAccessibilityService.resetToDefaults).toHaveBeenCalled();
      expect(mockAccessibilityService.getSettings).toHaveBeenCalledTimes(2); // Initial + refresh
    });

    it('should announce settings updates when enabled', async () => {
      const { result } = renderHook(() =>
        useAccessibility({ enableAnnouncements: true })
      );
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.updateSettings({ textSize: 'large' });
      });

      expect(mockAccessibilityService.announceMessage).toHaveBeenCalledWith(
        'Settings updated',
        'low'
      );
    });
  });

  describe('announcements', () => {
    it('should announce messages', async () => {
      const { result } = renderHook(() =>
        useAccessibility({ enableAnnouncements: true })
      );
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.announce('Test message', 'medium');
      });

      expect(mockAccessibilityService.announceMessage).toHaveBeenCalledWith(
        'Test message',
        'medium'
      );
    });

    it('should not announce when disabled', async () => {
      const { result } = renderHook(() =>
        useAccessibility({ enableAnnouncements: false })
      );
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.announce('Test message');
      });

      expect(mockAccessibilityService.announceMessage).not.toHaveBeenCalled();
    });

    it('should announce errors with high priority', async () => {
      const { result } = renderHook(() => useAccessibility());
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.announceError('Error message');
      });

      expect(mockAccessibilityService.announceMessage).toHaveBeenCalledWith(
        'Error: Error message',
        'high'
      );
    });

    it('should announce success with medium priority', async () => {
      const { result } = renderHook(() => useAccessibility());
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.announceSuccess('Success message');
      });

      expect(mockAccessibilityService.announceMessage).toHaveBeenCalledWith(
        'Success: Success message',
        'medium'
      );
    });

    it('should not announce errors when disabled in settings', async () => {
      const settingsWithoutErrorAnnouncements = {
        ...mockSettings,
        announceErrors: false,
      };
      mockAccessibilityService.getSettings.mockResolvedValue(settingsWithoutErrorAnnouncements);

      const { result } = renderHook(() => useAccessibility());
      await waitFor(() => expect(result.current.settings).not.toBeNull());

      await act(async () => {
        await result.current.announceError('Error message');
      });

      expect(mockAccessibilityService.announceMessage).not.toHaveBeenCalled();
    });
  });

  describe('focus management', () => {
    it('should set focus on element', () => {
      const { result } = renderHook(() => useAccessibility());
      const mockRef = { current: {} };

      act(() => {
        result.current.setFocus(mockRef);
      });

      expect(mockAccessibilityService.setAccessibilityFocus).toHaveBeenCalledWith(mockRef);
    });

    it('should handle null refs gracefully', () => {
      const { result } = renderHook(() => useAccessibility());
      const mockRef = { current: null };

      expect(() => {
        act(() => {
          result.current.setFocus(mockRef);
        });
      }).not.toThrow();
    });

    it('should announce for accessibility', () => {
      const { result } = renderHook(() => useAccessibility());

      act(() => {
        result.current.announceForAccessibility('Test announcement');
      });

      expect(mockAccessibilityService.announceForAccessibility).toHaveBeenCalledWith(
        'Test announcement'
      );
    });
  });

  describe('styling helpers', () => {
    it('should get scaled size', () => {
      mockAccessibilityService.getScaledSize.mockReturnValue(20);
      const { result } = renderHook(() => useAccessibility());

      const scaledSize = result.current.getScaledSize(16);

      expect(scaledSize).toBe(20);
      expect(mockAccessibilityService.getScaledSize).toHaveBeenCalledWith(16);
    });

    it('should get scaled spacing', () => {
      mockAccessibilityService.getScaledSpacing.mockReturnValue(12);
      const { result } = renderHook(() => useAccessibility());

      const scaledSpacing = result.current.getScaledSpacing(10);

      expect(scaledSpacing).toBe(12);
      expect(mockAccessibilityService.getScaledSpacing).toHaveBeenCalledWith(10);
    });

    it('should get minimum touch target', () => {
      const { result } = renderHook(() => useAccessibility());

      const touchTarget = result.current.getMinimumTouchTarget();

      expect(touchTarget).toEqual({ width: 44, height: 44 });
      expect(mockAccessibilityService.getMinimumTouchTarget).toHaveBeenCalled();
    });
  });

  describe('voice control', () => {
    it('should register voice command', () => {
      const { result } = renderHook(() => useAccessibility());
      const mockAction = jest.fn();

      act(() => {
        result.current.registerVoiceCommand('test command', mockAction);
      });

      expect(mockAccessibilityService.registerVoiceCommand).toHaveBeenCalledWith(
        'test command',
        mockAction
      );
    });

    it('should unregister voice command', () => {
      const { result } = renderHook(() => useAccessibility());

      act(() => {
        result.current.unregisterVoiceCommand('test command');
      });

      expect(mockAccessibilityService.unregisterVoiceCommand).toHaveBeenCalledWith(
        'test command'
      );
    });
  });

  describe('component validation', () => {
    it('should validate component accessibility', () => {
      const { result } = renderHook(() => useAccessibility());
      const mockComponent = { accessibilityLabel: 'Test' };

      const validation = result.current.validateComponent(mockComponent);

      expect(validation.isValid).toBe(true);
      expect(validation.warnings).toEqual([]);
      expect(validation.errors).toEqual([]);
      expect(mockAccessibilityService.validateAccessibility).toHaveBeenCalledWith(mockComponent);
    });
  });

  describe('system event handling', () => {
    it('should handle screen reader changes', async () => {
      const { result } = renderHook(() => useAccessibility());

      // Get the callback that was registered
      const screenReaderCallback = mockAccessibilityInfo.addEventListener.mock.calls
        .find(call => call[0] === 'screenReaderChanged')?.[1];

      expect(screenReaderCallback).toBeDefined();

      if (screenReaderCallback) {
        act(() => {
          screenReaderCallback(true);
        });

        expect(result.current.isScreenReaderEnabled).toBe(true);
      }
    });

    it('should handle reduce motion changes', async () => {
      const { result } = renderHook(() => useAccessibility());

      const reduceMotionCallback = mockAccessibilityInfo.addEventListener.mock.calls
        .find(call => call[0] === 'reduceMotionChanged')?.[1];

      expect(reduceMotionCallback).toBeDefined();

      if (reduceMotionCallback) {
        act(() => {
          reduceMotionCallback(true);
        });

        expect(result.current.isReduceMotionEnabled).toBe(true);
      }
    });

    it('should handle bold text changes', async () => {
      const { result } = renderHook(() => useAccessibility());

      const boldTextCallback = mockAccessibilityInfo.addEventListener.mock.calls
        .find(call => call[0] === 'boldTextChanged')?.[1];

      expect(boldTextCallback).toBeDefined();

      if (boldTextCallback) {
        act(() => {
          boldTextCallback(true);
        });

        expect(result.current.isBoldTextEnabled).toBe(true);
      }
    });
  });

  describe('cleanup', () => {
    it('should cleanup voice commands on unmount', () => {
      const { result, unmount } = renderHook(() => useAccessibility());
      const mockAction = jest.fn();

      act(() => {
        result.current.registerVoiceCommand('test command', mockAction);
      });

      unmount();

      expect(mockAccessibilityService.unregisterVoiceCommand).toHaveBeenCalledWith('test command');
    });

    it('should remove event listeners on unmount', () => {
      const { unmount } = renderHook(() => useAccessibility());

      unmount();

      expect(mockAccessibilityInfo.removeEventListener).toHaveBeenCalledWith(
        'screenReaderChanged',
        expect.any(Function)
      );
      expect(mockAccessibilityInfo.removeEventListener).toHaveBeenCalledWith(
        'reduceMotionChanged',
        expect.any(Function)
      );
      expect(mockAccessibilityInfo.removeEventListener).toHaveBeenCalledWith(
        'boldTextChanged',
        expect.any(Function)
      );
    });
  });

  describe('loading states', () => {
    it('should show loading state during settings refresh', async () => {
      let resolvePromise: (value: any) => void;
      const promise = new Promise((resolve) => {
        resolvePromise = resolve;
      });
      mockAccessibilityService.getSettings.mockReturnValue(promise);

      const { result } = renderHook(() => useAccessibility({ autoLoadSettings: false }));

      act(() => {
        result.current.refreshSettings();
      });

      expect(result.current.isLoading).toBe(true);

      await act(async () => {
        resolvePromise!(mockSettings);
        await promise;
      });

      expect(result.current.isLoading).toBe(false);
    });
  });
});
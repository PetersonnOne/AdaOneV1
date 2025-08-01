import { AccessibilityInfo } from 'react-native';
import { accessibilityService } from '../AccessibilityService';
import { storageService } from '../StorageService';

// Mock React Native AccessibilityInfo
jest.mock('react-native', () => ({
  AccessibilityInfo: {
    isScreenReaderEnabled: jest.fn(),
    isReduceMotionEnabled: jest.fn(),
    isBoldTextEnabled: jest.fn(),
    announceForAccessibility: jest.fn(),
    setAccessibilityFocus: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  },
  Dimensions: {
    get: jest.fn(() => ({ width: 375, height: 812 })),
  },
}));

// Mock the storage service
jest.mock('../StorageService');
const mockStorageService = storageService as jest.Mocked<typeof storageService>;
const mockAccessibilityInfo = AccessibilityInfo as jest.Mocked<typeof AccessibilityInfo>;

describe('AccessibilityService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorageService.loadSettings.mockResolvedValue({});
    mockStorageService.saveSettings.mockResolvedValue();
    mockAccessibilityInfo.isScreenReaderEnabled.mockResolvedValue(false);
    mockAccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(false);
    mockAccessibilityInfo.isBoldTextEnabled.mockResolvedValue(false);
  });

  describe('settings management', () => {
    it('should return default settings initially', async () => {
      const settings = await accessibilityService.getSettings();
      
      expect(settings.screenReaderEnabled).toBe(false);
      expect(settings.textSize).toBe('medium');
      expect(settings.highContrastMode).toBe(false);
      expect(settings.largerTouchTargets).toBe(false);
    });

    it('should update settings', async () => {
      const newSettings = {
        textSize: 'large' as const,
        highContrastMode: true,
        largerTouchTargets: true,
      };

      await accessibilityService.updateSettings(newSettings);
      const settings = await accessibilityService.getSettings();

      expect(settings.textSize).toBe('large');
      expect(settings.highContrastMode).toBe(true);
      expect(settings.largerTouchTargets).toBe(true);
      expect(mockStorageService.saveSettings).toHaveBeenCalled();
    });

    it('should reset to defaults', async () => {
      // First update some settings
      await accessibilityService.updateSettings({
        textSize: 'extra-large',
        highContrastMode: true,
      });

      // Then reset
      await accessibilityService.resetToDefaults();
      const settings = await accessibilityService.getSettings();

      expect(settings.textSize).toBe('medium');
      expect(settings.highContrastMode).toBe(false);
    });

    it('should load saved settings from storage', async () => {
      const savedSettings = {
        textSize: 'large',
        highContrastMode: true,
        announceMessages: false,
      };

      mockStorageService.loadSettings.mockResolvedValue({
        accessibility_settings: savedSettings,
      });

      // Create a new service instance to trigger loading
      const { accessibilityService: newService } = await import('../AccessibilityService');
      const settings = await newService.getSettings();

      expect(settings.textSize).toBe('large');
      expect(settings.highContrastMode).toBe(true);
      expect(settings.announceMessages).toBe(false);
    });
  });

  describe('system accessibility detection', () => {
    it('should detect screen reader status', async () => {
      mockAccessibilityInfo.isScreenReaderEnabled.mockResolvedValue(true);
      
      const isEnabled = await accessibilityService.isScreenReaderEnabled();
      
      expect(isEnabled).toBe(true);
      expect(mockAccessibilityInfo.isScreenReaderEnabled).toHaveBeenCalled();
    });

    it('should detect reduce motion status', async () => {
      mockAccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(true);
      
      const isEnabled = await accessibilityService.isReduceMotionEnabled();
      
      expect(isEnabled).toBe(true);
      expect(mockAccessibilityInfo.isReduceMotionEnabled).toHaveBeenCalled();
    });

    it('should detect bold text status', async () => {
      mockAccessibilityInfo.isBoldTextEnabled.mockResolvedValue(true);
      
      const isEnabled = await accessibilityService.isBoldTextEnabled();
      
      expect(isEnabled).toBe(true);
      expect(mockAccessibilityInfo.isBoldTextEnabled).toHaveBeenCalled();
    });

    it('should handle detection errors gracefully', async () => {
      mockAccessibilityInfo.isScreenReaderEnabled.mockRejectedValue(new Error('Detection failed'));
      
      const isEnabled = await accessibilityService.isScreenReaderEnabled();
      
      expect(isEnabled).toBe(false); // Should default to false on error
    });
  });

  describe('announcements', () => {
    it('should announce messages when screen reader is enabled', async () => {
      await accessibilityService.updateSettings({ screenReaderEnabled: true });
      
      await accessibilityService.announceMessage('Test message', 'medium');
      
      expect(mockAccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('Test message');
    });

    it('should not announce when screen reader is disabled', async () => {
      await accessibilityService.updateSettings({ screenReaderEnabled: false });
      
      await accessibilityService.announceMessage('Test message', 'medium');
      
      expect(mockAccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
    });

    it('should queue announcements by priority', async () => {
      await accessibilityService.updateSettings({ screenReaderEnabled: true });
      
      // Add multiple announcements
      await accessibilityService.announce({ message: 'Low priority', priority: 'low' });
      await accessibilityService.announce({ message: 'High priority', priority: 'high' });
      await accessibilityService.announce({ message: 'Medium priority', priority: 'medium' });
      
      // Wait for processing
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // High priority should be announced first
      expect(mockAccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith('High priority');
    });

    it('should handle announcement errors gracefully', async () => {
      await accessibilityService.updateSettings({ screenReaderEnabled: true });
      mockAccessibilityInfo.announceForAccessibility.mockImplementation(() => {
        throw new Error('Announcement failed');
      });
      
      // Should not throw
      await expect(accessibilityService.announceMessage('Test message')).resolves.not.toThrow();
    });
  });

  describe('text scaling', () => {
    it('should scale text size based on settings', async () => {
      await accessibilityService.updateSettings({ textSize: 'large' });
      
      const scaledSize = accessibilityService.getScaledSize(16);
      
      expect(scaledSize).toBe(16 * 1.15); // Large multiplier is 1.15
    });

    it('should scale spacing based on settings', async () => {
      await accessibilityService.updateSettings({ textSize: 'extra-large' });
      
      const scaledSpacing = accessibilityService.getScaledSpacing(8);
      
      expect(scaledSpacing).toBe(8 * 1.2); // Extra-large spacing multiplier is 1.2
    });

    it('should handle different text sizes', async () => {
      const testCases = [
        { size: 'small', expectedMultiplier: 0.85 },
        { size: 'medium', expectedMultiplier: 1.0 },
        { size: 'large', expectedMultiplier: 1.15 },
        { size: 'extra-large', expectedMultiplier: 1.3 },
      ];

      for (const testCase of testCases) {
        await accessibilityService.updateSettings({ textSize: testCase.size as any });
        const scaledSize = accessibilityService.getScaledSize(20);
        expect(scaledSize).toBe(20 * testCase.expectedMultiplier);
      }
    });
  });

  describe('touch target sizing', () => {
    it('should return minimum touch target size', () => {
      const touchTarget = accessibilityService.getMinimumTouchTarget();
      
      expect(touchTarget.width).toBeGreaterThanOrEqual(44); // iOS minimum
      expect(touchTarget.height).toBeGreaterThanOrEqual(44);
    });

    it('should return larger touch targets when enabled', async () => {
      await accessibilityService.updateSettings({ largerTouchTargets: true });
      
      const touchTarget = accessibilityService.getMinimumTouchTarget();
      
      expect(touchTarget.width).toBeGreaterThan(44);
      expect(touchTarget.height).toBeGreaterThan(44);
    });
  });

  describe('voice control', () => {
    it('should register voice commands', () => {
      const mockAction = jest.fn();
      
      accessibilityService.registerVoiceCommand('test command', mockAction);
      
      // Voice command registration should not throw
      expect(() => {
        accessibilityService.registerVoiceCommand('another command', mockAction);
      }).not.toThrow();
    });

    it('should unregister voice commands', () => {
      const mockAction = jest.fn();
      
      accessibilityService.registerVoiceCommand('test command', mockAction);
      accessibilityService.unregisterVoiceCommand('test command');
      
      // Should not throw
      expect(() => {
        accessibilityService.unregisterVoiceCommand('nonexistent command');
      }).not.toThrow();
    });
  });

  describe('focus management', () => {
    it('should set accessibility focus', () => {
      const mockElement = { current: {} };
      
      accessibilityService.setAccessibilityFocus(mockElement);
      
      expect(mockAccessibilityInfo.setAccessibilityFocus).toHaveBeenCalledWith(mockElement.current);
    });

    it('should handle null element refs', () => {
      const mockElement = { current: null };
      
      expect(() => {
        accessibilityService.setAccessibilityFocus(mockElement);
      }).not.toThrow();
    });

    it('should announce for accessibility', () => {
      const message = 'Test announcement';
      
      accessibilityService.announceForAccessibility(message);
      
      expect(mockAccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(message);
    });
  });

  describe('accessibility validation', () => {
    it('should validate component with proper accessibility', () => {
      const component = {
        accessibilityLabel: 'Test button',
        accessibilityRole: 'button',
        accessible: true,
        style: { width: 50, height: 50 },
      };

      const result = accessibilityService.validateAccessibility(component);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should identify missing accessibility label', () => {
      const component = {
        accessibilityRole: 'button',
        accessible: true,
      };

      const result = accessibilityService.validateAccessibility(component);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Component missing accessibility label');
    });

    it('should warn about missing accessibility role', () => {
      const component = {
        accessibilityLabel: 'Test button',
        accessible: true,
      };

      const result = accessibilityService.validateAccessibility(component);

      expect(result.warnings).toContain('Component missing accessibility role');
    });

    it('should warn about small touch targets', () => {
      const component = {
        accessibilityLabel: 'Test button',
        accessibilityRole: 'button',
        accessible: true,
        style: { width: 30, height: 30 }, // Too small
      };

      const result = accessibilityService.validateAccessibility(component);

      expect(result.warnings).toContain('Touch target may be too small (minimum 44x44)');
    });

    it('should suggest color contrast verification', () => {
      const component = {
        accessibilityLabel: 'Test button',
        accessibilityRole: 'button',
        accessible: true,
        style: { 
          color: '#333333',
          backgroundColor: '#ffffff',
        },
      };

      const result = accessibilityService.validateAccessibility(component);

      expect(result.suggestions).toContain('Verify color contrast meets WCAG guidelines');
    });

    it('should warn about inaccessible interactive components', () => {
      const component = {
        onPress: jest.fn(),
        accessible: false, // Interactive but not accessible
      };

      const result = accessibilityService.validateAccessibility(component);

      expect(result.warnings).toContain('Interactive component should be accessible');
    });
  });

  describe('system event listeners', () => {
    it('should set up system event listeners', () => {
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

    it('should handle screen reader changes', async () => {
      // Get the callback that was registered
      const screenReaderCallback = mockAccessibilityInfo.addEventListener.mock.calls
        .find(call => call[0] === 'screenReaderChanged')?.[1];

      expect(screenReaderCallback).toBeDefined();

      // Simulate screen reader being enabled
      if (screenReaderCallback) {
        await screenReaderCallback(true);
        
        const settings = await accessibilityService.getSettings();
        expect(settings.screenReaderEnabled).toBe(true);
      }
    });
  });

  describe('cleanup', () => {
    it('should clean up resources on destroy', () => {
      accessibilityService.destroy();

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
});
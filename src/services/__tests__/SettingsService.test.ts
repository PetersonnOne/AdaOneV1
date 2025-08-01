import AsyncStorage from '@react-native-async-storage/async-storage';
import { SettingsService, settingsService } from '../SettingsService';
import { AppSettings, DEFAULT_SETTINGS, resetToDefaults } from '../../types/Settings';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;

describe('SettingsService', () => {
  let service: SettingsService;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Get fresh instance for each test
    service = SettingsService.getInstance();
    
    // Clear any cached settings
    (service as any).currentSettings = null;
    (service as any).listeners = [];
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = SettingsService.getInstance();
      const instance2 = SettingsService.getInstance();
      expect(instance1).toBe(instance2);
    });

    it('should export a singleton instance', () => {
      expect(settingsService).toBeInstanceOf(SettingsService);
      expect(settingsService).toBe(SettingsService.getInstance());
    });
  });

  describe('loadSettings', () => {
    it('should return default settings when no stored data exists', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);
      mockAsyncStorage.setItem.mockResolvedValue();

      const settings = await service.loadSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@gemma_app_settings');
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should load and validate stored settings', async () => {
      const storedSettings = {
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
        timestamp: '2023-01-01T00:00:00.000Z',
      };
      
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(storedSettings));

      const settings = await service.loadSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.getItem).toHaveBeenCalledWith('@gemma_app_settings');
    });

    it('should return defaults when stored settings are invalid', async () => {
      const invalidSettings = {
        settings: {
          inference: { temperature: 2.0 }, // Invalid temperature
        },
        version: '1.0.0',
      };
      
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify(invalidSettings));
      mockAsyncStorage.setItem.mockResolvedValue();

      const settings = await service.loadSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should handle JSON parse errors gracefully', async () => {
      mockAsyncStorage.getItem.mockResolvedValue('invalid json');
      mockAsyncStorage.setItem.mockResolvedValue();

      const settings = await service.loadSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should handle AsyncStorage errors gracefully', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));
      mockAsyncStorage.setItem.mockResolvedValue();

      const settings = await service.loadSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('saveSettings', () => {
    it('should save valid settings', async () => {
      mockAsyncStorage.setItem.mockResolvedValue();

      await service.saveSettings(DEFAULT_SETTINGS);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        '@gemma_app_settings',
        expect.stringContaining('"settings"')
      );
    });

    it('should reject invalid settings', async () => {
      const invalidSettings = {
        ...DEFAULT_SETTINGS,
        inference: {
          ...DEFAULT_SETTINGS.inference,
          temperature: 2.0, // Invalid
        },
      };

      await expect(service.saveSettings(invalidSettings)).rejects.toThrow('Invalid settings');
      expect(mockAsyncStorage.setItem).not.toHaveBeenCalled();
    });

    it('should notify listeners when settings are saved', async () => {
      mockAsyncStorage.setItem.mockResolvedValue();
      
      const listener = jest.fn();
      service.addListener(listener);

      await service.saveSettings(DEFAULT_SETTINGS);

      expect(listener).toHaveBeenCalledWith(DEFAULT_SETTINGS);
    });

    it('should handle AsyncStorage save errors', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Save error'));

      await expect(service.saveSettings(DEFAULT_SETTINGS)).rejects.toThrow('Save error');
    });
  });

  describe('updateSettings', () => {
    it('should update specific settings sections', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify({
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
      }));
      mockAsyncStorage.setItem.mockResolvedValue();

      const updates = {
        ui: {
          ...DEFAULT_SETTINGS.ui,
          theme: 'dark' as const,
        },
      };

      const updatedSettings = await service.updateSettings(updates);

      expect(updatedSettings.ui.theme).toBe('dark');
      expect(updatedSettings.inference).toEqual(DEFAULT_SETTINGS.inference);
    });

    it('should validate updated settings', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify({
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
      }));

      const invalidUpdates: Partial<AppSettings> = {
        inference: {
          ...DEFAULT_SETTINGS.inference,
          temperature: 2.0, // Invalid
        },
      };

      await expect(service.updateSettings(invalidUpdates)).rejects.toThrow();
    });
  });

  describe('getSettings', () => {
    it('should return cached settings if available', async () => {
      // Set cached settings
      (service as any).currentSettings = DEFAULT_SETTINGS;

      const settings = await service.getSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.getItem).not.toHaveBeenCalled();
    });

    it('should load settings if not cached', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(JSON.stringify({
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
      }));

      const settings = await service.getSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.getItem).toHaveBeenCalled();
    });
  });

  describe('resetSettings', () => {
    it('should reset settings to defaults', async () => {
      mockAsyncStorage.setItem.mockResolvedValue();

      const settings = await service.resetSettings();

      expect(settings).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('validateSettings', () => {
    it('should validate correct settings', () => {
      const result = service.validateSettings(DEFAULT_SETTINGS);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect invalid settings', () => {
      const invalidSettings = {
        ...DEFAULT_SETTINGS,
        inference: {
          ...DEFAULT_SETTINGS.inference,
          temperature: 2.0,
        },
      };

      const result = service.validateSettings(invalidSettings);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('exportSettings', () => {
    it('should export settings as JSON string', async () => {
      (service as any).currentSettings = DEFAULT_SETTINGS;

      const exported = await service.exportSettings();
      const parsed = JSON.parse(exported);

      expect(parsed.settings).toEqual(DEFAULT_SETTINGS);
      expect(parsed.version).toBe('1.0.0');
      expect(parsed.exportDate).toBeDefined();
      expect(parsed.appVersion).toBeDefined();
    });

    it('should handle export errors', async () => {
      // Mock getSettings to throw error
      jest.spyOn(service, 'getSettings').mockRejectedValue(new Error('Load error'));

      await expect(service.exportSettings()).rejects.toThrow('Failed to export settings');
    });
  });

  describe('importSettings', () => {
    it('should import valid settings', async () => {
      const exportData = {
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
        exportDate: '2023-01-01T00:00:00.000Z',
      };
      
      mockAsyncStorage.setItem.mockResolvedValue();

      const imported = await service.importSettings(JSON.stringify(exportData));

      expect(imported).toEqual(DEFAULT_SETTINGS);
      expect(mockAsyncStorage.setItem).toHaveBeenCalled();
    });

    it('should reject invalid import data', async () => {
      const invalidData = { notSettings: true };

      await expect(service.importSettings(JSON.stringify(invalidData)))
        .rejects.toThrow('Invalid import data');
    });

    it('should reject invalid JSON', async () => {
      await expect(service.importSettings('invalid json'))
        .rejects.toThrow();
    });

    it('should reject invalid settings in import data', async () => {
      const invalidExportData = {
        settings: {
          ...DEFAULT_SETTINGS,
          inference: {
            ...DEFAULT_SETTINGS.inference,
            temperature: 2.0,
          },
        },
        version: '1.0.0',
      };

      await expect(service.importSettings(JSON.stringify(invalidExportData)))
        .rejects.toThrow('Invalid imported settings');
    });
  });

  describe('listeners', () => {
    it('should add and remove listeners', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      const unsubscribe1 = service.addListener(listener1);
      const unsubscribe2 = service.addListener(listener2);

      expect((service as any).listeners).toHaveLength(2);

      unsubscribe1();
      expect((service as any).listeners).toHaveLength(1);
      expect((service as any).listeners[0]).toBe(listener2);

      unsubscribe2();
      expect((service as any).listeners).toHaveLength(0);
    });

    it('should handle listener errors gracefully', async () => {
      const errorListener = jest.fn().mockImplementation(() => {
        throw new Error('Listener error');
      });
      const normalListener = jest.fn();

      service.addListener(errorListener);
      service.addListener(normalListener);

      mockAsyncStorage.setItem.mockResolvedValue();

      // Should not throw despite listener error
      await expect(service.saveSettings(DEFAULT_SETTINGS)).resolves.not.toThrow();
      
      expect(errorListener).toHaveBeenCalled();
      expect(normalListener).toHaveBeenCalled();
    });
  });

  describe('clearSettings', () => {
    it('should clear stored settings', async () => {
      mockAsyncStorage.removeItem.mockResolvedValue();

      await service.clearSettings();

      expect(mockAsyncStorage.removeItem).toHaveBeenCalledWith('@gemma_app_settings');
      expect((service as any).currentSettings).toBeNull();
    });

    it('should handle clear errors', async () => {
      mockAsyncStorage.removeItem.mockRejectedValue(new Error('Clear error'));

      await expect(service.clearSettings()).rejects.toThrow('Clear error');
    });
  });

  describe('getStorageInfo', () => {
    it('should return info when settings exist', async () => {
      const storedData = {
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
        timestamp: '2023-01-01T00:00:00.000Z',
      };
      
      const jsonString = JSON.stringify(storedData);
      mockAsyncStorage.getItem.mockResolvedValue(jsonString);

      const info = await service.getStorageInfo();

      expect(info.hasStoredSettings).toBe(true);
      expect(info.version).toBe('1.0.0');
      expect(info.timestamp).toBe('2023-01-01T00:00:00.000Z');
      expect(info.size).toBe(jsonString.length);
    });

    it('should return info when no settings exist', async () => {
      mockAsyncStorage.getItem.mockResolvedValue(null);

      const info = await service.getStorageInfo();

      expect(info.hasStoredSettings).toBe(false);
      expect(info.size).toBe(0);
      expect(info.version).toBeUndefined();
      expect(info.timestamp).toBeUndefined();
    });

    it('should handle storage info errors', async () => {
      mockAsyncStorage.getItem.mockRejectedValue(new Error('Info error'));

      const info = await service.getStorageInfo();

      expect(info.hasStoredSettings).toBe(false);
      expect(info.size).toBe(0);
    });
  });

  describe('migrateSettings', () => {
    it('should return data unchanged if version matches', async () => {
      const data = {
        settings: DEFAULT_SETTINGS,
        version: '1.0.0',
        timestamp: '2023-01-01T00:00:00.000Z',
      };

      const migrated = await (service as any).migrateSettings(data);

      expect(migrated).toEqual(data);
    });

    it('should migrate data without version info', async () => {
      const oldData = DEFAULT_SETTINGS;

      const migrated = await (service as any).migrateSettings(oldData);

      expect(migrated.settings).toEqual(DEFAULT_SETTINGS);
      expect(migrated.version).toBe('1.0.0');
      expect(migrated.timestamp).toBeDefined();
    });

    it('should merge with defaults for incomplete data', async () => {
      const incompleteData = {
        inference: {
          temperature: 0.8,
        },
      };

      const migrated = await (service as any).migrateSettings(incompleteData);

      expect(migrated.settings.inference.temperature).toBe(0.8);
      expect(migrated.settings.inference.topP).toBe(DEFAULT_SETTINGS.inference.topP);
      expect(migrated.settings.ui).toEqual(DEFAULT_SETTINGS.ui);
    });
  });
});
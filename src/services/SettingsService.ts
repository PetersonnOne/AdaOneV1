import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  AppSettings, 
  DEFAULT_SETTINGS, 
  ValidationResult,
  validateAppSettings,
  mergeSettings,
  resetToDefaults
} from '../types/Settings';

/**
 * SettingsService handles all settings persistence, validation, and management
 * Provides centralized configuration management for the application
 */
export class SettingsService {
  private static instance: SettingsService;
  private readonly SETTINGS_KEY = '@gemma_app_settings';
  private readonly SETTINGS_VERSION = '1.0.0';
  private currentSettings: AppSettings | null = null;
  private listeners: Array<(settings: AppSettings) => void> = [];

  private constructor() {}

  /**
   * Get singleton instance of SettingsService
   */
  public static getInstance(): SettingsService {
    if (!SettingsService.instance) {
      SettingsService.instance = new SettingsService();
    }
    return SettingsService.instance;
  }

  /**
   * Load settings from storage with migration and validation
   */
  public async loadSettings(): Promise<AppSettings> {
    try {
      const storedData = await AsyncStorage.getItem(this.SETTINGS_KEY);
      
      if (!storedData) {
        // No stored settings, return defaults
        this.currentSettings = resetToDefaults();
        await this.saveSettings(this.currentSettings);
        return this.currentSettings;
      }

      const parsedData = JSON.parse(storedData);
      
      // Check if migration is needed
      const migratedSettings = await this.migrateSettings(parsedData);
      
      // Validate settings
      const validation = validateAppSettings(migratedSettings.settings || migratedSettings);
      
      if (!validation.isValid) {
        console.warn('Invalid settings found, using defaults:', validation.errors);
        this.currentSettings = resetToDefaults();
        await this.saveSettings(this.currentSettings);
        return this.currentSettings;
      }

      this.currentSettings = migratedSettings.settings || migratedSettings;
      
      // Log warnings if any
      if (validation.warnings.length > 0) {
        console.warn('Settings validation warnings:', validation.warnings);
      }

      return this.currentSettings!;
    } catch (error) {
      console.error('Failed to load settings:', error);
      this.currentSettings = resetToDefaults();
      await this.saveSettings(this.currentSettings);
      return this.currentSettings;
    }
  }

  /**
   * Save settings to storage with validation
   */
  public async saveSettings(settings: AppSettings): Promise<void> {
    try {
      // Validate settings before saving
      const validation = validateAppSettings(settings);
      
      if (!validation.isValid) {
        throw new Error(`Invalid settings: ${validation.errors.join(', ')}`);
      }

      const dataToStore = {
        settings,
        version: this.SETTINGS_VERSION,
        timestamp: new Date().toISOString(),
      };

      await AsyncStorage.setItem(this.SETTINGS_KEY, JSON.stringify(dataToStore));
      this.currentSettings = settings;
      
      // Notify listeners
      this.notifyListeners(settings);
      
      // Log warnings if any
      if (validation.warnings.length > 0) {
        console.warn('Settings saved with warnings:', validation.warnings);
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    }
  }

  /**
   * Update specific settings section
   */
  public async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    const currentSettings = this.currentSettings || await this.loadSettings();
    const newSettings = mergeSettings(currentSettings, updates);
    
    await this.saveSettings(newSettings);
    return newSettings;
  }

  /**
   * Get current settings (cached or load from storage)
   */
  public async getSettings(): Promise<AppSettings> {
    if (this.currentSettings !== null) {
      return this.currentSettings;
    }
    return await this.loadSettings();
  }

  /**
   * Reset settings to defaults
   */
  public async resetSettings(): Promise<AppSettings> {
    const defaultSettings = resetToDefaults();
    await this.saveSettings(defaultSettings);
    return defaultSettings;
  }

  /**
   * Validate settings without saving
   */
  public validateSettings(settings: AppSettings): ValidationResult {
    return validateAppSettings(settings);
  }

  /**
   * Export settings for backup
   */
  public async exportSettings(): Promise<string> {
    try {
      const settings = await this.getSettings();
      const exportData = {
        settings,
        version: this.SETTINGS_VERSION,
        exportDate: new Date().toISOString(),
        appVersion: '1.0.0', // This would come from app config
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Failed to export settings:', error);
      throw new Error('Failed to export settings');
    }
  }

  /**
   * Import settings from backup
   */
  public async importSettings(importData: string): Promise<AppSettings> {
    try {
      const parsedData = JSON.parse(importData);
      
      if (!parsedData.settings) {
        throw new Error('Invalid import data: missing settings');
      }

      // Validate imported settings
      const validation = validateAppSettings(parsedData.settings);
      
      if (!validation.isValid) {
        throw new Error(`Invalid imported settings: ${validation.errors.join(', ')}`);
      }

      // Migrate if necessary
      const migratedSettings = await this.migrateSettings(parsedData);
      const settingsToImport = migratedSettings.settings || migratedSettings;

      await this.saveSettings(settingsToImport);
      return settingsToImport;
    } catch (error) {
      console.error('Failed to import settings:', error);
      throw error;
    }
  }

  /**
   * Add settings change listener
   */
  public addListener(listener: (settings: AppSettings) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Clear all stored settings (for testing or reset)
   */
  public async clearSettings(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.SETTINGS_KEY);
      this.currentSettings = null;
    } catch (error) {
      console.error('Failed to clear settings:', error);
      throw error;
    }
  }

  /**
   * Get settings storage info
   */
  public async getStorageInfo(): Promise<{
    hasStoredSettings: boolean;
    version?: string;
    timestamp?: string;
    size: number;
  }> {
    try {
      const storedData = await AsyncStorage.getItem(this.SETTINGS_KEY);
      
      if (!storedData) {
        return {
          hasStoredSettings: false,
          size: 0,
        };
      }

      const parsedData = JSON.parse(storedData);
      
      return {
        hasStoredSettings: true,
        version: parsedData.version,
        timestamp: parsedData.timestamp,
        size: storedData.length,
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return {
        hasStoredSettings: false,
        size: 0,
      };
    }
  }

  /**
   * Migrate settings from older versions
   */
  private async migrateSettings(data: any): Promise<any> {
    // If data already has version info, check if migration is needed
    if (data.version) {
      if (data.version === this.SETTINGS_VERSION) {
        return data;
      }
      
      // Handle version-specific migrations here
      console.log(`Migrating settings from version ${data.version} to ${this.SETTINGS_VERSION}`);
    }

    // For now, assume data is in the correct format
    // In a real app, you'd handle specific migration logic here
    let migratedSettings = data.settings || data;

    // Ensure all required fields exist by merging with defaults
    migratedSettings = mergeSettings(DEFAULT_SETTINGS, migratedSettings);

    return {
      settings: migratedSettings,
      version: this.SETTINGS_VERSION,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Notify all listeners of settings changes
   */
  private notifyListeners(settings: AppSettings): void {
    this.listeners.forEach(listener => {
      try {
        listener(settings);
      } catch (error) {
        console.error('Error in settings listener:', error);
      }
    });
  }
}

// Export singleton instance
export const settingsService = SettingsService.getInstance();
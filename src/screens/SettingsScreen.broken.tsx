import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppSettings, InferenceOptions } from '../types';
import { theme } from '../styles/theme';
import { storageService } from '../services/StorageService';
import { performanceService } from '../services/PerformanceService';

export interface SettingsScreenProps {
  navigation?: any;
  route?: any;
  showBackButton?: boolean;
  testID?: string;
}

interface SettingsSection {
  id: string;
  title: string;
  icon: string;
  items: SettingsItem[];
}

interface SettingsItem {
  id: string;
  type: 'switch' | 'slider' | 'select' | 'input' | 'button' | 'info';
  title: string;
  description?: string;
  value?: any;
  options?: { label: string; value: any }[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onPress?: () => void;
  onChange?: (value: any) => void;
  validation?: (value: any) => boolean;
  disabled?: boolean;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  navigation,
  route,
  showBackButton = true,
  testID,
}) => {
  const [settings, setSettings] = useState<AppSettings>({
    inference: {
      temperature: 0.7,
      topP: 0.9,
      topK: 40,
      maxTokens: 256,
      defaultModel: 'gemma-2b',
      contextWindow: 10,
    },
    ui: {
      theme: 'auto',
      fontSize: 'medium',
      animations: true,
      soundEffects: false,
      hapticFeedback: true,
    },
    accessibility: {
      screenReader: false,
      highContrast: false,
      largeText: false,
      voiceControl: false,
      reducedMotion: false,
      colorBlindFriendly: false,
    },
    performance: {
      batteryOptimization: true,
      memoryOptimization: true,
      backgroundProcessing: true,
      performanceMonitoring: true,
      autoOptimization: true,
      lowPowerMode: false,
    },
    privacy: {
      dataCollection: false,
      crashReporting: true,
      analyticsEnabled: false,
      conversationBackup: true,
      autoDeleteOldConversations: false,
      retentionDays: 30,
    },
    backgroundProcessing: {
      enabled: true,
      notificationsEnabled: true,
      batteryThreshold: 20,
      wifiOnly: false,
      maxProcessingTime: 10,
    },
  });

  const [isLoading, setIsLoading] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [screenData, setScreenData] = useState(Dimensions.get('window'));

  // Handle screen dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData(window);
    });

    return () => subscription?.remove();
  }, []);

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  // Handle back navigation with unsaved changes
  useEffect(() => {
    if (!navigation) return;

    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (!hasUnsavedChanges) return;

      e.preventDefault();

      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. Do you want to save them before leaving?',
        [
          { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(e.data.action) },
          { text: 'Cancel', style: 'cancel' },
          { text: 'Save', onPress: () => saveSettings().then(() => navigation.dispatch(e.data.action)) },
        ]
      );
    });

    return unsubscribe;
  }, [navigation, hasUnsavedChanges]);

  // Load settings from storage
  const loadSettings = useCallback(async () => {
    try {
      setIsLoading(true);
      const savedSettings = await storageService.loadSettings();
      if (savedSettings) {
        setSettings(savedSettings);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      Alert.alert('Error', 'Failed to load settings. Using default values.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save settings to storage
  const saveSettings = useCallback(async () => {
    try {
      await storageService.saveSettings(settings);
      setHasUnsavedChanges(false);
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      Alert.alert('Error', 'Failed to save settings. Please try again.');
    }
  }, [settings]);

  // Update setting value
  const updateSetting = useCallback((path: string, value: any) => {
    setSettings(prev => {
      const keys = path.split('.');
      const newSettings = { ...prev };
      let current: any = newSettings;

      for (let i = 0; i < keys.length - 1; i++) {
        current[keys[i]] = { ...current[keys[i]] };
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]] = value;
      return newSettings;
    });
    setHasUnsavedChanges(true);
  }, []);

  // Reset settings to defaults
  const resetSettings = useCallback(() => {
    const defaultSettings: AppSettings = {
      inference: {
        temperature: 0.7,
        topP: 0.9,
        topK: 40,
        maxTokens: 256,
        defaultModel: 'gemma-2b',
        contextWindow: 10,
      },
      ui: {
        theme: 'auto',
        fontSize: 'medium',
        animations: true,
        soundEffects: false,
        hapticFeedback: true,
      },
      accessibility: {
        screenReader: false,
        highContrast: false,
        largeText: false,
        voiceControl: false,
        reducedMotion: false,
        colorBlindFriendly: false,
      },
      performance: {
        batteryOptimization: true,
        memoryOptimization: true,
        backgroundProcessing: true,
        performanceMonitoring: true,
        autoOptimization: true,
        lowPowerMode: false,
      },
      privacy: {
        dataCollection: false,
        crashReporting: true,
        analyticsEnabled: false,
        conversationBackup: true,
        autoDeleteOldConversations: false,
        retentionDays: 30,
      },
      backgroundProcessing: {
        enabled: true,
        notificationsEnabled: true,
        batteryThreshold: 20,
        wifiOnly: false,
        maxProcessingTime: 10,
      },
    };

    setSettings(defaultSettings);
    setHasUnsavedChanges(true);
    setShowResetModal(false);
    Alert.alert('Success', 'Settings have been reset to defaults');
  }, []);

  // Export settings
  const exportSettings = useCallback(async () => {
    try {
      const exportData = {
        settings,
        timestamp: new Date().toISOString(),
        version: '1.0.0',
      };

      const jsonData = JSON.stringify(exportData, null, 2);
      
      // In a real app, this would save to file or share
      console.log('Settings exported:', jsonData);
      Alert.alert('Export Complete', 'Settings have been exported (check console)');
      setShowExportModal(false);

    } catch (error) {
      console.error('Failed to export settings:', error);
      Alert.alert('Export Failed', 'Failed to export settings');
    }
  }, [settings]);

  // Import settings
  const importSettings = useCallback(() => {
    Alert.alert(
      'Import Settings',
      'This feature would allow you to import settings from a file. For now, this is a placeholder.',
      [{ text: 'OK' }]
    );
  }, []);

  // Simple slider component (since Slider is not in React Native core)
  const SimpleSlider: React.FC<{
    value: number;
    minimumValue: number;
    maximumValue: number;
    step: number;
    onValueChange: (value: number) => void;
    style?: any;
    disabled?: boolean;
  }> = ({ value, minimumValue, maximumValue, step, onValueChange, style, disabled }) => {
    const percentage = ((value - minimumValue) / (maximumValue - minimumValue)) * 100;
    
    return (
      <View style={[sliderStyles.container, style]}>
        <View style={sliderStyles.track}>
          <View style={[sliderStyles.fill, { width: `${percentage}%` }]} />
          <TouchableOpacity
            style={[sliderStyles.thumb, { left: `${percentage}%` }]}
            disabled={disabled}
            onPress={() => {
              // Simple implementation - in a real app you'd handle touch gestures
              const newValue = Math.min(maximumValue, value + step);
              onValueChange(newValue);
            }}
          />
        </View>
      </View>
    );
  };

  // Validate inference parameter
  const validateInferenceParam = useCallback((param: string, value: number): boolean => {
    switch (param) {
      case 'temperature':
        return value >= 0.1 && value <= 1.0;
      case 'topP':
        return value >= 0.1 && value <= 1.0;
      case 'topK':
        return value >= 1 && value <= 100;
      case 'maxTokens':
        return value >= 1 && value <= 512;
      default:
        return true;
    }
  }, []);

  // Get settings sections configuration
  const getSettingsSections = useCallback((): SettingsSection[] => [
    {
      id: 'appearance',
      title: 'Appearance',
      icon: '🎨',
      items: [
        {
          id: 'theme',
          type: 'select',
          title: 'Theme',
          description: 'Choose your preferred color scheme',
          value: settings.ui.theme,
          options: [
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
            { label: 'Auto', value: 'auto' },
          ],
          onChange: (value) => updateSetting('ui.theme', value),
        },
        {
          id: 'fontSize',
          type: 'select',
          title: 'Font Size',
          description: 'Adjust text size for better readability',
          value: settings.ui.fontSize,
          options: [
            { label: 'Small', value: 'small' },
            { label: 'Medium', value: 'medium' },
            { label: 'Large', value: 'large' },
            { label: 'Extra Large', value: 'extra-large' },
          ],
          onChange: (value) => updateSetting('ui.fontSize', value),
        },
        {
          id: 'highContrast',
          type: 'switch',
          title: 'High Contrast',
          description: 'Increase contrast for better visibility',
          value: settings.accessibility.highContrast,
          onChange: (value) => updateSetting('accessibility.highContrast', value),
        },
        {
          id: 'reduceMotion',
          type: 'switch',
          title: 'Reduce Motion',
          description: 'Minimize animations and transitions',
          value: settings.accessibility.reducedMotion,
          onChange: (value) => updateSetting('accessibility.reducedMotion', value),
        },
      ],
    },
    {
      id: 'inference',
      title: 'AI Model Settings',
      icon: '🧠',
      items: [
        {
          id: 'temperature',
          type: 'slider',
          title: 'Temperature',
          description: 'Controls randomness in responses (0.1-1.0)',
          value: settings.inference.temperature,
          min: 0.1,
          max: 1.0,
          step: 0.1,
          unit: '',
          onChange: (value) => {
            if (validateInferenceParam('temperature', value)) {
              updateSetting('inference.temperature', value);
            }
          },
          validation: (value) => validateInferenceParam('temperature', value),
        },
        {
          id: 'topP',
          type: 'slider',
          title: 'Top P',
          description: 'Nucleus sampling parameter (0.1-1.0)',
          value: settings.inference.topP,
          min: 0.1,
          max: 1.0,
          step: 0.1,
          unit: '',
          onChange: (value) => {
            if (validateInferenceParam('topP', value)) {
              updateSetting('inference.topP', value);
            }
          },
          validation: (value) => validateInferenceParam('topP', value),
        },
        {
          id: 'topK',
          type: 'slider',
          title: 'Top K',
          description: 'Limits vocabulary for each prediction (1-100)',
          value: settings.inference.topK,
          min: 1,
          max: 100,
          step: 1,
          unit: '',
          onChange: (value) => {
            if (validateInferenceParam('topK', value)) {
              updateSetting('inference.topK', value);
            }
          },
          validation: (value) => validateInferenceParam('topK', value),
        },
        {
          id: 'maxTokens',
          type: 'slider',
          title: 'Max Tokens',
          description: 'Maximum response length (1-512)',
          value: settings.inference.maxTokens,
          min: 1,
          max: 512,
          step: 1,
          unit: ' tokens',
          onChange: (value) => {
            if (validateInferenceParam('maxTokens', value)) {
              updateSetting('inference.maxTokens', value);
            }
          },
          validation: (value) => validateInferenceParam('maxTokens', value),
        },
      ],
    },
    {
      id: 'behavior',
      title: 'App Behavior',
      icon: '⚙️',
      items: [
        {
          id: 'backgroundProcessing',
          type: 'switch',
          title: 'Background Processing',
          description: 'Continue generating responses when app is in background',
          value: settings.backgroundProcessing.enabled,
          onChange: (value) => updateSetting('backgroundProcessing.enabled', value),
        },
        {
          id: 'notifications',
          type: 'switch',
          title: 'Notifications',
          description: 'Show notifications for completed responses',
          value: settings.backgroundProcessing.notificationsEnabled,
          onChange: (value) => updateSetting('backgroundProcessing.notificationsEnabled', value),
        },
        {
          id: 'autoSave',
          type: 'switch',
          title: 'Auto Save',
          description: 'Automatically save conversations',
          value: settings.privacy.conversationBackup,
          onChange: (value) => updateSetting('privacy.conversationBackup', value),
        },
      ],
    },
    {
      id: 'data',
      title: 'Data & Privacy',
      icon: '🔒',
      items: [
        {
          id: 'dataExport',
          type: 'switch',
          title: 'Allow Data Export',
          description: 'Enable conversation and settings export',
          value: !settings.privacy.dataCollection,
          onChange: (value) => updateSetting('privacy.dataCollection', !value),
        },
        {
          id: 'exportSettings',
          type: 'button',
          title: 'Export Settings',
          description: 'Export your current settings to a file',
          onPress: () => setShowExportModal(true),
          disabled: settings.privacy.dataCollection,
        },
        {
          id: 'importSettings',
          type: 'button',
          title: 'Import Settings',
          description: 'Import settings from a file',
          onPress: importSettings,
        },
        {
          id: 'clearData',
          type: 'button',
          title: 'Clear All Data',
          description: 'Delete all conversations and reset app',
          onPress: () => {
            Alert.alert(
              'Clear All Data',
              'This will delete all conversations and reset the app. This action cannot be undone.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: () => console.log('Clear all data') },
              ]
            );
          },
        },
      ],
    },
    {
      id: 'about',
      title: 'About',
      icon: 'ℹ️',
      items: [
        {
          id: 'version',
          type: 'info',
          title: 'App Version',
          value: '1.0.0',
        },
        {
          id: 'build',
          type: 'info',
          title: 'Build Number',
          value: '100',
        },
        {
          id: 'platform',
          type: 'info',
          title: 'Platform',
          value: Platform.OS === 'ios' ? 'iOS' : 'Android',
        },
        {
          id: 'resetSettings',
          type: 'button',
          title: 'Reset to Defaults',
          description: 'Reset all settings to their default values',
          onPress: () => setShowResetModal(true),
        },
      ],
    },
  ], [settings, updateSetting, validateInferenceParam]);

  // Render setting item based on type
  const renderSettingItem = useCallback((item: SettingsItem, sectionId: string) => {
    const itemKey = `${sectionId}-${item.id}`;

    switch (item.type) {
      case 'switch':
        return (
          <View key={itemKey} style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>{item.title}</Text>
              {item.description && (
                <Text style={styles.settingDescription}>{item.description}</Text>
              )}
            </View>
            <Switch
              value={item.value}
              onValueChange={item.onChange}
              trackColor={{ false: theme.colors.background.tertiary, true: theme.colors.primary + '40' }}
              thumbColor={item.value ? theme.colors.primary : theme.colors.text.tertiary}
              disabled={item.disabled}
              testID={`${testID}-${itemKey}-switch`}
            />
          </View>
        );

      case 'slider':
        return (
          <View key={itemKey} style={styles.settingItem}>
            <View style={styles.settingContent}>
              <View style={styles.sliderHeader}>
                <Text style={styles.settingTitle}>{item.title}</Text>
                <Text style={styles.sliderValue}>
                  {typeof item.value === 'number' ? item.value.toFixed(item.step && item.step < 1 ? 1 : 0) : item.value}
                  {item.unit}
                </Text>
              </View>
              {item.description && (
                <Text style={styles.settingDescription}>{item.description}</Text>
              )}
              <SimpleSlider
                style={styles.slider}
                value={item.value}
                minimumValue={item.min || 0}
                maximumValue={item.max || 100}
                step={item.step || 1}
                onValueChange={item.onChange || (() => {})}
                disabled={item.disabled}
              />
            </View>
          </View>
        );

      case 'select':
        return (
          <View key={itemKey} style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>{item.title}</Text>
              {item.description && (
                <Text style={styles.settingDescription}>{item.description}</Text>
              )}
              <View style={styles.selectContainer}>
                {item.options?.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.selectOption,
                      item.value === option.value && styles.selectedOption,
                    ]}
                    onPress={() => item.onChange?.(option.value)}
                    disabled={item.disabled}
                    testID={`${testID}-${itemKey}-option-${option.value}`}
                  >
                    <Text style={[
                      styles.selectOptionText,
                      item.value === option.value && styles.selectedOptionText,
                    ]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        );

      case 'button':
        return (
          <TouchableOpacity
            key={itemKey}
            style={[styles.settingItem, styles.buttonItem, item.disabled && styles.disabledItem]}
            onPress={item.onPress}
            disabled={item.disabled}
            testID={`${testID}-${itemKey}-button`}
          >
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, item.disabled && styles.disabledText]}>
                {item.title}
              </Text>
              {item.description && (
                <Text style={[styles.settingDescription, item.disabled && styles.disabledText]}>
                  {item.description}
                </Text>
              )}
            </View>
            <Text style={[styles.buttonArrow, item.disabled && styles.disabledText]}>›</Text>
          </TouchableOpacity>
        );

      case 'info':
        return (
          <View key={itemKey} style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>{item.title}</Text>
            </View>
            <Text style={styles.infoValue}>{item.value}</Text>
          </View>
        );

      default:
        return null;
    }
  }, [testID]);

  // Render settings section
  const renderSection = useCallback((section: SettingsSection) => (
    <View key={section.id} style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionIcon}>{section.icon}</Text>
        <Text style={styles.sectionTitle}>{section.title}</Text>
      </View>
      <View style={styles.sectionContent}>
        {section.items.map((item) => renderSettingItem(item, section.id))}
      </View>
    </View>
  ), [renderSettingItem]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} testID={testID}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} testID={testID}>
      {/* Header */}
      <View style={styles.header}>
        {showBackButton && navigation && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            testID={`${testID}-back-button`}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Settings</Text>
        <TouchableOpacity
          style={[styles.saveButton, !hasUnsavedChanges && styles.disabledSaveButton]}
          onPress={saveSettings}
          disabled={!hasUnsavedChanges}
          testID={`${testID}-save-button`}
        >
          <Text style={[styles.saveButtonText, !hasUnsavedChanges && styles.disabledSaveButtonText]}>
            Save
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        testID={`${testID}-scroll-view`}
      >
        {getSettingsSections().map(renderSection)}
      </ScrollView>

      {/* Reset Confirmation Modal */}
      <Modal
        visible={showResetModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset Settings</Text>
            <Text style={styles.modalMessage}>
              Are you sure you want to reset all settings to their default values? This action cannot be undone.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowResetModal(false)}
                testID={`${testID}-reset-cancel`}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={resetSettings}
                testID={`${testID}-reset-confirm`}
              >
                <Text style={styles.confirmButtonText}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Export Confirmation Modal */}
      <Modal
        visible={showExportModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Export Settings</Text>
            <Text style={styles.modalMessage}>
              Export your current settings to a file. This will include all your preferences and AI model parameters.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowExportModal(false)}
                testID={`${testID}-export-cancel`}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.confirmButton]}
                onPress={exportSettings}
                testID={`${testID}-export-confirm`}
              >
                <Text style={styles.confirmButtonText}>Export</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    fontSize: theme.typography.sizes.md,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
    ...theme.shadows.sm,
  },

  backButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.background.tertiary,
  },

  backButtonText: {
    fontSize: theme.typography.sizes.lg,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.bold,
  },

  headerTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    flex: 1,
    textAlign: 'center',
  },

  saveButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },

  disabledSaveButton: {
    backgroundColor: theme.colors.background.tertiary,
  },

  saveButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  disabledSaveButtonText: {
    color: theme.colors.text.tertiary,
  },

  content: {
    flex: 1,
    padding: theme.spacing.md,
  },

  // Section styles
  section: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    ...theme.shadows.sm,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background.tertiary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  sectionIcon: {
    fontSize: theme.typography.sizes.md,
    marginRight: theme.spacing.sm,
  },

  sectionTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },

  sectionContent: {
    backgroundColor: theme.colors.background.secondary,
  },

  // Setting item styles
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  buttonItem: {
    backgroundColor: theme.colors.background.secondary,
  },

  disabledItem: {
    opacity: 0.5,
  },

  settingContent: {
    flex: 1,
    marginRight: theme.spacing.md,
  },

  settingTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs / 2,
  },

  settingDescription: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.sm * 1.4,
  },

  disabledText: {
    color: theme.colors.text.tertiary,
  },

  // Slider styles
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs / 2,
  },

  sliderValue: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.primary,
  },

  slider: {
    width: '100%',
    height: 40,
    marginTop: theme.spacing.sm,
  },

  // Select styles
  selectContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },

  selectOption: {
    backgroundColor: theme.colors.background.primary,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },

  selectedOption: {
    backgroundColor: theme.colors.primary + '20',
    borderColor: theme.colors.primary,
  },

  selectOptionText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  selectedOptionText: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },

  // Button styles
  buttonArrow: {
    fontSize: theme.typography.sizes.lg,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.weights.bold,
  },

  // Info styles
  infoValue: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },

  modalContent: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.lg,
    width: '100%',
    maxWidth: 400,
    ...theme.shadows.lg,
  },

  modalTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },

  modalMessage: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: theme.typography.sizes.sm * 1.4,
    marginBottom: theme.spacing.lg,
  },

  modalButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },

  modalButton: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },

  cancelButton: {
    backgroundColor: theme.colors.background.tertiary,
  },

  confirmButton: {
    backgroundColor: theme.colors.primary,
  },

  cancelButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
  },

  confirmButtonText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.inverse,
  },
});

const sliderStyles = StyleSheet.create({
  container: {
    width: '100%',
    height: 40,
    justifyContent: 'center',
  },

  track: {
    height: 4,
    backgroundColor: theme.colors.background.tertiary,
    borderRadius: 2,
    position: 'relative',
  },

  fill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
    position: 'absolute',
    left: 0,
    top: 0,
  },

  thumb: {
    width: 20,
    height: 20,
    backgroundColor: theme.colors.primary,
    borderRadius: 10,
    position: 'absolute',
    top: -8,
    marginLeft: -10,
    ...theme.shadows.sm,
  },
                </Text>
              </View>
            </View>
          </View>
        );

      case 'button':
        return (
          <TouchableOpacity
            key={itemKey}
            style={[styles.settingItem, item.disabled && styles.settingItemDisabled]}
            onPress={item.onPress}
            disabled={item.disabled}
            testID={`${testID}-${itemKey}-button`}
          >
            <View style={styles.settingContent}>
              <Text style={[styles.settingTitle, item.disabled && styles.settingTitleDisabled]}>
                {item.title}
              </Text>
              {item.description && (
                <Text style={[styles.settingDescription, item.disabled && styles.settingDescriptionDisabled]}>
                  {item.description}
                </Text>
              )}
            </View>
            <Text style={styles.settingArrow}>›</Text>
          </TouchableOpacity>
        );

      case 'info':
        return (
          <View key={itemKey} style={styles.settingItem}>
            <View style={styles.settingContent}>
              <Text style={styles.settingTitle}>{item.title}</Text>
            </View>
            <Text style={styles.settingValue}>{item.value}</Text>
          </View>
        );

      default:
        return null;
    }
  }, [testID]);

  return (
    <SafeAreaView style={styles.container} testID={testID}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {settingSections.map((section) => (
          <View key={section.id} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionIcon}>{section.icon}</Text>
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
            <View style={styles.sectionContent}>
              {section.items.map((item) => renderSettingItem(item, section.id))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Export Modal */}
      <Modal
        visible={showExportModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Export Settings</Text>
            <Text style={styles.modalDescription}>
              Your settings will be exported as a JSON file that you can import later.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setShowExportModal(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={exportSettings}
              >
                <Text style={styles.modalButtonTextPrimary}>Export</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reset Modal */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Reset Settings</Text>
            <Text style={styles.modalDescription}>
              This will reset all settings to their default values. This action cannot be undone.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary]}
                onPress={() => setShowResetModal(false)}
              >
                <Text style={styles.modalButtonTextSecondary}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary]}
                onPress={resetSettings}
              >
                <Text style={styles.modalButtonTextPrimary}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export { SettingsScreen };
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { useAccessibility } from '../hooks/useAccessibility';
import { AccessibleButton, AccessibleTextInput } from '../components';
import { colors, spacing, typography } from '../styles';
import { 
  createAccessibleTextStyle, 
  createAccessibleViewStyle,
  getTextColor,
  getBackgroundColor 
} from '../styles/accessibility';

interface SettingsSectionProps {
  title: string;
  children: React.ReactNode;
  isHighContrast?: boolean;
  textSize?: string;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ 
  title, 
  children, 
  isHighContrast = false,
  textSize = 'medium' 
}) => (
  <View style={[
    styles.section,
    createAccessibleViewStyle(styles.section, { 
      highContrast: isHighContrast,
      spacing: textSize as any 
    })
  ]}>
    <Text 
      style={[
        styles.sectionTitle,
        createAccessibleTextStyle(styles.sectionTitle, {
          textSize: textSize as any,
          highContrast: isHighContrast
        })
      ]}
      accessible={true}
      accessibilityRole="header"
    >
      {title}
    </Text>
    {children}
  </View>
);

interface SettingRowProps {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  isHighContrast?: boolean;
  textSize?: string;
}

const SettingRow: React.FC<SettingRowProps> = ({
  label,
  description,
  value,
  onValueChange,
  disabled = false,
  isHighContrast = false,
  textSize = 'medium'
}) => (
  <View 
    style={[
      styles.settingRow,
      createAccessibleViewStyle(styles.settingRow, {
        highContrast: isHighContrast,
        spacing: textSize as any
      })
    ]}
    accessible={true}
    accessibilityRole="switch"
    accessibilityLabel={label}
    accessibilityHint={description}
    accessibilityState={{ checked: value, disabled }}
  >
    <View style={styles.settingContent}>
      <Text 
        style={[
          styles.settingLabel,
          createAccessibleTextStyle(styles.settingLabel, {
            textSize: textSize as any,
            highContrast: isHighContrast
          }),
          disabled && styles.disabledText
        ]}
        accessible={false}
      >
        {label}
      </Text>
      {description && (
        <Text 
          style={[
            styles.settingDescription,
            createAccessibleTextStyle(styles.settingDescription, {
              textSize: textSize as any,
              highContrast: isHighContrast
            }),
            disabled && styles.disabledText
          ]}
          accessible={false}
        >
          {description}
        </Text>
      )}
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{
        false: isHighContrast ? '#666666' : colors.border,
        true: isHighContrast ? '#00ff00' : colors.primary,
      }}
      thumbColor={value ? (isHighContrast ? '#ffffff' : colors.white) : '#f4f3f4'}
      accessible={false} // Parent handles accessibility
    />
  </View>
);

interface TextSizePickerProps {
  value: string;
  onValueChange: (value: string) => void;
  isHighContrast?: boolean;
  textSize?: string;
}

const TextSizePicker: React.FC<TextSizePickerProps> = ({
  value,
  onValueChange,
  isHighContrast = false,
  textSize = 'medium'
}) => {
  const options = [
    { value: 'small', label: 'Small', preview: 'Aa' },
    { value: 'medium', label: 'Medium', preview: 'Aa' },
    { value: 'large', label: 'Large', preview: 'Aa' },
    { value: 'extra-large', label: 'Extra Large', preview: 'Aa' },
  ];

  return (
    <View style={styles.textSizePicker}>
      <Text 
        style={[
          styles.settingLabel,
          createAccessibleTextStyle(styles.settingLabel, {
            textSize: textSize as any,
            highContrast: isHighContrast
          })
        ]}
        accessible={true}
        accessibilityRole="text"
      >
        Text Size
      </Text>
      <View style={styles.textSizeOptions}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.textSizeOption,
              value === option.value && styles.textSizeOptionSelected,
              createAccessibleViewStyle(
                value === option.value ? styles.textSizeOptionSelected : styles.textSizeOption,
                { 
                  highContrast: isHighContrast,
                  touchTarget: true 
                }
              )
            ]}
            onPress={() => onValueChange(option.value)}
            accessible={true}
            accessibilityRole="radio"
            accessibilityLabel={`${option.label} text size`}
            accessibilityState={{ selected: value === option.value }}
          >
            <Text 
              style={[
                styles.textSizePreview,
                createAccessibleTextStyle(styles.textSizePreview, {
                  textSize: option.value as any,
                  highContrast: isHighContrast
                })
              ]}
              accessible={false}
            >
              {option.preview}
            </Text>
            <Text 
              style={[
                styles.textSizeLabel,
                createAccessibleTextStyle(styles.textSizeLabel, {
                  textSize: textSize as any,
                  highContrast: isHighContrast
                })
              ]}
              accessible={false}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export const AccessibilitySettingsScreen: React.FC = () => {
  const {
    settings,
    isLoading,
    error,
    isScreenReaderEnabled,
    isReduceMotionEnabled,
    isHighContrastEnabled,
    isBoldTextEnabled,
    updateSettings,
    resetSettings,
    announce,
    announceSuccess,
    announceError,
  } = useAccessibility();

  const [localSettings, setLocalSettings] = useState(settings);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    if (settings) {
      setLocalSettings(settings);
      setHasUnsavedChanges(false);
    }
  }, [settings]);

  const handleSettingChange = (key: string, value: any) => {
    if (!localSettings) return;

    const newSettings = { ...localSettings, [key]: value };
    setLocalSettings(newSettings);
    setHasUnsavedChanges(true);

    // Announce changes for immediate feedback
    if (settings?.announceMessages) {
      announce(`${key.replace(/([A-Z])/g, ' $1').toLowerCase()} ${value ? 'enabled' : 'disabled'}`, 'low');
    }
  };

  const handleSaveSettings = async () => {
    if (!localSettings || !hasUnsavedChanges) return;

    try {
      await updateSettings(localSettings);
      setHasUnsavedChanges(false);
      await announceSuccess('Settings saved successfully');
    } catch (err) {
      await announceError('Failed to save settings');
      console.error('Failed to save accessibility settings:', err);
    }
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Reset Accessibility Settings',
      'Are you sure you want to reset all accessibility settings to their default values?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await resetSettings();
              setHasUnsavedChanges(false);
              await announceSuccess('Settings reset to defaults');
            } catch (err) {
              await announceError('Failed to reset settings');
            }
          },
        },
      ]
    );
  };

  const handleTestAnnouncement = async () => {
    await announce('This is a test announcement to verify screen reader functionality', 'medium');
  };

  if (isLoading || !localSettings) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text 
          style={styles.loadingText}
          accessible={true}
          accessibilityRole="text"
          accessibilityLiveRegion="polite"
        >
          Loading accessibility settings...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text 
          style={styles.errorText}
          accessible={true}
          accessibilityRole="alert"
        >
          Error loading settings: {error}
        </Text>
        <AccessibleButton
          title="Retry"
          onPress={() => window.location.reload()}
          accessibilityLabel="Retry loading accessibility settings"
        />
      </View>
    );
  }

  return (
    <ScrollView 
      style={[
        styles.container,
        { backgroundColor: getBackgroundColor('background', isHighContrastEnabled) }
      ]}
      contentContainerStyle={styles.scrollContent}
      accessible={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text 
          style={[
            styles.title,
            createAccessibleTextStyle(styles.title, {
              textSize: localSettings.textSize,
              highContrast: isHighContrastEnabled
            })
          ]}
          accessible={true}
          accessibilityRole="header"
        >
          Accessibility Settings
        </Text>
        <Text 
          style={[
            styles.subtitle,
            createAccessibleTextStyle(styles.subtitle, {
              textSize: localSettings.textSize,
              highContrast: isHighContrastEnabled
            })
          ]}
          accessible={true}
          accessibilityRole="text"
        >
          Customize the app to meet your accessibility needs
        </Text>
      </View>

      {/* System Status */}
      <SettingsSection 
        title="System Status" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <View style={styles.systemStatus}>
          <Text style={[
            styles.statusItem,
            createAccessibleTextStyle(styles.statusItem, {
              textSize: localSettings.textSize,
              highContrast: isHighContrastEnabled
            })
          ]}>
            Screen Reader: {isScreenReaderEnabled ? 'Enabled' : 'Disabled'}
          </Text>
          <Text style={[
            styles.statusItem,
            createAccessibleTextStyle(styles.statusItem, {
              textSize: localSettings.textSize,
              highContrast: isHighContrastEnabled
            })
          ]}>
            Reduce Motion: {isReduceMotionEnabled ? 'Enabled' : 'Disabled'}
          </Text>
          <Text style={[
            styles.statusItem,
            createAccessibleTextStyle(styles.statusItem, {
              textSize: localSettings.textSize,
              highContrast: isHighContrastEnabled
            })
          ]}>
            Bold Text: {isBoldTextEnabled ? 'Enabled' : 'Disabled'}
          </Text>
        </View>
      </SettingsSection>

      {/* Visual Settings */}
      <SettingsSection 
        title="Visual Settings" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <SettingRow
          label="High Contrast Mode"
          description="Increases color contrast for better visibility"
          value={localSettings.highContrastMode}
          onValueChange={(value) => handleSettingChange('highContrastMode', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />
        
        <TextSizePicker
          value={localSettings.textSize}
          onValueChange={(value) => handleSettingChange('textSize', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <SettingRow
          label="Reduce Motion"
          description="Minimizes animations and transitions"
          value={localSettings.reducedMotion}
          onValueChange={(value) => handleSettingChange('reducedMotion', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />
      </SettingsSection>  
    {/* Screen Reader Settings */}
      <SettingsSection 
        title="Screen Reader" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <SettingRow
          label="Announce Messages"
          description="Read new messages aloud"
          value={localSettings.announceMessages}
          onValueChange={(value) => handleSettingChange('announceMessages', value)}
          disabled={!isScreenReaderEnabled}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <SettingRow
          label="Announce Typing"
          description="Announce when AI is generating responses"
          value={localSettings.announceTyping}
          onValueChange={(value) => handleSettingChange('announceTyping', value)}
          disabled={!isScreenReaderEnabled}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <SettingRow
          label="Announce Errors"
          description="Read error messages aloud"
          value={localSettings.announceErrors}
          onValueChange={(value) => handleSettingChange('announceErrors', value)}
          disabled={!isScreenReaderEnabled}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <AccessibleButton
          title="Test Announcement"
          onPress={handleTestAnnouncement}
          variant="secondary"
          disabled={!isScreenReaderEnabled}
          accessibilityLabel="Test screen reader announcement"
          accessibilityHint="Plays a test message to verify screen reader functionality"
          style={styles.testButton}
        />
      </SettingsSection>

      {/* Motor Accessibility */}
      <SettingsSection 
        title="Motor Accessibility" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <SettingRow
          label="Larger Touch Targets"
          description="Increases button and touch area sizes"
          value={localSettings.largerTouchTargets}
          onValueChange={(value) => handleSettingChange('largerTouchTargets', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <SettingRow
          label="Gesture Alternatives"
          description="Provides alternative ways to perform gestures"
          value={localSettings.gestureAlternatives}
          onValueChange={(value) => handleSettingChange('gestureAlternatives', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />
      </SettingsSection>

      {/* Focus and Navigation */}
      <SettingsSection 
        title="Focus and Navigation" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <SettingRow
          label="Visible Focus Ring"
          description="Shows focus indicators for keyboard navigation"
          value={localSettings.focusRingVisible}
          onValueChange={(value) => handleSettingChange('focusRingVisible', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <SettingRow
          label="Skip to Content"
          description="Enables skip navigation links"
          value={localSettings.skipToContentEnabled}
          onValueChange={(value) => handleSettingChange('skipToContentEnabled', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />
      </SettingsSection>

      {/* Feedback Settings */}
      <SettingsSection 
        title="Feedback Settings" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <SettingRow
          label="Sound Feedback"
          description="Plays sounds for actions and notifications"
          value={localSettings.soundFeedback}
          onValueChange={(value) => handleSettingChange('soundFeedback', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />

        <SettingRow
          label="Haptic Feedback"
          description="Provides vibration feedback for interactions"
          value={localSettings.hapticFeedback}
          onValueChange={(value) => handleSettingChange('hapticFeedback', value)}
          isHighContrast={isHighContrastEnabled}
          textSize={localSettings.textSize}
        />
      </SettingsSection>

      {/* Help Text */}
      <SettingsSection 
        title="Need Help?" 
        isHighContrast={isHighContrastEnabled}
        textSize={localSettings.textSize}
      >
        <View style={styles.helpSection}>
          <Text 
            style={[
              styles.helpText,
              createAccessibleTextStyle(styles.helpText, {
                textSize: localSettings.textSize,
                highContrast: isHighContrastEnabled
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            For the best experience, enable your device's screen reader (VoiceOver on iOS, TalkBack on Android) 
            and adjust system accessibility settings in your device's settings. 
            These settings work alongside your device's accessibility features.
          </Text>
        </View>
      </SettingsSection>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <AccessibleButton
          title="Reset to Defaults"
          onPress={handleResetSettings}
          variant="secondary"
          accessibilityLabel="Reset accessibility settings to their default values"
          accessibilityHint="Resets all accessibility settings to defaults"
          style={styles.resetButton}
        />
        
        <AccessibleButton
          title={hasUnsavedChanges ? "Save Changes" : "Saved"}
          onPress={handleSaveSettings}
          disabled={!hasUnsavedChanges}
          accessibilityLabel="Save accessibility preferences"
          accessibilityHint={hasUnsavedChanges ? "Save your accessibility settings" : "No changes to save"}
          style={styles.saveButton}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  header: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  section: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  systemStatus: {
    gap: spacing.xs,
  },
  statusItem: {
    ...typography.body,
    color: colors.textSecondary,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    minHeight: 44,
  },
  settingContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  settingLabel: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  settingDescription: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  disabledText: {
    opacity: 0.5,
  },
  textSizePicker: {
    marginVertical: spacing.md,
  },
  textSizeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  textSizeOption: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  textSizeOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight || colors.primary + '20',
  },
  textSizePreview: {
    fontWeight: 'bold',
  },
  textSizeLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  testButton: {
    marginTop: spacing.md,
    alignSelf: 'flex-start',
  },
  helpSection: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: 8,
  },
  helpTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  helpText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  actions: {
    padding: spacing.lg,
    gap: spacing.md,
    alignSelf: 'flex-start',
  },
  saveButton: {
    marginBottom: spacing.sm,
  },
  resetButton: {
    marginTop: spacing.md,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  errorText: {
    ...typography.body,
    color: colors.error,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
});

export default AccessibilitySettingsScreen;
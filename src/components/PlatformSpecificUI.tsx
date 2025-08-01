import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
  StatusBar,
  SafeAreaView,
  TouchableOpacity,
  Vibration,
} from 'react-native';
import { usePlatformOptimization } from '../hooks/usePlatformOptimization';
import { colors, spacing, typography } from '../styles';

interface PlatformSpecificUIProps {
  children: React.ReactNode;
  enableStatusBarAdaptation?: boolean;
  enableSafeAreaAdaptation?: boolean;
  enableHapticFeedback?: boolean;
}

export const PlatformSpecificUI: React.FC<PlatformSpecificUIProps> = ({
  children,
  enableStatusBarAdaptation = true,
  enableSafeAreaAdaptation = true,
  enableHapticFeedback = true,
}) => {
  const { uiAdaptations, isInitialized } = usePlatformOptimization();

  if (!isInitialized || !uiAdaptations) {
    return <View style={styles.container}>{children}</View>;
  }

  const Container = enableSafeAreaAdaptation && uiAdaptations.safeAreaInsets 
    ? SafeAreaView 
    : View;

  return (
    <Container style={[
      styles.container,
      Platform.OS === 'android' && styles.androidContainer,
      Platform.OS === 'ios' && styles.iosContainer,
    ]}>
      {enableStatusBarAdaptation && (
        <StatusBar
          barStyle={uiAdaptations.statusBarStyle}
          backgroundColor={
            Platform.OS === 'android' 
              ? uiAdaptations.navigationBarStyle.backgroundColor 
              : undefined
          }
          translucent={uiAdaptations.navigationBarStyle.translucent}
        />
      )}
      {children}
    </Container>
  );
};

interface PlatformButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  enableHapticFeedback?: boolean;
  style?: any;
}

export const PlatformButton: React.FC<PlatformButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  enableHapticFeedback = true,
  style,
}) => {
  const { uiAdaptations } = usePlatformOptimization();

  const handlePress = () => {
    if (disabled) return;

    // Platform-specific haptic feedback
    if (enableHapticFeedback && uiAdaptations) {
      if (Platform.OS === 'ios') {
        // iOS haptic feedback
        const ReactNativeHapticFeedback = require('react-native-haptic-feedback');
        ReactNativeHapticFeedback.trigger(uiAdaptations.hapticFeedbackStyle, {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      } else if (Platform.OS === 'android') {
        // Android vibration
        Vibration.vibrate(50);
      }
    }

    onPress();
  };

  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === 'primary' ? styles.primaryButton : styles.secondaryButton,
        Platform.OS === 'ios' && styles.iosButton,
        Platform.OS === 'android' && styles.androidButton,
        disabled && styles.disabledButton,
        style,
      ]}
      onPress={handlePress}
      disabled={disabled}
      activeOpacity={Platform.OS === 'ios' ? 0.7 : 0.8}
    >
      <Text style={[
        styles.buttonText,
        variant === 'primary' ? styles.primaryButtonText : styles.secondaryButtonText,
        Platform.OS === 'ios' && styles.iosButtonText,
        Platform.OS === 'android' && styles.androidButtonText,
        disabled && styles.disabledButtonText,
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

interface PlatformCardProps {
  children: React.ReactNode;
  style?: any;
}

export const PlatformCard: React.FC<PlatformCardProps> = ({ children, style }) => {
  return (
    <View style={[
      styles.card,
      Platform.OS === 'ios' && styles.iosCard,
      Platform.OS === 'android' && styles.androidCard,
      style,
    ]}>
      {children}
    </View>
  );
};

interface PlatformTextInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  style?: any;
}

export const PlatformTextInput: React.FC<PlatformTextInputProps> = ({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  style,
}) => {
  return (
    <View style={[
      styles.textInputContainer,
      Platform.OS === 'ios' && styles.iosTextInputContainer,
      Platform.OS === 'android' && styles.androidTextInputContainer,
    ]}>
      <Text style={[
        styles.textInput,
        Platform.OS === 'ios' && styles.iosTextInput,
        Platform.OS === 'android' && styles.androidTextInput,
        style,
      ]}>
        {value || placeholder}
      </Text>
    </View>
  );
};

interface PlatformOptimizationIndicatorProps {
  showDetails?: boolean;
}

export const PlatformOptimizationIndicator: React.FC<PlatformOptimizationIndicatorProps> = ({
  showDetails = false,
}) => {
  const { 
    capabilities, 
    config, 
    isInitialized, 
    lastOptimizationResult,
    getPlatformInfo 
  } = usePlatformOptimization();

  if (!isInitialized) {
    return (
      <PlatformCard style={styles.optimizationCard}>
        <Text style={styles.optimizationTitle}>Platform Optimization</Text>
        <Text style={styles.optimizationStatus}>Initializing...</Text>
      </PlatformCard>
    );
  }

  const platformInfo = getPlatformInfo();

  return (
    <PlatformCard style={styles.optimizationCard}>
      <Text style={styles.optimizationTitle}>Platform Optimization</Text>
      
      <View style={styles.optimizationRow}>
        <Text style={styles.optimizationLabel}>Platform:</Text>
        <Text style={styles.optimizationValue}>
          {platformInfo.platform.toUpperCase()} {platformInfo.version}
        </Text>
      </View>

      {capabilities && (
        <>
          <View style={styles.optimizationRow}>
            <Text style={styles.optimizationLabel}>GPU Acceleration:</Text>
            <Text style={[
              styles.optimizationValue,
              capabilities.hasGPUAcceleration ? styles.enabledText : styles.disabledText
            ]}>
              {capabilities.hasGPUAcceleration ? 'Enabled' : 'Disabled'}
            </Text>
          </View>

          {Platform.OS === 'ios' && (
            <View style={styles.optimizationRow}>
              <Text style={styles.optimizationLabel}>Metal Support:</Text>
              <Text style={[
                styles.optimizationValue,
                capabilities.hasMetalSupport ? styles.enabledText : styles.disabledText
              ]}>
                {capabilities.hasMetalSupport ? 'Available' : 'Not Available'}
              </Text>
            </View>
          )}

          {Platform.OS === 'android' && (
            <View style={styles.optimizationRow}>
              <Text style={styles.optimizationLabel}>NNAPI Support:</Text>
              <Text style={[
                styles.optimizationValue,
                capabilities.hasNNAPISupport ? styles.enabledText : styles.disabledText
              ]}>
                {capabilities.hasNNAPISupport ? 'Available' : 'Not Available'}
              </Text>
            </View>
          )}

          <View style={styles.optimizationRow}>
            <Text style={styles.optimizationLabel}>Compute Units:</Text>
            <Text style={styles.optimizationValue}>
              {capabilities.supportedComputeUnits.join(', ')}
            </Text>
          </View>
        </>
      )}

      {config && showDetails && (
        <>
          <Text style={styles.optimizationSubtitle}>Configuration</Text>
          <View style={styles.optimizationRow}>
            <Text style={styles.optimizationLabel}>Compute Preference:</Text>
            <Text style={styles.optimizationValue}>{config.computeUnitPreference}</Text>
          </View>
          <View style={styles.optimizationRow}>
            <Text style={styles.optimizationLabel}>Memory Optimization:</Text>
            <Text style={styles.optimizationValue}>{config.memoryOptimizationLevel}</Text>
          </View>
        </>
      )}

      {lastOptimizationResult && (
        <>
          <Text style={styles.optimizationSubtitle}>Last Optimization</Text>
          <View style={styles.optimizationRow}>
            <Text style={styles.optimizationLabel}>Performance Gain:</Text>
            <Text style={styles.optimizationValue}>
              {lastOptimizationResult.performanceGain}%
            </Text>
          </View>
          <View style={styles.optimizationRow}>
            <Text style={styles.optimizationLabel}>Memory Saved:</Text>
            <Text style={styles.optimizationValue}>
              {(lastOptimizationResult.memoryReduction / (1024 * 1024)).toFixed(1)} MB
            </Text>
          </View>
        </>
      )}
    </PlatformCard>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  iosContainer: {
    backgroundColor: colors.background,
  },
  androidContainer: {
    backgroundColor: colors.background,
  },
  button: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44, // iOS minimum touch target
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iosButton: {
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  androidButton: {
    borderRadius: 6,
    elevation: 2,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonText: {
    ...typography.button,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: colors.white,
  },
  secondaryButtonText: {
    color: colors.textPrimary,
  },
  iosButtonText: {
    fontSize: 17,
    fontWeight: '600',
  },
  androidButtonText: {
    fontSize: 16,
    fontWeight: '500',
    textTransform: 'uppercase',
  },
  disabledButtonText: {
    opacity: 0.5,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.lg,
    marginVertical: spacing.sm,
  },
  iosCard: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  androidCard: {
    borderRadius: 8,
    elevation: 3,
  },
  textInputContainer: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  iosTextInputContainer: {
    borderRadius: 10,
    borderColor: colors.border,
  },
  androidTextInputContainer: {
    borderRadius: 6,
    borderColor: colors.border,
  },
  textInput: {
    ...typography.body,
    color: colors.textPrimary,
    minHeight: 20,
  },
  iosTextInput: {
    fontSize: 17,
  },
  androidTextInput: {
    fontSize: 16,
  },
  optimizationCard: {
    margin: spacing.md,
  },
  optimizationTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  optimizationSubtitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  optimizationStatus: {
    ...typography.body,
    color: colors.textSecondary,
  },
  optimizationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  optimizationLabel: {
    ...typography.body,
    color: colors.textSecondary,
    flex: 1,
  },
  optimizationValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
  },
  enabledText: {
    color: '#28a745',
  },
  disabledText: {
    color: '#dc3545',
  },
});

export default {
  PlatformSpecificUI,
  PlatformButton,
  PlatformCard,
  PlatformTextInput,
  PlatformOptimizationIndicator,
};
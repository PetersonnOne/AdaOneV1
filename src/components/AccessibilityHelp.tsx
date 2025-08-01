import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { AccessibleButton } from './AccessibleButton';
import { colors, spacing, typography } from '../styles';
import { createAccessibleTextStyle, createAccessibleViewStyle } from '../styles/accessibility';
import { accessibilityValidator, AccessibilityValidationResult } from '../utils/accessibilityValidation';
import { useAccessibility } from '../hooks/useAccessibility';

interface AccessibilityHelpProps {
  isHighContrast?: boolean;
  textSize?: string;
}

export const AccessibilityHelp: React.FC<AccessibilityHelpProps> = ({
  isHighContrast = false,
  textSize = 'medium'
}) => {
  const { announce, announceSuccess, announceError } = useAccessibility();
  const [validationResult, setValidationResult] = useState<AccessibilityValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const runAccessibilityValidation = async () => {
    setIsValidating(true);
    try {
      const result = await accessibilityValidator.validateApp();
      setValidationResult(result);
      await announceSuccess(`Accessibility validation complete. Score: ${result.score} out of 100`);
    } catch (error) {
      await announceError('Failed to run accessibility validation');
      console.error('Accessibility validation error:', error);
    } finally {
      setIsValidating(false);
    }
  };

  const testScreenReaderAnnouncement = async () => {
    const success = await accessibilityValidator.testScreenReaderAnnouncement(
      'This is a test announcement to verify screen reader functionality'
    );
    
    if (success) {
      Alert.alert('Test Successful', 'Screen reader announcement was sent successfully');
    } else {
      Alert.alert('Test Failed', 'Failed to send screen reader announcement');
    }
  };

  const getSystemAccessibilityInfo = async () => {
    try {
      const settings = await accessibilityValidator.getAccessibilitySettings();
      const message = `System Accessibility Settings:
Screen Reader: ${settings.screenReader ? 'Enabled' : 'Disabled'}
Reduce Motion: ${settings.reduceMotion ? 'Enabled' : 'Disabled'}
${Platform.OS === 'ios' ? `Bold Text: ${settings.boldText ? 'Enabled' : 'Disabled'}` : ''}
${Platform.OS === 'ios' ? `Grayscale: ${settings.grayscale ? 'Enabled' : 'Disabled'}` : ''}`;

      Alert.alert('System Accessibility Settings', message);
      await announce('System accessibility settings displayed', 'low');
    } catch (error) {
      await announceError('Failed to get system accessibility settings');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text 
          style={[
            styles.title,
            createAccessibleTextStyle(styles.title, {
              textSize: textSize as any,
              highContrast: isHighContrast
            })
          ]}
          accessible={true}
          accessibilityRole="header"
        >
          Accessibility Help & Testing
        </Text>
        <Text 
          style={[
            styles.subtitle,
            createAccessibleTextStyle(styles.subtitle, {
              textSize: textSize as any,
              highContrast: isHighContrast
            })
          ]}
          accessible={true}
          accessibilityRole="text"
        >
          Tools and guidance for accessibility testing and validation
        </Text>
      </View>

      {/* Quick Tests */}
      <View style={styles.section}>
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
          Quick Tests
        </Text>

        <View style={styles.buttonGroup}>
          <AccessibleButton
            title="Test Screen Reader"
            onPress={testScreenReaderAnnouncement}
            variant="secondary"
            accessibilityLabel="Test screen reader announcement"
            accessibilityHint="Sends a test message to verify screen reader functionality"
            style={styles.testButton}
          />

          <AccessibleButton
            title="System Settings"
            onPress={getSystemAccessibilityInfo}
            variant="secondary"
            accessibilityLabel="View system accessibility settings"
            accessibilityHint="Shows current system accessibility configuration"
            style={styles.testButton}
          />

          <AccessibleButton
            title={isValidating ? "Validating..." : "Run Validation"}
            onPress={runAccessibilityValidation}
            disabled={isValidating}
            accessibilityLabel="Run accessibility validation"
            accessibilityHint="Performs comprehensive accessibility testing"
            style={styles.testButton}
          />
        </View>
      </View>

      {/* Validation Results */}
      {validationResult && (
        <View style={styles.section}>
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
            Validation Results
          </Text>

          <View style={[
            styles.scoreCard,
            { backgroundColor: validationResult.score >= 80 ? '#e8f5e8' : validationResult.score >= 60 ? '#fff3cd' : '#f8d7da' }
          ]}>
            <Text 
              style={[
                styles.scoreText,
                createAccessibleTextStyle(styles.scoreText, {
                  textSize: textSize as any,
                  highContrast: isHighContrast
                })
              ]}
              accessible={true}
              accessibilityRole="text"
            >
              Accessibility Score: {validationResult.score}/100
            </Text>
            <Text 
              style={[
                styles.statusText,
                createAccessibleTextStyle(styles.statusText, {
                  textSize: textSize as any,
                  highContrast: isHighContrast
                })
              ]}
              accessible={true}
              accessibilityRole="text"
            >
              Status: {validationResult.isValid ? 'Passed' : 'Issues Found'}
            </Text>
          </View>

          {validationResult.issues.length > 0 && (
            <View style={styles.issuesContainer}>
              <Text 
                style={[
                  styles.issuesTitle,
                  createAccessibleTextStyle(styles.issuesTitle, {
                    textSize: textSize as any,
                    highContrast: isHighContrast
                  })
                ]}
                accessible={true}
                accessibilityRole="header"
              >
                Issues Found ({validationResult.issues.length})
              </Text>
              {validationResult.issues.map((issue, index) => (
                <View key={index} style={[
                  styles.issueItem,
                  { borderLeftColor: issue.severity === 'error' ? '#dc3545' : issue.severity === 'warning' ? '#ffc107' : '#17a2b8' }
                ]}>
                  <Text 
                    style={[
                      styles.issueComponent,
                      createAccessibleTextStyle(styles.issueComponent, {
                        textSize: textSize as any,
                        highContrast: isHighContrast
                      })
                    ]}
                    accessible={true}
                    accessibilityRole="text"
                  >
                    {issue.component} - {issue.severity.toUpperCase()}
                  </Text>
                  <Text 
                    style={[
                      styles.issueMessage,
                      createAccessibleTextStyle(styles.issueMessage, {
                        textSize: textSize as any,
                        highContrast: isHighContrast
                      })
                    ]}
                    accessible={true}
                    accessibilityRole="text"
                  >
                    {issue.message}
                  </Text>
                  <Text 
                    style={[
                      styles.issueFix,
                      createAccessibleTextStyle(styles.issueFix, {
                        textSize: textSize as any,
                        highContrast: isHighContrast
                      })
                    ]}
                    accessible={true}
                    accessibilityRole="text"
                  >
                    Fix: {issue.fix}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {validationResult.recommendations.length > 0 && (
            <View style={styles.recommendationsContainer}>
              <Text 
                style={[
                  styles.recommendationsTitle,
                  createAccessibleTextStyle(styles.recommendationsTitle, {
                    textSize: textSize as any,
                    highContrast: isHighContrast
                  })
                ]}
                accessible={true}
                accessibilityRole="header"
              >
                Recommendations
              </Text>
              {validationResult.recommendations.map((recommendation, index) => (
                <Text 
                  key={index}
                  style={[
                    styles.recommendationItem,
                    createAccessibleTextStyle(styles.recommendationItem, {
                      textSize: textSize as any,
                      highContrast: isHighContrast
                    })
                  ]}
                  accessible={true}
                  accessibilityRole="text"
                >
                  • {recommendation}
                </Text>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Guidelines */}
      <View style={styles.section}>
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
          Accessibility Guidelines
        </Text>

        <View style={styles.guidelinesList}>
          <Text 
            style={[
              styles.guidelineItem,
              createAccessibleTextStyle(styles.guidelineItem, {
                textSize: textSize as any,
                highContrast: isHighContrast
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            • All interactive elements should have descriptive accessibility labels
          </Text>
          <Text 
            style={[
              styles.guidelineItem,
              createAccessibleTextStyle(styles.guidelineItem, {
                textSize: textSize as any,
                highContrast: isHighContrast
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            • Touch targets should be at least 44x44 points
          </Text>
          <Text 
            style={[
              styles.guidelineItem,
              createAccessibleTextStyle(styles.guidelineItem, {
                textSize: textSize as any,
                highContrast: isHighContrast
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            • Color contrast should meet WCAG AA standards (4.5:1 ratio)
          </Text>
          <Text 
            style={[
              styles.guidelineItem,
              createAccessibleTextStyle(styles.guidelineItem, {
                textSize: textSize as any,
                highContrast: isHighContrast
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            • Support system accessibility settings (reduce motion, bold text, etc.)
          </Text>
          <Text 
            style={[
              styles.guidelineItem,
              createAccessibleTextStyle(styles.guidelineItem, {
                textSize: textSize as any,
                highContrast: isHighContrast
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            • Provide alternative text for images and icons
          </Text>
          <Text 
            style={[
              styles.guidelineItem,
              createAccessibleTextStyle(styles.guidelineItem, {
                textSize: textSize as any,
                highContrast: isHighContrast
              })
            ]}
            accessible={true}
            accessibilityRole="text"
          >
            • Test with screen readers enabled (VoiceOver on iOS, TalkBack on Android)
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h2,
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
  buttonGroup: {
    gap: spacing.sm,
  },
  testButton: {
    alignSelf: 'flex-start',
  },
  scoreCard: {
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  scoreText: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  statusText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  issuesContainer: {
    marginTop: spacing.md,
  },
  issuesTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  issueItem: {
    padding: spacing.sm,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
    borderRadius: 4,
  },
  issueComponent: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  issueMessage: {
    ...typography.body,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  issueFix: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  recommendationsContainer: {
    marginTop: spacing.md,
  },
  recommendationsTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  recommendationItem: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    paddingLeft: spacing.sm,
  },
  guidelinesList: {
    gap: spacing.sm,
  },
  guidelineItem: {
    ...typography.body,
    color: colors.textSecondary,
    paddingLeft: spacing.sm,
  },
});

export default AccessibilityHelp;
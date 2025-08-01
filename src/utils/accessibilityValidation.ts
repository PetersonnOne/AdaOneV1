import { AccessibilityInfo, Platform } from 'react-native';

export interface AccessibilityValidationResult {
  isValid: boolean;
  issues: AccessibilityIssue[];
  score: number; // 0-100
  recommendations: string[];
}

export interface AccessibilityIssue {
  severity: 'error' | 'warning' | 'info';
  component: string;
  message: string;
  fix: string;
}

export class AccessibilityValidator {
  private static instance: AccessibilityValidator;

  public static getInstance(): AccessibilityValidator {
    if (!AccessibilityValidator.instance) {
      AccessibilityValidator.instance = new AccessibilityValidator();
    }
    return AccessibilityValidator.instance;
  }

  /**
   * Validates accessibility compliance for a component
   */
  public async validateComponent(
    componentName: string,
    props: any
  ): Promise<AccessibilityValidationResult> {
    const issues: AccessibilityIssue[] = [];
    let score = 100;

    // Check for accessibility label
    if (!props.accessibilityLabel && !props.accessible === false) {
      issues.push({
        severity: 'error',
        component: componentName,
        message: 'Missing accessibility label',
        fix: 'Add accessibilityLabel prop to describe the component'
      });
      score -= 20;
    }

    // Check for accessibility role
    if (!props.accessibilityRole && props.accessible !== false) {
      issues.push({
        severity: 'warning',
        component: componentName,
        message: 'Missing accessibility role',
        fix: 'Add accessibilityRole prop to define component type'
      });
      score -= 10;
    }

    // Check touch target size for interactive elements
    if (this.isInteractiveComponent(componentName) && props.style) {
      const touchTargetIssue = this.validateTouchTargetSize(componentName, props.style);
      if (touchTargetIssue) {
        issues.push(touchTargetIssue);
        score -= 15;
      }
    }

    // Check color contrast
    if (props.style && (props.style.color || props.style.backgroundColor)) {
      const contrastIssue = await this.validateColorContrast(componentName, props.style);
      if (contrastIssue) {
        issues.push(contrastIssue);
        score -= 15;
      }
    }

    // Check for proper focus management
    if (this.isInteractiveComponent(componentName)) {
      const focusIssue = this.validateFocusManagement(componentName, props);
      if (focusIssue) {
        issues.push(focusIssue);
        score -= 10;
      }
    }

    const recommendations = this.generateRecommendations(issues);

    return {
      isValid: issues.filter(i => i.severity === 'error').length === 0,
      issues,
      score: Math.max(0, score),
      recommendations
    };
  }

  /**
   * Validates the entire app's accessibility
   */
  public async validateApp(): Promise<AccessibilityValidationResult> {
    const issues: AccessibilityIssue[] = [];
    let score = 100;

    // Check if screen reader is available
    const isScreenReaderEnabled = await AccessibilityInfo.isScreenReaderEnabled();
    if (!isScreenReaderEnabled) {
      issues.push({
        severity: 'info',
        component: 'System',
        message: 'Screen reader is not enabled',
        fix: 'Enable VoiceOver (iOS) or TalkBack (Android) for better testing'
      });
    }

    // Check reduce motion preference
    const isReduceMotionEnabled = await AccessibilityInfo.isReduceMotionEnabled();
    if (isReduceMotionEnabled) {
      issues.push({
        severity: 'info',
        component: 'System',
        message: 'Reduce motion is enabled',
        fix: 'Ensure animations respect reduce motion preference'
      });
    }

    // Platform-specific checks
    if (Platform.OS === 'ios') {
      const isBoldTextEnabled = await AccessibilityInfo.isBoldTextEnabled();
      if (isBoldTextEnabled) {
        issues.push({
          severity: 'info',
          component: 'System',
          message: 'Bold text is enabled',
          fix: 'Ensure text scales properly with bold text setting'
        });
      }
    }

    const recommendations = this.generateRecommendations(issues);

    return {
      isValid: issues.filter(i => i.severity === 'error').length === 0,
      issues,
      score,
      recommendations
    };
  }

  /**
   * Tests screen reader announcements
   */
  public async testScreenReaderAnnouncement(message: string): Promise<boolean> {
    try {
      await AccessibilityInfo.announceForAccessibility(message);
      return true;
    } catch (error) {
      console.error('Failed to announce message:', error);
      return false;
    }
  }

  /**
   * Gets current accessibility settings
   */
  public async getAccessibilitySettings(): Promise<{
    screenReader: boolean;
    reduceMotion: boolean;
    boldText?: boolean;
    grayscale?: boolean;
  }> {
    const [screenReader, reduceMotion, boldText, grayscale] = await Promise.all([
      AccessibilityInfo.isScreenReaderEnabled(),
      AccessibilityInfo.isReduceMotionEnabled(),
      Platform.OS === 'ios' ? AccessibilityInfo.isBoldTextEnabled() : Promise.resolve(false),
      Platform.OS === 'ios' ? AccessibilityInfo.isGrayscaleEnabled() : Promise.resolve(false),
    ]);

    return {
      screenReader,
      reduceMotion,
      boldText,
      grayscale,
    };
  }

  private isInteractiveComponent(componentName: string): boolean {
    const interactiveComponents = [
      'TouchableOpacity',
      'TouchableHighlight',
      'TouchableWithoutFeedback',
      'Pressable',
      'Button',
      'TextInput',
      'Switch',
      'Slider',
    ];
    return interactiveComponents.includes(componentName);
  }

  private validateTouchTargetSize(componentName: string, style: any): AccessibilityIssue | null {
    const minTouchTarget = 44; // iOS HIG and Android guidelines
    
    if (style.width && style.width < minTouchTarget) {
      return {
        severity: 'error',
        component: componentName,
        message: `Touch target width (${style.width}) is below minimum (${minTouchTarget})`,
        fix: `Increase width to at least ${minTouchTarget}px or add padding`
      };
    }

    if (style.height && style.height < minTouchTarget) {
      return {
        severity: 'error',
        component: componentName,
        message: `Touch target height (${style.height}) is below minimum (${minTouchTarget})`,
        fix: `Increase height to at least ${minTouchTarget}px or add padding`
      };
    }

    return null;
  }

  private async validateColorContrast(componentName: string, style: any): Promise<AccessibilityIssue | null> {
    // This is a simplified contrast check - in a real app, you'd use a proper contrast calculation
    const { color, backgroundColor } = style;
    
    if (color && backgroundColor) {
      const contrast = this.calculateContrast(color, backgroundColor);
      const minContrast = 4.5; // WCAG AA standard
      
      if (contrast < minContrast) {
        return {
          severity: 'error',
          component: componentName,
          message: `Color contrast ratio (${contrast.toFixed(2)}) is below WCAG AA standard (${minContrast})`,
          fix: 'Increase contrast between text and background colors'
        };
      }
    }

    return null;
  }

  private validateFocusManagement(componentName: string, props: any): AccessibilityIssue | null {
    if (props.disabled && !props.accessibilityState?.disabled) {
      return {
        severity: 'warning',
        component: componentName,
        message: 'Disabled state not properly communicated to accessibility services',
        fix: 'Add accessibilityState={{ disabled: true }} when component is disabled'
      };
    }

    return null;
  }

  private calculateContrast(color1: string, color2: string): number {
    // Simplified contrast calculation - in production, use a proper color library
    // This is just a placeholder implementation
    return 4.5; // Assume good contrast for now
  }

  private generateRecommendations(issues: AccessibilityIssue[]): string[] {
    const recommendations: string[] = [];

    if (issues.some(i => i.message.includes('accessibility label'))) {
      recommendations.push('Add descriptive accessibility labels to all interactive elements');
    }

    if (issues.some(i => i.message.includes('touch target'))) {
      recommendations.push('Ensure all touch targets are at least 44x44 points');
    }

    if (issues.some(i => i.message.includes('contrast'))) {
      recommendations.push('Use high contrast colors that meet WCAG AA standards');
    }

    if (issues.some(i => i.message.includes('focus'))) {
      recommendations.push('Implement proper focus management for keyboard navigation');
    }

    // General recommendations
    recommendations.push('Test with screen readers enabled (VoiceOver/TalkBack)');
    recommendations.push('Verify app works with system accessibility settings');
    recommendations.push('Use semantic markup and proper accessibility roles');

    return recommendations;
  }
}

export const accessibilityValidator = AccessibilityValidator.getInstance();
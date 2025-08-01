import { AccessibilityInfo } from 'react-native';
import { accessibilityService } from '../services/AccessibilityService';

export interface AccessibilityTestResult {
  component: string;
  passed: boolean;
  warnings: string[];
  errors: string[];
  suggestions: string[];
  score: number; // 0-100
}

export interface AccessibilityTestSuite {
  name: string;
  description: string;
  tests: AccessibilityTest[];
}

export interface AccessibilityTest {
  name: string;
  description: string;
  test: (component: any) => AccessibilityTestResult;
}

// WCAG 2.1 Guidelines Test Suite
export const wcagTestSuite: AccessibilityTestSuite = {
  name: 'WCAG 2.1 Compliance',
  description: 'Tests for Web Content Accessibility Guidelines 2.1 compliance',
  tests: [
    {
      name: 'Accessibility Label',
      description: 'Ensures all interactive elements have accessibility labels',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        if (component.onPress || component.onLongPress || component.onFocus) {
          if (!component.accessibilityLabel && !component.accessibilityLabelledBy) {
            errors.push('Interactive element missing accessibility label');
          }
        }

        if (component.accessibilityLabel && component.accessibilityLabel.length > 100) {
          warnings.push('Accessibility label is very long (>100 characters)');
        }

        if (!component.accessibilityLabel && component.children && typeof component.children === 'string') {
          suggestions.push('Consider using text content as accessibility label');
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 100 : 80) : 0,
        };
      },
    },
    {
      name: 'Touch Target Size',
      description: 'Ensures touch targets meet minimum size requirements',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        const minSize = 44; // iOS HIG minimum
        const androidMinSize = 48; // Android minimum

        if (component.onPress || component.onLongPress) {
          const style = component.style || {};
          const width = style.width || style.minWidth;
          const height = style.height || style.minHeight;

          if (width && width < minSize) {
            errors.push(`Touch target width (${width}) is below minimum (${minSize})`);
          }

          if (height && height < minSize) {
            errors.push(`Touch target height (${height}) is below minimum (${minSize})`);
          }

          if (!width || !height) {
            warnings.push('Touch target size not explicitly defined');
          }

          if (width && height && (width < androidMinSize || height < androidMinSize)) {
            suggestions.push(`Consider using ${androidMinSize}x${androidMinSize} for better Android compatibility`);
          }
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 100 : 85) : 20,
        };
      },
    },
    {
      name: 'Color Contrast',
      description: 'Checks color contrast ratios for WCAG compliance',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        const style = component.style || {};
        
        if (style.color && style.backgroundColor) {
          // This is a simplified check - in production you'd use a proper color contrast library
          const foreground = style.color;
          const background = style.backgroundColor;
          
          // Simplified contrast check (would need proper implementation)
          const isLowContrast = foreground === background || 
            (foreground.includes('#fff') && background.includes('#fff')) ||
            (foreground.includes('#000') && background.includes('#000'));

          if (isLowContrast) {
            errors.push('Insufficient color contrast between text and background');
          }

          suggestions.push('Verify color contrast meets WCAG AA standards (4.5:1 ratio)');
        }

        if (style.color && !style.backgroundColor) {
          warnings.push('Text color specified without background color');
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 90 : 75) : 30,
        };
      },
    },
    {
      name: 'Accessibility Role',
      description: 'Ensures appropriate accessibility roles are assigned',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        if (component.onPress && !component.accessibilityRole) {
          warnings.push('Interactive element missing accessibility role');
          suggestions.push('Consider adding accessibilityRole="button"');
        }

        if (component.accessibilityRole === 'button' && !component.onPress) {
          warnings.push('Element has button role but no onPress handler');
        }

        if (component.accessibilityRole && !['button', 'link', 'text', 'image', 'header', 'switch', 'radio', 'checkbox'].includes(component.accessibilityRole)) {
          warnings.push(`Unknown accessibility role: ${component.accessibilityRole}`);
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 100 : 90) : 50,
        };
      },
    },
    {
      name: 'Focus Management',
      description: 'Checks focus behavior and keyboard navigation',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        if (component.onPress || component.onFocus) {
          if (component.accessible === false) {
            warnings.push('Interactive element marked as not accessible');
          }

          if (!component.onFocus && component.onPress) {
            suggestions.push('Consider adding onFocus handler for keyboard navigation');
          }
        }

        if (component.accessibilityState?.disabled && component.onPress) {
          // This is actually correct behavior
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 100 : 85) : 40,
        };
      },
    },
  ],
};

// Mobile-specific test suite
export const mobileTestSuite: AccessibilityTestSuite = {
  name: 'Mobile Accessibility',
  description: 'Tests specific to mobile accessibility requirements',
  tests: [
    {
      name: 'Screen Reader Compatibility',
      description: 'Ensures compatibility with mobile screen readers',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        if (component.accessibilityLabel && component.accessibilityLabel.includes('button')) {
          warnings.push('Avoid including "button" in accessibility label - role conveys this');
        }

        if (component.accessibilityHint && component.accessibilityHint.length > 200) {
          warnings.push('Accessibility hint is very long (>200 characters)');
        }

        if (component.accessibilityLiveRegion && !['polite', 'assertive'].includes(component.accessibilityLiveRegion)) {
          errors.push(`Invalid accessibilityLiveRegion value: ${component.accessibilityLiveRegion}`);
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 100 : 85) : 30,
        };
      },
    },
    {
      name: 'Gesture Accessibility',
      description: 'Checks for gesture alternatives and accessibility',
      test: (component: any): AccessibilityTestResult => {
        const errors: string[] = [];
        const warnings: string[] = [];
        const suggestions: string[] = [];

        if (component.onLongPress && !component.onPress) {
          warnings.push('Long press gesture without tap alternative');
          suggestions.push('Provide tap alternative for long press actions');
        }

        if (component.onSwipe && !component.onPress) {
          warnings.push('Swipe gesture without tap alternative');
          suggestions.push('Provide button alternative for swipe actions');
        }

        return {
          component: component.displayName || 'Unknown',
          passed: errors.length === 0,
          warnings,
          errors,
          suggestions,
          score: errors.length === 0 ? (warnings.length === 0 ? 100 : 80) : 60,
        };
      },
    },
  ],
};

// Accessibility testing utilities
export class AccessibilityTester {
  private testSuites: AccessibilityTestSuite[] = [wcagTestSuite, mobileTestSuite];

  async runTests(component: any, suiteNames?: string[]): Promise<AccessibilityTestResult[]> {
    const results: AccessibilityTestResult[] = [];
    
    const suitesToRun = suiteNames 
      ? this.testSuites.filter(suite => suiteNames.includes(suite.name))
      : this.testSuites;

    for (const suite of suitesToRun) {
      for (const test of suite.tests) {
        try {
          const result = test.test(component);
          results.push(result);
        } catch (error) {
          results.push({
            component: component.displayName || 'Unknown',
            passed: false,
            warnings: [],
            errors: [`Test failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
            suggestions: [],
            score: 0,
          });
        }
      }
    }

    return results;
  }

  generateReport(results: AccessibilityTestResult[]): string {
    const totalTests = results.length;
    const passedTests = results.filter(r => r.passed).length;
    const averageScore = results.reduce((sum, r) => sum + r.score, 0) / totalTests;

    let report = `# Accessibility Test Report\n\n`;
    report += `**Overall Score:** ${averageScore.toFixed(1)}/100\n`;
    report += `**Tests Passed:** ${passedTests}/${totalTests}\n\n`;

    // Group results by component
    const componentResults = results.reduce((acc, result) => {
      if (!acc[result.component]) {
        acc[result.component] = [];
      }
      acc[result.component].push(result);
      return acc;
    }, {} as Record<string, AccessibilityTestResult[]>);

    for (const [component, componentResults] of Object.entries(componentResults)) {
      report += `## ${component}\n\n`;
      
      const componentScore = componentResults.reduce((sum, r) => sum + r.score, 0) / componentResults.length;
      report += `**Component Score:** ${componentScore.toFixed(1)}/100\n\n`;

      for (const result of componentResults) {
        report += `### ${result.component} - Score: ${result.score}/100\n`;
        
        if (result.errors.length > 0) {
          report += `**Errors:**\n`;
          result.errors.forEach(error => report += `- ❌ ${error}\n`);
          report += '\n';
        }

        if (result.warnings.length > 0) {
          report += `**Warnings:**\n`;
          result.warnings.forEach(warning => report += `- ⚠️ ${warning}\n`);
          report += '\n';
        }

        if (result.suggestions.length > 0) {
          report += `**Suggestions:**\n`;
          result.suggestions.forEach(suggestion => report += `- 💡 ${suggestion}\n`);
          report += '\n';
        }
      }
    }

    return report;
  }

  async testSystemAccessibility(): Promise<{
    screenReader: boolean;
    reduceMotion: boolean;
    boldText: boolean;
  }> {
    try {
      const [screenReader, reduceMotion, boldText] = await Promise.all([
        AccessibilityInfo.isScreenReaderEnabled(),
        AccessibilityInfo.isReduceMotionEnabled(),
        AccessibilityInfo.isBoldTextEnabled(),
      ]);

      return { screenReader, reduceMotion, boldText };
    } catch (error) {
      console.error('Failed to test system accessibility:', error);
      return { screenReader: false, reduceMotion: false, boldText: false };
    }
  }

  async validateAccessibilityService(): Promise<boolean> {
    try {
      // Test basic service functionality
      const settings = await accessibilityService.getSettings();
      const touchTarget = accessibilityService.getMinimumTouchTarget();
      const scaledSize = accessibilityService.getScaledSize(16);

      return !!(settings && touchTarget && scaledSize);
    } catch (error) {
      console.error('Accessibility service validation failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const accessibilityTester = new AccessibilityTester();

// Helper functions for common accessibility checks
export const checkAccessibilityLabel = (component: any): boolean => {
  return !!(component.accessibilityLabel || component.accessibilityLabelledBy);
};

export const checkTouchTargetSize = (component: any): boolean => {
  const style = component.style || {};
  const minSize = 44;
  
  const width = style.width || style.minWidth || minSize;
  const height = style.height || style.minHeight || minSize;
  
  return width >= minSize && height >= minSize;
};

export const checkColorContrast = (foreground: string, background: string): boolean => {
  // Simplified contrast check - in production use a proper color contrast library
  if (!foreground || !background) return false;
  
  // Basic checks for obvious contrast issues
  if (foreground === background) return false;
  if (foreground.includes('#fff') && background.includes('#fff')) return false;
  if (foreground.includes('#000') && background.includes('#000')) return false;
  
  return true; // Assume good contrast for other cases
};

export const generateAccessibilityProps = (
  label: string,
  role?: string,
  hint?: string,
  state?: any
) => ({
  accessible: true,
  accessibilityLabel: label,
  accessibilityRole: role || 'button',
  accessibilityHint: hint,
  accessibilityState: state,
});

export default {
  AccessibilityTester,
  accessibilityTester,
  wcagTestSuite,
  mobileTestSuite,
  checkAccessibilityLabel,
  checkTouchTargetSize,
  checkColorContrast,
  generateAccessibilityProps,
};
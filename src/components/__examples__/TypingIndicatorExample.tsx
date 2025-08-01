// Example usage of TypingIndicator components
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import {
  TypingIndicator,
  PulseTypingIndicator,
  WaveTypingIndicator,
  BreathingTypingIndicator,
  ProgressTypingIndicator,
} from '../TypingIndicator';
import { theme } from '../../styles/theme';

export const TypingIndicatorExample: React.FC = () => {
  const [isTyping, setIsTyping] = useState(true);
  const [progress, setProgress] = useState(0);

  // Simulate progress for progress indicator
  useEffect(() => {
    if (isTyping) {
      const interval = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + 10;
          if (newProgress >= 100) {
            setIsTyping(false);
            return 0;
          }
          return newProgress;
        });
      }, 500);

      return () => clearInterval(interval);
    }
  }, [isTyping]);

  const toggleTyping = () => {
    setIsTyping(!isTyping);
    setProgress(0);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Typing Indicator Examples</Text>
      
      <TouchableOpacity style={styles.toggleButton} onPress={toggleTyping}>
        <Text style={styles.toggleButtonText}>
          {isTyping ? 'Stop Typing' : 'Start Typing'}
        </Text>
      </TouchableOpacity>

      {/* Basic Typing Indicator */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic Typing Indicator</Text>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Assistant is typing..."
            showAvatar={true}
            animationSpeed="normal"
            size="medium"
            testID="basic-typing"
          />
        </View>
      </View>

      {/* Different Sizes */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Different Sizes</Text>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Small"
            size="small"
            testID="small-typing"
          />
        </View>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Medium"
            size="medium"
            testID="medium-typing"
          />
        </View>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Large"
            size="large"
            testID="large-typing"
          />
        </View>
      </View>

      {/* Different Speeds */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Different Animation Speeds</Text>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Slow animation"
            animationSpeed="slow"
            testID="slow-typing"
          />
        </View>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Normal animation"
            animationSpeed="normal"
            testID="normal-typing"
          />
        </View>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Fast animation"
            animationSpeed="fast"
            testID="fast-typing"
          />
        </View>
      </View>

      {/* Pulse Variant */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pulse Typing Indicator</Text>
        <View style={styles.indicatorContainer}>
          <PulseTypingIndicator
            isVisible={isTyping}
            message="Pulsing indicator"
            testID="pulse-typing"
          />
        </View>
      </View>

      {/* Wave Variant */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Wave Typing Indicator</Text>
        <View style={styles.indicatorContainer}>
          <WaveTypingIndicator
            isVisible={isTyping}
            message="Wave animation"
            testID="wave-typing"
          />
        </View>
      </View>

      {/* Breathing Variant */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Breathing Typing Indicator</Text>
        <View style={styles.indicatorContainer}>
          <BreathingTypingIndicator
            isVisible={isTyping}
            message="Breathing animation"
            testID="breathing-typing"
          />
        </View>
      </View>

      {/* Progress Variant */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Progress Typing Indicator</Text>
        <View style={styles.indicatorContainer}>
          <ProgressTypingIndicator
            isVisible={isTyping}
            message="Generating response..."
            progress={progress}
            showProgress={true}
            testID="progress-typing"
          />
        </View>
      </View>

      {/* Custom Dot Count */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Custom Dot Count</Text>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="5 dots"
            dotCount={5}
            testID="five-dot-typing"
          />
        </View>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="2 dots"
            dotCount={2}
            testID="two-dot-typing"
          />
        </View>
      </View>

      {/* Without Avatar */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Without Avatar</Text>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="No avatar shown"
            showAvatar={false}
            testID="no-avatar-typing"
          />
        </View>
      </View>

      {/* Accessibility Demo */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Accessibility Features</Text>
        <Text style={styles.description}>
          All typing indicators include proper accessibility labels and announcements for screen readers.
          They announce when typing starts and stops, and provide context about the AI's status.
        </Text>
        <View style={styles.indicatorContainer}>
          <TypingIndicator
            isVisible={isTyping}
            message="Accessible typing indicator"
            testID="accessible-typing"
          />
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  content: {
    padding: theme.spacing.md,
  },

  title: {
    fontSize: theme.typography.sizes.xxl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
  },

  toggleButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    alignSelf: 'center',
    marginBottom: theme.spacing.lg,
    ...theme.shadows.sm,
  },

  toggleButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
  },

  section: {
    marginBottom: theme.spacing.lg,
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
  },

  sectionTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },

  description: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.sm * 1.4,
    marginBottom: theme.spacing.md,
  },

  indicatorContainer: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
  },
});

// Performance comparison example
export const TypingIndicatorPerformanceExample: React.FC = () => {
  const [activeIndicators, setActiveIndicators] = useState(1);
  const [isRunning, setIsRunning] = useState(false);

  const handleStartTest = () => {
    setIsRunning(true);
    setTimeout(() => setIsRunning(false), 10000); // Run for 10 seconds
  };

  const indicators = Array.from({ length: activeIndicators }, (_, index) => (
    <TypingIndicator
      key={index}
      isVisible={isRunning}
      message={`Indicator ${index + 1}`}
      testID={`performance-indicator-${index}`}
    />
  ));

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Performance Test</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Active Indicators: {activeIndicators}
        </Text>
        
        <View style={performanceStyles.controls}>
          <TouchableOpacity
            style={performanceStyles.button}
            onPress={() => setActiveIndicators(Math.max(1, activeIndicators - 1))}
          >
            <Text style={performanceStyles.buttonText}>-</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={performanceStyles.button}
            onPress={() => setActiveIndicators(Math.min(20, activeIndicators + 1))}
          >
            <Text style={performanceStyles.buttonText}>+</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[performanceStyles.button, performanceStyles.startButton]}
            onPress={handleStartTest}
            disabled={isRunning}
          >
            <Text style={performanceStyles.buttonText}>
              {isRunning ? 'Running...' : 'Start Test'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={performanceStyles.indicatorsContainer}>
        {indicators}
      </ScrollView>
    </View>
  );
};

const performanceStyles = StyleSheet.create({
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },

  button: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    minWidth: 50,
    alignItems: 'center',
  },

  startButton: {
    backgroundColor: theme.colors.success,
    paddingHorizontal: theme.spacing.lg,
  },

  buttonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
  },

  indicatorsContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
  },
});
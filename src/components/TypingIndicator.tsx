import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import { theme } from '../styles/theme';

export interface TypingIndicatorProps {
  isVisible?: boolean;
  message?: string;
  showAvatar?: boolean;
  animationSpeed?: 'slow' | 'normal' | 'fast';
  dotCount?: number;
  size?: 'small' | 'medium' | 'large';
  testID?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  isVisible = true,
  message = 'Assistant is typing',
  showAvatar = true,
  animationSpeed = 'normal',
  dotCount = 3,
  size = 'medium',
  testID,
}) => {
  // Animation values for each dot
  const dotAnimations = useRef(
    Array.from({ length: dotCount }, () => new Animated.Value(0.4))
  ).current;

  // Animation timing based on speed
  const getAnimationDuration = () => {
    switch (animationSpeed) {
      case 'slow': return 800;
      case 'fast': return 400;
      case 'normal':
      default: return 600;
    }
  };

  // Start dot animations
  useEffect(() => {
    if (!isVisible) {
      // Reset animations when not visible
      dotAnimations.forEach(anim => anim.setValue(0.4));
      return;
    }

    const duration = getAnimationDuration();
    const delay = duration / dotCount;

    // Create staggered animation for each dot
    const animations = dotAnimations.map((anim, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: duration / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.4,
            duration: duration / 2,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
    );

    // Start all animations
    animations.forEach(animation => animation.start());

    // Cleanup function
    return () => {
      animations.forEach(animation => animation.stop());
    };
  }, [isVisible, dotAnimations, dotCount, animationSpeed]);

  // Get size-based styles
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: styles.containerSmall,
          dot: styles.dotSmall,
          text: styles.textSmall,
          avatar: styles.avatarSmall,
        };
      case 'large':
        return {
          container: styles.containerLarge,
          dot: styles.dotLarge,
          text: styles.textLarge,
          avatar: styles.avatarLarge,
        };
      case 'medium':
      default:
        return {
          container: styles.containerMedium,
          dot: styles.dotMedium,
          text: styles.textMedium,
          avatar: styles.avatarMedium,
        };
    }
  };

  const sizeStyles = getSizeStyles();

  if (!isVisible) {
    return null;
  }

  return (
    <View 
      style={[styles.container, sizeStyles.container]}
      testID={testID}
      accessible={true}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      accessibilityHint="AI is generating a response"
    >
      {/* Avatar */}
      {showAvatar && (
        <View 
          style={[styles.avatar, sizeStyles.avatar]}
          accessible={true}
          accessibilityLabel="Assistant avatar"
          accessibilityRole="image"
        >
          <Text style={[styles.avatarText, sizeStyles.text]}>🤖</Text>
        </View>
      )}

      {/* Typing bubble */}
      <View style={styles.bubble}>
        {/* Message text */}
        {message && (
          <Text 
            style={[styles.messageText, sizeStyles.text]}
            accessible={false} // Handled by container accessibility
          >
            {message}
          </Text>
        )}

        {/* Animated dots */}
        <View 
          style={styles.dotsContainer}
          accessible={false} // Handled by container accessibility
        >
          {dotAnimations.map((anim, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                sizeStyles.dot,
                {
                  opacity: anim,
                  transform: [
                    {
                      scale: anim.interpolate({
                        inputRange: [0.4, 1],
                        outputRange: [0.8, 1.2],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },

  containerSmall: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs / 2,
  },

  containerMedium: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
  },

  containerLarge: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },

  avatar: {
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },

  avatarSmall: {
    marginRight: theme.spacing.xs / 2,
    marginBottom: theme.spacing.xs / 2,
  },

  avatarMedium: {
    marginRight: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },

  avatarLarge: {
    marginRight: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },

  avatarText: {
    fontSize: theme.typography.sizes.md,
    opacity: 0.6,
  },

  bubble: {
    backgroundColor: theme.colors.chat.assistantBubble,
    borderRadius: theme.borderRadius.lg,
    borderBottomLeftRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    ...theme.shadows.sm,
    minHeight: 48,
    justifyContent: 'center',
  },

  messageText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.tertiary,
    fontStyle: 'italic',
    marginBottom: theme.spacing.xs,
  },

  textSmall: {
    fontSize: theme.typography.sizes.xs,
  },

  textMedium: {
    fontSize: theme.typography.sizes.sm,
  },

  textLarge: {
    fontSize: theme.typography.sizes.md,
  },

  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
  },

  dot: {
    backgroundColor: theme.colors.text.tertiary,
    borderRadius: 4,
    marginHorizontal: 2,
  },

  dotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
  },

  dotMedium: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 2,
  },

  dotLarge: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginHorizontal: 3,
  },
});

// Pulse typing indicator variant
export const PulseTypingIndicator: React.FC<TypingIndicatorProps> = (props) => {
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!props.isVisible) {
      pulseAnimation.setValue(1);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 0.6,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [props.isVisible, pulseAnimation]);

  if (!props.isVisible) {
    return null;
  }

  return (
    <View style={[styles.container, styles.containerMedium]}>
      {props.showAvatar && (
        <View style={[styles.avatar, styles.avatarMedium]}>
          <Text style={[styles.avatarText, styles.textMedium]}>🤖</Text>
        </View>
      )}

      <Animated.View
        style={[
          styles.bubble,
          {
            opacity: pulseAnimation,
            transform: [
              {
                scale: pulseAnimation.interpolate({
                  inputRange: [0.6, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
          },
        ]}
        accessible={true}
        accessibilityRole="progressbar"
        accessibilityLabel={props.message || 'Assistant is typing'}
      >
        <Text style={[styles.messageText, styles.textMedium]}>
          {props.message || 'Thinking...'}
        </Text>
      </Animated.View>
    </View>
  );
};

// Wave typing indicator variant
export const WaveTypingIndicator: React.FC<TypingIndicatorProps> = (props) => {
  const waveAnimations = useRef(
    Array.from({ length: 5 }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    if (!props.isVisible) {
      waveAnimations.forEach(anim => anim.setValue(0));
      return;
    }

    const animations = waveAnimations.map((anim, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(index * 100),
          Animated.timing(anim, {
            toValue: 1,
            duration: 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ])
      )
    );

    animations.forEach(animation => animation.start());

    return () => {
      animations.forEach(animation => animation.stop());
    };
  }, [props.isVisible, waveAnimations]);

  if (!props.isVisible) {
    return null;
  }

  return (
    <View style={[styles.container, styles.containerMedium]}>
      {props.showAvatar && (
        <View style={[styles.avatar, styles.avatarMedium]}>
          <Text style={[styles.avatarText, styles.textMedium]}>🤖</Text>
        </View>
      )}

      <View
        style={styles.bubble}
        accessible={true}
        accessibilityRole="progressbar"
        accessibilityLabel={props.message || 'Assistant is typing'}
      >
        <View style={waveStyles.waveContainer}>
          {waveAnimations.map((anim, index) => (
            <Animated.View
              key={index}
              style={[
                waveStyles.waveDot,
                {
                  transform: [
                    {
                      translateY: anim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -8],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const waveStyles = StyleSheet.create({
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
  },

  waveDot: {
    width: 4,
    height: 12,
    backgroundColor: theme.colors.text.tertiary,
    borderRadius: 2,
    marginHorizontal: 1,
  },
});

// Breathing typing indicator variant
export const BreathingTypingIndicator: React.FC<TypingIndicatorProps> = (props) => {
  const breathingAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!props.isVisible) {
      breathingAnimation.setValue(1);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(breathingAnimation, {
          toValue: 1.1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breathingAnimation, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [props.isVisible, breathingAnimation]);

  if (!props.isVisible) {
    return null;
  }

  return (
    <View style={[styles.container, styles.containerMedium]}>
      {props.showAvatar && (
        <Animated.View 
          style={[
            styles.avatar, 
            styles.avatarMedium,
            {
              transform: [{ scale: breathingAnimation }],
            },
          ]}
        >
          <Text style={[styles.avatarText, styles.textMedium]}>🤖</Text>
        </Animated.View>
      )}

      <View
        style={styles.bubble}
        accessible={true}
        accessibilityRole="progressbar"
        accessibilityLabel={props.message || 'Assistant is typing'}
      >
        <Text style={[styles.messageText, styles.textMedium]}>
          {props.message || 'Processing...'}
        </Text>
        
        <View style={breathingStyles.dotsContainer}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Animated.View
              key={index}
              style={[
                styles.dot,
                styles.dotMedium,
                {
                  transform: [
                    {
                      scale: breathingAnimation.interpolate({
                        inputRange: [1, 1.1],
                        outputRange: [0.8, 1.2],
                      }),
                    },
                  ],
                  opacity: breathingAnimation.interpolate({
                    inputRange: [1, 1.1],
                    outputRange: [0.6, 1],
                  }),
                },
              ]}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const breathingStyles = StyleSheet.create({
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
  },
});

// Typing indicator with progress
export const ProgressTypingIndicator: React.FC<TypingIndicatorProps & {
  progress?: number;
  showProgress?: boolean;
}> = ({
  progress = 0,
  showProgress = false,
  ...props
}) => {
  const progressAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showProgress) {
      Animated.timing(progressAnimation, {
        toValue: progress,
        duration: 300,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start();
    }
  }, [progress, showProgress, progressAnimation]);

  if (!props.isVisible) {
    return null;
  }

  return (
    <View style={[styles.container, styles.containerMedium]}>
      {props.showAvatar && (
        <View style={[styles.avatar, styles.avatarMedium]}>
          <Text style={[styles.avatarText, styles.textMedium]}>🤖</Text>
        </View>
      )}

      <View
        style={styles.bubble}
        accessible={true}
        accessibilityRole="progressbar"
        accessibilityLabel={`${props.message || 'Assistant is typing'}, ${Math.round(progress * 100)}% complete`}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      >
        <Text style={[styles.messageText, styles.textMedium]}>
          {props.message || 'Generating response...'}
        </Text>
        
        {showProgress && (
          <View style={progressStyles.progressContainer}>
            <View style={progressStyles.progressTrack}>
              <Animated.View
                style={[
                  progressStyles.progressFill,
                  {
                    width: progressAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
            <Text style={progressStyles.progressText}>
              {Math.round(progress * 100)}%
            </Text>
          </View>
        )}

        {!showProgress && <TypingIndicator {...props} showAvatar={false} />}
      </View>
    </View>
  );
};

const progressStyles = StyleSheet.create({
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: theme.spacing.xs,
  },

  progressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: theme.colors.background.tertiary,
    borderRadius: 2,
    marginRight: theme.spacing.sm,
  },

  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
  },

  progressText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.weights.medium,
    minWidth: 35,
    textAlign: 'right',
  },
});
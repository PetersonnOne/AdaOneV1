// Example usage of PerformanceScreen
import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { PerformanceScreen } from '../PerformanceScreen';
import { theme } from '../../styles/theme';

export const PerformanceScreenExample: React.FC = () => {
  const mockNavigation = {
    goBack: () => {
      Alert.alert('Navigation', 'Going back...');
    },
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PerformanceScreen Example</Text>
      
      <View style={styles.screenContainer}>
        <PerformanceScreen
          navigation={mockNavigation}
          showBackButton={true}
          testID="example-performance-screen"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  title: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
    textAlign: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  screenContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
});

// Standalone example without navigation
export const StandalonePerformanceScreenExample: React.FC = () => {
  return (
    <View style={styles.container}>
      <PerformanceScreen
        showBackButton={false}
        testID="standalone-performance-screen"
      />
    </View>
  );
};
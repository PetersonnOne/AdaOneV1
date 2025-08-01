// Example usage of SettingsScreen
import React from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { SettingsScreen } from '../SettingsScreen';
import { theme } from '../../styles/theme';

export const SettingsScreenExample: React.FC = () => {
  const mockNavigation = {
    goBack: () => {
      Alert.alert('Navigation', 'Going back...');
    },
    addListener: (event: string, callback: any) => {
      // Mock navigation listener
      return () => {}; // Unsubscribe function
    },
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SettingsScreen Example</Text>
      
      <View style={styles.screenContainer}>
        <SettingsScreen
          navigation={mockNavigation}
          showBackButton={true}
          testID="example-settings-screen"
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
export const StandaloneSettingsScreenExample: React.FC = () => {
  return (
    <View style={styles.container}>
      <SettingsScreen
        showBackButton={false}
        testID="standalone-settings-screen"
      />
    </View>
  );
};
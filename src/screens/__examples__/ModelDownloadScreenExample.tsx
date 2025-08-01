// Example usage of ModelDownloadScreen
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { ModelDownloadScreen } from '../ModelDownloadScreen';
import { theme } from '../../styles/theme';

export const ModelDownloadScreenExample: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<string>('');

  const handleModelSelected = (modelId: string) => {
    setSelectedModel(modelId);
    Alert.alert('Model Selected', `Selected model: ${modelId}`);
  };

  const mockNavigation = {
    goBack: () => {
      Alert.alert('Navigation', 'Going back...');
    },
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ModelDownloadScreen Example</Text>
      
      {selectedModel && (
        <View style={styles.statusContainer}>
          <Text style={styles.statusText}>Selected Model: {selectedModel}</Text>
        </View>
      )}

      <View style={styles.screenContainer}>
        <ModelDownloadScreen
          navigation={mockNavigation}
          onModelSelected={handleModelSelected}
          showBackButton={true}
          testID="example-model-download-screen"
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

  statusContainer: {
    backgroundColor: theme.colors.primary + '20',
    padding: theme.spacing.sm,
    margin: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
  },

  statusText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.medium,
    textAlign: 'center',
  },

  screenContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },
});

// Standalone example without navigation
export const StandaloneModelDownloadExample: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<string>('');

  const handleModelSelected = (modelId: string) => {
    setSelectedModel(modelId);
    console.log('Model selected:', modelId);
  };

  return (
    <View style={styles.container}>
      <ModelDownloadScreen
        onModelSelected={handleModelSelected}
        showBackButton={false}
        testID="standalone-model-download"
      />
    </View>
  );
};
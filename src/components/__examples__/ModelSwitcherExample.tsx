// Example usage of ModelSwitcher component
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { 
  ModelSwitcher, 
  EnhancedModelSwitcher, 
  CompactModelSwitcher,
  modelSwitcherUtils 
} from '../ModelSwitcher';
import { ModelInfo } from '../../types';
import { theme } from '../../styles/theme';

export const ModelSwitcherExample: React.FC = () => {
  const [currentModel, setCurrentModel] = useState<string>('gemma-2b-it');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [availableModels, setAvailableModels] = useState<ModelInfo[]>([
    {
      id: 'gemma-2b-it',
      name: 'Gemma 2B Instruct',
      size: '2.3GB',
      description: 'Lightweight model optimized for mobile devices with fast inference and low memory usage.',
      url: 'https://example.com/gemma-2b-it',
      isInstalled: true,
      version: '1.0.0',
      memoryRequirement: 2048,
      performanceTarget: {
        maxResponseTime: 2000,
        maxMemoryUsage: 2048,
        tokensPerSecond: 25,
      },
    },
    {
      id: 'gemma-7b-it',
      name: 'Gemma 7B Instruct',
      size: '6.8GB',
      description: 'Larger model with improved accuracy and reasoning capabilities for complex tasks.',
      url: 'https://example.com/gemma-7b-it',
      isInstalled: false,
      version: '1.0.0',
      memoryRequirement: 4096,
      performanceTarget: {
        maxResponseTime: 5000,
        maxMemoryUsage: 4096,
        tokensPerSecond: 15,
      },
    },
    {
      id: 'gemma-2b-base',
      name: 'Gemma 2B Base',
      size: '2.1GB',
      description: 'Base model without instruction tuning, suitable for fine-tuning and research.',
      url: 'https://example.com/gemma-2b-base',
      isInstalled: true,
      version: '1.0.0',
      memoryRequirement: 2048,
      performanceTarget: {
        maxResponseTime: 2000,
        maxMemoryUsage: 2048,
        tokensPerSecond: 25,
      },
    },
    {
      id: 'gemma-7b-base',
      name: 'Gemma 7B Base',
      size: '6.5GB',
      description: 'Larger base model with enhanced capabilities for advanced use cases.',
      url: 'https://example.com/gemma-7b-base',
      isInstalled: false,
      version: '1.0.0',
      memoryRequirement: 4096,
      performanceTarget: {
        maxResponseTime: 5000,
        maxMemoryUsage: 4096,
        tokensPerSecond: 15,
      },
    },
  ]);

  const handleModelChange = (modelId: string) => {
    console.log('Model changed to:', modelId);
    setCurrentModel(modelId);
    
    // Simulate download if model is not installed
    const model = availableModels.find(m => m.id === modelId);
    if (model && !model.isInstalled) {
      simulateDownload(modelId);
    }
  };

  const simulateDownload = (modelId: string) => {
    setIsDownloading(true);
    setDownloadProgress(0);

    const interval = setInterval(() => {
      setDownloadProgress(prev => {
        const newProgress = prev + 10;
        if (newProgress >= 100) {
          clearInterval(interval);
          setIsDownloading(false);
          
          // Mark model as installed
          setAvailableModels(models => 
            models.map(m => 
              m.id === modelId ? { ...m, isInstalled: true } : m
            )
          );
          
          Alert.alert('Download Complete', `${modelId} has been downloaded successfully!`);
          return 100;
        }
        return newProgress;
      });
    }, 500);
  };

  const handleToggleInstallation = (modelId: string) => {
    setAvailableModels(models => 
      models.map(m => 
        m.id === modelId ? { ...m, isInstalled: !m.isInstalled } : m
      )
    );
  };

  const getStorageInfo = () => {
    const totalStorage = modelSwitcherUtils.getTotalStorageUsed(availableModels);
    const installedCount = availableModels.filter(m => m.isInstalled).length;
    
    Alert.alert(
      'Storage Information',
      `Installed Models: ${installedCount}/${availableModels.length}\n` +
      `Total Storage Used: ${totalStorage}\n` +
      `Available Models: ${availableModels.map(m => `${m.name} (${m.isInstalled ? 'Installed' : 'Not Installed'})`).join(', ')}`
    );
  };

  const getRecommendation = () => {
    const recommended = modelSwitcherUtils.getRecommendedModel(availableModels, 4000); // 4GB device
    if (recommended) {
      Alert.alert(
        'Model Recommendation',
        `Recommended model for your device: ${recommended.name}\n\n${recommended.description}`
      );
    } else {
      Alert.alert('No Recommendation', 'No suitable model found for your device.');
    }
  };

  const checkSwitchRecommendation = () => {
    const recommendation = modelSwitcherUtils.shouldRecommendSwitch(
      currentModel,
      availableModels,
      15, // Low battery (15%)
      0.9  // High memory pressure (90%)
    );

    if (recommendation.shouldSwitch) {
      Alert.alert(
        'Switch Recommendation',
        `${recommendation.reason}\n\nRecommended: ${availableModels.find(m => m.id === recommendation.recommendedModel)?.name}`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Switch', 
            onPress: () => recommendation.recommendedModel && handleModelChange(recommendation.recommendedModel)
          }
        ]
      );
    } else {
      Alert.alert('No Switch Needed', 'Current model is optimal for your device state.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>ModelSwitcher Examples</Text>

      {/* Current Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <Text style={styles.info}>Selected Model: {currentModel}</Text>
        <Text style={styles.info}>
          Model Name: {availableModels.find(m => m.id === currentModel)?.name || 'Unknown'}
        </Text>
        <Text style={styles.info}>Downloading: {isDownloading ? 'Yes' : 'No'}</Text>
        {isDownloading && (
          <Text style={styles.info}>Progress: {downloadProgress}%</Text>
        )}
      </View>

      {/* Controls */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Controls</Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.button} onPress={getStorageInfo}>
            <Text style={styles.buttonText}>Storage Info</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={getRecommendation}>
            <Text style={styles.buttonText}>Get Recommendation</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.button} onPress={checkSwitchRecommendation}>
            <Text style={styles.buttonText}>Check Switch</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.button} 
            onPress={() => handleToggleInstallation('gemma-7b-it')}
          >
            <Text style={styles.buttonText}>Toggle 7B Install</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Basic ModelSwitcher */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic ModelSwitcher</Text>
        <View style={styles.componentContainer}>
          <ModelSwitcher
            availableModels={availableModels}
            currentModel={currentModel}
            onModelChange={handleModelChange}
            downloadProgress={downloadProgress}
            isDownloading={isDownloading}
            showDetailedInfo={true}
            testID="basic-model-switcher"
          />
        </View>
      </View>

      {/* Enhanced ModelSwitcher */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Enhanced ModelSwitcher</Text>
        <View style={styles.componentContainer}>
          <EnhancedModelSwitcher
            availableModels={availableModels}
            currentModel={currentModel}
            onModelChange={handleModelChange}
            downloadProgress={downloadProgress}
            isDownloading={isDownloading}
            showDetailedInfo={true}
            showPerformanceInfo={true}
            showStorageInfo={true}
            onModelInfo={(modelId) => console.log('Model info requested:', modelId)}
            testID="enhanced-model-switcher"
          />
        </View>
      </View>

      {/* Compact ModelSwitcher */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Compact ModelSwitcher</Text>
        <View style={styles.componentContainer}>
          <CompactModelSwitcher
            availableModels={availableModels}
            currentModel={currentModel}
            onModelChange={handleModelChange}
            downloadProgress={downloadProgress}
            isDownloading={isDownloading}
            testID="compact-model-switcher"
          />
        </View>
      </View>

      {/* Disabled State */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Disabled State</Text>
        <View style={styles.componentContainer}>
          <ModelSwitcher
            availableModels={availableModels}
            currentModel={currentModel}
            onModelChange={handleModelChange}
            downloadProgress={downloadProgress}
            isDownloading={isDownloading}
            disabled={true}
            testID="disabled-model-switcher"
          />
        </View>
      </View>

      {/* Empty State */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Empty State</Text>
        <View style={styles.componentContainer}>
          <ModelSwitcher
            availableModels={[]}
            currentModel=""
            onModelChange={handleModelChange}
            testID="empty-model-switcher"
          />
        </View>
      </View>

      {/* Model Statistics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Model Statistics</Text>
        <Text style={styles.info}>
          Total Models: {availableModels.length}
        </Text>
        <Text style={styles.info}>
          Installed: {availableModels.filter(m => m.isInstalled).length}
        </Text>
        <Text style={styles.info}>
          Total Storage: {modelSwitcherUtils.getTotalStorageUsed(availableModels)}
        </Text>
        <Text style={styles.info}>
          Recommended: {modelSwitcherUtils.getRecommendedModel(availableModels, 4000)?.name || 'None'}
        </Text>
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

  section: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },

  sectionTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  info: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },

  button: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },

  buttonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  componentContainer: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    minHeight: 200,
  },
});

// Performance testing example
export const ModelSwitcherPerformanceExample: React.FC = () => {
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [currentModel, setCurrentModel] = useState<string>('');
  const [switchCount, setSwitchCount] = useState(0);
  const [averageSwitchTime, setAverageSwitchTime] = useState(0);

  useEffect(() => {
    // Generate many models for performance testing
    const generatedModels: ModelInfo[] = [];
    for (let i = 1; i <= 20; i++) {
      generatedModels.push({
        id: `test-model-${i}`,
        name: `Test Model ${i}`,
        size: `${(Math.random() * 5 + 1).toFixed(1)}GB`,
        description: `Test model ${i} for performance testing with various capabilities.`,
        url: `https://example.com/test-model-${i}`,
        isInstalled: Math.random() > 0.5,
        version: '1.0.0',
        memoryRequirement: Math.floor(Math.random() * 4000 + 1000),
        performanceTarget: {
          maxResponseTime: Math.floor(Math.random() * 3000 + 1000),
          maxMemoryUsage: Math.floor(Math.random() * 4000 + 1000),
          tokensPerSecond: Math.floor(Math.random() * 20 + 10),
        },
      });
    }
    setModels(generatedModels);
    setCurrentModel(generatedModels[0]?.id || '');
  }, []);

  const handleModelChange = (modelId: string) => {
    const startTime = Date.now();
    
    // Simulate model switching delay
    setTimeout(() => {
      const endTime = Date.now();
      const switchTime = endTime - startTime;
      
      setSwitchCount(prev => prev + 1);
      setAverageSwitchTime(prev => (prev * (switchCount) + switchTime) / (switchCount + 1));
      setCurrentModel(modelId);
    }, Math.random() * 1000 + 500); // 500-1500ms delay
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Performance Test</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Performance Metrics</Text>
        <Text style={styles.info}>Total Models: {models.length}</Text>
        <Text style={styles.info}>Model Switches: {switchCount}</Text>
        <Text style={styles.info}>Average Switch Time: {averageSwitchTime.toFixed(0)}ms</Text>
        <Text style={styles.info}>Current Model: {currentModel}</Text>
      </View>

      <View style={styles.componentContainer}>
        <ModelSwitcher
          availableModels={models}
          currentModel={currentModel}
          onModelChange={handleModelChange}
          showDetailedInfo={false}
          testID="performance-model-switcher"
        />
      </View>
    </View>
  );
};
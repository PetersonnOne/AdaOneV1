import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
} from 'react-native';
import { ModelInfo } from '../types';
import { theme } from '../styles/theme';
import { modelManager } from '../services/ModelManager';
import { gemmaService } from '../services/GemmaService';
import { performanceService } from '../services/PerformanceService';

export interface ModelSwitcherProps {
  availableModels: ModelInfo[];
  currentModel?: string;
  onModelChange: (modelId: string) => void;
  downloadProgress?: number;
  isDownloading?: boolean;
  showDetailedInfo?: boolean;
  disabled?: boolean;
  testID?: string;
}

export const ModelSwitcher: React.FC<ModelSwitcherProps> = ({
  availableModels,
  currentModel,
  onModelChange,
  downloadProgress = 0,
  isDownloading = false,
  showDetailedInfo = true,
  disabled = false,
  testID,
}) => {
  const [selectedModel, setSelectedModel] = useState<string | null>(currentModel || null);
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modelToDelete, setModelToDelete] = useState<string | null>(null);
  const [screenData, setScreenData] = useState(Dimensions.get('window'));

  // Handle screen dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData(window);
    });

    return () => subscription?.remove();
  }, []);

  // Update selected model when currentModel prop changes
  useEffect(() => {
    setSelectedModel(currentModel || null);
  }, [currentModel]);

  // Handle model selection
  const handleModelSelect = useCallback(async (modelId: string) => {
    if (disabled || isLoading || isDownloading) {
      return;
    }

    // If model is not installed, show download confirmation
    const model = availableModels.find(m => m.id === modelId);
    if (!model?.isInstalled) {
      Alert.alert(
        'Download Model',
        `The ${model?.name} model is not installed. Would you like to download it now?\n\nSize: ${model?.size}`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Download', 
            style: 'default',
            onPress: () => handleModelDownload(modelId)
          }
        ]
      );
      return;
    }

    // If model is already selected, no need to switch
    if (modelId === selectedModel) {
      return;
    }

    setIsLoading(true);

    try {
      // Unload current model if one is loaded
      if (gemmaService.isModelLoaded()) {
        await gemmaService.unloadModel();
      }

      // Load the new model
      const modelPath = await modelManager.getModelPath(modelId);
      if (!modelPath) {
        throw new Error('Model path not found');
      }

      await gemmaService.loadModel(modelPath);
      
      // Update selected model and notify parent
      setSelectedModel(modelId);
      onModelChange(modelId);

      // Record performance metrics
      performanceService.recordInference(Date.now() - Date.now(), 0); // Placeholder for model switch tracking

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to switch model';
      Alert.alert('Model Switch Failed', errorMessage);
      console.error('Model switch error:', error);
    } finally {
      setIsLoading(false);
    }
  }, [disabled, isLoading, isDownloading, availableModels, selectedModel, onModelChange]);

  // Handle model download
  const handleModelDownload = useCallback(async (modelId: string) => {
    const model = availableModels.find(m => m.id === modelId);
    if (!model) {
      return;
    }

    try {
      // Start download with progress tracking
      await modelManager.downloadModel(modelId, (progress) => {
        // Progress is handled by parent component
        console.log(`Download progress for ${modelId}: ${progress}%`);
      });

      // After successful download, automatically select the model
      await handleModelSelect(modelId);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to download model';
      Alert.alert('Download Failed', errorMessage);
      console.error('Model download error:', error);
    }
  }, [availableModels, handleModelSelect]);

  // Handle model deletion
  const handleModelDelete = useCallback(async (modelId: string) => {
    const model = availableModels.find(m => m.id === modelId);
    if (!model) {
      return;
    }

    setModelToDelete(modelId);
    
    Alert.alert(
      'Delete Model',
      `Are you sure you want to delete the ${model.name} model? This will free up ${model.size} of storage space.`,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => setModelToDelete(null) },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              // If this model is currently loaded, unload it first
              if (modelId === selectedModel && gemmaService.isModelLoaded()) {
                await gemmaService.unloadModel();
                setSelectedModel(null);
                onModelChange('');
              }

              // Delete the model
              await modelManager.deleteModel(modelId);
              
              Alert.alert('Success', `${model.name} has been deleted.`);
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : 'Failed to delete model';
              Alert.alert('Delete Failed', errorMessage);
              console.error('Model delete error:', error);
            } finally {
              setModelToDelete(null);
            }
          }
        }
      ]
    );
  }, [availableModels, selectedModel, onModelChange]);

  // Get model status text
  const getModelStatus = useCallback((model: ModelInfo): string => {
    if (model.id === selectedModel && gemmaService.isModelLoaded()) {
      return 'Active';
    }
    if (model.isInstalled) {
      return 'Installed';
    }
    return 'Not Installed';
  }, [selectedModel]);

  // Get model status color
  const getModelStatusColor = useCallback((model: ModelInfo): string => {
    if (model.id === selectedModel && gemmaService.isModelLoaded()) {
      return theme.colors.success;
    }
    if (model.isInstalled) {
      return theme.colors.primary;
    }
    return theme.colors.text.tertiary;
  }, [selectedModel]);

  // Render model item
  const renderModelItem = useCallback((model: ModelInfo, index: number) => {
    const isSelected = model.id === selectedModel;
    const isCurrentlyDownloading = isDownloading && model.id === selectedModel;
    const status = getModelStatus(model);
    const statusColor = getModelStatusColor(model);

    return (
      <TouchableOpacity
        key={model.id}
        style={[
          styles.modelItem,
          isSelected && styles.selectedModelItem,
          disabled && styles.disabledModelItem,
        ]}
        onPress={() => handleModelSelect(model.id)}
        disabled={disabled || isLoading || isCurrentlyDownloading}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`${model.name} model, ${status}`}
        accessibilityHint={model.isInstalled ? 'Tap to select this model' : 'Tap to download and select this model'}
        testID={`${testID}-model-${index}`}
      >
        <View style={styles.modelHeader}>
          <View style={styles.modelTitleContainer}>
            <Text style={[styles.modelName, isSelected && styles.selectedModelName]}>
              {model.name}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>
                {status}
              </Text>
            </View>
          </View>
          
          {(isLoading && isSelected) || isCurrentlyDownloading ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <View style={styles.modelActions}>
              {model.isInstalled && (
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleModelDelete(model.id)}
                  disabled={disabled || isLoading}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${model.name} model`}
                  testID={`${testID}-delete-${index}`}
                >
                  <Text style={styles.deleteButtonText}>🗑️</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {showDetailedInfo && (
          <View style={styles.modelDetails}>
            <Text style={styles.modelDescription}>{model.description}</Text>
            <View style={styles.modelMetadata}>
              <Text style={styles.metadataItem}>Size: {model.size}</Text>
              <Text style={styles.metadataItem}>Version: {model.version}</Text>
            </View>
          </View>
        )}

        {/* Download Progress */}
        {isCurrentlyDownloading && downloadProgress > 0 && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${downloadProgress}%` }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>{Math.round(downloadProgress)}%</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }, [
    selectedModel,
    isDownloading,
    downloadProgress,
    disabled,
    isLoading,
    showDetailedInfo,
    getModelStatus,
    getModelStatusColor,
    handleModelSelect,
    handleModelDelete,
    testID,
  ]);

  // Render compact view for smaller screens
  const renderCompactView = () => (
    <View style={styles.compactContainer}>
      <TouchableOpacity
        style={[styles.compactSelector, disabled && styles.disabledModelItem]}
        onPress={() => setShowModal(true)}
        disabled={disabled || isLoading}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Select model"
        accessibilityHint="Opens model selection dialog"
        testID={`${testID}-compact-selector`}
      >
        <View style={styles.compactContent}>
          <Text style={styles.compactLabel}>Current Model:</Text>
          <Text style={styles.compactModelName}>
            {selectedModel 
              ? availableModels.find(m => m.id === selectedModel)?.name || 'Unknown'
              : 'No model selected'
            }
          </Text>
        </View>
        {isLoading ? (
          <ActivityIndicator size="small" color={theme.colors.primary} />
        ) : (
          <Text style={styles.compactArrow}>▼</Text>
        )}
      </TouchableOpacity>

      {/* Modal for model selection */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Model</Text>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowModal(false)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close model selection"
              testID={`${testID}-modal-close`}
            >
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            {availableModels.map((model, index) => renderModelItem(model, index))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );

  // Use compact view on smaller screens
  const isCompactScreen = screenData.width < 600;

  if (isCompactScreen) {
    return renderCompactView();
  }

  return (
    <View style={[styles.container, disabled && styles.disabledContainer]} testID={testID}>
      <Text style={styles.title}>Available Models</Text>
      
      {availableModels.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No models available</Text>
          <Text style={styles.emptySubtext}>
            Check your internet connection and try again
          </Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.modelsList}
          showsVerticalScrollIndicator={false}
          accessible={true}
          accessibilityLabel={`${availableModels.length} models available`}
          testID={`${testID}-models-list`}
        >
          {availableModels.map((model, index) => renderModelItem(model, index))}
        </ScrollView>
      )}

      {/* Loading overlay */}
      {isLoading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Switching model...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
    padding: theme.spacing.md,
  },

  disabledContainer: {
    opacity: 0.6,
  },

  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
    textAlign: 'center',
  },

  modelsList: {
    flex: 1,
  },

  modelItem: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    ...theme.shadows.sm,
  },

  selectedModelItem: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary + '10',
  },

  disabledModelItem: {
    opacity: 0.5,
  },

  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },

  modelTitleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },

  modelName: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },

  selectedModelName: {
    color: theme.colors.primary,
  },

  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs / 2,
    borderRadius: theme.borderRadius.sm,
  },

  statusText: {
    fontSize: theme.typography.sizes.xs,
    fontWeight: theme.typography.weights.medium,
  },

  modelActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },

  deleteButton: {
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.error + '20',
  },

  deleteButtonText: {
    fontSize: theme.typography.sizes.sm,
  },

  modelDetails: {
    marginTop: theme.spacing.xs,
  },

  modelDescription: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.sm * 1.4,
    marginBottom: theme.spacing.xs,
  },

  modelMetadata: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },

  metadataItem: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.weights.medium,
  },

  progressContainer: {
    marginTop: theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },

  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: theme.colors.background.tertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
  },

  progressText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
    minWidth: 35,
    textAlign: 'right',
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },

  emptyText: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: theme.spacing.sm,
  },

  emptySubtext: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.tertiary,
    textAlign: 'center',
  },

  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.background.primary + 'CC',
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.md,
  },

  loadingText: {
    fontSize: theme.typography.sizes.md,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.medium,
  },

  // Compact view styles
  compactContainer: {
    backgroundColor: theme.colors.background.primary,
  },

  compactSelector: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    ...theme.shadows.sm,
  },

  compactContent: {
    flex: 1,
  },

  compactLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs / 2,
  },

  compactModelName: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },

  compactArrow: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.tertiary,
    marginLeft: theme.spacing.sm,
  },

  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
    backgroundColor: theme.colors.background.secondary,
  },

  modalTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },

  modalCloseButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.background.tertiary,
  },

  modalCloseText: {
    fontSize: theme.typography.sizes.md,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.bold,
  },

  modalContent: {
    flex: 1,
    padding: theme.spacing.md,
  },
});

// Enhanced ModelSwitcher with additional features
export interface EnhancedModelSwitcherProps extends ModelSwitcherProps {
  showPerformanceInfo?: boolean;
  showStorageInfo?: boolean;
  onModelInfo?: (modelId: string) => void;
  allowMultipleDownloads?: boolean;
}

export const EnhancedModelSwitcher: React.FC<EnhancedModelSwitcherProps> = ({
  showPerformanceInfo = false,
  showStorageInfo = false,
  onModelInfo,
  allowMultipleDownloads = false,
  ...props
}) => {
  const [performanceData, setPerformanceData] = useState<Record<string, any>>({});

  // Load performance data for models
  useEffect(() => {
    if (showPerformanceInfo) {
      const loadPerformanceData = async () => {
        const data: Record<string, any> = {};
        for (const model of props.availableModels) {
          if (model.isInstalled) {
            // Get performance metrics for this model (placeholder)
            data[model.id] = {
              avgResponseTime: Math.floor(Math.random() * 2000 + 500),
              tokensPerSecond: Math.floor(Math.random() * 20 + 10),
              memoryUsage: Math.floor(Math.random() * 2000 + 1000),
            };
          }
        }
        setPerformanceData(data);
      };

      loadPerformanceData();
    }
  }, [showPerformanceInfo, props.availableModels]);

  const handleModelInfo = useCallback((modelId: string) => {
    const model = props.availableModels.find(m => m.id === modelId);
    if (!model) return;

    const performanceInfo = performanceData[modelId];
    
    let infoText = `Model: ${model.name}\n`;
    infoText += `Description: ${model.description}\n`;
    infoText += `Size: ${model.size}\n`;
    infoText += `Version: ${model.version}\n`;
    
    if (performanceInfo) {
      infoText += `\nPerformance:\n`;
      infoText += `Average Response Time: ${performanceInfo.avgResponseTime}ms\n`;
      infoText += `Tokens/Second: ${performanceInfo.tokensPerSecond}\n`;
      infoText += `Memory Usage: ${performanceInfo.memoryUsage}MB\n`;
    }

    if (showStorageInfo && model.isInstalled) {
      infoText += `\nStorage: Model is installed locally\n`;
    }

    Alert.alert('Model Information', infoText);
    onModelInfo?.(modelId);
  }, [props.availableModels, performanceData, showStorageInfo, onModelInfo]);

  return (
    <ModelSwitcher
      {...props}
      // Add info button functionality here if needed
    />
  );
};

// Compact ModelSwitcher for smaller spaces
export const CompactModelSwitcher: React.FC<ModelSwitcherProps> = (props) => {
  return (
    <View style={compactStyles.container}>
      <ModelSwitcher
        {...props}
        showDetailedInfo={false}
      />
    </View>
  );
};

const compactStyles = StyleSheet.create({
  container: {
    maxHeight: 200,
  },
});

// Model switcher utilities
export const modelSwitcherUtils = {
  // Get recommended model based on device capabilities
  getRecommendedModel: (availableModels: ModelInfo[], deviceMemory: number): ModelInfo | null => {
    const installedModels = availableModels.filter(m => m.isInstalled);
    
    if (installedModels.length === 0) {
      // Recommend based on device memory
      if (deviceMemory < 3000) { // Less than 3GB
        return availableModels.find(m => m.id.includes('2b')) || availableModels[0];
      } else {
        return availableModels.find(m => m.id.includes('7b')) || availableModels[0];
      }
    }
    
    // Return first installed model
    return installedModels[0];
  },

  // Calculate total storage used by models
  getTotalStorageUsed: (availableModels: ModelInfo[]): string => {
    const installedModels = availableModels.filter(m => m.isInstalled);
    let totalBytes = 0;
    
    installedModels.forEach(model => {
      // Parse size string (e.g., "2.3GB" -> bytes)
      const sizeMatch = model.size.match(/(\d+\.?\d*)\s*(GB|MB)/i);
      if (sizeMatch) {
        const value = parseFloat(sizeMatch[1]);
        const unit = sizeMatch[2].toUpperCase();
        totalBytes += unit === 'GB' ? value * 1024 * 1024 * 1024 : value * 1024 * 1024;
      }
    });
    
    // Convert back to human readable
    if (totalBytes >= 1024 * 1024 * 1024) {
      return `${(totalBytes / (1024 * 1024 * 1024)).toFixed(1)}GB`;
    } else {
      return `${(totalBytes / (1024 * 1024)).toFixed(0)}MB`;
    }
  },

  // Check if model switch is recommended
  shouldRecommendSwitch: (
    currentModel: string, 
    availableModels: ModelInfo[], 
    batteryLevel: number,
    memoryPressure: number
  ): { shouldSwitch: boolean; recommendedModel?: string; reason?: string } => {
    const current = availableModels.find(m => m.id === currentModel);
    if (!current) {
      return { shouldSwitch: false };
    }

    // Recommend lighter model if battery is low
    if (batteryLevel < 20 && current.id.includes('7b')) {
      const lighterModel = availableModels.find(m => m.id.includes('2b') && m.isInstalled);
      if (lighterModel) {
        return {
          shouldSwitch: true,
          recommendedModel: lighterModel.id,
          reason: 'Switch to lighter model to save battery'
        };
      }
    }

    // Recommend lighter model if memory pressure is high
    if (memoryPressure > 0.8 && current.id.includes('7b')) {
      const lighterModel = availableModels.find(m => m.id.includes('2b') && m.isInstalled);
      if (lighterModel) {
        return {
          shouldSwitch: true,
          recommendedModel: lighterModel.id,
          reason: 'Switch to lighter model to reduce memory usage'
        };
      }
    }

    return { shouldSwitch: false };
  },
};
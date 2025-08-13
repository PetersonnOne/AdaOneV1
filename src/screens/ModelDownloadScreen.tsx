import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ModelInfo, ModelDownloadProgress, ModelStatus } from '../types';
import { theme } from '../styles/theme';
import { modelManager } from '../services/ModelManager';
import { storageService } from '../services/StorageService';
import { performanceService } from '../services/PerformanceService';

export interface ModelDownloadScreenProps {
  navigation?: any;
  route?: any;
  onModelSelected?: (modelId: string) => void;
  showBackButton?: boolean;
  testID?: string;
}

interface DownloadState {
  [modelId: string]: {
    progress: number;
    status: 'idle' | 'downloading' | 'paused' | 'completed' | 'error';
    error?: string;
    downloadedBytes: number;
    totalBytes: number;
    speed: number;
    timeRemaining: number;
  };
}

export const ModelDownloadScreen: React.FC<ModelDownloadScreenProps> = ({
  navigation,
  route,
  onModelSelected,
  showBackButton = true,
  testID,
}) => {
  const [availableModels, setAvailableModels] = useState<ModelInfo[]>([]);
  const [downloadStates, setDownloadStates] = useState<DownloadState>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [storageInfo, setStorageInfo] = useState({
    totalSpace: 0,
    usedSpace: 0,
    availableSpace: 0,
    modelSpace: 0,
  });
  const [selectedModel, setSelectedModel] = useState<string>('');

  // Refs for tracking downloads
  const downloadIntervals = useRef<Record<string, NodeJS.Timeout>>({});
  const downloadStartTimes = useRef<Record<string, number>>({});

  // Load initial data
  useEffect(() => {
    loadModelsAndStorage();
  }, []);

  // Cleanup intervals on unmount
  useEffect(() => {
    return () => {
      Object.values(downloadIntervals.current).forEach(interval => {
        clearInterval(interval);
      });
    };
  }, []); 
 // Load models and storage information
  const loadModelsAndStorage = useCallback(async () => {
    try {
      setIsLoading(true);

      // Load available models
      const models = await modelManager.getAvailableModels();
      setAvailableModels(models);

      // Load storage information (placeholder)
      const storage = {
        totalSpace: 32 * 1024 * 1024 * 1024, // 32GB
        usedSpace: 8 * 1024 * 1024 * 1024,   // 8GB
        availableSpace: 24 * 1024 * 1024 * 1024, // 24GB
        modelSpace: 2 * 1024 * 1024 * 1024,  // 2GB
      };
      setStorageInfo(storage);

      // Initialize download states for all models
      const initialStates: DownloadState = {};
      models.forEach(model => {
        initialStates[model.id] = {
          progress: 0,
          status: model.isInstalled ? 'completed' : 'idle',
          downloadedBytes: 0,
          totalBytes: 0,
          speed: 0,
          timeRemaining: 0,
        };
      });
      setDownloadStates(initialStates);

    } catch (error) {
      console.error('Failed to load models and storage:', error);
      Alert.alert('Error', 'Failed to load model information. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadModelsAndStorage();
    setIsRefreshing(false);
  }, [loadModelsAndStorage]);

  // Format bytes to human readable
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Get model size in bytes
  const getModelSizeInBytes = (sizeString: string): number => {
    const match = sizeString.match(/^([\d.]+)\s*(GB|MB|KB)$/i);
    if (!match) return 0;
    
    const value = parseFloat(match[1]);
    const unit = match[2].toUpperCase();
    
    switch (unit) {
      case 'GB': return value * 1024 * 1024 * 1024;
      case 'MB': return value * 1024 * 1024;
      case 'KB': return value * 1024;
      default: return value;
    }
  };

  // Format time remaining
  const formatTimeRemaining = (seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };  
// Start model download
  const startDownload = useCallback(async (modelId: string) => {
    const model = availableModels.find(m => m.id === modelId);
    if (!model) return;

    // Check available storage
    if (storageInfo.availableSpace < getModelSizeInBytes(model.size)) {
      Alert.alert(
        'Insufficient Storage',
        `Not enough storage space to download ${model.name}. ` +
        `Required: ${model.size}, Available: ${formatBytes(storageInfo.availableSpace)}`
      );
      return;
    }

    try {
      // Update download state
      setDownloadStates(prev => ({
        ...prev,
        [modelId]: {
          ...prev[modelId],
          status: 'downloading',
          progress: 0,
        },
      }));

      downloadStartTimes.current[modelId] = Date.now();

      // Start download with progress tracking
      await modelManager.downloadModel(modelId, (progress: ModelDownloadProgress) => {
        const currentTime = Date.now();
        const elapsedTime = (currentTime - downloadStartTimes.current[modelId]) / 1000;
        const speed = progress.downloadedBytes / elapsedTime;
        const remainingBytes = progress.totalBytes - progress.downloadedBytes;
        const timeRemaining = speed > 0 ? remainingBytes / speed : 0;

        setDownloadStates(prev => ({
          ...prev,
          [modelId]: {
            ...prev[modelId],
            progress: progress.progress,
            downloadedBytes: progress.downloadedBytes,
            totalBytes: progress.totalBytes,
            speed,
            timeRemaining,
            status: progress.status === 'completed' ? 'completed' : 'downloading',
            error: progress.error,
          },
        }));
      });

      // Mark model as installed
      setAvailableModels(prev => 
        prev.map(m => 
          m.id === modelId ? { ...m, isInstalled: true } : m
        )
      );

      // Update storage info
      await loadModelsAndStorage();

      Alert.alert('Download Complete', `${model.name} has been downloaded successfully!`);

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Download failed';
      
      setDownloadStates(prev => ({
        ...prev,
        [modelId]: {
          ...prev[modelId],
          status: 'error',
          error: errorMessage,
        },
      }));

      Alert.alert('Download Failed', errorMessage);
      console.error('Download error:', error);
    }
  }, [availableModels, storageInfo, loadModelsAndStorage]);

  // Delete model
  const deleteModel = useCallback(async (modelId: string) => {
    const model = availableModels.find(m => m.id === modelId);
    if (!model) return;

    Alert.alert(
      'Delete Model',
      `Are you sure you want to delete ${model.name}? This will free up ${model.size} of storage space.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await modelManager.deleteModel(modelId);
              
              // Update model state
              setAvailableModels(prev => 
                prev.map(m => 
                  m.id === modelId ? { ...m, isInstalled: false } : m
                )
              );

              // Update download state
              setDownloadStates(prev => ({
                ...prev,
                [modelId]: {
                  ...prev[modelId],
                  status: 'idle',
                  progress: 0,
                },
              }));

              // Refresh storage info
              await loadModelsAndStorage();

              Alert.alert('Success', `${model.name} has been deleted.`);

            } catch (error) {
              console.error('Failed to delete model:', error);
              Alert.alert('Error', 'Failed to delete model');
            }
          },
        },
      ]
    );
  }, [availableModels, loadModelsAndStorage]);

  // Handle model selection
  const handleModelSelect = useCallback((modelId: string) => {
    setSelectedModel(modelId);
    onModelSelected?.(modelId);
  }, [onModelSelected]);  
// Render storage info
  const renderStorageInfo = () => (
    <View style={styles.storageContainer}>
      <Text style={styles.storageTitle}>Storage Information</Text>
      
      <View style={styles.storageBar}>
        <View 
          style={[
            styles.storageUsed, 
            { width: `${(storageInfo.usedSpace / storageInfo.totalSpace) * 100}%` }
          ]} 
        />
        <View 
          style={[
            styles.storageModels, 
            { 
              width: `${(storageInfo.modelSpace / storageInfo.totalSpace) * 100}%`,
              left: `${(storageInfo.usedSpace / storageInfo.totalSpace) * 100}%`
            }
          ]} 
        />
      </View>
      
      <View style={styles.storageDetails}>
        <View style={styles.storageItem}>
          <View style={[styles.storageIndicator, { backgroundColor: theme.colors.text.tertiary }]} />
          <Text style={styles.storageLabel}>Used: {formatBytes(storageInfo.usedSpace)}</Text>
        </View>
        <View style={styles.storageItem}>
          <View style={[styles.storageIndicator, { backgroundColor: theme.colors.primary }]} />
          <Text style={styles.storageLabel}>Models: {formatBytes(storageInfo.modelSpace)}</Text>
        </View>
        <View style={styles.storageItem}>
          <View style={[styles.storageIndicator, { backgroundColor: theme.colors.success }]} />
          <Text style={styles.storageLabel}>Available: {formatBytes(storageInfo.availableSpace)}</Text>
        </View>
      </View>
      
      <Text style={styles.storageTotal}>
        Total: {formatBytes(storageInfo.totalSpace)}
      </Text>
    </View>
  );

  // Render model item
  const renderModelItem = (model: ModelInfo, index: number) => {
    const downloadState = downloadStates[model.id];
    const isDownloading = downloadState?.status === 'downloading';
    const hasError = downloadState?.status === 'error';
    const isCompleted = downloadState?.status === 'completed' || model.isInstalled;

    return (
      <View key={model.id} style={styles.modelItem}>
        <View style={styles.modelHeader}>
          <View style={styles.modelInfo}>
            <Text style={styles.modelName}>{model.name}</Text>
            <Text style={styles.modelDescription}>{model.description}</Text>
            <View style={styles.modelMetadata}>
              <Text style={styles.metadataItem}>Size: {model.size}</Text>
              <Text style={styles.metadataItem}>Memory: {model.memoryRequirement}MB</Text>
              <Text style={styles.metadataItem}>Version: {model.version}</Text>
            </View>
          </View>
          
          <View style={styles.modelActions}>
            {isCompleted ? (
              <View style={styles.actionGroup}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.selectButton]}
                  onPress={() => handleModelSelect(model.id)}
                  testID={`${testID}-select-${index}`}
                >
                  <Text style={styles.selectButtonText}>Select</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={() => deleteModel(model.id)}
                  testID={`${testID}-delete-${index}`}
                >
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.actionButton, styles.downloadButton]}
                onPress={() => startDownload(model.id)}
                testID={`${testID}-download-${index}`}
              >
                <Text style={styles.downloadButtonText}>Download</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Progress Bar */}
        {isDownloading && (
          <View style={styles.progressSection}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${downloadState.progress}%` }
                ]} 
              />
            </View>
            
            <View style={styles.progressInfo}>
              <Text style={styles.progressText}>
                {Math.round(downloadState.progress)}% • {formatBytes(downloadState.downloadedBytes)} / {formatBytes(downloadState.totalBytes)}
              </Text>
              {downloadState.speed > 0 && (
                <Text style={styles.progressDetails}>
                  {formatBytes(downloadState.speed)}/s • {formatTimeRemaining(downloadState.timeRemaining)} remaining
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Error Message */}
        {hasError && downloadState.error && (
          <View style={styles.errorSection}>
            <Text style={styles.errorText}>Error: {downloadState.error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => startDownload(model.id)}
              testID={`${testID}-retry-${index}`}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  }; 
 if (isLoading) {
    return (
      <SafeAreaView style={styles.container} testID={testID}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading models...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} testID={testID}>
      {/* Header */}
      <View style={styles.header}>
        {showBackButton && navigation && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            testID={`${testID}-back-button`}
          >
            <Text style={styles.backButtonText}>←</Text>
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Model Management</Text>
        <TouchableOpacity
          style={styles.refreshButton}
          onPress={handleRefresh}
          disabled={isRefreshing}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Refresh models"
          testID={`${testID}-refresh-button`}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <Text style={styles.refreshButtonText}>↻</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        testID={`${testID}-scroll-view`}
      >
        {/* Storage Information */}
        {renderStorageInfo()}

        {/* Models List */}
        <View style={styles.modelsSection}>
          <Text style={styles.sectionTitle}>Available Models</Text>
          {availableModels.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No models available</Text>
              <Text style={styles.emptySubtext}>
                Check your internet connection and try refreshing
              </Text>
            </View>
          ) : (
            availableModels.map((model, index) => renderModelItem(model, index))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.md,
  },

  loadingText: {
    fontSize: theme.typography.sizes.md,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
    ...theme.shadows.sm,
  },

  backButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.background.tertiary,
  },

  backButtonText: {
    fontSize: theme.typography.sizes.lg,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.bold,
  },

  headerTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    flex: 1,
    textAlign: 'center',
  },

  refreshButton: {
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.background.tertiary,
  },

  refreshButtonText: {
    fontSize: theme.typography.sizes.lg,
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.bold,
  },

  content: {
    flex: 1,
    padding: theme.spacing.md,
  },

  // Storage styles
  storageContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  storageTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  storageBar: {
    height: 8,
    backgroundColor: theme.colors.background.tertiary,
    borderRadius: 4,
    marginBottom: theme.spacing.sm,
    position: 'relative',
    overflow: 'hidden',
  },

  storageUsed: {
    height: '100%',
    backgroundColor: theme.colors.text.tertiary,
    position: 'absolute',
    left: 0,
    top: 0,
  },

  storageModels: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    position: 'absolute',
    top: 0,
  },

  storageDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },

  storageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },

  storageIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  storageLabel: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },

  storageTotal: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.medium,
    textAlign: 'center',
  },

  // Models section styles
  modelsSection: {
    flex: 1,
  },

  sectionTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },

  modelItem: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    ...theme.shadows.sm,
  },

  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  modelInfo: {
    flex: 1,
    marginRight: theme.spacing.md,
  },

  modelName: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs,
  },

  modelDescription: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.sm * 1.4,
    marginBottom: theme.spacing.sm,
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

  modelActions: {
    alignItems: 'flex-end',
  },

  actionGroup: {
    gap: theme.spacing.xs,
  },

  actionButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
    minWidth: 80,
  },

  downloadButton: {
    backgroundColor: theme.colors.primary,
  },

  downloadButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  selectButton: {
    backgroundColor: theme.colors.success,
  },

  selectButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  deleteButton: {
    backgroundColor: theme.colors.error,
  },

  deleteButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  // Progress styles
  progressSection: {
    marginTop: theme.spacing.md,
  },

  progressBar: {
    height: 6,
    backgroundColor: theme.colors.background.tertiary,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },

  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 3,
  },

  progressInfo: {
    gap: theme.spacing.xs / 2,
  },

  progressText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.medium,
  },

  progressDetails: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
  },

  // Error styles
  errorSection: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.error + '20',
    borderRadius: theme.borderRadius.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  errorText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.error,
    flex: 1,
    marginRight: theme.spacing.sm,
  },

  retryButton: {
    backgroundColor: theme.colors.error,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },

  retryButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  // Empty state styles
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
});export {
 ModelDownloadScreen };
export { 
ModelDownloadScreen };
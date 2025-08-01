import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ProgressBarAndroid,
  Platform,
} from 'react-native';
import { useBackgroundProcessing } from '../hooks/useBackgroundProcessing';
import { AccessibleButton } from './AccessibleButton';
import { BackgroundTask } from '../services/BackgroundProcessingService';
import { colors, spacing, typography } from '../styles';

interface BackgroundProcessingManagerProps {
  showDetailedView?: boolean;
  enableQuickActions?: boolean;
  style?: any;
}

export const BackgroundProcessingManager: React.FC<BackgroundProcessingManagerProps> = ({
  showDetailedView = false,
  enableQuickActions = true,
  style,
}) => {
  const {
    isEnabled,
    config,
    stats,
    allTasks,
    activeTasks,
    queuedTasks,
    isBackgroundProcessingActive,
    setEnabled,
    updateConfig,
    addInferenceTask,
    cancelTask,
    cancelAllTasks,
    resetStats,
  } = useBackgroundProcessing();

  const [showModal, setShowModal] = useState(false);
  const [showConfigModal, setShowConfigModal] = useState(false);

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  };

  const getTaskStatusColor = (status: BackgroundTask['status']): string => {
    switch (status) {
      case 'pending': return '#ffc107';
      case 'running': return '#007bff';
      case 'completed': return '#28a745';
      case 'failed': return '#dc3545';
      case 'cancelled': return '#6c757d';
      default: return colors.textSecondary;
    }
  };

  const getTaskTypeLabel = (type: BackgroundTask['type']): string => {
    switch (type) {
      case 'inference': return 'AI Inference';
      case 'model_download': return 'Model Download';
      case 'conversation_sync': return 'Conversation Sync';
      default: return type;
    }
  };

  const handleToggleEnabled = (enabled: boolean) => {
    if (enabled && activeTasks.length === 0 && queuedTasks.length === 0) {
      setEnabled(enabled);
    } else if (enabled) {
      setEnabled(enabled);
    } else {
      Alert.alert(
        'Disable Background Processing',
        'This will cancel all active and queued tasks. Are you sure?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disable',
            style: 'destructive',
            onPress: () => setEnabled(false),
          },
        ]
      );
    }
  };

  const handleCancelAllTasks = () => {
    Alert.alert(
      'Cancel All Tasks',
      'Are you sure you want to cancel all background tasks?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Cancel All',
          style: 'destructive',
          onPress: cancelAllTasks,
        },
      ]
    );
  };

  const handleResetStats = () => {
    Alert.alert(
      'Reset Statistics',
      'Are you sure you want to reset all background processing statistics?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: resetStats,
        },
      ]
    );
  };

  const handleTestInference = () => {
    if (!isEnabled) {
      Alert.alert('Background Processing Disabled', 'Please enable background processing first.');
      return;
    }

    const taskId = addInferenceTask('This is a test inference task for background processing');
    Alert.alert('Test Task Added', `Test inference task created with ID: ${taskId.substring(0, 8)}...`);
  };

  const renderCompactView = () => {
    return (
      <TouchableOpacity
        style={[styles.compactContainer, style]}
        onPress={() => setShowModal(true)}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={`Background processing: ${isEnabled ? 'enabled' : 'disabled'}, ${activeTasks.length} active tasks`}
        accessibilityHint="Tap to view background processing details"
      >
        <View style={styles.compactHeader}>
          <Text style={styles.compactTitle}>Background Processing</Text>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: isEnabled ? '#28a745' : '#dc3545' }
          ]} />
        </View>
        
        <View style={styles.compactStats}>
          <Text style={styles.compactStat}>Active: {activeTasks.length}</Text>
          <Text style={styles.compactStat}>Queued: {queuedTasks.length}</Text>
          {isBackgroundProcessingActive && (
            <Text style={styles.backgroundActiveText}>🔄 Background Active</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderTaskItem = (task: BackgroundTask) => (
    <View key={task.id} style={styles.taskItem}>
      <View style={styles.taskHeader}>
        <Text style={styles.taskType}>{getTaskTypeLabel(task.type)}</Text>
        <Text style={[
          styles.taskStatus,
          { color: getTaskStatusColor(task.status) }
        ]}>
          {task.status.toUpperCase()}
        </Text>
      </View>
      
      {task.prompt && (
        <Text style={styles.taskPrompt} numberOfLines={2}>
          {task.prompt}
        </Text>
      )}
      
      {task.status === 'running' && (
        <View style={styles.progressContainer}>
          {Platform.OS === 'android' ? (
            <ProgressBarAndroid
              styleAttr="Horizontal"
              progress={task.progress / 100}
              color={colors.primary}
            />
          ) : (
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${task.progress}%` }
                ]}
              />
            </View>
          )}
          <Text style={styles.progressText}>{task.progress}%</Text>
        </View>
      )}
      
      <View style={styles.taskFooter}>
        <Text style={styles.taskTime}>
          Created: {task.createdAt.toLocaleTimeString()}
        </Text>
        {(task.status === 'pending' || task.status === 'running') && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => cancelTask(task.id)}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`Cancel ${getTaskTypeLabel(task.type)} task`}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>
      
      {task.error && (
        <Text style={styles.errorText}>Error: {task.error}</Text>
      )}
    </View>
  );

  const renderDetailedModal = () => (
    <Modal
      visible={showModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Background Processing</Text>
          <TouchableOpacity
            onPress={() => setShowModal(false)}
            style={styles.closeButton}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close background processing details"
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          {/* Main Controls */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Controls</Text>
            
            <View style={styles.controlRow}>
              <Text style={styles.controlLabel}>Enable Background Processing</Text>
              <Switch
                value={isEnabled}
                onValueChange={handleToggleEnabled}
                trackColor={{
                  false: colors.border,
                  true: colors.primary,
                }}
                thumbColor={isEnabled ? colors.white : '#f4f3f4'}
              />
            </View>
            
            {isBackgroundProcessingActive && (
              <View style={styles.backgroundActiveContainer}>
                <Text style={styles.backgroundActiveText}>
                  🔄 Background processing is currently active
                </Text>
              </View>
            )}
          </View>

          {/* Statistics */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Statistics</Text>
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.totalTasksProcessed}</Text>
                <Text style={styles.statLabel}>Total Processed</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.successfulTasks}</Text>
                <Text style={styles.statLabel}>Successful</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.failedTasks}</Text>
                <Text style={styles.statLabel}>Failed</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.cancelledTasks}</Text>
                <Text style={styles.statLabel}>Cancelled</Text>
              </View>
            </View>
            
            {stats.averageTaskDuration > 0 && (
              <Text style={styles.averageDuration}>
                Average Duration: {formatDuration(stats.averageTaskDuration)}
              </Text>
            )}
          </View>

          {/* Active Tasks */}
          {activeTasks.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Active Tasks ({activeTasks.length})</Text>
              {activeTasks.map(renderTaskItem)}
            </View>
          )}

          {/* Queued Tasks */}
          {queuedTasks.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Queued Tasks ({queuedTasks.length})</Text>
              {queuedTasks.map(renderTaskItem)}
            </View>
          )}

          {/* Recent Completed Tasks */}
          {allTasks.filter(t => t.status === 'completed' || t.status === 'failed').length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Tasks</Text>
              {allTasks
                .filter(t => t.status === 'completed' || t.status === 'failed')
                .slice(0, 5)
                .map(renderTaskItem)}
            </View>
          )}

          {/* Actions */}
          {enableQuickActions && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Actions</Text>
              <View style={styles.actionButtons}>
                <AccessibleButton
                  title="Test Inference"
                  onPress={handleTestInference}
                  variant="secondary"
                  disabled={!isEnabled}
                  style={styles.actionButton}
                  accessibilityLabel="Add a test inference task"
                />
                
                <AccessibleButton
                  title="Cancel All Tasks"
                  onPress={handleCancelAllTasks}
                  variant="secondary"
                  disabled={activeTasks.length === 0 && queuedTasks.length === 0}
                  style={styles.actionButton}
                  accessibilityLabel="Cancel all background tasks"
                />
                
                <AccessibleButton
                  title="Reset Statistics"
                  onPress={handleResetStats}
                  variant="secondary"
                  style={styles.actionButton}
                  accessibilityLabel="Reset background processing statistics"
                />
                
                <AccessibleButton
                  title="Configuration"
                  onPress={() => setShowConfigModal(true)}
                  variant="secondary"
                  style={styles.actionButton}
                  accessibilityLabel="Open background processing configuration"
                />
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );

  const renderConfigModal = () => (
    <Modal
      visible={showConfigModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowConfigModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Background Processing Configuration</Text>
          <TouchableOpacity
            onPress={() => setShowConfigModal(false)}
            style={styles.closeButton}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Close configuration"
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Task Settings</Text>
            
            <View style={styles.controlRow}>
              <Text style={styles.controlLabel}>Enable Notifications</Text>
              <Switch
                value={config.enableNotifications}
                onValueChange={(value) => updateConfig({ enableNotifications: value })}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={config.enableNotifications ? colors.white : '#f4f3f4'}
              />
            </View>
            
            <View style={styles.controlRow}>
              <Text style={styles.controlLabel}>Background Inference</Text>
              <Switch
                value={config.enableInferenceInBackground}
                onValueChange={(value) => updateConfig({ enableInferenceInBackground: value })}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={config.enableInferenceInBackground ? colors.white : '#f4f3f4'}
              />
            </View>
            
            <View style={styles.controlRow}>
              <Text style={styles.controlLabel}>Background Model Downloads</Text>
              <Switch
                value={config.enableModelDownloadInBackground}
                onValueChange={(value) => updateConfig({ enableModelDownloadInBackground: value })}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={config.enableModelDownloadInBackground ? colors.white : '#f4f3f4'}
              />
            </View>
            
            <View style={styles.controlRow}>
              <Text style={styles.controlLabel}>Auto-Retry Failed Tasks</Text>
              <Switch
                value={config.autoRetryFailedTasks}
                onValueChange={(value) => updateConfig({ autoRetryFailedTasks: value })}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={config.autoRetryFailedTasks ? colors.white : '#f4f3f4'}
              />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Limits</Text>
            <Text style={styles.configValue}>
              Max Concurrent Tasks: {config.maxConcurrentTasks}
            </Text>
            <Text style={styles.configValue}>
              Battery Threshold: {config.batteryThreshold}%
            </Text>
            <Text style={styles.configValue}>
              Max Task Duration: {formatDuration(config.maxTaskDuration)}
            </Text>
            <Text style={styles.configValue}>
              Max Retry Attempts: {config.maxRetryAttempts}
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );

  if (showDetailedView) {
    return (
      <View style={[styles.detailedContainer, style]}>
        <Text style={styles.detailedTitle}>Background Processing</Text>
        <View style={styles.detailedStats}>
          <Text style={styles.detailedStat}>
            Status: {isEnabled ? 'Enabled' : 'Disabled'}
          </Text>
          <Text style={styles.detailedStat}>
            Active: {activeTasks.length} | Queued: {queuedTasks.length}
          </Text>
          {isBackgroundProcessingActive && (
            <Text style={styles.backgroundActiveText}>Background Active</Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <>
      {renderCompactView()}
      {renderDetailedModal()}
      {renderConfigModal()}
    </>
  );
};

const styles = StyleSheet.create({
  compactContainer: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  compactTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  compactStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  compactStat: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  backgroundActiveText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  detailedContainer: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailedTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  detailedStats: {
    gap: spacing.xs,
  },
  detailedStat: {
    ...typography.body,
    color: colors.textSecondary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: colors.textSecondary,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  controlLabel: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  backgroundActiveContainer: {
    backgroundColor: colors.primaryLight || colors.primary + '20',
    padding: spacing.sm,
    borderRadius: 6,
    marginTop: spacing.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: 6,
  },
  statValue: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  averageDuration: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  taskItem: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  taskType: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  taskStatus: {
    ...typography.caption,
    fontWeight: 'bold',
  },
  taskPrompt: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  progressContainer: {
    marginBottom: spacing.sm,
  },
  progressBar: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  progressText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'right',
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskTime: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  cancelButton: {
    backgroundColor: '#dc3545',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
  },
  cancelButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  errorText: {
    ...typography.caption,
    color: '#dc3545',
    marginTop: spacing.xs,
  },
  actionButtons: {
    gap: spacing.sm,
  },
  actionButton: {
    alignSelf: 'flex-start',
  },
  configValue: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
});

export default BackgroundProcessingManager;
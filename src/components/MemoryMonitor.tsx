import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { colors, spacing, typography } from '../../styles';
import { useMemoryManager } from '../../hooks/useMemoryManager';
import { MemoryInfo } from '../../types/PerformanceMetrics';
import AccessibleButton from './AccessibleButton';

interface MemoryMonitorProps {
  style?: object;
  mode?: 'compact' | 'detailed';
  thresholds?: {
    warning: number;
    critical: number;
  };
  onPress?: () => void;
}

const MemoryMonitor: React.FC<MemoryMonitorProps> = ({
  style,
  mode = 'compact',
  thresholds,
  onPress,
}) => {
  const {
    memoryInfo,
    isMonitoring,
    memoryLeaks,
    startMonitoring,
    stopMonitoring,
    optimizeMemory,
    forceGarbageCollection,
  } = useMemoryManager({ thresholds });

  const [showDetailedView, setShowDetailedView] = useState(mode === 'detailed');
  const [isOptimizing, setIsOptimizing] = useState(false);

  useEffect(() => {
    startMonitoring();
    return () => {
      stopMonitoring();
    };
  }, [startMonitoring, stopMonitoring]);

  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const getMemoryPressureColor = (pressure: 'low' | 'medium' | 'high' | 'critical') => {
    switch (pressure) {
      case 'low':
        return '#28a745';
      case 'medium':
        return '#ffc107';
      case 'high':
        return '#fd7e14';
      case 'critical':
        return '#dc3545';
      default:
        return '#6c757d';
    }
  };

  const handleOptimizeMemory = async () => {
    setIsOptimizing(true);
    await optimizeMemory();
    setIsOptimizing(false);
  };

  const handleGarbageCollection = async () => {
    await forceGarbageCollection();
  };

  const renderCompactView = () => {
    if (!memoryInfo) {
      return (
        <View style={[styles.compactContainer, style]}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      );
    }

    const usagePercentage = (memoryInfo.usedMemory / memoryInfo.totalMemory) * 100;

    return (
      <TouchableOpacity onPress={onPress || (() => setShowDetailedView(true))} style={[styles.compactContainer, style]}>
        <View style={styles.compactContent}>
          <Text style={styles.compactTitle}>Memory</Text>
          <Text style={styles.compactValue}>{formatBytes(memoryInfo.usedMemory)}</Text>
        </View>
        <View style={styles.pressureIndicator}>
          <View
            style={[
              styles.pressureBar,
              {
                width: `${usagePercentage}%`,
                backgroundColor: getMemoryPressureColor(memoryInfo.memoryPressure),
              },
            ]}
          />
        </View>
        {memoryLeaks.length > 0 && (
          <View style={styles.leakIndicator}>
            <Text style={styles.leakText}>{memoryLeaks.length}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderDetailedModal = () => {
    return (
      <Modal
        visible={showDetailedView && mode === 'compact'}
        animationType="slide"
        onRequestClose={() => setShowDetailedView(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Memory Monitor</Text>
            <TouchableOpacity onPress={() => setShowDetailedView(false)} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent}>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Current Usage</Text>
              {memoryInfo ? (
                <View style={styles.memoryStats}>
                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>Used Memory</Text>
                    <Text style={styles.statValue}>{formatBytes(memoryInfo.usedMemory)}</Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>Total Memory</Text>
                    <Text style={styles.statValue}>{formatBytes(memoryInfo.totalMemory)}</Text>
                  </View>
                  <View style={styles.statRow}>
                    <Text style={styles.statLabel}>Memory Pressure</Text>
                    <Text style={[styles.statValue, { color: getMemoryPressureColor(memoryInfo.memoryPressure) }]}>
                      {memoryInfo.memoryPressure.toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.memoryBarContainer}>
                    <View style={styles.memoryBar}>
                      <View
                        style={[
                          styles.memoryBarFill,
                          {
                            width: `${(memoryInfo.usedMemory / memoryInfo.totalMemory) * 100}%`,
                            backgroundColor: getMemoryPressureColor(memoryInfo.memoryPressure),
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.memoryBarLabel}>
                      {((memoryInfo.usedMemory / memoryInfo.totalMemory) * 100).toFixed(1)}% Used
                    </Text>
                  </View>
                </View>
              ) : (
                <ActivityIndicator size="large" color={colors.primary} />
              )}
            </View>

            {memoryLeaks.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Memory Leaks ({memoryLeaks.length})</Text>
                {memoryLeaks.map((leak, index) => (
                  <View key={index} style={styles.leakItem}>
                    <Text style={styles.leakComponent}>{leak.component}</Text>
                    <Text style={styles.leakDetails}>
                      Instances: {leak.instanceCount}, Size: {formatBytes(leak.size)}
                    </Text>
                    <Text style={styles.leakTimestamp}>
                      First detected: {new Date(leak.timestamp).toLocaleString()}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Actions</Text>
              <View style={styles.actionButtons}>
                <AccessibleButton
                  title={isOptimizing ? 'Optimizing...' : 'Optimize Memory'}
                  onPress={handleOptimizeMemory}
                  disabled={isOptimizing}
                  variant="primary"
                  style={styles.actionButton}
                  accessibilityLabel="Optimize memory usage"
                />
                
                <AccessibleButton
                  title="Force Garbage Collection"
                  onPress={handleGarbageCollection}
                  variant="secondary"
                  style={styles.actionButton}
                  accessibilityLabel="Force garbage collection"
                />

                <AccessibleButton
                  title={isMonitoring ? "Stop Monitoring" : "Start Monitoring"}
                  onPress={isMonitoring ? stopMonitoring : startMonitoring}
                  variant="secondary"
                  style={styles.actionButton}
                  accessibilityLabel={isMonitoring ? "Stop memory monitoring" : "Start memory monitoring"}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    );
  };

  if (showDetailedView) {
    return (
      <View style={[styles.detailedContainer, style]}>
        {memoryInfo ? (
          <>
            <Text style={styles.detailedTitle}>Memory Monitor</Text>
            <View style={styles.detailedStats}>
              <Text style={styles.detailedStat}>
                Used: {formatBytes(memoryInfo.usedMemory)} / {formatBytes(memoryInfo.totalMemory)}
              </Text>
              <Text style={[
                styles.detailedPressure,
                { color: getMemoryPressureColor(memoryInfo.memoryPressure) }
              ]}>
                {memoryInfo.memoryPressure.toUpperCase()} PRESSURE
              </Text>
            </View>
            {memoryLeaks.length > 0 && (
              <Text style={styles.detailedLeaks}>
                ⚠️ {memoryLeaks.length} memory leak{memoryLeaks.length !== 1 ? 's' : ''} detected
              </Text>
            )}
          </>
        ) : (
          <Text style={styles.loadingText}>Loading memory info...</Text>
        )}
      </View>
    );
  }

  return (
    <>
      {renderCompactView()}
      {renderDetailedModal()}
    </>
  );
};

const styles = StyleSheet.create({
  compactContainer: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.sm,
    minWidth: 120,
    borderWidth: 1,
    borderColor: colors.border,
  },
  compactContent: {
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
  compactValue: {
    ...typography.subtitle,
    fontWeight: 'bold',
  },
  pressureIndicator: {
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  pressureBar: {
    height: '100%',
    borderRadius: 2,
  },
  leakIndicator: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#dc3545',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leakText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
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
    marginBottom: spacing.sm,
  },
  detailedStat: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  detailedPressure: {
    ...typography.caption,
    fontWeight: 'bold',
  },
  detailedLeaks: {
    ...typography.caption,
    color: '#dc3545',
    fontWeight: '600',
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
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
  memoryStats: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    padding: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  statLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  statValue: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  memoryBarContainer: {
    marginTop: spacing.md,
  },
  memoryBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  memoryBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  memoryBarLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  leakItem: {
    backgroundColor: '#fff3cd',
    borderLeftWidth: 4,
    borderLeftColor: '#dc3545',
    padding: spacing.sm,
    marginBottom: spacing.sm,
    borderRadius: 4,
  },
  leakComponent: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: 'bold',
    marginBottom: spacing.xs,
  },
  leakDetails: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  leakTimestamp: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  actionButtons: {
    gap: spacing.sm,
  },
  actionButton: {
    alignSelf: 'flex-start',
  },
});

export default MemoryMonitor;
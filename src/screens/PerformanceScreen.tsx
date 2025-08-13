import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Switch,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  PerformanceMonitor, 
  PerformanceChart, 
  performanceMonitorUtils,
  OptimizationSuggestion 
} from '../components/PerformanceMonitor';
import { PerformanceMetrics } from '../types';
import { theme } from '../styles/theme';
import { performanceService } from '../services/PerformanceService';
import { storageService } from '../services/StorageService';

export interface PerformanceScreenProps {
  navigation?: any;
  route?: any;
  showBackButton?: boolean;
  testID?: string;
}

interface PerformanceSettings {
  autoRefresh: boolean;
  refreshInterval: number;
  showAlerts: boolean;
  enableOptimizations: boolean;
  trackHistory: boolean;
  maxHistoryPoints: number;
}

interface PerformanceReport {
  timestamp: Date;
  overallScore: number;
  status: 'good' | 'warning' | 'critical';
  recommendations: OptimizationSuggestion[];
  metrics: PerformanceMetrics;
  trends: {
    memory: 'improving' | 'stable' | 'degrading';
    cpu: 'improving' | 'stable' | 'degrading';
    battery: 'improving' | 'stable' | 'degrading';
  };
}

export const PerformanceScreen: React.FC<PerformanceScreenProps> = ({
  navigation,
  route,
  showBackButton = true,
  testID,
}) => {
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics>({
    memoryUsage: 0,
    cpuUsage: 0,
    batteryLevel: 100,
    inferenceTime: 0,
    tokensPerSecond: 0,
    modelLoadTime: 0,
    storageUsage: 0,
    timestamp: new Date(),
  });

  const [historicalData, setHistoricalData] = useState<PerformanceMetrics[]>([]);
  const [performanceReport, setPerformanceReport] = useState<PerformanceReport | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');
  const [selectedMetric, setSelectedMetric] = useState<'memoryUsage' | 'cpuUsage' | 'batteryLevel'>('memoryUsage');
  
  const [settings, setSettings] = useState<PerformanceSettings>({
    autoRefresh: true,
    refreshInterval: 2000,
    showAlerts: true,
    enableOptimizations: true,
    trackHistory: true,
    maxHistoryPoints: 100,
  });

  const [screenData, setScreenData] = useState(Dimensions.get('window'));
  const monitoringInterval = useRef<NodeJS.Timeout | null>(null);

  // Handle screen dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData(window);
    });

    return () => subscription?.remove();
  }, []);

  // Load initial data
  useEffect(() => {
    loadPerformanceData();
    loadSettings();
  }, []);

  // Auto-refresh effect
  useEffect(() => {
    if (settings.autoRefresh && isMonitoring) {
      startMonitoring();
    } else {
      stopMonitoring();
    }

    return () => stopMonitoring();
  }, [settings.autoRefresh, settings.refreshInterval, isMonitoring]);

  // Load performance data
  const loadPerformanceData = useCallback(async () => {
    try {
      const metrics = await performanceService.getCurrentMetrics();
      setCurrentMetrics(metrics);

      // Generate performance report
      const report = generatePerformanceReport(metrics);
      setPerformanceReport(report);

      // Add to historical data if tracking is enabled
      if (settings.trackHistory) {
        setHistoricalData(prev => {
          const updated = [...prev, metrics];
          return updated.length > settings.maxHistoryPoints 
            ? updated.slice(-settings.maxHistoryPoints) 
            : updated;
        });
      }

    } catch (error) {
      console.error('Failed to load performance data:', error);
      Alert.alert('Error', 'Failed to load performance data. Please try again.');
    }
  }, [settings.trackHistory, settings.maxHistoryPoints]);

  // Load settings
  const loadSettings = useCallback(async () => {
    try {
      const savedSettings = await storageService.loadSettings();
      if (savedSettings && 'performanceSettings' in savedSettings) {
        setSettings(prev => ({ ...prev, ...(savedSettings as any).performanceSettings }));
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }, []);

  // Save settings
  const saveSettings = useCallback(async (newSettings: PerformanceSettings) => {
    try {
      const currentSettings = await storageService.loadSettings();
      await storageService.saveSettings({
        ...currentSettings,
        ...(currentSettings || {}),
        performanceSettings: newSettings,
      } as any);
      setSettings(newSettings);
    } catch (error) {
      console.error('Failed to save settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  }, []);

  // Start monitoring
  const startMonitoring = useCallback(() => {
    if (monitoringInterval.current) return;

    monitoringInterval.current = setInterval(() => {
      loadPerformanceData();
    }, settings.refreshInterval);

    setIsMonitoring(true);
  }, [settings.refreshInterval, loadPerformanceData]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (monitoringInterval.current) {
      clearInterval(monitoringInterval.current);
      monitoringInterval.current = null;
    }
    setIsMonitoring(false);
  }, []);

  // Handle refresh
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadPerformanceData();
    setIsRefreshing(false);
  }, [loadPerformanceData]);

  // Generate performance report
  const generatePerformanceReport = useCallback((metrics: PerformanceMetrics): PerformanceReport => {
    const overallScore = performanceMonitorUtils.calculatePerformanceScore(metrics);
    const status = performanceMonitorUtils.getPerformanceStatus(metrics);
    const recommendations = performanceMonitorUtils.getOptimizationRecommendations(metrics);

    // Calculate trends (simplified - would use more historical data in real implementation)
    let trends: {
      memory: 'improving' | 'stable' | 'degrading';
      cpu: 'improving' | 'stable' | 'degrading';
      battery: 'improving' | 'stable' | 'degrading';
    } = {
      memory: 'stable',
      cpu: 'stable',
      battery: 'stable',
    };

    if (historicalData.length > 5) {
      const recent = historicalData.slice(-5);
      const memoryTrend = recent[recent.length - 1].memoryUsage - recent[0].memoryUsage;
      const cpuTrend = recent[recent.length - 1].cpuUsage - recent[0].cpuUsage;
      const batteryTrend = recent[recent.length - 1].batteryLevel - recent[0].batteryLevel;

      trends.memory = memoryTrend > 5 ? 'degrading' : memoryTrend < -5 ? 'improving' : 'stable';
      trends.cpu = cpuTrend > 5 ? 'degrading' : cpuTrend < -5 ? 'improving' : 'stable';
      trends.battery = batteryTrend < -5 ? 'degrading' : batteryTrend > 5 ? 'improving' : 'stable';
    }

    return {
      timestamp: new Date(),
      overallScore,
      status,
      recommendations,
      metrics,
      trends,
    };
  }, [historicalData]);

  // Handle optimization suggestion
  const handleOptimizationSuggestion = useCallback((suggestion: OptimizationSuggestion) => {
    if (!settings.enableOptimizations) return;

    Alert.alert(
      suggestion.title,
      suggestion.description,
      [
        { text: 'Dismiss', style: 'cancel' },
        suggestion.actionCallback ? {
          text: suggestion.action || 'Take Action',
          onPress: suggestion.actionCallback
        } : undefined,
        {
          text: 'Disable Suggestions',
          style: 'destructive',
          onPress: () => {
            const newSettings = { ...settings, enableOptimizations: false };
            saveSettings(newSettings);
          }
        }
      ].filter(Boolean) as any
    );
  }, [settings, saveSettings]);

  // Export performance data
  const exportPerformanceData = useCallback(async () => {
    try {
      const exportData = {
        timestamp: new Date().toISOString(),
        currentMetrics,
        historicalData,
        performanceReport,
        settings,
      };

      const jsonData = JSON.stringify(exportData, null, 2);
      
      // In a real app, this would save to file or share
      console.log('Performance data exported:', jsonData);
      Alert.alert('Export Complete', 'Performance data has been exported (check console)');

    } catch (error) {
      console.error('Failed to export performance data:', error);
      Alert.alert('Export Failed', 'Failed to export performance data');
    }
  }, [currentMetrics, historicalData, performanceReport, settings]);

  // Clear performance history
  const clearPerformanceHistory = useCallback(() => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all performance history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            setHistoricalData([]);
            Alert.alert('Success', 'Performance history has been cleared');
          }
        }
      ]
    );
  }, []);

  // Get filtered historical data based on time range
  const getFilteredHistoricalData = useCallback(() => {
    const now = new Date();
    const timeRanges = {
      '1h': 60 * 60 * 1000,
      '6h': 6 * 60 * 60 * 1000,
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
    };

    const cutoffTime = new Date(now.getTime() - timeRanges[selectedTimeRange]);
    return historicalData.filter(data => data.timestamp >= cutoffTime);
  }, [historicalData, selectedTimeRange]);

  // Render performance summary
  const renderPerformanceSummary = () => (
    <View style={styles.summaryContainer}>
      <Text style={styles.summaryTitle}>Performance Summary</Text>
      
      {performanceReport && (
        <View style={styles.summaryContent}>
          <View style={styles.scoreContainer}>
            <Text style={styles.scoreLabel}>Overall Score</Text>
            <Text style={[
              styles.scoreValue,
              { color: getScoreColor(performanceReport.overallScore) }
            ]}>
              {performanceReport.overallScore.toFixed(1)}/100
            </Text>
          </View>

          <View style={styles.statusContainer}>
            <Text style={styles.statusLabel}>Status</Text>
            <View style={[
              styles.statusBadge,
              { backgroundColor: getStatusColor(performanceReport.status) + '20' }
            ]}>
              <Text style={[
                styles.statusText,
                { color: getStatusColor(performanceReport.status) }
              ]}>
                {performanceReport.status.toUpperCase()}
              </Text>
            </View>
          </View>

          <View style={styles.trendsContainer}>
            <Text style={styles.trendsTitle}>Trends</Text>
            <View style={styles.trendsGrid}>
              {Object.entries(performanceReport.trends).map(([key, trend]) => (
                <View key={key} style={styles.trendItem}>
                  <Text style={styles.trendLabel}>{key}</Text>
                  <Text style={[
                    styles.trendValue,
                    { color: getTrendColor(trend) }
                  ]}>
                    {getTrendIcon(trend)} {trend}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {performanceReport.recommendations.length > 0 && (
            <View style={styles.recommendationsContainer}>
              <Text style={styles.recommendationsTitle}>
                Recommendations ({performanceReport.recommendations.length})
              </Text>
              {performanceReport.recommendations.slice(0, 3).map((rec, index) => (
                <View key={index} style={styles.recommendationItem}>
                  <Text style={styles.recommendationTitle}>{rec.title}</Text>
                  <Text style={styles.recommendationDescription}>{rec.description}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );

  // Render time range selector
  const renderTimeRangeSelector = () => (
    <View style={styles.timeRangeContainer}>
      <Text style={styles.timeRangeTitle}>Time Range</Text>
      <View style={styles.timeRangeButtons}>
        {(['1h', '6h', '24h', '7d'] as const).map((range) => (
          <TouchableOpacity
            key={range}
            style={[
              styles.timeRangeButton,
              selectedTimeRange === range && styles.selectedTimeRangeButton
            ]}
            onPress={() => setSelectedTimeRange(range)}
            testID={`${testID}-time-range-${range}`}
          >
            <Text style={[
              styles.timeRangeButtonText,
              selectedTimeRange === range && styles.selectedTimeRangeButtonText
            ]}>
              {range}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // Render metric selector
  const renderMetricSelector = () => (
    <View style={styles.metricSelectorContainer}>
      <Text style={styles.metricSelectorTitle}>Chart Metric</Text>
      <View style={styles.metricButtons}>
        {([
          { key: 'memoryUsage', label: 'Memory', color: theme.colors.primary },
          { key: 'cpuUsage', label: 'CPU', color: theme.colors.warning },
          { key: 'batteryLevel', label: 'Battery', color: theme.colors.success },
        ] as const).map((metric) => (
          <TouchableOpacity
            key={metric.key}
            style={[
              styles.metricButton,
              selectedMetric === metric.key && styles.selectedMetricButton,
              { borderColor: metric.color }
            ]}
            onPress={() => setSelectedMetric(metric.key)}
            testID={`${testID}-metric-${metric.key}`}
          >
            <Text style={[
              styles.metricButtonText,
              selectedMetric === metric.key && { color: metric.color }
            ]}>
              {metric.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // Render settings section
  const renderSettings = () => (
    <View style={styles.settingsContainer}>
      <Text style={styles.settingsTitle}>Performance Settings</Text>
      
      <View style={styles.settingItem}>
        <Text style={styles.settingLabel}>Auto Refresh</Text>
        <Switch
          value={settings.autoRefresh}
          onValueChange={(value) => {
            const newSettings = { ...settings, autoRefresh: value };
            saveSettings(newSettings);
          }}
          trackColor={{ false: theme.colors.background.tertiary, true: theme.colors.primary + '40' }}
          thumbColor={settings.autoRefresh ? theme.colors.primary : theme.colors.text.tertiary}
          testID={`${testID}-auto-refresh-switch`}
        />
      </View>

      <View style={styles.settingItem}>
        <Text style={styles.settingLabel}>Show Alerts</Text>
        <Switch
          value={settings.showAlerts}
          onValueChange={(value) => {
            const newSettings = { ...settings, showAlerts: value };
            saveSettings(newSettings);
          }}
          trackColor={{ false: theme.colors.background.tertiary, true: theme.colors.primary + '40' }}
          thumbColor={settings.showAlerts ? theme.colors.primary : theme.colors.text.tertiary}
          testID={`${testID}-show-alerts-switch`}
        />
      </View>

      <View style={styles.settingItem}>
        <Text style={styles.settingLabel}>Enable Optimizations</Text>
        <Switch
          value={settings.enableOptimizations}
          onValueChange={(value) => {
            const newSettings = { ...settings, enableOptimizations: value };
            saveSettings(newSettings);
          }}
          trackColor={{ false: theme.colors.background.tertiary, true: theme.colors.primary + '40' }}
          thumbColor={settings.enableOptimizations ? theme.colors.primary : theme.colors.text.tertiary}
          testID={`${testID}-enable-optimizations-switch`}
        />
      </View>

      <View style={styles.settingItem}>
        <Text style={styles.settingLabel}>Track History</Text>
        <Switch
          value={settings.trackHistory}
          onValueChange={(value) => {
            const newSettings = { ...settings, trackHistory: value };
            saveSettings(newSettings);
          }}
          trackColor={{ false: theme.colors.background.tertiary, true: theme.colors.primary + '40' }}
          thumbColor={settings.trackHistory ? theme.colors.primary : theme.colors.text.tertiary}
          testID={`${testID}-track-history-switch`}
        />
      </View>
    </View>
  );

  // Helper functions
  const getScoreColor = (score: number) => {
    if (score >= 80) return theme.colors.success;
    if (score >= 60) return theme.colors.warning;
    return theme.colors.error;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return theme.colors.success;
      case 'warning': return theme.colors.warning;
      case 'critical': return theme.colors.error;
      default: return theme.colors.text.secondary;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'improving': return theme.colors.success;
      case 'degrading': return theme.colors.error;
      case 'stable': return theme.colors.text.secondary;
      default: return theme.colors.text.secondary;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return '↗️';
      case 'degrading': return '↘️';
      case 'stable': return '→';
      default: return '→';
    }
  };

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
        <Text style={styles.headerTitle}>Performance Monitor</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.monitorButton, isMonitoring && styles.monitoringActive]}
            onPress={isMonitoring ? stopMonitoring : startMonitoring}
            testID={`${testID}-toggle-monitoring`}
          >
            <Text style={[styles.monitorButtonText, isMonitoring && styles.monitoringActiveText]}>
              {isMonitoring ? 'Stop' : 'Start'}
            </Text>
          </TouchableOpacity>
        </View>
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
        {/* Performance Summary */}
        {renderPerformanceSummary()}

        {/* Performance Monitor Component */}
        <View style={styles.monitorContainer}>
          <PerformanceMonitor
            metrics={currentMetrics}
            showDetailedView={true}
            onOptimizationSuggestion={handleOptimizationSuggestion}
            refreshInterval={settings.refreshInterval}
            showAlerts={settings.showAlerts}
            testID={`${testID}-performance-monitor`}
          />
        </View>

        {/* Time Range and Metric Selectors */}
        {renderTimeRangeSelector()}
        {renderMetricSelector()}

        {/* Performance Chart */}
        {historicalData.length > 0 && (
          <View style={styles.chartContainer}>
            <Text style={styles.chartTitle}>
              {selectedMetric.charAt(0).toUpperCase() + selectedMetric.slice(1)} Trend
            </Text>
            <PerformanceChart
              data={getFilteredHistoricalData()}
              metric={selectedMetric}
              height={200}
              color={
                selectedMetric === 'memoryUsage' ? theme.colors.primary :
                selectedMetric === 'cpuUsage' ? theme.colors.warning :
                theme.colors.success
              }
              testID={`${testID}-performance-chart`}
            />
          </View>
        )}

        {/* Settings */}
        {renderSettings()}

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={exportPerformanceData}
            testID={`${testID}-export-data`}
          >
            <Text style={styles.actionButtonText}>Export Data</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.dangerButton]}
            onPress={clearPerformanceHistory}
            testID={`${testID}-clear-history`}
          >
            <Text style={[styles.actionButtonText, styles.dangerButtonText]}>Clear History</Text>
          </TouchableOpacity>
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

  headerActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },

  monitorButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },

  monitoringActive: {
    backgroundColor: theme.colors.error,
  },

  monitorButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  monitoringActiveText: {
    color: theme.colors.text.inverse,
  },

  content: {
    flex: 1,
    padding: theme.spacing.md,
  },

  // Summary styles
  summaryContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  summaryTitle: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },

  summaryContent: {
    gap: theme.spacing.md,
  },

  scoreContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },

  scoreLabel: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
  },

  scoreValue: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
  },

  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },

  statusLabel: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
  },

  statusBadge: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },

  statusText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
  },

  trendsContainer: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },

  trendsTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  trendsGrid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },

  trendItem: {
    flex: 1,
    alignItems: 'center',
  },

  trendLabel: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs / 2,
    textTransform: 'capitalize',
  },

  trendValue: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  recommendationsContainer: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
  },

  recommendationsTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  recommendationItem: {
    marginBottom: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  recommendationTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs / 2,
  },

  recommendationDescription: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    lineHeight: theme.typography.sizes.xs * 1.4,
  },

  // Monitor container
  monitorContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  // Time range styles
  timeRangeContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  timeRangeTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  timeRangeButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },

  timeRangeButton: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },

  selectedTimeRangeButton: {
    backgroundColor: theme.colors.primary + '20',
    borderColor: theme.colors.primary,
  },

  timeRangeButtonText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  selectedTimeRangeButtonText: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },

  // Metric selector styles
  metricSelectorContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  metricSelectorTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  metricButtons: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },

  metricButton: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
    borderWidth: 2,
    borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },

  selectedMetricButton: {
    backgroundColor: theme.colors.background.primary,
  },

  metricButtonText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  // Chart styles
  chartContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  chartTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  // Settings styles
  settingsContainer: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  settingsTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },

  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  settingLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.primary,
    fontWeight: theme.typography.weights.medium,
  },

  // Actions styles
  actionsContainer: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },

  actionButton: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    alignItems: 'center',
  },

  dangerButton: {
    backgroundColor: theme.colors.error,
  },

  actionButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },

  dangerButtonText: {
    color: theme.colors.text.inverse,
  },
});

export { PerformanceScreen };
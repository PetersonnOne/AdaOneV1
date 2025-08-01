import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Animated,
  Alert,
} from 'react-native';
import { PerformanceMetrics } from '../types';
import { theme } from '../styles/theme';
import { performanceService } from '../services/PerformanceService';

export interface PerformanceMonitorProps {
  metrics: PerformanceMetrics;
  showDetailedView?: boolean;
  onOptimizationSuggestion?: (suggestion: OptimizationSuggestion) => void;
  refreshInterval?: number;
  showAlerts?: boolean;
  compactMode?: boolean;
  testID?: string;
}

export interface OptimizationSuggestion {
  type: 'memory' | 'battery' | 'performance' | 'storage';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  action?: string;
  actionCallback?: () => void;
}

interface PerformanceAlert {
  id: string;
  type: 'warning' | 'error' | 'info';
  message: string;
  timestamp: Date;
  dismissed: boolean;
}

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({
  metrics,
  showDetailedView = false,
  onOptimizationSuggestion,
  refreshInterval = 1000,
  showAlerts = true,
  compactMode = false,
  testID,
}) => {
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics>(metrics);
  const [historicalData, setHistoricalData] = useState<PerformanceMetrics[]>([]);
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [screenData, setScreenData] = useState(Dimensions.get('window'));

  // Animation values
  const memoryAnimation = useRef(new Animated.Value(0)).current;
  const cpuAnimation = useRef(new Animated.Value(0)).current;
  const batteryAnimation = useRef(new Animated.Value(0)).current;

  // Refs for intervals
  const monitoringInterval = useRef<NodeJS.Timeout | null>(null);
  const alertCheckInterval = useRef<NodeJS.Timeout | null>(null);

  // Handle screen dimension changes
  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData(window);
    });

    return () => subscription?.remove();
  }, []);

  // Update metrics when prop changes
  useEffect(() => {
    setCurrentMetrics(metrics);
    updateAnimations(metrics);
  }, [metrics]);

  // Start/stop monitoring
  useEffect(() => {
    if (isMonitoring) {
      startMonitoring();
    } else {
      stopMonitoring();
    }

    return () => stopMonitoring();
  }, [isMonitoring, refreshInterval]);

  // Update animations based on metrics
  const updateAnimations = useCallback((metrics: PerformanceMetrics) => {
    Animated.parallel([
      Animated.timing(memoryAnimation, {
        toValue: metrics.memoryUsage / 100,
        duration: 500,
        useNativeDriver: false,
      }),
      Animated.timing(cpuAnimation, {
        toValue: metrics.cpuUsage / 100,
        duration: 500,
        useNativeDriver: false,
      }),
      Animated.timing(batteryAnimation, {
        toValue: metrics.batteryLevel / 100,
        duration: 500,
        useNativeDriver: false,
      }),
    ]).start();
  }, [memoryAnimation, cpuAnimation, batteryAnimation]);

  // Start performance monitoring
  const startMonitoring = useCallback(() => {
    if (monitoringInterval.current) return;

    monitoringInterval.current = setInterval(async () => {
      try {
        const newMetrics = await performanceService.getCurrentMetrics();
        setCurrentMetrics(newMetrics);
        updateAnimations(newMetrics);

        // Add to historical data (keep last 60 data points)
        setHistoricalData(prev => {
          const updated = [...prev, newMetrics];
          return updated.length > 60 ? updated.slice(-60) : updated;
        });

        // Check for performance issues
        checkPerformanceAlerts(newMetrics);

      } catch (error) {
        console.error('Failed to get performance metrics:', error);
      }
    }, refreshInterval);

    // Start alert checking
    alertCheckInterval.current = setInterval(() => {
      checkOptimizationSuggestions();
    }, 5000); // Check every 5 seconds

  }, [refreshInterval, updateAnimations]);

  // Stop performance monitoring
  const stopMonitoring = useCallback(() => {
    if (monitoringInterval.current) {
      clearInterval(monitoringInterval.current);
      monitoringInterval.current = null;
    }
    if (alertCheckInterval.current) {
      clearInterval(alertCheckInterval.current);
      alertCheckInterval.current = null;
    }
  }, []);

  // Check for performance alerts
  const checkPerformanceAlerts = useCallback((metrics: PerformanceMetrics) => {
    const newAlerts: PerformanceAlert[] = [];

    // Memory usage alerts
    if (metrics.memoryUsage > 90) {
      newAlerts.push({
        id: `memory-critical-${Date.now()}`,
        type: 'error',
        message: 'Critical memory usage detected. Consider closing other apps.',
        timestamp: new Date(),
        dismissed: false,
      });
    } else if (metrics.memoryUsage > 75) {
      newAlerts.push({
        id: `memory-warning-${Date.now()}`,
        type: 'warning',
        message: 'High memory usage detected. Performance may be affected.',
        timestamp: new Date(),
        dismissed: false,
      });
    }

    // CPU usage alerts
    if (metrics.cpuUsage > 85) {
      newAlerts.push({
        id: `cpu-warning-${Date.now()}`,
        type: 'warning',
        message: 'High CPU usage detected. Device may become hot.',
        timestamp: new Date(),
        dismissed: false,
      });
    }

    // Battery alerts
    if (metrics.batteryLevel < 15) {
      newAlerts.push({
        id: `battery-critical-${Date.now()}`,
        type: 'error',
        message: 'Low battery detected. Consider enabling power saving mode.',
        timestamp: new Date(),
        dismissed: false,
      });
    } else if (metrics.batteryLevel < 25) {
      newAlerts.push({
        id: `battery-warning-${Date.now()}`,
        type: 'warning',
        message: 'Battery level is getting low.',
        timestamp: new Date(),
        dismissed: false,
      });
    }

    // Add new alerts
    if (newAlerts.length > 0) {
      setAlerts(prev => [...prev, ...newAlerts].slice(-10)); // Keep last 10 alerts
    }
  }, []);

  // Check for optimization suggestions
  const checkOptimizationSuggestions = useCallback(() => {
    const suggestions: OptimizationSuggestion[] = [];

    // Memory optimization
    if (currentMetrics.memoryUsage > 80) {
      suggestions.push({
        type: 'memory',
        severity: currentMetrics.memoryUsage > 90 ? 'critical' : 'high',
        title: 'High Memory Usage',
        description: 'Memory usage is high. Consider switching to a lighter model or clearing app cache.',
        action: 'Optimize Memory',
        actionCallback: () => {
          Alert.alert(
            'Memory Optimization',
            'Would you like to switch to a lighter model to reduce memory usage?',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Switch Model', onPress: () => console.log('Switch to lighter model') }
            ]
          );
        },
      });
    }

    // Battery optimization
    if (currentMetrics.batteryLevel < 20 && currentMetrics.cpuUsage > 50) {
      suggestions.push({
        type: 'battery',
        severity: 'high',
        title: 'Battery Optimization',
        description: 'Low battery with high CPU usage. Consider reducing inference frequency.',
        action: 'Enable Power Saving',
        actionCallback: () => {
          Alert.alert(
            'Power Saving Mode',
            'Enable power saving mode to extend battery life?',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Enable', onPress: () => console.log('Enable power saving') }
            ]
          );
        },
      });
    }

    // Performance optimization
    if (currentMetrics.inferenceTime > 5000) {
      suggestions.push({
        type: 'performance',
        severity: 'medium',
        title: 'Slow Inference',
        description: 'Inference time is slower than expected. Consider optimizing model parameters.',
        action: 'Optimize Settings',
        actionCallback: () => {
          Alert.alert(
            'Performance Optimization',
            'Adjust model parameters to improve inference speed?',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Optimize', onPress: () => console.log('Optimize parameters') }
            ]
          );
        },
      });
    }

    // Send suggestions to parent component
    suggestions.forEach(suggestion => {
      onOptimizationSuggestion?.(suggestion);
    });
  }, [currentMetrics, onOptimizationSuggestion]);

  // Toggle monitoring
  const toggleMonitoring = useCallback(() => {
    setIsMonitoring(prev => !prev);
  }, []);

  // Dismiss alert
  const dismissAlert = useCallback((alertId: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId ? { ...alert, dismissed: true } : alert
      )
    );
  }, []);

  // Clear all alerts
  const clearAllAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  // Get performance status color
  const getStatusColor = useCallback((value: number, thresholds: { warning: number; critical: number }) => {
    if (value >= thresholds.critical) return theme.colors.error;
    if (value >= thresholds.warning) return theme.colors.warning;
    return theme.colors.success;
  }, []);

  // Format bytes
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Format time
  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  // Render metric card
  const renderMetricCard = (
    title: string,
    value: number,
    unit: string,
    animatedValue: Animated.Value,
    color: string,
    icon: string
  ) => (
    <View style={[styles.metricCard, compactMode && styles.compactMetricCard]}>
      <View style={styles.metricHeader}>
        <Text style={styles.metricIcon}>{icon}</Text>
        <Text style={[styles.metricTitle, compactMode && styles.compactMetricTitle]}>
          {title}
        </Text>
      </View>
      
      <View style={styles.metricContent}>
        <Text style={[styles.metricValue, { color }, compactMode && styles.compactMetricValue]}>
          {typeof value === 'number' ? value.toFixed(1) : value}{unit}
        </Text>
        
        {!compactMode && (
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: color,
                    width: animatedValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  },
                ]}
              />
            </View>
          </View>
        )}
      </View>
    </View>
  );

  // Render alerts section
  const renderAlerts = () => {
    const activeAlerts = alerts.filter(alert => !alert.dismissed);
    
    if (!showAlerts || activeAlerts.length === 0) {
      return null;
    }

    return (
      <View style={styles.alertsSection}>
        <View style={styles.alertsHeader}>
          <Text style={styles.alertsTitle}>Performance Alerts</Text>
          <TouchableOpacity
            style={styles.clearAlertsButton}
            onPress={clearAllAlerts}
            testID={`${testID}-clear-alerts`}
          >
            <Text style={styles.clearAlertsText}>Clear All</Text>
          </TouchableOpacity>
        </View>
        
        {activeAlerts.map((alert, index) => (
          <View
            key={alert.id}
            style={[
              styles.alertItem,
              alert.type === 'error' && styles.errorAlert,
              alert.type === 'warning' && styles.warningAlert,
              alert.type === 'info' && styles.infoAlert,
            ]}
          >
            <View style={styles.alertContent}>
              <Text style={styles.alertMessage}>{alert.message}</Text>
              <Text style={styles.alertTime}>
                {alert.timestamp.toLocaleTimeString()}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.dismissButton}
              onPress={() => dismissAlert(alert.id)}
              testID={`${testID}-dismiss-alert-${index}`}
            >
              <Text style={styles.dismissButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>
    );
  };

  // Render detailed metrics
  const renderDetailedMetrics = () => {
    if (!showDetailedView) return null;

    return (
      <View style={styles.detailedSection}>
        <Text style={styles.sectionTitle}>Detailed Metrics</Text>
        
        <View style={styles.detailGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Inference Time</Text>
            <Text style={styles.detailValue}>
              {formatTime(currentMetrics.inferenceTime)}
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Tokens/Second</Text>
            <Text style={styles.detailValue}>
              {currentMetrics.tokensPerSecond.toFixed(1)}
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Model Load Time</Text>
            <Text style={styles.detailValue}>
              {currentMetrics.modelLoadTime ? formatTime(currentMetrics.modelLoadTime) : 'N/A'}
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Storage Usage</Text>
            <Text style={styles.detailValue}>
              {formatBytes(currentMetrics.storageUsage)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, compactMode && styles.compactContainer]} testID={testID}>
      {/* Header */}
      {!compactMode && (
        <View style={styles.header}>
          <Text style={styles.title}>Performance Monitor</Text>
          <TouchableOpacity
            style={[styles.monitorButton, isMonitoring && styles.monitoringActive]}
            onPress={toggleMonitoring}
            testID={`${testID}-toggle-monitoring`}
          >
            <Text style={[styles.monitorButtonText, isMonitoring && styles.monitoringActiveText]}>
              {isMonitoring ? 'Stop' : 'Start'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        testID={`${testID}-scroll-view`}
      >
        {/* Main Metrics */}
        <View style={[styles.metricsGrid, compactMode && styles.compactMetricsGrid]}>
          {renderMetricCard(
            'Memory',
            currentMetrics.memoryUsage,
            '%',
            memoryAnimation,
            getStatusColor(currentMetrics.memoryUsage, { warning: 70, critical: 85 }),
            '🧠'
          )}
          
          {renderMetricCard(
            'CPU',
            currentMetrics.cpuUsage,
            '%',
            cpuAnimation,
            getStatusColor(currentMetrics.cpuUsage, { warning: 60, critical: 80 }),
            '⚡'
          )}
          
          {renderMetricCard(
            'Battery',
            currentMetrics.batteryLevel,
            '%',
            batteryAnimation,
            getStatusColor(100 - currentMetrics.batteryLevel, { warning: 75, critical: 85 }),
            '🔋'
          )}
        </View>

        {/* Alerts */}
        {renderAlerts()}

        {/* Detailed Metrics */}
        {renderDetailedMetrics()}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  compactContainer: {
    maxHeight: 200,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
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

  // Metrics grid styles
  metricsGrid: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },

  compactMetricsGrid: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },

  metricCard: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.shadows.sm,
  },

  compactMetricCard: {
    padding: theme.spacing.sm,
  },

  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },

  metricIcon: {
    fontSize: theme.typography.sizes.md,
    marginRight: theme.spacing.xs,
  },

  metricTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
  },

  compactMetricTitle: {
    fontSize: theme.typography.sizes.xs,
  },

  metricContent: {
    alignItems: 'center',
  },

  metricValue: {
    fontSize: theme.typography.sizes.xl,
    fontWeight: theme.typography.weights.bold,
    marginBottom: theme.spacing.xs,
  },

  compactMetricValue: {
    fontSize: theme.typography.sizes.md,
    marginBottom: theme.spacing.xs / 2,
  },

  progressContainer: {
    width: '100%',
    alignItems: 'center',
  },

  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: theme.colors.background.tertiary,
    borderRadius: 2,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 2,
  },

  // Alerts styles
  alertsSection: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.sm,
  },

  alertsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },

  alertsTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
  },

  clearAlertsButton: {
    backgroundColor: theme.colors.background.tertiary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
  },

  clearAlertsText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.medium,
  },

  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    marginBottom: theme.spacing.xs,
    borderLeftWidth: 4,
  },

  errorAlert: {
    backgroundColor: theme.colors.error + '20',
    borderLeftColor: theme.colors.error,
  },

  warningAlert: {
    backgroundColor: theme.colors.warning + '20',
    borderLeftColor: theme.colors.warning,
  },

  infoAlert: {
    backgroundColor: theme.colors.primary + '20',
    borderLeftColor: theme.colors.primary,
  },

  alertContent: {
    flex: 1,
  },

  alertMessage: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs / 2,
  },

  alertTime: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.tertiary,
  },

  dismissButton: {
    padding: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.background.tertiary,
  },

  dismissButtonText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.weights.bold,
  },

  // Detailed metrics styles
  detailedSection: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    ...theme.shadows.sm,
  },

  sectionTitle: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },

  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },

  detailItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    alignItems: 'center',
  },

  detailLabel: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs / 2,
    textAlign: 'center',
  },

  detailValue: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    textAlign: 'center',
  },
});

// Compact Performance Monitor for smaller spaces
export const CompactPerformanceMonitor: React.FC<Omit<PerformanceMonitorProps, 'compactMode'>> = (props) => {
  return (
    <PerformanceMonitor
      {...props}
      compactMode={true}
      showDetailedView={false}
      showAlerts={false}
    />
  );
};

// Real-time Performance Chart Component
export interface PerformanceChartProps {
  data: PerformanceMetrics[];
  metric: 'memoryUsage' | 'cpuUsage' | 'batteryLevel';
  height?: number;
  color?: string;
  testID?: string;
}

export const PerformanceChart: React.FC<PerformanceChartProps> = ({
  data,
  metric,
  height = 100,
  color = theme.colors.primary,
  testID,
}) => {
  const [screenData, setScreenData] = useState(Dimensions.get('window'));

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData(window);
    });

    return () => subscription?.remove();
  }, []);

  // Calculate chart points
  const chartWidth = screenData.width - (theme.spacing.md * 2);
  const maxDataPoints = Math.floor(chartWidth / 5); // 5px per data point
  const chartData = data.slice(-maxDataPoints);
  
  const maxValue = Math.max(...chartData.map(d => d[metric]), 100);
  const minValue = Math.min(...chartData.map(d => d[metric]), 0);
  const range = maxValue - minValue || 1;

  const points = chartData.map((item, index) => {
    const x = (index / (chartData.length - 1)) * chartWidth;
    const y = height - ((item[metric] - minValue) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  if (chartData.length < 2) {
    return (
      <View style={[chartStyles.container, { height }]} testID={testID}>
        <Text style={chartStyles.noDataText}>Collecting data...</Text>
      </View>
    );
  }

  return (
    <View style={[chartStyles.container, { height }]} testID={testID}>
      <svg width={chartWidth} height={height} style={chartStyles.svg}>
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Add gradient fill */}
        <defs>
          <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,${height} ${points} ${chartWidth},${height}`}
          fill="url(#gradient)"
        />
      </svg>
      
      {/* Value labels */}
      <View style={chartStyles.labels}>
        <Text style={chartStyles.labelText}>{maxValue.toFixed(0)}</Text>
        <Text style={chartStyles.labelText}>{minValue.toFixed(0)}</Text>
      </View>
    </View>
  );
};

const chartStyles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background.secondary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    position: 'relative',
    overflow: 'hidden',
  },

  svg: {
    position: 'absolute',
    top: theme.spacing.sm,
    left: theme.spacing.sm,
  },

  noDataText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.tertiary,
    textAlign: 'center',
    lineHeight: 100, // Match height prop
  },

  labels: {
    position: 'absolute',
    right: theme.spacing.xs,
    top: theme.spacing.sm,
    bottom: theme.spacing.sm,
    justifyContent: 'space-between',
  },

  labelText: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.tertiary,
    fontWeight: theme.typography.weights.medium,
  },
});

// Performance Monitor utilities
export const performanceMonitorUtils = {
  // Get performance status
  getPerformanceStatus: (metrics: PerformanceMetrics): 'good' | 'warning' | 'critical' => {
    const memoryStatus = metrics.memoryUsage > 85 ? 'critical' : metrics.memoryUsage > 70 ? 'warning' : 'good';
    const cpuStatus = metrics.cpuUsage > 80 ? 'critical' : metrics.cpuUsage > 60 ? 'warning' : 'good';
    const batteryStatus = metrics.batteryLevel < 15 ? 'critical' : metrics.batteryLevel < 25 ? 'warning' : 'good';

    if (memoryStatus === 'critical' || cpuStatus === 'critical' || batteryStatus === 'critical') {
      return 'critical';
    }
    if (memoryStatus === 'warning' || cpuStatus === 'warning' || batteryStatus === 'warning') {
      return 'warning';
    }
    return 'good';
  },

  // Calculate performance score
  calculatePerformanceScore: (metrics: PerformanceMetrics): number => {
    const memoryScore = Math.max(0, 100 - metrics.memoryUsage);
    const cpuScore = Math.max(0, 100 - metrics.cpuUsage);
    const batteryScore = metrics.batteryLevel;
    const inferenceScore = Math.max(0, 100 - (metrics.inferenceTime / 100)); // Normalize to 0-100

    return (memoryScore + cpuScore + batteryScore + inferenceScore) / 4;
  },

  // Get optimization recommendations
  getOptimizationRecommendations: (metrics: PerformanceMetrics): OptimizationSuggestion[] => {
    const recommendations: OptimizationSuggestion[] = [];

    if (metrics.memoryUsage > 80) {
      recommendations.push({
        type: 'memory',
        severity: metrics.memoryUsage > 90 ? 'critical' : 'high',
        title: 'Reduce Memory Usage',
        description: 'Switch to a lighter model or clear app cache to free up memory.',
        action: 'Optimize Memory',
      });
    }

    if (metrics.batteryLevel < 20 && metrics.cpuUsage > 50) {
      recommendations.push({
        type: 'battery',
        severity: 'high',
        title: 'Enable Power Saving',
        description: 'Reduce CPU usage to extend battery life.',
        action: 'Power Save Mode',
      });
    }

    if (metrics.inferenceTime > 5000) {
      recommendations.push({
        type: 'performance',
        severity: 'medium',
        title: 'Improve Inference Speed',
        description: 'Adjust model parameters or switch to a faster model.',
        action: 'Optimize Settings',
      });
    }

    return recommendations;
  },

  // Format performance metrics for display
  formatMetricsForDisplay: (metrics: PerformanceMetrics) => ({
    memory: `${metrics.memoryUsage.toFixed(1)}%`,
    cpu: `${metrics.cpuUsage.toFixed(1)}%`,
    battery: `${metrics.batteryLevel.toFixed(0)}%`,
    inference: `${metrics.inferenceTime}ms`,
    tokensPerSecond: `${metrics.tokensPerSecond.toFixed(1)} t/s`,
    storage: `${(metrics.storageUsage / (1024 * 1024 * 1024)).toFixed(1)} GB`,
  }),
};
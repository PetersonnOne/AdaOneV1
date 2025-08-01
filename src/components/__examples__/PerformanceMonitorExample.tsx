// Example usage of PerformanceMonitor component
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { 
  PerformanceMonitor, 
  CompactPerformanceMonitor,
  PerformanceChart,
  performanceMonitorUtils,
  OptimizationSuggestion 
} from '../PerformanceMonitor';
import { PerformanceMetrics } from '../../types';
import { theme } from '../../styles/theme';

export const PerformanceMonitorExample: React.FC = () => {
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics>({
    memoryUsage: 45.2,
    cpuUsage: 23.8,
    batteryLevel: 78,
    inferenceTime: 1250,
    tokensPerSecond: 18.5,
    modelLoadTime: 2300,
    storageUsage: 2.1 * 1024 * 1024 * 1024, // 2.1 GB in bytes
    timestamp: new Date(),
  });

  const [historicalData, setHistoricalData] = useState<PerformanceMetrics[]>([]);
  const [showDetailedView, setShowDetailedView] = useState(false);
  const [showAlerts, setShowAlerts] = useState(true);

  // Simulate real-time metrics updates
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMetrics(prev => {
        const newMetrics = {
          ...prev,
          memoryUsage: Math.max(20, Math.min(95, prev.memoryUsage + (Math.random() - 0.5) * 10)),
          cpuUsage: Math.max(10, Math.min(90, prev.cpuUsage + (Math.random() - 0.5) * 15)),
          batteryLevel: Math.max(5, Math.min(100, prev.batteryLevel - Math.random() * 0.5)),
          inferenceTime: Math.max(500, Math.min(8000, prev.inferenceTime + (Math.random() - 0.5) * 500)),
          tokensPerSecond: Math.max(5, Math.min(30, prev.tokensPerSecond + (Math.random() - 0.5) * 3)),
          timestamp: new Date(),
        };

        // Add to historical data
        setHistoricalData(prevHistory => {
          const updated = [...prevHistory, newMetrics];
          return updated.length > 50 ? updated.slice(-50) : updated;
        });

        return newMetrics;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleOptimizationSuggestion = (suggestion: OptimizationSuggestion) => {
    Alert.alert(
      suggestion.title,
      suggestion.description,
      [
        { text: 'Dismiss', style: 'cancel' },
        suggestion.actionCallback ? {
          text: suggestion.action || 'Take Action',
          onPress: suggestion.actionCallback
        } : undefined,
      ].filter(Boolean) as any
    );
  };

  const simulateHighUsage = () => {
    setCurrentMetrics(prev => ({
      ...prev,
      memoryUsage: 92,
      cpuUsage: 88,
      batteryLevel: 12,
      inferenceTime: 6500,
    }));
  };

  const simulateNormalUsage = () => {
    setCurrentMetrics(prev => ({
      ...prev,
      memoryUsage: 45,
      cpuUsage: 25,
      batteryLevel: 75,
      inferenceTime: 1200,
    }));
  };

  const getPerformanceStatus = () => {
    const status = performanceMonitorUtils.getPerformanceStatus(currentMetrics);
    const score = performanceMonitorUtils.calculatePerformanceScore(currentMetrics);
    const recommendations = performanceMonitorUtils.getOptimizationRecommendations(currentMetrics);

    Alert.alert(
      'Performance Analysis',
      `Status: ${status.toUpperCase()}\n` +
      `Score: ${score.toFixed(1)}/100\n` +
      `Recommendations: ${recommendations.length}\n\n` +
      recommendations.map(r => `• ${r.title}`).join('\n')
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>PerformanceMonitor Examples</Text>

      {/* Current Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <View style={styles.statusGrid}>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Memory</Text>
            <Text style={styles.statusValue}>{currentMetrics.memoryUsage.toFixed(1)}%</Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>CPU</Text>
            <Text style={styles.statusValue}>{currentMetrics.cpuUsage.toFixed(1)}%</Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Battery</Text>
            <Text style={styles.statusValue}>{currentMetrics.batteryLevel.toFixed(0)}%</Text>
          </View>
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>Inference</Text>
            <Text style={styles.statusValue}>{currentMetrics.inferenceTime}ms</Text>
          </View>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Controls</Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.button} onPress={simulateHighUsage}>
            <Text style={styles.buttonText}>High Usage</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={simulateNormalUsage}>
            <Text style={styles.buttonText}>Normal Usage</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={getPerformanceStatus}>
            <Text style={styles.buttonText}>Analysis</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={styles.button} 
            onPress={() => setShowDetailedView(!showDetailedView)}
          >
            <Text style={styles.buttonText}>
              {showDetailedView ? 'Hide' : 'Show'} Details
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.button} 
            onPress={() => setShowAlerts(!showAlerts)}
          >
            <Text style={styles.buttonText}>
              {showAlerts ? 'Hide' : 'Show'} Alerts
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Full Performance Monitor */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Full Performance Monitor</Text>
        <View style={styles.componentContainer}>
          <PerformanceMonitor
            metrics={currentMetrics}
            showDetailedView={showDetailedView}
            onOptimizationSuggestion={handleOptimizationSuggestion}
            refreshInterval={2000}
            showAlerts={showAlerts}
            testID="full-performance-monitor"
          />
        </View>
      </View>

      {/* Compact Performance Monitor */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Compact Performance Monitor</Text>
        <View style={styles.componentContainer}>
          <CompactPerformanceMonitor
            metrics={currentMetrics}
            onOptimizationSuggestion={handleOptimizationSuggestion}
            testID="compact-performance-monitor"
          />
        </View>
      </View>

      {/* Performance Charts */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Performance Charts</Text>
        
        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Memory Usage</Text>
          <PerformanceChart
            data={historicalData}
            metric="memoryUsage"
            height={80}
            color={theme.colors.primary}
            testID="memory-chart"
          />
        </View>

        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>CPU Usage</Text>
          <PerformanceChart
            data={historicalData}
            metric="cpuUsage"
            height={80}
            color={theme.colors.warning}
            testID="cpu-chart"
          />
        </View>

        <View style={styles.chartContainer}>
          <Text style={styles.chartTitle}>Battery Level</Text>
          <PerformanceChart
            data={historicalData}
            metric="batteryLevel"
            height={80}
            color={theme.colors.success}
            testID="battery-chart"
          />
        </View>
      </View>

      {/* Performance Utilities Demo */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Performance Analysis</Text>
        <View style={styles.analysisContainer}>
          <View style={styles.analysisItem}>
            <Text style={styles.analysisLabel}>Overall Status</Text>
            <Text style={[
              styles.analysisValue,
              { color: getStatusColor(performanceMonitorUtils.getPerformanceStatus(currentMetrics)) }
            ]}>
              {performanceMonitorUtils.getPerformanceStatus(currentMetrics).toUpperCase()}
            </Text>
          </View>
          
          <View style={styles.analysisItem}>
            <Text style={styles.analysisLabel}>Performance Score</Text>
            <Text style={styles.analysisValue}>
              {performanceMonitorUtils.calculatePerformanceScore(currentMetrics).toFixed(1)}/100
            </Text>
          </View>
          
          <View style={styles.analysisItem}>
            <Text style={styles.analysisLabel}>Recommendations</Text>
            <Text style={styles.analysisValue}>
              {performanceMonitorUtils.getOptimizationRecommendations(currentMetrics).length}
            </Text>
          </View>
        </View>

        {/* Formatted Metrics */}
        <View style={styles.formattedMetrics}>
          <Text style={styles.formattedTitle}>Formatted Metrics</Text>
          {Object.entries(performanceMonitorUtils.formatMetricsForDisplay(currentMetrics)).map(([key, value]) => (
            <View key={key} style={styles.formattedItem}>
              <Text style={styles.formattedLabel}>{key}:</Text>
              <Text style={styles.formattedValue}>{value}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );

  function getStatusColor(status: string) {
    switch (status) {
      case 'good': return theme.colors.success;
      case 'warning': return theme.colors.warning;
      case 'critical': return theme.colors.error;
      default: return theme.colors.text.secondary;
    }
  }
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

  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },

  statusItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    alignItems: 'center',
  },

  statusLabel: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs / 2,
  },

  statusValue: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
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

  chartContainer: {
    marginBottom: theme.spacing.md,
  },

  chartTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.xs,
  },

  analysisContainer: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },

  analysisItem: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    alignItems: 'center',
  },

  analysisLabel: {
    fontSize: theme.typography.sizes.xs,
    color: theme.colors.text.secondary,
    marginBottom: theme.spacing.xs / 2,
    textAlign: 'center',
  },

  analysisValue: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    textAlign: 'center',
  },

  formattedMetrics: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
  },

  formattedTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.sm,
  },

  formattedItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.xs / 2,
  },

  formattedLabel: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.secondary,
    textTransform: 'capitalize',
  },

  formattedValue: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.primary,
  },
});
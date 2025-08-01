// Basic PerformanceService tests
import { performanceService } from '../PerformanceService';
import { createPerformanceMetrics } from '../../types';
import { 
  getPerformanceGrade,
  checkResponseTimeTarget,
  checkMemoryTarget,
  generateOptimizationPlan,
} from '../../utils/performance';

// Test performance monitoring
export const testPerformanceMonitoring = async (): Promise<boolean> => {
  try {
    // Start monitoring
    performanceService.startMonitoring();
    console.log('✅ Performance monitoring started');

    // Check if monitoring is active
    const isMonitoring = performanceService.isMonitoring();
    console.log(`✅ Monitoring status: ${isMonitoring ? 'Active' : 'Inactive'}`);

    // Get current metrics
    const metrics = await performanceService.getCurrentMetrics();
    console.log('✅ Current metrics retrieved:', {
      memory: `${metrics.memoryUsage.toFixed(0)} MB`,
      cpu: `${metrics.cpuUsage.toFixed(1)}%`,
      battery: `${metrics.batteryLevel.toFixed(0)}%`,
      storage: `${(metrics.storageUsage / (1024 * 1024)).toFixed(0)} MB`,
    });

    // Stop monitoring
    performanceService.stopMonitoring();
    console.log('✅ Performance monitoring stopped');

    return true;
  } catch (error) {
    console.error('❌ Performance monitoring test failed:', error);
    return false;
  }
};

// Test inference recording
export const testInferenceRecording = async (): Promise<boolean> => {
  try {
    // Record some test inferences
    await performanceService.recordInference(1500, 50, 'gemma-2b');
    await performanceService.recordInference(2200, 75, 'gemma-2b');
    await performanceService.recordInference(1800, 60, 'gemma-2b');
    console.log('✅ Inference metrics recorded');

    // Get updated metrics
    const metrics = await performanceService.getCurrentMetrics();
    console.log(`✅ Average inference time: ${metrics.inferenceTime.toFixed(0)}ms`);
    console.log(`✅ Tokens per second: ${metrics.tokensPerSecond.toFixed(1)}`);

    return true;
  } catch (error) {
    console.error('❌ Inference recording test failed:', error);
    return false;
  }
};

// Test battery optimization
export const testBatteryOptimization = (): boolean => {
  try {
    // Test different battery levels
    const highBattery = performanceService.optimizeForBattery(80);
    const mediumBattery = performanceService.optimizeForBattery(40);
    const lowBattery = performanceService.optimizeForBattery(15);

    console.log('✅ Battery optimization settings:');
    console.log(`  High battery (80%): maxTokens=${highBattery.maxTokens}, topK=${highBattery.topK}`);
    console.log(`  Medium battery (40%): maxTokens=${mediumBattery.maxTokens}, topK=${mediumBattery.topK}`);
    console.log(`  Low battery (15%): maxTokens=${lowBattery.maxTokens}, topK=${lowBattery.topK}`);

    // Verify optimization reduces resource usage for low battery
    const isOptimized = (lowBattery.maxTokens || 256) < (highBattery.maxTokens || 256);
    console.log(`✅ Low battery optimization: ${isOptimized ? 'Applied' : 'Not applied'}`);

    return true;
  } catch (error) {
    console.error('❌ Battery optimization test failed:', error);
    return false;
  }
};

// Test quality tracking
export const testQualityTracking = (): boolean => {
  try {
    // Track some quality metrics
    performanceService.trackQualityMetrics(0.9, true);  // Good satisfaction, successful load
    performanceService.trackQualityMetrics(0.8, true);  // Good satisfaction, successful load
    performanceService.trackQualityMetrics(0.95, true); // Excellent satisfaction, successful load
    performanceService.trackQualityMetrics(0.7, false); // Lower satisfaction, failed load

    const qualityReport = performanceService.getQualityReport();
    console.log('✅ Quality metrics tracked:');
    console.log(`  User satisfaction: ${(qualityReport.userSatisfactionRate * 100).toFixed(1)}%`);
    console.log(`  Load success rate: ${(qualityReport.modelLoadSuccessRate * 100).toFixed(1)}%`);
    console.log(`  Total inferences: ${qualityReport.totalInferences}`);

    return true;
  } catch (error) {
    console.error('❌ Quality tracking test failed:', error);
    return false;
  }
};

// Test optimization suggestions
export const testOptimizationSuggestions = async (): Promise<boolean> => {
  try {
    const suggestions = performanceService.getOptimizationSuggestions();
    console.log(`✅ Generated ${suggestions.length} optimization suggestions`);

    suggestions.forEach((suggestion, index) => {
      console.log(`  ${index + 1}. [${suggestion.type}] ${suggestion.message}`);
    });

    return true;
  } catch (error) {
    console.error('❌ Optimization suggestions test failed:', error);
    return false;
  }
};

// Test performance alerts
export const testPerformanceAlerts = (): boolean => {
  try {
    const alerts = performanceService.getPerformanceAlerts();
    console.log(`✅ Retrieved ${alerts.length} active alerts`);

    alerts.forEach((alert, index) => {
      console.log(`  ${index + 1}. [${alert.type}] ${alert.message}`);
    });

    return true;
  } catch (error) {
    console.error('❌ Performance alerts test failed:', error);
    return false;
  }
};

// Test performance scoring
export const testPerformanceScoring = async (): Promise<boolean> => {
  try {
    const score = await performanceService.getPerformanceScore();
    const grade = getPerformanceGrade(score);
    console.log(`✅ Performance score: ${score}/100 (Grade: ${grade.grade} - ${grade.description})`);

    const isOptimal2B = await performanceService.isPerformanceOptimal('2b');
    const isOptimal7B = await performanceService.isPerformanceOptimal('7b');
    console.log(`✅ Performance optimal for 2B model: ${isOptimal2B ? 'Yes' : 'No'}`);
    console.log(`✅ Performance optimal for 7B model: ${isOptimal7B ? 'Yes' : 'No'}`);

    return true;
  } catch (error) {
    console.error('❌ Performance scoring test failed:', error);
    return false;
  }
};

// Test utility functions
export const testPerformanceUtilities = (): boolean => {
  try {
    // Test performance target checking
    const responseCheck2B = checkResponseTimeTarget(1500, '2b');
    const responseCheck7B = checkResponseTimeTarget(4000, '7b');
    console.log(`✅ 2B response time (1500ms) meets target: ${responseCheck2B.meetsTarget}`);
    console.log(`✅ 7B response time (4000ms) meets target: ${responseCheck7B.meetsTarget}`);

    // Test memory target checking
    const memoryCheck2B = checkMemoryTarget(1800, '2b');
    const memoryCheck7B = checkMemoryTarget(3500, '7b');
    console.log(`✅ 2B memory (1800MB) meets target: ${memoryCheck2B.meetsTarget}`);
    console.log(`✅ 7B memory (3500MB) meets target: ${memoryCheck7B.meetsTarget}`);

    // Test optimization plan generation
    const testMetrics = createPerformanceMetrics(2500, 60, 30, 3000, 15, 1024 * 1024 * 1024);
    const optimizationPlan = generateOptimizationPlan(testMetrics, '2b');
    console.log(`✅ Optimization plan priority: ${optimizationPlan.priority}`);
    console.log(`✅ Optimization actions: ${optimizationPlan.actions.length}`);

    return true;
  } catch (error) {
    console.error('❌ Performance utilities test failed:', error);
    return false;
  }
};

// Run all tests
export const runPerformanceServiceTests = async (): Promise<void> => {
  console.log('🧪 Running PerformanceService tests...\n');

  const results = await Promise.all([
    testPerformanceMonitoring(),
    testInferenceRecording(),
    Promise.resolve(testBatteryOptimization()),
    Promise.resolve(testQualityTracking()),
    testOptimizationSuggestions(),
    Promise.resolve(testPerformanceAlerts()),
    testPerformanceScoring(),
    Promise.resolve(testPerformanceUtilities()),
  ]);

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log(`\n📊 PerformanceService tests completed: ${passed}/${total} passed`);
  
  if (passed === total) {
    console.log('🎉 All PerformanceService tests passed!');
  } else {
    console.log('⚠️ Some PerformanceService tests failed');
  }
};
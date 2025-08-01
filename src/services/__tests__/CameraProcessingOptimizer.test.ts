import { CameraProcessingOptimizer } from '../CameraProcessingOptimizer';
import { AnalysisType } from '../../types/ExperienceAI';

describe('CameraProcessingOptimizer', () => {
  let optimizer: CameraProcessingOptimizer;

  beforeEach(() => {
    optimizer = new CameraProcessingOptimizer();
  });

  describe('Device Capabilities', () => {
    it('should detect device capabilities', () => {
      const capabilities = optimizer.getDeviceCapabilities();
      
      expect(capabilities).toHaveProperty('hasGPU');
      expect(capabilities).toHaveProperty('totalMemory');
      expect(capabilities).toHaveProperty('cpuCores');
      expect(capabilities).toHaveProperty('batteryLevel');
      expect(capabilities).toHaveProperty('platform');
    });

    it('should select appropriate processing profile', () => {
      const profile = optimizer.getCurrentProfile();
      
      expect(profile).toHaveProperty('id');
      expect(profile).toHaveProperty('maxConcurrentAnalysis');
      expect(profile).toHaveProperty('frameSkipRatio');
      expect(profile).toHaveProperty('useGPUAcceleration');
    });
  });

  describe('Frame Processing', () => {
    it('should determine when to process frames', () => {
      const shouldProcess1 = optimizer.shouldProcessFrame();
      const shouldProcess2 = optimizer.shouldProcessFrame();
      
      // First frame should be processed
      expect(shouldProcess1).toBe(true);
      
      // Second frame might be skipped due to timing
      expect(typeof shouldProcess2).toBe('boolean');
    });

    it('should respect frame skip ratio', () => {
      let processedFrames = 0;
      const totalFrames = 100;
      
      for (let i = 0; i < totalFrames; i++) {
        if (optimizer.shouldProcessFrame()) {
          processedFrames++;
        }
        // Simulate time passing
        jest.advanceTimersByTime(16); // ~60fps
      }
      
      // Should process fewer frames than total due to skip ratio
      expect(processedFrames).toBeLessThan(totalFrames);
    });
  });

  describe('GPU Acceleration', () => {
    it('should enable GPU acceleration for supported analysis types', async () => {
      const ocrAcceleration = await optimizer.enableGPUAcceleration(AnalysisType.OCR);
      const objectDetectionAcceleration = await optimizer.enableGPUAcceleration(AnalysisType.OBJECT_DETECTION);
      
      expect(typeof ocrAcceleration).toBe('boolean');
      expect(typeof objectDetectionAcceleration).toBe('boolean');
    });

    it('should return consistent GPU status', async () => {
      const capabilities = optimizer.getDeviceCapabilities();
      const profile = optimizer.getCurrentProfile();
      
      const expectedGPUStatus = capabilities.hasGPU && profile.useGPUAcceleration;
      const actualGPUStatus = await optimizer.enableGPUAcceleration(AnalysisType.OCR);
      
      expect(actualGPUStatus).toBe(expectedGPUStatus);
    });
  });

  describe('Adaptive Processing', () => {
    it('should adapt processing intensity based on metrics', () => {
      const initialProfile = optimizer.getCurrentProfile();
      
      // Simulate high processing time
      const highLatencyMetrics = {
        averageProcessingTime: initialProfile.analysisTimeout * 0.9,
        frameDropRate: 0.3,
        memoryUsage: initialProfile.memoryThreshold * 0.5,
        batteryDrain: 3,
        queueLength: 2,
        errorRate: 0.1
      };
      
      optimizer.adaptProcessingIntensity(highLatencyMetrics);
      
      const adaptedProfile = optimizer.getCurrentProfile();
      
      // Frame skip ratio should increase to reduce load
      expect(adaptedProfile.frameSkipRatio).toBeGreaterThanOrEqual(initialProfile.frameSkipRatio);
    });

    it('should handle memory pressure', () => {
      const initialProfile = optimizer.getCurrentProfile();
      
      // Simulate high memory usage
      const highMemoryMetrics = {
        averageProcessingTime: 500,
        frameDropRate: 0.1,
        memoryUsage: initialProfile.memoryThreshold * 0.95,
        batteryDrain: 2,
        queueLength: 1,
        errorRate: 0.05
      };
      
      optimizer.adaptProcessingIntensity(highMemoryMetrics);
      
      const adaptedProfile = optimizer.getCurrentProfile();
      
      // Should reduce concurrent analysis to save memory
      expect(adaptedProfile.maxConcurrentAnalysis).toBeLessThanOrEqual(initialProfile.maxConcurrentAnalysis);
    });
  });

  describe('Performance Metrics', () => {
    it('should provide current metrics', () => {
      const metrics = optimizer.getMetrics();
      
      expect(metrics).toHaveProperty('averageProcessingTime');
      expect(metrics).toHaveProperty('frameDropRate');
      expect(metrics).toHaveProperty('memoryUsage');
      expect(metrics).toHaveProperty('batteryDrain');
      expect(metrics).toHaveProperty('queueLength');
      expect(metrics).toHaveProperty('errorRate');
    });

    it('should initialize metrics with reasonable defaults', () => {
      const metrics = optimizer.getMetrics();
      
      expect(metrics.averageProcessingTime).toBeGreaterThanOrEqual(0);
      expect(metrics.frameDropRate).toBeGreaterThanOrEqual(0);
      expect(metrics.frameDropRate).toBeLessThanOrEqual(1);
      expect(metrics.memoryUsage).toBeGreaterThanOrEqual(0);
      expect(metrics.batteryDrain).toBeGreaterThanOrEqual(0);
      expect(metrics.queueLength).toBeGreaterThanOrEqual(0);
      expect(metrics.errorRate).toBeGreaterThanOrEqual(0);
      expect(metrics.errorRate).toBeLessThanOrEqual(1);
    });
  });
});
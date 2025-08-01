import { Platform } from 'react-native';
import { PlatformOptimizationService, platformOptimizationService } from '../PlatformOptimizationService';

// Mock React Native Platform
jest.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
    Version: '15.0',
  },
  NativeModules: {},
  DeviceInfo: {},
}));

describe('PlatformOptimizationService', () => {
  let service: PlatformOptimizationService;

  beforeEach(() => {
    service = PlatformOptimizationService.getInstance();
    // Reset initialization state
    (service as any).isInitialized = false;
    (service as any).capabilities = null;
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = PlatformOptimizationService.getInstance();
      const instance2 = PlatformOptimizationService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      await service.initialize();
      
      const capabilities = service.getCapabilities();
      const config = service.getConfig();
      
      expect(capabilities).toBeDefined();
      expect(config).toBeDefined();
    });

    it('should not reinitialize if already initialized', async () => {
      await service.initialize();
      const firstCapabilities = service.getCapabilities();
      
      await service.initialize();
      const secondCapabilities = service.getCapabilities();
      
      expect(firstCapabilities).toBe(secondCapabilities);
    });

    it('should handle initialization errors gracefully', async () => {
      // Mock a method to throw an error
      jest.spyOn(service as any, 'detectPlatformCapabilities').mockRejectedValueOnce(
        new Error('Detection failed')
      );
      
      await expect(service.initialize()).rejects.toThrow('Detection failed');
    });
  });

  describe('iOS Platform Detection', () => {
    beforeEach(() => {
      (Platform as any).OS = 'ios';
      (Platform as any).Version = '15.0';
    });

    it('should detect iOS capabilities correctly', async () => {
      await service.initialize();
      
      const capabilities = service.getCapabilities();
      
      expect(capabilities).toBeDefined();
      expect(capabilities!.hasMetalSupport).toBe(true);
      expect(capabilities!.supportedComputeUnits).toContain('cpu');
      expect(capabilities!.supportedComputeUnits).toContain('gpu');
      expect(capabilities!.preferredDataFormat).toBe('float16');
    });

    it('should configure iOS optimizations correctly', async () => {
      await service.initialize();
      
      const config = service.getConfig();
      
      expect(config.useMetalShaders).toBe(true);
      expect(config.enableGPUAcceleration).toBe(true);
      expect(config.useNNAPI).toBe(false); // iOS doesn't use NNAPI
    });

    it('should provide iOS UI adaptations', () => {
      const uiAdaptations = service.getUIAdaptations();
      
      expect(uiAdaptations.statusBarStyle).toBe('dark-content');
      expect(uiAdaptations.safeAreaInsets).toBe(true);
      expect(uiAdaptations.hapticFeedbackStyle).toBe('impactMedium');
    });
  });

  describe('Android Platform Detection', () => {
    beforeEach(() => {
      (Platform as any).OS = 'android';
      (Platform as any).Version = 30;
    });

    it('should detect Android capabilities correctly', async () => {
      await service.initialize();
      
      const capabilities = service.getCapabilities();
      
      expect(capabilities).toBeDefined();
      expect(capabilities!.hasNNAPISupport).toBe(true);
      expect(capabilities!.supportedComputeUnits).toContain('cpu');
      expect(capabilities!.supportedComputeUnits).toContain('nnapi');
      expect(capabilities!.preferredDataFormat).toBe('int8');
    });

    it('should configure Android optimizations correctly', async () => {
      await service.initialize();
      
      const config = service.getConfig();
      
      expect(config.useNNAPI).toBe(true);
      expect(config.enableGPUAcceleration).toBe(true);
      expect(config.useMetalShaders).toBe(false); // Android doesn't use Metal
    });

    it('should provide Android UI adaptations', () => {
      const uiAdaptations = service.getUIAdaptations();
      
      expect(uiAdaptations.statusBarStyle).toBe('dark-content');
      expect(uiAdaptations.safeAreaInsets).toBe(false);
      expect(uiAdaptations.hapticFeedbackStyle).toBe('keyboardTap');
    });
  });

  describe('Inference Optimization', () => {
    const mockModelPath = '/path/to/model.tflite';
    const mockInputData = new Float32Array([1, 2, 3, 4]);

    it('should optimize inference on iOS', async () => {
      (Platform as any).OS = 'ios';
      await service.initialize();
      
      const result = await service.optimizeInference(mockModelPath, mockInputData);
      
      expect(result.success).toBe(true);
      expect(result.performanceGain).toBeGreaterThan(0);
      expect(result.memoryReduction).toBeGreaterThan(0);
    });

    it('should optimize inference on Android', async () => {
      (Platform as any).OS = 'android';
      await service.initialize();
      
      const result = await service.optimizeInference(mockModelPath, mockInputData);
      
      expect(result.success).toBe(true);
      expect(result.performanceGain).toBeGreaterThan(0);
      expect(result.memoryReduction).toBeGreaterThan(0);
    });

    it('should handle unsupported platforms', async () => {
      (Platform as any).OS = 'web';
      await service.initialize();
      
      const result = await service.optimizeInference(mockModelPath, mockInputData);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Unsupported platform');
    });

    it('should handle optimization errors', async () => {
      (Platform as any).OS = 'ios';
      await service.initialize();
      
      // Mock an optimization method to throw an error
      jest.spyOn(service as any, 'optimizeForIOS').mockRejectedValueOnce(
        new Error('Optimization failed')
      );
      
      const result = await service.optimizeInference(mockModelPath, mockInputData);
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Optimization failed');
    });
  });

  describe('Memory Optimization', () => {
    it('should optimize memory on iOS', async () => {
      (Platform as any).OS = 'ios';
      await service.initialize();
      
      const result = await service.optimizeMemoryManagement();
      
      expect(result.success).toBe(true);
      expect(result.memoryReduction).toBeGreaterThan(0);
    });

    it('should optimize memory on Android', async () => {
      (Platform as any).OS = 'android';
      await service.initialize();
      
      const result = await service.optimizeMemoryManagement();
      
      expect(result.success).toBe(true);
      expect(result.memoryReduction).toBeGreaterThan(0);
    });

    it('should handle memory optimization errors', async () => {
      (Platform as any).OS = 'ios';
      await service.initialize();
      
      // Mock a memory optimization method to throw an error
      jest.spyOn(service as any, 'optimizeIOSMemory').mockRejectedValueOnce(
        new Error('Memory optimization failed')
      );
      
      const result = await service.optimizeMemoryManagement();
      
      expect(result.success).toBe(false);
      expect(result.error).toBe('Memory optimization failed');
    });
  });

  describe('Configuration Management', () => {
    it('should update configuration correctly', async () => {
      await service.initialize();
      
      const originalConfig = service.getConfig();
      const newConfig = { memoryOptimizationLevel: 'high' as const };
      
      service.updateConfig(newConfig);
      const updatedConfig = service.getConfig();
      
      expect(updatedConfig.memoryOptimizationLevel).toBe('high');
      expect(updatedConfig.useMetalShaders).toBe(originalConfig.useMetalShaders);
    });

    it('should maintain other config values when updating', async () => {
      await service.initialize();
      
      const originalConfig = service.getConfig();
      service.updateConfig({ enableGPUAcceleration: false });
      const updatedConfig = service.getConfig();
      
      expect(updatedConfig.enableGPUAcceleration).toBe(false);
      expect(updatedConfig.memoryOptimizationLevel).toBe(originalConfig.memoryOptimizationLevel);
    });
  });

  describe('Platform-Specific Optimizations', () => {
    describe('iOS Metal Shaders', () => {
      it('should use Metal shaders when available', async () => {
        (Platform as any).OS = 'ios';
        await service.initialize();
        
        const mockInputData = new Float32Array([1, 2, 3, 4]);
        const result = await (service as any).useMetalShaders('/path/to/model', mockInputData);
        
        expect(result.success).toBe(true);
        expect(result.performanceGain).toBe(40);
        expect(result.memoryReduction).toBe(20 * 1024 * 1024);
      });

      it('should use Core ML optimizations', async () => {
        (Platform as any).OS = 'ios';
        await service.initialize();
        
        const result = await (service as any).useCoreMLOptimizations('/path/to/model');
        
        expect(result.success).toBe(true);
        expect(result.performanceGain).toBe(25);
        expect(result.memoryReduction).toBe(15 * 1024 * 1024);
      });
    });

    describe('Android NNAPI', () => {
      it('should use NNAPI when available', async () => {
        (Platform as any).OS = 'android';
        (Platform as any).Version = 30;
        await service.initialize();
        
        const mockInputData = new Float32Array([1, 2, 3, 4]);
        const result = await (service as any).useNNAPI('/path/to/model', mockInputData);
        
        expect(result.success).toBe(true);
        expect(result.performanceGain).toBe(35);
        expect(result.memoryReduction).toBe(25 * 1024 * 1024);
      });

      it('should use GPU acceleration on Android', async () => {
        (Platform as any).OS = 'android';
        await service.initialize();
        
        const result = await (service as any).useAndroidGPUAcceleration('/path/to/model');
        
        expect(result.success).toBe(true);
        expect(result.performanceGain).toBe(30);
        expect(result.memoryReduction).toBe(15 * 1024 * 1024);
      });
    });
  });

  describe('Device Detection', () => {
    it('should detect Metal support on modern iOS', async () => {
      (Platform as any).OS = 'ios';
      (Platform as any).Version = '15.0';
      
      const hasMetalSupport = await (service as any).detectMetalSupport();
      expect(hasMetalSupport).toBe(true);
    });

    it('should not detect Metal support on old iOS', async () => {
      (Platform as any).OS = 'ios';
      (Platform as any).Version = '10.0';
      
      const hasMetalSupport = await (service as any).detectMetalSupport();
      expect(hasMetalSupport).toBe(false);
    });

    it('should detect NNAPI support on modern Android', async () => {
      (Platform as any).OS = 'android';
      (Platform as any).Version = 30;
      
      const hasNNAPISupport = await (service as any).detectNNAPISupport();
      expect(hasNNAPISupport).toBe(true);
    });

    it('should not detect NNAPI support on old Android', async () => {
      (Platform as any).OS = 'android';
      (Platform as any).Version = 25;
      
      const hasNNAPISupport = await (service as any).detectNNAPISupport();
      expect(hasNNAPISupport).toBe(false);
    });

    it('should detect Neural Engine on supported devices', () => {
      const hasNeuralEngine = (service as any).hasNeuralEngine('iPhone12,1');
      expect(hasNeuralEngine).toBe(true);
    });

    it('should not detect Neural Engine on unsupported devices', () => {
      const hasNeuralEngine = (service as any).hasNeuralEngine('iPhone8,1');
      expect(hasNeuralEngine).toBe(false);
    });
  });

  describe('Performance Benchmarks', () => {
    it('should complete initialization within reasonable time', async () => {
      const startTime = Date.now();
      await service.initialize();
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
    });

    it('should complete inference optimization within reasonable time', async () => {
      await service.initialize();
      
      const startTime = Date.now();
      await service.optimizeInference('/path/to/model', new Float32Array([1, 2, 3, 4]));
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });

    it('should complete memory optimization within reasonable time', async () => {
      await service.initialize();
      
      const startTime = Date.now();
      await service.optimizeMemoryManagement();
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      expect(duration).toBeLessThan(3000); // Should complete within 3 seconds
    });
  });

  describe('Error Handling', () => {
    it('should handle missing native modules gracefully', async () => {
      // Mock missing native modules
      jest.spyOn(service as any, 'detectPlatformCapabilities').mockImplementation(async () => {
        throw new Error('Native module not found');
      });
      
      await expect(service.initialize()).rejects.toThrow('Native module not found');
    });

    it('should provide fallback capabilities when detection fails', async () => {
      // Mock partial detection failure
      jest.spyOn(service as any, 'getIOSMemoryBandwidth').mockRejectedValueOnce(
        new Error('Memory detection failed')
      );
      
      // Should still initialize with default values
      await service.initialize();
      const capabilities = service.getCapabilities();
      
      expect(capabilities).toBeDefined();
    });
  });
});
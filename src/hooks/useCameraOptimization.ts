import { useState, useEffect, useCallback } from 'react';
import { cameraProcessingOptimizer, ProcessingMetrics, ProcessingProfile, DeviceCapabilities } from '../services/CameraProcessingOptimizer';
import { AnalysisType } from '../types/ExperienceAI';

export interface UseCameraOptimizationReturn {
  metrics: ProcessingMetrics;
  profile: ProcessingProfile;
  capabilities: DeviceCapabilities;
  shouldProcessFrame: () => boolean;
  enableGPUAcceleration: (type: AnalysisType) => Promise<boolean>;
  updateMetrics: (newMetrics: Partial<ProcessingMetrics>) => void;
  isOptimized: boolean;
}

export const useCameraOptimization = (): UseCameraOptimizationReturn => {
  const [metrics, setMetrics] = useState<ProcessingMetrics>(cameraProcessingOptimizer.getMetrics());
  const [profile, setProfile] = useState<ProcessingProfile>(cameraProcessingOptimizer.getCurrentProfile());
  const [capabilities] = useState<DeviceCapabilities>(cameraProcessingOptimizer.getDeviceCapabilities());

  useEffect(() => {
    const handleMetricsUpdate = (newMetrics: ProcessingMetrics) => {
      setMetrics(newMetrics);
    };

    const handleProfileUpdate = (newProfile: ProcessingProfile) => {
      setProfile(newProfile);
    };

    cameraProcessingOptimizer.on('metricsUpdated', handleMetricsUpdate);
    cameraProcessingOptimizer.on('profileUpdated', handleProfileUpdate);

    return () => {
      cameraProcessingOptimizer.off('metricsUpdated', handleMetricsUpdate);
      cameraProcessingOptimizer.off('profileUpdated', handleProfileUpdate);
    };
  }, []);

  const shouldProcessFrame = useCallback(() => {
    return cameraProcessingOptimizer.shouldProcessFrame();
  }, []);

  const enableGPUAcceleration = useCallback(async (type: AnalysisType) => {
    return await cameraProcessingOptimizer.enableGPUAcceleration(type);
  }, []);

  const updateMetrics = useCallback((newMetrics: Partial<ProcessingMetrics>) => {
    const updatedMetrics = { ...metrics, ...newMetrics };
    setMetrics(updatedMetrics);
    cameraProcessingOptimizer.adaptProcessingIntensity(updatedMetrics);
  }, [metrics]);

  const isOptimized = metrics.averageProcessingTime < profile.analysisTimeout && 
                     metrics.memoryUsage < profile.memoryThreshold;

  return {
    metrics,
    profile,
    capabilities,
    shouldProcessFrame,
    enableGPUAcceleration,
    updateMetrics,
    isOptimized
  };
};
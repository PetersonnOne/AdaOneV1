import { useState, useEffect, useCallback, useRef } from 'react';
import PersonaAwareCameraService, {
  PersonaAwareAnalysisResult,
  PersonaPerformanceMetrics,
} from '../services/PersonaAwareCameraService';
import {
  CameraFrame,
  AnalysisType,
} from '../types/ExperienceAI';
import {
  AIPersona,
} from '../types/Persona';

interface UsePersonaAwareCameraOptions {
  autoAnalyze?: boolean;
  analysisTypes?: AnalysisType[];
  niche?: string;
  enablePerformanceTracking?: boolean;
}

interface UsePersonaAwareCameraReturn {
  // Analysis state
  isAnalyzing: boolean;
  lastAnalysisResult: PersonaAwareAnalysisResult | null;
  analysisHistory: PersonaAwareAnalysisResult[];
  
  // Persona state
  activePersona: AIPersona | null;
  personaPerformanceMetrics: PersonaPerformanceMetrics | null;
  
  // Actions
  analyzeFrame: (
    frame: CameraFrame,
    analysisTypes?: AnalysisType[],
    niche?: string
  ) => Promise<PersonaAwareAnalysisResult>;
  clearHistory: () => void;
  
  // Event handlers
  onAnalysisComplete: (callback: (result: PersonaAwareAnalysisResult) => void) => void;
  onAnalysisError: (callback: (error: any) => void) => void;
  
  // Error state
  error: string | null;
  clearError: () => void;
}

export const usePersonaAwareCamera = (
  options: UsePersonaAwareCameraOptions = {}
): UsePersonaAwareCameraReturn => {
  const {
    autoAnalyze = false,
    analysisTypes = [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
    niche,
    enablePerformanceTracking = true,
  } = options;

  // Service reference
  const service = useRef(PersonaAwareCameraService.getInstance());

  // State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysisResult, setLastAnalysisResult] = useState<PersonaAwareAnalysisResult | null>(null);
  const [analysisHistory, setAnalysisHistory] = useState<PersonaAwareAnalysisResult[]>([]);
  const [activePersona, setActivePersona] = useState<AIPersona | null>(null);
  const [personaPerformanceMetrics, setPersonaPerformanceMetrics] = useState<PersonaPerformanceMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Event callbacks
  const eventCallbacks = useRef<{
    onAnalysisComplete?: (result: PersonaAwareAnalysisResult) => void;
    onAnalysisError?: (error: any) => void;
  }>({});

  // Setup event listeners
  useEffect(() => {
    const handleAnalysisComplete = (result: PersonaAwareAnalysisResult) => {
      setLastAnalysisResult(result);
      setAnalysisHistory(prev => [...prev, result]);
      setActivePersona(result.personaContext.activePersona);
      
      if (enablePerformanceTracking) {
        const metrics = service.current.getPerformanceMetrics(result.personaContext.activePersona.id);
        setPersonaPerformanceMetrics(metrics || null);
      }
      
      setIsAnalyzing(false);
      setError(null);
      eventCallbacks.current.onAnalysisComplete?.(result);
    };

    const handleAnalysisError = (errorData: { error: any; frame: CameraFrame; analysisTypes: AnalysisType[] }) => {
      setError(errorData.error.message || 'Analysis failed');
      setIsAnalyzing(false);
      eventCallbacks.current.onAnalysisError?.(errorData.error);
    };

    service.current.on('personaAwareAnalysisComplete', handleAnalysisComplete);
    service.current.on('personaAwareAnalysisError', handleAnalysisError);

    return () => {
      service.current.off('personaAwareAnalysisComplete', handleAnalysisComplete);
      service.current.off('personaAwareAnalysisError', handleAnalysisError);
    };
  }, [enablePerformanceTracking]);

  // Load initial history
  useEffect(() => {
    const history = service.current.getAnalysisHistory();
    setAnalysisHistory(history);
  }, []);

  // Actions
  const analyzeFrame = useCallback(async (
    frame: CameraFrame,
    frameAnalysisTypes?: AnalysisType[],
    frameNiche?: string
  ): Promise<PersonaAwareAnalysisResult> => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await service.current.analyzeFrameWithPersona(
        frame,
        frameAnalysisTypes || analysisTypes,
        frameNiche || niche
      );
      
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Analysis failed';
      setError(errorMessage);
      setIsAnalyzing(false);
      throw err;
    }
  }, [analysisTypes, niche]);

  const clearHistory = useCallback(() => {
    service.current.clearHistory();
    setAnalysisHistory([]);
    setLastAnalysisResult(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Event handler setters
  const onAnalysisComplete = useCallback((callback: (result: PersonaAwareAnalysisResult) => void) => {
    eventCallbacks.current.onAnalysisComplete = callback;
  }, []);

  const onAnalysisError = useCallback((callback: (error: any) => void) => {
    eventCallbacks.current.onAnalysisError = callback;
  }, []);

  return {
    // Analysis state
    isAnalyzing,
    lastAnalysisResult,
    analysisHistory,
    
    // Persona state
    activePersona,
    personaPerformanceMetrics,
    
    // Actions
    analyzeFrame,
    clearHistory,
    
    // Event handlers
    onAnalysisComplete,
    onAnalysisError,
    
    // Error state
    error,
    clearError,
  };
};

export default usePersonaAwareCamera;
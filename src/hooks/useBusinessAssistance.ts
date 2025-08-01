import { useState, useEffect, useCallback } from 'react';
import BusinessAssistanceService from '../services/BusinessAssistanceService';

export const useBusinessAssistance = () => {
  const [businessService] = useState(() => BusinessAssistanceService.getInstance());

  // Document analysis state
  const [currentDocumentAnalysis, setCurrentDocumentAnalysis] = useState(null);
  const [documentAnalyses, setDocumentAnalyses] = useState([]);
  const [isAnalyzingDocument, setIsAnalyzingDocument] = useState(false);
  const [documentAnalysisError, setDocumentAnalysisError] = useState(null);

  // Presentation assistance state
  const [currentPresentation, setCurrentPresentation] = useState(null);
  const [presentations, setPresentations] = useState([]);
  const [isCreatingPresentation, setIsCreatingPresentation] = useState(false);
  const [presentationError, setPresentationError] = useState(null);

  // Data analysis state
  const [currentDataAnalysis, setCurrentDataAnalysis] = useState(null);
  const [dataAnalyses, setDataAnalyses] = useState([]);
  const [isAnalyzingData, setIsAnalyzingData] = useState(false);
  const [dataAnalysisError, setDataAnalysisError] = useState(null);

  // Meeting assistance state
  const [currentMeeting, setCurrentMeeting] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [isProcessingMeeting, setIsProcessingMeeting] = useState(false);
  const [meetingError, setMeetingError] = useState(null);

  // Strategy planning state
  const [currentStrategy, setCurrentStrategy] = useState(null);
  const [strategies, setStrategies] = useState([]);
  const [isCreatingStrategy, setIsCreatingStrategy] = useState(false);
  const [strategyError, setStrategyError] = useState(null);

  // Initialize data
  useEffect(() => {
    const initializeData = () => {
      setDocumentAnalyses(businessService.getDocumentAnalyses());
      setPresentations(businessService.getPresentations());
      setDataAnalyses(businessService.getDataAnalyses());
      setMeetings(businessService.getMeetings());
      setStrategies(businessService.getStrategies());
    };

    initializeData();
  }, [businessService]);

  // Event listeners
  useEffect(() => {
    const handleDocumentAnalysisComplete = (analysis) => {
      setCurrentDocumentAnalysis(analysis);
      setDocumentAnalyses(prev => [...prev, analysis]);
      setIsAnalyzingDocument(false);
      setDocumentAnalysisError(null);
    };

    const handleDocumentAnalysisError = (data) => {
      setDocumentAnalysisError(data.error.message);
      setIsAnalyzingDocument(false);
    };

    const handleCameraDocumentAnalysisComplete = (analysis) => {
      setCurrentDocumentAnalysis(analysis);
      setDocumentAnalyses(prev => [...prev, analysis]);
      setIsAnalyzingDocument(false);
      setDocumentAnalysisError(null);
    };

    const handleCameraDocumentAnalysisError = (data) => {
      setDocumentAnalysisError(data.error.message);
      setIsAnalyzingDocument(false);
    };

    const handlePresentationCreated = (presentation) => {
      setCurrentPresentation(presentation);
      setPresentations(prev => [...prev, presentation]);
      setIsCreatingPresentation(false);
      setPresentationError(null);
    };

    const handlePresentationError = (data) => {
      setPresentationError(data.error.message);
      setIsCreatingPresentation(false);
    };

    const handleDataAnalysisComplete = (analysis) => {
      setCurrentDataAnalysis(analysis);
      setDataAnalyses(prev => [...prev, analysis]);
      setIsAnalyzingData(false);
      setDataAnalysisError(null);
    };

    const handleDataAnalysisError = (data) => {
      setDataAnalysisError(data.error.message);
      setIsAnalyzingData(false);
    };

    const handleMeetingProcessed = (meeting) => {
      setCurrentMeeting(meeting);
      setMeetings(prev => [...prev, meeting]);
      setIsProcessingMeeting(false);
      setMeetingError(null);
    };

    const handleMeetingError = (data) => {
      setMeetingError(data.error.message);
      setIsProcessingMeeting(false);
    };

    const handleStrategyCreated = (strategy) => {
      setCurrentStrategy(strategy);
      setStrategies(prev => [...prev, strategy]);
      setIsCreatingStrategy(false);
      setStrategyError(null);
    };

    const handleStrategyError = (data) => {
      setStrategyError(data.error.message);
      setIsCreatingStrategy(false);
    };

    // Add event listeners
    businessService.on('documentAnalysisComplete', handleDocumentAnalysisComplete);
    businessService.on('documentAnalysisError', handleDocumentAnalysisError);
    businessService.on('cameraDocumentAnalysisComplete', handleCameraDocumentAnalysisComplete);
    businessService.on('cameraDocumentAnalysisError', handleCameraDocumentAnalysisError);
    businessService.on('presentationCreated', handlePresentationCreated);
    businessService.on('presentationError', handlePresentationError);
    businessService.on('dataAnalysisComplete', handleDataAnalysisComplete);
    businessService.on('dataAnalysisError', handleDataAnalysisError);
    businessService.on('meetingProcessed', handleMeetingProcessed);
    businessService.on('meetingError', handleMeetingError);
    businessService.on('strategyCreated', handleStrategyCreated);
    businessService.on('strategyError', handleStrategyError);

    return () => {
      businessService.removeAllListeners();
    };
  }, [businessService]);

  // Document analysis methods
  const analyzeDocument = useCallback(async (content, documentType, options) => {
    setIsAnalyzingDocument(true);
    setDocumentAnalysisError(null);
    
    try {
      const analysis = await businessService.analyzeDocument(content, documentType, options);
      return analysis;
    } catch (error) {
      setDocumentAnalysisError(error.message);
      setIsAnalyzingDocument(false);
      throw error;
    }
  }, [businessService]);

  const analyzeCameraDocument = useCallback(async (frame, documentType) => {
    setIsAnalyzingDocument(true);
    setDocumentAnalysisError(null);
    
    try {
      const analysis = await businessService.analyzeCameraDocument(frame, documentType);
      return analysis;
    } catch (error) {
      setDocumentAnalysisError(error.message);
      setIsAnalyzingDocument(false);
      throw error;
    }
  }, [businessService]);

  // Presentation methods
  const createPresentation = useCallback(async (topic, audience, duration, presentationType) => {
    setIsCreatingPresentation(true);
    setPresentationError(null);
    
    try {
      const presentation = await businessService.createPresentation(topic, audience, duration, presentationType);
      return presentation;
    } catch (error) {
      setPresentationError(error.message);
      setIsCreatingPresentation(false);
      throw error;
    }
  }, [businessService]);

  // Data analysis methods
  const analyzeData = useCallback(async (dataset, analysisType, visualizationType) => {
    setIsAnalyzingData(true);
    setDataAnalysisError(null);
    
    try {
      const analysis = await businessService.analyzeData(dataset, analysisType, visualizationType);
      return analysis;
    } catch (error) {
      setDataAnalysisError(error.message);
      setIsAnalyzingData(false);
      throw error;
    }
  }, [businessService]);

  // Meeting methods
  const processMeeting = useCallback(async (meetingType, participants, agenda, transcript) => {
    setIsProcessingMeeting(true);
    setMeetingError(null);
    
    try {
      const meeting = await businessService.processMeeting(meetingType, participants, agenda, transcript);
      return meeting;
    } catch (error) {
      setMeetingError(error.message);
      setIsProcessingMeeting(false);
      throw error;
    }
  }, [businessService]);

  // Strategy methods
  const createBusinessStrategy = useCallback(async (strategyType, scope, context) => {
    setIsCreatingStrategy(true);
    setStrategyError(null);
    
    try {
      const strategy = await businessService.createBusinessStrategy(strategyType, scope, context);
      return strategy;
    } catch (error) {
      setStrategyError(error.message);
      setIsCreatingStrategy(false);
      throw error;
    }
  }, [businessService]);

  // Utility methods
  const clearDocumentAnalyses = useCallback(() => {
    setDocumentAnalyses([]);
    setCurrentDocumentAnalysis(null);
  }, []);

  const clearPresentations = useCallback(() => {
    setPresentations([]);
    setCurrentPresentation(null);
  }, []);

  const clearDataAnalyses = useCallback(() => {
    setDataAnalyses([]);
    setCurrentDataAnalysis(null);
  }, []);

  const clearMeetings = useCallback(() => {
    setMeetings([]);
    setCurrentMeeting(null);
  }, []);

  const clearStrategies = useCallback(() => {
    setStrategies([]);
    setCurrentStrategy(null);
  }, []);

  const refreshData = useCallback(() => {
    setDocumentAnalyses(businessService.getDocumentAnalyses());
    setPresentations(businessService.getPresentations());
    setDataAnalyses(businessService.getDataAnalyses());
    setMeetings(businessService.getMeetings());
    setStrategies(businessService.getStrategies());
  }, [businessService]);

  return {
    // Document analysis state
    currentDocumentAnalysis,
    documentAnalyses,
    isAnalyzingDocument,
    documentAnalysisError,

    // Presentation state
    currentPresentation,
    presentations,
    isCreatingPresentation,
    presentationError,

    // Data analysis state
    currentDataAnalysis,
    dataAnalyses,
    isAnalyzingData,
    dataAnalysisError,

    // Meeting state
    currentMeeting,
    meetings,
    isProcessingMeeting,
    meetingError,

    // Strategy state
    currentStrategy,
    strategies,
    isCreatingStrategy,
    strategyError,

    // Methods
    analyzeDocument,
    analyzeCameraDocument,
    createPresentation,
    analyzeData,
    processMeeting,
    createBusinessStrategy,
    clearDocumentAnalyses,
    clearPresentations,
    clearDataAnalyses,
    clearMeetings,
    clearStrategies,
    refreshData,
  };
};

export default useBusinessAssistance;
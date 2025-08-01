import { useState, useEffect, useCallback } from 'react';
import ProgrammingAssistanceService from '../services/ProgrammingAssistanceService';

export const useProgrammingAssistance = () => {
  const [programmingService] = useState(() => ProgrammingAssistanceService.getInstance());

  // Code analysis state
  const [currentAnalysis, setCurrentAnalysis] = useState(null);
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);

  // Code review state
  const [currentReview, setCurrentReview] = useState(null);
  const [reviewHistory, setReviewHistory] = useState([]);
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewError, setReviewError] = useState(null);

  // Algorithm explanation state
  const [currentExplanation, setCurrentExplanation] = useState(null);
  const [explanationHistory, setExplanationHistory] = useState([]);
  const [isExplaining, setIsExplaining] = useState(false);
  const [explanationError, setExplanationError] = useState(null);

  // Documentation state
  const [currentDocumentation, setCurrentDocumentation] = useState(null);
  const [documentationHistory, setDocumentationHistory] = useState([]);
  const [isGeneratingDocs, setIsGeneratingDocs] = useState(false);
  const [documentationError, setDocumentationError] = useState(null);

  // Learning tutorial state
  const [currentTutorial, setCurrentTutorial] = useState(null);
  const [tutorialHistory, setTutorialHistory] = useState([]);
  const [isCreatingTutorial, setIsCreatingTutorial] = useState(false);
  const [tutorialError, setTutorialError] = useState(null);

  // Initialize data
  useEffect(() => {
    const initializeData = () => {
      setAnalysisHistory(programmingService.getCodeAnalysisHistory());
      setReviewHistory(programmingService.getCodeReviews());
      setExplanationHistory(programmingService.getAlgorithmExplanations());
      setDocumentationHistory(programmingService.getDocumentationHistory());
      setTutorialHistory(programmingService.getLearningTutorials());
    };

    initializeData();
  }, [programmingService]);

  // Event listeners
  useEffect(() => {
    const handleAnalysisComplete = (analysis) => {
      setCurrentAnalysis(analysis);
      setAnalysisHistory(prev => [...prev, analysis]);
      setIsAnalyzing(false);
      setAnalysisError(null);
    };

    const handleAnalysisError = (data) => {
      setAnalysisError(data.error.message);
      setIsAnalyzing(false);
    };

    const handleCameraAnalysisComplete = (analysis) => {
      setCurrentAnalysis(analysis);
      setAnalysisHistory(prev => [...prev, analysis]);
      setIsAnalyzing(false);
      setAnalysisError(null);
    };

    const handleCameraAnalysisError = (data) => {
      setAnalysisError(data.error.message);
      setIsAnalyzing(false);
    };

    const handleReviewComplete = (review) => {
      setCurrentReview(review);
      setReviewHistory(prev => [...prev, review]);
      setIsReviewing(false);
      setReviewError(null);
    };

    const handleReviewError = (data) => {
      setReviewError(data.error.message);
      setIsReviewing(false);
    };

    const handleExplanationComplete = (explanation) => {
      setCurrentExplanation(explanation);
      setExplanationHistory(prev => [...prev, explanation]);
      setIsExplaining(false);
      setExplanationError(null);
    };

    const handleExplanationError = (data) => {
      setExplanationError(data.error.message);
      setIsExplaining(false);
    };

    const handleDocumentationGenerated = (documentation) => {
      setCurrentDocumentation(documentation);
      setDocumentationHistory(prev => [...prev, documentation]);
      setIsGeneratingDocs(false);
      setDocumentationError(null);
    };

    const handleDocumentationError = (data) => {
      setDocumentationError(data.error.message);
      setIsGeneratingDocs(false);
    };

    const handleTutorialCreated = (tutorial) => {
      setCurrentTutorial(tutorial);
      setTutorialHistory(prev => [...prev, tutorial]);
      setIsCreatingTutorial(false);
      setTutorialError(null);
    };

    const handleTutorialError = (data) => {
      setTutorialError(data.error.message);
      setIsCreatingTutorial(false);
    };

    // Add event listeners
    programmingService.on('codeAnalysisComplete', handleAnalysisComplete);
    programmingService.on('codeAnalysisError', handleAnalysisError);
    programmingService.on('cameraCodeAnalysisComplete', handleCameraAnalysisComplete);
    programmingService.on('cameraCodeAnalysisError', handleCameraAnalysisError);
    programmingService.on('codeReviewComplete', handleReviewComplete);
    programmingService.on('codeReviewError', handleReviewError);
    programmingService.on('algorithmExplanationComplete', handleExplanationComplete);
    programmingService.on('algorithmExplanationError', handleExplanationError);
    programmingService.on('documentationGenerated', handleDocumentationGenerated);
    programmingService.on('documentationError', handleDocumentationError);
    programmingService.on('learningTutorialCreated', handleTutorialCreated);
    programmingService.on('learningTutorialError', handleTutorialError);

    return () => {
      programmingService.removeAllListeners();
    };
  }, [programmingService]);

  // Code analysis methods
  const analyzeCode = useCallback(async (code, language, analysisType) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    
    try {
      const analysis = await programmingService.analyzeCode(code, language, analysisType);
      return analysis;
    } catch (error) {
      setAnalysisError(error.message);
      setIsAnalyzing(false);
      throw error;
    }
  }, [programmingService]);

  const analyzeCameraCode = useCallback(async (frame, language) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    
    try {
      const analysis = await programmingService.analyzeCameraCode(frame, language);
      return analysis;
    } catch (error) {
      setAnalysisError(error.message);
      setIsAnalyzing(false);
      throw error;
    }
  }, [programmingService]);

  // Code review methods
  const reviewCode = useCallback(async (code, language, reviewType) => {
    setIsReviewing(true);
    setReviewError(null);
    
    try {
      const review = await programmingService.reviewCode(code, language, reviewType);
      return review;
    } catch (error) {
      setReviewError(error.message);
      setIsReviewing(false);
      throw error;
    }
  }, [programmingService]);

  // Algorithm explanation methods
  const explainAlgorithm = useCallback(async (code, language, algorithmName) => {
    setIsExplaining(true);
    setExplanationError(null);
    
    try {
      const explanation = await programmingService.explainAlgorithm(code, language, algorithmName);
      return explanation;
    } catch (error) {
      setExplanationError(error.message);
      setIsExplaining(false);
      throw error;
    }
  }, [programmingService]);

  const optimizeAlgorithm = useCallback(async (code, language) => {
    try {
      const optimizations = await programmingService.optimizeAlgorithm(code, language);
      return optimizations;
    } catch (error) {
      console.error('Algorithm optimization failed:', error);
      throw error;
    }
  }, [programmingService]);

  // Documentation methods
  const generateDocumentation = useCallback(async (code, language, documentationType) => {
    setIsGeneratingDocs(true);
    setDocumentationError(null);
    
    try {
      const documentation = await programmingService.generateDocumentation(code, language, documentationType);
      return documentation;
    } catch (error) {
      setDocumentationError(error.message);
      setIsGeneratingDocs(false);
      throw error;
    }
  }, [programmingService]);

  const generateComments = useCallback(async (code, language) => {
    try {
      const comments = await programmingService.generateComments(code, language);
      return comments;
    } catch (error) {
      console.error('Comment generation failed:', error);
      throw error;
    }
  }, [programmingService]);

  // Learning tutorial methods
  const createLearningTutorial = useCallback(async (language, topic, difficulty) => {
    setIsCreatingTutorial(true);
    setTutorialError(null);
    
    try {
      const tutorial = await programmingService.createLearningTutorial(language, topic, difficulty);
      return tutorial;
    } catch (error) {
      setTutorialError(error.message);
      setIsCreatingTutorial(false);
      throw error;
    }
  }, [programmingService]);

  const generateCodingExercise = useCallback(async (language, topic, difficulty) => {
    try {
      const exercise = await programmingService.generateCodingExercise(language, topic, difficulty);
      return exercise;
    } catch (error) {
      console.error('Coding exercise generation failed:', error);
      throw error;
    }
  }, [programmingService]);

  // Utility methods
  const clearAnalysisHistory = useCallback(() => {
    setAnalysisHistory([]);
    setCurrentAnalysis(null);
  }, []);

  const clearReviewHistory = useCallback(() => {
    setReviewHistory([]);
    setCurrentReview(null);
  }, []);

  const clearExplanationHistory = useCallback(() => {
    setExplanationHistory([]);
    setCurrentExplanation(null);
  }, []);

  const clearDocumentationHistory = useCallback(() => {
    setDocumentationHistory([]);
    setCurrentDocumentation(null);
  }, []);

  const clearTutorialHistory = useCallback(() => {
    setTutorialHistory([]);
    setCurrentTutorial(null);
  }, []);

  const refreshData = useCallback(() => {
    setAnalysisHistory(programmingService.getCodeAnalysisHistory());
    setReviewHistory(programmingService.getCodeReviews());
    setExplanationHistory(programmingService.getAlgorithmExplanations());
    setDocumentationHistory(programmingService.getDocumentationHistory());
    setTutorialHistory(programmingService.getLearningTutorials());
  }, [programmingService]);

  return {
    // Code analysis state
    currentAnalysis,
    analysisHistory,
    isAnalyzing,
    analysisError,

    // Code review state
    currentReview,
    reviewHistory,
    isReviewing,
    reviewError,

    // Algorithm explanation state
    currentExplanation,
    explanationHistory,
    isExplaining,
    explanationError,

    // Documentation state
    currentDocumentation,
    documentationHistory,
    isGeneratingDocs,
    documentationError,

    // Learning tutorial state
    currentTutorial,
    tutorialHistory,
    isCreatingTutorial,
    tutorialError,

    // Methods
    analyzeCode,
    analyzeCameraCode,
    reviewCode,
    explainAlgorithm,
    optimizeAlgorithm,
    generateDocumentation,
    generateComments,
    createLearningTutorial,
    generateCodingExercise,
    clearAnalysisHistory,
    clearReviewHistory,
    clearExplanationHistory,
    clearDocumentationHistory,
    clearTutorialHistory,
    refreshData,
  };
};

export default useProgrammingAssistance;
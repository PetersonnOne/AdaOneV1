import { useState, useEffect, useCallback } from 'react';
import EducationalAssistanceService from '../services/EducationalAssistanceService';

export const useEducationalAssistance = () => {
  const [educationalService] = useState(() => EducationalAssistanceService.getInstance());

  // State management
  const [currentHomework, setCurrentHomework] = useState(null);
  const [homeworkHistory, setHomeworkHistory] = useState([]);
  const [isAnalyzingHomework, setIsAnalyzingHomework] = useState(false);
  const [homeworkError, setHomeworkError] = useState(null);

  const [currentWriting, setCurrentWriting] = useState(null);
  const [writingProjects, setWritingProjects] = useState([]);
  const [isAnalyzingWriting, setIsAnalyzingWriting] = useState(false);
  const [writingError, setWritingError] = useState(null);

  const [currentStudyGuide, setCurrentStudyGuide] = useState(null);
  const [studyGuides, setStudyGuides] = useState([]);
  const [isGeneratingStudyGuide, setIsGeneratingStudyGuide] = useState(false);
  const [studyGuideError, setStudyGuideError] = useState(null);

  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [isCreatingQuiz, setIsCreatingQuiz] = useState(false);
  const [quizError, setQuizError] = useState(null);

  const [currentLanguageLearning, setCurrentLanguageLearning] = useState(null);
  const [languageLearningHistory, setLanguageLearningHistory] = useState([]);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationError, setTranslationError] = useState(null);

  const [currentResearch, setCurrentResearch] = useState(null);
  const [researchProjects, setResearchProjects] = useState([]);
  const [isResearching, setIsResearching] = useState(false);
  const [researchError, setResearchError] = useState(null);

  // Initialize data
  useEffect(() => {
    const initializeData = () => {
      setHomeworkHistory(educationalService.getHomeworkHistory());
      setWritingProjects(educationalService.getWritingProjects());
      setStudyGuides(educationalService.getStudyGuides());
      setQuizzes(educationalService.getQuizzes());
      setLanguageLearningHistory(educationalService.getLanguageLearningHistory());
      setResearchProjects(educationalService.getResearchProjects());
    };

    initializeData();
  }, [educationalService]);

  // Event listeners
  useEffect(() => {
    const handleHomeworkComplete = (homework) => {
      setCurrentHomework(homework);
      setHomeworkHistory(prev => [...prev, homework]);
      setIsAnalyzingHomework(false);
      setHomeworkError(null);
    };

    const handleHomeworkError = (data) => {
      setHomeworkError(data.error.message);
      setIsAnalyzingHomework(false);
    };

    // Add all event listeners
    educationalService.on('homeworkAnalysisComplete', handleHomeworkComplete);
    educationalService.on('homeworkAnalysisError', handleHomeworkError);
    educationalService.on('tutoringAssistanceComplete', handleHomeworkComplete);
    educationalService.on('tutoringAssistanceError', handleHomeworkError);

    return () => {
      educationalService.removeAllListeners();
    };
  }, [educationalService]);

  // Methods
  const analyzeHomeworkProblem = useCallback(async (frame, subject, context) => {
    setIsAnalyzingHomework(true);
    setHomeworkError(null);
    
    try {
      const homework = await educationalService.analyzeHomeworkProblem(frame, subject, context);
      return homework;
    } catch (error) {
      setHomeworkError(error.message);
      setIsAnalyzingHomework(false);
      throw error;
    }
  }, [educationalService]);

  const provideTutoringAssistance = useCallback(async (question, subject, difficulty) => {
    setIsAnalyzingHomework(true);
    setHomeworkError(null);
    
    try {
      const homework = await educationalService.provideTutoringAssistance(question, subject, difficulty);
      return homework;
    } catch (error) {
      setHomeworkError(error.message);
      setIsAnalyzingHomework(false);
      throw error;
    }
  }, [educationalService]);

  const analyzeWriting = useCallback(async (content, writingType, prompt) => {
    setIsAnalyzingWriting(true);
    setWritingError(null);
    
    try {
      const writing = await educationalService.analyzeWriting(content, writingType, prompt);
      return writing;
    } catch (error) {
      setWritingError(error.message);
      setIsAnalyzingWriting(false);
      throw error;
    }
  }, [educationalService]);

  const generateStudyGuide = useCallback(async (subject, topic, content, difficulty) => {
    setIsGeneratingStudyGuide(true);
    setStudyGuideError(null);
    
    try {
      const studyGuide = await educationalService.generateStudyGuide(subject, topic, content, difficulty);
      return studyGuide;
    } catch (error) {
      setStudyGuideError(error.message);
      setIsGeneratingStudyGuide(false);
      throw error;
    }
  }, [educationalService]);

  const createQuiz = useCallback(async (subject, topic, questionCount, difficulty, questionTypes) => {
    setIsCreatingQuiz(true);
    setQuizError(null);
    
    try {
      const quiz = await educationalService.createQuiz(subject, topic, questionCount, difficulty, questionTypes);
      return quiz;
    } catch (error) {
      setQuizError(error.message);
      setIsCreatingQuiz(false);
      throw error;
    }
  }, [educationalService]);

  const translateText = useCallback(async (text, sourceLanguage, targetLanguage, context) => {
    setIsTranslating(true);
    setTranslationError(null);
    
    try {
      const languageLearning = await educationalService.translateText(text, sourceLanguage, targetLanguage, context);
      return languageLearning;
    } catch (error) {
      setTranslationError(error.message);
      setIsTranslating(false);
      throw error;
    }
  }, [educationalService]);

  const assistWithResearch = useCallback(async (topic, researchType, requirements) => {
    setIsResearching(true);
    setResearchError(null);
    
    try {
      const research = await educationalService.assistWithResearch(topic, researchType, requirements);
      return research;
    } catch (error) {
      setResearchError(error.message);
      setIsResearching(false);
      throw error;
    }
  }, [educationalService]);

  return {
    // State
    currentHomework,
    homeworkHistory,
    isAnalyzingHomework,
    homeworkError,
    currentWriting,
    writingProjects,
    isAnalyzingWriting,
    writingError,
    currentStudyGuide,
    studyGuides,
    isGeneratingStudyGuide,
    studyGuideError,
    currentQuiz,
    quizzes,
    isCreatingQuiz,
    quizError,
    currentLanguageLearning,
    languageLearningHistory,
    isTranslating,
    translationError,
    currentResearch,
    researchProjects,
    isResearching,
    researchError,

    // Methods
    analyzeHomeworkProblem,
    provideTutoringAssistance,
    analyzeWriting,
    generateStudyGuide,
    createQuiz,
    translateText,
    assistWithResearch,
  };
};

export default useEducationalAssistance;
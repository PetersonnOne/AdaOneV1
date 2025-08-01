import { useState, useEffect, useCallback } from 'react';
import HealthcareAssistanceService from '../services/HealthcareAssistanceService';
import { CameraFrame } from '../types/ExperienceAI';

interface HealthcareAnalysis {
  id: string;
  timestamp: Date;
  analysisType: HealthcareAnalysisType;
  findings: HealthcareFinding[];
  recommendations: HealthcareRecommendation[];
  riskLevel: RiskLevel;
  confidence: number;
  followUpRequired: boolean;
  emergencyAlert?: EmergencyAlert;
}

interface HealthcareFinding {
  id: string;
  category: FindingCategory;
  description: string;
  severity: Severity;
  confidence: number;
  relatedSymptoms?: string[];
}

interface HealthcareRecommendation {
  id: string;
  type: RecommendationType;
  priority: Priority;
  description: string;
  actionRequired: boolean;
  timeframe: string;
}

interface EmergencyAlert {
  id: string;
  level: EmergencyLevel;
  message: string;
  actions: EmergencyAction[];
  contacts: EmergencyContact[];
  timestamp: Date;
}

interface EmergencyAction {
  id: string;
  description: string;
  priority: number;
  timeframe: string;
}

interface EmergencyContact {
  name: string;
  number: string;
  type: 'emergency' | 'poison_control' | 'mental_health' | 'medical';
}

interface MentalHealthAssessment {
  id: string;
  timestamp: Date;
  assessmentType: MentalHealthAssessmentType;
  responses: AssessmentResponse[];
  score: number;
  interpretation: string;
  recommendations: MentalHealthRecommendation[];
  riskFactors: string[];
}

interface AssessmentResponse {
  questionId: string;
  question: string;
  response: string | number;
  weight: number;
}

interface MentalHealthRecommendation {
  id: string;
  category: MentalHealthCategory;
  description: string;
  priority: Priority;
  selfCare: boolean;
  professionalHelp: boolean;
}

interface WellnessTracking {
  id: string;
  userId: string;
  date: Date;
  mood: MoodEntry;
  symptoms: SymptomEntry[];
  medications: MedicationEntry[];
  activities: ActivityEntry[];
  notes?: string;
}

interface MoodEntry {
  level: number;
  description: string;
  factors?: string[];
  timestamp: Date;
}

interface SymptomEntry {
  id: string;
  name: string;
  severity: number;
  duration: string;
  notes?: string;
  timestamp: Date;
}

interface MedicationEntry {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  taken: boolean;
  timestamp: Date;
  sideEffects?: string[];
}

interface ActivityEntry {
  id: string;
  type: ActivityType;
  duration: number;
  intensity: number;
  notes?: string;
  timestamp: Date;
}

enum HealthcareAnalysisType {
  MEDICATION_IDENTIFICATION = 'medication_identification',
  SYMPTOM_ASSESSMENT = 'symptom_assessment',
  VITAL_SIGNS = 'vital_signs',
  SKIN_CONDITION = 'skin_condition',
  INJURY_ASSESSMENT = 'injury_assessment',
  MENTAL_HEALTH_SCREENING = 'mental_health_screening',
  WELLNESS_CHECK = 'wellness_check'
}

enum FindingCategory {
  MEDICATION = 'medication',
  SYMPTOM = 'symptom',
  VITAL_SIGN = 'vital_sign',
  PHYSICAL_CONDITION = 'physical_condition',
  MENTAL_HEALTH = 'mental_health',
  EMERGENCY = 'emergency'
}

enum Severity {
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  CRITICAL = 'critical'
}

enum RiskLevel {
  MINIMAL = 'minimal',
  LOW = 'low',
  MODERATE = 'moderate',
  HIGH = 'high',
  CRITICAL = 'critical'
}

enum Priority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

enum RecommendationType {
  IMMEDIATE_ACTION = 'immediate_action',
  MEDICAL_CONSULTATION = 'medical_consultation',
  LIFESTYLE_CHANGE = 'lifestyle_change',
  MONITORING = 'monitoring',
  EMERGENCY_CARE = 'emergency_care'
}

enum EmergencyLevel {
  IMMEDIATE = 'immediate',
  URGENT = 'urgent',
  MODERATE = 'moderate'
}

enum MentalHealthAssessmentType {
  MOOD_SCREENING = 'mood_screening',
  ANXIETY_ASSESSMENT = 'anxiety_assessment',
  DEPRESSION_SCREENING = 'depression_screening',
  STRESS_EVALUATION = 'stress_evaluation',
  WELLNESS_CHECK = 'wellness_check'
}

enum MentalHealthCategory {
  COPING_STRATEGIES = 'coping_strategies',
  PROFESSIONAL_HELP = 'professional_help',
  LIFESTYLE_CHANGES = 'lifestyle_changes',
  SUPPORT_NETWORK = 'support_network',
  CRISIS_INTERVENTION = 'crisis_intervention'
}

enum ActivityType {
  EXERCISE = 'exercise',
  MEDITATION = 'meditation',
  THERAPY = 'therapy',
  SOCIAL_ACTIVITY = 'social_activity',
  SELF_CARE = 'self_care'
}

interface UseHealthcareAssistanceReturn {
  // Analysis state
  currentAnalysis: HealthcareAnalysis | null;
  analysisHistory: HealthcareAnalysis[];
  isAnalyzing: boolean;
  analysisError: string | null;

  // Mental health state
  currentAssessment: MentalHealthAssessment | null;
  assessmentHistory: MentalHealthAssessment[];
  isAssessing: boolean;
  assessmentError: string | null;

  // Wellness tracking state
  wellnessData: WellnessTracking[];
  isTrackingWellness: boolean;
  wellnessError: string | null;

  // Emergency state
  emergencyContacts: EmergencyContact[];
  activeEmergencyAlert: EmergencyAlert | null;

  // Analysis methods
  analyzeMedicalContent: (
    frame: CameraFrame,
    analysisType: HealthcareAnalysisType,
    context?: any
  ) => Promise<HealthcareAnalysis>;

  // Mental health methods
  conductMentalHealthScreening: (
    assessmentType: MentalHealthAssessmentType,
    responses: AssessmentResponse[]
  ) => Promise<MentalHealthAssessment>;

  // Wellness tracking methods
  trackWellness: (
    userId: string,
    wellnessData: Partial<WellnessTracking>
  ) => Promise<WellnessTracking>;
  getWellnessHistory: (userId: string, days?: number) => WellnessTracking[];

  // Emergency methods
  addEmergencyContact: (contact: EmergencyContact) => Promise<void>;
  dismissEmergencyAlert: () => void;

  // Utility methods
  clearAnalysisHistory: () => void;
  clearAssessmentHistory: () => void;
  refreshData: () => void;
}

export const useHealthcareAssistance = (): UseHealthcareAssistanceReturn => {
  const [healthcareService] = useState(() => HealthcareAssistanceService.getInstance());

  // Analysis state
  const [currentAnalysis, setCurrentAnalysis] = useState<HealthcareAnalysis | null>(null);
  const [analysisHistory, setAnalysisHistory] = useState<HealthcareAnalysis[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Mental health state
  const [currentAssessment, setCurrentAssessment] = useState<MentalHealthAssessment | null>(null);
  const [assessmentHistory, setAssessmentHistory] = useState<MentalHealthAssessment[]>([]);
  const [isAssessing, setIsAssessing] = useState(false);
  const [assessmentError, setAssessmentError] = useState<string | null>(null);

  // Wellness tracking state
  const [wellnessData, setWellnessData] = useState<WellnessTracking[]>([]);
  const [isTrackingWellness, setIsTrackingWellness] = useState(false);
  const [wellnessError, setWellnessError] = useState<string | null>(null);

  // Emergency state
  const [emergencyContacts, setEmergencyContacts] = useState<EmergencyContact[]>([]);
  const [activeEmergencyAlert, setActiveEmergencyAlert] = useState<EmergencyAlert | null>(null);

  // Initialize data on mount
  useEffect(() => {
    const initializeData = () => {
      setAnalysisHistory(healthcareService.getAnalysisHistory());
      setAssessmentHistory(healthcareService.getMentalHealthAssessments());
      setEmergencyContacts(healthcareService.getEmergencyContacts());
    };

    initializeData();
  }, [healthcareService]);

  // Setup event listeners
  useEffect(() => {
    const handleAnalysisComplete = (analysis: HealthcareAnalysis) => {
      setCurrentAnalysis(analysis);
      setAnalysisHistory(prev => [...prev, analysis]);
      setIsAnalyzing(false);
      setAnalysisError(null);

      // Check for emergency alerts
      if (analysis.emergencyAlert) {
        setActiveEmergencyAlert(analysis.emergencyAlert);
      }
    };

    const handleAnalysisError = (data: { error: Error; analysisType: HealthcareAnalysisType }) => {
      setAnalysisError(data.error.message);
      setIsAnalyzing(false);
    };

    const handleAssessmentComplete = (assessment: MentalHealthAssessment) => {
      setCurrentAssessment(assessment);
      setAssessmentHistory(prev => [...prev, assessment]);
      setIsAssessing(false);
      setAssessmentError(null);
    };

    const handleAssessmentError = (data: { error: Error; assessmentType: MentalHealthAssessmentType }) => {
      setAssessmentError(data.error.message);
      setIsAssessing(false);
    };

    const handleWellnessTracked = (tracking: WellnessTracking) => {
      setWellnessData(prev => [...prev, tracking]);
      setIsTrackingWellness(false);
      setWellnessError(null);
    };

    const handleWellnessError = (data: { error: Error; userId: string }) => {
      setWellnessError(data.error.message);
      setIsTrackingWellness(false);
    };

    const handleEmergencyContactAdded = (contact: EmergencyContact) => {
      setEmergencyContacts(prev => [...prev, contact]);
    };

    // Add event listeners
    healthcareService.on('healthcareAnalysisComplete', handleAnalysisComplete);
    healthcareService.on('healthcareAnalysisError', handleAnalysisError);
    healthcareService.on('mentalHealthAssessmentComplete', handleAssessmentComplete);
    healthcareService.on('mentalHealthScreeningError', handleAssessmentError);
    healthcareService.on('wellnessDataTracked', handleWellnessTracked);
    healthcareService.on('wellnessTrackingError', handleWellnessError);
    healthcareService.on('emergencyContactAdded', handleEmergencyContactAdded);

    return () => {
      healthcareService.off('healthcareAnalysisComplete', handleAnalysisComplete);
      healthcareService.off('healthcareAnalysisError', handleAnalysisError);
      healthcareService.off('mentalHealthAssessmentComplete', handleAssessmentComplete);
      healthcareService.off('mentalHealthScreeningError', handleAssessmentError);
      healthcareService.off('wellnessDataTracked', handleWellnessTracked);
      healthcareService.off('wellnessTrackingError', handleWellnessError);
      healthcareService.off('emergencyContactAdded', handleEmergencyContactAdded);
    };
  }, [healthcareService]);

  // Analysis methods
  const analyzeMedicalContent = useCallback(async (
    frame: CameraFrame,
    analysisType: HealthcareAnalysisType,
    context?: any
  ): Promise<HealthcareAnalysis> => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    
    try {
      const analysis = await healthcareService.analyzeMedicalContent(frame, analysisType, context);
      return analysis;
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : 'Analysis failed');
      setIsAnalyzing(false);
      throw error;
    }
  }, [healthcareService]);

  // Mental health methods
  const conductMentalHealthScreening = useCallback(async (
    assessmentType: MentalHealthAssessmentType,
    responses: AssessmentResponse[]
  ): Promise<MentalHealthAssessment> => {
    setIsAssessing(true);
    setAssessmentError(null);
    
    try {
      const assessment = await healthcareService.conductMentalHealthScreening(assessmentType, responses);
      return assessment;
    } catch (error) {
      setAssessmentError(error instanceof Error ? error.message : 'Assessment failed');
      setIsAssessing(false);
      throw error;
    }
  }, [healthcareService]);

  // Wellness tracking methods
  const trackWellness = useCallback(async (
    userId: string,
    wellnessData: Partial<WellnessTracking>
  ): Promise<WellnessTracking> => {
    setIsTrackingWellness(true);
    setWellnessError(null);
    
    try {
      const tracking = await healthcareService.trackWellnessData(userId, wellnessData);
      return tracking;
    } catch (error) {
      setWellnessError(error instanceof Error ? error.message : 'Wellness tracking failed');
      setIsTrackingWellness(false);
      throw error;
    }
  }, [healthcareService]);

  const getWellnessHistory = useCallback((userId: string, days?: number): WellnessTracking[] => {
    return healthcareService.getWellnessHistory(userId, days);
  }, [healthcareService]);

  // Emergency methods
  const addEmergencyContact = useCallback(async (contact: EmergencyContact): Promise<void> => {
    try {
      await healthcareService.addEmergencyContact(contact);
    } catch (error) {
      console.error('Failed to add emergency contact:', error);
      throw error;
    }
  }, [healthcareService]);

  const dismissEmergencyAlert = useCallback(() => {
    setActiveEmergencyAlert(null);
  }, []);

  // Utility methods
  const clearAnalysisHistory = useCallback(() => {
    setAnalysisHistory([]);
    setCurrentAnalysis(null);
  }, []);

  const clearAssessmentHistory = useCallback(() => {
    setAssessmentHistory([]);
    setCurrentAssessment(null);
  }, []);

  const refreshData = useCallback(() => {
    setAnalysisHistory(healthcareService.getAnalysisHistory());
    setAssessmentHistory(healthcareService.getMentalHealthAssessments());
    setEmergencyContacts(healthcareService.getEmergencyContacts());
  }, [healthcareService]);

  return {
    // Analysis state
    currentAnalysis,
    analysisHistory,
    isAnalyzing,
    analysisError,

    // Mental health state
    currentAssessment,
    assessmentHistory,
    isAssessing,
    assessmentError,

    // Wellness tracking state
    wellnessData,
    isTrackingWellness,
    wellnessError,

    // Emergency state
    emergencyContacts,
    activeEmergencyAlert,

    // Methods
    analyzeMedicalContent,
    conductMentalHealthScreening,
    trackWellness,
    getWellnessHistory,
    addEmergencyContact,
    dismissEmergencyAlert,
    clearAnalysisHistory,
    clearAssessmentHistory,
    refreshData,
  };
};

export default useHealthcareAssistance;
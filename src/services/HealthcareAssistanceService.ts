import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import PersonaAwareCameraService from './PersonaAwareCameraService';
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
  level: number; // 1-10 scale
  description: string;
  factors?: string[];
  timestamp: Date;
}

interface SymptomEntry {
  id: string;
  name: string;
  severity: number; // 1-10 scale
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
  duration: number; // minutes
  intensity: number; // 1-10 scale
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

class HealthcareAssistanceService extends EventEmitter {
  private static instance: HealthcareAssistanceService;
  private personaAwareCamera: PersonaAwareCameraService;
  private analysisHistory: HealthcareAnalysis[] = [];
  private wellnessData: Map<string, WellnessTracking[]> = new Map();
  private mentalHealthAssessments: MentalHealthAssessment[] = [];
  private emergencyContacts: EmergencyContact[] = [];
  private encryptionKey = 'healthcare_assistance_key';
  private storageKey = 'healthcare_data';

  private constructor() {
    super();
    this.personaAwareCamera = PersonaAwareCameraService.getInstance();
    this.initializeEmergencyContacts();
    this.loadPersistedData();
    this.setupEventHandlers();
  }

  public static getInstance(): HealthcareAssistanceService {
    if (!HealthcareAssistanceService.instance) {
      HealthcareAssistanceService.instance = new HealthcareAssistanceService();
    }
    return HealthcareAssistanceService.instance;
  }

  // Medical Information Analysis
  public async analyzeMedicalContent(
    frame: CameraFrame,
    analysisType: HealthcareAnalysisType,
    context?: any
  ): Promise<HealthcareAnalysis> {
    try {
      const cameraAnalysis = await this.personaAwareCamera.analyzeFrameWithPersona(
        frame,
        this.getAnalysisTypesForHealthcare(analysisType),
        'healthcare'
      );

      const healthcareAnalysis = await this.processHealthcareAnalysis(
        cameraAnalysis,
        analysisType,
        context
      );

      this.analysisHistory.push(healthcareAnalysis);
      await this.persistData();

      this.emit('healthcareAnalysisComplete', healthcareAnalysis);
      return healthcareAnalysis;
    } catch (error) {
      console.error('Healthcare analysis failed:', error);
      this.emit('healthcareAnalysisError', { error, analysisType });
      throw error;
    }
  }

  // Mental Health Support
  public async conductMentalHealthScreening(
    assessmentType: MentalHealthAssessmentType,
    responses: AssessmentResponse[]
  ): Promise<MentalHealthAssessment> {
    try {
      const assessment = await this.processMentalHealthAssessment(assessmentType, responses);
      this.mentalHealthAssessments.push(assessment);
      await this.persistData();

      this.emit('mentalHealthAssessmentComplete', assessment);
      return assessment;
    } catch (error) {
      console.error('Mental health screening failed:', error);
      this.emit('mentalHealthScreeningError', { error, assessmentType });
      throw error;
    }
  }

  // Wellness Tracking
  public async trackWellnessData(
    userId: string,
    wellnessData: Partial<WellnessTracking>
  ): Promise<WellnessTracking> {
    try {
      const tracking: WellnessTracking = {
        id: this.generateTrackingId(),
        userId,
        date: new Date(),
        mood: wellnessData.mood || { level: 5, description: 'neutral', timestamp: new Date() },
        symptoms: wellnessData.symptoms || [],
        medications: wellnessData.medications || [],
        activities: wellnessData.activities || [],
        notes: wellnessData.notes,
      };

      const userWellnessData = this.wellnessData.get(userId) || [];
      userWellnessData.push(tracking);
      this.wellnessData.set(userId, userWellnessData);

      await this.persistData();
      this.emit('wellnessDataTracked', tracking);
      return tracking;
    } catch (error) {
      console.error('Wellness tracking failed:', error);
      this.emit('wellnessTrackingError', { error, userId });
      throw error;
    }
  }

  public getWellnessHistory(userId: string, days?: number): WellnessTracking[] {
    const userWellnessData = this.wellnessData.get(userId) || [];
    
    if (!days) return userWellnessData;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return userWellnessData.filter(entry => entry.date >= cutoffDate);
  }

  // Public API Methods
  public getAnalysisHistory(): HealthcareAnalysis[] {
    return [...this.analysisHistory];
  }

  public getMentalHealthAssessments(): MentalHealthAssessment[] {
    return [...this.mentalHealthAssessments];
  }

  public getEmergencyContacts(): EmergencyContact[] {
    return [...this.emergencyContacts];
  }

  public async addEmergencyContact(contact: EmergencyContact): Promise<void> {
    this.emergencyContacts.push(contact);
    await this.persistData();
    this.emit('emergencyContactAdded', contact);
  }

  // Private Methods
  private async processHealthcareAnalysis(
    cameraAnalysis: any,
    analysisType: HealthcareAnalysisType,
    context?: any
  ): Promise<HealthcareAnalysis> {
    const findings = await this.extractHealthcareFindings(cameraAnalysis, analysisType);
    const recommendations = await this.generateHealthcareRecommendations(findings, analysisType);
    const riskLevel = this.assessRiskLevel(findings);
    const emergencyAlert = await this.checkForEmergencyConditions(findings, riskLevel);

    return {
      id: this.generateAnalysisId(),
      timestamp: new Date(),
      analysisType,
      findings,
      recommendations,
      riskLevel,
      confidence: cameraAnalysis.confidence,
      followUpRequired: this.determineFollowUpRequired(findings, riskLevel),
      emergencyAlert,
    };
  }

  private async extractHealthcareFindings(
    cameraAnalysis: any,
    analysisType: HealthcareAnalysisType
  ): Promise<HealthcareFinding[]> {
    const findings: HealthcareFinding[] = [];

    if (cameraAnalysis.ocrResults) {
      for (const ocrResult of cameraAnalysis.ocrResults) {
        findings.push({
          id: this.generateFindingId(),
          category: FindingCategory.MEDICATION,
          description: `Text detected: ${ocrResult.text}`,
          severity: Severity.LOW,
          confidence: ocrResult.confidence,
        });
      }
    }

    return findings;
  }

  private async generateHealthcareRecommendations(
    findings: HealthcareFinding[],
    analysisType: HealthcareAnalysisType
  ): Promise<HealthcareRecommendation[]> {
    const recommendations: HealthcareRecommendation[] = [];

    for (const finding of findings) {
      recommendations.push({
        id: this.generateRecommendationId(),
        type: RecommendationType.MEDICAL_CONSULTATION,
        priority: Priority.MEDIUM,
        description: 'Consult with a healthcare provider for proper evaluation',
        actionRequired: true,
        timeframe: 'within 24 hours',
      });
    }

    return recommendations;
  }

  private assessRiskLevel(findings: HealthcareFinding[]): RiskLevel {
    const highSeverityFindings = findings.filter(f => f.severity === Severity.HIGH || f.severity === Severity.CRITICAL);
    
    if (highSeverityFindings.some(f => f.severity === Severity.CRITICAL)) {
      return RiskLevel.CRITICAL;
    } else if (highSeverityFindings.length > 0) {
      return RiskLevel.HIGH;
    } else if (findings.length > 0) {
      return RiskLevel.MODERATE;
    }
    
    return RiskLevel.MINIMAL;
  }

  private async checkForEmergencyConditions(
    findings: HealthcareFinding[],
    riskLevel: RiskLevel
  ): Promise<EmergencyAlert | null> {
    if (riskLevel === RiskLevel.CRITICAL) {
      return {
        id: this.generateEmergencyId(),
        level: EmergencyLevel.IMMEDIATE,
        message: 'Critical health condition detected. Immediate medical attention required.',
        actions: [
          {
            id: '1',
            description: 'Call emergency services immediately',
            priority: 1,
            timeframe: 'immediate',
          },
        ],
        contacts: this.emergencyContacts,
        timestamp: new Date(),
      };
    }
    return null;
  }

  private determineFollowUpRequired(findings: HealthcareFinding[], riskLevel: RiskLevel): boolean {
    return riskLevel !== RiskLevel.MINIMAL || findings.some(f => f.severity !== Severity.LOW);
  }

  private async processMentalHealthAssessment(
    assessmentType: MentalHealthAssessmentType,
    responses: AssessmentResponse[]
  ): Promise<MentalHealthAssessment> {
    const score = this.calculateAssessmentScore(responses);
    const interpretation = await this.interpretAssessmentScore(assessmentType, score);
    const recommendations = await this.generateMentalHealthRecommendations(assessmentType, score, responses);
    const riskFactors = this.identifyRiskFactors(responses);

    return {
      id: this.generateAssessmentId(),
      timestamp: new Date(),
      assessmentType,
      responses,
      score,
      interpretation,
      recommendations,
      riskFactors,
    };
  }

  private calculateAssessmentScore(responses: AssessmentResponse[]): number {
    const totalWeight = responses.reduce((sum, r) => sum + r.weight, 0);
    const weightedScore = responses.reduce((sum, r) => {
      const numericResponse = typeof r.response === 'number' ? r.response : 0;
      return sum + (numericResponse * r.weight);
    }, 0);
    
    return totalWeight > 0 ? weightedScore / totalWeight : 0;
  }

  private async interpretAssessmentScore(
    assessmentType: MentalHealthAssessmentType,
    score: number
  ): Promise<string> {
    if (score >= 7) {
      return 'High concern level - professional consultation recommended';
    } else if (score >= 4) {
      return 'Moderate concern level - monitoring and self-care recommended';
    } else {
      return 'Low concern level - continue current wellness practices';
    }
  }

  private async generateMentalHealthRecommendations(
    assessmentType: MentalHealthAssessmentType,
    score: number,
    responses: AssessmentResponse[]
  ): Promise<MentalHealthRecommendation[]> {
    const recommendations: MentalHealthRecommendation[] = [];

    if (score >= 7) {
      recommendations.push({
        id: this.generateRecommendationId(),
        category: MentalHealthCategory.PROFESSIONAL_HELP,
        description: 'Consider speaking with a mental health professional',
        priority: Priority.HIGH,
        selfCare: false,
        professionalHelp: true,
      });
    }

    recommendations.push({
      id: this.generateRecommendationId(),
      category: MentalHealthCategory.COPING_STRATEGIES,
      description: 'Practice stress management and self-care techniques',
      priority: Priority.MEDIUM,
      selfCare: true,
      professionalHelp: false,
    });

    return recommendations;
  }

  private identifyRiskFactors(responses: AssessmentResponse[]): string[] {
    const riskFactors: string[] = [];
    
    responses.forEach(response => {
      if (typeof response.response === 'number' && response.response >= 8) {
        riskFactors.push(`High score on: ${response.question}`);
      }
    });

    return riskFactors;
  }

  private getAnalysisTypesForHealthcare(healthcareType: HealthcareAnalysisType): any[] {
    const mappings = {
      [HealthcareAnalysisType.MEDICATION_IDENTIFICATION]: ['OCR', 'OBJECT_DETECTION'],
      [HealthcareAnalysisType.SYMPTOM_ASSESSMENT]: ['OBJECT_DETECTION', 'SCENE_UNDERSTANDING'],
      [HealthcareAnalysisType.SKIN_CONDITION]: ['OBJECT_DETECTION', 'SCENE_UNDERSTANDING'],
      [HealthcareAnalysisType.INJURY_ASSESSMENT]: ['OBJECT_DETECTION', 'SCENE_UNDERSTANDING'],
      [HealthcareAnalysisType.VITAL_SIGNS]: ['OCR', 'OBJECT_DETECTION'],
    };

    return mappings[healthcareType] || ['OCR', 'OBJECT_DETECTION', 'SCENE_UNDERSTANDING'];
  }

  private initializeEmergencyContacts(): void {
    this.emergencyContacts = [
      { name: 'Emergency Services', number: '911', type: 'emergency' },
      { name: 'Poison Control', number: '1-800-222-1222', type: 'poison_control' },
      { name: 'Crisis Hotline', number: '988', type: 'mental_health' },
    ];
  }

  // Data Persistence
  private async persistData(): Promise<void> {
    try {
      const data = {
        analysisHistory: this.analysisHistory,
        wellnessData: Array.from(this.wellnessData.entries()),
        mentalHealthAssessments: this.mentalHealthAssessments,
        emergencyContacts: this.emergencyContacts,
      };

      const encryptedData = CryptoJS.AES.encrypt(
        JSON.stringify(data),
        this.encryptionKey
      ).toString();

      await AsyncStorage.setItem(this.storageKey, encryptedData);
    } catch (error) {
      console.error('Failed to persist healthcare data:', error);
    }
  }

  private async loadPersistedData(): Promise<void> {
    try {
      const encryptedData = await AsyncStorage.getItem(this.storageKey);
      if (encryptedData) {
        const decryptedData = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey).toString(CryptoJS.enc.Utf8);
        const data = JSON.parse(decryptedData);

        this.analysisHistory = data.analysisHistory || [];
        this.wellnessData = new Map(data.wellnessData || []);
        this.mentalHealthAssessments = data.mentalHealthAssessments || [];
        if (data.emergencyContacts) {
          this.emergencyContacts = data.emergencyContacts;
        }
      }
    } catch (error) {
      console.error('Failed to load persisted healthcare data:', error);
    }
  }

  // ID Generation
  private generateAnalysisId(): string {
    return `analysis_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateFindingId(): string {
    return `finding_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateRecommendationId(): string {
    return `recommendation_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateAssessmentId(): string {
    return `assessment_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateTrackingId(): string {
    return `tracking_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private generateEmergencyId(): string {
    return `emergency_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  private setupEventHandlers(): void {
    // Setup event handlers for integration with other services
  }

  public async cleanup(): Promise<void> {
    this.analysisHistory = [];
    this.wellnessData.clear();
    this.mentalHealthAssessments = [];
    await this.persistData();
    this.removeAllListeners();
  }
}

export default HealthcareAssistanceService;
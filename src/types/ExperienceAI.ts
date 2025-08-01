export interface ExperienceAINiche {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  analysisTypes: AnalysisType[];
  requiresSpecialPermissions: boolean;
}

export interface CameraSession {
  id: string;
  niche: ExperienceAINiche;
  startTime: Date;
  activeAnalysisTypes: AnalysisType[];
  overlayMode: OverlayMode;
  audioFeedbackEnabled: boolean;
  performanceMetrics: ExperienceAIMetrics;
}

export interface AnalysisResult {
  frameId: string;
  timestamp: Date;
  ocrResults?: OCRResult[];
  objectDetections?: ObjectDetection[];
  sceneUnderstanding?: SceneAnalysis;
  confidence: number;
  processingTime: number;
  overlayElements: OverlayElement[];
  audioResponse?: string;
  tutorialSteps?: TutorialStep[];
}

export enum AnalysisType {
  OCR = 'ocr',
  OBJECT_DETECTION = 'object_detection',
  SCENE_UNDERSTANDING = 'scene_understanding',
  TEXT_ANALYSIS = 'text_analysis',
  CONTEXT_ANALYSIS = 'context_analysis',
  TUTORIAL_MODE = 'tutorial_mode',
}

export enum OverlayMode {
  MINIMAL = 'minimal',
  STANDARD = 'standard',
  DETAILED = 'detailed',
  TUTORIAL = 'tutorial',
}

export interface OverlayElement {
  id: string;
  type: 'bounding_box' | 'text_label' | 'arrow' | 'highlight' | 'annotation';
  position: { x: number; y: number; width?: number; height?: number };
  content: string;
  style: OverlayStyle;
  duration?: number;
}

export interface OverlayStyle {
  color: string;
  backgroundColor?: string;
  borderWidth?: number;
  borderColor?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  opacity?: number;
}

export interface OCRResult {
  id: string;
  text: string;
  confidence: number;
  boundingBox: BoundingBox;
  language?: string;
}

export interface ObjectDetection {
  id: string;
  label: string;
  confidence: number;
  boundingBox: BoundingBox;
  category: string;
}

export interface SceneAnalysis {
  description: string;
  context: string;
  suggestedActions: string[];
  confidence: number;
  relevantObjects: string[];
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  action: string;
  highlightArea?: BoundingBox;
  estimatedDuration: number;
  prerequisites?: string[];
}

export interface TutorialProgress {
  currentStep: number;
  totalSteps: number;
  completedSteps: string[];
  startTime: Date;
  estimatedTimeRemaining: number;
}

export interface ExperienceAIMetrics {
  averageProcessingTime: number;
  framesProcessed: number;
  accuracyScore: number;
  memoryUsage: number;
  batteryImpact: number;
  sessionDuration: number;
}

export interface ExperienceAIContext {
  niche: ExperienceAINiche;
  analysisTypes: AnalysisType[];
  cameraSessionId: string;
  visualElements: OverlayElement[];
  tutorialProgress?: TutorialProgress;
}

// Predefined niches for ExperienceAI
export const ExperienceAINiches: ExperienceAINiche[] = [
  {
    id: 'healthcare-visual',
    title: 'Healthcare Assistant',
    description: 'Visual analysis for medical information, medication identification, and wellness tracking',
    icon: '🏥',
    category: 'healthcare',
    analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION, AnalysisType.CONTEXT_ANALYSIS],
    requiresSpecialPermissions: true,
  },
  {
    id: 'education-tutor',
    title: 'Study Companion',
    description: 'Homework help, document analysis, and interactive learning assistance',
    icon: '📚',
    category: 'education',
    analysisTypes: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.TUTORIAL_MODE],
    requiresSpecialPermissions: false,
  },
  {
    id: 'programming-mentor',
    title: 'Code Mentor',
    description: 'Code analysis, debugging assistance, and programming guidance',
    icon: '💻',
    category: 'programming',
    analysisTypes: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.CONTEXT_ANALYSIS],
    requiresSpecialPermissions: false,
  },
  {
    id: 'business-analyst',
    title: 'Business Advisor',
    description: 'Document analysis, presentation assistance, and business consultation',
    icon: '📊',
    category: 'business',
    analysisTypes: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.SCENE_UNDERSTANDING],
    requiresSpecialPermissions: false,
  },
  {
    id: 'science-researcher',
    title: 'Research Assistant',
    description: 'Scientific analysis, experiment guidance, and data interpretation',
    icon: '🔬',
    category: 'science',
    analysisTypes: [AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING, AnalysisType.CONTEXT_ANALYSIS],
    requiresSpecialPermissions: false,
  },
  {
    id: 'general-assistant',
    title: 'General Helper',
    description: 'Multi-purpose visual assistance for everyday tasks and questions',
    icon: '🤖',
    category: 'general',
    analysisTypes: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING],
    requiresSpecialPermissions: false,
  },
];

export default ExperienceAINiche;
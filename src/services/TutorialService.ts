import { 
  TutorialStep, 
  TutorialProgress, 
  ExperienceAINiche, 
  AnalysisResult,
  AnalysisType 
} from '../types/ExperienceAI';
import { AIPersona } from '../types/Persona';
import TextToSpeechService from './TextToSpeechService';
import HapticFeedbackService from './HapticFeedbackService';

interface TutorialSession {
  id: string;
  niche: ExperienceAINiche;
  persona: AIPersona;
  steps: TutorialStep[];
  progress: TutorialProgress;
  startTime: Date;
  isActive: boolean;
  settings: TutorialSettings;
}

interface TutorialSettings {
  audioGuidance: boolean;
  hapticFeedback: boolean;
  adaptiveSpeed: boolean;
  showVisualHints: boolean;
  pauseOnError: boolean;
  repeatInstructions: boolean;
}

interface TutorialTemplate {
  id: string;
  name: string;
  description: string;
  niche: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedDuration: number;
  steps: TutorialStepTemplate[];
  prerequisites: string[];
}

interface TutorialStepTemplate {
  id: string;
  title: string;
  description: string;
  instruction: string;
  expectedAnalysis: AnalysisType[];
  successCriteria: SuccessCriteria;
  hints: string[];
  commonMistakes: string[];
  adaptiveContent: AdaptiveContent;
}

interface SuccessCriteria {
  minConfidence: number;
  requiredDetections: string[];
  timeLimit?: number;
  allowRetries: boolean;
  maxRetries?: number;
}

interface AdaptiveContent {
  beginner: string;
  intermediate: string;
  advanced: string;
  personaSpecific: Record<string, string>;
}

class TutorialService {
  private static instance: TutorialService;
  private currentSession: TutorialSession | null = null;
  private tutorialTemplates: Map<string, TutorialTemplate> = new Map();
  private ttsService: TextToSpeechService;
  private hapticService: HapticFeedbackService;
  private userSkillLevel: 'beginner' | 'intermediate' | 'advanced' = 'beginner';

  private constructor() {
    this.ttsService = TextToSpeechService.getInstance();
    this.hapticService = HapticFeedbackService.getInstance();
    this.initializeTutorialTemplates();
  }

  public static getInstance(): TutorialService {
    if (!TutorialService.instance) {
      TutorialService.instance = new TutorialService();
    }
    return TutorialService.instance;
  }

  private initializeTutorialTemplates(): void {
    // Healthcare Tutorial Templates
    this.tutorialTemplates.set('healthcare-medication-reading', {
      id: 'healthcare-medication-reading',
      name: 'Reading Medication Labels',
      description: 'Learn to safely identify and read medication information using AI assistance',
      niche: 'healthcare-visual',
      difficulty: 'beginner',
      estimatedDuration: 300, // 5 minutes
      prerequisites: [],
      steps: [
        {
          id: 'step-1',
          title: 'Position the Medication',
          description: 'Hold the medication bottle or package in good lighting',
          instruction: 'Point your camera at the medication label, ensuring the text is clearly visible',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.OBJECT_DETECTION],
          successCriteria: {
            minConfidence: 0.7,
            requiredDetections: ['text', 'medication'],
            allowRetries: true,
            maxRetries: 3,
          },
          hints: [
            'Make sure the label is well-lit',
            'Hold the camera steady',
            'Get close enough to read the text clearly'
          ],
          commonMistakes: [
            'Poor lighting conditions',
            'Camera too far from label',
            'Shaky hands causing blur'
          ],
          adaptiveContent: {
            beginner: 'Take your time to position the medication properly. Good lighting is essential.',
            intermediate: 'Focus on getting a clear view of the entire label.',
            advanced: 'Ensure optimal angle and distance for best OCR results.',
            personaSpecific: {
              'ada-v1': 'Let me help you position this safely. Take your time, and remember - I\'m here to assist, not replace medical advice.'
            }
          }
        },
        {
          id: 'step-2',
          title: 'Identify Key Information',
          description: 'Learn to locate important medication details',
          instruction: 'Look for the medication name, dosage, and expiration date',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.8,
            requiredDetections: ['medication_name', 'dosage', 'expiration'],
            allowRetries: true,
            maxRetries: 2,
          },
          hints: [
            'The medication name is usually the largest text',
            'Dosage often includes numbers and units (mg, ml)',
            'Expiration dates are typically in MM/YY or MM/DD/YY format'
          ],
          commonMistakes: [
            'Confusing brand name with generic name',
            'Missing the dosage information',
            'Not checking expiration date'
          ],
          adaptiveContent: {
            beginner: 'I\'ll help you identify each piece of information step by step.',
            intermediate: 'Focus on the three key pieces: name, dose, and expiration.',
            advanced: 'Verify all critical medication identifiers are clearly visible.',
            personaSpecific: {
              'ada-v1': 'This is important safety information. Let\'s make sure we get it right together.'
            }
          }
        }
      ]
    });

    // Education Tutorial Templates
    this.tutorialTemplates.set('education-math-problem-solving', {
      id: 'education-math-problem-solving',
      name: 'Math Problem Analysis',
      description: 'Learn to analyze and solve math problems with AI assistance',
      niche: 'education-tutor',
      difficulty: 'intermediate',
      estimatedDuration: 600, // 10 minutes
      prerequisites: ['basic-math-knowledge'],
      steps: [
        {
          id: 'step-1',
          title: 'Capture the Problem',
          description: 'Take a clear photo of the math problem',
          instruction: 'Position your camera to capture the entire math problem clearly',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.8,
            requiredDetections: ['mathematical_expression', 'numbers'],
            allowRetries: true,
            maxRetries: 3,
          },
          hints: [
            'Ensure all numbers and symbols are visible',
            'Use good lighting to avoid shadows',
            'Keep the camera parallel to the paper'
          ],
          commonMistakes: [
            'Cutting off parts of the equation',
            'Poor lighting causing unclear text',
            'Tilted angle making text hard to read'
          ],
          adaptiveContent: {
            beginner: 'Let\'s start by getting a clear picture of your math problem.',
            intermediate: 'Make sure I can see the entire problem clearly.',
            advanced: 'Optimize the image quality for accurate mathematical symbol recognition.',
            personaSpecific: {
              'ada-v1': 'Great! Let\'s work through this problem together. I\'m here to guide you, not just give you the answer.'
            }
          }
        }
      ]
    });

    // Programming Tutorial Templates
    this.tutorialTemplates.set('programming-code-review', {
      id: 'programming-code-review',
      name: 'Code Review Assistant',
      description: 'Learn to review and improve code with AI guidance',
      niche: 'programming-mentor',
      difficulty: 'advanced',
      estimatedDuration: 900, // 15 minutes
      prerequisites: ['basic-programming-knowledge'],
      steps: [
        {
          id: 'step-1',
          title: 'Capture Code Snippet',
          description: 'Take a photo of the code you want to review',
          instruction: 'Position the camera to capture the code clearly, ensuring all lines are visible',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.CONTEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.85,
            requiredDetections: ['code', 'syntax'],
            allowRetries: true,
            maxRetries: 2,
          },
          hints: [
            'Ensure proper indentation is visible',
            'Make sure all brackets and symbols are clear',
            'Good contrast between code and background'
          ],
          commonMistakes: [
            'Poor code formatting visibility',
            'Missing important syntax elements',
            'Unclear variable names'
          ],
          adaptiveContent: {
            beginner: 'Let\'s start by getting a clear view of your code.',
            intermediate: 'Focus on capturing the complete code structure.',
            advanced: 'Ensure all syntactic elements are clearly visible for analysis.',
            personaSpecific: {
              'ada-v1': 'Excellent! Let\'s review this code together and see how we can make it even better.'
            }
          }
        },
        {
          id: 'step-2',
          title: 'Identify Code Structure',
          description: 'Learn to recognize different code elements and patterns',
          instruction: 'Let me analyze the code structure and identify functions, variables, and logic flow',
          expectedAnalysis: [AnalysisType.TEXT_ANALYSIS, AnalysisType.CONTEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.75,
            requiredDetections: ['functions', 'variables'],
            allowRetries: true,
            maxRetries: 3,
          },
          hints: [
            'Look for function definitions and calls',
            'Identify variable declarations and usage',
            'Notice code organization and structure'
          ],
          commonMistakes: [
            'Missing function boundaries',
            'Unclear variable scope',
            'Poor code organization'
          ],
          adaptiveContent: {
            beginner: 'I\'ll help you identify the basic building blocks of this code.',
            intermediate: 'Let\'s analyze the code structure and organization.',
            advanced: 'Focus on architectural patterns and code quality indicators.',
            personaSpecific: {
              'ada-v1': 'Great! Now let\'s break down what this code is doing step by step.'
            }
          }
        }
      ]
    });

    // Business Tutorial Templates
    this.tutorialTemplates.set('business-document-analysis', {
      id: 'business-document-analysis',
      name: 'Business Document Analysis',
      description: 'Learn to analyze business documents, charts, and presentations effectively',
      niche: 'business-analyst',
      difficulty: 'intermediate',
      estimatedDuration: 480, // 8 minutes
      prerequisites: ['basic-business-knowledge'],
      steps: [
        {
          id: 'step-1',
          title: 'Document Capture',
          description: 'Capture business documents for analysis',
          instruction: 'Position the camera to capture the entire document clearly',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.SCENE_UNDERSTANDING],
          successCriteria: {
            minConfidence: 0.8,
            requiredDetections: ['document', 'text'],
            allowRetries: true,
            maxRetries: 3,
          },
          hints: [
            'Ensure the entire document is visible',
            'Use good lighting to avoid shadows',
            'Keep the camera parallel to the document'
          ],
          commonMistakes: [
            'Partial document capture',
            'Poor lighting causing glare',
            'Angled shots making text hard to read'
          ],
          adaptiveContent: {
            beginner: 'Let\'s start by getting a clear picture of your business document.',
            intermediate: 'Focus on capturing all important sections of the document.',
            advanced: 'Optimize the capture for detailed analysis of business metrics.',
            personaSpecific: {
              'ada-v1': 'Perfect! Let\'s analyze this business document together and extract key insights.'
            }
          }
        },
        {
          id: 'step-2',
          title: 'Identify Key Metrics',
          description: 'Learn to spot important business data and metrics',
          instruction: 'Look for numbers, percentages, dates, and key business indicators',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.75,
            requiredDetections: ['numbers', 'metrics'],
            allowRetries: true,
            maxRetries: 2,
          },
          hints: [
            'Look for financial figures and percentages',
            'Identify dates and time periods',
            'Spot key performance indicators (KPIs)'
          ],
          commonMistakes: [
            'Missing important numerical data',
            'Confusing different types of metrics',
            'Not identifying trend indicators'
          ],
          adaptiveContent: {
            beginner: 'I\'ll help you identify the most important numbers and data points.',
            intermediate: 'Let\'s focus on key business metrics and their significance.',
            advanced: 'Analyze the relationships between different business indicators.',
            personaSpecific: {
              'ada-v1': 'Excellent! These metrics tell an important story about the business performance.'
            }
          }
        }
      ]
    });

    // Science Tutorial Templates
    this.tutorialTemplates.set('science-experiment-analysis', {
      id: 'science-experiment-analysis',
      name: 'Scientific Experiment Analysis',
      description: 'Learn to analyze scientific experiments, data, and laboratory results',
      niche: 'science-researcher',
      difficulty: 'advanced',
      estimatedDuration: 720, // 12 minutes
      prerequisites: ['basic-scientific-method'],
      steps: [
        {
          id: 'step-1',
          title: 'Experimental Setup Recognition',
          description: 'Identify and analyze experimental equipment and setup',
          instruction: 'Point the camera at your experimental setup or laboratory equipment',
          expectedAnalysis: [AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING],
          successCriteria: {
            minConfidence: 0.8,
            requiredDetections: ['equipment', 'setup'],
            allowRetries: true,
            maxRetries: 3,
          },
          hints: [
            'Ensure all equipment is clearly visible',
            'Include measurement tools and instruments',
            'Show the complete experimental arrangement'
          ],
          commonMistakes: [
            'Missing key equipment in the frame',
            'Poor angle obscuring important details',
            'Inadequate lighting for equipment identification'
          ],
          adaptiveContent: {
            beginner: 'Let\'s identify the basic components of your experimental setup.',
            intermediate: 'Focus on the key equipment and their relationships.',
            advanced: 'Analyze the experimental design and methodology implications.',
            personaSpecific: {
              'ada-v1': 'Fascinating! Let\'s examine this experimental setup and understand what we\'re investigating.'
            }
          }
        },
        {
          id: 'step-2',
          title: 'Data Collection Analysis',
          description: 'Learn to read and interpret experimental data and measurements',
          instruction: 'Capture readings from instruments, charts, or data displays',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS, AnalysisType.CONTEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.85,
            requiredDetections: ['measurements', 'data'],
            allowRetries: true,
            maxRetries: 2,
          },
          hints: [
            'Focus on numerical readings and units',
            'Include scale markings and calibrations',
            'Capture any error indicators or warnings'
          ],
          commonMistakes: [
            'Missing measurement units',
            'Unclear scale readings',
            'Not capturing measurement precision'
          ],
          adaptiveContent: {
            beginner: 'I\'ll help you read and understand these scientific measurements.',
            intermediate: 'Let\'s analyze the data quality and measurement precision.',
            advanced: 'Focus on statistical significance and experimental error analysis.',
            personaSpecific: {
              'ada-v1': 'Great data collection! Let\'s interpret what these measurements are telling us about your experiment.'
            }
          }
        }
      ]
    });

    // General Assistant Tutorial
    this.tutorialTemplates.set('general-visual-assistance', {
      id: 'general-visual-assistance',
      name: 'Visual AI Assistant Basics',
      description: 'Learn the fundamentals of using AI for visual analysis and assistance',
      niche: 'general-assistant',
      difficulty: 'beginner',
      estimatedDuration: 240, // 4 minutes
      prerequisites: [],
      steps: [
        {
          id: 'step-1',
          title: 'Basic Object Recognition',
          description: 'Learn how AI identifies objects in your environment',
          instruction: 'Point the camera at various objects around you',
          expectedAnalysis: [AnalysisType.OBJECT_DETECTION, AnalysisType.SCENE_UNDERSTANDING],
          successCriteria: {
            minConfidence: 0.7,
            requiredDetections: ['objects'],
            allowRetries: true,
            maxRetries: 5,
          },
          hints: [
            'Try different objects with distinct shapes',
            'Ensure good lighting for clear visibility',
            'Keep objects in the center of the frame'
          ],
          commonMistakes: [
            'Objects too small or far away',
            'Poor lighting conditions',
            'Multiple overlapping objects'
          ],
          adaptiveContent: {
            beginner: 'Let\'s start with simple object recognition. Point your camera at everyday items.',
            intermediate: 'Try more complex objects and see how AI categorizes them.',
            advanced: 'Experiment with object relationships and scene context.',
            personaSpecific: {
              'ada-v1': 'Welcome! I\'m excited to show you how I can help you understand the world around you.'
            }
          }
        },
        {
          id: 'step-2',
          title: 'Text Recognition Basics',
          description: 'Learn how AI can read and understand text in images',
          instruction: 'Point the camera at text - books, signs, labels, or documents',
          expectedAnalysis: [AnalysisType.OCR, AnalysisType.TEXT_ANALYSIS],
          successCriteria: {
            minConfidence: 0.75,
            requiredDetections: ['text'],
            allowRetries: true,
            maxRetries: 3,
          },
          hints: [
            'Use clear, printed text for best results',
            'Ensure text is well-lit and in focus',
            'Try different text sizes and fonts'
          ],
          commonMistakes: [
            'Handwritten text (harder to read)',
            'Text too small or blurry',
            'Poor contrast between text and background'
          ],
          adaptiveContent: {
            beginner: 'Now let\'s see how I can read text for you. Find some printed text to try.',
            intermediate: 'Experiment with different types of text and formatting.',
            advanced: 'Try complex layouts with multiple text elements.',
            personaSpecific: {
              'ada-v1': 'Wonderful! Text recognition is one of my favorite ways to help you access information quickly.'
            }
          }
        }
      ]
    });
  }

  public async startTutorial(
    niche: ExperienceAINiche, 
    persona: AIPersona, 
    tutorialId?: string
  ): Promise<TutorialSession> {
    try {
      // Find appropriate tutorial template
      const template = tutorialId 
        ? this.tutorialTemplates.get(tutorialId)
        : this.findBestTutorialForNiche(niche);

      if (!template) {
        throw new Error(`No tutorial found for niche: ${niche.id}`);
      }

      // Create tutorial steps from template
      const steps: TutorialStep[] = template.steps.map(stepTemplate => ({
        id: stepTemplate.id,
        title: stepTemplate.title,
        description: this.getAdaptiveContent(stepTemplate.adaptiveContent, persona),
        action: stepTemplate.instruction,
        estimatedDuration: 60, // Default 1 minute per step
        prerequisites: stepTemplate.commonMistakes,
      }));

      // Create tutorial session
      const session: TutorialSession = {
        id: `tutorial-${Date.now()}`,
        niche,
        persona,
        steps,
        progress: {
          currentStep: 0,
          totalSteps: steps.length,
          completedSteps: [],
          startTime: new Date(),
          estimatedTimeRemaining: template.estimatedDuration,
        },
        startTime: new Date(),
        isActive: true,
        settings: {
          audioGuidance: true,
          hapticFeedback: true,
          adaptiveSpeed: true,
          showVisualHints: true,
          pauseOnError: false,
          repeatInstructions: true,
        },
      };

      this.currentSession = session;

      // Set persona for services
      this.ttsService.setPersona(persona);
      this.hapticService.setPersona(persona);

      // Start first step
      await this.startCurrentStep();

      return session;
    } catch (error) {
      console.error('Error starting tutorial:', error);
      throw error;
    }
  }

  private findBestTutorialForNiche(niche: ExperienceAINiche): TutorialTemplate | undefined {
    // Find tutorials that match the niche category
    const matchingTutorials = Array.from(this.tutorialTemplates.values())
      .filter(template => template.niche === niche.id);

    if (matchingTutorials.length === 0) {
      return undefined;
    }

    // Select based on user skill level
    const skillLevelTutorials = matchingTutorials.filter(t => t.difficulty === this.userSkillLevel);
    
    return skillLevelTutorials.length > 0 
      ? skillLevelTutorials[0] 
      : matchingTutorials[0];
  }

  private getAdaptiveContent(content: AdaptiveContent, persona: AIPersona): string {
    // Check for persona-specific content first
    if (content.personaSpecific[persona.id]) {
      return content.personaSpecific[persona.id];
    }

    // Fall back to skill level content
    return content[this.userSkillLevel] || content.beginner;
  }

  private async startCurrentStep(): Promise<void> {
    if (!this.currentSession) return;

    const currentStep = this.getCurrentStep();
    if (!currentStep) return;

    // Provide audio guidance
    if (this.currentSession.settings.audioGuidance) {
      const guidance = `Step ${this.currentSession.progress.currentStep + 1}: ${currentStep.title}. ${currentStep.description}`;
      await this.ttsService.speakTutorialStep(guidance);
    }

    // Provide haptic feedback
    if (this.currentSession.settings.hapticFeedback) {
      await this.hapticService.triggerAnalysisStart();
    }
  }

  public async processAnalysisResult(result: AnalysisResult): Promise<boolean> {
    if (!this.currentSession || !this.currentSession.isActive) {
      return false;
    }

    const currentStep = this.getCurrentStep();
    if (!currentStep) return false;

    const template = this.getCurrentStepTemplate();
    if (!template) return false;

    // Check if analysis meets success criteria
    const success = this.evaluateStepSuccess(result, template.successCriteria);

    if (success) {
      await this.completeCurrentStep();
      return true;
    } else {
      await this.handleStepFailure(result, template);
      return false;
    }
  }

  private evaluateStepSuccess(result: AnalysisResult, criteria: SuccessCriteria): boolean {
    // Check confidence threshold
    if (result.confidence < criteria.minConfidence) {
      return false;
    }

    // Check required detections (simplified for now)
    // In a real implementation, this would check specific detection types
    const hasRequiredDetections = criteria.requiredDetections.length === 0 || 
      (result.ocrResults && result.ocrResults.length > 0) ||
      (result.objectDetections && result.objectDetections.length > 0);

    return hasRequiredDetections;
  }

  private async completeCurrentStep(): Promise<void> {
    if (!this.currentSession) return;

    const currentStepIndex = this.currentSession.progress.currentStep;
    const currentStep = this.currentSession.steps[currentStepIndex];

    // Mark step as completed
    this.currentSession.progress.completedSteps.push(currentStep.id);

    // Provide success feedback
    if (this.currentSession.settings.audioGuidance) {
      await this.ttsService.speak("Great job! Step completed successfully.", {}, 'high');
    }

    if (this.currentSession.settings.hapticFeedback) {
      await this.hapticService.triggerTutorialStepComplete();
    }

    // Move to next step or complete tutorial
    if (currentStepIndex + 1 < this.currentSession.steps.length) {
      this.currentSession.progress.currentStep++;
      await this.startCurrentStep();
    } else {
      await this.completeTutorial();
    }
  }

  private async handleStepFailure(result: AnalysisResult, template: TutorialStepTemplate): Promise<void> {
    if (!this.currentSession) return;

    // Provide helpful feedback based on the failure
    let feedbackMessage = "Let's try that again. ";

    if (result.confidence < template.successCriteria.minConfidence) {
      feedbackMessage += "Try to get a clearer view. ";
      
      // Add specific hints
      if (template.hints.length > 0) {
        const randomHint = template.hints[Math.floor(Math.random() * template.hints.length)];
        feedbackMessage += randomHint;
      }
    }

    // Provide audio feedback
    if (this.currentSession.settings.audioGuidance) {
      await this.ttsService.speak(feedbackMessage, {}, 'normal');
    }

    // Provide haptic feedback for failure
    if (this.currentSession.settings.hapticFeedback) {
      await this.hapticService.triggerWarning();
    }
  }

  private async completeTutorial(): Promise<void> {
    if (!this.currentSession) return;

    this.currentSession.isActive = false;

    // Calculate completion time
    const completionTime = Date.now() - this.currentSession.startTime.getTime();

    // Provide completion feedback
    const completionMessage = `Congratulations! You've completed the ${this.getCurrentTutorialTemplate()?.name} tutorial in ${Math.round(completionTime / 1000)} seconds.`;

    if (this.currentSession.settings.audioGuidance) {
      await this.ttsService.speak(completionMessage, {}, 'high');
    }

    if (this.currentSession.settings.hapticFeedback) {
      await this.hapticService.triggerSuccess();
    }
  }

  // Public API methods
  public getCurrentSession(): TutorialSession | null {
    return this.currentSession;
  }

  public getCurrentStep(): TutorialStep | null {
    if (!this.currentSession) return null;
    
    const stepIndex = this.currentSession.progress.currentStep;
    return this.currentSession.steps[stepIndex] || null;
  }

  private getCurrentStepTemplate(): TutorialStepTemplate | null {
    if (!this.currentSession) return null;

    const template = this.getCurrentTutorialTemplate();
    if (!template) return null;

    const stepIndex = this.currentSession.progress.currentStep;
    return template.steps[stepIndex] || null;
  }

  private getCurrentTutorialTemplate(): TutorialTemplate | null {
    if (!this.currentSession) return null;

    return Array.from(this.tutorialTemplates.values())
      .find(template => template.niche === this.currentSession!.niche.id) || null;
  }

  public async pauseTutorial(): Promise<void> {
    if (this.currentSession) {
      this.currentSession.isActive = false;
      await this.ttsService.pause();
    }
  }

  public async resumeTutorial(): Promise<void> {
    if (this.currentSession) {
      this.currentSession.isActive = true;
      await this.ttsService.resume();
      await this.startCurrentStep();
    }
  }

  public async stopTutorial(): Promise<void> {
    if (this.currentSession) {
      this.currentSession.isActive = false;
      await this.ttsService.stop();
    }
    this.currentSession = null;
  }

  public getAvailableTutorials(niche?: ExperienceAINiche): TutorialTemplate[] {
    const templates = Array.from(this.tutorialTemplates.values());
    
    if (niche) {
      return templates.filter(template => template.niche === niche.id);
    }
    
    return templates;
  }

  public setUserSkillLevel(level: 'beginner' | 'intermediate' | 'advanced'): void {
    this.userSkillLevel = level;
  }

  public getUserSkillLevel(): 'beginner' | 'intermediate' | 'advanced' {
    return this.userSkillLevel;
  }

  public updateTutorialSettings(settings: Partial<TutorialSettings>): void {
    if (this.currentSession) {
      this.currentSession.settings = { ...this.currentSession.settings, ...settings };
    }
  }

  public getTutorialSettings(): TutorialSettings | null {
    return this.currentSession?.settings || null;
  }
}

export default TutorialService;
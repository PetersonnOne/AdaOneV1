import { Camera } from 'expo-camera';
import { 
  ExperienceAINiche, 
  CameraSession, 
  AnalysisResult, 
  AnalysisType, 
  OverlayMode 
} from '../types/ExperienceAI';
import TextToSpeechService from './TextToSpeechService';
import { PersonaManager } from './PersonaManager';

class ExperienceAIService {
  private static instance: ExperienceAIService;
  private currentSession: CameraSession | null = null;
  private ttsService: TextToSpeechService;
  private personaManager: PersonaManager;

  private constructor() {
    this.ttsService = TextToSpeechService.getInstance();
    this.personaManager = PersonaManager.getInstance();
  }

  public static getInstance(): ExperienceAIService {
    if (!ExperienceAIService.instance) {
      ExperienceAIService.instance = new ExperienceAIService();
    }
    return ExperienceAIService.instance;
  }

  public async requestPermissions(): Promise<boolean> {
    try {
      const cameraPermission = await Camera.requestCameraPermissionsAsync();
      return cameraPermission.status === 'granted';
    } catch (error) {
      console.error('Error requesting permissions:', error);
      return false;
    }
  }

  public async startCameraSession(niche: ExperienceAINiche): Promise<CameraSession> {
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      throw new Error('Camera permissions not granted');
    }

    // Initialize TTS service
    await this.ttsService.initialize();

    const session: CameraSession = {
      id: `session-${Date.now()}`,
      niche,
      startTime: new Date(),
      activeAnalysisTypes: niche.analysisTypes,
      overlayMode: OverlayMode.STANDARD,
      audioFeedbackEnabled: true,
      performanceMetrics: {
        averageProcessingTime: 0,
        framesProcessed: 0,
        accuracyScore: 0,
        memoryUsage: 0,
        batteryImpact: 0,
        sessionDuration: 0,
      },
    };

    this.currentSession = session;

    // Greet user with active persona
    try {
      const activePersona = await this.personaManager.getActivePersona();
      await this.ttsService.speakPersonaGreeting(activePersona.id);
    } catch (error) {
      console.error('Error speaking greeting:', error);
    }

    return session;
  }

  public async stopCameraSession(): Promise<void> {
    // Stop any ongoing TTS
    await this.ttsService.stop();
    this.currentSession = null;
  }

  public async processFrame(imageUri: string): Promise<AnalysisResult> {
    if (!this.currentSession) {
      throw new Error('No active camera session');
    }

    // Mock analysis result for now - this will be replaced with actual Gemma 3n integration
    const result: AnalysisResult = {
      frameId: `frame-${Date.now()}`,
      timestamp: new Date(),
      confidence: 0.85,
      processingTime: 100,
      overlayElements: [],
    };

    // Provide audio feedback if enabled
    if (this.currentSession.audioFeedbackEnabled && result.confidence > 0.6) {
      try {
        const activePersona = await this.personaManager.getActivePersona();
        const analysisText = this.generateAnalysisText(result);
        
        if (analysisText) {
          await this.ttsService.speakAnalysisResult(
            analysisText,
            result.confidence,
            activePersona.id
          );
        }
      } catch (error) {
        console.error('Error providing audio feedback:', error);
      }
    }

    return result;
  }

  private generateAnalysisText(result: AnalysisResult): string {
    // This will be enhanced when we integrate actual Gemma 3n analysis
    if (result.ocrResults && result.ocrResults.length > 0) {
      return `I can see text that says: ${result.ocrResults[0].text}`;
    }
    
    if (result.objectDetections && result.objectDetections.length > 0) {
      return `I can see a ${result.objectDetections[0].label}`;
    }
    
    if (result.sceneUnderstanding) {
      return result.sceneUnderstanding.description;
    }
    
    return '';
  }

  public async enableAudioFeedback(enabled: boolean): Promise<void> {
    if (this.currentSession) {
      this.currentSession.audioFeedbackEnabled = enabled;
      
      if (!enabled) {
        await this.ttsService.stop();
      }
    }
  }

  public async speakCustomMessage(message: string): Promise<void> {
    try {
      const activePersona = await this.personaManager.getActivePersona();
      await this.ttsService.speak(message, {}, activePersona.id);
    } catch (error) {
      console.error('Error speaking custom message:', error);
    }
  }

  public getCurrentSession(): CameraSession | null {
    return this.currentSession;
  }

  public isSessionActive(): boolean {
    return this.currentSession !== null;
  }

  public isTTSActive(): boolean {
    return this.ttsService.isSpeechActive();
  }
}

export { ExperienceAIService };
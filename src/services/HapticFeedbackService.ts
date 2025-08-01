import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { AnalysisResult, AnalysisType } from '../types/ExperienceAI';
import { AIPersona } from '../types/Persona';

interface HapticPattern {
  id: string;
  name: string;
  description: string;
  pattern: HapticEvent[];
  intensity: 'light' | 'medium' | 'heavy';
}

interface HapticEvent {
  type: Haptics.ImpactFeedbackStyle | Haptics.NotificationFeedbackType;
  delay?: number;
  duration?: number;
}

interface HapticSettings {
  enabled: boolean;
  intensity: 'light' | 'medium' | 'heavy';
  analysisTypeFeedback: Record<AnalysisType, boolean>;
  confidenceThreshold: number;
  personaAdaptation: boolean;
}

class HapticFeedbackService {
  private static instance: HapticFeedbackService;
  private settings: HapticSettings;
  private currentPersona: AIPersona | null = null;
  private isSupported = false;

  private constructor() {
    this.settings = {
      enabled: true,
      intensity: 'medium',
      analysisTypeFeedback: {
        [AnalysisType.OCR]: true,
        [AnalysisType.OBJECT_DETECTION]: true,
        [AnalysisType.SCENE_UNDERSTANDING]: true,
        [AnalysisType.TEXT_ANALYSIS]: true,
        [AnalysisType.CONTEXT_ANALYSIS]: true,
        [AnalysisType.TUTORIAL_MODE]: true,
      },
      confidenceThreshold: 0.6,
      personaAdaptation: true,
    };

    this.initializeService();
  }

  public static getInstance(): HapticFeedbackService {
    if (!HapticFeedbackService.instance) {
      HapticFeedbackService.instance = new HapticFeedbackService();
    }
    return HapticFeedbackService.instance;
  }

  private async initializeService(): Promise<void> {
    try {
      // Check if haptic feedback is supported
      this.isSupported = Platform.OS === 'ios' || Platform.OS === 'android';
      
      if (this.isSupported) {
        console.log('Haptic feedback service initialized');
      } else {
        console.log('Haptic feedback not supported on this platform');
      }
    } catch (error) {
      console.error('Failed to initialize haptic feedback service:', error);
      this.isSupported = false;
    }
  }

  public async triggerAnalysisResult(result: AnalysisResult): Promise<void> {
    if (!this.settings.enabled || !this.isSupported || result.confidence < this.settings.confidenceThreshold) {
      return;
    }

    try {
      // Determine haptic pattern based on analysis results
      if (result.ocrResults && result.ocrResults.length > 0 && this.settings.analysisTypeFeedback[AnalysisType.OCR]) {
        await this.triggerOCRFeedback(result.ocrResults.length, result.confidence);
      }

      if (result.objectDetections && result.objectDetections.length > 0 && this.settings.analysisTypeFeedback[AnalysisType.OBJECT_DETECTION]) {
        await this.triggerObjectDetectionFeedback(result.objectDetections.length, result.confidence);
      }

      if (result.sceneUnderstanding && this.settings.analysisTypeFeedback[AnalysisType.SCENE_UNDERSTANDING]) {
        await this.triggerSceneAnalysisFeedback(result.confidence);
      }
    } catch (error) {
      console.error('Error triggering haptic feedback:', error);
    }
  }

  private async triggerOCRFeedback(textCount: number, confidence: number): Promise<void> {
    // Different patterns for different amounts of text detected
    if (textCount === 1) {
      await this.playPattern('single_text_detected');
    } else if (textCount <= 3) {
      await this.playPattern('multiple_text_detected');
    } else {
      await this.playPattern('extensive_text_detected');
    }
  }

  private async triggerObjectDetectionFeedback(objectCount: number, confidence: number): Promise<void> {
    // Different patterns for different numbers of objects
    if (objectCount === 1) {
      await this.playPattern('single_object_detected');
    } else if (objectCount <= 3) {
      await this.playPattern('multiple_objects_detected');
    } else {
      await this.playPattern('many_objects_detected');
    }
  }

  private async triggerSceneAnalysisFeedback(confidence: number): Promise<void> {
    if (confidence > 0.9) {
      await this.playPattern('high_confidence_scene');
    } else if (confidence > 0.7) {
      await this.playPattern('medium_confidence_scene');
    } else {
      await this.playPattern('low_confidence_scene');
    }
  }

  private async playPattern(patternId: string): Promise<void> {
    const pattern = this.getHapticPattern(patternId);
    if (!pattern) return;

    try {
      for (const event of pattern.pattern) {
        if (event.delay) {
          await this.delay(event.delay);
        }

        await this.playHapticEvent(event);
      }
    } catch (error) {
      console.error('Error playing haptic pattern:', error);
    }
  }

  private async playHapticEvent(event: HapticEvent): Promise<void> {
    try {
      // Adapt intensity based on settings and persona
      const intensity = this.getAdaptedIntensity(event.type);

      if (Object.values(Haptics.ImpactFeedbackStyle).includes(event.type as Haptics.ImpactFeedbackStyle)) {
        await Haptics.impactAsync(intensity as Haptics.ImpactFeedbackStyle);
      } else if (Object.values(Haptics.NotificationFeedbackType).includes(event.type as Haptics.NotificationFeedbackType)) {
        await Haptics.notificationAsync(event.type as Haptics.NotificationFeedbackType);
      }
    } catch (error) {
      console.error('Error playing haptic event:', error);
    }
  }

  private getAdaptedIntensity(baseType: Haptics.ImpactFeedbackStyle | Haptics.NotificationFeedbackType): Haptics.ImpactFeedbackStyle {
    // Adapt intensity based on persona characteristics
    let intensity = this.settings.intensity;

    if (this.settings.personaAdaptation && this.currentPersona) {
      const personality = this.currentPersona.personality;
      
      // More confident personas might have stronger feedback
      if (personality.confidence >= 8) {
        intensity = intensity === 'light' ? 'medium' : 'heavy';
      }
      
      // More nurturing personas might have gentler feedback
      if (personality.nurturing >= 8) {
        intensity = intensity === 'heavy' ? 'medium' : 'light';
      }
    }

    // Map intensity to Haptics.ImpactFeedbackStyle
    switch (intensity) {
      case 'light':
        return Haptics.ImpactFeedbackStyle.Light;
      case 'medium':
        return Haptics.ImpactFeedbackStyle.Medium;
      case 'heavy':
        return Haptics.ImpactFeedbackStyle.Heavy;
      default:
        return Haptics.ImpactFeedbackStyle.Medium;
    }
  }

  private getHapticPattern(patternId: string): HapticPattern | null {
    const patterns: Record<string, HapticPattern> = {
      single_text_detected: {
        id: 'single_text_detected',
        name: 'Single Text Detected',
        description: 'Single gentle tap for one text element',
        intensity: 'light',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Light }
        ]
      },
      multiple_text_detected: {
        id: 'multiple_text_detected',
        name: 'Multiple Text Detected',
        description: 'Double tap for multiple text elements',
        intensity: 'medium',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Medium },
          { type: Haptics.ImpactFeedbackStyle.Light, delay: 100 }
        ]
      },
      extensive_text_detected: {
        id: 'extensive_text_detected',
        name: 'Extensive Text Detected',
        description: 'Triple tap for extensive text',
        intensity: 'medium',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Medium },
          { type: Haptics.ImpactFeedbackStyle.Light, delay: 80 },
          { type: Haptics.ImpactFeedbackStyle.Light, delay: 80 }
        ]
      },
      single_object_detected: {
        id: 'single_object_detected',
        name: 'Single Object Detected',
        description: 'Medium tap for single object',
        intensity: 'medium',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Medium }
        ]
      },
      multiple_objects_detected: {
        id: 'multiple_objects_detected',
        name: 'Multiple Objects Detected',
        description: 'Rhythmic pattern for multiple objects',
        intensity: 'medium',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Medium },
          { type: Haptics.ImpactFeedbackStyle.Medium, delay: 150 }
        ]
      },
      many_objects_detected: {
        id: 'many_objects_detected',
        name: 'Many Objects Detected',
        description: 'Complex pattern for many objects',
        intensity: 'heavy',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Heavy },
          { type: Haptics.ImpactFeedbackStyle.Medium, delay: 100 },
          { type: Haptics.ImpactFeedbackStyle.Medium, delay: 100 }
        ]
      },
      high_confidence_scene: {
        id: 'high_confidence_scene',
        name: 'High Confidence Scene',
        description: 'Success notification for high confidence',
        intensity: 'medium',
        pattern: [
          { type: Haptics.NotificationFeedbackType.Success }
        ]
      },
      medium_confidence_scene: {
        id: 'medium_confidence_scene',
        name: 'Medium Confidence Scene',
        description: 'Warning notification for medium confidence',
        intensity: 'medium',
        pattern: [
          { type: Haptics.NotificationFeedbackType.Warning }
        ]
      },
      low_confidence_scene: {
        id: 'low_confidence_scene',
        name: 'Low Confidence Scene',
        description: 'Error notification for low confidence',
        intensity: 'light',
        pattern: [
          { type: Haptics.NotificationFeedbackType.Error }
        ]
      },
      tutorial_step_complete: {
        id: 'tutorial_step_complete',
        name: 'Tutorial Step Complete',
        description: 'Success feedback for completed tutorial step',
        intensity: 'light',
        pattern: [
          { type: Haptics.NotificationFeedbackType.Success }
        ]
      },
      analysis_started: {
        id: 'analysis_started',
        name: 'Analysis Started',
        description: 'Light tap when analysis begins',
        intensity: 'light',
        pattern: [
          { type: Haptics.ImpactFeedbackStyle.Light }
        ]
      },
      analysis_completed: {
        id: 'analysis_completed',
        name: 'Analysis Completed',
        description: 'Success notification when analysis completes',
        intensity: 'medium',
        pattern: [
          { type: Haptics.NotificationFeedbackType.Success }
        ]
      }
    };

    return patterns[patternId] || null;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Public API methods
  public async triggerSuccess(): Promise<void> {
    if (this.settings.enabled && this.isSupported) {
      await this.playPattern('analysis_completed');
    }
  }

  public async triggerError(): Promise<void> {
    if (this.settings.enabled && this.isSupported) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }

  public async triggerWarning(): Promise<void> {
    if (this.settings.enabled && this.isSupported) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  }

  public async triggerTutorialStepComplete(): Promise<void> {
    if (this.settings.enabled && this.isSupported) {
      await this.playPattern('tutorial_step_complete');
    }
  }

  public async triggerAnalysisStart(): Promise<void> {
    if (this.settings.enabled && this.isSupported) {
      await this.playPattern('analysis_started');
    }
  }

  public async testPattern(patternId: string): Promise<void> {
    if (this.isSupported) {
      await this.playPattern(patternId);
    }
  }

  // Settings management
  public setEnabled(enabled: boolean): void {
    this.settings.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.settings.enabled && this.isSupported;
  }

  public setIntensity(intensity: 'light' | 'medium' | 'heavy'): void {
    this.settings.intensity = intensity;
  }

  public getIntensity(): 'light' | 'medium' | 'heavy' {
    return this.settings.intensity;
  }

  public setPersona(persona: AIPersona | null): void {
    this.currentPersona = persona;
  }

  public getCurrentPersona(): AIPersona | null {
    return this.currentPersona;
  }

  public setAnalysisTypeFeedback(type: AnalysisType, enabled: boolean): void {
    this.settings.analysisTypeFeedback[type] = enabled;
  }

  public getAnalysisTypeFeedback(type: AnalysisType): boolean {
    return this.settings.analysisTypeFeedback[type];
  }

  public setConfidenceThreshold(threshold: number): void {
    this.settings.confidenceThreshold = Math.max(0, Math.min(1, threshold));
  }

  public getConfidenceThreshold(): number {
    return this.settings.confidenceThreshold;
  }

  public setPersonaAdaptation(enabled: boolean): void {
    this.settings.personaAdaptation = enabled;
  }

  public isPersonaAdaptationEnabled(): boolean {
    return this.settings.personaAdaptation;
  }

  public getAvailablePatterns(): HapticPattern[] {
    return Object.keys(this.getHapticPattern('single_text_detected') ? {} : {}).map(id => this.getHapticPattern(id)!).filter(Boolean);
  }

  public getSettings(): HapticSettings {
    return { ...this.settings };
  }

  public updateSettings(newSettings: Partial<HapticSettings>): void {
    this.settings = { ...this.settings, ...newSettings };
  }

  public isSupported(): boolean {
    return this.isSupported;
  }
}

export default HapticFeedbackService;
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { AIPersona } from '../types/Persona';

interface TTSOptions {
  language?: string;
  pitch?: number;
  rate?: number;
  voice?: string;
  volume?: number;
}

interface VoiceProfile {
  id: string;
  name: string;
  language: string;
  quality: 'low' | 'normal' | 'high';
  gender?: 'male' | 'female' | 'neutral';
  isDefault?: boolean;
}

interface TTSQueueItem {
  id: string;
  text: string;
  options: TTSOptions;
  priority: 'low' | 'normal' | 'high';
  timestamp: Date;
  persona?: AIPersona;
}

class TextToSpeechService {
  private static instance: TextToSpeechService;
  private isInitialized = false;
  private availableVoices: VoiceProfile[] = [];
  private currentVoice: VoiceProfile | null = null;
  private speechQueue: TTSQueueItem[] = [];
  private isSpeaking = false;
  private isEnabled = true;
  private currentPersona: AIPersona | null = null;

  private constructor() {
    this.initializeService();
  }

  public static getInstance(): TextToSpeechService {
    if (!TextToSpeechService.instance) {
      TextToSpeechService.instance = new TextToSpeechService();
    }
    return TextToSpeechService.instance;
  }

  private async initializeService(): Promise<void> {
    try {
      // Get available voices
      const voices = await Speech.getAvailableVoicesAsync();
      this.availableVoices = voices.map((voice, index) => ({
        id: voice.identifier || `voice-${index}`,
        name: voice.name || `Voice ${index + 1}`,
        language: voice.language || 'en-US',
        quality: voice.quality || 'normal',
        gender: this.inferGender(voice.name || ''),
        isDefault: index === 0,
      }));

      // Set default voice
      if (this.availableVoices.length > 0) {
        this.currentVoice = this.availableVoices.find(v => v.isDefault) || this.availableVoices[0];
      }

      this.isInitialized = true;
      console.log('TTS Service initialized with', this.availableVoices.length, 'voices');
    } catch (error) {
      console.error('Failed to initialize TTS service:', error);
    }
  }

  private inferGender(voiceName: string): 'male' | 'female' | 'neutral' {
    const name = voiceName.toLowerCase();
    if (name.includes('female') || name.includes('woman') || name.includes('girl')) {
      return 'female';
    }
    if (name.includes('male') || name.includes('man') || name.includes('boy')) {
      return 'male';
    }
    return 'neutral';
  }

  public async speak(text: string, options: TTSOptions = {}, priority: 'low' | 'normal' | 'high' = 'normal'): Promise<void> {
    if (!this.isEnabled || !text.trim()) {
      return;
    }

    const queueItem: TTSQueueItem = {
      id: `tts-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: text.trim(),
      options: this.getPersonalizedOptions(options),
      priority,
      timestamp: new Date(),
      persona: this.currentPersona,
    };

    // Add to queue based on priority
    if (priority === 'high') {
      this.speechQueue.unshift(queueItem);
    } else {
      this.speechQueue.push(queueItem);
    }

    // Process queue if not already speaking
    if (!this.isSpeaking) {
      await this.processQueue();
    }
  }

  private getPersonalizedOptions(baseOptions: TTSOptions): TTSOptions {
    const options = { ...baseOptions };

    // Personalize based on current persona
    if (this.currentPersona) {
      // Ada's voice characteristics
      if (this.currentPersona.id === 'ada-v1') {
        options.pitch = options.pitch || 1.1; // Slightly higher pitch for friendly tone
        options.rate = options.rate || 0.9; // Slightly slower for nurturing feel
        options.language = options.language || 'en-US';
      }

      // Adjust based on personality traits
      const personality = this.currentPersona.personality;
      
      // Confidence affects rate and volume
      if (personality.confidence >= 8) {
        options.rate = (options.rate || 1.0) * 1.1; // More confident = slightly faster
        options.volume = Math.max(options.volume || 1.0, 0.8); // More confident = louder
      }

      // Friendliness affects pitch
      if (personality.friendliness >= 8) {
        options.pitch = (options.pitch || 1.0) * 1.05; // Friendlier = slightly higher pitch
      }

      // Formality affects rate
      if (personality.formality >= 7) {
        options.rate = (options.rate || 1.0) * 0.95; // More formal = slightly slower
      }
    }

    return options;
  }

  private async processQueue(): Promise<void> {
    if (this.speechQueue.length === 0 || this.isSpeaking) {
      return;
    }

    this.isSpeaking = true;

    try {
      while (this.speechQueue.length > 0) {
        const item = this.speechQueue.shift()!;
        await this.speakItem(item);
      }
    } catch (error) {
      console.error('Error processing TTS queue:', error);
    } finally {
      this.isSpeaking = false;
    }
  }

  private async speakItem(item: TTSQueueItem): Promise<void> {
    return new Promise((resolve, reject) => {
      const speechOptions: Speech.SpeechOptions = {
        language: item.options.language || this.currentVoice?.language || 'en-US',
        pitch: item.options.pitch || 1.0,
        rate: item.options.rate || 1.0,
        voice: item.options.voice || this.currentVoice?.id,
        volume: item.options.volume || 1.0,
        onStart: () => {
          console.log('TTS started for:', item.text.substring(0, 50) + '...');
        },
        onDone: () => {
          console.log('TTS completed for item:', item.id);
          resolve();
        },
        onStopped: () => {
          console.log('TTS stopped for item:', item.id);
          resolve();
        },
        onError: (error) => {
          console.error('TTS error for item:', item.id, error);
          reject(error);
        },
      };

      Speech.speak(item.text, speechOptions);
    });
  }

  public async stop(): Promise<void> {
    try {
      await Speech.stop();
      this.speechQueue = [];
      this.isSpeaking = false;
    } catch (error) {
      console.error('Error stopping TTS:', error);
    }
  }

  public async pause(): Promise<void> {
    try {
      if (Platform.OS === 'ios') {
        await Speech.pause();
      } else {
        // Android doesn't support pause, so we stop instead
        await this.stop();
      }
    } catch (error) {
      console.error('Error pausing TTS:', error);
    }
  }

  public async resume(): Promise<void> {
    try {
      if (Platform.OS === 'ios') {
        await Speech.resume();
      } else {
        // Android doesn't support resume, so we continue processing queue
        if (!this.isSpeaking && this.speechQueue.length > 0) {
          await this.processQueue();
        }
      }
    } catch (error) {
      console.error('Error resuming TTS:', error);
    }
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (!enabled) {
      this.stop();
    }
  }

  public isServiceEnabled(): boolean {
    return this.isEnabled;
  }

  public setPersona(persona: AIPersona | null): void {
    this.currentPersona = persona;
    
    // Select appropriate voice for persona
    if (persona && persona.id === 'ada-v1') {
      // Try to find a female voice for Ada
      const femaleVoice = this.availableVoices.find(v => 
        v.gender === 'female' && v.language.startsWith('en')
      );
      if (femaleVoice) {
        this.currentVoice = femaleVoice;
      }
    }
  }

  public getCurrentPersona(): AIPersona | null {
    return this.currentPersona;
  }

  public getAvailableVoices(): VoiceProfile[] {
    return [...this.availableVoices];
  }

  public setVoice(voiceId: string): boolean {
    const voice = this.availableVoices.find(v => v.id === voiceId);
    if (voice) {
      this.currentVoice = voice;
      return true;
    }
    return false;
  }

  public getCurrentVoice(): VoiceProfile | null {
    return this.currentVoice;
  }

  public getQueueLength(): number {
    return this.speechQueue.length;
  }

  public clearQueue(): void {
    this.speechQueue = [];
  }

  public async speakExperienceAIResult(analysisText: string, confidence: number): Promise<void> {
    if (!analysisText) return;

    let spokenText = '';
    
    // Add confidence information for low confidence results
    if (confidence < 0.7) {
      spokenText = "I'm not entirely sure, but ";
    } else if (confidence > 0.9) {
      spokenText = "I can see ";
    } else {
      spokenText = "It looks like ";
    }

    spokenText += analysisText;

    // Speak with high priority for real-time feedback
    await this.speak(spokenText, {}, 'high');
  }

  public async speakPersonaResponse(response: string, persona?: AIPersona): Promise<void> {
    if (persona) {
      const previousPersona = this.currentPersona;
      this.setPersona(persona);
      await this.speak(response, {}, 'normal');
      this.setPersona(previousPersona);
    } else {
      await this.speak(response, {}, 'normal');
    }
  }

  public async speakTutorialStep(stepText: string): Promise<void> {
    // Tutorial steps should be clear and well-paced
    const tutorialOptions: TTSOptions = {
      rate: 0.8, // Slower for better comprehension
      pitch: 1.0, // Normal pitch for clarity
      volume: 1.0, // Full volume for instructions
    };

    await this.speak(stepText, tutorialOptions, 'high');
  }

  public async testVoice(voiceId?: string, testText: string = "Hello, this is a voice test."): Promise<void> {
    const options: TTSOptions = {};
    if (voiceId) {
      options.voice = voiceId;
    }

    await this.speak(testText, options, 'high');
  }

  public getServiceStatus(): {
    isInitialized: boolean;
    isEnabled: boolean;
    isSpeaking: boolean;
    queueLength: number;
    currentVoice: VoiceProfile | null;
    currentPersona: AIPersona | null;
  } {
    return {
      isInitialized: this.isInitialized,
      isEnabled: this.isEnabled,
      isSpeaking: this.isSpeaking,
      queueLength: this.speechQueue.length,
      currentVoice: this.currentVoice,
      currentPersona: this.currentPersona,
    };
  }
}

export default TextToSpeechService;
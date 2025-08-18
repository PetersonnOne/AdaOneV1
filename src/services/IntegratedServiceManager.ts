import { EventEmitter } from 'events';
import { PersonaManager } from './PersonaManager';
import { ExperienceAIService } from './ExperienceAIService';
import { collaborationOptimizer } from './CollaborationOptimizer';
import { cameraProcessingOptimizer } from './CameraProcessingOptimizer';
import { privacyControlService } from './PrivacyControlService';
import { splashScreenManager } from './SplashScreenManager';
import { AIPersona } from '../types/Persona';
import { ExperienceAINiche, AnalysisResult } from '../types/ExperienceAI';

export interface IntegratedSession {
  id: string;
  userId: string;
  activePersona: AIPersona;
  currentMode: 'chat' | 'camera' | 'collaboration';
  startTime: Date;
  lastActivity: Date;
  context: {
    chatHistory: any[];
    cameraAnalyses: AnalysisResult[];
    sharedContent: any[];
    privacySettings: any;
  };
}

export class IntegratedServiceManager extends EventEmitter {
  private static instance: IntegratedServiceManager;
  private activeSessions: Map<string, IntegratedSession> = new Map();
  private personaManager: PersonaManager;
  private experienceAIService: ExperienceAIService;
  private isInitialized: boolean = false;

  private constructor() {
    super();
    this.personaManager = PersonaManager.getInstance();
    this.experienceAIService = ExperienceAIService.getInstance();
    this.setupEventListeners();
  }

  public static getInstance(): IntegratedServiceManager {
    if (!IntegratedServiceManager.instance) {
      IntegratedServiceManager.instance = new IntegratedServiceManager();
    }
    return IntegratedServiceManager.instance;
  }

  // Initialize all services and ensure they work together
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Initialize splash screen and check app status
      const initStatus = await splashScreenManager.initializeApp();
      const expiration = await splashScreenManager.checkAppExpiration();
      
      if (expiration.isExpired) {
        throw new Error('Application has expired');
      }

      // Ensure Ada persona is available and set as default
      const personas = await this.personaManager.getAvailablePersonas();
      const adaPersona = personas.find(p => p.id === 'ada-v1');
      
      if (!adaPersona) {
        throw new Error('Ada persona not found');
      }

      await this.personaManager.setActivePersona('ada-v1');

      // Initialize camera processing optimization
      const deviceCapabilities = cameraProcessingOptimizer.getDeviceCapabilities();
      console.log('Device capabilities:', deviceCapabilities);

      // Initialize collaboration optimization
      const networkCapabilities = collaborationOptimizer.getNetworkCapabilities();
      console.log('Network capabilities:', networkCapabilities);

      this.isInitialized = true;
      this.emit('initialized', {
        initStatus,
        expiration,
        adaPersona,
        deviceCapabilities,
        networkCapabilities
      });

    } catch (error) {
      console.error('Failed to initialize integrated services:', error);
      this.emit('initializationError', error);
      throw error;
    }
  }

  // Create a new integrated session
  public async createSession(userId: string): Promise<IntegratedSession> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const activePersona = await this.personaManager.getActivePersona();
    
    const session: IntegratedSession = {
      id: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      activePersona,
      currentMode: 'chat',
      startTime: new Date(),
      lastActivity: new Date(),
      context: {
        chatHistory: [],
        cameraAnalyses: [],
        sharedContent: [],
        privacySettings: await privacyControlService.getPrivacySettings(userId)
      }
    };

    this.activeSessions.set(session.id, session);
    this.emit('sessionCreated', session);

    return session;
  }

  // Switch between different modes while maintaining context
  public async switchMode(
    sessionId: string, 
    newMode: 'chat' | 'camera' | 'collaboration',
    context?: any
  ): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const previousMode = session.currentMode;
    session.currentMode = newMode;
    session.lastActivity = new Date();

    // Handle mode-specific transitions
    switch (newMode) {
      case 'camera':
        if (context?.niche) {
          // Start camera session with persona context
          await this.experienceAIService.startCameraSession(context.niche);
          
          // Track persona usage for camera mode
          await this.personaManager.trackPersonaUsage(
            session.activePersona.id, 
            'camera_mode_switch'
          );
        }
        break;

      case 'collaboration':
        // Optimize for collaboration
        await collaborationOptimizer.optimizePeerDiscovery();
        break;

      case 'chat':
        // Stop camera session if active
        if (this.experienceAIService.isSessionActive()) {
          await this.experienceAIService.stopCameraSession();
        }
        break;
    }

    this.emit('modeChanged', {
      sessionId,
      previousMode,
      newMode,
      session
    });
  }

  // Switch persona while maintaining session context
  public async switchPersona(sessionId: string, personaId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const previousPersona = session.activePersona;
    
    // Set new active persona
    await this.personaManager.setActivePersona(personaId);
    const newPersona = await this.personaManager.getActivePersona();
    
    session.activePersona = newPersona;
    session.lastActivity = new Date();

    // Track persona switch
    await this.personaManager.trackPersonaUsage(previousPersona.id, 'persona_switch_from');
    await this.personaManager.trackPersonaUsage(newPersona.id, 'persona_switch_to');

    this.emit('personaSwitched', {
      sessionId,
      previousPersona,
      newPersona,
      session
    });
  }

  // Process camera analysis with persona context
  public async processCameraAnalysis(
    sessionId: string, 
    imageUri: string
  ): Promise<AnalysisResult> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!this.experienceAIService.isSessionActive()) {
      throw new Error('No active camera session');
    }

    // Process frame with optimization
    const shouldProcess = cameraProcessingOptimizer.shouldProcessFrame();
    if (!shouldProcess) {
      throw new Error('Frame processing skipped for optimization');
    }

    const analysisResult = await this.experienceAIService.processFrame(imageUri);
    
    // Add to session context
    session.context.cameraAnalyses.push(analysisResult);
    session.lastActivity = new Date();

    // Track persona usage for camera analysis
    await this.personaManager.trackPersonaUsage(
      session.activePersona.id, 
      'camera_analysis'
    );

    this.emit('cameraAnalysisComplete', {
      sessionId,
      analysisResult,
      session
    });

    return analysisResult;
  }

  // Share content with collaboration optimization
  public async shareContent(
    sessionId: string, 
    content: any, 
    targetPeers: string[]
  ): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    // Check privacy settings
    const privacySettings = await privacyControlService.getPrivacySettings(session.userId);
    if (!privacySettings.shareWithThirdParties && targetPeers.length > 0) {
      throw new Error('Sharing with third parties is disabled');
    }

    // Optimize content sharing
    await collaborationOptimizer.optimizeContentSharing(content, targetPeers);
    
    // Add to session context
    session.context.sharedContent.push({
      content,
      targetPeers,
      timestamp: new Date(),
      personaId: session.activePersona.id
    });
    session.lastActivity = new Date();

    this.emit('contentShared', {
      sessionId,
      content,
      targetPeers,
      session
    });
  }

  // Get session analytics
  public async getSessionAnalytics(sessionId: string): Promise<any> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const personaAnalytics = await this.personaManager.getPersonaAnalytics(
      session.activePersona.id
    );
    
    const cameraMetrics = cameraProcessingOptimizer.getMetrics();
    const collaborationMetrics = collaborationOptimizer.getMetrics();

    return {
      sessionId,
      duration: Date.now() - session.startTime.getTime(),
      personaAnalytics,
      cameraMetrics,
      collaborationMetrics,
      context: {
        chatMessages: session.context.chatHistory.length,
        cameraAnalyses: session.context.cameraAnalyses.length,
        sharedContent: session.context.sharedContent.length
      }
    };
  }

  // Clean up session
  public async endSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      return;
    }

    // Stop any active camera session
    if (this.experienceAIService.isSessionActive()) {
      await this.experienceAIService.stopCameraSession();
    }

    // Get final analytics
    const analytics = await this.getSessionAnalytics(sessionId);

    // Remove session
    this.activeSessions.delete(sessionId);

    this.emit('sessionEnded', {
      sessionId,
      session,
      analytics
    });
  }

  // Set up event listeners for cross-service communication
  private setupEventListeners(): void {
    // Privacy control events
    privacyControlService.on('privacySettingsUpdated', (data) => {
      // Update session contexts with new privacy settings
      for (const session of this.activeSessions.values()) {
        if (session.userId === data.userId) {
          session.context.privacySettings = data.settings;
          this.emit('sessionPrivacyUpdated', { session, settings: data.settings });
        }
      }
    });

    // Camera processing events
    cameraProcessingOptimizer.on('processingIntensityChanged', (data) => {
      this.emit('cameraOptimizationChanged', data);
    });

    // Collaboration events
    collaborationOptimizer.on('transferProgress', (data) => {
      this.emit('collaborationProgress', data);
    });
  }

  // Get all active sessions
  public getActiveSessions(): IntegratedSession[] {
    return Array.from(this.activeSessions.values());
  }

  // Get session by ID
  public getSession(sessionId: string): IntegratedSession | undefined {
    return this.activeSessions.get(sessionId);
  }

  // Check if services are initialized
  public isServicesInitialized(): boolean {
    return this.isInitialized;
  }

  // Get overall system status
  public async getSystemStatus(): Promise<any> {
    const deviceCapabilities = cameraProcessingOptimizer.getDeviceCapabilities();
    const cameraMetrics = cameraProcessingOptimizer.getMetrics();
    const collaborationMetrics = collaborationOptimizer.getMetrics();
    const networkCapabilities = collaborationOptimizer.getNetworkCapabilities();
    
    const personas = await this.personaManager.getAvailablePersonas();
    const activePersona = await this.personaManager.getActivePersona();
    const usageStats = await this.personaManager.getUsageStatistics();

    return {
      isInitialized: this.isInitialized,
      activeSessions: this.activeSessions.size,
      deviceCapabilities,
      cameraMetrics,
      collaborationMetrics,
      networkCapabilities,
      personas: {
        total: personas.length,
        active: activePersona.id,
        usage: usageStats
      },
      timestamp: new Date().toISOString()
    };
  }
}

export const integratedServiceManager = IntegratedServiceManager.getInstance();
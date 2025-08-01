import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import {
  CollaborationSession,
  Participant,
  SessionPermissions,
  SharedContent,
  SharingStatistics,
} from '../types/Collaboration';
import { SessionConfig } from '../components/collaboration/SessionManager';

interface SessionData {
  sessions: CollaborationSession[];
  sessionHistory: CollaborationSession[];
  sharingStats: SharingStatistics;
}

class SessionManagementService {
  private static instance: SessionManagementService;
  private activeSessions: Map<string, CollaborationSession> = new Map();
  private sessionHistory: CollaborationSession[] = [];
  private sharingStats: SharingStatistics = {
    totalShares: 0,
    successfulShares: 0,
    failedShares: 0,
    averageTransferSpeed: 0,
    totalDataTransferred: 0,
    activeConnections: 0,
    popularContentTypes: [],
  };
  private currentUserId: string = '';
  private encryptionKey: string = 'session_management_key';
  private storageKey: string = 'session_management_data';

  private constructor() {
    this.loadSessionData();
  }

  public static getInstance(): SessionManagementService {
    if (!SessionManagementService.instance) {
      SessionManagementService.instance = new SessionManagementService();
    }
    return SessionManagementService.instance;
  }

  public setCurrentUser(userId: string): void {
    this.currentUserId = userId;
  }

  public getCurrentUser(): string {
    return this.currentUserId;
  }

  // Session Management
  public async createSession(config: SessionConfig): Promise<CollaborationSession> {
    const sessionId = this.generateSessionId();
    const now = new Date();

    const session: CollaborationSession = {
      id: sessionId,
      type: config.type,
      participants: [
        {
          id: this.currentUserId,
          name: 'Current User', // This would come from user profile
          role: config.type === 'teacher_student' ? 'teacher' : 'moderator',
          deviceId: await this.getDeviceId(),
          connectionStatus: 'connected',
          joinTime: now,
          permissions: {
            canShare: true,
            canReceive: true,
            canModerate: true,
            canViewAnalytics: true,
          },
        },
      ],
      startTime: now,
      status: 'active',
      sharedContent: [],
      permissions: config.permissions,
    };

    this.activeSessions.set(sessionId, session);
    await this.saveSessionData();

    return session;
  }

  public async joinSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (session.participants.length >= session.permissions.maxParticipants) {
      throw new Error('Session is full');
    }

    const existingParticipant = session.participants.find(p => p.id === this.currentUserId);
    if (existingParticipant) {
      // Reconnect existing participant
      existingParticipant.connectionStatus = 'connected';
    } else {
      // Add new participant
      const newParticipant: Participant = {
        id: this.currentUserId,
        name: 'Current User',
        role: 'peer',
        deviceId: await this.getDeviceId(),
        connectionStatus: 'connected',
        joinTime: new Date(),
        permissions: {
          canShare: session.permissions.canShareContent,
          canReceive: true,
          canModerate: false,
          canViewAnalytics: false,
        },
      };

      session.participants.push(newParticipant);
    }

    await this.saveSessionData();
  }

  public async endSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    // Check permissions
    if (!this.canUserEndSession(session, this.currentUserId)) {
      throw new Error('Insufficient permissions to end session');
    }

    session.status = 'ended';
    this.activeSessions.delete(sessionId);
    this.sessionHistory.push(session);

    await this.saveSessionData();
  }

  public async pauseSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!this.canUserModerateSession(session, this.currentUserId)) {
      throw new Error('Insufficient permissions to pause session');
    }

    session.status = 'paused';
    await this.saveSessionData();
  }

  public async resumeSession(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!this.canUserModerateSession(session, this.currentUserId)) {
      throw new Error('Insufficient permissions to resume session');
    }

    session.status = 'active';
    await this.saveSessionData();
  }

  public async removeParticipant(sessionId: string, participantId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!this.canUserModerateSession(session, this.currentUserId)) {
      throw new Error('Insufficient permissions to remove participant');
    }

    session.participants = session.participants.filter(p => p.id !== participantId);
    await this.saveSessionData();
  }

  public async updateSessionSettings(
    sessionId: string,
    settings: Partial<SessionConfig>
  ): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    if (!this.canUserModerateSession(session, this.currentUserId)) {
      throw new Error('Insufficient permissions to update session settings');
    }

    // Update session properties based on settings
    if (settings.permissions) {
      session.permissions = { ...session.permissions, ...settings.permissions };
    }

    await this.saveSessionData();
  }

  public async cleanupSessions(): Promise<void> {
    // Remove old ended sessions (older than 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    this.sessionHistory = this.sessionHistory.filter(
      session => session.startTime > thirtyDaysAgo
    );

    await this.saveSessionData();
  }

  // Content Sharing
  public async shareContent(sessionId: string, content: Omit<SharedContent, 'id' | 'sharedAt' | 'sharedBy'>): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const participant = session.participants.find(p => p.id === this.currentUserId);
    if (!participant?.permissions.canShare) {
      throw new Error('Insufficient permissions to share content');
    }

    const sharedContent: SharedContent = {
      ...content,
      id: this.generateContentId(),
      sharedAt: new Date(),
      sharedBy: this.currentUserId,
      syncStatus: 'synced',
    };

    session.sharedContent.push(sharedContent);
    this.updateSharingStats('share', true);
    await this.saveSessionData();
  }

  // Getters
  public getActiveSessions(): CollaborationSession[] {
    return Array.from(this.activeSessions.values());
  }

  public getSessionHistory(): CollaborationSession[] {
    return this.sessionHistory;
  }

  public getSharingStats(): SharingStatistics {
    return this.sharingStats;
  }

  public getSession(sessionId: string): CollaborationSession | undefined {
    return this.activeSessions.get(sessionId);
  }

  // Permission Checks
  private canUserModerateSession(session: CollaborationSession, userId: string): boolean {
    const participant = session.participants.find(p => p.id === userId);
    return participant?.permissions.canModerate || 
           participant?.role === 'teacher' || 
           participant?.role === 'moderator' ||
           session.permissions.canModerateSession;
  }

  private canUserEndSession(session: CollaborationSession, userId: string): boolean {
    const participant = session.participants.find(p => p.id === userId);
    return participant?.role === 'teacher' || 
           participant?.role === 'moderator' || 
           session.permissions.canEndSession;
  }

  // Utility Methods
  private generateSessionId(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  private generateContentId(): string {
    return 'content_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
  }

  private async getDeviceId(): Promise<string> {
    // This would typically get a unique device identifier
    return 'device_' + Math.random().toString(36).substring(2, 15);
  }

  private updateSharingStats(action: 'share' | 'transfer', success: boolean): void {
    if (action === 'share') {
      this.sharingStats.totalShares++;
      if (success) {
        this.sharingStats.successfulShares++;
      } else {
        this.sharingStats.failedShares++;
      }
    }

    this.sharingStats.activeConnections = this.getActiveSessions()
      .reduce((total, session) => total + session.participants.length, 0);
  }

  // Data Persistence
  private async loadSessionData(): Promise<void> {
    try {
      const encryptedData = await AsyncStorage.getItem(this.storageKey);
      if (encryptedData) {
        const decryptedData = CryptoJS.AES.decrypt(encryptedData, this.encryptionKey).toString(CryptoJS.enc.Utf8);
        const sessionData: SessionData = JSON.parse(decryptedData);

        // Restore active sessions
        sessionData.sessions.forEach(session => {
          // Convert date strings back to Date objects
          session.startTime = new Date(session.startTime);
          session.participants.forEach(p => {
            p.joinTime = new Date(p.joinTime);
          });
          session.sharedContent.forEach(c => {
            c.sharedAt = new Date(c.sharedAt);
          });

          this.activeSessions.set(session.id, session);
        });

        // Restore session history
        this.sessionHistory = sessionData.sessionHistory.map(session => ({
          ...session,
          startTime: new Date(session.startTime),
          participants: session.participants.map(p => ({
            ...p,
            joinTime: new Date(p.joinTime),
          })),
          sharedContent: session.sharedContent.map(c => ({
            ...c,
            sharedAt: new Date(c.sharedAt),
          })),
        }));

        // Restore sharing stats
        this.sharingStats = sessionData.sharingStats;
      }
    } catch (error) {
      console.error('Failed to load session data:', error);
      // Initialize with default values if loading fails
      this.activeSessions.clear();
      this.sessionHistory = [];
      this.sharingStats = {
        totalShares: 0,
        successfulShares: 0,
        failedShares: 0,
        averageTransferSpeed: 0,
        totalDataTransferred: 0,
        activeConnections: 0,
        popularContentTypes: [],
      };
    }
  }

  private async saveSessionData(): Promise<void> {
    try {
      const sessionData: SessionData = {
        sessions: Array.from(this.activeSessions.values()),
        sessionHistory: this.sessionHistory,
        sharingStats: this.sharingStats,
      };

      const encryptedData = CryptoJS.AES.encrypt(
        JSON.stringify(sessionData),
        this.encryptionKey
      ).toString();

      await AsyncStorage.setItem(this.storageKey, encryptedData);
    } catch (error) {
      console.error('Failed to save session data:', error);
      throw new Error('Failed to save session data');
    }
  }

  // Session Health Monitoring
  public getSessionHealth(sessionId: string): 'healthy' | 'warning' | 'critical' {
    const session = this.activeSessions.get(sessionId);
    if (!session) return 'critical';

    const connectedParticipants = session.participants.filter(p => p.connectionStatus === 'connected').length;
    const totalParticipants = session.participants.length;
    const connectionRatio = connectedParticipants / totalParticipants;

    if (connectionRatio >= 0.8) return 'healthy';
    if (connectionRatio >= 0.5) return 'warning';
    return 'critical';
  }

  // Session Analytics
  public getSessionAnalytics() {
    const allSessions = [...this.getActiveSessions(), ...this.sessionHistory];
    const sessionTypes = allSessions.reduce((acc, session) => {
      acc[session.type] = (acc[session.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalParticipants = allSessions.reduce((acc, session) => acc + session.participants.length, 0);
    
    const averageDuration = this.sessionHistory.length > 0 
      ? this.sessionHistory.reduce((acc, session) => {
          const duration = session.status === 'ended' 
            ? Date.now() - session.startTime.getTime()
            : 0;
          return acc + duration;
        }, 0) / this.sessionHistory.length / 1000 / 60 // Convert to minutes
      : 0;

    return {
      totalSessions: allSessions.length,
      activeSessions: this.getActiveSessions().length,
      averageSessionDuration: averageDuration,
      totalParticipants,
      popularSessionTypes: Object.entries(sessionTypes).map(([type, count]) => ({ type, count })),
    };
  }

  // Cleanup and Resource Management
  public async cleanup(): Promise<void> {
    // End all active sessions
    const activeSessions = Array.from(this.activeSessions.keys());
    for (const sessionId of activeSessions) {
      try {
        await this.endSession(sessionId);
      } catch (error) {
        console.error(`Failed to end session ${sessionId}:`, error);
      }
    }

    // Clear all data
    this.activeSessions.clear();
    this.sessionHistory = [];
    this.sharingStats = {
      totalShares: 0,
      successfulShares: 0,
      failedShares: 0,
      averageTransferSpeed: 0,
      totalDataTransferred: 0,
      activeConnections: 0,
      popularContentTypes: [],
    };

    await this.saveSessionData();
  }
}

export default SessionManagementService;
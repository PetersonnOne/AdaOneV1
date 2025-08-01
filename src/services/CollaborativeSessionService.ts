import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import {
  CollaborationSession,
  Participant,
  SharedContent,
  ContentType,
} from '../types/Collaboration';
import SessionManagementService from './SessionManagementService';
import P2PNetworkingService from './P2PNetworkingService';

interface SessionSyncMessage {
  type: 'participant_join' | 'participant_leave' | 'content_share' | 'session_update' | 'heartbeat' | 'reconnect';
  sessionId: string;
  senderId: string;
  timestamp: Date;
  data: any;
}

interface ParticipantStatus {
  id: string;
  lastSeen: Date;
  connectionQuality: 'excellent' | 'good' | 'poor' | 'disconnected';
  latency: number;
  isActive: boolean;
}

interface SessionSyncState {
  sessionId: string;
  version: number;
  lastSync: Date;
  participants: Map<string, ParticipantStatus>;
  pendingMessages: SessionSyncMessage[];
  conflictResolution: 'last_write_wins' | 'merge' | 'manual';
}

class CollaborativeSessionService extends EventEmitter {
  private static instance: CollaborativeSessionService;
  private sessionManagement: SessionManagementService;
  private p2pNetworking: P2PNetworkingService;
  private syncStates: Map<string, SessionSyncState> = new Map();
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectAttempts: Map<string, number> = new Map();
  private maxReconnectAttempts = 5;
  private heartbeatIntervalMs = 30000; // 30 seconds
  private syncTimeoutMs = 10000; // 10 seconds
  private encryptionKey = 'collaborative_session_key';

  private constructor() {
    super();
    this.sessionManagement = SessionManagementService.getInstance();
    this.p2pNetworking = P2PNetworkingService.getInstance();
    this.setupEventHandlers();
    this.startHeartbeat();
  }

  public static getInstance(): CollaborativeSessionService {
    if (!CollaborativeSessionService.instance) {
      CollaborativeSessionService.instance = new CollaborativeSessionService();
    }
    return CollaborativeSessionService.instance;
  }

  // Session Synchronization
  public async initializeSessionSync(sessionId: string): Promise<void> {
    const session = this.sessionManagement.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const syncState: SessionSyncState = {
      sessionId,
      version: 1,
      lastSync: new Date(),
      participants: new Map(),
      pendingMessages: [],
      conflictResolution: 'last_write_wins',
    };

    // Initialize participant statuses
    session.participants.forEach(participant => {
      syncState.participants.set(participant.id, {
        id: participant.id,
        lastSeen: new Date(),
        connectionQuality: 'excellent',
        latency: 0,
        isActive: participant.connectionStatus === 'connected',
      });
    });

    this.syncStates.set(sessionId, syncState);
    this.emit('sessionSyncInitialized', { sessionId, syncState });
  }

  public async synchronizeSession(sessionId: string): Promise<void> {
    const syncState = this.syncStates.get(sessionId);
    if (!syncState) {
      throw new Error('Session sync not initialized');
    }

    const session = this.sessionManagement.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    try {
      // Send sync request to all participants
      const syncMessage: SessionSyncMessage = {
        type: 'session_update',
        sessionId,
        senderId: this.sessionManagement.getCurrentUser(),
        timestamp: new Date(),
        data: {
          version: syncState.version,
          session: this.sanitizeSessionForSync(session),
        },
      };

      await this.broadcastToParticipants(sessionId, syncMessage);
      syncState.lastSync = new Date();
      syncState.version++;

      this.emit('sessionSynchronized', { sessionId, version: syncState.version });
    } catch (error) {
      console.error('Session synchronization failed:', error);
      this.emit('sessionSyncError', { sessionId, error });
      throw error;
    }
  }

  // Participant Tracking
  public async trackParticipantJoin(sessionId: string, participant: Participant): Promise<void> {
    const syncState = this.syncStates.get(sessionId);
    if (!syncState) {
      await this.initializeSessionSync(sessionId);
    }

    const participantStatus: ParticipantStatus = {
      id: participant.id,
      lastSeen: new Date(),
      connectionQuality: 'excellent',
      latency: 0,
      isActive: true,
    };

    syncState!.participants.set(participant.id, participantStatus);

    const joinMessage: SessionSyncMessage = {
      type: 'participant_join',
      sessionId,
      senderId: this.sessionManagement.getCurrentUser(),
      timestamp: new Date(),
      data: { participant },
    };

    await this.broadcastToParticipants(sessionId, joinMessage);
    this.emit('participantJoined', { sessionId, participant });
  }

  public async trackParticipantLeave(sessionId: string, participantId: string): Promise<void> {
    const syncState = this.syncStates.get(sessionId);
    if (!syncState) return;

    const participantStatus = syncState.participants.get(participantId);
    if (participantStatus) {
      participantStatus.isActive = false;
      participantStatus.lastSeen = new Date();
    }

    const leaveMessage: SessionSyncMessage = {
      type: 'participant_leave',
      sessionId,
      senderId: this.sessionManagement.getCurrentUser(),
      timestamp: new Date(),
      data: { participantId },
    };

    await this.broadcastToParticipants(sessionId, leaveMessage);
    this.emit('participantLeft', { sessionId, participantId });
  }

  public getParticipantStatus(sessionId: string, participantId: string): ParticipantStatus | undefined {
    const syncState = this.syncStates.get(sessionId);
    return syncState?.participants.get(participantId);
  }

  public getAllParticipantStatuses(sessionId: string): ParticipantStatus[] {
    const syncState = this.syncStates.get(sessionId);
    return syncState ? Array.from(syncState.participants.values()) : [];
  }

  // Session Ownership and Permissions
  public async transferSessionOwnership(sessionId: string, newOwnerId: string): Promise<void> {
    const session = this.sessionManagement.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const currentUserId = this.sessionManagement.getCurrentUser();
    const currentOwner = session.participants.find(p => p.role === 'teacher' || p.role === 'moderator');
    
    if (!currentOwner || currentOwner.id !== currentUserId) {
      throw new Error('Insufficient permissions to transfer ownership');
    }

    const newOwner = session.participants.find(p => p.id === newOwnerId);
    if (!newOwner) {
      throw new Error('New owner not found in session');
    }

    // Update roles
    currentOwner.role = 'peer';
    currentOwner.permissions.canModerate = false;
    
    newOwner.role = 'moderator';
    newOwner.permissions.canModerate = true;

    await this.synchronizeSession(sessionId);
    this.emit('ownershipTransferred', { sessionId, oldOwnerId: currentUserId, newOwnerId });
  }

  public async updateParticipantPermissions(
    sessionId: string,
    participantId: string,
    permissions: Partial<Participant['permissions']>
  ): Promise<void> {
    const session = this.sessionManagement.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    const currentUserId = this.sessionManagement.getCurrentUser();
    const currentUser = session.participants.find(p => p.id === currentUserId);
    
    if (!currentUser?.permissions.canModerate) {
      throw new Error('Insufficient permissions to update participant permissions');
    }

    const participant = session.participants.find(p => p.id === participantId);
    if (!participant) {
      throw new Error('Participant not found');
    }

    participant.permissions = { ...participant.permissions, ...permissions };
    await this.synchronizeSession(sessionId);
    this.emit('participantPermissionsUpdated', { sessionId, participantId, permissions });
  }

  // Automatic Reconnection
  public async attemptReconnection(sessionId: string): Promise<boolean> {
    const attempts = this.reconnectAttempts.get(sessionId) || 0;
    
    if (attempts >= this.maxReconnectAttempts) {
      this.emit('reconnectionFailed', { sessionId, attempts });
      return false;
    }

    try {
      this.reconnectAttempts.set(sessionId, attempts + 1);
      
      // Try to rejoin the session
      await this.sessionManagement.joinSession(sessionId);
      await this.initializeSessionSync(sessionId);
      
      // Send reconnect message
      const reconnectMessage: SessionSyncMessage = {
        type: 'reconnect',
        sessionId,
        senderId: this.sessionManagement.getCurrentUser(),
        timestamp: new Date(),
        data: { attempts: attempts + 1 },
      };

      await this.broadcastToParticipants(sessionId, reconnectMessage);
      
      this.reconnectAttempts.delete(sessionId);
      this.emit('reconnectionSuccessful', { sessionId, attempts: attempts + 1 });
      return true;
    } catch (error) {
      console.error(`Reconnection attempt ${attempts + 1} failed:`, error);
      
      if (attempts + 1 >= this.maxReconnectAttempts) {
        this.reconnectAttempts.delete(sessionId);
        this.emit('reconnectionFailed', { sessionId, attempts: attempts + 1 });
        return false;
      }
      
      // Schedule next reconnection attempt with exponential backoff
      const delay = Math.min(1000 * Math.pow(2, attempts), 30000);
      setTimeout(() => this.attemptReconnection(sessionId), delay);
      return false;
    }
  }

  // Session Performance Monitoring
  public getSessionPerformanceMetrics(sessionId: string) {
    const syncState = this.syncStates.get(sessionId);
    if (!syncState) return null;

    const participants = Array.from(syncState.participants.values());
    const activeParticipants = participants.filter(p => p.isActive);
    const averageLatency = participants.reduce((sum, p) => sum + p.latency, 0) / participants.length;
    
    const connectionQualityDistribution = participants.reduce((acc, p) => {
      acc[p.connectionQuality] = (acc[p.connectionQuality] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      sessionId,
      version: syncState.version,
      lastSync: syncState.lastSync,
      totalParticipants: participants.length,
      activeParticipants: activeParticipants.length,
      averageLatency,
      connectionQualityDistribution,
      pendingMessages: syncState.pendingMessages.length,
      syncHealth: this.calculateSyncHealth(syncState),
    };
  }

  private calculateSyncHealth(syncState: SessionSyncState): 'healthy' | 'warning' | 'critical' {
    const participants = Array.from(syncState.participants.values());
    const activeRatio = participants.filter(p => p.isActive).length / participants.length;
    const averageLatency = participants.reduce((sum, p) => sum + p.latency, 0) / participants.length;
    const timeSinceLastSync = Date.now() - syncState.lastSync.getTime();

    if (activeRatio >= 0.8 && averageLatency < 1000 && timeSinceLastSync < 60000) {
      return 'healthy';
    } else if (activeRatio >= 0.5 && averageLatency < 3000 && timeSinceLastSync < 180000) {
      return 'warning';
    } else {
      return 'critical';
    }
  }

  // Content Synchronization
  public async syncSharedContent(sessionId: string, content: SharedContent): Promise<void> {
    const contentMessage: SessionSyncMessage = {
      type: 'content_share',
      sessionId,
      senderId: this.sessionManagement.getCurrentUser(),
      timestamp: new Date(),
      data: { content },
    };

    await this.broadcastToParticipants(sessionId, contentMessage);
    this.emit('contentSynchronized', { sessionId, content });
  }

  // Message Broadcasting
  private async broadcastToParticipants(sessionId: string, message: SessionSyncMessage): Promise<void> {
    const session = this.sessionManagement.getSession(sessionId);
    if (!session) return;

    const currentUserId = this.sessionManagement.getCurrentUser();
    const otherParticipants = session.participants.filter(p => p.id !== currentUserId);

    const encryptedMessage = this.encryptMessage(message);
    
    const broadcastPromises = otherParticipants.map(async (participant) => {
      try {
        await this.p2pNetworking.sendMessage(participant.deviceId, encryptedMessage);
        this.updateParticipantLatency(sessionId, participant.id, Date.now());
      } catch (error) {
        console.error(`Failed to send message to participant ${participant.id}:`, error);
        this.handleParticipantConnectionError(sessionId, participant.id);
      }
    });

    await Promise.allSettled(broadcastPromises);
  }

  // Event Handlers
  private setupEventHandlers(): void {
    this.p2pNetworking.on('messageReceived', this.handleIncomingMessage.bind(this));
    this.p2pNetworking.on('deviceDisconnected', this.handleDeviceDisconnected.bind(this));
    this.p2pNetworking.on('connectionError', this.handleConnectionError.bind(this));
  }

  private async handleIncomingMessage(data: { deviceId: string; message: any }): Promise<void> {
    try {
      const decryptedMessage = this.decryptMessage(data.message);
      const message: SessionSyncMessage = JSON.parse(decryptedMessage);

      const syncState = this.syncStates.get(message.sessionId);
      if (!syncState) return;

      switch (message.type) {
        case 'participant_join':
          await this.handleParticipantJoinMessage(message);
          break;
        case 'participant_leave':
          await this.handleParticipantLeaveMessage(message);
          break;
        case 'content_share':
          await this.handleContentShareMessage(message);
          break;
        case 'session_update':
          await this.handleSessionUpdateMessage(message);
          break;
        case 'heartbeat':
          await this.handleHeartbeatMessage(message);
          break;
        case 'reconnect':
          await this.handleReconnectMessage(message);
          break;
      }
    } catch (error) {
      console.error('Failed to handle incoming message:', error);
    }
  }

  private async handleParticipantJoinMessage(message: SessionSyncMessage): Promise<void> {
    const { participant } = message.data;
    const syncState = this.syncStates.get(message.sessionId);
    
    if (syncState) {
      syncState.participants.set(participant.id, {
        id: participant.id,
        lastSeen: new Date(),
        connectionQuality: 'excellent',
        latency: 0,
        isActive: true,
      });
    }

    this.emit('participantJoined', { sessionId: message.sessionId, participant });
  }

  private async handleParticipantLeaveMessage(message: SessionSyncMessage): Promise<void> {
    const { participantId } = message.data;
    const syncState = this.syncStates.get(message.sessionId);
    
    if (syncState) {
      const participantStatus = syncState.participants.get(participantId);
      if (participantStatus) {
        participantStatus.isActive = false;
        participantStatus.lastSeen = new Date();
      }
    }

    this.emit('participantLeft', { sessionId: message.sessionId, participantId });
  }

  private async handleContentShareMessage(message: SessionSyncMessage): Promise<void> {
    const { content } = message.data;
    this.emit('contentReceived', { sessionId: message.sessionId, content });
  }

  private async handleSessionUpdateMessage(message: SessionSyncMessage): Promise<void> {
    const { version, session } = message.data;
    const syncState = this.syncStates.get(message.sessionId);
    
    if (syncState && version > syncState.version) {
      syncState.version = version;
      syncState.lastSync = new Date();
      this.emit('sessionUpdated', { sessionId: message.sessionId, session, version });
    }
  }

  private async handleHeartbeatMessage(message: SessionSyncMessage): Promise<void> {
    const syncState = this.syncStates.get(message.sessionId);
    if (syncState) {
      const participantStatus = syncState.participants.get(message.senderId);
      if (participantStatus) {
        participantStatus.lastSeen = new Date();
        participantStatus.isActive = true;
      }
    }
  }

  private async handleReconnectMessage(message: SessionSyncMessage): Promise<void> {
    const { attempts } = message.data;
    this.emit('participantReconnected', { 
      sessionId: message.sessionId, 
      participantId: message.senderId, 
      attempts 
    });
  }

  private handleDeviceDisconnected(deviceId: string): void {
    // Find sessions with this device and mark participant as disconnected
    this.syncStates.forEach((syncState, sessionId) => {
      syncState.participants.forEach((participant, participantId) => {
        if (participant.id === deviceId) {
          participant.isActive = false;
          participant.connectionQuality = 'disconnected';
          this.emit('participantDisconnected', { sessionId, participantId });
        }
      });
    });
  }

  private handleConnectionError(error: any): void {
    console.error('P2P connection error:', error);
    this.emit('connectionError', error);
  }

  private handleParticipantConnectionError(sessionId: string, participantId: string): void {
    const syncState = this.syncStates.get(sessionId);
    if (syncState) {
      const participant = syncState.participants.get(participantId);
      if (participant) {
        participant.connectionQuality = 'poor';
        this.emit('participantConnectionDegraded', { sessionId, participantId });
      }
    }
  }

  private updateParticipantLatency(sessionId: string, participantId: string, sendTime: number): void {
    const syncState = this.syncStates.get(sessionId);
    if (syncState) {
      const participant = syncState.participants.get(participantId);
      if (participant) {
        participant.latency = Date.now() - sendTime;
        participant.lastSeen = new Date();
        
        // Update connection quality based on latency
        if (participant.latency < 500) {
          participant.connectionQuality = 'excellent';
        } else if (participant.latency < 1500) {
          participant.connectionQuality = 'good';
        } else {
          participant.connectionQuality = 'poor';
        }
      }
    }
  }

  // Heartbeat System
  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeats();
    }, this.heartbeatIntervalMs);
  }

  private async sendHeartbeats(): Promise<void> {
    const heartbeatPromises = Array.from(this.syncStates.keys()).map(async (sessionId) => {
      const heartbeatMessage: SessionSyncMessage = {
        type: 'heartbeat',
        sessionId,
        senderId: this.sessionManagement.getCurrentUser(),
        timestamp: new Date(),
        data: {},
      };

      try {
        await this.broadcastToParticipants(sessionId, heartbeatMessage);
      } catch (error) {
        console.error(`Failed to send heartbeat for session ${sessionId}:`, error);
      }
    });

    await Promise.allSettled(heartbeatPromises);
  }

  // Encryption/Decryption
  private encryptMessage(message: SessionSyncMessage): string {
    return CryptoJS.AES.encrypt(JSON.stringify(message), this.encryptionKey).toString();
  }

  private decryptMessage(encryptedMessage: string): string {
    return CryptoJS.AES.decrypt(encryptedMessage, this.encryptionKey).toString(CryptoJS.enc.Utf8);
  }

  // Utility Methods
  private sanitizeSessionForSync(session: CollaborationSession): Partial<CollaborationSession> {
    // Remove sensitive data before syncing
    return {
      id: session.id,
      type: session.type,
      status: session.status,
      participants: session.participants.map(p => ({
        ...p,
        // Remove sensitive participant data if needed
      })),
      sharedContent: session.sharedContent,
      permissions: session.permissions,
    };
  }

  // Cleanup
  public async cleanup(): Promise<void> {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }

    this.syncStates.clear();
    this.reconnectAttempts.clear();
    this.removeAllListeners();
  }

  public async cleanupSession(sessionId: string): Promise<void> {
    this.syncStates.delete(sessionId);
    this.reconnectAttempts.delete(sessionId);
    this.emit('sessionCleanedUp', { sessionId });
  }
}

export default CollaborativeSessionService;
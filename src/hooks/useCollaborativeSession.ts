import { useState, useEffect, useCallback, useRef } from 'react';
import CollaborativeSessionService from '../services/CollaborativeSessionService';
import SessionManagementService from '../services/SessionManagementService';
import {
  CollaborationSession,
  Participant,
  SharedContent,
} from '../types/Collaboration';

interface ParticipantStatus {
  id: string;
  lastSeen: Date;
  connectionQuality: 'excellent' | 'good' | 'poor' | 'disconnected';
  latency: number;
  isActive: boolean;
}

interface SessionPerformanceMetrics {
  sessionId: string;
  version: number;
  lastSync: Date;
  totalParticipants: number;
  activeParticipants: number;
  averageLatency: number;
  connectionQualityDistribution: Record<string, number>;
  pendingMessages: number;
  syncHealth: 'healthy' | 'warning' | 'critical';
}

interface UseCollaborativeSessionOptions {
  sessionId: string;
  autoReconnect?: boolean;
  heartbeatInterval?: number;
  maxReconnectAttempts?: number;
}

interface UseCollaborativeSessionReturn {
  // Session state
  session: CollaborationSession | null;
  isConnected: boolean;
  isReconnecting: boolean;
  syncHealth: 'healthy' | 'warning' | 'critical';
  
  // Participant management
  participants: Participant[];
  participantStatuses: ParticipantStatus[];
  activeParticipantCount: number;
  
  // Performance metrics
  performanceMetrics: SessionPerformanceMetrics | null;
  
  // Actions
  initializeSync: () => Promise<void>;
  synchronizeSession: () => Promise<void>;
  shareContent: (content: Omit<SharedContent, 'id' | 'sharedAt' | 'sharedBy' | 'syncStatus'>) => Promise<void>;
  transferOwnership: (newOwnerId: string) => Promise<void>;
  updateParticipantPermissions: (participantId: string, permissions: Partial<Participant['permissions']>) => Promise<void>;
  reconnect: () => Promise<boolean>;
  
  // Event handlers
  onParticipantJoined: (callback: (data: { sessionId: string; participant: Participant }) => void) => void;
  onParticipantLeft: (callback: (data: { sessionId: string; participantId: string }) => void) => void;
  onContentReceived: (callback: (data: { sessionId: string; content: SharedContent }) => void) => void;
  onSessionUpdated: (callback: (data: { sessionId: string; session: Partial<CollaborationSession>; version: number }) => void) => void;
  onConnectionError: (callback: (error: any) => void) => void;
  
  // Error state
  error: string | null;
  clearError: () => void;
}

export const useCollaborativeSession = (
  options: UseCollaborativeSessionOptions
): UseCollaborativeSessionReturn => {
  const { sessionId, autoReconnect = true, maxReconnectAttempts = 5 } = options;
  
  // Services
  const collaborativeService = useRef(CollaborativeSessionService.getInstance());
  const sessionService = useRef(SessionManagementService.getInstance());
  
  // State
  const [session, setSession] = useState<CollaborationSession | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [syncHealth, setSyncHealth] = useState<'healthy' | 'warning' | 'critical'>('healthy');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [participantStatuses, setParticipantStatuses] = useState<ParticipantStatus[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<SessionPerformanceMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Event callbacks
  const eventCallbacks = useRef<{
    onParticipantJoined?: (data: { sessionId: string; participant: Participant }) => void;
    onParticipantLeft?: (data: { sessionId: string; participantId: string }) => void;
    onContentReceived?: (data: { sessionId: string; content: SharedContent }) => void;
    onSessionUpdated?: (data: { sessionId: string; session: Partial<CollaborationSession>; version: number }) => void;
    onConnectionError?: (error: any) => void;
  }>({});
  
  // Reconnection state
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);

  const updateMetrics = useCallback(() => {
    const metrics = collaborativeService.current.getSessionPerformanceMetrics(sessionId);
    if (metrics) {
      setPerformanceMetrics(metrics);
      setSyncHealth(metrics.syncHealth);
      
      const statuses = collaborativeService.current.getAllParticipantStatuses(sessionId);
      setParticipantStatuses(statuses);
    }
  }, [sessionId]);

  const attemptReconnection = useCallback(async () => {
    if (isReconnecting || reconnectAttempts.current >= maxReconnectAttempts) {
      return;
    }

    setIsReconnecting(true);
    reconnectAttempts.current++;

    try {
      const success = await collaborativeService.current.attemptReconnection(sessionId);
      if (success) {
        setIsConnected(true);
        setIsReconnecting(false);
        setError(null);
        reconnectAttempts.current = 0;
      } else {
        const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current - 1), 30000);
        reconnectTimer.current = setTimeout(attemptReconnection, delay);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reconnection failed');
      setIsReconnecting(false);
    }
  }, [sessionId, isReconnecting, maxReconnectAttempts]);

  // Actions
  const initializeSync = useCallback(async () => {
    try {
      await collaborativeService.current.initializeSessionSync(sessionId);
      setIsConnected(true);
      setError(null);
      updateMetrics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initialize sync');
    }
  }, [sessionId, updateMetrics]);

  const synchronizeSession = useCallback(async () => {
    try {
      await collaborativeService.current.synchronizeSession(sessionId);
      updateMetrics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to synchronize session');
    }
  }, [sessionId, updateMetrics]);

  const shareContent = useCallback(async (content: Omit<SharedContent, 'id' | 'sharedAt' | 'sharedBy' | 'syncStatus'>) => {
    try {
      const fullContent: SharedContent = {
        ...content,
        id: `content_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        sharedAt: new Date(),
        sharedBy: sessionService.current.getCurrentUser(),
        syncStatus: 'synced',
      };
      
      await collaborativeService.current.syncSharedContent(sessionId, fullContent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to share content');
    }
  }, [sessionId]);

  const transferOwnership = useCallback(async (newOwnerId: string) => {
    try {
      await collaborativeService.current.transferSessionOwnership(sessionId, newOwnerId);
      updateMetrics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to transfer ownership');
    }
  }, [sessionId, updateMetrics]);

  const updateParticipantPermissions = useCallback(async (
    participantId: string, 
    permissions: Partial<Participant['permissions']>
  ) => {
    try {
      await collaborativeService.current.updateParticipantPermissions(sessionId, participantId, permissions);
      updateMetrics();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update permissions');
    }
  }, [sessionId, updateMetrics]);

  const reconnect = useCallback(async (): Promise<boolean> => {
    try {
      const success = await collaborativeService.current.attemptReconnection(sessionId);
      if (success) {
        setIsConnected(true);
        setError(null);
        updateMetrics();
      }
      return success;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reconnection failed');
      return false;
    }
  }, [sessionId, updateMetrics]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Event handler setters
  const onParticipantJoined = useCallback((callback: (data: { sessionId: string; participant: Participant }) => void) => {
    eventCallbacks.current.onParticipantJoined = callback;
  }, []);

  const onParticipantLeft = useCallback((callback: (data: { sessionId: string; participantId: string }) => void) => {
    eventCallbacks.current.onParticipantLeft = callback;
  }, []);

  const onContentReceived = useCallback((callback: (data: { sessionId: string; content: SharedContent }) => void) => {
    eventCallbacks.current.onContentReceived = callback;
  }, []);

  const onSessionUpdated = useCallback((callback: (data: { sessionId: string; session: Partial<CollaborationSession>; version: number }) => void) => {
    eventCallbacks.current.onSessionUpdated = callback;
  }, []);

  const onConnectionError = useCallback((callback: (error: any) => void) => {
    eventCallbacks.current.onConnectionError = callback;
  }, []);

  // Computed values
  const activeParticipantCount = participantStatuses.filter(p => p.isActive).length;

  return {
    // Session state
    session,
    isConnected,
    isReconnecting,
    syncHealth,
    
    // Participant management
    participants,
    participantStatuses,
    activeParticipantCount,
    
    // Performance metrics
    performanceMetrics,
    
    // Actions
    initializeSync,
    synchronizeSession,
    shareContent,
    transferOwnership,
    updateParticipantPermissions,
    reconnect,
    
    // Event handlers
    onParticipantJoined,
    onParticipantLeft,
    onContentReceived,
    onSessionUpdated,
    onConnectionError,
    
    // Error state
    error,
    clearError,
  };
};

export default useCollaborativeSession;
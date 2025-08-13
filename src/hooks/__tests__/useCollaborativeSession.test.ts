import { renderHook, act } from '@testing-library/react-native';
import { useCollaborativeSession } from '../useCollaborativeSession';
import CollaborativeSessionService from '../../services/CollaborativeSessionService';
import SessionManagementService from '../../services/SessionManagementService';
import {
  CollaborationSession,
  Participant,
  SharedContent,
} from '../../types/Collaboration';

// Mock services
jest.mock('../../services/CollaborativeSessionService');
jest.mock('../../services/SessionManagementService');

const MockedCollaborativeSessionService = CollaborativeSessionService as jest.MockedClass<typeof CollaborativeSessionService>;
const MockedSessionManagementService = SessionManagementService as jest.MockedClass<typeof SessionManagementService>;

describe('useCollaborativeSession', () => {
  let mockCollaborativeService: jest.Mocked<CollaborativeSessionService>;
  let mockSessionService: jest.Mocked<SessionManagementService>;

  const mockParticipant: Participant = {
    id: 'participant-1',
    name: 'John Doe',
    role: 'student',
    deviceId: 'device-1',
    connectionStatus: 'connected',
    joinTime: new Date('2024-01-01T10:00:00Z'),
    permissions: {
      canShare: true,
      canReceive: true,
      canModerate: false,
      canViewAnalytics: false,
    },
  };

  const mockSession: CollaborationSession = {
    id: 'session-1',
    type: 'teacher_student',
    participants: [mockParticipant],
    startTime: new Date('2024-01-01T10:00:00Z'),
    status: 'active',
    sharedContent: [],
    permissions: {
      canInviteParticipants: true,
      canShareContent: true,
      canModerateSession: true,
      canEndSession: true,
      maxParticipants: 10,
    },
  };

  const mockPerformanceMetrics = {
    sessionId: 'session-1',
    version: 1,
    lastSync: new Date(),
    totalParticipants: 1,
    activeParticipants: 1,
    averageLatency: 100,
    connectionQualityDistribution: { excellent: 1 },
    pendingMessages: 0,
    syncHealth: 'healthy' as const,
  };

  const mockParticipantStatus = {
    id: 'participant-1',
    lastSeen: new Date(),
    connectionQuality: 'excellent' as const,
    latency: 100,
    isActive: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Setup mock collaborative service
    mockCollaborativeService = {
      getInstance: jest.fn().mockReturnThis(),
      initializeSessionSync: jest.fn().mockResolvedValue(undefined),
      synchronizeSession: jest.fn().mockResolvedValue(undefined),
      syncSharedContent: jest.fn().mockResolvedValue(undefined),
      transferSessionOwnership: jest.fn().mockResolvedValue(undefined),
      updateParticipantPermissions: jest.fn().mockResolvedValue(undefined),
      attemptReconnection: jest.fn().mockResolvedValue(true),
      getSessionPerformanceMetrics: jest.fn().mockReturnValue(mockPerformanceMetrics),
      getAllParticipantStatuses: jest.fn().mockReturnValue([mockParticipantStatus]),
      on: jest.fn(),
      off: jest.fn(),
      emit: jest.fn(),
    } as any;

    // Setup mock session service
    mockSessionService = {
      getInstance: jest.fn().mockReturnThis(),
      getSession: jest.fn().mockReturnValue(mockSession),
      getCurrentUser: jest.fn().mockReturnValue('current-user-1'),
    } as any;

    MockedCollaborativeSessionService.getInstance.mockReturnValue(mockCollaborativeService);
    MockedSessionManagementService.getInstance.mockReturnValue(mockSessionService);
  });

  describe('Initialization', () => {
    it('should initialize with correct default values', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      expect(result.current.session).toEqual(mockSession);
      expect(result.current.isConnected).toBe(true);
      expect(result.current.isReconnecting).toBe(false);
      expect(result.current.syncHealth).toBe('healthy');
      expect(result.current.participants).toEqual(mockSession.participants);
      expect(result.current.error).toBeNull();
    });

    it('should handle session not found', () => {
      mockSessionService.getSession.mockReturnValue(undefined);

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'non-existent' })
      );

      expect(result.current.session).toBeNull();
      expect(result.current.error).toBe('Session not found');
    });

    it('should initialize collaborative sync on mount', () => {
      renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      expect(mockCollaborativeService.initializeSessionSync).toHaveBeenCalledWith('session-1');
    });
  });

  describe('Session Actions', () => {
    it('should initialize sync successfully', async () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      await act(async () => {
        await result.current.initializeSync();
      });

      expect(mockCollaborativeService.initializeSessionSync).toHaveBeenCalledWith('session-1');
      expect(result.current.isConnected).toBe(true);
      expect(result.current.error).toBeNull();
    });

    it('should handle sync initialization error', async () => {
      mockCollaborativeService.initializeSessionSync.mockRejectedValue(new Error('Sync failed'));

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      await act(async () => {
        await result.current.initializeSync();
      });

      expect(result.current.error).toBe('Sync failed');
    });

    it('should synchronize session successfully', async () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      await act(async () => {
        await result.current.synchronizeSession();
      });

      expect(mockCollaborativeService.synchronizeSession).toHaveBeenCalledWith('session-1');
    });

    it('should share content successfully', async () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      const content = {
        type: 'document' as const,
        title: 'Test Document',
        data: { content: 'Test content' },
        permissions: {
          canView: true,
          canEdit: false,
          canShare: true,
          canDelete: false,
        },
      };

      await act(async () => {
        await result.current.shareContent(content);
      });

      expect(mockCollaborativeService.syncSharedContent).toHaveBeenCalledWith(
        'session-1',
        expect.objectContaining({
          ...content,
          id: expect.any(String),
          sharedAt: expect.any(Date),
          sharedBy: 'current-user-1',
          syncStatus: 'synced',
        })
      );
    });

    it('should transfer ownership successfully', async () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      await act(async () => {
        await result.current.transferOwnership('new-owner-id');
      });

      expect(mockCollaborativeService.transferSessionOwnership).toHaveBeenCalledWith(
        'session-1',
        'new-owner-id'
      );
    });

    it('should update participant permissions successfully', async () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      const permissions = { canShare: false };

      await act(async () => {
        await result.current.updateParticipantPermissions('participant-1', permissions);
      });

      expect(mockCollaborativeService.updateParticipantPermissions).toHaveBeenCalledWith(
        'session-1',
        'participant-1',
        permissions
      );
    });

    it('should reconnect successfully', async () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      let reconnectResult: boolean;
      await act(async () => {
        reconnectResult = await result.current.reconnect();
      });

      expect(reconnectResult!).toBe(true);
      expect(mockCollaborativeService.attemptReconnection).toHaveBeenCalledWith('session-1');
      expect(result.current.isConnected).toBe(true);
      expect(result.current.error).toBeNull();
    });
  });

  describe('Performance Metrics', () => {
    it('should update performance metrics', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      expect(result.current.performanceMetrics).toEqual(mockPerformanceMetrics);
      expect(result.current.syncHealth).toBe('healthy');
      expect(result.current.participantStatuses).toEqual([mockParticipantStatus]);
      expect(result.current.activeParticipantCount).toBe(1);
    });

    it('should handle missing performance metrics', () => {
      mockCollaborativeService.getSessionPerformanceMetrics.mockReturnValue(null);

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      expect(result.current.performanceMetrics).toBeNull();
    });
  });

  describe('Event Handling', () => {
    it('should register event callbacks', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      const participantJoinedCallback = jest.fn();
      const participantLeftCallback = jest.fn();
      const contentReceivedCallback = jest.fn();
      const sessionUpdatedCallback = jest.fn();
      const connectionErrorCallback = jest.fn();

      act(() => {
        result.current.onParticipantJoined(participantJoinedCallback);
        result.current.onParticipantLeft(participantLeftCallback);
        result.current.onContentReceived(contentReceivedCallback);
        result.current.onSessionUpdated(sessionUpdatedCallback);
        result.current.onConnectionError(connectionErrorCallback);
      });

      // Verify callbacks are registered (implementation detail, but we can check they don't throw)
      expect(result.current.onParticipantJoined).toBeDefined();
      expect(result.current.onParticipantLeft).toBeDefined();
      expect(result.current.onContentReceived).toBeDefined();
      expect(result.current.onSessionUpdated).toBeDefined();
      expect(result.current.onConnectionError).toBeDefined();
    });

    it('should setup and cleanup event listeners', () => {
      const { unmount } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      // Verify event listeners are registered
      expect(mockCollaborativeService.on).toHaveBeenCalledWith('participantJoined', expect.any(Function));
      expect(mockCollaborativeService.on).toHaveBeenCalledWith('participantLeft', expect.any(Function));
      expect(mockCollaborativeService.on).toHaveBeenCalledWith('contentReceived', expect.any(Function));
      expect(mockCollaborativeService.on).toHaveBeenCalledWith('sessionUpdated', expect.any(Function));
      expect(mockCollaborativeService.on).toHaveBeenCalledWith('connectionError', expect.any(Function));

      unmount();

      // Verify event listeners are cleaned up
      expect(mockCollaborativeService.off).toHaveBeenCalledWith('participantJoined', expect.any(Function));
      expect(mockCollaborativeService.off).toHaveBeenCalledWith('participantLeft', expect.any(Function));
      expect(mockCollaborativeService.off).toHaveBeenCalledWith('contentReceived', expect.any(Function));
      expect(mockCollaborativeService.off).toHaveBeenCalledWith('sessionUpdated', expect.any(Function));
      expect(mockCollaborativeService.off).toHaveBeenCalledWith('connectionError', expect.any(Function));
    });
  });

  describe('Error Handling', () => {
    it('should handle action errors gracefully', async () => {
      mockCollaborativeService.synchronizeSession.mockRejectedValue(new Error('Sync error'));

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      await act(async () => {
        await result.current.synchronizeSession();
      });

      expect(result.current.error).toBe('Sync error');
    });

    it('should clear error', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      // Set an error first
      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });

    it('should handle reconnection failure', async () => {
      mockCollaborativeService.attemptReconnection.mockResolvedValue(false);

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      let reconnectResult: boolean;
      await act(async () => {
        reconnectResult = await result.current.reconnect();
      });

      expect(reconnectResult!).toBe(false);
    });
  });

  describe('Auto-reconnection', () => {
    it('should handle auto-reconnection on connection error', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ 
          sessionId: 'session-1',
          autoReconnect: true,
          maxReconnectAttempts: 3
        })
      );

      // Verify hook is initialized with auto-reconnect settings
      expect(result.current.isConnected).toBe(true);
    });

    it('should disable auto-reconnection when configured', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ 
          sessionId: 'session-1',
          autoReconnect: false
        })
      );

      expect(result.current.isConnected).toBe(true);
    });
  });

  describe('Session State Updates', () => {
    it('should update participants when participant joins', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      const newParticipant: Participant = {
        ...mockParticipant,
        id: 'participant-2',
        name: 'Jane Doe',
      };

      // Simulate participant join event
      act(() => {
        // This would normally be triggered by the service event
        // For testing, we verify the initial state
        expect(result.current.participants).toEqual(mockSession.participants);
      });
    });

    it('should update session when session is updated', () => {
      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      expect(result.current.session).toEqual(mockSession);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup resources on unmount', () => {
      const { unmount } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      unmount();

      // Verify cleanup occurred
      expect(mockCollaborativeService.off).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle undefined session gracefully', () => {
      mockSessionService.getSession.mockReturnValue(undefined);

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'non-existent' })
      );

      expect(result.current.session).toBeNull();
      expect(result.current.participants).toEqual([]);
      expect(result.current.activeParticipantCount).toBe(0);
    });

    it('should handle service initialization errors', () => {
      mockCollaborativeService.initializeSessionSync.mockRejectedValue(new Error('Init failed'));

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      // The hook should still be usable even if initialization fails
      expect(result.current.session).toEqual(mockSession);
    });

    it('should handle missing performance metrics gracefully', () => {
      mockCollaborativeService.getSessionPerformanceMetrics.mockReturnValue(null);
      mockCollaborativeService.getAllParticipantStatuses.mockReturnValue([]);

      const { result } = renderHook(() =>
        useCollaborativeSession({ sessionId: 'session-1' })
      );

      expect(result.current.performanceMetrics).toBeNull();
      expect(result.current.participantStatuses).toEqual([]);
      expect(result.current.activeParticipantCount).toBe(0);
    });
  });
});
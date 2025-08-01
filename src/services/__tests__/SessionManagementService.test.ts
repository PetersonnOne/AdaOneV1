import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';
import SessionManagementService from '../SessionManagementService';
import { CollaborationSession, SessionPermissions } from '../../types/Collaboration';
import { SessionConfig } from '../../components/collaboration/SessionManager';

// Mock dependencies
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

jest.mock('crypto-js', () => ({
  AES: {
    encrypt: jest.fn().mockReturnValue({ toString: () => 'encrypted-data' }),
    decrypt: jest.fn().mockReturnValue({ toString: () => '{"sessions":[],"sessionHistory":[],"sharingStats":{"totalShares":0,"successfulShares":0,"failedShares":0,"averageTransferSpeed":0,"totalDataTransferred":0,"activeConnections":0,"popularContentTypes":[]}}' }),
  },
  enc: {
    Utf8: 'utf8',
  },
}));

const mockAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockCryptoJS = CryptoJS as jest.Mocked<typeof CryptoJS>;

describe('SessionManagementService', () => {
  let service: SessionManagementService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = SessionManagementService.getInstance();
    service.setCurrentUser('test-user-1');
  });

  afterEach(async () => {
    await service.cleanup();
  });

  describe('Singleton Pattern', () => {
    it('should return the same instance', () => {
      const instance1 = SessionManagementService.getInstance();
      const instance2 = SessionManagementService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('User Management', () => {
    it('should set and get current user', () => {
      service.setCurrentUser('user-123');
      expect(service.getCurrentUser()).toBe('user-123');
    });
  });

  describe('Session Creation', () => {
    const mockSessionConfig: SessionConfig = {
      name: 'Test Session',
      type: 'peer_sharing',
      maxParticipants: 10,
      permissions: {
        canInviteParticipants: true,
        canShareContent: true,
        canModerateSession: true,
        canEndSession: true,
        maxParticipants: 10,
      },
      autoCleanup: true,
      sessionTimeout: 3600,
      requiresApproval: false,
      isPrivate: false,
    };

    it('should create a new session successfully', async () => {
      const session = await service.createSession(mockSessionConfig);

      expect(session).toBeDefined();
      expect(session.type).toBe('peer_sharing');
      expect(session.status).toBe('active');
      expect(session.participants).toHaveLength(1);
      expect(session.participants[0].id).toBe('test-user-1');
      expect(session.participants[0].role).toBe('moderator');
    });

    it('should create teacher session with correct role', async () => {
      const teacherConfig = { ...mockSessionConfig, type: 'teacher_student' as const };
      const session = await service.createSession(teacherConfig);

      expect(session.participants[0].role).toBe('teacher');
    });

    it('should save session data after creation', async () => {
      await service.createSession(mockSessionConfig);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'session_management_data',
        'encrypted-data'
      );
      expect(mockCryptoJS.AES.encrypt).toHaveBeenCalled();
    });
  });

  describe('Session Joining', () => {
    let testSession: CollaborationSession;

    beforeEach(async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 5,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 5,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };
      testSession = await service.createSession(config);
    });

    it('should join existing session successfully', async () => {
      service.setCurrentUser('test-user-2');
      
      await service.joinSession(testSession.id);
      
      const updatedSession = service.getSession(testSession.id);
      expect(updatedSession?.participants).toHaveLength(2);
      expect(updatedSession?.participants[1].id).toBe('test-user-2');
      expect(updatedSession?.participants[1].role).toBe('peer');
    });

    it('should reconnect existing participant', async () => {
      // First join
      service.setCurrentUser('test-user-2');
      await service.joinSession(testSession.id);
      
      // Simulate disconnect
      const session = service.getSession(testSession.id);
      if (session) {
        session.participants[1].connectionStatus = 'disconnected';
      }
      
      // Rejoin
      await service.joinSession(testSession.id);
      
      const updatedSession = service.getSession(testSession.id);
      expect(updatedSession?.participants).toHaveLength(2);
      expect(updatedSession?.participants[1].connectionStatus).toBe('connected');
    });

    it('should throw error when joining non-existent session', async () => {
      await expect(service.joinSession('non-existent-id')).rejects.toThrow('Session not found');
    });

    it('should throw error when session is full', async () => {
      // Fill the session to capacity
      for (let i = 2; i <= 5; i++) {
        service.setCurrentUser(`test-user-${i}`);
        await service.joinSession(testSession.id);
      }
      
      // Try to join when full
      service.setCurrentUser('test-user-6');
      await expect(service.joinSession(testSession.id)).rejects.toThrow('Session is full');
    });
  });

  describe('Session Control', () => {
    let testSession: CollaborationSession;

    beforeEach(async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'teacher_student',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: true,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };
      testSession = await service.createSession(config);
    });

    it('should pause session successfully', async () => {
      await service.pauseSession(testSession.id);
      
      const updatedSession = service.getSession(testSession.id);
      expect(updatedSession?.status).toBe('paused');
    });

    it('should resume paused session successfully', async () => {
      await service.pauseSession(testSession.id);
      await service.resumeSession(testSession.id);
      
      const updatedSession = service.getSession(testSession.id);
      expect(updatedSession?.status).toBe('active');
    });

    it('should end session successfully', async () => {
      await service.endSession(testSession.id);
      
      const activeSession = service.getSession(testSession.id);
      expect(activeSession).toBeUndefined();
      
      const sessionHistory = service.getSessionHistory();
      expect(sessionHistory).toHaveLength(1);
      expect(sessionHistory[0].status).toBe('ended');
    });

    it('should throw error when pausing non-existent session', async () => {
      await expect(service.pauseSession('non-existent-id')).rejects.toThrow('Session not found');
    });

    it('should throw error when ending non-existent session', async () => {
      await expect(service.endSession('non-existent-id')).rejects.toThrow('Session not found');
    });
  });

  describe('Participant Management', () => {
    let testSession: CollaborationSession;

    beforeEach(async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'teacher_student',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: true,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };
      testSession = await service.createSession(config);
      
      // Add a second participant
      service.setCurrentUser('test-user-2');
      await service.joinSession(testSession.id);
      service.setCurrentUser('test-user-1'); // Switch back to moderator
    });

    it('should remove participant successfully', async () => {
      await service.removeParticipant(testSession.id, 'test-user-2');
      
      const updatedSession = service.getSession(testSession.id);
      expect(updatedSession?.participants).toHaveLength(1);
      expect(updatedSession?.participants[0].id).toBe('test-user-1');
    });

    it('should throw error when removing from non-existent session', async () => {
      await expect(service.removeParticipant('non-existent-id', 'test-user-2'))
        .rejects.toThrow('Session not found');
    });
  });

  describe('Content Sharing', () => {
    let testSession: CollaborationSession;

    beforeEach(async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };
      testSession = await service.createSession(config);
    });

    it('should share content successfully', async () => {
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
        syncStatus: 'synced' as const,
      };

      await service.shareContent(testSession.id, content);
      
      const updatedSession = service.getSession(testSession.id);
      expect(updatedSession?.sharedContent).toHaveLength(1);
      expect(updatedSession?.sharedContent[0].title).toBe('Test Document');
      expect(updatedSession?.sharedContent[0].sharedBy).toBe('test-user-1');
    });

    it('should throw error when sharing to non-existent session', async () => {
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
        syncStatus: 'synced' as const,
      };

      await expect(service.shareContent('non-existent-id', content))
        .rejects.toThrow('Session not found');
    });
  });

  describe('Session Analytics', () => {
    beforeEach(async () => {
      // Create multiple sessions for analytics testing
      const configs = [
        { name: 'Session 1', type: 'teacher_student' as const },
        { name: 'Session 2', type: 'peer_sharing' as const },
        { name: 'Session 3', type: 'peer_sharing' as const },
      ];

      for (const config of configs) {
        await service.createSession({
          ...config,
          maxParticipants: 10,
          permissions: {
            canInviteParticipants: true,
            canShareContent: true,
            canModerateSession: true,
            canEndSession: true,
            maxParticipants: 10,
          },
          autoCleanup: true,
          sessionTimeout: 3600,
          requiresApproval: false,
          isPrivate: false,
        });
      }
    });

    it('should calculate session analytics correctly', () => {
      const analytics = service.getSessionAnalytics();
      
      expect(analytics.totalSessions).toBe(3);
      expect(analytics.activeSessions).toBe(3);
      expect(analytics.totalParticipants).toBe(3); // One participant per session
      expect(analytics.popularSessionTypes).toHaveLength(2);
      
      const peerSharingType = analytics.popularSessionTypes.find(t => t.type === 'peer_sharing');
      expect(peerSharingType?.count).toBe(2);
    });
  });

  describe('Session Health Monitoring', () => {
    let testSession: CollaborationSession;

    beforeEach(async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };
      testSession = await service.createSession(config);
    });

    it('should return healthy status for good connections', () => {
      const health = service.getSessionHealth(testSession.id);
      expect(health).toBe('healthy'); // All participants connected
    });

    it('should return critical status for non-existent session', () => {
      const health = service.getSessionHealth('non-existent-id');
      expect(health).toBe('critical');
    });

    it('should return warning status for moderate connections', async () => {
      // Add participants with mixed connection status
      service.setCurrentUser('test-user-2');
      await service.joinSession(testSession.id);
      
      const session = service.getSession(testSession.id);
      if (session) {
        session.participants[1].connectionStatus = 'disconnected';
      }
      
      const health = service.getSessionHealth(testSession.id);
      expect(health).toBe('warning'); // 50% connected
    });
  });

  describe('Data Persistence', () => {
    it('should save session data when creating session', async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };

      await service.createSession(config);

      expect(mockAsyncStorage.setItem).toHaveBeenCalledWith(
        'session_management_data',
        'encrypted-data'
      );
      expect(mockCryptoJS.AES.encrypt).toHaveBeenCalled();
    });

    it('should handle storage errors gracefully', async () => {
      mockAsyncStorage.setItem.mockRejectedValue(new Error('Storage full'));

      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };

      await expect(service.createSession(config)).rejects.toThrow('Failed to save session data');
    });
  });

  describe('Session Cleanup', () => {
    it('should cleanup old sessions', async () => {
      // Create and end a session
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };

      const session = await service.createSession(config);
      await service.endSession(session.id);

      expect(service.getSessionHistory()).toHaveLength(1);

      await service.cleanupSessions();
      
      // Since the session is recent, it should still be there
      expect(service.getSessionHistory()).toHaveLength(1);
    });

    it('should cleanup all data on full cleanup', async () => {
      const config: SessionConfig = {
        name: 'Test Session',
        type: 'peer_sharing',
        maxParticipants: 10,
        permissions: {
          canInviteParticipants: true,
          canShareContent: true,
          canModerateSession: false,
          canEndSession: true,
          maxParticipants: 10,
        },
        autoCleanup: true,
        sessionTimeout: 3600,
        requiresApproval: false,
        isPrivate: false,
      };

      await service.createSession(config);
      expect(service.getActiveSessions()).toHaveLength(1);

      await service.cleanup();

      expect(service.getActiveSessions()).toHaveLength(0);
      expect(service.getSessionHistory()).toHaveLength(0);
      expect(service.getSharingStats().totalShares).toBe(0);
    });
  });

  describe('Sharing Statistics', () => {
    it('should track sharing statistics', () => {
      const stats = service.getSharingStats();
      
      expect(stats).toHaveProperty('totalShares');
      expect(stats).toHaveProperty('successfulShares');
      expect(stats).toHaveProperty('failedShares');
      expect(stats).toHaveProperty('averageTransferSpeed');
      expect(stats).toHaveProperty('totalDataTransferred');
      expect(stats).toHaveProperty('activeConnections');
      expect(stats).toHaveProperty('popularContentTypes');
    });
  });
});
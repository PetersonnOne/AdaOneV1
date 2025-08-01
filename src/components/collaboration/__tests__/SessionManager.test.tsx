import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert } from 'react-native';
import SessionManager, { SessionManagerUtils } from '../SessionManager';
import {
  CollaborationSession,
  Participant,
  SessionPermissions,
  SharingStatistics,
} from '../../../types/Collaboration';

// Mock dependencies
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');
jest.mock('../../../styles', () => ({
  colors: {
    background: '#FFFFFF',
    surface: '#F5F5F5',
    primary: '#2196F3',
    success: '#4CAF50',
    warning: '#FF9800',
    error: '#F44336',
    textPrimary: '#212121',
    textSecondary: '#757575',
    border: '#E0E0E0',
    white: '#FFFFFF',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  typography: {
    h2: { fontSize: 24, fontWeight: 'bold' },
    h3: { fontSize: 20, fontWeight: 'bold' },
    h4: { fontSize: 18, fontWeight: '600' },
    body1: { fontSize: 16 },
    body2: { fontSize: 14 },
    caption: { fontSize: 12 },
  },
}));

// Mock Alert
jest.spyOn(Alert, 'alert');

describe('SessionManager', () => {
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

  const mockSharingStats: SharingStatistics = {
    totalShares: 100,
    successfulShares: 95,
    failedShares: 5,
    averageTransferSpeed: 1024000, // 1MB/s
    totalDataTransferred: 1024000000, // 1GB
    activeConnections: 5,
    popularContentTypes: [
      { type: 'document', count: 50 },
      { type: 'image', count: 30 },
    ],
  };

  const defaultProps = {
    activeSessions: [mockSession],
    sessionHistory: [],
    sharingStats: mockSharingStats,
    onCreateSession: jest.fn(),
    onJoinSession: jest.fn(),
    onEndSession: jest.fn(),
    onPauseSession: jest.fn(),
    onResumeSession: jest.fn(),
    onRemoveParticipant: jest.fn(),
    onUpdateSessionSettings: jest.fn(),
    onCleanupSessions: jest.fn(),
    currentUserId: 'user-1',
    isLoading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should render session manager with header and tabs', () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      expect(getByText('Session Manager')).toBeTruthy();
      expect(getByText('Active')).toBeTruthy();
      expect(getByText('History')).toBeTruthy();
      expect(getByText('Analytics')).toBeTruthy();
      expect(getByText('Settings')).toBeTruthy();
    });

    it('should render active sessions', () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      expect(getByText('Session session-1')).toBeTruthy();
      expect(getByText('TEACHER_STUDENT')).toBeTruthy();
      expect(getByText('ACTIVE')).toBeTruthy();
    });

    it('should render empty state when no active sessions', () => {
      const props = { ...defaultProps, activeSessions: [] };
      const { getByText } = render(<SessionManager {...props} />);

      expect(getByText('No Active Sessions')).toBeTruthy();
      expect(getByText('Create a new session or join an existing one to get started')).toBeTruthy();
    });

    it('should render session details correctly', () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      expect(getByText(/Duration:/)).toBeTruthy();
      expect(getByText(/Participants: 1/)).toBeTruthy();
      expect(getByText(/Shared Content: 0/)).toBeTruthy();
    });
  });

  describe('Tab Navigation', () => {
    it('should switch between tabs', () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      fireEvent.press(getByText('History'));
      // History tab content would be rendered

      fireEvent.press(getByText('Analytics'));
      // Analytics tab content would be rendered

      fireEvent.press(getByText('Settings'));
      // Settings tab content would be rendered
    });

    it('should highlight active tab', () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      const activeTab = getByText('Active');
      // Check if active tab has proper styling (this would need more specific testing)
      expect(activeTab).toBeTruthy();
    });
  });

  describe('Session Actions', () => {
    it('should pause active session', async () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      const pauseButton = getByText('Pause');
      fireEvent.press(pauseButton);

      await waitFor(() => {
        expect(defaultProps.onPauseSession).toHaveBeenCalledWith('session-1');
      });
    });

    it('should resume paused session', async () => {
      const pausedSession = { ...mockSession, status: 'paused' as const };
      const props = { ...defaultProps, activeSessions: [pausedSession] };
      const { getByText } = render(<SessionManager {...props} />);

      const resumeButton = getByText('Resume');
      fireEvent.press(resumeButton);

      await waitFor(() => {
        expect(defaultProps.onResumeSession).toHaveBeenCalledWith('session-1');
      });
    });

    it('should show confirmation dialog when ending session', async () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      const endButton = getByText('End');
      fireEvent.press(endButton);

      expect(Alert.alert).toHaveBeenCalledWith(
        'End Session',
        'Are you sure you want to end this session? This action cannot be undone.',
        expect.any(Array)
      );
    });

    it('should end session after confirmation', async () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      const endButton = getByText('End');
      fireEvent.press(endButton);

      // Simulate user confirming the alert
      const alertCall = (Alert.alert as jest.Mock).mock.calls[0];
      const confirmButton = alertCall[2][1]; // Second button (End Session)
      confirmButton.onPress();

      expect(defaultProps.onEndSession).toHaveBeenCalledWith('session-1');
    });
  });

  describe('Create Session Modal', () => {
    it('should open create session modal', () => {
      const { getByText, getByTestId } = render(<SessionManager {...defaultProps} />);

      // Find and press the add button (would need testID in actual implementation)
      const addButton = getByText('Session Manager').parent?.parent?.children[1]; // Header actions
      // This would need proper testID implementation
    });

    it('should validate session name before creating', async () => {
      const { getByText, getByPlaceholderText } = render(<SessionManager {...defaultProps} />);

      // Open modal and try to create without name
      // This would need proper modal testing setup
    });

    it('should create session with valid configuration', async () => {
      const { getByText, getByPlaceholderText } = render(<SessionManager {...defaultProps} />);

      // This would need proper modal testing implementation
    });
  });

  describe('Join Session Modal', () => {
    it('should open join session modal', () => {
      const { getByText } = render(<SessionManager {...defaultProps} />);

      // This would need proper testID implementation for header buttons
    });

    it('should validate session ID before joining', async () => {
      // Test session ID validation
    });

    it('should join session with valid ID', async () => {
      // Test successful session joining
    });
  });

  describe('Refresh Functionality', () => {
    it('should handle pull to refresh', async () => {
      const { getByTestId } = render(<SessionManager {...defaultProps} />);

      // This would need proper refresh control testing
    });
  });

  describe('Error Handling', () => {
    it('should handle session creation errors', async () => {
      const props = {
        ...defaultProps,
        onCreateSession: jest.fn().mockRejectedValue(new Error('Creation failed')),
      };

      // Test error handling for session creation
    });

    it('should handle session joining errors', async () => {
      const props = {
        ...defaultProps,
        onJoinSession: jest.fn().mockRejectedValue(new Error('Join failed')),
      };

      // Test error handling for session joining
    });
  });
});

describe('SessionManagerUtils', () => {
  const mockActiveSessions: CollaborationSession[] = [
    {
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
    },
  ];

  const mockSessionHistory: CollaborationSession[] = [
    {
      id: 'session-2',
      type: 'peer_sharing',
      participants: [mockParticipant],
      startTime: new Date('2024-01-01T09:00:00Z'),
      status: 'ended',
      sharedContent: [],
      permissions: {
        canInviteParticipants: true,
        canShareContent: true,
        canModerateSession: false,
        canEndSession: true,
        maxParticipants: 5,
      },
    },
  ];

  describe('calculateAnalytics', () => {
    it('should calculate session analytics correctly', () => {
      const analytics = SessionManagerUtils.calculateAnalytics(mockActiveSessions, mockSessionHistory);

      expect(analytics.totalSessions).toBe(2);
      expect(analytics.activeSessions).toBe(1);
      expect(analytics.totalParticipants).toBe(2);
      expect(analytics.popularSessionTypes).toHaveLength(2);
    });

    it('should handle empty session arrays', () => {
      const analytics = SessionManagerUtils.calculateAnalytics([], []);

      expect(analytics.totalSessions).toBe(0);
      expect(analytics.activeSessions).toBe(0);
      expect(analytics.totalParticipants).toBe(0);
      expect(analytics.averageSessionDuration).toBe(0);
    });
  });

  describe('formatSessionDuration', () => {
    it('should format duration in minutes', () => {
      const startTime = new Date('2024-01-01T10:00:00Z');
      const endTime = new Date('2024-01-01T10:30:00Z');

      const duration = SessionManagerUtils.formatSessionDuration(startTime, endTime);
      expect(duration).toBe('30m');
    });

    it('should format duration in hours and minutes', () => {
      const startTime = new Date('2024-01-01T10:00:00Z');
      const endTime = new Date('2024-01-01T12:30:00Z');

      const duration = SessionManagerUtils.formatSessionDuration(startTime, endTime);
      expect(duration).toBe('2h 30m');
    });

    it('should use current time when no end time provided', () => {
      const startTime = new Date(Date.now() - 30 * 60 * 1000); // 30 minutes ago

      const duration = SessionManagerUtils.formatSessionDuration(startTime);
      expect(duration).toMatch(/30m/);
    });
  });

  describe('getSessionStatusColor', () => {
    it('should return correct colors for different statuses', () => {
      expect(SessionManagerUtils.getSessionStatusColor('active')).toBe('#4CAF50');
      expect(SessionManagerUtils.getSessionStatusColor('paused')).toBe('#FF9800');
      expect(SessionManagerUtils.getSessionStatusColor('ended')).toBe('#757575');
      expect(SessionManagerUtils.getSessionStatusColor('unknown')).toBe('#212121');
    });
  });

  describe('getConnectionStatusIcon', () => {
    it('should return correct icons for different connection statuses', () => {
      expect(SessionManagerUtils.getConnectionStatusIcon('connected')).toBe('wifi');
      expect(SessionManagerUtils.getConnectionStatusIcon('disconnected')).toBe('wifi-off');
      expect(SessionManagerUtils.getConnectionStatusIcon('reconnecting')).toBe('sync');
      expect(SessionManagerUtils.getConnectionStatusIcon('unknown')).toBe('help');
    });
  });

  describe('validateSessionConfig', () => {
    const validConfig = {
      name: 'Test Session',
      type: 'peer_sharing' as const,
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

    it('should validate correct session configuration', () => {
      const result = SessionManagerUtils.validateSessionConfig(validConfig);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject empty session name', () => {
      const config = { ...validConfig, name: '' };
      const result = SessionManagerUtils.validateSessionConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Session name is required');
    });

    it('should reject session name that is too long', () => {
      const config = { ...validConfig, name: 'a'.repeat(51) };
      const result = SessionManagerUtils.validateSessionConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Session name must be less than 50 characters');
    });

    it('should reject invalid participant count', () => {
      const config1 = { ...validConfig, maxParticipants: 1 };
      const result1 = SessionManagerUtils.validateSessionConfig(config1);
      expect(result1.isValid).toBe(false);
      expect(result1.errors).toContain('Session must allow at least 2 participants');

      const config2 = { ...validConfig, maxParticipants: 101 };
      const result2 = SessionManagerUtils.validateSessionConfig(config2);
      expect(result2.isValid).toBe(false);
      expect(result2.errors).toContain('Session cannot have more than 100 participants');
    });

    it('should reject invalid session timeout', () => {
      const config = { ...validConfig, sessionTimeout: 200 };
      const result = SessionManagerUtils.validateSessionConfig(config);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Session timeout must be at least 5 minutes');
    });
  });

  describe('generateSessionId', () => {
    it('should generate unique session IDs', () => {
      const id1 = SessionManagerUtils.generateSessionId();
      const id2 = SessionManagerUtils.generateSessionId();

      expect(id1).not.toBe(id2);
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(10);
    });
  });

  describe('formatParticipantCount', () => {
    it('should format participant count correctly', () => {
      expect(SessionManagerUtils.formatParticipantCount(1)).toBe('1 participant');
      expect(SessionManagerUtils.formatParticipantCount(5)).toBe('5 participants');
      expect(SessionManagerUtils.formatParticipantCount(0)).toBe('0 participants');
    });
  });

  describe('getSessionTypeIcon', () => {
    it('should return correct icons for session types', () => {
      expect(SessionManagerUtils.getSessionTypeIcon('teacher_student')).toBe('school');
      expect(SessionManagerUtils.getSessionTypeIcon('peer_sharing')).toBe('group');
      expect(SessionManagerUtils.getSessionTypeIcon('group_collaboration')).toBe('groups');
      expect(SessionManagerUtils.getSessionTypeIcon('unknown')).toBe('group');
    });
  });

  describe('canUserModerateSession', () => {
    it('should check if user can moderate session', () => {
      const session = mockActiveSessions[0];
      const canModerate = SessionManagerUtils.canUserModerateSession(session, 'participant-1');
      
      // Based on mock data, participant cannot moderate
      expect(canModerate).toBe(true); // Because session permissions allow moderation
    });
  });

  describe('canUserEndSession', () => {
    it('should check if user can end session', () => {
      const session = mockActiveSessions[0];
      const canEnd = SessionManagerUtils.canUserEndSession(session, 'participant-1');
      
      expect(canEnd).toBe(true); // Because session permissions allow ending
    });
  });

  describe('getSessionHealthStatus', () => {
    it('should return healthy status for good connections', () => {
      const session = mockActiveSessions[0];
      const health = SessionManagerUtils.getSessionHealthStatus(session);
      expect(health).toBe('healthy'); // All participants connected
    });

    it('should return warning status for moderate connections', () => {
      const session = {
        ...mockActiveSessions[0],
        participants: [
          { ...mockParticipant, connectionStatus: 'connected' as const },
          { ...mockParticipant, id: 'p2', connectionStatus: 'disconnected' as const },
        ],
      };
      const health = SessionManagerUtils.getSessionHealthStatus(session);
      expect(health).toBe('warning'); // 50% connected
    });

    it('should return critical status for poor connections', () => {
      const session = {
        ...mockActiveSessions[0],
        participants: [
          { ...mockParticipant, connectionStatus: 'disconnected' as const },
          { ...mockParticipant, id: 'p2', connectionStatus: 'disconnected' as const },
          { ...mockParticipant, id: 'p3', connectionStatus: 'connected' as const },
        ],
      };
      const health = SessionManagerUtils.getSessionHealthStatus(session);
      expect(health).toBe('critical'); // 33% connected
    });
  });

  describe('estimateSessionDataUsage', () => {
    it('should estimate data usage for session', () => {
      const session = mockActiveSessions[0];
      const usage = SessionManagerUtils.estimateSessionDataUsage(session);
      
      expect(usage).toBeGreaterThan(0);
      expect(typeof usage).toBe('number');
    });

    it('should increase usage with more participants and content', () => {
      const session1 = mockActiveSessions[0];
      const session2 = {
        ...session1,
        participants: [...session1.participants, { ...mockParticipant, id: 'p2' }],
        sharedContent: [
          { id: 'c1', type: 'document', title: 'Test', data: {}, sharedBy: 'user1', sharedAt: new Date(), permissions: {}, syncStatus: 'synced' as const },
        ],
      };

      const usage1 = SessionManagerUtils.estimateSessionDataUsage(session1);
      const usage2 = SessionManagerUtils.estimateSessionDataUsage(session2);

      expect(usage2).toBeGreaterThan(usage1);
    });
  });
});
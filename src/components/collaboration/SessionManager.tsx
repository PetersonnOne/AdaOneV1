import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
  TextInput,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {
  CollaborationSession,
  Participant,
  SessionPermissions,
  SharingStatistics,
} from '../../types/Collaboration';
import { colors, spacing, typography } from '../../styles';

interface SessionManagerProps {
  activeSessions: CollaborationSession[];
  sessionHistory: CollaborationSession[];
  sharingStats: SharingStatistics;
  onCreateSession: (config: SessionConfig) => Promise<void>;
  onJoinSession: (sessionId: string) => Promise<void>;
  onEndSession: (sessionId: string) => Promise<void>;
  onPauseSession: (sessionId: string) => Promise<void>;
  onResumeSession: (sessionId: string) => Promise<void>;
  onRemoveParticipant: (sessionId: string, participantId: string) => Promise<void>;
  onUpdateSessionSettings: (sessionId: string, settings: Partial<SessionConfig>) => Promise<void>;
  onCleanupSessions: () => Promise<void>;
  currentUserId: string;
  isLoading?: boolean;
}

interface SessionConfig {
  name: string;
  type: 'teacher_student' | 'peer_sharing' | 'group_collaboration';
  maxParticipants: number;
  permissions: SessionPermissions;
  autoCleanup: boolean;
  sessionTimeout: number;
  requiresApproval: boolean;
  isPrivate: boolean;
}

interface SessionAnalytics {
  totalSessions: number;
  activeSessions: number;
  averageSessionDuration: number;
  totalParticipants: number;
  popularSessionTypes: { type: string; count: number }[];
}

const SessionManager: React.FC<SessionManagerProps> = ({
  activeSessions,
  sessionHistory,
  sharingStats,
  onCreateSession,
  onJoinSession,
  onEndSession,
  onPauseSession,
  onResumeSession,
  onRemoveParticipant,
  onUpdateSessionSettings,
  onCleanupSessions,
  currentUserId,
  isLoading = false,
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'history' | 'analytics' | 'settings'>('active');
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinSessionId, setJoinSessionId] = useState('');
  const [sessionConfig, setSessionConfig] = useState<SessionConfig>({
    name: '',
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
    sessionTimeout: 3600, // 1 hour
    requiresApproval: false,
    isPrivate: false,
  });

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    // Refresh logic would be handled by parent component
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleCreateSession = async () => {
    if (!sessionConfig.name.trim()) {
      Alert.alert('Error', 'Please enter a session name');
      return;
    }

    try {
      await onCreateSession(sessionConfig);
      setShowCreateModal(false);
      setSessionConfig({
        ...sessionConfig,
        name: '',
      });
      Alert.alert('Success', 'Session created successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to create session');
    }
  };

  const handleJoinSession = async () => {
    if (!joinSessionId.trim()) {
      Alert.alert('Error', 'Please enter a session ID');
      return;
    }

    try {
      await onJoinSession(joinSessionId);
      setShowJoinModal(false);
      setJoinSessionId('');
      Alert.alert('Success', 'Joined session successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to join session');
    }
  };

  const handleEndSession = (sessionId: string) => {
    Alert.alert(
      'End Session',
      'Are you sure you want to end this session? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: () => onEndSession(sessionId),
        },
      ]
    );
  };

  const formatDuration = (startTime: Date): string => {
    const duration = Date.now() - startTime.getTime();
    const minutes = Math.floor(duration / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'active': return colors.success;
      case 'paused': return colors.warning;
      case 'ended': return colors.textSecondary;
      default: return colors.textPrimary;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Session Manager</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => setShowJoinModal(true)}
            style={styles.headerButton}
          >
            <Icon name="login" size={20} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowCreateModal(true)}
            style={styles.headerButton}
          >
            <Icon name="add" size={20} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabBar}>
        {[
          { key: 'active', label: 'Active', icon: 'radio-button-checked' },
          { key: 'history', label: 'History', icon: 'history' },
          { key: 'analytics', label: 'Analytics', icon: 'analytics' },
          { key: 'settings', label: 'Settings', icon: 'settings' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key as any)}
            style={[
              styles.tabButton,
              activeTab === tab.key && styles.activeTabButton,
            ]}
          >
            <Icon
              name={tab.icon}
              size={20}
              color={activeTab === tab.key ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.key && styles.activeTabLabel,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.tabContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {activeTab === 'active' && (
          <>
            {activeSessions.length === 0 ? (
              <View style={styles.emptyState}>
                <Icon name="group" size={64} color={colors.textSecondary} />
                <Text style={styles.emptyStateTitle}>No Active Sessions</Text>
                <Text style={styles.emptyStateText}>
                  Create a new session or join an existing one to get started
                </Text>
              </View>
            ) : (
              activeSessions.map((session) => (
                <View key={session.id} style={styles.sessionCard}>
                  <View style={styles.sessionHeader}>
                    <View style={styles.sessionInfo}>
                      <Text style={styles.sessionTitle}>Session {session.id.slice(0, 8)}</Text>
                      <Text style={styles.sessionType}>{session.type.replace('_', ' ').toUpperCase()}</Text>
                    </View>
                    <View style={styles.sessionStatus}>
                      <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(session.status) }]} />
                      <Text style={[styles.statusText, { color: getStatusColor(session.status) }]}>
                        {session.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sessionDetails}>
                    <Text style={styles.detailText}>
                      Duration: {formatDuration(session.startTime)}
                    </Text>
                    <Text style={styles.detailText}>
                      Participants: {session.participants.length}
                    </Text>
                    <Text style={styles.detailText}>
                      Shared Content: {session.sharedContent.length}
                    </Text>
                  </View>

                  <View style={styles.sessionActions}>
                    {session.status === 'active' && (
                      <TouchableOpacity
                        onPress={() => onPauseSession(session.id)}
                        style={[styles.actionButton, styles.pauseButton]}
                      >
                        <Icon name="pause" size={16} color={colors.white} />
                        <Text style={styles.actionButtonText}>Pause</Text>
                      </TouchableOpacity>
                    )}
                    
                    {session.status === 'paused' && (
                      <TouchableOpacity
                        onPress={() => onResumeSession(session.id)}
                        style={[styles.actionButton, styles.resumeButton]}
                      >
                        <Icon name="play-arrow" size={16} color={colors.white} />
                        <Text style={styles.actionButtonText}>Resume</Text>
                      </TouchableOpacity>
                    )}

                    {session.permissions.canEndSession && (
                      <TouchableOpacity
                        onPress={() => handleEndSession(session.id)}
                        style={[styles.actionButton, styles.endButton]}
                      >
                        <Icon name="stop" size={16} color={colors.white} />
                        <Text style={styles.actionButtonText}>End</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Create Session Modal */}
      <Modal
        visible={showCreateModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Create New Session</Text>
            <TouchableOpacity
              onPress={() => setShowCreateModal(false)}
              style={styles.modalCloseButton}
            >
              <Icon name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Session Name</Text>
              <TextInput
                style={styles.formInput}
                value={sessionConfig.name}
                onChangeText={(text) => setSessionConfig({ ...sessionConfig, name: text })}
                placeholder="Enter session name"
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Session Type</Text>
              <View style={styles.typeSelector}>
                {[
                  { key: 'peer_sharing', label: 'Peer Sharing' },
                  { key: 'teacher_student', label: 'Teacher-Student' },
                  { key: 'group_collaboration', label: 'Group Collaboration' },
                ].map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    onPress={() => setSessionConfig({ ...sessionConfig, type: type.key as any })}
                    style={[
                      styles.typeOption,
                      sessionConfig.type === type.key && styles.selectedTypeOption,
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeOptionText,
                        sessionConfig.type === type.key && styles.selectedTypeOptionText,
                      ]}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalActions}>
            <TouchableOpacity
              onPress={() => setShowCreateModal(false)}
              style={[styles.modalButton, styles.cancelButton]}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleCreateSession}
              style={[styles.modalButton, styles.createButton]}
            >
              <Text style={styles.createButtonText}>Create Session</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Join Session Modal */}
      <Modal
        visible={showJoinModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Join Session</Text>
            <TouchableOpacity
              onPress={() => setShowJoinModal(false)}
              style={styles.modalCloseButton}
            >
              <Icon name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Session ID</Text>
              <TextInput
                style={styles.formInput}
                value={joinSessionId}
                onChangeText={setJoinSessionId}
                placeholder="Enter session ID"
                placeholderTextColor={colors.textSecondary}
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              onPress={() => setShowJoinModal(false)}
              style={[styles.modalButton, styles.cancelButton]}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleJoinSession}
              style={[styles.modalButton, styles.createButton]}
            >
              <Text style={styles.createButtonText}>Join Session</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerButton: {
    padding: spacing.sm,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  tabLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  activeTabLabel: {
    color: colors.primary,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    padding: spacing.md,
  },
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sessionType: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  sessionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    ...typography.caption,
    fontWeight: '600',
  },
  sessionDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  detailText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  sessionActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    gap: spacing.xs,
  },
  pauseButton: {
    backgroundColor: colors.warning,
  },
  resumeButton: {
    backgroundColor: colors.success,
  },
  endButton: {
    backgroundColor: colors.error,
  },
  actionButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyStateTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptyStateText: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  modalCloseButton: {
    padding: spacing.sm,
  },
  modalContent: {
    flex: 1,
    padding: spacing.lg,
  },
  formGroup: {
    marginBottom: spacing.lg,
  },
  formLabel: {
    ...typography.body2,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontWeight: '600',
  },
  formInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body1,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  typeSelector: {
    gap: spacing.sm,
  },
  typeOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selectedTypeOption: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '20',
  },
  typeOptionText: {
    ...typography.body2,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  selectedTypeOptionText: {
    color: colors.primary,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalButton: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  createButton: {
    backgroundColor: colors.primary,
  },
  cancelButtonText: {
    ...typography.body2,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  createButtonText: {
    ...typography.body2,
    color: colors.white,
    fontWeight: '600',
  },
});

export default SessionManager;

// Additional functionality for SessionManager
export const SessionManagerUtils = {
  calculateAnalytics: (activeSessions: CollaborationSession[], sessionHistory: CollaborationSession[]): SessionAnalytics => {
    const allSessions = [...activeSessions, ...sessionHistory];
    const sessionTypes = allSessions.reduce((acc, session) => {
      acc[session.type] = (acc[session.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const totalParticipants = allSessions.reduce((acc, session) => acc + session.participants.length, 0);
    
    const averageDuration = sessionHistory.length > 0 
      ? sessionHistory.reduce((acc, session) => {
          const duration = session.status === 'ended' 
            ? Date.now() - session.startTime.getTime()
            : 0;
          return acc + duration;
        }, 0) / sessionHistory.length / 1000 / 60 // Convert to minutes
      : 0;

    return {
      totalSessions: allSessions.length,
      activeSessions: activeSessions.length,
      averageSessionDuration: averageDuration,
      totalParticipants,
      popularSessionTypes: Object.entries(sessionTypes).map(([type, count]) => ({ type, count })),
    };
  },

  formatSessionDuration: (startTime: Date, endTime?: Date): string => {
    const endTimeMs = endTime ? endTime.getTime() : Date.now();
    const duration = endTimeMs - startTime.getTime();
    const minutes = Math.floor(duration / 60000);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m`;
  },

  getSessionStatusColor: (status: string): string => {
    switch (status) {
      case 'active': return '#4CAF50'; // green
      case 'paused': return '#FF9800'; // orange
      case 'ended': return '#757575'; // gray
      default: return '#212121'; // dark gray
    }
  },

  getConnectionStatusIcon: (status: string): string => {
    switch (status) {
      case 'connected': return 'wifi';
      case 'disconnected': return 'wifi-off';
      case 'reconnecting': return 'sync';
      default: return 'help';
    }
  },

  validateSessionConfig: (config: SessionConfig): { isValid: boolean; errors: string[] } => {
    const errors: string[] = [];

    if (!config.name.trim()) {
      errors.push('Session name is required');
    }

    if (config.name.length > 50) {
      errors.push('Session name must be less than 50 characters');
    }

    if (config.maxParticipants < 2) {
      errors.push('Session must allow at least 2 participants');
    }

    if (config.maxParticipants > 100) {
      errors.push('Session cannot have more than 100 participants');
    }

    if (config.sessionTimeout < 300) { // 5 minutes minimum
      errors.push('Session timeout must be at least 5 minutes');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  generateSessionId: (): string => {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  },

  formatParticipantCount: (count: number): string => {
    if (count === 1) return '1 participant';
    return `${count} participants`;
  },

  getSessionTypeIcon: (type: string): string => {
    switch (type) {
      case 'teacher_student': return 'school';
      case 'peer_sharing': return 'group';
      case 'group_collaboration': return 'groups';
      default: return 'group';
    }
  },

  canUserModerateSession: (session: CollaborationSession, userId: string): boolean => {
    const userParticipant = session.participants.find(p => p.id === userId);
    return userParticipant?.permissions.canModerate || session.permissions.canModerateSession;
  },

  canUserEndSession: (session: CollaborationSession, userId: string): boolean => {
    const userParticipant = session.participants.find(p => p.id === userId);
    return userParticipant?.role === 'teacher' || 
           userParticipant?.role === 'moderator' || 
           session.permissions.canEndSession;
  },

  getSessionHealthStatus: (session: CollaborationSession): 'healthy' | 'warning' | 'critical' => {
    const connectedParticipants = session.participants.filter(p => p.connectionStatus === 'connected').length;
    const totalParticipants = session.participants.length;
    const connectionRatio = connectedParticipants / totalParticipants;

    if (connectionRatio >= 0.8) return 'healthy';
    if (connectionRatio >= 0.5) return 'warning';
    return 'critical';
  },

  estimateSessionDataUsage: (session: CollaborationSession): number => {
    // Estimate data usage in MB based on session activity
    const baseUsage = 0.5; // Base overhead
    const participantUsage = session.participants.length * 0.1; // Per participant
    const contentUsage = session.sharedContent.length * 0.2; // Per shared item
    const durationHours = (Date.now() - session.startTime.getTime()) / (1000 * 60 * 60);
    const timeUsage = durationHours * 0.05; // Per hour

    return baseUsage + participantUsage + contentUsage + timeUsage;
  },
};

export type { SessionConfig, SessionAnalytics };
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { CollaborationService } from '../../services/CollaborationService';
import { QRCodeSharingService } from '../../services/QRCodeSharingService';
import { LinkSharingService } from '../../services/LinkSharingService';
import { FileExportService } from '../../services/FileExportService';

interface ContentSharingHubProps {
  activeTab?: 'share' | 'sessions' | 'devices' | 'stats';
  onTabChange?: (tab: 'share' | 'sessions' | 'devices' | 'stats') => void;
  sharingMethods?: SharingMethod[];
  activeSessions?: CollaborationSession[];
  connectedDevices?: ConnectedDevice[];
  sharingStats?: SharingStatistics;
}

interface SharingMethod {
  id: string;
  name: string;
  icon: string;
  description: string;
  isAvailable: boolean;
  requiresPermissions: string[];
  supportedContentTypes: ContentType[];
}

interface CollaborationSession {
  id: string;
  type: 'teacher_student' | 'peer_sharing' | 'group_collaboration';
  participants: Participant[];
  startTime: Date;
  status: 'active' | 'paused' | 'ended';
  sharedContent: SharedContent[];
  permissions: SessionPermissions;
}

interface ConnectedDevice {
  id: string;
  name: string;
  type: 'mobile' | 'tablet' | 'desktop';
  status: 'connected' | 'connecting' | 'disconnected';
  lastSeen: Date;
  capabilities: string[];
}

interface SharingStatistics {
  totalShares: number;
  successfulShares: number;
  failedShares: number;
  averageShareTime: number;
  mostUsedMethod: string;
  recentActivity: ShareActivity[];
}

interface ShareActivity {
  id: string;
  method: string;
  contentType: string;
  timestamp: Date;
  status: 'success' | 'failed';
  recipient?: string;
}

type ContentType = 'text' | 'image' | 'video' | 'audio' | 'document' | 'conversation';
type Participant = any; // Will be defined in collaboration types
type SharedContent = any; // Will be defined in collaboration types
type SessionPermissions = any; // Will be defined in collaboration types

const { width } = Dimensions.get('window');

export const ContentSharingHub: React.FC<ContentSharingHubProps> = ({
  activeTab = 'share',
  onTabChange,
  sharingMethods = [],
  activeSessions = [],
  connectedDevices = [],
  sharingStats,
}) => {
  const [currentTab, setCurrentTab] = useState<'share' | 'sessions' | 'devices' | 'stats'>(activeTab);
  const [isLoading, setIsLoading] = useState(false);
  const [defaultSharingMethods, setDefaultSharingMethods] = useState<SharingMethod[]>([]);
  const [defaultStats, setDefaultStats] = useState<SharingStatistics | null>(null);

  useEffect(() => {
    initializeDefaultData();
  }, []);

  const initializeDefaultData = async () => {
    // Initialize default sharing methods
    const methods: SharingMethod[] = [
      {
        id: 'qr_code',
        name: 'QR Code',
        icon: 'qr-code',
        description: 'Share via QR code for quick access',
        isAvailable: true,
        requiresPermissions: [],
        supportedContentTypes: ['text', 'conversation', 'document'],
      },
      {
        id: 'link_sharing',
        name: 'Share Link',
        icon: 'link',
        description: 'Generate shareable links',
        isAvailable: true,
        requiresPermissions: [],
        supportedContentTypes: ['text', 'conversation', 'document'],
      },
      {
        id: 'file_export',
        name: 'Export File',
        icon: 'file-download',
        description: 'Export content as files',
        isAvailable: true,
        requiresPermissions: ['storage'],
        supportedContentTypes: ['text', 'image', 'video', 'audio', 'document', 'conversation'],
      },
      {
        id: 'wifi_direct',
        name: 'WiFi Direct',
        icon: 'wifi',
        description: 'Direct device-to-device sharing',
        isAvailable: false, // Will be enabled when implemented
        requiresPermissions: ['location', 'wifi'],
        supportedContentTypes: ['image', 'video', 'audio', 'document'],
      },
      {
        id: 'bluetooth',
        name: 'Bluetooth',
        icon: 'bluetooth',
        description: 'Share via Bluetooth connection',
        isAvailable: false, // Will be enabled when implemented
        requiresPermissions: ['bluetooth'],
        supportedContentTypes: ['text', 'image', 'audio', 'document'],
      },
    ];

    setDefaultSharingMethods(methods);

    // Initialize default stats
    const stats: SharingStatistics = {
      totalShares: 0,
      successfulShares: 0,
      failedShares: 0,
      averageShareTime: 0,
      mostUsedMethod: 'qr_code',
      recentActivity: [],
    };

    setDefaultStats(stats);
  };

  const handleTabChange = (tab: 'share' | 'sessions' | 'devices' | 'stats') => {
    setCurrentTab(tab);
    onTabChange?.(tab);
  };

  const handleQuickShare = async (method: SharingMethod) => {
    if (!method.isAvailable) {
      Alert.alert('Not Available', `${method.name} sharing is not yet available.`);
      return;
    }

    setIsLoading(true);
    try {
      switch (method.id) {
        case 'qr_code':
          await QRCodeSharingService.generateQRCode('sample-content');
          Alert.alert('Success', 'QR code generated successfully!');
          break;
        case 'link_sharing':
          const link = await LinkSharingService.generateShareLink('sample-content');
          Alert.alert('Link Generated', `Share link: ${link}`);
          break;
        case 'file_export':
          await FileExportService.exportContent('sample-content', 'text');
          Alert.alert('Success', 'Content exported successfully!');
          break;
        default:
          Alert.alert('Coming Soon', `${method.name} sharing will be available soon.`);
      }
    } catch (error) {
      Alert.alert('Error', `Failed to share via ${method.name}`);
    } finally {
      setIsLoading(false);
    }
  };

  const renderTabButton = (
    tab: 'share' | 'sessions' | 'devices' | 'stats',
    icon: string,
    label: string
  ) => (
    <TouchableOpacity
      key={tab}
      style={[styles.tabButton, currentTab === tab && styles.activeTabButton]}
      onPress={() => handleTabChange(tab)}
    >
      <Icon
        name={icon}
        size={20}
        color={currentTab === tab ? '#007AFF' : '#666'}
      />
      <Text style={[styles.tabLabel, currentTab === tab && styles.activeTabLabel]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const renderShareTab = () => {
    const methods = sharingMethods.length > 0 ? sharingMethods : defaultSharingMethods;
    
    return (
      <ScrollView style={styles.tabContent}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Share</Text>
          <Text style={styles.sectionSubtitle}>Choose a sharing method</Text>
        </View>
        
        <View style={styles.sharingMethodsGrid}>
          {methods.map((method) => (
            <TouchableOpacity
              key={method.id}
              style={[
                styles.sharingMethodCard,
                !method.isAvailable && styles.disabledCard,
              ]}
              onPress={() => handleQuickShare(method)}
              disabled={isLoading || !method.isAvailable}
            >
              <View style={styles.methodIconContainer}>
                <Icon
                  name={method.icon}
                  size={32}
                  color={method.isAvailable ? '#007AFF' : '#CCC'}
                />
              </View>
              <Text style={[
                styles.methodName,
                !method.isAvailable && styles.disabledText,
              ]}>
                {method.name}
              </Text>
              <Text style={[
                styles.methodDescription,
                !method.isAvailable && styles.disabledText,
              ]}>
                {method.description}
              </Text>
              {!method.isAvailable && (
                <View style={styles.comingSoonBadge}>
                  <Text style={styles.comingSoonText}>Coming Soon</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.supportedTypesSection}>
          <Text style={styles.sectionTitle}>Supported Content Types</Text>
          <View style={styles.contentTypesList}>
            {['Text', 'Images', 'Videos', 'Audio', 'Documents', 'Conversations'].map((type) => (
              <View key={type} style={styles.contentTypeChip}>
                <Text style={styles.contentTypeText}>{type}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    );
  };

  const renderSessionsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Active Sessions</Text>
        <Text style={styles.sectionSubtitle}>
          {activeSessions.length} active collaboration sessions
        </Text>
      </View>
      
      {activeSessions.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon name="group" size={48} color="#CCC" />
          <Text style={styles.emptyStateTitle}>No Active Sessions</Text>
          <Text style={styles.emptyStateSubtitle}>
            Start a collaboration session to see it here
          </Text>
        </View>
      ) : (
        <View style={styles.sessionsList}>
          {activeSessions.map((session) => (
            <View key={session.id} style={styles.sessionCard}>
              <View style={styles.sessionHeader}>
                <Text style={styles.sessionType}>
                  {session.type.replace('_', ' ').toUpperCase()}
                </Text>
                <View style={[
                  styles.statusBadge,
                  session.status === 'active' && styles.activeStatus,
                  session.status === 'paused' && styles.pausedStatus,
                ]}>
                  <Text style={styles.statusText}>{session.status}</Text>
                </View>
              </View>
              <Text style={styles.sessionParticipants}>
                {session.participants.length} participants
              </Text>
              <Text style={styles.sessionTime}>
                Started {session.startTime.toLocaleTimeString()}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  const renderDevicesTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Connected Devices</Text>
        <Text style={styles.sectionSubtitle}>
          {connectedDevices.length} devices available for sharing
        </Text>
      </View>
      
      {connectedDevices.length === 0 ? (
        <View style={styles.emptyState}>
          <Icon name="devices" size={48} color="#CCC" />
          <Text style={styles.emptyStateTitle}>No Connected Devices</Text>
          <Text style={styles.emptyStateSubtitle}>
            Enable WiFi Direct or Bluetooth to discover nearby devices
          </Text>
        </View>
      ) : (
        <View style={styles.devicesList}>
          {connectedDevices.map((device) => (
            <View key={device.id} style={styles.deviceCard}>
              <View style={styles.deviceInfo}>
                <Icon
                  name={device.type === 'mobile' ? 'smartphone' : 
                        device.type === 'tablet' ? 'tablet' : 'computer'}
                  size={24}
                  color="#007AFF"
                />
                <View style={styles.deviceDetails}>
                  <Text style={styles.deviceName}>{device.name}</Text>
                  <Text style={styles.deviceLastSeen}>
                    Last seen: {device.lastSeen.toLocaleTimeString()}
                  </Text>
                </View>
              </View>
              <View style={[
                styles.deviceStatusBadge,
                device.status === 'connected' && styles.connectedStatus,
                device.status === 'connecting' && styles.connectingStatus,
                device.status === 'disconnected' && styles.disconnectedStatus,
              ]}>
                <Text style={styles.deviceStatusText}>{device.status}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  const renderStatsTab = () => {
    const stats = sharingStats || defaultStats;
    
    if (!stats) {
      return (
        <View style={styles.tabContent}>
          <Text>Loading statistics...</Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.tabContent}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sharing Statistics</Text>
          <Text style={styles.sectionSubtitle}>Your sharing activity overview</Text>
        </View>
        
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalShares}</Text>
            <Text style={styles.statLabel}>Total Shares</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.successfulShares}</Text>
            <Text style={styles.statLabel}>Successful</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.failedShares}</Text>
            <Text style={styles.statLabel}>Failed</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.averageShareTime}s</Text>
            <Text style={styles.statLabel}>Avg. Time</Text>
          </View>
        </View>

        <View style={styles.mostUsedSection}>
          <Text style={styles.sectionTitle}>Most Used Method</Text>
          <View style={styles.mostUsedCard}>
            <Icon name="star" size={24} color="#FFD700" />
            <Text style={styles.mostUsedMethod}>{stats.mostUsedMethod}</Text>
          </View>
        </View>

        <View style={styles.recentActivitySection}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {stats.recentActivity.length === 0 ? (
            <Text style={styles.noActivityText}>No recent activity</Text>
          ) : (
            <View style={styles.activityList}>
              {stats.recentActivity.map((activity) => (
                <View key={activity.id} style={styles.activityItem}>
                  <Icon
                    name={activity.status === 'success' ? 'check-circle' : 'error'}
                    size={16}
                    color={activity.status === 'success' ? '#4CAF50' : '#F44336'}
                  />
                  <Text style={styles.activityText}>
                    {activity.method} - {activity.contentType}
                  </Text>
                  <Text style={styles.activityTime}>
                    {activity.timestamp.toLocaleTimeString()}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Content Sharing Hub</Text>
        <Text style={styles.subtitle}>Share and collaborate with others</Text>
      </View>

      <View style={styles.tabBar}>
        {renderTabButton('share', 'share', 'Share')}
        {renderTabButton('sessions', 'group', 'Sessions')}
        {renderTabButton('devices', 'devices', 'Devices')}
        {renderTabButton('stats', 'bar-chart', 'Stats')}
      </View>

      <View style={styles.content}>
        {currentTab === 'share' && renderShareTab()}
        {currentTab === 'sessions' && renderSessionsTab()}
        {currentTab === 'devices' && renderDevicesTab()}
        {currentTab === 'stats' && renderStatsTab()}
      </View>
    </View>
  );
};
cons
t styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingHorizontal: 10,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTabButton: {
    borderBottomColor: '#007AFF',
  },
  tabLabel: {
    fontSize: 14,
    color: '#666666',
    marginLeft: 6,
    fontWeight: '500',
  },
  activeTabLabel: {
    color: '#007AFF',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  sectionHeader: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666666',
  },
  sharingMethodsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  sharingMethodCard: {
    width: (width - 48) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  disabledCard: {
    opacity: 0.6,
    backgroundColor: '#F5F5F5',
  },
  methodIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F0F8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  methodName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
    textAlign: 'center',
  },
  methodDescription: {
    fontSize: 12,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 16,
  },
  disabledText: {
    color: '#999999',
  },
  comingSoonBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FF9500',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  comingSoonText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  supportedTypesSection: {
    marginTop: 8,
  },
  contentTypesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  contentTypeChip: {
    backgroundColor: '#E3F2FD',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    marginBottom: 8,
  },
  contentTypeText: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    lineHeight: 20,
  },
  sessionsList: {
    marginTop: 8,
  },
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sessionType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  activeStatus: {
    backgroundColor: '#E8F5E8',
  },
  pausedStatus: {
    backgroundColor: '#FFF3E0',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  sessionParticipants: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 4,
  },
  sessionTime: {
    fontSize: 12,
    color: '#999999',
  },
  devicesList: {
    marginTop: 8,
  },
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  deviceDetails: {
    marginLeft: 12,
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  deviceLastSeen: {
    fontSize: 12,
    color: '#666666',
  },
  deviceStatusBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  connectedStatus: {
    backgroundColor: '#E8F5E8',
  },
  connectingStatus: {
    backgroundColor: '#FFF3E0',
  },
  disconnectedStatus: {
    backgroundColor: '#FFEBEE',
  },
  deviceStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  statCard: {
    width: (width - 48) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  mostUsedSection: {
    marginBottom: 24,
  },
  mostUsedCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  mostUsedMethod: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginLeft: 8,
    textTransform: 'capitalize',
  },
  recentActivitySection: {
    marginBottom: 24,
  },
  noActivityText: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
    marginTop: 20,
    fontStyle: 'italic',
  },
  activityList: {
    marginTop: 12,
  },
  activityItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  activityText: {
    fontSize: 14,
    color: '#1A1A1A',
    marginLeft: 8,
    flex: 1,
  },
  activityTime: {
    fontSize: 12,
    color: '#666666',
  },
});

export default ContentSharingHub;
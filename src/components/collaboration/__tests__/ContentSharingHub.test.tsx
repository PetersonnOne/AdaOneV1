import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { ContentSharingHub } from '../ContentSharingHub';
import { QRCodeSharingService } from '../../../services/QRCodeSharingService';
import { LinkSharingService } from '../../../services/LinkSharingService';
import { FileExportService } from '../../../services/FileExportService';

// Mock the services
jest.mock('../../../services/QRCodeSharingService');
jest.mock('../../../services/LinkSharingService');
jest.mock('../../../services/FileExportService');

// Mock Alert
jest.spyOn(Alert, 'alert');

const mockSharingMethods = [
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
    id: 'wifi_direct',
    name: 'WiFi Direct',
    icon: 'wifi',
    description: 'Direct device-to-device sharing',
    isAvailable: false,
    requiresPermissions: ['location', 'wifi'],
    supportedContentTypes: ['image', 'video', 'audio', 'document'],
  },
];

const mockActiveSessions = [
  {
    id: 'session-1',
    type: 'teacher_student' as const,
    participants: [{ id: '1', name: 'Teacher' }, { id: '2', name: 'Student' }],
    startTime: new Date('2024-01-01T10:00:00Z'),
    status: 'active' as const,
    sharedContent: [],
    permissions: {},
  },
  {
    id: 'session-2',
    type: 'peer_sharing' as const,
    participants: [{ id: '1', name: 'User1' }, { id: '2', name: 'User2' }],
    startTime: new Date('2024-01-01T11:00:00Z'),
    status: 'paused' as const,
    sharedContent: [],
    permissions: {},
  },
];

const mockConnectedDevices = [
  {
    id: 'device-1',
    name: 'iPhone 12',
    type: 'mobile' as const,
    status: 'connected' as const,
    lastSeen: new Date('2024-01-01T12:00:00Z'),
    capabilities: ['wifi', 'bluetooth'],
  },
  {
    id: 'device-2',
    name: 'MacBook Pro',
    type: 'desktop' as const,
    status: 'disconnected' as const,
    lastSeen: new Date('2024-01-01T11:30:00Z'),
    capabilities: ['wifi'],
  },
];

const mockSharingStats = {
  totalShares: 25,
  successfulShares: 23,
  failedShares: 2,
  averageShareTime: 3.5,
  mostUsedMethod: 'qr_code',
  recentActivity: [
    {
      id: 'activity-1',
      method: 'QR Code',
      contentType: 'text',
      timestamp: new Date('2024-01-01T12:30:00Z'),
      status: 'success' as const,
      recipient: 'User123',
    },
    {
      id: 'activity-2',
      method: 'Link Sharing',
      contentType: 'conversation',
      timestamp: new Date('2024-01-01T12:15:00Z'),
      status: 'failed' as const,
    },
  ],
};

describe('ContentSharingHub', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Component Rendering', () => {
    it('renders correctly with default props', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      expect(getByText('Content Sharing Hub')).toBeTruthy();
      expect(getByText('Share and collaborate with others')).toBeTruthy();
      expect(getByText('Share')).toBeTruthy();
      expect(getByText('Sessions')).toBeTruthy();
      expect(getByText('Devices')).toBeTruthy();
      expect(getByText('Stats')).toBeTruthy();
    });

    it('renders with custom props', () => {
      const onTabChange = jest.fn();
      const { getByText } = render(
        <ContentSharingHub
          activeTab="sessions"
          onTabChange={onTabChange}
          sharingMethods={mockSharingMethods}
          activeSessions={mockActiveSessions}
          connectedDevices={mockConnectedDevices}
          sharingStats={mockSharingStats}
        />
      );
      
      expect(getByText('Content Sharing Hub')).toBeTruthy();
      expect(getByText('2 active collaboration sessions')).toBeTruthy();
    });

    it('displays correct tab content based on activeTab prop', () => {
      const { getByText } = render(
        <ContentSharingHub
          activeTab="stats"
          sharingStats={mockSharingStats}
        />
      );
      
      expect(getByText('Sharing Statistics')).toBeTruthy();
      expect(getByText('25')).toBeTruthy(); // Total shares
    });
  });

  describe('Tab Navigation', () => {
    it('switches tabs when tab buttons are pressed', () => {
      const onTabChange = jest.fn();
      const { getByText } = render(
        <ContentSharingHub onTabChange={onTabChange} />
      );
      
      fireEvent.press(getByText('Sessions'));
      expect(onTabChange).toHaveBeenCalledWith('sessions');
      
      fireEvent.press(getByText('Devices'));
      expect(onTabChange).toHaveBeenCalledWith('devices');
      
      fireEvent.press(getByText('Stats'));
      expect(onTabChange).toHaveBeenCalledWith('stats');
    });

    it('updates internal state when tab is changed', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      fireEvent.press(getByText('Sessions'));
      expect(getByText('No Active Sessions')).toBeTruthy();
      
      fireEvent.press(getByText('Devices'));
      expect(getByText('No Connected Devices')).toBeTruthy();
    });
  });

  describe('Share Tab', () => {
    it('displays default sharing methods when none provided', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      expect(getByText('QR Code')).toBeTruthy();
      expect(getByText('Share Link')).toBeTruthy();
      expect(getByText('Export File')).toBeTruthy();
      expect(getByText('WiFi Direct')).toBeTruthy();
      expect(getByText('Bluetooth')).toBeTruthy();
    });

    it('displays custom sharing methods when provided', () => {
      const { getByText } = render(
        <ContentSharingHub sharingMethods={mockSharingMethods} />
      );
      
      expect(getByText('QR Code')).toBeTruthy();
      expect(getByText('Share Link')).toBeTruthy();
      expect(getByText('WiFi Direct')).toBeTruthy();
    });

    it('shows coming soon badge for unavailable methods', () => {
      const { getByText } = render(
        <ContentSharingHub sharingMethods={mockSharingMethods} />
      );
      
      expect(getByText('Coming Soon')).toBeTruthy();
    });

    it('displays supported content types', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      expect(getByText('Text')).toBeTruthy();
      expect(getByText('Images')).toBeTruthy();
      expect(getByText('Videos')).toBeTruthy();
      expect(getByText('Audio')).toBeTruthy();
      expect(getByText('Documents')).toBeTruthy();
      expect(getByText('Conversations')).toBeTruthy();
    });
  });

  describe('Quick Share Functionality', () => {
    it('handles QR code sharing successfully', async () => {
      (QRCodeSharingService.generateQRCode as jest.Mock).mockResolvedValue('qr-code-data');
      
      const { getByText } = render(<ContentSharingHub />);
      
      fireEvent.press(getByText('QR Code'));
      
      await waitFor(() => {
        expect(QRCodeSharingService.generateQRCode).toHaveBeenCalledWith('sample-content');
        expect(Alert.alert).toHaveBeenCalledWith('Success', 'QR code generated successfully!');
      });
    });

    it('handles link sharing successfully', async () => {
      (LinkSharingService.generateShareLink as jest.Mock).mockResolvedValue('https://example.com/share/123');
      
      const { getByText } = render(<ContentSharingHub />);
      
      fireEvent.press(getByText('Share Link'));
      
      await waitFor(() => {
        expect(LinkSharingService.generateShareLink).toHaveBeenCalledWith('sample-content');
        expect(Alert.alert).toHaveBeenCalledWith('Link Generated', 'Share link: https://example.com/share/123');
      });
    });

    it('handles file export successfully', async () => {
      (FileExportService.exportContent as jest.Mock).mockResolvedValue(true);
      
      const { getByText } = render(<ContentSharingHub />);
      
      fireEvent.press(getByText('Export File'));
      
      await waitFor(() => {
        expect(FileExportService.exportContent).toHaveBeenCalledWith('sample-content', 'text');
        expect(Alert.alert).toHaveBeenCalledWith('Success', 'Content exported successfully!');
      });
    });

    it('shows not available alert for disabled methods', () => {
      const { getByText } = render(
        <ContentSharingHub sharingMethods={mockSharingMethods} />
      );
      
      fireEvent.press(getByText('WiFi Direct'));
      
      expect(Alert.alert).toHaveBeenCalledWith('Not Available', 'WiFi Direct sharing is not yet available.');
    });

    it('handles sharing errors gracefully', async () => {
      (QRCodeSharingService.generateQRCode as jest.Mock).mockRejectedValue(new Error('Network error'));
      
      const { getByText } = render(<ContentSharingHub />);
      
      fireEvent.press(getByText('QR Code'));
      
      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Failed to share via QR Code');
      });
    });
  });

  describe('Sessions Tab', () => {
    it('displays empty state when no active sessions', () => {
      const { getByText } = render(<ContentSharingHub activeTab="sessions" />);
      
      expect(getByText('No Active Sessions')).toBeTruthy();
      expect(getByText('Start a collaboration session to see it here')).toBeTruthy();
    });

    it('displays active sessions when provided', () => {
      const { getByText } = render(
        <ContentSharingHub
          activeTab="sessions"
          activeSessions={mockActiveSessions}
        />
      );
      
      expect(getByText('TEACHER_STUDENT')).toBeTruthy();
      expect(getByText('PEER_SHARING')).toBeTruthy();
      expect(getByText('2 participants')).toBeTruthy();
    });

    it('shows correct session status badges', () => {
      const { getByText } = render(
        <ContentSharingHub
          activeTab="sessions"
          activeSessions={mockActiveSessions}
        />
      );
      
      expect(getByText('active')).toBeTruthy();
      expect(getByText('paused')).toBeTruthy();
    });
  });

  describe('Devices Tab', () => {
    it('displays empty state when no connected devices', () => {
      const { getByText } = render(<ContentSharingHub activeTab="devices" />);
      
      expect(getByText('No Connected Devices')).toBeTruthy();
      expect(getByText('Enable WiFi Direct or Bluetooth to discover nearby devices')).toBeTruthy();
    });

    it('displays connected devices when provided', () => {
      const { getByText } = render(
        <ContentSharingHub
          activeTab="devices"
          connectedDevices={mockConnectedDevices}
        />
      );
      
      expect(getByText('iPhone 12')).toBeTruthy();
      expect(getByText('MacBook Pro')).toBeTruthy();
      expect(getByText('connected')).toBeTruthy();
      expect(getByText('disconnected')).toBeTruthy();
    });
  });

  describe('Stats Tab', () => {
    it('displays loading state when no stats provided', () => {
      const { getByText } = render(<ContentSharingHub activeTab="stats" />);
      
      expect(getByText('Loading statistics...')).toBeTruthy();
    });

    it('displays sharing statistics when provided', () => {
      const { getByText } = render(
        <ContentSharingHub
          activeTab="stats"
          sharingStats={mockSharingStats}
        />
      );
      
      expect(getByText('25')).toBeTruthy(); // Total shares
      expect(getByText('23')).toBeTruthy(); // Successful shares
      expect(getByText('2')).toBeTruthy(); // Failed shares
      expect(getByText('3.5s')).toBeTruthy(); // Average time
      expect(getByText('qr_code')).toBeTruthy(); // Most used method
    });

    it('displays recent activity when available', () => {
      const { getByText } = render(
        <ContentSharingHub
          activeTab="stats"
          sharingStats={mockSharingStats}
        />
      );
      
      expect(getByText('QR Code - text')).toBeTruthy();
      expect(getByText('Link Sharing - conversation')).toBeTruthy();
    });

    it('shows no activity message when recent activity is empty', () => {
      const statsWithoutActivity = {
        ...mockSharingStats,
        recentActivity: [],
      };
      
      const { getByText } = render(
        <ContentSharingHub
          activeTab="stats"
          sharingStats={statsWithoutActivity}
        />
      );
      
      expect(getByText('No recent activity')).toBeTruthy();
    });
  });

  describe('Accessibility', () => {
    it('provides accessible tab navigation', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      const shareTab = getByText('Share');
      const sessionsTab = getByText('Sessions');
      const devicesTab = getByText('Devices');
      const statsTab = getByText('Stats');
      
      expect(shareTab).toBeTruthy();
      expect(sessionsTab).toBeTruthy();
      expect(devicesTab).toBeTruthy();
      expect(statsTab).toBeTruthy();
    });

    it('provides accessible sharing method cards', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      const qrCodeCard = getByText('QR Code');
      const linkSharingCard = getByText('Share Link');
      
      expect(qrCodeCard).toBeTruthy();
      expect(linkSharingCard).toBeTruthy();
    });
  });

  describe('Error Handling', () => {
    it('handles service initialization errors gracefully', () => {
      // Component should render even if services fail to initialize
      const { getByText } = render(<ContentSharingHub />);
      
      expect(getByText('Content Sharing Hub')).toBeTruthy();
    });

    it('handles missing props gracefully', () => {
      const { getByText } = render(<ContentSharingHub />);
      
      // Should render with default values
      expect(getByText('Quick Share')).toBeTruthy();
      expect(getByText('No Active Sessions')).toBeTruthy();
    });
  });
});
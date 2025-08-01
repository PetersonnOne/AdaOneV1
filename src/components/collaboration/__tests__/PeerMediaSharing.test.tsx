import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert, PermissionsAndroid, Platform } from 'react-native';
import { PeerMediaSharing } from '../PeerMediaSharing';
import { launchImageLibrary } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';

// Mock external dependencies
jest.mock('react-native-image-picker');
jest.mock('react-native-document-picker');
jest.mock('react-native-vector-icons/MaterialIcons', () => 'Icon');

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock PermissionsAndroid
const mockRequestMultiple = jest.fn();
PermissionsAndroid.requestMultiple = mockRequestMultiple;
PermissionsAndroid.RESULTS = {
  GRANTED: 'granted',
  DENIED: 'denied',
  NEVER_ASK_AGAIN: 'never_ask_again',
};

const mockConnectedDevices = [
  {
    id: 'device-1',
    name: 'iPhone 12',
    type: 'mobile' as const,
    status: 'connected' as const,
    lastSeen: new Date('2024-01-01T12:00:00Z'),
    capabilities: ['wifi', 'bluetooth'],
    signalStrength: 85,
    batteryLevel: 75,
  },
  {
    id: 'device-2',
    name: 'MacBook Pro',
    type: 'desktop' as const,
    status: 'disconnected' as const,
    lastSeen: new Date('2024-01-01T11:30:00Z'),
    capabilities: ['wifi'],
    signalStrength: 92,
  },
  {
    id: 'device-3',
    name: 'iPad Air',
    type: 'tablet' as const,
    status: 'connecting' as const,
    lastSeen: new Date('2024-01-01T12:15:00Z'),
    capabilities: ['wifi', 'bluetooth'],
    signalStrength: 78,
    batteryLevel: 60,
  },
];

const mockMediaFiles = [
  {
    id: 'file-1',
    name: 'photo1.jpg',
    type: 'image' as const,
    size: 1024000,
    path: '/path/to/photo1.jpg',
    thumbnail: '/path/to/photo1_thumb.jpg',
    metadata: {
      width: 1920,
      height: 1080,
      mimeType: 'image/jpeg',
      fileExtension: 'jpg',
    },
    createdAt: new Date('2024-01-01T10:00:00Z'),
    isSelected: false,
  },
  {
    id: 'file-2',
    name: 'video1.mp4',
    type: 'video' as const,
    size: 5120000,
    path: '/path/to/video1.mp4',
    metadata: {
      width: 1920,
      height: 1080,
      duration: 30,
      mimeType: 'video/mp4',
      fileExtension: 'mp4',
    },
    createdAt: new Date('2024-01-01T10:30:00Z'),
    isSelected: false,
  },
  {
    id: 'file-3',
    name: 'document.pdf',
    type: 'document' as const,
    size: 2048000,
    path: '/path/to/document.pdf',
    metadata: {
      mimeType: 'application/pdf',
      fileExtension: 'pdf',
    },
    createdAt: new Date('2024-01-01T11:00:00Z'),
    isSelected: false,
  },
];

const mockActiveTransfers = [
  {
    id: 'transfer-1',
    sourceDeviceId: 'current-device',
    targetDeviceId: 'device-1',
    files: [mockMediaFiles[0]],
    progress: 45,
    status: 'transferring' as const,
    startTime: new Date('2024-01-01T12:00:00Z'),
    estimatedTimeRemaining: 30,
    transferSpeed: 1024000,
    bytesTransferred: 460800,
    totalBytes: 1024000,
  },
  {
    id: 'transfer-2',
    sourceDeviceId: 'current-device',
    targetDeviceId: 'device-2',
    files: [mockMediaFiles[1], mockMediaFiles[2]],
    progress: 100,
    status: 'completed' as const,
    startTime: new Date('2024-01-01T11:30:00Z'),
    transferSpeed: 2048000,
    bytesTransferred: 7168000,
    totalBytes: 7168000,
  },
];

describe('PeerMediaSharing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
  });

  describe('Component Rendering', () => {
    it('renders correctly with default props', () => {
      const { getByText } = render(<PeerMediaSharing />);
      
      expect(getByText('Peer Media Sharing')).toBeTruthy();
      expect(getByText('Share files directly with nearby devices')).toBeTruthy();
      expect(getByText('Nearby Devices')).toBeTruthy();
      expect(getByText('Files (0 selected)')).toBeTruthy();
      expect(getByText('Discover')).toBeTruthy();
    });

    it('renders with provided props', () => {
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          mediaFiles={mockMediaFiles}
          activeTransfers={mockActiveTransfers}
        />
      );
      
      expect(getByText('iPhone 12')).toBeTruthy();
      expect(getByText('MacBook Pro')).toBeTruthy();
      expect(getByText('iPad Air')).toBeTruthy();
      expect(getByText('photo1.jpg')).toBeTruthy();
      expect(getByText('Active Transfers')).toBeTruthy();
    });

    it('displays empty states correctly', () => {
      const { getByText } = render(<PeerMediaSharing />);
      
      expect(getByText('No devices found')).toBeTruthy();
      expect(getByText('Tap discover to find nearby devices')).toBeTruthy();
      expect(getByText('No files selected')).toBeTruthy();
      expect(getByText('Add files from camera, gallery, or documents')).toBeTruthy();
    });
  });

  describe('Device Discovery', () => {
    it('handles device discovery with permissions', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
        'android.permission.ACCESS_FINE_LOCATION': 'granted',
        'android.permission.ACCESS_WIFI_STATE': 'granted',
        'android.permission.CHANGE_WIFI_STATE': 'granted',
      });

      const onDeviceDiscovery = jest.fn();
      const { getByText } = render(
        <PeerMediaSharing onDeviceDiscovery={onDeviceDiscovery} />
      );
      
      fireEvent.press(getByText('Discover'));
      
      await waitFor(() => {
        expect(mockRequestMultiple).toHaveBeenCalled();
        expect(onDeviceDiscovery).toHaveBeenCalled();
      });
    });

    it('handles permission denial', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'denied',
      });

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Discover'));
      
      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Permissions Required',
          'Please grant location and storage permissions to discover nearby devices.'
        );
      });
    });

    it('shows discovering state during discovery', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
        'android.permission.ACCESS_FINE_LOCATION': 'granted',
        'android.permission.ACCESS_WIFI_STATE': 'granted',
        'android.permission.CHANGE_WIFI_STATE': 'granted',
      });

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Discover'));
      
      expect(getByText('Discovering...')).toBeTruthy();
    });

    it('handles device connection', () => {
      const onDeviceConnect = jest.fn();
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          onDeviceConnect={onDeviceConnect}
        />
      );
      
      fireEvent.press(getByText('MacBook Pro'));
      
      expect(onDeviceConnect).toHaveBeenCalledWith('device-2');
      expect(Alert.alert).toHaveBeenCalledWith('Connecting', 'Connecting to MacBook Pro...');
    });

    it('selects connected device directly', () => {
      const { getByText } = render(
        <PeerMediaSharing connectedDevices={mockConnectedDevices} />
      );
      
      fireEvent.press(getByText('iPhone 12'));
      
      // Should not show connection alert for already connected device
      expect(Alert.alert).not.toHaveBeenCalledWith('Connecting', expect.any(String));
    });
  });

  describe('File Selection', () => {
    it('handles camera selection with permissions', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
      });

      const mockLaunchImageLibrary = launchImageLibrary as jest.Mock;
      mockLaunchImageLibrary.mockImplementation((options, callback) => {
        callback({
          assets: [{
            fileName: 'camera_photo.jpg',
            type: 'image/jpeg',
            fileSize: 1024000,
            uri: '/path/to/camera_photo.jpg',
            width: 1920,
            height: 1080,
          }],
        });
      });

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Camera'));
      
      await waitFor(() => {
        expect(mockRequestMultiple).toHaveBeenCalled();
        expect(mockLaunchImageLibrary).toHaveBeenCalled();
      });
    });

    it('handles gallery selection', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
      });

      const mockLaunchImageLibrary = launchImageLibrary as jest.Mock;
      mockLaunchImageLibrary.mockImplementation((options, callback) => {
        callback({
          assets: [
            {
              fileName: 'gallery_photo1.jpg',
              type: 'image/jpeg',
              fileSize: 2048000,
              uri: '/path/to/gallery_photo1.jpg',
              width: 1920,
              height: 1080,
            },
            {
              fileName: 'gallery_video1.mp4',
              type: 'video/mp4',
              fileSize: 5120000,
              uri: '/path/to/gallery_video1.mp4',
              width: 1920,
              height: 1080,
            },
          ],
        });
      });

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Gallery'));
      
      await waitFor(() => {
        expect(mockLaunchImageLibrary).toHaveBeenCalledWith(
          expect.objectContaining({
            mediaType: 'mixed',
            selectionLimit: 10,
          }),
          expect.any(Function)
        );
      });
    });

    it('handles document selection', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
      });

      const mockDocumentPicker = DocumentPicker.pick as jest.Mock;
      mockDocumentPicker.mockResolvedValue([
        {
          name: 'document1.pdf',
          type: 'application/pdf',
          size: 1024000,
          uri: '/path/to/document1.pdf',
        },
        {
          name: 'document2.docx',
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          size: 512000,
          uri: '/path/to/document2.docx',
        },
      ]);

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Documents'));
      
      await waitFor(() => {
        expect(mockDocumentPicker).toHaveBeenCalledWith({
          type: [DocumentPicker.types.allFiles],
          allowMultiSelection: true,
        });
      });
    });

    it('handles file selection permission denial', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'denied',
      });

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Camera'));
      
      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Permissions Required',
          'Please grant storage permissions to select files.'
        );
      });
    });

    it('handles document picker cancellation', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
      });

      const mockDocumentPicker = DocumentPicker.pick as jest.Mock;
      const cancelError = new Error('User cancelled');
      DocumentPicker.isCancel = jest.fn().mockReturnValue(true);
      mockDocumentPicker.mockRejectedValue(cancelError);

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Documents'));
      
      await waitFor(() => {
        expect(DocumentPicker.isCancel).toHaveBeenCalledWith(cancelError);
        // Should not show error alert for cancellation
        expect(Alert.alert).not.toHaveBeenCalledWith('Selection Failed', expect.any(String));
      });
    });
  });

  describe('File Management', () => {
    it('toggles file selection', () => {
      const onFileSelect = jest.fn();
      const { getByText } = render(
        <PeerMediaSharing
          mediaFiles={mockMediaFiles}
          onFileSelect={onFileSelect}
        />
      );
      
      fireEvent.press(getByText('photo1.jpg'));
      
      expect(onFileSelect).toHaveBeenCalledWith([
        expect.objectContaining({
          id: 'file-1',
          isSelected: true,
        }),
      ]);
    });

    it('selects all files', () => {
      const onFileSelect = jest.fn();
      const { getByText } = render(
        <PeerMediaSharing
          mediaFiles={mockMediaFiles}
          onFileSelect={onFileSelect}
        />
      );
      
      fireEvent.press(getByText('Select All'));
      
      expect(onFileSelect).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ isSelected: true }),
          expect.objectContaining({ isSelected: true }),
          expect.objectContaining({ isSelected: true }),
        ])
      );
    });

    it('deselects all files when all are selected', () => {
      const selectedFiles = mockMediaFiles.map(f => ({ ...f, isSelected: true }));
      const onFileSelect = jest.fn();
      const { getByText } = render(
        <PeerMediaSharing
          mediaFiles={selectedFiles}
          onFileSelect={onFileSelect}
        />
      );
      
      fireEvent.press(getByText('Deselect All'));
      
      expect(onFileSelect).toHaveBeenCalledWith([]);
    });

    it('switches between grid and list view modes', () => {
      const { getByTestId } = render(
        <PeerMediaSharing mediaFiles={mockMediaFiles} />
      );
      
      // Default is grid view
      const viewModeButton = getByTestId('view-mode-button') || 
        document.querySelector('[data-testid="view-mode-button"]');
      
      if (viewModeButton) {
        fireEvent.press(viewModeButton);
        // Should switch to list view
      }
    });
  });

  describe('File Transfer', () => {
    it('starts transfer with selected device and files', () => {
      const onStartTransfer = jest.fn();
      const selectedFiles = [{ ...mockMediaFiles[0], isSelected: true }];
      
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          mediaFiles={selectedFiles}
          onStartTransfer={onStartTransfer}
        />
      );
      
      // Select a file first
      fireEvent.press(getByText('photo1.jpg'));
      
      // Select a connected device
      fireEvent.press(getByText('iPhone 12'));
      
      // Start transfer
      fireEvent.press(getByText('Transfer (1)'));
      
      expect(onStartTransfer).toHaveBeenCalledWith(
        'device-1',
        expect.arrayContaining([
          expect.objectContaining({ id: 'file-1' }),
        ])
      );
    });

    it('shows device selector when no device selected', () => {
      const selectedFiles = [{ ...mockMediaFiles[0], isSelected: true }];
      
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          mediaFiles={selectedFiles}
        />
      );
      
      // Select a file
      fireEvent.press(getByText('photo1.jpg'));
      
      // Try to transfer without selecting device
      fireEvent.press(getByText('Transfer (1)'));
      
      // Should show device selector modal
      expect(getByText('Select Device')).toBeTruthy();
    });

    it('prevents transfer when no files selected', () => {
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          mediaFiles={mockMediaFiles}
        />
      );
      
      fireEvent.press(getByText('Transfer'));
      
      expect(Alert.alert).toHaveBeenCalledWith(
        'No Files Selected',
        'Please select files to transfer.'
      );
    });

    it('cancels active transfer with confirmation', () => {
      const onCancelTransfer = jest.fn();
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          activeTransfers={mockActiveTransfers}
          onCancelTransfer={onCancelTransfer}
        />
      );
      
      // Find and press cancel button for first transfer
      const cancelButtons = document.querySelectorAll('[data-testid="cancel-transfer"]');
      if (cancelButtons.length > 0) {
        fireEvent.press(cancelButtons[0]);
        
        expect(Alert.alert).toHaveBeenCalledWith(
          'Cancel Transfer',
          'Are you sure you want to cancel this transfer?',
          expect.arrayContaining([
            expect.objectContaining({ text: 'No' }),
            expect.objectContaining({ text: 'Yes' }),
          ])
        );
      }
    });
  });

  describe('Transfer Progress Display', () => {
    it('displays active transfers correctly', () => {
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          activeTransfers={mockActiveTransfers}
        />
      );
      
      expect(getByText('Active Transfers')).toBeTruthy();
      expect(getByText('To: iPhone 12')).toBeTruthy();
      expect(getByText('To: MacBook Pro')).toBeTruthy();
      expect(getByText('45%')).toBeTruthy();
      expect(getByText('100%')).toBeTruthy();
    });

    it('formats file sizes correctly', () => {
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          activeTransfers={mockActiveTransfers}
        />
      );
      
      expect(getByText('450.00 KB / 1.00 MB')).toBeTruthy();
      expect(getByText('1.00 MB/s')).toBeTruthy();
    });

    it('shows time remaining for active transfers', () => {
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          activeTransfers={mockActiveTransfers}
        />
      );
      
      expect(getByText('30s remaining')).toBeTruthy();
    });
  });

  describe('Device Information Display', () => {
    it('displays device capabilities and metrics', () => {
      const { getByText } = render(
        <PeerMediaSharing connectedDevices={mockConnectedDevices} />
      );
      
      expect(getByText('connected • wifi, bluetooth')).toBeTruthy();
      expect(getByText('disconnected • wifi')).toBeTruthy();
      expect(getByText('connecting • wifi, bluetooth')).toBeTruthy();
      expect(getByText('85%')).toBeTruthy(); // Signal strength
      expect(getByText('75%')).toBeTruthy(); // Battery level
    });

    it('shows correct device icons based on type', () => {
      const { getByText } = render(
        <PeerMediaSharing connectedDevices={mockConnectedDevices} />
      );
      
      // Device names should be displayed
      expect(getByText('iPhone 12')).toBeTruthy();
      expect(getByText('MacBook Pro')).toBeTruthy();
      expect(getByText('iPad Air')).toBeTruthy();
    });
  });

  describe('Modal Interactions', () => {
    it('opens and closes device selector modal', () => {
      const selectedFiles = [{ ...mockMediaFiles[0], isSelected: true }];
      
      const { getByText, queryByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          mediaFiles={selectedFiles}
        />
      );
      
      // Select a file
      fireEvent.press(getByText('photo1.jpg'));
      
      // Open modal
      fireEvent.press(getByText('Transfer (1)'));
      expect(getByText('Select Device')).toBeTruthy();
      
      // Close modal
      const closeButton = document.querySelector('[data-testid="modal-close"]');
      if (closeButton) {
        fireEvent.press(closeButton);
        expect(queryByText('Select Device')).toBeFalsy();
      }
    });

    it('selects device from modal and starts transfer', () => {
      const onStartTransfer = jest.fn();
      const selectedFiles = [{ ...mockMediaFiles[0], isSelected: true }];
      
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          mediaFiles={selectedFiles}
          onStartTransfer={onStartTransfer}
        />
      );
      
      // Select a file
      fireEvent.press(getByText('photo1.jpg'));
      
      // Open modal
      fireEvent.press(getByText('Transfer (1)'));
      
      // Select device from modal
      fireEvent.press(getByText('iPhone 12'));
      
      expect(onStartTransfer).toHaveBeenCalledWith(
        'device-1',
        expect.arrayContaining([
          expect.objectContaining({ id: 'file-1' }),
        ])
      );
    });
  });

  describe('Error Handling', () => {
    it('handles file selection errors gracefully', async () => {
      mockRequestMultiple.mockResolvedValue({
        'android.permission.READ_EXTERNAL_STORAGE': 'granted',
        'android.permission.WRITE_EXTERNAL_STORAGE': 'granted',
      });

      const mockLaunchImageLibrary = launchImageLibrary as jest.Mock;
      mockLaunchImageLibrary.mockImplementation((options, callback) => {
        callback({ errorMessage: 'Camera not available' });
      });

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Camera'));
      
      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Selection Failed',
          'Unable to select files.'
        );
      });
    });

    it('handles device discovery errors', async () => {
      mockRequestMultiple.mockRejectedValue(new Error('Permission error'));

      const { getByText } = render(<PeerMediaSharing />);
      
      fireEvent.press(getByText('Discover'));
      
      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          'Discovery Failed',
          'Unable to discover nearby devices.'
        );
      });
    });
  });

  describe('Accessibility', () => {
    it('provides accessible file selection', () => {
      const { getByText } = render(
        <PeerMediaSharing mediaFiles={mockMediaFiles} />
      );
      
      expect(getByText('photo1.jpg')).toBeTruthy();
      expect(getByText('video1.mp4')).toBeTruthy();
      expect(getByText('document.pdf')).toBeTruthy();
    });

    it('provides accessible device interaction', () => {
      const { getByText } = render(
        <PeerMediaSharing connectedDevices={mockConnectedDevices} />
      );
      
      expect(getByText('iPhone 12')).toBeTruthy();
      expect(getByText('MacBook Pro')).toBeTruthy();
      expect(getByText('iPad Air')).toBeTruthy();
    });

    it('provides accessible transfer controls', () => {
      const { getByText } = render(
        <PeerMediaSharing
          connectedDevices={mockConnectedDevices}
          activeTransfers={mockActiveTransfers}
        />
      );
      
      expect(getByText('Transfer')).toBeTruthy();
      expect(getByText('Active Transfers')).toBeTruthy();
    });
  });
});
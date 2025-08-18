import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Modal,
  Dimensions,
  ActivityIndicator,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary, MediaType } from 'react-native-image-picker';
import DocumentPicker from 'react-native-document-picker';

interface PeerMediaSharingProps {
  connectedDevices?: ConnectedDevice[];
  mediaFiles?: MediaFile[];
  activeTransfers?: FileTransfer[];
  onFileSelect?: (files: MediaFile[]) => void;
  onStartTransfer?: (deviceId: string, files: MediaFile[]) => void;
  onCancelTransfer?: (transferId: string) => void;
  onDeviceDiscovery?: () => void;
  onDeviceConnect?: (deviceId: string) => void;
}

interface ConnectedDevice {
  id: string;
  name: string;
  type: 'mobile' | 'tablet' | 'desktop';
  status: 'connected' | 'connecting' | 'disconnected';
  lastSeen: Date;
  capabilities: string[];
  signalStrength?: number;
  batteryLevel?: number;
}

interface MediaFile {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'document';
  size: number;
  path: string;
  thumbnail?: string;
  metadata: MediaMetadata;
  createdAt: Date;
  isSelected?: boolean;
}

interface MediaMetadata {
  width?: number;
  height?: number;
  duration?: number;
  mimeType: string;
  fileExtension: string;
}

interface FileTransfer {
  id: string;
  sourceDeviceId: string;
  targetDeviceId: string;
  files: MediaFile[];
  progress: number;
  status: 'pending' | 'transferring' | 'completed' | 'failed' | 'cancelled';
  startTime: Date;
  estimatedTimeRemaining?: number;
  transferSpeed: number;
  bytesTransferred: number;
  totalBytes: number;
}

const { width, height } = Dimensions.get('window');

export const PeerMediaSharing: React.FC<PeerMediaSharingProps> = ({
  connectedDevices = [],
  mediaFiles = [],
  activeTransfers = [],
  onFileSelect,
  onStartTransfer,
  onCancelTransfer,
  onDeviceDiscovery,
  onDeviceConnect,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<MediaFile[]>([]);
  const [localMediaFiles, setLocalMediaFiles] = useState<MediaFile[]>(mediaFiles);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [showFileSelector, setShowFileSelector] = useState(false);
  const [showDeviceSelector, setShowDeviceSelector] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<ConnectedDevice | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    setLocalMediaFiles(mediaFiles);
  }, [mediaFiles]);

  useEffect(() => {
    if (selectedFiles.length > 0) {
      onFileSelect?.(selectedFiles);
    }
  }, [selectedFiles, onFileSelect]);

  const requestPermissions = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_WIFI_STATE,
          PermissionsAndroid.PERMISSIONS.CHANGE_WIFI_STATE,
        ]);

        return Object.values(granted).every(
          permission => permission === PermissionsAndroid.RESULTS.GRANTED
        );
      } catch (error) {
        console.error('Permission request failed:', error);
        return false;
      }
    }
    return true;
  };

  const handleDeviceDiscovery = async () => {
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) {
      Alert.alert(
        'Permissions Required',
        'Please grant location and storage permissions to discover nearby devices.'
      );
      return;
    }

    setIsDiscovering(true);
    try {
      onDeviceDiscovery?.();
      // Simulate discovery process
      setTimeout(() => {
        setIsDiscovering(false);
      }, 3000);
    } catch (error) {
      setIsDiscovering(false);
      Alert.alert('Discovery Failed', 'Unable to discover nearby devices.');
    }
  };

  const handleDeviceConnect = async (device: ConnectedDevice) => {
    if (device.status === 'connected') {
      setSelectedDevice(device);
      setShowDeviceSelector(false);
      return;
    }

    try {
      onDeviceConnect?.(device.id);
      Alert.alert('Connecting', `Connecting to ${device.name}...`);
    } catch (error) {
      Alert.alert('Connection Failed', `Unable to connect to ${device.name}`);
    }
  };

  const handleFileSelection = async (type: 'camera' | 'gallery' | 'document') => {
    const hasPermissions = await requestPermissions();
    if (!hasPermissions) {
      Alert.alert(
        'Permissions Required',
        'Please grant storage permissions to select files.'
      );
      return;
    }

    try {
      switch (type) {
        case 'camera':
          await selectFromCamera();
          break;
        case 'gallery':
          await selectFromGallery();
          break;
        case 'document':
          await selectDocuments();
          break;
      }
    } catch (error) {
      console.error('File selection error:', error);
      Alert.alert('Selection Failed', 'Unable to select files.');
    }
  };

  const selectFromCamera = async () => {
    const options = {
      mediaType: 'mixed' as MediaType,
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
    };

    launchImageLibrary(options, (response) => {
      if (response.assets && response.assets.length > 0) {
        const newFiles = response.assets.map((asset, index) => ({
          id: `camera-${Date.now()}-${index}`,
          name: asset.fileName || `camera-${Date.now()}.jpg`,
          type: asset.type?.startsWith('video') ? 'video' as const : 'image' as const,
          size: asset.fileSize || 0,
          path: asset.uri || '',
          thumbnail: asset.uri,
          metadata: {
            width: asset.width,
            height: asset.height,
            mimeType: asset.type || 'image/jpeg',
            fileExtension: asset.fileName?.split('.').pop() || 'jpg',
          },
          createdAt: new Date(),
          isSelected: false,
        }));

        setLocalMediaFiles(prev => [...prev, ...newFiles]);
      }
    });
  };

  const selectFromGallery = async () => {
    const options = {
      mediaType: 'mixed' as MediaType,
      selectionLimit: 10,
      includeBase64: false,
    };

    launchImageLibrary(options, (response) => {
      if (response.assets && response.assets.length > 0) {
        const newFiles = response.assets.map((asset, index) => ({
          id: `gallery-${Date.now()}-${index}`,
          name: asset.fileName || `gallery-${Date.now()}.jpg`,
          type: asset.type?.startsWith('video') ? 'video' as const : 'image' as const,
          size: asset.fileSize || 0,
          path: asset.uri || '',
          thumbnail: asset.uri,
          metadata: {
            width: asset.width,
            height: asset.height,
            mimeType: asset.type || 'image/jpeg',
            fileExtension: asset.fileName?.split('.').pop() || 'jpg',
          },
          createdAt: new Date(),
          isSelected: false,
        }));

        setLocalMediaFiles(prev => [...prev, ...newFiles]);
      }
    });
  };

  const selectDocuments = async () => {
    try {
      const results = await DocumentPicker.pick({
        type: [DocumentPicker.types.allFiles],
        allowMultiSelection: true,
      });

      const newFiles = results.map((result, index) => ({
        id: `doc-${Date.now()}-${index}`,
        name: result.name,
        type: 'document' as const,
        size: result.size || 0,
        path: result.uri,
        metadata: {
          mimeType: result.type || 'application/octet-stream',
          fileExtension: result.name.split('.').pop() || '',
        },
        createdAt: new Date(),
        isSelected: false,
      }));

      setLocalMediaFiles(prev => [...prev, ...newFiles]);
    } catch (error) {
      if (!DocumentPicker.isCancel(error)) {
        console.error('Document picker error:', error);
      }
    }
  };

  const toggleFileSelection = (file: MediaFile) => {
    const updatedFiles = localMediaFiles.map(f =>
      f.id === file.id ? { ...f, isSelected: !f.isSelected } : f
    );
    setLocalMediaFiles(updatedFiles);
    
    const selected = updatedFiles.filter(f => f.isSelected);
    setSelectedFiles(selected);
  };

  const selectAllFiles = () => {
    const allSelected = localMediaFiles.every(f => f.isSelected);
    const updatedFiles = localMediaFiles.map(f => ({ ...f, isSelected: !allSelected }));
    setLocalMediaFiles(updatedFiles);
    
    const selected = allSelected ? [] : updatedFiles;
    setSelectedFiles(selected);
  };

  const handleStartTransfer = () => {
    if (selectedFiles.length === 0) {
      Alert.alert('No Files Selected', 'Please select files to transfer.');
      return;
    }

    if (!selectedDevice) {
      setShowDeviceSelector(true);
      return;
    }

    onStartTransfer?.(selectedDevice.id, selectedFiles);
    setSelectedFiles([]);
    setLocalMediaFiles(prev => prev.map(f => ({ ...f, isSelected: false })));
    Alert.alert('Transfer Started', `Transferring ${selectedFiles.length} files to ${selectedDevice.name}`);
  };

  const handleCancelTransfer = (transfer: FileTransfer) => {
    Alert.alert(
      'Cancel Transfer',
      'Are you sure you want to cancel this transfer?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: () => onCancelTransfer?.(transfer.id),
        },
      ]
    );
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatTransferSpeed = (bytesPerSecond: number): string => {
    return formatFileSize(bytesPerSecond) + '/s';
  };

  const formatTimeRemaining = (seconds: number): string => {
    if (seconds < 60) return `${Math.round(seconds)}s`;
    if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
    return `${Math.round(seconds / 3600)}h`;
  };

  const getFileIcon = (type: string): string => {
    switch (type) {
      case 'image': return 'image';
      case 'video': return 'videocam';
      case 'audio': return 'audiotrack';
      case 'document': return 'description';
      default: return 'insert-drive-file';
    }
  };

  const getDeviceIcon = (type: string): string => {
    switch (type) {
      case 'mobile': return 'smartphone';
      case 'tablet': return 'tablet';
      case 'desktop': return 'computer';
      default: return 'device-unknown';
    }
  };

  const renderFileItem = (file: MediaFile) => {
    if (viewMode === 'grid') {
      return (
        <TouchableOpacity
          key={file.id}
          style={[styles.gridFileItem, file.isSelected && styles.selectedFileItem]}
          onPress={() => toggleFileSelection(file)}
        >
          {file.type === 'image' && file.thumbnail ? (
            <Image source={{ uri: file.thumbnail }} style={styles.fileThumbnail} />
          ) : (
            <View style={styles.fileIconContainer}>
              <Icon name={getFileIcon(file.type)} size={32} color="#007AFF" />
            </View>
          )}
          
          {file.isSelected && (
            <View style={styles.selectionOverlay}>
              <Icon name="check-circle" size={24} color="#007AFF" />
            </View>
          )}
          
          <Text style={styles.fileName} numberOfLines={2}>
            {file.name}
          </Text>
          <Text style={styles.fileSize}>
            {formatFileSize(file.size)}
          </Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        key={file.id}
        style={[styles.listFileItem, file.isSelected && styles.selectedListItem]}
        onPress={() => toggleFileSelection(file)}
      >
        <View style={styles.fileInfo}>
          {file.type === 'image' && file.thumbnail ? (
            <Image source={{ uri: file.thumbnail }} style={styles.listThumbnail} />
          ) : (
            <View style={styles.listIconContainer}>
              <Icon name={getFileIcon(file.type)} size={24} color="#007AFF" />
            </View>
          )}
          
          <View style={styles.fileDetails}>
            <Text style={styles.listFileName} numberOfLines={1}>
              {file.name}
            </Text>
            <Text style={styles.listFileSize}>
              {formatFileSize(file.size)} • {file.type.toUpperCase()}
            </Text>
          </View>
        </View>
        
        {file.isSelected && (
          <Icon name="check-circle" size={24} color="#007AFF" />
        )}
      </TouchableOpacity>
    );
  };

  const renderDeviceItem = (device: ConnectedDevice) => (
    <TouchableOpacity
      key={device.id}
      style={styles.deviceItem}
      onPress={() => handleDeviceConnect(device)}
    >
      <View style={styles.deviceInfo}>
        <Icon name={getDeviceIcon(device.type)} size={24} color="#007AFF" />
        <View style={styles.deviceDetails}>
          <Text style={styles.deviceName}>{device.name}</Text>
          <Text style={styles.deviceStatus}>
            {device.status} • {device.capabilities.join(', ')}
          </Text>
        </View>
      </View>
      
      <View style={styles.deviceMetrics}>
        {device.signalStrength && (
          <View style={styles.signalStrength}>
            <Icon name="signal-wifi-4-bar" size={16} color="#666" />
            <Text style={styles.metricText}>{device.signalStrength}%</Text>
          </View>
        )}
        {device.batteryLevel && (
          <View style={styles.batteryLevel}>
            <Icon name="battery-std" size={16} color="#666" />
            <Text style={styles.metricText}>{device.batteryLevel}%</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderTransferItem = (transfer: FileTransfer) => (
    <View key={transfer.id} style={styles.transferItem}>
      <View style={styles.transferHeader}>
        <Text style={styles.transferTitle}>
          To: {connectedDevices.find(d => d.id === transfer.targetDeviceId)?.name || 'Unknown Device'}
        </Text>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => handleCancelTransfer(transfer)}
        >
          <Icon name="close" size={20} color="#F44336" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.transferProgress}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${transfer.progress}%` }]} />
        </View>
        <Text style={styles.progressText}>{Math.round(transfer.progress)}%</Text>
      </View>
      
      <View style={styles.transferStats}>
        <Text style={styles.transferStat}>
          {formatFileSize(transfer.bytesTransferred)} / {formatFileSize(transfer.totalBytes)}
        </Text>
        <Text style={styles.transferStat}>
          {formatTransferSpeed(transfer.transferSpeed)}
        </Text>
        {transfer.estimatedTimeRemaining && (
          <Text style={styles.transferStat}>
            {formatTimeRemaining(transfer.estimatedTimeRemaining)} remaining
          </Text>
        )}
      </View>
      
      <Text style={styles.transferFiles}>
        {transfer.files.length} files • {transfer.status}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Peer Media Sharing</Text>
        <Text style={styles.subtitle}>
          Share files directly with nearby devices
        </Text>
      </View>

      {/* Device Discovery */}
      <View style={styles.discoverySection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Nearby Devices</Text>
          <TouchableOpacity
            style={[styles.discoveryButton, isDiscovering && styles.discoveryButtonActive]}
            onPress={handleDeviceDiscovery}
            disabled={isDiscovering}
          >
            {isDiscovering ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Icon name="search" size={20} color="#FFFFFF" />
            )}
            <Text style={styles.discoveryButtonText}>
              {isDiscovering ? 'Discovering...' : 'Discover'}
            </Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.devicesScroll}>
          {connectedDevices.length === 0 ? (
            <View style={styles.noDevicesContainer}>
              <Icon name="devices" size={48} color="#CCC" />
              <Text style={styles.noDevicesText}>No devices found</Text>
              <Text style={styles.noDevicesSubtext}>
                Tap discover to find nearby devices
              </Text>
            </View>
          ) : (
            connectedDevices.map(renderDeviceItem)
          )}
        </ScrollView>
      </View>

      {/* File Selection */}
      <View style={styles.fileSection}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Files ({selectedFiles.length} selected)
          </Text>
          <View style={styles.fileControls}>
            <TouchableOpacity
              style={styles.viewModeButton}
              onPress={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            >
              <Icon name={viewMode === 'grid' ? 'view-list' : 'view-module'} size={20} color="#007AFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.selectAllButton}
              onPress={selectAllFiles}
            >
              <Text style={styles.selectAllText}>
                {localMediaFiles.every(f => f.isSelected) ? 'Deselect All' : 'Select All'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.addFilesSection}>
          <TouchableOpacity
            style={styles.addFileButton}
            onPress={() => handleFileSelection('camera')}
          >
            <Icon name="camera-alt" size={20} color="#007AFF" />
            <Text style={styles.addFileText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addFileButton}
            onPress={() => handleFileSelection('gallery')}
          >
            <Icon name="photo-library" size={20} color="#007AFF" />
            <Text style={styles.addFileText}>Gallery</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addFileButton}
            onPress={() => handleFileSelection('document')}
          >
            <Icon name="folder" size={20} color="#007AFF" />
            <Text style={styles.addFileText}>Documents</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.filesContainer}>
          {localMediaFiles.length === 0 ? (
            <View style={styles.noFilesContainer}>
              <Icon name="insert-drive-file" size={48} color="#CCC" />
              <Text style={styles.noFilesText}>No files selected</Text>
              <Text style={styles.noFilesSubtext}>
                Add files from camera, gallery, or documents
              </Text>
            </View>
          ) : (
            <View style={viewMode === 'grid' ? styles.filesGrid : styles.filesList}>
              {localMediaFiles.map(renderFileItem)}
            </View>
          )}
        </ScrollView>
      </View>

      {/* Active Transfers */}
      {activeTransfers.length > 0 && (
        <View style={styles.transfersSection}>
          <Text style={styles.sectionTitle}>Active Transfers</Text>
          <ScrollView style={styles.transfersList}>
            {activeTransfers.map(renderTransferItem)}
          </ScrollView>
        </View>
      )}

      {/* Transfer Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.transferButton,
            selectedFiles.length === 0 && styles.transferButtonDisabled,
          ]}
          onPress={handleStartTransfer}
          disabled={selectedFiles.length === 0}
        >
          <Icon name="send" size={20} color="#FFFFFF" />
          <Text style={styles.transferButtonText}>
            Transfer {selectedFiles.length > 0 ? `(${selectedFiles.length})` : ''}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Device Selector Modal */}
      <Modal
        visible={showDeviceSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDeviceSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Device</Text>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => setShowDeviceSelector(false)}
              >
                <Icon name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalDevicesList}>
              {connectedDevices.filter(d => d.status === 'connected').map(device => (
                <TouchableOpacity
                  key={device.id}
                  style={styles.modalDeviceItem}
                  onPress={() => {
                    setSelectedDevice(device);
                    setShowDeviceSelector(false);
                    handleStartTransfer();
                  }}
                >
                  <Icon name={getDeviceIcon(device.type)} size={24} color="#007AFF" />
                  <Text style={styles.modalDeviceName}>{device.name}</Text>
                  <Icon name="chevron-right" size={20} color="#CCC" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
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
  discoverySection: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  discoveryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  discoveryButtonActive: {
    backgroundColor: '#0056CC',
  },
  discoveryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  devicesScroll: {
    paddingLeft: 20,
  },
  noDevicesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 60,
  },
  noDevicesText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
    marginTop: 12,
    marginBottom: 4,
  },
  noDevicesSubtext: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
  },
  deviceItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    width: 200,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  deviceDetails: {
    marginLeft: 12,
    flex: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  deviceStatus: {
    fontSize: 12,
    color: '#666666',
    textTransform: 'capitalize',
  },
  deviceMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  signalStrength: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  batteryLevel: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 4,
  },
  fileSection: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    marginTop: 8,
  },
  fileControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewModeButton: {
    padding: 8,
    marginRight: 12,
  },
  selectAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#E3F2FD',
  },
  selectAllText: {
    fontSize: 14,
    color: '#1976D2',
    fontWeight: '500',
  },
  addFilesSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  addFileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
  },
  addFileText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
    marginLeft: 6,
  },
  filesContainer: {
    flex: 1,
    padding: 16,
  },
  noFilesContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  noFilesText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666666',
    marginTop: 12,
    marginBottom: 4,
  },
  noFilesSubtext: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
  },
  filesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  filesList: {
    flex: 1,
  },
  gridFileItem: {
    width: (width - 48) / 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E5E5',
    position: 'relative',
  },
  selectedFileItem: {
    borderColor: '#007AFF',
    borderWidth: 2,
    backgroundColor: '#F0F8FF',
  },
  fileThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 4,
    marginBottom: 8,
  },
  fileIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 4,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  selectionOverlay: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 2,
  },
  fileName: {
    fontSize: 12,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 2,
  },
  fileSize: {
    fontSize: 10,
    color: '#666666',
  },
  listFileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  selectedListItem: {
    borderColor: '#007AFF',
    borderWidth: 2,
    backgroundColor: '#F0F8FF',
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  listThumbnail: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 12,
  },
  listIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fileDetails: {
    flex: 1,
  },
  listFileName: {
    fontSize: 16,
    color: '#1A1A1A',
    marginBottom: 2,
  },
  listFileSize: {
    fontSize: 12,
    color: '#666666',
  },
  transfersSection: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    padding: 16,
    maxHeight: 200,
  },
  transfersList: {
    marginTop: 12,
  },
  transferItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
  },
  transferHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  transferTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  cancelButton: {
    padding: 4,
  },
  transferProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#666666',
    minWidth: 35,
    textAlign: 'right',
  },
  transferStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  transferStat: {
    fontSize: 12,
    color: '#666666',
  },
  transferFiles: {
    fontSize: 12,
    color: '#999999',
  },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    padding: 16,
  },
  transferButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 16,
  },
  transferButtonDisabled: {
    backgroundColor: '#CCC',
  },
  transferButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
  },
  modalCloseButton: {
    padding: 4,
  },
  modalDevicesList: {
    flex: 1,
    padding: 16,
  },
  modalDeviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    marginBottom: 8,
  },
  modalDeviceName: {
    fontSize: 16,
    color: '#1A1A1A',
    marginLeft: 12,
    flex: 1,
  },
});

export default PeerMediaSharing;
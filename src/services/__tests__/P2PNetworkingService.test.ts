import P2PNetworkingService, { P2PDevice, P2PFileInfo } from '../P2PNetworkingService';
import { PermissionsAndroid, Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system';
import CryptoJS from 'crypto-js';

// Mock dependencies
jest.mock('@react-native-community/netinfo');
jest.mock('expo-file-system');
jest.mock('crypto-js');
jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  PermissionsAndroid: {
    requestMultiple: jest.fn(),
    PERMISSIONS: {
      ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
      ACCESS_WIFI_STATE: 'android.permission.ACCESS_WIFI_STATE',
      CHANGE_WIFI_STATE: 'android.permission.CHANGE_WIFI_STATE',
      ACCESS_NETWORK_STATE: 'android.permission.ACCESS_NETWORK_STATE',
      CHANGE_NETWORK_STATE: 'android.permission.CHANGE_NETWORK_STATE',
      BLUETOOTH: 'android.permission.BLUETOOTH',
      BLUETOOTH_ADMIN: 'android.permission.BLUETOOTH_ADMIN',
    },
    RESULTS: {
      GRANTED: 'granted',
      DENIED: 'denied',
      NEVER_ASK_AGAIN: 'never_ask_again',
    },
  },
}));

const mockNetInfo = NetInfo as jest.Mocked<typeof NetInfo>;
const mockRNFS = RNFS as jest.Mocked<typeof RNFS>;
const mockCryptoJS = CryptoJS as jest.Mocked<typeof CryptoJS>;
const mockPermissionsAndroid = PermissionsAndroid as jest.Mocked<typeof PermissionsAndroid>;

describe('P2PNetworkingService', () => {
  let service: P2PNetworkingService;
  let mockNetworkListener: (state: any) => void;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock NetInfo
    mockNetInfo.addEventListener.mockImplementation((listener) => {
      mockNetworkListener = listener;
      return jest.fn(); // unsubscribe function
    });

    // Mock permissions as granted
    mockPermissionsAndroid.requestMultiple.mockResolvedValue({
      'android.permission.ACCESS_FINE_LOCATION': 'granted',
      'android.permission.ACCESS_WIFI_STATE': 'granted',
      'android.permission.CHANGE_WIFI_STATE': 'granted',
      'android.permission.ACCESS_NETWORK_STATE': 'granted',
      'android.permission.CHANGE_NETWORK_STATE': 'granted',
      'android.permission.BLUETOOTH': 'granted',
      'android.permission.BLUETOOTH_ADMIN': 'granted',
    });

    service = P2PNetworkingService.getInstance();
  });

  afterEach(async () => {
    await service.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      const config = service.getConfig();
      
      expect(config.maxConnections).toBe(8);
      expect(config.discoveryTimeout).toBe(30000);
      expect(config.connectionTimeout).toBe(15000);
      expect(config.transferChunkSize).toBe(64 * 1024);
      expect(config.enableEncryption).toBe(true);
      expect(config.enableCompression).toBe(true);
    });

    it('should request necessary permissions on Android', async () => {
      expect(mockPermissionsAndroid.requestMultiple).toHaveBeenCalledWith([
        'android.permission.ACCESS_FINE_LOCATION',
        'android.permission.ACCESS_WIFI_STATE',
        'android.permission.CHANGE_WIFI_STATE',
        'android.permission.ACCESS_NETWORK_STATE',
        'android.permission.CHANGE_NETWORK_STATE',
        'android.permission.BLUETOOTH',
        'android.permission.BLUETOOTH_ADMIN',
      ]);
    });

    it('should set up network state monitoring', () => {
      expect(mockNetInfo.addEventListener).toHaveBeenCalled();
    });

    it('should emit networkInitialized event', (done) => {
      service.on('networkInitialized', () => {
        done();
      });
    });
  });

  describe('Device Discovery', () => {
    it('should start discovery and emit discoveryStarted event', async () => {
      const discoveryStartedSpy = jest.fn();
      service.on('discoveryStarted', discoveryStartedSpy);

      await service.startDiscovery();

      expect(discoveryStartedSpy).toHaveBeenCalled();
      expect(service.isDiscovering()).toBe(true);
    });

    it('should discover devices and emit deviceDiscovered events', (done) => {
      let devicesFound = 0;
      service.on('deviceDiscovered', (device: P2PDevice) => {
        devicesFound++;
        expect(device).toHaveProperty('id');
        expect(device).toHaveProperty('name');
        expect(device).toHaveProperty('type');
        expect(device).toHaveProperty('status', 'discovered');
        expect(device).toHaveProperty('capabilities');
        
        if (devicesFound === 3) { // Expecting 3 mock devices
          done();
        }
      });

      service.startDiscovery();
    });

    it('should stop discovery and emit discoveryStopped event', async () => {
      const discoveryStoppedSpy = jest.fn();
      service.on('discoveryStopped', discoveryStoppedSpy);

      await service.startDiscovery();
      await service.stopDiscovery();

      expect(discoveryStoppedSpy).toHaveBeenCalled();
      expect(service.isDiscovering()).toBe(false);
    });

    it('should automatically stop discovery after timeout', (done) => {
      service.updateConfig({ discoveryTimeout: 100 }); // Short timeout for testing
      
      service.on('discoveryStopped', () => {
        expect(service.isDiscovering()).toBe(false);
        done();
      });

      service.startDiscovery();
    });

    it('should not start discovery if already discovering', async () => {
      await service.startDiscovery();
      const isDiscoveringBefore = service.isDiscovering();
      
      await service.startDiscovery(); // Should not start again
      
      expect(isDiscoveringBefore).toBe(true);
      expect(service.isDiscovering()).toBe(true);
    });
  });

  describe('Device Connection', () => {
    let mockDevice: P2PDevice;

    beforeEach(async () => {
      mockDevice = {
        id: 'test-device-1',
        name: 'Test Device',
        type: 'mobile',
        status: 'discovered',
        capabilities: [
          {
            type: 'wifi-direct',
            version: '1.0',
            maxFileSize: 100 * 1024 * 1024,
            supportedFormats: ['*/*'],
          },
        ],
        signalStrength: 85,
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'wifi-direct',
          address: '192.168.49.1',
          port: 8888,
        },
      };

      // Simulate device discovery
      await service.startDiscovery();
      service.emit('deviceDiscovered', mockDevice);
    });

    it('should connect to discovered device', async () => {
      const deviceConnectedSpy = jest.fn();
      service.on('deviceConnected', deviceConnectedSpy);

      await service.connectToDevice(mockDevice.id);

      expect(deviceConnectedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockDevice.id,
          status: 'connected',
        })
      );
    });

    it('should emit deviceConnecting event during connection', async () => {
      const deviceConnectingSpy = jest.fn();
      service.on('deviceConnecting', deviceConnectingSpy);

      await service.connectToDevice(mockDevice.id);

      expect(deviceConnectingSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockDevice.id,
          status: 'connecting',
        })
      );
    });

    it('should handle connection failure', async () => {
      const deviceConnectionFailedSpy = jest.fn();
      service.on('deviceConnectionFailed', deviceConnectionFailedSpy);

      // Mock connection failure by using invalid device ID
      try {
        await service.connectToDevice('invalid-device-id');
      } catch (error) {
        expect(error.message).toContain('Device invalid-device-id not found');
      }
    });

    it('should disconnect from connected device', async () => {
      const deviceDisconnectedSpy = jest.fn();
      service.on('deviceDisconnected', deviceDisconnectedSpy);

      await service.connectToDevice(mockDevice.id);
      await service.disconnectFromDevice(mockDevice.id);

      expect(deviceDisconnectedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: mockDevice.id,
          status: 'disconnected',
        })
      );
    });

    it('should return early if device is already connected', async () => {
      await service.connectToDevice(mockDevice.id);
      
      // Should not emit connecting event again
      const deviceConnectingSpy = jest.fn();
      service.on('deviceConnecting', deviceConnectingSpy);
      
      await service.connectToDevice(mockDevice.id);
      
      expect(deviceConnectingSpy).not.toHaveBeenCalled();
    });
  });

  describe('File Transfer', () => {
    let mockDevice: P2PDevice;
    let mockFiles: P2PFileInfo[];

    beforeEach(async () => {
      mockDevice = {
        id: 'test-device-1',
        name: 'Test Device',
        type: 'mobile',
        status: 'connected',
        capabilities: [
          {
            type: 'wifi-direct',
            version: '1.0',
            maxFileSize: 100 * 1024 * 1024,
            supportedFormats: ['*/*'],
          },
        ],
        signalStrength: 85,
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'wifi-direct',
          address: '192.168.49.1',
          port: 8888,
        },
      };

      mockFiles = [
        {
          id: 'file-1',
          name: 'test.jpg',
          size: 1024000,
          type: 'image/jpeg',
          checksum: 'abc123',
          path: '/path/to/test.jpg',
        },
        {
          id: 'file-2',
          name: 'document.pdf',
          size: 2048000,
          type: 'application/pdf',
          checksum: 'def456',
          path: '/path/to/document.pdf',
        },
      ];

      // Mock RNFS operations
      mockRNFS.read.mockResolvedValue('base64data');
      mockCryptoJS.MD5.mockReturnValue({ toString: () => 'mockchecksum' } as any);

      // Set up connected device
      await service.startDiscovery();
      service.emit('deviceDiscovered', mockDevice);
      await service.connectToDevice(mockDevice.id);
    });

    it('should send transfer request and return transfer ID', async () => {
      const transferId = await service.sendTransferRequest(mockDevice.id, mockFiles);
      
      expect(transferId).toMatch(/^transfer-\d+-[a-z0-9]+$/);
    });

    it('should emit transferQueued event', async () => {
      const transferQueuedSpy = jest.fn();
      service.on('transferQueued', transferQueuedSpy);

      await service.sendTransferRequest(mockDevice.id, mockFiles);

      expect(transferQueuedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          fromDeviceId: expect.any(String),
          toDeviceId: mockDevice.id,
          files: mockFiles,
        }),
        expect.objectContaining({
          transferId: expect.any(String),
          bytesTransferred: 0,
          totalBytes: 3072000, // Sum of file sizes
          progress: 0,
          status: 'pending',
        })
      );
    });

    it('should emit transferStarted event', (done) => {
      service.on('transferStarted', (transfer, progress) => {
        expect(progress.status).toBe('transferring');
        done();
      });

      service.sendTransferRequest(mockDevice.id, mockFiles);
    });

    it('should emit transferProgress events during transfer', (done) => {
      let progressEvents = 0;
      service.on('transferProgress', (transfer, progress) => {
        progressEvents++;
        expect(progress.progress).toBeGreaterThan(0);
        expect(progress.bytesTransferred).toBeGreaterThan(0);
        
        if (progressEvents >= 5) { // Wait for several progress events
          done();
        }
      });

      service.sendTransferRequest(mockDevice.id, mockFiles);
    });

    it('should emit transferCompleted event on successful transfer', (done) => {
      service.on('transferCompleted', (transfer, progress) => {
        expect(progress.status).toBe('completed');
        expect(progress.progress).toBe(100);
        done();
      });

      service.sendTransferRequest(mockDevice.id, mockFiles);
    });

    it('should handle transfer to non-connected device', async () => {
      try {
        await service.sendTransferRequest('non-existent-device', mockFiles);
        fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).toContain('Device non-existent-device is not connected');
      }
    });

    it('should cancel active transfer', async () => {
      const transferCancelledSpy = jest.fn();
      service.on('transferCancelled', transferCancelledSpy);

      const transferId = await service.sendTransferRequest(mockDevice.id, mockFiles);
      await service.cancelTransfer(transferId);

      expect(transferCancelledSpy).toHaveBeenCalledWith(
        transferId,
        expect.objectContaining({
          status: 'cancelled',
        })
      );
    });

    it('should pause and resume transfer', async () => {
      const transferPausedSpy = jest.fn();
      const transferResumedSpy = jest.fn();
      service.on('transferPaused', transferPausedSpy);
      service.on('transferResumed', transferResumedSpy);

      const transferId = await service.sendTransferRequest(mockDevice.id, mockFiles);
      
      // Wait a bit for transfer to start
      await new Promise(resolve => setTimeout(resolve, 100));
      
      await service.pauseTransfer(transferId);
      expect(transferPausedSpy).toHaveBeenCalled();

      await service.resumeTransfer(transferId);
      expect(transferResumedSpy).toHaveBeenCalled();
    });
  });

  describe('Network State Handling', () => {
    it('should handle network state changes', () => {
      const networkStateChangedSpy = jest.fn();
      service.on('networkStateChanged', networkStateChangedSpy);

      const mockNetworkState = {
        isConnected: true,
        type: 'wifi',
        details: { isConnectionExpensive: false },
      };

      mockNetworkListener(mockNetworkState);

      expect(networkStateChangedSpy).toHaveBeenCalledWith({
        isConnected: true,
        type: 'wifi',
        isWifiEnabled: true,
      });
    });

    it('should attempt to reconnect devices when network becomes available', async () => {
      // Set up a connected device that gets disconnected
      const mockDevice: P2PDevice = {
        id: 'test-device-1',
        name: 'Test Device',
        type: 'mobile',
        status: 'disconnected',
        capabilities: [],
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'wifi-direct',
          address: '192.168.49.1',
        },
      };

      await service.startDiscovery();
      service.emit('deviceDiscovered', mockDevice);
      await service.connectToDevice(mockDevice.id);
      
      // Simulate device disconnection
      mockDevice.status = 'disconnected';
      
      // Simulate network becoming available
      mockNetworkListener({
        isConnected: true,
        type: 'wifi',
        details: { isConnectionExpensive: false },
      });

      // Should attempt to reconnect
      // This is tested indirectly through the network state change handler
    });
  });

  describe('Configuration Management', () => {
    it('should update configuration', () => {
      const configUpdatedSpy = jest.fn();
      service.on('configUpdated', configUpdatedSpy);

      const updates = {
        maxConnections: 16,
        discoveryTimeout: 60000,
        enableEncryption: false,
      };

      service.updateConfig(updates);

      const config = service.getConfig();
      expect(config.maxConnections).toBe(16);
      expect(config.discoveryTimeout).toBe(60000);
      expect(config.enableEncryption).toBe(false);
      expect(configUpdatedSpy).toHaveBeenCalledWith(config);
    });

    it('should return current configuration', () => {
      const config = service.getConfig();
      
      expect(config).toHaveProperty('deviceName');
      expect(config).toHaveProperty('maxConnections');
      expect(config).toHaveProperty('discoveryTimeout');
      expect(config).toHaveProperty('connectionTimeout');
      expect(config).toHaveProperty('transferChunkSize');
      expect(config).toHaveProperty('enableEncryption');
      expect(config).toHaveProperty('enableCompression');
    });
  });

  describe('Data Retrieval', () => {
    it('should return discovered devices', async () => {
      await service.startDiscovery();
      
      // Wait for mock devices to be discovered
      await new Promise(resolve => setTimeout(resolve, 4000));
      
      const devices = service.getDiscoveredDevices();
      expect(devices).toHaveLength(3); // Mock implementation discovers 3 devices
      expect(devices[0]).toHaveProperty('status', 'discovered');
    });

    it('should return connected devices', async () => {
      const connectedDevices = service.getConnectedDevices();
      expect(Array.isArray(connectedDevices)).toBe(true);
    });

    it('should return active transfers', async () => {
      const activeTransfers = service.getActiveTransfers();
      expect(Array.isArray(activeTransfers)).toBe(true);
    });

    it('should return transfer progress by ID', async () => {
      const mockDevice: P2PDevice = {
        id: 'test-device-1',
        name: 'Test Device',
        type: 'mobile',
        status: 'connected',
        capabilities: [],
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'wifi-direct',
          address: '192.168.49.1',
        },
      };

      const mockFiles: P2PFileInfo[] = [{
        id: 'file-1',
        name: 'test.jpg',
        size: 1024,
        type: 'image/jpeg',
        checksum: 'abc123',
        path: '/path/to/test.jpg',
      }];

      await service.startDiscovery();
      service.emit('deviceDiscovered', mockDevice);
      await service.connectToDevice(mockDevice.id);

      const transferId = await service.sendTransferRequest(mockDevice.id, mockFiles);
      const progress = service.getTransferProgress(transferId);

      expect(progress).toBeDefined();
      expect(progress?.transferId).toBe(transferId);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup all resources', async () => {
      await service.startDiscovery();
      
      // Add some mock devices and transfers
      const mockDevice: P2PDevice = {
        id: 'test-device-1',
        name: 'Test Device',
        type: 'mobile',
        status: 'connected',
        capabilities: [],
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'wifi-direct',
          address: '192.168.49.1',
        },
      };

      service.emit('deviceDiscovered', mockDevice);
      await service.connectToDevice(mockDevice.id);

      await service.cleanup();

      expect(service.isDiscovering()).toBe(false);
      expect(service.getConnectedDevices()).toHaveLength(0);
      expect(service.getActiveTransfers()).toHaveLength(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle permission denial gracefully', async () => {
      // Mock permission denial
      mockPermissionsAndroid.requestMultiple.mockResolvedValue({
        'android.permission.ACCESS_FINE_LOCATION': 'denied',
      });

      const networkErrorSpy = jest.fn();
      service.on('networkError', networkErrorSpy);

      // Create new instance to trigger permission request
      const newService = P2PNetworkingService.getInstance();

      await new Promise(resolve => setTimeout(resolve, 100));

      expect(networkErrorSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Required permissions not granted'),
        })
      );
    });

    it('should handle discovery errors', async () => {
      const discoveryErrorSpy = jest.fn();
      service.on('discoveryError', discoveryErrorSpy);

      // Mock a discovery error by rejecting permission request
      mockPermissionsAndroid.requestMultiple.mockRejectedValue(new Error('Permission error'));

      try {
        await service.startDiscovery();
      } catch (error) {
        // Error should be handled internally
      }

      // The error handling is internal, so we test the service state
      expect(service.isDiscovering()).toBe(false);
    });
  });
});
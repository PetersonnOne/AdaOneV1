import { EventEmitter } from 'events';
import { Platform, PermissionsAndroid, Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import * as FileSystem from 'expo-file-system';
import CryptoJS from 'crypto-js';

export interface P2PDevice {
  id: string;
  name: string;
  type: 'mobile' | 'tablet' | 'desktop';
  status: 'discovered' | 'connecting' | 'connected' | 'disconnected';
  capabilities: P2PCapability[];
  signalStrength?: number;
  batteryLevel?: number;
  lastSeen: Date;
  connectionInfo?: P2PConnectionInfo;
}

export interface P2PConnectionInfo {
  protocol: 'wifi-direct' | 'bluetooth' | 'websocket';
  address: string;
  port?: number;
  isGroupOwner?: boolean;
  groupOwnerAddress?: string;
  passphrase?: string;
}

export interface P2PCapability {
  type: 'wifi-direct' | 'bluetooth' | 'websocket' | 'file-transfer' | 'chat';
  version: string;
  maxFileSize?: number;
  supportedFormats?: string[];
}

export interface P2PTransferRequest {
  id: string;
  fromDeviceId: string;
  toDeviceId: string;
  files: P2PFileInfo[];
  metadata: P2PTransferMetadata;
  timestamp: Date;
}

export interface P2PFileInfo {
  id: string;
  name: string;
  size: number;
  type: string;
  checksum: string;
  path?: string;
  chunks?: P2PFileChunk[];
}

export interface P2PFileChunk {
  index: number;
  size: number;
  checksum: string;
  data?: string; // Base64 encoded
}

export interface P2PTransferMetadata {
  totalSize: number;
  fileCount: number;
  compressionEnabled: boolean;
  encryptionEnabled: boolean;
  priority: 'low' | 'normal' | 'high';
  resumable: boolean;
}

export interface P2PTransferProgress {
  transferId: string;
  bytesTransferred: number;
  totalBytes: number;
  progress: number;
  speed: number;
  estimatedTimeRemaining?: number;
  currentFile?: string;
  status: 'pending' | 'transferring' | 'paused' | 'completed' | 'failed' | 'cancelled';
  error?: string;
}

export interface P2PNetworkConfig {
  deviceName: string;
  maxConnections: number;
  discoveryTimeout: number;
  connectionTimeout: number;
  transferChunkSize: number;
  enableEncryption: boolean;
  enableCompression: boolean;
  autoAcceptTransfers: boolean;
  allowedFileTypes: string[];
  maxFileSize: number;
}

class P2PNetworkingService extends EventEmitter {
  private static instance: P2PNetworkingService;
  private config: P2PNetworkConfig;
  private discoveredDevices: Map<string, P2PDevice> = new Map();
  private connectedDevices: Map<string, P2PDevice> = new Map();
  private activeTransfers: Map<string, P2PTransferProgress> = new Map();
  private isDiscovering: boolean = false;
  private discoveryTimer?: NodeJS.Timeout;
  private transferQueue: P2PTransferRequest[] = [];
  private currentDeviceId: string;

  private constructor() {
    super();
    this.currentDeviceId = this.generateDeviceId();
    this.config = this.getDefaultConfig();
    this.initializeNetworking();
  }

  public static getInstance(): P2PNetworkingService {
    if (!P2PNetworkingService.instance) {
      P2PNetworkingService.instance = new P2PNetworkingService();
    }
    return P2PNetworkingService.instance;
  }

  private getDefaultConfig(): P2PNetworkConfig {
    return {
      deviceName: `${Platform.OS}-device-${Date.now()}`,
      maxConnections: 8,
      discoveryTimeout: 30000,
      connectionTimeout: 15000,
      transferChunkSize: 64 * 1024, // 64KB chunks
      enableEncryption: true,
      enableCompression: true,
      autoAcceptTransfers: false,
      allowedFileTypes: ['image/*', 'video/*', 'audio/*', 'application/pdf', 'text/*'],
      maxFileSize: 100 * 1024 * 1024, // 100MB
    };
  }

  private generateDeviceId(): string {
    return `device-${Platform.OS}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private async initializeNetworking(): Promise<void> {
    try {
      // Initialize network state monitoring
      NetInfo.addEventListener(state => {
        this.handleNetworkStateChange(state);
      });

      // Initialize platform-specific networking
      if (Platform.OS === 'android') {
        await this.initializeAndroidNetworking();
      } else if (Platform.OS === 'ios') {
        await this.initializeIOSNetworking();
      }

      this.emit('networkInitialized');
    } catch (error) {
      console.error('Failed to initialize P2P networking:', error);
      this.emit('networkError', error);
    }
  }

  private async initializeAndroidNetworking(): Promise<void> {
    // Request necessary permissions for Android
    const permissions = [
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_WIFI_STATE,
      PermissionsAndroid.PERMISSIONS.CHANGE_WIFI_STATE,
      PermissionsAndroid.PERMISSIONS.ACCESS_NETWORK_STATE,
      PermissionsAndroid.PERMISSIONS.CHANGE_NETWORK_STATE,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADMIN,
    ];

    const granted = await PermissionsAndroid.requestMultiple(permissions);
    const allGranted = Object.values(granted).every(
      permission => permission === PermissionsAndroid.RESULTS.GRANTED
    );

    if (!allGranted) {
      throw new Error('Required permissions not granted for P2P networking');
    }
  }

  private async initializeIOSNetworking(): Promise<void> {
    // iOS-specific initialization
    // Note: iOS has more restrictions on P2P networking
    console.log('Initializing iOS P2P networking with limited capabilities');
  }

  private handleNetworkStateChange(state: any): void {
    this.emit('networkStateChanged', {
      isConnected: state.isConnected,
      type: state.type,
      isWifiEnabled: state.details?.isConnectionExpensive === false,
    });

    // Reconnect devices if network becomes available
    if (state.isConnected && this.connectedDevices.size > 0) {
      this.reconnectDevices();
    }
  }

  public async startDiscovery(): Promise<void> {
    if (this.isDiscovering) {
      return;
    }

    try {
      this.isDiscovering = true;
      this.discoveredDevices.clear();
      
      this.emit('discoveryStarted');

      // Start WiFi Direct discovery
      await this.startWiFiDirectDiscovery();
      
      // Start Bluetooth discovery
      await this.startBluetoothDiscovery();
      
      // Start WebSocket discovery (for same network devices)
      await this.startWebSocketDiscovery();

      // Set discovery timeout
      this.discoveryTimer = setTimeout(() => {
        this.stopDiscovery();
      }, this.config.discoveryTimeout);

    } catch (error) {
      this.isDiscovering = false;
      console.error('Failed to start device discovery:', error);
      this.emit('discoveryError', error);
    }
  }

  public async stopDiscovery(): Promise<void> {
    if (!this.isDiscovering) {
      return;
    }

    this.isDiscovering = false;
    
    if (this.discoveryTimer) {
      clearTimeout(this.discoveryTimer);
      this.discoveryTimer = undefined;
    }

    // Stop platform-specific discovery
    await this.stopWiFiDirectDiscovery();
    await this.stopBluetoothDiscovery();
    await this.stopWebSocketDiscovery();

    this.emit('discoveryStopped', Array.from(this.discoveredDevices.values()));
  }

  private async startWiFiDirectDiscovery(): Promise<void> {
    // WiFi Direct discovery implementation
    // This would use native modules for actual WiFi Direct functionality
    console.log('Starting WiFi Direct discovery...');
    
    // Simulate discovery for demo purposes
    setTimeout(() => {
      const mockDevice: P2PDevice = {
        id: 'wifi-device-1',
        name: 'WiFi Direct Device',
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
      
      this.discoveredDevices.set(mockDevice.id, mockDevice);
      this.emit('deviceDiscovered', mockDevice);
    }, 2000);
  }

  private async stopWiFiDirectDiscovery(): Promise<void> {
    console.log('Stopping WiFi Direct discovery...');
  }

  private async startBluetoothDiscovery(): Promise<void> {
    // Bluetooth discovery implementation
    console.log('Starting Bluetooth discovery...');
    
    // Simulate discovery for demo purposes
    setTimeout(() => {
      const mockDevice: P2PDevice = {
        id: 'bt-device-1',
        name: 'Bluetooth Device',
        type: 'tablet',
        status: 'discovered',
        capabilities: [
          {
            type: 'bluetooth',
            version: '5.0',
            maxFileSize: 10 * 1024 * 1024,
            supportedFormats: ['image/*', 'audio/*', 'text/*'],
          },
        ],
        signalStrength: 70,
        batteryLevel: 85,
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'bluetooth',
          address: '00:11:22:33:44:55',
        },
      };
      
      this.discoveredDevices.set(mockDevice.id, mockDevice);
      this.emit('deviceDiscovered', mockDevice);
    }, 3000);
  }

  private async stopBluetoothDiscovery(): Promise<void> {
    console.log('Stopping Bluetooth discovery...');
  }

  private async startWebSocketDiscovery(): Promise<void> {
    // WebSocket-based discovery for same network devices
    console.log('Starting WebSocket discovery...');
    
    // Simulate discovery for demo purposes
    setTimeout(() => {
      const mockDevice: P2PDevice = {
        id: 'ws-device-1',
        name: 'Network Device',
        type: 'desktop',
        status: 'discovered',
        capabilities: [
          {
            type: 'websocket',
            version: '1.0',
            maxFileSize: 1024 * 1024 * 1024,
            supportedFormats: ['*/*'],
          },
        ],
        signalStrength: 95,
        lastSeen: new Date(),
        connectionInfo: {
          protocol: 'websocket',
          address: '192.168.1.100',
          port: 9999,
        },
      };
      
      this.discoveredDevices.set(mockDevice.id, mockDevice);
      this.emit('deviceDiscovered', mockDevice);
    }, 1500);
  }

  private async stopWebSocketDiscovery(): Promise<void> {
    console.log('Stopping WebSocket discovery...');
  }

  public async connectToDevice(deviceId: string): Promise<void> {
    const device = this.discoveredDevices.get(deviceId);
    if (!device) {
      throw new Error(`Device ${deviceId} not found`);
    }

    if (device.status === 'connected') {
      return;
    }

    try {
      device.status = 'connecting';
      this.emit('deviceConnecting', device);

      // Implement connection based on protocol
      switch (device.connectionInfo?.protocol) {
        case 'wifi-direct':
          await this.connectWiFiDirect(device);
          break;
        case 'bluetooth':
          await this.connectBluetooth(device);
          break;
        case 'websocket':
          await this.connectWebSocket(device);
          break;
        default:
          throw new Error(`Unsupported protocol: ${device.connectionInfo?.protocol}`);
      }

      device.status = 'connected';
      this.connectedDevices.set(deviceId, device);
      this.emit('deviceConnected', device);

    } catch (error) {
      device.status = 'disconnected';
      console.error(`Failed to connect to device ${deviceId}:`, error);
      this.emit('deviceConnectionFailed', device, error);
      throw error;
    }
  }

  private async connectWiFiDirect(device: P2PDevice): Promise<void> {
    // WiFi Direct connection implementation
    console.log(`Connecting to WiFi Direct device: ${device.name}`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // In a real implementation, this would:
    // 1. Create WiFi Direct group or join existing group
    // 2. Establish socket connection
    // 3. Perform handshake and authentication
  }

  private async connectBluetooth(device: P2PDevice): Promise<void> {
    // Bluetooth connection implementation
    console.log(`Connecting to Bluetooth device: ${device.name}`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // In a real implementation, this would:
    // 1. Pair with Bluetooth device if needed
    // 2. Establish RFCOMM socket connection
    // 3. Perform handshake and authentication
  }

  private async connectWebSocket(device: P2PDevice): Promise<void> {
    // WebSocket connection implementation
    console.log(`Connecting to WebSocket device: ${device.name}`);
    
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // In a real implementation, this would:
    // 1. Establish WebSocket connection
    // 2. Perform handshake and authentication
    // 3. Set up message handlers
  }

  public async disconnectFromDevice(deviceId: string): Promise<void> {
    const device = this.connectedDevices.get(deviceId);
    if (!device) {
      return;
    }

    try {
      // Cancel any active transfers with this device
      const activeTransfers = Array.from(this.activeTransfers.values())
        .filter(transfer => 
          transfer.transferId.includes(deviceId) && 
          transfer.status === 'transferring'
        );

      for (const transfer of activeTransfers) {
        await this.cancelTransfer(transfer.transferId);
      }

      // Close connection based on protocol
      switch (device.connectionInfo?.protocol) {
        case 'wifi-direct':
          await this.disconnectWiFiDirect(device);
          break;
        case 'bluetooth':
          await this.disconnectBluetooth(device);
          break;
        case 'websocket':
          await this.disconnectWebSocket(device);
          break;
      }

      device.status = 'disconnected';
      this.connectedDevices.delete(deviceId);
      this.emit('deviceDisconnected', device);

    } catch (error) {
      console.error(`Failed to disconnect from device ${deviceId}:`, error);
      this.emit('deviceDisconnectionFailed', device, error);
    }
  }

  private async disconnectWiFiDirect(device: P2PDevice): Promise<void> {
    console.log(`Disconnecting from WiFi Direct device: ${device.name}`);
  }

  private async disconnectBluetooth(device: P2PDevice): Promise<void> {
    console.log(`Disconnecting from Bluetooth device: ${device.name}`);
  }

  private async disconnectWebSocket(device: P2PDevice): Promise<void> {
    console.log(`Disconnecting from WebSocket device: ${device.name}`);
  }

  private async reconnectDevices(): Promise<void> {
    const disconnectedDevices = Array.from(this.connectedDevices.values())
      .filter(device => device.status === 'disconnected');

    for (const device of disconnectedDevices) {
      try {
        await this.connectToDevice(device.id);
      } catch (error) {
        console.error(`Failed to reconnect to device ${device.id}:`, error);
      }
    }
  }

  public async sendTransferRequest(
    targetDeviceId: string,
    files: P2PFileInfo[],
    metadata: Partial<P2PTransferMetadata> = {}
  ): Promise<string> {
    const targetDevice = this.connectedDevices.get(targetDeviceId);
    if (!targetDevice) {
      throw new Error(`Device ${targetDeviceId} is not connected`);
    }

    const transferId = `transfer-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const transferRequest: P2PTransferRequest = {
      id: transferId,
      fromDeviceId: this.currentDeviceId,
      toDeviceId: targetDeviceId,
      files,
      metadata: {
        totalSize: files.reduce((sum, file) => sum + file.size, 0),
        fileCount: files.length,
        compressionEnabled: this.config.enableCompression,
        encryptionEnabled: this.config.enableEncryption,
        priority: 'normal',
        resumable: true,
        ...metadata,
      },
      timestamp: new Date(),
    };

    // Add to transfer queue
    this.transferQueue.push(transferRequest);

    // Initialize transfer progress
    const progress: P2PTransferProgress = {
      transferId,
      bytesTransferred: 0,
      totalBytes: transferRequest.metadata.totalSize,
      progress: 0,
      speed: 0,
      status: 'pending',
    };

    this.activeTransfers.set(transferId, progress);
    this.emit('transferQueued', transferRequest, progress);

    // Start transfer processing
    this.processTransferQueue();

    return transferId;
  }

  private async processTransferQueue(): Promise<void> {
    if (this.transferQueue.length === 0) {
      return;
    }

    const transfer = this.transferQueue.shift();
    if (!transfer) {
      return;
    }

    try {
      await this.executeTransfer(transfer);
    } catch (error) {
      console.error(`Transfer failed: ${transfer.id}`, error);
      const progress = this.activeTransfers.get(transfer.id);
      if (progress) {
        progress.status = 'failed';
        progress.error = error.message;
        this.emit('transferFailed', transfer, progress, error);
      }
    }

    // Process next transfer
    setTimeout(() => this.processTransferQueue(), 100);
  }

  private async executeTransfer(transfer: P2PTransferRequest): Promise<void> {
    const progress = this.activeTransfers.get(transfer.id);
    if (!progress) {
      throw new Error(`Transfer progress not found: ${transfer.id}`);
    }

    progress.status = 'transferring';
    this.emit('transferStarted', transfer, progress);

    const startTime = Date.now();
    let lastProgressUpdate = startTime;

    try {
      for (let i = 0; i < transfer.files.length; i++) {
        const file = transfer.files[i];
        progress.currentFile = file.name;
        
        await this.transferFile(transfer, file, (bytesTransferred) => {
          const now = Date.now();
          progress.bytesTransferred += bytesTransferred;
          progress.progress = (progress.bytesTransferred / progress.totalBytes) * 100;
          
          // Calculate transfer speed (bytes per second)
          const timeDiff = (now - lastProgressUpdate) / 1000;
          if (timeDiff > 0) {
            progress.speed = bytesTransferred / timeDiff;
            
            // Estimate time remaining
            const remainingBytes = progress.totalBytes - progress.bytesTransferred;
            progress.estimatedTimeRemaining = remainingBytes / progress.speed;
          }
          
          lastProgressUpdate = now;
          this.emit('transferProgress', transfer, progress);
        });
      }

      progress.status = 'completed';
      progress.progress = 100;
      this.emit('transferCompleted', transfer, progress);

    } catch (error) {
      progress.status = 'failed';
      progress.error = error.message;
      throw error;
    }
  }

  private async transferFile(
    transfer: P2PTransferRequest,
    file: P2PFileInfo,
    onProgress: (bytesTransferred: number) => void
  ): Promise<void> {
    const device = this.connectedDevices.get(transfer.toDeviceId);
    if (!device) {
      throw new Error(`Target device not connected: ${transfer.toDeviceId}`);
    }

    // Read file and split into chunks
    const chunks = await this.createFileChunks(file);
    
    for (const chunk of chunks) {
      // Encrypt chunk if encryption is enabled
      if (transfer.metadata.encryptionEnabled) {
        chunk.data = this.encryptData(chunk.data || '');
      }

      // Compress chunk if compression is enabled
      if (transfer.metadata.compressionEnabled) {
        chunk.data = this.compressData(chunk.data || '');
      }

      // Send chunk based on connection protocol
      await this.sendFileChunk(device, transfer.id, file.id, chunk);
      
      onProgress(chunk.size);

      // Small delay to prevent overwhelming the connection
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  private async createFileChunks(file: P2PFileInfo): Promise<P2PFileChunk[]> {
    if (!file.path) {
      throw new Error(`File path not provided: ${file.name}`);
    }

    const chunks: P2PFileChunk[] = [];
    const chunkSize = this.config.transferChunkSize;
    const fileSize = file.size;
    const numChunks = Math.ceil(fileSize / chunkSize);

    for (let i = 0; i < numChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, fileSize);
      const actualChunkSize = end - start;

      // Read chunk data
      const chunkData = await RNFS.read(file.path, actualChunkSize, start, 'base64');
      
      // Calculate checksum
      const checksum = CryptoJS.MD5(chunkData).toString();

      chunks.push({
        index: i,
        size: actualChunkSize,
        checksum,
        data: chunkData,
      });
    }

    return chunks;
  }

  private encryptData(data: string): string {
    // Simple encryption using AES
    const key = 'p2p-transfer-key'; // In production, use proper key management
    return CryptoJS.AES.encrypt(data, key).toString();
  }

  private compressData(data: string): string {
    // Simple compression simulation
    // In production, use proper compression library
    return data; // Placeholder
  }

  private async sendFileChunk(
    device: P2PDevice,
    transferId: string,
    fileId: string,
    chunk: P2PFileChunk
  ): Promise<void> {
    // Send chunk based on connection protocol
    switch (device.connectionInfo?.protocol) {
      case 'wifi-direct':
        await this.sendChunkWiFiDirect(device, transferId, fileId, chunk);
        break;
      case 'bluetooth':
        await this.sendChunkBluetooth(device, transferId, fileId, chunk);
        break;
      case 'websocket':
        await this.sendChunkWebSocket(device, transferId, fileId, chunk);
        break;
      default:
        throw new Error(`Unsupported protocol: ${device.connectionInfo?.protocol}`);
    }
  }

  private async sendChunkWiFiDirect(
    device: P2PDevice,
    transferId: string,
    fileId: string,
    chunk: P2PFileChunk
  ): Promise<void> {
    // WiFi Direct chunk transfer implementation
    console.log(`Sending chunk ${chunk.index} via WiFi Direct to ${device.name}`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 50));
  }

  private async sendChunkBluetooth(
    device: P2PDevice,
    transferId: string,
    fileId: string,
    chunk: P2PFileChunk
  ): Promise<void> {
    // Bluetooth chunk transfer implementation
    console.log(`Sending chunk ${chunk.index} via Bluetooth to ${device.name}`);
    
    // Simulate network delay (slower than WiFi)
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  private async sendChunkWebSocket(
    device: P2PDevice,
    transferId: string,
    fileId: string,
    chunk: P2PFileChunk
  ): Promise<void> {
    // WebSocket chunk transfer implementation
    console.log(`Sending chunk ${chunk.index} via WebSocket to ${device.name}`);
    
    // Simulate network delay (fastest)
    await new Promise(resolve => setTimeout(resolve, 20));
  }

  public async cancelTransfer(transferId: string): Promise<void> {
    const progress = this.activeTransfers.get(transferId);
    if (!progress) {
      throw new Error(`Transfer not found: ${transferId}`);
    }

    if (progress.status === 'completed' || progress.status === 'cancelled') {
      return;
    }

    progress.status = 'cancelled';
    this.emit('transferCancelled', transferId, progress);

    // Remove from queue if pending
    this.transferQueue = this.transferQueue.filter(t => t.id !== transferId);
  }

  public async pauseTransfer(transferId: string): Promise<void> {
    const progress = this.activeTransfers.get(transferId);
    if (!progress || progress.status !== 'transferring') {
      return;
    }

    progress.status = 'paused';
    this.emit('transferPaused', transferId, progress);
  }

  public async resumeTransfer(transferId: string): Promise<void> {
    const progress = this.activeTransfers.get(transferId);
    if (!progress || progress.status !== 'paused') {
      return;
    }

    progress.status = 'transferring';
    this.emit('transferResumed', transferId, progress);
  }

  // Getters
  public getDiscoveredDevices(): P2PDevice[] {
    return Array.from(this.discoveredDevices.values());
  }

  public getConnectedDevices(): P2PDevice[] {
    return Array.from(this.connectedDevices.values());
  }

  public getActiveTransfers(): P2PTransferProgress[] {
    return Array.from(this.activeTransfers.values());
  }

  public getTransferProgress(transferId: string): P2PTransferProgress | undefined {
    return this.activeTransfers.get(transferId);
  }

  public isDiscovering(): boolean {
    return this.isDiscovering;
  }

  public getConfig(): P2PNetworkConfig {
    return { ...this.config };
  }

  public updateConfig(updates: Partial<P2PNetworkConfig>): void {
    this.config = { ...this.config, ...updates };
    this.emit('configUpdated', this.config);
  }

  // Cleanup
  public async cleanup(): Promise<void> {
    await this.stopDiscovery();
    
    // Disconnect all devices
    const connectedDeviceIds = Array.from(this.connectedDevices.keys());
    for (const deviceId of connectedDeviceIds) {
      await this.disconnectFromDevice(deviceId);
    }

    // Cancel all active transfers
    const activeTransferIds = Array.from(this.activeTransfers.keys());
    for (const transferId of activeTransferIds) {
      await this.cancelTransfer(transferId);
    }

    this.removeAllListeners();
  }
}

export default P2PNetworkingService;
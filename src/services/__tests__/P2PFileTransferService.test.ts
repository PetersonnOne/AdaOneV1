jest.mock('react-native-fs', () => ({
  mkdir: jest.fn(),
  moveFile: jest.fn(),
  copyFile: jest.fn(),
  pathForBundle: jest.fn(),
  pathForGroup: jest.fn(),
  getFSInfo: jest.fn(),
  getAllExternalFilesDirs: jest.fn(),
  unlink: jest.fn(),
  exists: jest.fn(),
  stopDownload: jest.fn(),
  resumeDownload: jest.fn(),
  isResumable: jest.fn(),
  stopUpload: jest.fn(),
  completeHandlerIOS: jest.fn(),
  readDir: jest.fn(),
  read: jest.fn(),
  readFile: jest.fn(),
  readFileAssets: jest.fn(),
  hash: jest.fn(),
  copyFileAssets: jest.fn(),
  copyFileAssetsIOS: jest.fn(),
  copyAssetsVideoIOS: jest.fn(),
  writeFile: jest.fn(),
  appendFile: jest.fn(),
  write: jest.fn(),
  downloadFile: jest.fn(),
  uploadFiles: jest.fn(),
  touch: jest.fn(),
  MainBundlePath: '',
  CachesDirectoryPath: '',
  DocumentDirectoryPath: '',
  ExternalDirectoryPath: '',
  ExternalStorageDirectoryPath: '',
  TemporaryDirectoryPath: '',
  LibraryDirectoryPath: '',
  PicturesDirectoryPath: '',
}));

import P2PFileTransferService, { FileTransferSession, FileTransferOptions } from '../P2PFileTransferService';
import P2PNetworkingService, { P2PDevice, P2PFileInfo } from '../P2PNetworkingService';
import * as FileSystem from 'expo-file-system';
import RNFS from 'react-native-fs';
import CryptoJS from 'crypto-js';

// Mock dependencies
jest.mock('../P2PNetworkingService');
jest.mock('expo-file-system');
jest.mock('crypto-js');

const mockNetworkingService = P2PNetworkingService as jest.Mocked<typeof P2PNetworkingService>;
const mockRNFS = RNFS as jest.Mocked<typeof RNFS>;
const mockCryptoJS = CryptoJS as jest.Mocked<typeof CryptoJS>;

describe('P2PFileTransferService', () => {
  let service: P2PFileTransferService;
  let mockNetworkingInstance: jest.Mocked<P2PNetworkingService>;

  const mockDevice: P2PDevice = {
    id: 'device-1',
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

  const mockFiles: P2PFileInfo[] = [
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

  beforeEach(() => {
    jest.clearAllMocks();

    // Mock networking service instance
    mockNetworkingInstance = {
      getInstance: jest.fn(),
      getConnectedDevices: jest.fn().mockReturnValue([mockDevice]),
      sendTransferRequest: jest.fn().mockResolvedValue('transfer-123'),
      pauseTransfer: jest.fn().mockResolvedValue(undefined),
      resumeTransfer: jest.fn().mockResolvedValue(undefined),
      cancelTransfer: jest.fn().mockResolvedValue(undefined),
      on: jest.fn(),
      emit: jest.fn(),
    } as any;

    mockNetworkingService.getInstance.mockReturnValue(mockNetworkingInstance);

    // Mock RNFS operations
    mockRNFS.exists.mockResolvedValue(true);
    mockRNFS.stat.mockResolvedValue({ size: 1024000 } as any);
    mockRNFS.readFile.mockResolvedValue('base64data');
    mockRNFS.writeFile.mockResolvedValue(undefined);
    mockRNFS.copyFile.mockResolvedValue(undefined);

    // Mock CryptoJS
    mockCryptoJS.MD5.mockReturnValue({ toString: () => 'mockchecksum' } as any);

    service = P2PFileTransferService.getInstance();
  });

  afterEach(async () => {
    await service.cleanup();
  });

  describe('Initialization', () => {
    it('should initialize with default options', () => {
      const options = service.getDefaultOptions();
      
      expect(options.enableCompression).toBe(true);
      expect(options.enableEncryption).toBe(true);
      expect(options.chunkSize).toBe(64 * 1024);
      expect(options.maxRetries).toBe(3);
      expect(options.retryDelay).toBe(1000);
      expect(options.enableResume).toBe(true);
      expect(options.priority).toBe('normal');
    });

    it('should set up networking service listeners', () => {
      expect(mockNetworkingInstance.on).toHaveBeenCalledWith('deviceDisconnected', expect.any(Function));
      expect(mockNetworkingInstance.on).toHaveBeenCalledWith('transferProgress', expect.any(Function));
      expect(mockNetworkingInstance.on).toHaveBeenCalledWith('transferCompleted', expect.any(Function));
      expect(mockNetworkingInstance.on).toHaveBeenCalledWith('transferFailed', expect.any(Function));
    });

    it('should initialize transfer stats', () => {
      const stats = service.getTransferStats();
      
      expect(stats.totalTransfers).toBe(0);
      expect(stats.successfulTransfers).toBe(0);
      expect(stats.failedTransfers).toBe(0);
      expect(stats.totalBytesTransferred).toBe(0);
      expect(stats.averageSpeed).toBe(0);
      expect(stats.averageTransferTime).toBe(0);
    });
  });

  describe('File Transfer Management', () => {
    it('should start file transfer and return session ID', async () => {
      const sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
      
      expect(sessionId).toMatch(/^session-\d+-[a-z0-9]+$/);
      expect(mockNetworkingInstance.sendTransferRequest).toHaveBeenCalledWith(
        mockDevice.id,
        expect.arrayContaining([
          expect.objectContaining({
            id: 'file-1',
            checksum: 'mockchecksum',
          }),
        ]),
        expect.objectContaining({
          totalSize: 3072000,
          fileCount: 2,
          compressionEnabled: true,
          encryptionEnabled: true,
          priority: 'normal',
          resumable: true,
        })
      );
    });

    it('should emit sessionCreated event', async () => {
      const sessionCreatedSpy = jest.fn();
      service.on('sessionCreated', sessionCreatedSpy);

      await service.startFileTransfer(mockDevice.id, mockFiles);

      expect(sessionCreatedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          deviceId: mockDevice.id,
          files: expect.arrayContaining([
            expect.objectContaining({ id: 'file-1' }),
            expect.objectContaining({ id: 'file-2' }),
          ]),
          status: 'pending',
          totalBytes: 3072000,
          transferredBytes: 0,
          progress: 0,
        })
      );
    });

    it('should validate files before starting transfer', async () => {
      const invalidFiles = [
        {
          id: 'file-1',
          name: 'test.jpg',
          size: 1024000,
          type: 'image/jpeg',
          checksum: 'abc123',
          path: '', // Invalid: empty path
        },
      ];

      await expect(service.startFileTransfer(mockDevice.id, invalidFiles))
        .rejects.toThrow('File path is required: test.jpg');
    });

    it('should validate file existence', async () => {
      mockRNFS.exists.mockResolvedValue(false);

      await expect(service.startFileTransfer(mockDevice.id, mockFiles))
        .rejects.toThrow('File does not exist: /path/to/test.jpg');
    });

    it('should validate file size consistency', async () => {
      mockRNFS.stat.mockResolvedValue({ size: 500000 } as any); // Different size

      await expect(service.startFileTransfer(mockDevice.id, mockFiles))
        .rejects.toThrow('File size mismatch: test.jpg');
    });

    it('should reject transfer to non-connected device', async () => {
      mockNetworkingInstance.getConnectedDevices.mockReturnValue([]);

      await expect(service.startFileTransfer('non-existent-device', mockFiles))
        .rejects.toThrow('Device non-existent-device is not connected');
    });

    it('should use custom transfer options', async () => {
      const customOptions: Partial<FileTransferOptions> = {
        enableCompression: false,
        enableEncryption: false,
        priority: 'high',
      };

      await service.startFileTransfer(mockDevice.id, mockFiles, customOptions);

      expect(mockNetworkingInstance.sendTransferRequest).toHaveBeenCalledWith(
        mockDevice.id,
        expect.any(Array),
        expect.objectContaining({
          compressionEnabled: false,
          encryptionEnabled: false,
          priority: 'high',
        })
      );
    });
  });

  describe('Transfer Control', () => {
    let sessionId: string;

    beforeEach(async () => {
      sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
    });

    it('should pause active transfer', async () => {
      const sessionPausedSpy = jest.fn();
      service.on('sessionPaused', sessionPausedSpy);

      // Simulate active transfer
      const session = service.getTransferSession(sessionId);
      if (session) {
        session.status = 'active';
      }

      await service.pauseTransfer(sessionId);

      expect(mockNetworkingInstance.pauseTransfer).toHaveBeenCalledWith(sessionId);
      expect(sessionPausedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          status: 'paused',
        })
      );
    });

    it('should resume paused transfer', async () => {
      const sessionResumedSpy = jest.fn();
      service.on('sessionResumed', sessionResumedSpy);

      // Simulate paused transfer
      const session = service.getTransferSession(sessionId);
      if (session) {
        session.status = 'paused';
      }

      await service.resumeTransfer(sessionId);

      expect(mockNetworkingInstance.resumeTransfer).toHaveBeenCalledWith(sessionId);
      expect(sessionResumedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          status: 'active',
        })
      );
    });

    it('should cancel transfer', async () => {
      const sessionCancelledSpy = jest.fn();
      service.on('sessionCancelled', sessionCancelledSpy);

      await service.cancelTransfer(sessionId);

      expect(mockNetworkingInstance.cancelTransfer).toHaveBeenCalledWith(sessionId);
      expect(sessionCancelledSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          status: 'cancelled',
        })
      );
    });

    it('should not pause non-active transfer', async () => {
      const sessionPausedSpy = jest.fn();
      service.on('sessionPaused', sessionPausedSpy);

      // Transfer is pending by default
      await service.pauseTransfer(sessionId);

      expect(mockNetworkingInstance.pauseTransfer).not.toHaveBeenCalled();
      expect(sessionPausedSpy).not.toHaveBeenCalled();
    });

    it('should not resume non-paused transfer', async () => {
      const sessionResumedSpy = jest.fn();
      service.on('sessionResumed', sessionResumedSpy);

      // Transfer is pending by default
      await service.resumeTransfer(sessionId);

      expect(mockNetworkingInstance.resumeTransfer).not.toHaveBeenCalled();
      expect(sessionResumedSpy).not.toHaveBeenCalled();
    });
  });

  describe('Transfer Progress Handling', () => {
    let sessionId: string;

    beforeEach(async () => {
      sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
    });

    it('should update session progress from networking service', () => {
      const sessionProgressSpy = jest.fn();
      service.on('sessionProgress', sessionProgressSpy);

      const mockProgress = {
        transferId: sessionId,
        bytesTransferred: 1536000,
        totalBytes: 3072000,
        progress: 50,
        speed: 1024000,
        estimatedTimeRemaining: 1.5,
        status: 'transferring' as const,
      };

      // Simulate progress update from networking service
      const progressHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'transferProgress')?.[1];
      
      if (progressHandler) {
        progressHandler({}, mockProgress);
      }

      expect(sessionProgressSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          transferredBytes: 1536000,
          progress: 50,
          speed: 1024000,
          estimatedTimeRemaining: 1.5,
        })
      );
    });

    it('should handle transfer completion', () => {
      const sessionCompletedSpy = jest.fn();
      service.on('sessionCompleted', sessionCompletedSpy);

      const mockProgress = {
        transferId: sessionId,
        bytesTransferred: 3072000,
        totalBytes: 3072000,
        progress: 100,
        speed: 1024000,
        status: 'completed' as const,
      };

      // Simulate completion from networking service
      const completionHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'transferCompleted')?.[1];
      
      if (completionHandler) {
        completionHandler({}, mockProgress);
      }

      expect(sessionCompletedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          status: 'completed',
          progress: 100,
          endTime: expect.any(Date),
        })
      );
    });

    it('should handle transfer failure', () => {
      const sessionFailedSpy = jest.fn();
      service.on('sessionFailed', sessionFailedSpy);

      const mockProgress = {
        transferId: sessionId,
        bytesTransferred: 1000000,
        totalBytes: 3072000,
        progress: 32.5,
        speed: 0,
        status: 'failed' as const,
      };

      const mockError = new Error('Network connection lost');

      // Simulate failure from networking service
      const failureHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'transferFailed')?.[1];
      
      if (failureHandler) {
        failureHandler({}, mockProgress, mockError);
      }

      expect(sessionFailedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          status: 'failed',
          error: 'Network connection lost',
          endTime: expect.any(Date),
        }),
        mockError
      );
    });
  });

  describe('Device Disconnection Handling', () => {
    let sessionId: string;

    beforeEach(async () => {
      sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
      
      // Set session to active
      const session = service.getTransferSession(sessionId);
      if (session) {
        session.status = 'active';
      }
    });

    it('should pause transfers when device disconnects and resume is enabled', () => {
      const sessionPausedSpy = jest.fn();
      service.on('sessionPaused', sessionPausedSpy);

      // Simulate device disconnection
      const disconnectionHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'deviceDisconnected')?.[1];
      
      if (disconnectionHandler) {
        disconnectionHandler(mockDevice);
      }

      expect(sessionPausedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: sessionId,
          status: 'paused',
        })
      );
    });

    it('should cancel transfers when device disconnects and resume is disabled', async () => {
      service.updateDefaultOptions({ enableResume: false });
      
      const sessionCancelledSpy = jest.fn();
      service.on('sessionCancelled', sessionCancelledSpy);

      // Start new transfer with resume disabled
      const newSessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
      const newSession = service.getTransferSession(newSessionId);
      if (newSession) {
        newSession.status = 'active';
      }

      // Simulate device disconnection
      const disconnectionHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'deviceDisconnected')?.[1];
      
      if (disconnectionHandler) {
        disconnectionHandler(mockDevice);
      }

      expect(sessionCancelledSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          id: newSessionId,
          status: 'cancelled',
        })
      );
    });
  });

  describe('Transfer Statistics', () => {
    it('should update stats on successful transfer', () => {
      const statsUpdatedSpy = jest.fn();
      service.on('statsUpdated', statsUpdatedSpy);

      const mockSession: FileTransferSession = {
        id: 'session-1',
        deviceId: mockDevice.id,
        files: mockFiles,
        status: 'completed',
        startTime: new Date(Date.now() - 10000), // 10 seconds ago
        endTime: new Date(),
        totalBytes: 3072000,
        transferredBytes: 3072000,
        progress: 100,
        speed: 307200, // 300 KB/s
      };

      // Simulate successful transfer completion
      const completionHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'transferCompleted')?.[1];
      
      if (completionHandler) {
        // Set up session first
        service['activeSessions'].set('session-1', mockSession);
        
        completionHandler({}, {
          transferId: 'session-1',
          bytesTransferred: 3072000,
          totalBytes: 3072000,
          progress: 100,
          speed: 307200,
          status: 'completed' as const,
        });
      }

      expect(statsUpdatedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          totalTransfers: 1,
          successfulTransfers: 1,
          failedTransfers: 0,
          totalBytesTransferred: 3072000,
          averageSpeed: expect.any(Number),
          averageTransferTime: expect.any(Number),
        })
      );
    });

    it('should update stats on failed transfer', () => {
      const statsUpdatedSpy = jest.fn();
      service.on('statsUpdated', statsUpdatedSpy);

      const mockSession: FileTransferSession = {
        id: 'session-1',
        deviceId: mockDevice.id,
        files: mockFiles,
        status: 'failed',
        startTime: new Date(Date.now() - 5000), // 5 seconds ago
        endTime: new Date(),
        totalBytes: 3072000,
        transferredBytes: 1000000,
        progress: 32.5,
        speed: 0,
        error: 'Connection lost',
      };

      // Simulate failed transfer
      const failureHandler = mockNetworkingInstance.on.mock.calls
        .find(call => call[0] === 'transferFailed')?.[1];
      
      if (failureHandler) {
        // Set up session first
        service['activeSessions'].set('session-1', mockSession);
        
        failureHandler({}, {
          transferId: 'session-1',
          bytesTransferred: 1000000,
          totalBytes: 3072000,
          progress: 32.5,
          speed: 0,
          status: 'failed' as const,
        }, new Error('Connection lost'));
      }

      expect(statsUpdatedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          totalTransfers: 1,
          successfulTransfers: 0,
          failedTransfers: 1,
          totalBytesTransferred: 0,
        })
      );
    });
  });

  describe('File Management Utilities', () => {
    it('should create transfer package', async () => {
      const packagePath = '/tmp/package';
      
      await service.createTransferPackage(mockFiles, packagePath);

      expect(mockRNFS.writeFile).toHaveBeenCalledWith(
        `${packagePath}/package.json`,
        expect.stringContaining('"files"')
      );
      expect(mockRNFS.copyFile).toHaveBeenCalledWith(
        '/path/to/test.jpg',
        `${packagePath}/test.jpg`
      );
      expect(mockRNFS.copyFile).toHaveBeenCalledWith(
        '/path/to/document.pdf',
        `${packagePath}/document.pdf`
      );
    });

    it('should extract transfer package', async () => {
      const packagePath = '/tmp/package';
      const extractPath = '/tmp/extract';
      
      const packageInfo = {
        files: [
          { name: 'test.jpg', size: 1024000, type: 'image/jpeg', checksum: 'abc123' },
          { name: 'document.pdf', size: 2048000, type: 'application/pdf', checksum: 'def456' },
        ],
        createdAt: new Date().toISOString(),
        platform: 'android',
      };

      mockRNFS.readFile.mockResolvedValue(JSON.stringify(packageInfo));

      const extractedFiles = await service.extractTransferPackage(packagePath, extractPath);

      expect(mockRNFS.readFile).toHaveBeenCalledWith(`${packagePath}/package.json`);
      expect(mockRNFS.copyFile).toHaveBeenCalledWith(
        `${packagePath}/test.jpg`,
        `${extractPath}/test.jpg`
      );
      expect(extractedFiles).toHaveLength(2);
      expect(extractedFiles[0]).toMatchObject({
        name: 'test.jpg',
        size: 1024000,
        type: 'image/jpeg',
        checksum: 'abc123',
        path: `${extractPath}/test.jpg`,
      });
    });
  });

  describe('Configuration Management', () => {
    it('should update default options', () => {
      const optionsUpdatedSpy = jest.fn();
      service.on('optionsUpdated', optionsUpdatedSpy);

      const updates: Partial<FileTransferOptions> = {
        chunkSize: 128 * 1024,
        maxRetries: 5,
        enableCompression: false,
      };

      service.updateDefaultOptions(updates);

      const options = service.getDefaultOptions();
      expect(options.chunkSize).toBe(128 * 1024);
      expect(options.maxRetries).toBe(5);
      expect(options.enableCompression).toBe(false);
      expect(optionsUpdatedSpy).toHaveBeenCalledWith(options);
    });

    it('should return current default options', () => {
      const options = service.getDefaultOptions();
      
      expect(options).toHaveProperty('enableCompression');
      expect(options).toHaveProperty('enableEncryption');
      expect(options).toHaveProperty('chunkSize');
      expect(options).toHaveProperty('maxRetries');
      expect(options).toHaveProperty('retryDelay');
      expect(options).toHaveProperty('enableResume');
      expect(options).toHaveProperty('priority');
    });
  });

  describe('Data Retrieval', () => {
    let sessionId: string;

    beforeEach(async () => {
      sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
    });

    it('should return active transfers', () => {
      // Set session to active
      const session = service.getTransferSession(sessionId);
      if (session) {
        session.status = 'active';
      }

      const activeTransfers = service.getActiveTransfers();
      expect(activeTransfers).toHaveLength(1);
      expect(activeTransfers[0].status).toBe('active');
    });

    it('should return all transfers', () => {
      const allTransfers = service.getAllTransfers();
      expect(allTransfers).toHaveLength(1);
      expect(allTransfers[0].id).toBe(sessionId);
    });

    it('should return transfer session by ID', () => {
      const session = service.getTransferSession(sessionId);
      expect(session).toBeDefined();
      expect(session?.id).toBe(sessionId);
      expect(session?.deviceId).toBe(mockDevice.id);
    });

    it('should return undefined for non-existent session', () => {
      const session = service.getTransferSession('non-existent-session');
      expect(session).toBeUndefined();
    });

    it('should return transfer stats', () => {
      const stats = service.getTransferStats();
      expect(stats).toHaveProperty('totalTransfers');
      expect(stats).toHaveProperty('successfulTransfers');
      expect(stats).toHaveProperty('failedTransfers');
      expect(stats).toHaveProperty('totalBytesTransferred');
      expect(stats).toHaveProperty('averageSpeed');
      expect(stats).toHaveProperty('averageTransferTime');
    });

    it('should return queue length', () => {
      const queueLength = service.getQueueLength();
      expect(typeof queueLength).toBe('number');
      expect(queueLength).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Cleanup', () => {
    it('should cleanup all resources', async () => {
      const sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
      
      expect(service.getAllTransfers()).toHaveLength(1);
      
      await service.cleanup();
      
      expect(mockNetworkingInstance.cancelTransfer).toHaveBeenCalledWith(sessionId);
      expect(service.getAllTransfers()).toHaveLength(0);
      expect(service.getQueueLength()).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle file checksum calculation errors', async () => {
      mockRNFS.readFile.mockRejectedValue(new Error('File read error'));

      await expect(service.startFileTransfer(mockDevice.id, mockFiles))
        .rejects.toThrow('Failed to calculate checksum for file: /path/to/test.jpg');
    });

    it('should handle networking service errors', async () => {
      mockNetworkingInstance.sendTransferRequest.mockRejectedValue(new Error('Network error'));

      const sessionFailedSpy = jest.fn();
      service.on('sessionFailed', sessionFailedSpy);

      await service.startFileTransfer(mockDevice.id, mockFiles);

      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(sessionFailedSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'failed',
          error: 'Network error',
        }),
        expect.any(Error)
      );
    });

    it('should handle pause/resume errors gracefully', async () => {
      const sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);
      
      // Set session to active
      const session = service.getTransferSession(sessionId);
      if (session) {
        session.status = 'active';
      }

      mockNetworkingInstance.pauseTransfer.mockRejectedValue(new Error('Pause failed'));

      await expect(service.pauseTransfer(sessionId))
        .rejects.toThrow('Pause failed');
    });

    it('should handle cancel errors gracefully', async () => {
      const sessionId = await service.startFileTransfer(mockDevice.id, mockFiles);

      mockNetworkingInstance.cancelTransfer.mockRejectedValue(new Error('Cancel failed'));

      await expect(service.cancelTransfer(sessionId))
        .rejects.toThrow('Cancel failed');
    });
  });
});
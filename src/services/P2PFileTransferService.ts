import { EventEmitter } from 'events';
import * as FileSystem from 'expo-file-system';
import CryptoJS from 'crypto-js';
import { Platform } from 'react-native';
import P2PNetworkingService, { P2PDevice, P2PFileInfo, P2PTransferProgress } from './P2PNetworkingService';

export interface FileTransferSession {
  id: string;
  deviceId: string;
  files: P2PFileInfo[];
  status: 'pending' | 'active' | 'paused' | 'completed' | 'failed' | 'cancelled';
  startTime: Date;
  endTime?: Date;
  totalBytes: number;
  transferredBytes: number;
  progress: number;
  speed: number;
  estimatedTimeRemaining?: number;
  error?: string;
}

export interface FileTransferOptions {
  enableCompression: boolean;
  enableEncryption: boolean;
  chunkSize: number;
  maxRetries: number;
  retryDelay: number;
  enableResume: boolean;
  priority: 'low' | 'normal' | 'high';
}

export interface FileTransferStats {
  totalTransfers: number;
  successfulTransfers: number;
  failedTransfers: number;
  totalBytesTransferred: number;
  averageSpeed: number;
  averageTransferTime: number;
}

class P2PFileTransferService extends EventEmitter {
  private static instance: P2PFileTransferService;
  private networkingService: P2PNetworkingService;
  private activeSessions: Map<string, FileTransferSession> = new Map();
  private transferQueue: FileTransferSession[] = [];
  private isProcessingQueue: boolean = false;
  private transferStats: FileTransferStats;
  private defaultOptions: FileTransferOptions;

  private constructor() {
    super();
    this.networkingService = P2PNetworkingService.getInstance();
    this.transferStats = this.initializeStats();
    this.defaultOptions = this.getDefaultOptions();
    this.setupNetworkingListeners();
  }

  public static getInstance(): P2PFileTransferService {
    if (!P2PFileTransferService.instance) {
      P2PFileTransferService.instance = new P2PFileTransferService();
    }
    return P2PFileTransferService.instance;
  }

  private initializeStats(): FileTransferStats {
    return {
      totalTransfers: 0,
      successfulTransfers: 0,
      failedTransfers: 0,
      totalBytesTransferred: 0,
      averageSpeed: 0,
      averageTransferTime: 0,
    };
  }

  private getDefaultOptions(): FileTransferOptions {
    return {
      enableCompression: true,
      enableEncryption: true,
      chunkSize: 64 * 1024, // 64KB
      maxRetries: 3,
      retryDelay: 1000, // 1 second
      enableResume: true,
      priority: 'normal',
    };
  }

  private setupNetworkingListeners(): void {
    this.networkingService.on('deviceDisconnected', (device: P2PDevice) => {
      this.handleDeviceDisconnection(device);
    });

    this.networkingService.on('transferProgress', (transfer: any, progress: P2PTransferProgress) => {
      this.updateSessionProgress(progress);
    });

    this.networkingService.on('transferCompleted', (transfer: any, progress: P2PTransferProgress) => {
      this.handleTransferCompletion(progress);
    });

    this.networkingService.on('transferFailed', (transfer: any, progress: P2PTransferProgress, error: Error) => {
      this.handleTransferFailure(progress, error);
    });
  }

  public async startFileTransfer(
    deviceId: string,
    files: P2PFileInfo[],
    options: Partial<FileTransferOptions> = {}
  ): Promise<string> {
    const device = this.networkingService.getConnectedDevices().find(d => d.id === deviceId);
    if (!device) {
      throw new Error(`Device ${deviceId} is not connected`);
    }

    // Validate files
    await this.validateFiles(files);

    const sessionId = this.generateSessionId();
    const mergedOptions = { ...this.defaultOptions, ...options };
    
    const session: FileTransferSession = {
      id: sessionId,
      deviceId,
      files: await this.prepareFiles(files, mergedOptions),
      status: 'pending',
      startTime: new Date(),
      totalBytes: files.reduce((sum, file) => sum + file.size, 0),
      transferredBytes: 0,
      progress: 0,
      speed: 0,
    };

    this.activeSessions.set(sessionId, session);
    this.transferQueue.push(session);

    this.emit('sessionCreated', session);
    this.processTransferQueue();

    return sessionId;
  }

  private generateSessionId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private async validateFiles(files: P2PFileInfo[]): Promise<void> {
    for (const file of files) {
      if (!file.path) {
        throw new Error(`File path is required: ${file.name}`);
      }

      const exists = await RNFS.exists(file.path);
      if (!exists) {
        throw new Error(`File does not exist: ${file.path}`);
      }

      const stat = await RNFS.stat(file.path);
      if (stat.size !== file.size) {
        throw new Error(`File size mismatch: ${file.name}`);
      }
    }
  }

  private async prepareFiles(files: P2PFileInfo[], options: FileTransferOptions): Promise<P2PFileInfo[]> {
    const preparedFiles: P2PFileInfo[] = [];

    for (const file of files) {
      const preparedFile = { ...file };

      // Calculate file checksum
      preparedFile.checksum = await this.calculateFileChecksum(file.path!);

      // Prepare chunks if needed
      if (options.enableResume) {
        preparedFile.chunks = await this.createFileChunks(file, options.chunkSize);
      }

      preparedFiles.push(preparedFile);
    }

    return preparedFiles;
  }

  private async calculateFileChecksum(filePath: string): Promise<string> {
    try {
      const fileData = await RNFS.readFile(filePath, 'base64');
      return CryptoJS.MD5(fileData).toString();
    } catch (error) {
      console.error('Failed to calculate file checksum:', error);
      throw new Error(`Failed to calculate checksum for file: ${filePath}`);
    }
  }

  private async createFileChunks(file: P2PFileInfo, chunkSize: number): Promise<any[]> {
    const chunks = [];
    const totalChunks = Math.ceil(file.size / chunkSize);

    for (let i = 0; i < totalChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize, file.size);
      const actualChunkSize = end - start;

      chunks.push({
        index: i,
        start,
        size: actualChunkSize,
        checksum: '', // Will be calculated during transfer
        transferred: false,
      });
    }

    return chunks;
  }

  private async processTransferQueue(): Promise<void> {
    if (this.isProcessingQueue || this.transferQueue.length === 0) {
      return;
    }

    this.isProcessingQueue = true;

    try {
      while (this.transferQueue.length > 0) {
        const session = this.transferQueue.shift();
        if (session) {
          await this.executeTransferSession(session);
        }
      }
    } catch (error) {
      console.error('Error processing transfer queue:', error);
    } finally {
      this.isProcessingQueue = false;
    }
  }

  private async executeTransferSession(session: FileTransferSession): Promise<void> {
    try {
      session.status = 'active';
      session.startTime = new Date();
      this.emit('sessionStarted', session);

      // Start the actual transfer using networking service
      const transferId = await this.networkingService.sendTransferRequest(
        session.deviceId,
        session.files,
        {
          totalSize: session.totalBytes,
          fileCount: session.files.length,
          compressionEnabled: this.defaultOptions.enableCompression,
          encryptionEnabled: this.defaultOptions.enableEncryption,
          priority: this.defaultOptions.priority,
          resumable: this.defaultOptions.enableResume,
        }
      );

      // Link session with networking service transfer
      session.id = transferId;
      this.activeSessions.set(transferId, session);

    } catch (error) {
      session.status = 'failed';
      session.error = error.message;
      session.endTime = new Date();
      
      this.updateTransferStats(session, false);
      this.emit('sessionFailed', session, error);
    }
  }

  private updateSessionProgress(progress: P2PTransferProgress): void {
    const session = this.activeSessions.get(progress.transferId);
    if (!session) {
      return;
    }

    session.transferredBytes = progress.bytesTransferred;
    session.progress = progress.progress;
    session.speed = progress.speed;
    session.estimatedTimeRemaining = progress.estimatedTimeRemaining;

    this.emit('sessionProgress', session);
  }

  private handleTransferCompletion(progress: P2PTransferProgress): void {
    const session = this.activeSessions.get(progress.transferId);
    if (!session) {
      return;
    }

    session.status = 'completed';
    session.progress = 100;
    session.endTime = new Date();

    this.updateTransferStats(session, true);
    this.emit('sessionCompleted', session);
  }

  private handleTransferFailure(progress: P2PTransferProgress, error: Error): void {
    const session = this.activeSessions.get(progress.transferId);
    if (!session) {
      return;
    }

    session.status = 'failed';
    session.error = error.message;
    session.endTime = new Date();

    this.updateTransferStats(session, false);
    this.emit('sessionFailed', session, error);
  }

  private handleDeviceDisconnection(device: P2PDevice): void {
    // Pause or cancel transfers for disconnected device
    const deviceSessions = Array.from(this.activeSessions.values())
      .filter(session => session.deviceId === device.id && session.status === 'active');

    for (const session of deviceSessions) {
      if (this.defaultOptions.enableResume) {
        this.pauseTransfer(session.id);
      } else {
        this.cancelTransfer(session.id);
      }
    }
  }

  public async pauseTransfer(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session || session.status !== 'active') {
      return;
    }

    try {
      await this.networkingService.pauseTransfer(sessionId);
      session.status = 'paused';
      this.emit('sessionPaused', session);
    } catch (error) {
      console.error(`Failed to pause transfer ${sessionId}:`, error);
      throw error;
    }
  }

  public async resumeTransfer(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session || session.status !== 'paused') {
      return;
    }

    try {
      await this.networkingService.resumeTransfer(sessionId);
      session.status = 'active';
      this.emit('sessionResumed', session);
    } catch (error) {
      console.error(`Failed to resume transfer ${sessionId}:`, error);
      throw error;
    }
  }

  public async cancelTransfer(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (!session) {
      return;
    }

    try {
      await this.networkingService.cancelTransfer(sessionId);
      session.status = 'cancelled';
      session.endTime = new Date();
      
      // Remove from queue if pending
      this.transferQueue = this.transferQueue.filter(s => s.id !== sessionId);
      
      this.emit('sessionCancelled', session);
    } catch (error) {
      console.error(`Failed to cancel transfer ${sessionId}:`, error);
      throw error;
    }
  }

  private updateTransferStats(session: FileTransferSession, success: boolean): void {
    this.transferStats.totalTransfers++;
    
    if (success) {
      this.transferStats.successfulTransfers++;
      this.transferStats.totalBytesTransferred += session.totalBytes;
      
      // Update average speed
      const transferTime = (session.endTime!.getTime() - session.startTime.getTime()) / 1000;
      const speed = session.totalBytes / transferTime;
      this.transferStats.averageSpeed = 
        (this.transferStats.averageSpeed * (this.transferStats.successfulTransfers - 1) + speed) / 
        this.transferStats.successfulTransfers;
      
      // Update average transfer time
      this.transferStats.averageTransferTime = 
        (this.transferStats.averageTransferTime * (this.transferStats.successfulTransfers - 1) + transferTime) / 
        this.transferStats.successfulTransfers;
    } else {
      this.transferStats.failedTransfers++;
    }

    this.emit('statsUpdated', this.transferStats);
  }

  // Getters
  public getActiveTransfers(): FileTransferSession[] {
    return Array.from(this.activeSessions.values()).filter(s => s.status === 'active');
  }

  public getAllTransfers(): FileTransferSession[] {
    return Array.from(this.activeSessions.values());
  }

  public getTransferSession(sessionId: string): FileTransferSession | undefined {
    return this.activeSessions.get(sessionId);
  }

  public getTransferStats(): FileTransferStats {
    return { ...this.transferStats };
  }

  public getQueueLength(): number {
    return this.transferQueue.length;
  }

  // Configuration
  public updateDefaultOptions(options: Partial<FileTransferOptions>): void {
    this.defaultOptions = { ...this.defaultOptions, ...options };
    this.emit('optionsUpdated', this.defaultOptions);
  }

  public getDefaultOptions(): FileTransferOptions {
    return { ...this.defaultOptions };
  }

  // Cleanup
  public async cleanup(): Promise<void> {
    // Cancel all active transfers
    const activeSessions = Array.from(this.activeSessions.keys());
    for (const sessionId of activeSessions) {
      await this.cancelTransfer(sessionId);
    }

    this.activeSessions.clear();
    this.transferQueue = [];
    this.removeAllListeners();
  }
}

export default P2PFileTransferService;
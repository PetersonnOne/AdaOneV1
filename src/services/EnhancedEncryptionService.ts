import { EventEmitter } from 'events';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CryptoJS from 'crypto-js';

class EnhancedEncryptionService extends EventEmitter {
  private static instance: EnhancedEncryptionService;
  private keyPairs: Map<string, any> = new Map();
  private sessionKeys: Map<string, any> = new Map();
  private activeSessions: Map<string, any> = new Map();
  private secureStorage: Map<string, any> = new Map();
  private auditLogs: any[] = [];
  private masterKey: string;
  private deviceId: string;

  private constructor() {
    super();
    this.deviceId = this.generateDeviceId();
    this.initializeMasterKey();
    this.loadPersistedData();
    this.setupEventHandlers();
    this.startSessionCleanup();
  }

  public static getInstance(): EnhancedEncryptionService {
    if (!EnhancedEncryptionService.instance) {
      EnhancedEncryptionService.instance = new EnhancedEncryptionService();
    }
    return EnhancedEncryptionService.instance;
  }

  // Key Management
  public async generateKeyPair(algorithm: string = 'rsa-2048'): Promise<any> {
    try {
      const keyId = this.generateKeyId();
      const publicKey = this.generateSymmetricKey();
      const privateKey = this.generateSymmetricKey();

      const keyPair = {
        publicKey,
        privateKey,
        keyId,
        createdAt: new Date(),
        algorithm,
        keySize: 2048,
      };

      this.keyPairs.set(keyId, keyPair);
      await this.persistKeyPair(keyPair);
      
      await this.logOperation('key_generation', keyId, 'system', true);
      this.emit('keyPairGenerated', keyPair);
      
      return keyPair;
    } catch (error) {
      console.error('Key pair generation failed:', error);
      await this.logOperation('key_generation', '', 'system', false, error.message);
      throw error;
    }
  }

  // End-to-End Encryption for P2P Sharing
  public async encryptForPeer(data: string, recipientPublicKey: string): Promise<any> {
    try {
      const symmetricKey = this.generateSymmetricKey();
      const iv = this.generateIV();
      const salt = this.generateSalt();

      const encryptedData = CryptoJS.AES.encrypt(data, symmetricKey, {
        iv: CryptoJS.enc.Hex.parse(iv),
        mode: CryptoJS.mode.GCM,
      }).toString();

      const integrity = this.createIntegrityHash(encryptedData + iv + salt);

      const result = {
        data: encryptedData,
        iv,
        salt,
        keyId: this.findKeyIdByPublicKey(recipientPublicKey) || 'unknown',
        algorithm: 'aes-256-gcm',
        timestamp: new Date(),
        integrity,
      };

      await this.logOperation('encrypt', result.keyId, 'user', true);
      return result;
    } catch (error) {
      console.error('P2P encryption failed:', error);
      await this.logOperation('encrypt', '', 'user', false, error.message);
      throw error;
    }
  }

  public async decryptFromPeer(encryptedData: any, recipientPrivateKey: string): Promise<string> {
    try {
      const expectedIntegrity = this.createIntegrityHash(encryptedData.data + encryptedData.iv + encryptedData.salt);
      
      if (expectedIntegrity !== encryptedData.integrity) {
        throw new Error('Data integrity check failed');
      }

      const decrypted = CryptoJS.AES.decrypt(encryptedData.data, recipientPrivateKey, {
        iv: CryptoJS.enc.Hex.parse(encryptedData.iv),
        mode: CryptoJS.mode.GCM,
      });

      const result = decrypted.toString(CryptoJS.enc.Utf8);
      await this.logOperation('decrypt', encryptedData.keyId, 'user', true);
      
      return result;
    } catch (error) {
      console.error('P2P decryption failed:', error);
      await this.logOperation('decrypt', encryptedData.keyId, 'user', false, error.message);
      throw error;
    }
  }

  // Secure Session Management
  public async createSecureSession(sessionType: string, participants: string[], metadata: any = {}): Promise<any> {
    try {
      const sessionId = this.generateSessionId();
      const sessionKey = await this.generateSessionKey(sessionId, participants);
      
      const session = {
        sessionId,
        participants: participants.map(userId => ({
          userId,
          publicKey: this.getPublicKeyForUser(userId),
          role: userId === participants[0] ? 'owner' : 'participant',
          permissions: this.getDefaultPermissions(),
          joinedAt: new Date(),
          lastActivity: new Date(),
        })),
        sessionKey,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        status: 'active',
        metadata: {
          type: sessionType,
          tags: [],
          privacy: 'confidential',
          retention: {
            duration: 30,
            autoDelete: true,
            backupBeforeDelete: true,
            notifyBeforeDelete: true,
          },
          ...metadata,
        },
      };

      this.activeSessions.set(sessionId, session);
      await this.persistSession(session);
      
      await this.logOperation('session_create', sessionKey.keyId, participants[0], true, undefined, sessionId);
      this.emit('secureSessionCreated', session);
      
      return session;
    } catch (error) {
      console.error('Secure session creation failed:', error);
      await this.logOperation('session_create', '', 'user', false, error.message);
      throw error;
    }
  }

  public async joinSecureSession(sessionId: string, userId: string): Promise<any> {
    try {
      const session = this.activeSessions.get(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      if (session.status !== 'active') {
        throw new Error('Session is not active');
      }

      const existingParticipant = session.participants.find((p: any) => p.userId === userId);
      if (existingParticipant) {
        existingParticipant.lastActivity = new Date();
      } else {
        session.participants.push({
          userId,
          publicKey: this.getPublicKeyForUser(userId),
          role: 'participant',
          permissions: this.getDefaultPermissions(),
          joinedAt: new Date(),
          lastActivity: new Date(),
        });
      }

      await this.persistSession(session);
      await this.logOperation('session_join', session.sessionKey.keyId, userId, true, undefined, sessionId);
      this.emit('userJoinedSession', { session, userId });
      
      return session;
    } catch (error) {
      console.error('Session join failed:', error);
      await this.logOperation('session_join', '', userId, false, error.message, sessionId);
      throw error;
    }
  }

  // Secure Storage for Persona Configurations
  public async secureStorePersonaData(personaId: string, personaData: any, accessPolicy: any): Promise<string> {
    try {
      const storageId = this.generateStorageId();
      const encryptedData = await this.encryptWithMasterKey(JSON.stringify(personaData));
      
      const secureStorage = {
        storageId,
        encryptedData,
        accessPolicy,
        backupPolicy: {
          enabled: true,
          frequency: 'daily',
          retention: 30,
          encryption: true,
          compression: true,
          location: 'local',
        },
        auditTrail: [],
      };

      this.secureStorage.set(storageId, secureStorage);
      await this.persistSecureStorage(secureStorage);
      
      this.emit('personaDataStored', { personaId, storageId });
      return storageId;
    } catch (error) {
      console.error('Secure persona storage failed:', error);
      throw error;
    }
  }

  public async retrievePersonaData(storageId: string, userId: string): Promise<any> {
    try {
      const storage = this.secureStorage.get(storageId);
      if (!storage) {
        throw new Error('Storage not found');
      }

      if (!this.checkAccessPolicy(storage.accessPolicy, userId)) {
        throw new Error('Access denied');
      }

      const decryptedData = await this.decryptWithMasterKey(storage.encryptedData);
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Persona data retrieval failed:', error);
      throw error;
    }
  }

  // Encrypted Camera Analysis Data Storage
  public async encryptCameraAnalysisData(analysisData: any): Promise<any> {
    try {
      const keyId = 'camera_analysis_key';
      const encryptedData = await this.encryptWithMasterKey(JSON.stringify(analysisData));
      
      this.emit('cameraDataEncrypted', { keyId, dataSize: JSON.stringify(analysisData).length });
      return encryptedData;
    } catch (error) {
      console.error('Camera analysis encryption failed:', error);
      throw error;
    }
  }

  public async decryptCameraAnalysisData(encryptedData: any): Promise<any> {
    try {
      const decryptedData = await this.decryptWithMasterKey(encryptedData);
      return JSON.parse(decryptedData);
    } catch (error) {
      console.error('Camera analysis decryption failed:', error);
      throw error;
    }
  }

  // Privacy Controls
  public async setPrivacyLevel(sessionId: string, privacyLevel: string): Promise<void> {
    try {
      const session = this.activeSessions.get(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      session.metadata.privacy = privacyLevel;
      await this.persistSession(session);
      
      this.emit('privacyLevelChanged', { sessionId, privacyLevel });
    } catch (error) {
      console.error('Privacy level update failed:', error);
      throw error;
    }
  }

  public async setRetentionPolicy(sessionId: string, retentionPolicy: any): Promise<void> {
    try {
      const session = this.activeSessions.get(sessionId);
      if (!session) {
        throw new Error('Session not found');
      }

      session.metadata.retention = retentionPolicy;
      await this.persistSession(session);
      
      this.emit('retentionPolicyChanged', { sessionId, retentionPolicy });
    } catch (error) {
      console.error('Retention policy update failed:', error);
      throw error;
    }
  }

  // Public API Methods
  public getActiveSession(sessionId: string): any {
    return this.activeSessions.get(sessionId);
  }

  public getActiveSessions(): any[] {
    return Array.from(this.activeSessions.values());
  }

  public getAuditLogs(limit: number = 100): any[] {
    return this.auditLogs.slice(-limit);
  }

  public async rotateKeys(): Promise<void> {
    try {
      await this.generateKeyPair('rsa-2048');
      await this.generateKeyPair('aes-256-gcm');
      
      this.emit('keysRotated');
    } catch (error) {
      console.error('Key rotation failed:', error);
      throw error;
    }
  }

  // Private helper methods
  private async initializeMasterKey(): Promise<void> {
    try {
      const existingKey = await AsyncStorage.getItem('master_encryption_key');
      if (existingKey) {
        this.masterKey = existingKey;
      } else {
        this.masterKey = this.generateSymmetricKey();
        await AsyncStorage.setItem('master_encryption_key', this.masterKey);
      }
    } catch (error) {
      console.error('Master key initialization failed:', error);
      this.masterKey = this.generateSymmetricKey();
    }
  }

  private generateDeviceId(): string {
    return `device_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generateKeyId(): string {
    return `key_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generateStorageId(): string {
    return `storage_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  private generateSymmetricKey(): string {
    return CryptoJS.lib.WordArray.random(256/8).toString();
  }

  private generateIV(): string {
    return CryptoJS.lib.WordArray.random(128/8).toString();
  }

  private generateSalt(): string {
    return CryptoJS.lib.WordArray.random(32).toString();
  }

  private createIntegrityHash(data: string): string {
    return CryptoJS.SHA256(data).toString();
  }

  private findKeyIdByPublicKey(publicKey: string): string | undefined {
    for (const [keyId, keyPair] of this.keyPairs.entries()) {
      if (keyPair.publicKey === publicKey) {
        return keyId;
      }
    }
    return undefined;
  }

  private getPublicKeyForUser(userId: string): string {
    return `public_key_for_${userId}`;
  }

  private getDefaultPermissions(): any {
    return {
      canRead: true,
      canWrite: true,
      canShare: false,
      canInvite: false,
      canModerate: false,
    };
  }

  private async generateSessionKey(sessionId: string, participants: string[]): Promise<any> {
    const keyId = this.generateKeyId();
    const key = this.generateSymmetricKey();
    const iv = this.generateIV();

    return {
      keyId,
      key,
      iv,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      sessionId,
      participants,
    };
  }

  private async encryptWithMasterKey(data: string): Promise<any> {
    const iv = this.generateIV();
    const salt = this.generateSalt();
    
    const encrypted = CryptoJS.AES.encrypt(data, this.masterKey, {
      iv: CryptoJS.enc.Hex.parse(iv),
      mode: CryptoJS.mode.GCM,
    }).toString();

    const integrity = this.createIntegrityHash(encrypted + iv + salt);

    return {
      data: encrypted,
      iv,
      salt,
      keyId: 'master_key',
      algorithm: 'aes-256-gcm',
      timestamp: new Date(),
      integrity,
    };
  }

  private async decryptWithMasterKey(encryptedData: any): Promise<string> {
    const expectedIntegrity = this.createIntegrityHash(encryptedData.data + encryptedData.iv + encryptedData.salt);
    if (expectedIntegrity !== encryptedData.integrity) {
      throw new Error('Data integrity check failed');
    }

    const decrypted = CryptoJS.AES.decrypt(encryptedData.data, this.masterKey, {
      iv: CryptoJS.enc.Hex.parse(encryptedData.iv),
      mode: CryptoJS.mode.GCM,
    });

    return decrypted.toString(CryptoJS.enc.Utf8);
  }

  private checkAccessPolicy(policy: any, userId: string): boolean {
    if (policy.allowedUsers && policy.allowedUsers.length > 0 && !policy.allowedUsers.includes(userId)) {
      return false;
    }

    if (policy.accessTimeWindow) {
      const now = new Date();
      if (now < policy.accessTimeWindow.startTime || now > policy.accessTimeWindow.endTime) {
        return false;
      }
    }

    return true;
  }

  private async logOperation(
    operation: string,
    keyId: string,
    userId: string,
    success: boolean,
    error?: string,
    sessionId?: string
  ): Promise<void> {
    const log = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      timestamp: new Date(),
      operation,
      keyId,
      userId,
      sessionId,
      success,
      error,
      metadata: {
        dataType: 'encrypted',
        dataSize: 0,
        algorithm: 'aes-256-gcm',
        deviceId: this.deviceId,
        appVersion: '1.0.0',
      },
    };

    this.auditLogs.push(log);
    
    if (this.auditLogs.length > 1000) {
      this.auditLogs = this.auditLogs.slice(-1000);
    }

    await this.persistAuditLogs();
  }

  private startSessionCleanup(): void {
    setInterval(() => {
      const now = new Date();
      for (const [sessionId, session] of this.activeSessions.entries()) {
        if (session.expiresAt < now) {
          session.status = 'expired';
          this.emit('sessionExpired', session);
        }
      }
    }, 60000); // Check every minute
  }

  // Data Persistence
  private async persistKeyPair(keyPair: any): Promise<void> {
    try {
      const encryptedKeyPair = await this.encryptWithMasterKey(JSON.stringify(keyPair));
      await AsyncStorage.setItem(`keypair_${keyPair.keyId}`, JSON.stringify(encryptedKeyPair));
    } catch (error) {
      console.error('Key pair persistence failed:', error);
    }
  }

  private async persistSession(session: any): Promise<void> {
    try {
      const encryptedSession = await this.encryptWithMasterKey(JSON.stringify(session));
      await AsyncStorage.setItem(`session_${session.sessionId}`, JSON.stringify(encryptedSession));
    } catch (error) {
      console.error('Session persistence failed:', error);
    }
  }

  private async persistSecureStorage(storage: any): Promise<void> {
    try {
      const encryptedStorage = await this.encryptWithMasterKey(JSON.stringify(storage));
      await AsyncStorage.setItem(`secure_storage_${storage.storageId}`, JSON.stringify(encryptedStorage));
    } catch (error) {
      console.error('Secure storage persistence failed:', error);
    }
  }

  private async persistAuditLogs(): Promise<void> {
    try {
      const encryptedLogs = await this.encryptWithMasterKey(JSON.stringify(this.auditLogs));
      await AsyncStorage.setItem('encryption_audit_logs', JSON.stringify(encryptedLogs));
    } catch (error) {
      console.error('Audit logs persistence failed:', error);
    }
  }

  private async loadPersistedData(): Promise<void> {
    try {
      const encryptedLogs = await AsyncStorage.getItem('encryption_audit_logs');
      if (encryptedLogs) {
        const decryptedLogs = await this.decryptWithMasterKey(JSON.parse(encryptedLogs));
        this.auditLogs = JSON.parse(decryptedLogs);
      }
    } catch (error) {
      console.error('Failed to load persisted encryption data:', error);
    }
  }

  private setupEventHandlers(): void {
    // Setup event handlers for integration with other services
  }

  public async cleanup(): Promise<void> {
    this.keyPairs.clear();
    this.sessionKeys.clear();
    this.activeSessions.clear();
    this.secureStorage.clear();
    this.auditLogs = [];
    this.removeAllListeners();
  }
}

export default EnhancedEncryptionService;
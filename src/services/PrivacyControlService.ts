// Simple EventEmitter replacement for React Native
class SimpleEventEmitter {
  private listeners: { [event: string]: Function[] } = {};

  on(event: string, listener: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(listener);
  }

  emit(event: string, ...args: any[]) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(listener => listener(...args));
    }
  }

  removeListener(event: string, listener: Function) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(l => l !== listener);
    }
  }

  off(event: string, listener: Function) {
    this.removeListener(event, listener);
  }
}

export interface PrivacySettings {
  dataRetentionDays: number;
  allowAnalytics: boolean;
  allowPersonalization: boolean;
  shareWithThirdParties: boolean;
  encryptionLevel: 'basic' | 'enhanced' | 'maximum';
  anonymizeData: boolean;
  deleteOnRequest: boolean;
}

export interface DataRetentionPolicy {
  category: string;
  retentionDays: number;
  autoDelete: boolean;
  encryptionRequired: boolean;
}

export interface SharingPermission {
  userId: string;
  dataType: string;
  permission: 'read' | 'write' | 'admin';
  expiresAt?: Date;
  granted: boolean;
}

export interface ConsentRecord {
  userId: string;
  consentType: string;
  granted: boolean;
  timestamp: Date;
  version: string;
  ipAddress?: string;
}

export class PrivacyControlService extends SimpleEventEmitter {
  private privacySettings: Map<string, PrivacySettings> = new Map();
  private retentionPolicies: DataRetentionPolicy[] = [];
  private sharingPermissions: Map<string, SharingPermission[]> = new Map();
  private consentRecords: Map<string, ConsentRecord[]> = new Map();

  constructor() {
    super();
    this.initializeDefaultPolicies();
  }

  // Privacy Settings Management
  async getPrivacySettings(userId: string): Promise<PrivacySettings> {
    const settings = this.privacySettings.get(userId);
    if (!settings) {
      return this.getDefaultPrivacySettings();
    }
    return settings;
  }

  async updatePrivacySettings(userId: string, settings: Partial<PrivacySettings>): Promise<void> {
    const currentSettings = await this.getPrivacySettings(userId);
    const updatedSettings = { ...currentSettings, ...settings };
    
    this.privacySettings.set(userId, updatedSettings);
    this.emit('privacySettingsUpdated', { userId, settings: updatedSettings });
    
    // Apply retention policies based on new settings
    await this.applyRetentionPolicies(userId);
  }

  // Data Retention Management
  async setRetentionPolicy(policy: DataRetentionPolicy): Promise<void> {
    const existingIndex = this.retentionPolicies.findIndex(p => p.category === policy.category);
    
    if (existingIndex >= 0) {
      this.retentionPolicies[existingIndex] = policy;
    } else {
      this.retentionPolicies.push(policy);
    }
    
    this.emit('retentionPolicyUpdated', policy);
  }

  async getRetentionPolicies(): Promise<DataRetentionPolicy[]> {
    return [...this.retentionPolicies];
  }

  async applyRetentionPolicies(userId: string): Promise<void> {
    const userSettings = await this.getPrivacySettings(userId);
    
    for (const policy of this.retentionPolicies) {
      if (policy.autoDelete) {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - policy.retentionDays);
        
        // Emit event for data cleanup
        this.emit('dataCleanupRequired', {
          userId,
          category: policy.category,
          cutoffDate,
          encryptionRequired: policy.encryptionRequired
        });
      }
    }
  }

  // Sharing Permissions Management
  async grantSharingPermission(permission: SharingPermission): Promise<void> {
    const userPermissions = this.sharingPermissions.get(permission.userId) || [];
    
    // Remove existing permission for same data type if exists
    const filteredPermissions = userPermissions.filter(
      p => !(p.dataType === permission.dataType && p.userId === permission.userId)
    );
    
    filteredPermissions.push(permission);
    this.sharingPermissions.set(permission.userId, filteredPermissions);
    
    this.emit('sharingPermissionGranted', permission);
  }

  async revokeSharingPermission(userId: string, dataType: string): Promise<void> {
    const userPermissions = this.sharingPermissions.get(userId) || [];
    const updatedPermissions = userPermissions.filter(p => p.dataType !== dataType);
    
    this.sharingPermissions.set(userId, updatedPermissions);
    this.emit('sharingPermissionRevoked', { userId, dataType });
  }

  async getSharingPermissions(userId: string): Promise<SharingPermission[]> {
    const permissions = this.sharingPermissions.get(userId) || [];
    
    // Filter out expired permissions
    const now = new Date();
    return permissions.filter(p => !p.expiresAt || p.expiresAt > now);
  }

  // Consent Management
  async recordConsent(consent: ConsentRecord): Promise<void> {
    const userConsents = this.consentRecords.get(consent.userId) || [];
    userConsents.push(consent);
    
    this.consentRecords.set(consent.userId, userConsents);
    this.emit('consentRecorded', consent);
  }

  async getConsentHistory(userId: string): Promise<ConsentRecord[]> {
    return this.consentRecords.get(userId) || [];
  }

  async hasValidConsent(userId: string, consentType: string): Promise<boolean> {
    const consents = await this.getConsentHistory(userId);
    const latestConsent = consents
      .filter(c => c.consentType === consentType)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
    
    return latestConsent?.granted || false;
  }

  // Data Export and Deletion
  async exportUserData(userId: string): Promise<any> {
    const settings = await this.getPrivacySettings(userId);
    const permissions = await this.getSharingPermissions(userId);
    const consents = await this.getConsentHistory(userId);
    
    const exportData = {
      userId,
      privacySettings: settings,
      sharingPermissions: permissions,
      consentHistory: consents,
      exportTimestamp: new Date().toISOString()
    };
    
    this.emit('dataExported', { userId, exportData });
    return exportData;
  }

  async deleteUserData(userId: string): Promise<void> {
    // Remove all user data
    this.privacySettings.delete(userId);
    this.sharingPermissions.delete(userId);
    this.consentRecords.delete(userId);
    
    // Emit event for external data cleanup
    this.emit('userDataDeleted', { userId, timestamp: new Date() });
  }

  // Compliance and Auditing
  async generateComplianceReport(userId: string): Promise<any> {
    const settings = await this.getPrivacySettings(userId);
    const permissions = await this.getSharingPermissions(userId);
    const consents = await this.getConsentHistory(userId);
    
    return {
      userId,
      complianceStatus: {
        hasValidConsent: await this.hasValidConsent(userId, 'data_processing'),
        dataRetentionCompliant: this.checkRetentionCompliance(userId),
        encryptionLevel: settings.encryptionLevel,
        sharingPermissionsCount: permissions.length
      },
      lastUpdated: new Date().toISOString()
    };
  }

  // Private helper methods
  private getDefaultPrivacySettings(): PrivacySettings {
    return {
      dataRetentionDays: 365,
      allowAnalytics: false,
      allowPersonalization: true,
      shareWithThirdParties: false,
      encryptionLevel: 'enhanced',
      anonymizeData: true,
      deleteOnRequest: true
    };
  }

  private initializeDefaultPolicies(): void {
    const defaultPolicies: DataRetentionPolicy[] = [
      {
        category: 'user_data',
        retentionDays: 365,
        autoDelete: true,
        encryptionRequired: true
      },
      {
        category: 'analytics',
        retentionDays: 90,
        autoDelete: true,
        encryptionRequired: false
      },
      {
        category: 'logs',
        retentionDays: 30,
        autoDelete: true,
        encryptionRequired: false
      }
    ];

    this.retentionPolicies = defaultPolicies;
  }

  private checkRetentionCompliance(userId: string): boolean {
    // Implementation would check if user data complies with retention policies
    return true;
  }
}

export const privacyControlService = new PrivacyControlService();
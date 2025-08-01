import { PrivacyControlService, PrivacySettings, DataRetentionPolicy, SharingPermission, ConsentRecord } from '../PrivacyControlService';

describe('PrivacyControlService', () => {
  let service: PrivacyControlService;
  const testUserId = 'test-user-123';

  beforeEach(() => {
    service = new PrivacyControlService();
  });

  afterEach(() => {
    service.removeAllListeners();
  });

  describe('Privacy Settings Management', () => {
    it('should return default privacy settings for new user', async () => {
      const settings = await service.getPrivacySettings(testUserId);
      
      expect(settings).toEqual({
        dataRetentionDays: 365,
        allowAnalytics: false,
        allowPersonalization: true,
        shareWithThirdParties: false,
        encryptionLevel: 'enhanced',
        anonymizeData: true,
        deleteOnRequest: true
      });
    });

    it('should update privacy settings and emit event', async () => {
      const eventSpy = jest.fn();
      service.on('privacySettingsUpdated', eventSpy);

      const updates: Partial<PrivacySettings> = {
        allowAnalytics: true,
        encryptionLevel: 'maximum'
      };

      await service.updatePrivacySettings(testUserId, updates);
      const settings = await service.getPrivacySettings(testUserId);

      expect(settings.allowAnalytics).toBe(true);
      expect(settings.encryptionLevel).toBe('maximum');
      expect(eventSpy).toHaveBeenCalledWith({
        userId: testUserId,
        settings: expect.objectContaining(updates)
      });
    });

    it('should preserve existing settings when updating partial settings', async () => {
      // First update
      await service.updatePrivacySettings(testUserId, { allowAnalytics: true });
      
      // Second update
      await service.updatePrivacySettings(testUserId, { encryptionLevel: 'maximum' });
      
      const settings = await service.getPrivacySettings(testUserId);
      expect(settings.allowAnalytics).toBe(true);
      expect(settings.encryptionLevel).toBe('maximum');
    });
  });

  describe('Data Retention Management', () => {
    it('should set and retrieve retention policies', async () => {
      const policy: DataRetentionPolicy = {
        category: 'test_data',
        retentionDays: 30,
        autoDelete: true,
        encryptionRequired: true
      };

      await service.setRetentionPolicy(policy);
      const policies = await service.getRetentionPolicies();

      expect(policies).toContainEqual(policy);
    });

    it('should update existing retention policy', async () => {
      const initialPolicy: DataRetentionPolicy = {
        category: 'test_data',
        retentionDays: 30,
        autoDelete: true,
        encryptionRequired: true
      };

      const updatedPolicy: DataRetentionPolicy = {
        category: 'test_data',
        retentionDays: 60,
        autoDelete: false,
        encryptionRequired: false
      };

      await service.setRetentionPolicy(initialPolicy);
      await service.setRetentionPolicy(updatedPolicy);
      
      const policies = await service.getRetentionPolicies();
      const testPolicy = policies.find(p => p.category === 'test_data');

      expect(testPolicy).toEqual(updatedPolicy);
    });

    it('should emit retention policy updated event', async () => {
      const eventSpy = jest.fn();
      service.on('retentionPolicyUpdated', eventSpy);

      const policy: DataRetentionPolicy = {
        category: 'test_data',
        retentionDays: 30,
        autoDelete: true,
        encryptionRequired: true
      };

      await service.setRetentionPolicy(policy);
      expect(eventSpy).toHaveBeenCalledWith(policy);
    });

    it('should apply retention policies and emit cleanup events', async () => {
      const cleanupSpy = jest.fn();
      service.on('dataCleanupRequired', cleanupSpy);

      const policy: DataRetentionPolicy = {
        category: 'test_data',
        retentionDays: 30,
        autoDelete: true,
        encryptionRequired: true
      };

      await service.setRetentionPolicy(policy);
      await service.applyRetentionPolicies(testUserId);

      expect(cleanupSpy).toHaveBeenCalledWith({
        userId: testUserId,
        category: 'test_data',
        cutoffDate: expect.any(Date),
        encryptionRequired: true
      });
    });
  });

  describe('Sharing Permissions Management', () => {
    it('should grant sharing permission', async () => {
      const permission: SharingPermission = {
        userId: testUserId,
        dataType: 'profile',
        permission: 'read',
        granted: true
      };

      await service.grantSharingPermission(permission);
      const permissions = await service.getSharingPermissions(testUserId);

      expect(permissions).toContainEqual(permission);
    });

    it('should revoke sharing permission', async () => {
      const permission: SharingPermission = {
        userId: testUserId,
        dataType: 'profile',
        permission: 'read',
        granted: true
      };

      await service.grantSharingPermission(permission);
      await service.revokeSharingPermission(testUserId, 'profile');
      
      const permissions = await service.getSharingPermissions(testUserId);
      expect(permissions).not.toContainEqual(permission);
    });

    it('should filter out expired permissions', async () => {
      const expiredPermission: SharingPermission = {
        userId: testUserId,
        dataType: 'profile',
        permission: 'read',
        expiresAt: new Date(Date.now() - 1000), // Expired 1 second ago
        granted: true
      };

      const validPermission: SharingPermission = {
        userId: testUserId,
        dataType: 'settings',
        permission: 'write',
        expiresAt: new Date(Date.now() + 86400000), // Expires in 1 day
        granted: true
      };

      await service.grantSharingPermission(expiredPermission);
      await service.grantSharingPermission(validPermission);
      
      const permissions = await service.getSharingPermissions(testUserId);
      
      expect(permissions).not.toContainEqual(expiredPermission);
      expect(permissions).toContainEqual(validPermission);
    });

    it('should replace existing permission for same data type', async () => {
      const permission1: SharingPermission = {
        userId: testUserId,
        dataType: 'profile',
        permission: 'read',
        granted: true
      };

      const permission2: SharingPermission = {
        userId: testUserId,
        dataType: 'profile',
        permission: 'write',
        granted: true
      };

      await service.grantSharingPermission(permission1);
      await service.grantSharingPermission(permission2);
      
      const permissions = await service.getSharingPermissions(testUserId);
      const profilePermissions = permissions.filter(p => p.dataType === 'profile');
      
      expect(profilePermissions).toHaveLength(1);
      expect(profilePermissions[0].permission).toBe('write');
    });
  });

  describe('Consent Management', () => {
    it('should record consent', async () => {
      const consent: ConsentRecord = {
        userId: testUserId,
        consentType: 'data_processing',
        granted: true,
        timestamp: new Date(),
        version: '1.0'
      };

      await service.recordConsent(consent);
      const history = await service.getConsentHistory(testUserId);

      expect(history).toContainEqual(consent);
    });

    it('should check valid consent', async () => {
      const consent: ConsentRecord = {
        userId: testUserId,
        consentType: 'marketing',
        granted: true,
        timestamp: new Date(),
        version: '1.0'
      };

      await service.recordConsent(consent);
      const hasConsent = await service.hasValidConsent(testUserId, 'marketing');

      expect(hasConsent).toBe(true);
    });

    it('should return false for non-existent consent', async () => {
      const hasConsent = await service.hasValidConsent(testUserId, 'non_existent');
      expect(hasConsent).toBe(false);
    });

    it('should return latest consent status', async () => {
      const consent1: ConsentRecord = {
        userId: testUserId,
        consentType: 'analytics',
        granted: true,
        timestamp: new Date(Date.now() - 1000),
        version: '1.0'
      };

      const consent2: ConsentRecord = {
        userId: testUserId,
        consentType: 'analytics',
        granted: false,
        timestamp: new Date(),
        version: '1.0'
      };

      await service.recordConsent(consent1);
      await service.recordConsent(consent2);
      
      const hasConsent = await service.hasValidConsent(testUserId, 'analytics');
      expect(hasConsent).toBe(false);
    });
  });

  describe('Data Export and Deletion', () => {
    it('should export user data', async () => {
      // Set up some data
      await service.updatePrivacySettings(testUserId, { allowAnalytics: true });
      
      const permission: SharingPermission = {
        userId: testUserId,
        dataType: 'profile',
        permission: 'read',
        granted: true
      };
      await service.grantSharingPermission(permission);

      const consent: ConsentRecord = {
        userId: testUserId,
        consentType: 'data_processing',
        granted: true,
        timestamp: new Date(),
        version: '1.0'
      };
      await service.recordConsent(consent);

      const exportData = await service.exportUserData(testUserId);

      expect(exportData).toEqual({
        userId: testUserId,
        privacySettings: expect.objectContaining({ allowAnalytics: true }),
        sharingPermissions: [permission],
        consentHistory: [consent],
        exportTimestamp: expect.any(String)
      });
    });

    it('should delete user data', async () => {
      // Set up some data
      await service.updatePrivacySettings(testUserId, { allowAnalytics: true });
      
      const eventSpy = jest.fn();
      service.on('userDataDeleted', eventSpy);

      await service.deleteUserData(testUserId);

      // Verify data is deleted
      const settings = await service.getPrivacySettings(testUserId);
      const permissions = await service.getSharingPermissions(testUserId);
      const consents = await service.getConsentHistory(testUserId);

      expect(settings).toEqual(expect.objectContaining({
        allowAnalytics: false // Default value
      }));
      expect(permissions).toHaveLength(0);
      expect(consents).toHaveLength(0);
      expect(eventSpy).toHaveBeenCalledWith({
        userId: testUserId,
        timestamp: expect.any(Date)
      });
    });
  });

  describe('Compliance and Auditing', () => {
    it('should generate compliance report', async () => {
      const consent: ConsentRecord = {
        userId: testUserId,
        consentType: 'data_processing',
        granted: true,
        timestamp: new Date(),
        version: '1.0'
      };
      await service.recordConsent(consent);

      const report = await service.generateComplianceReport(testUserId);

      expect(report).toEqual({
        userId: testUserId,
        complianceStatus: {
          hasValidConsent: true,
          dataRetentionCompliant: true,
          encryptionLevel: 'enhanced',
          sharingPermissionsCount: 0
        },
        lastUpdated: expect.any(String)
      });
    });
  });
});
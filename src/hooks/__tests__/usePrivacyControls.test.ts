import { renderHook, act, waitFor } from '@testing-library/react-native';
import { usePrivacyControls } from '../usePrivacyControls';
import { PrivacySettings, DataRetentionPolicy, SharingPermission, ConsentRecord } from '../../services/PrivacyControlService';

// Mock the PrivacyControlService
jest.mock('../../services/PrivacyControlService', () => ({
  privacyControlService: {
    getPrivacySettings: jest.fn(),
    getRetentionPolicies: jest.fn(),
    getSharingPermissions: jest.fn(),
    getConsentHistory: jest.fn(),
    updatePrivacySettings: jest.fn(),
    setRetentionPolicy: jest.fn(),
    grantSharingPermission: jest.fn(),
    revokeSharingPermission: jest.fn(),
    recordConsent: jest.fn(),
    hasValidConsent: jest.fn(),
    exportUserData: jest.fn(),
    deleteUserData: jest.fn(),
    generateComplianceReport: jest.fn(),
    on: jest.fn(),
    off: jest.fn()
  }
}));

describe('usePrivacyControls', () => {
  const testUserId = 'test-user-123';
  let mockPrivacyService: any;

  beforeEach(() => {
    mockPrivacyService = require('../../services/PrivacyControlService').privacyControlService;
    jest.clearAllMocks();

    // Setup default mock responses
    mockPrivacyService.getPrivacySettings.mockResolvedValue({
      dataRetentionDays: 365,
      allowAnalytics: false,
      allowPersonalization: true,
      shareWithThirdParties: false,
      encryptionLevel: 'enhanced',
      anonymizeData: true,
      deleteOnRequest: true
    });

    mockPrivacyService.getRetentionPolicies.mockResolvedValue([
      {
        category: 'user_data',
        retentionDays: 365,
        autoDelete: true,
        encryptionRequired: true
      }
    ]);

    mockPrivacyService.getSharingPermissions.mockResolvedValue([]);
    mockPrivacyService.getConsentHistory.mockResolvedValue([]);
  });

  it('should initialize with loading state', () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    expect(result.current.loading).toBe(true);
    expect(result.current.privacySettings).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('should load privacy data on mount', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(mockPrivacyService.getPrivacySettings).toHaveBeenCalledWith(testUserId);
    expect(mockPrivacyService.getRetentionPolicies).toHaveBeenCalled();
    expect(mockPrivacyService.getSharingPermissions).toHaveBeenCalledWith(testUserId);
    expect(mockPrivacyService.getConsentHistory).toHaveBeenCalledWith(testUserId);

    expect(result.current.privacySettings).toEqual({
      dataRetentionDays: 365,
      allowAnalytics: false,
      allowPersonalization: true,
      shareWithThirdParties: false,
      encryptionLevel: 'enhanced',
      anonymizeData: true,
      deleteOnRequest: true
    });

    expect(result.current.retentionPolicies).toHaveLength(1);
    expect(result.current.sharingPermissions).toHaveLength(0);
    expect(result.current.consentHistory).toHaveLength(0);
  });

  it('should handle loading errors', async () => {
    mockPrivacyService.getPrivacySettings.mockRejectedValue(new Error('Load failed'));

    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Load failed');
  });

  it('should update privacy settings', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const updates: Partial<PrivacySettings> = {
      allowAnalytics: true,
      encryptionLevel: 'maximum'
    };

    await act(async () => {
      await result.current.updatePrivacySettings(updates);
    });

    expect(mockPrivacyService.updatePrivacySettings).toHaveBeenCalledWith(testUserId, updates);
  });

  it('should handle privacy settings update errors', async () => {
    mockPrivacyService.updatePrivacySettings.mockRejectedValue(new Error('Update failed'));

    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const updates: Partial<PrivacySettings> = { allowAnalytics: true };

    await act(async () => {
      try {
        await result.current.updatePrivacySettings(updates);
      } catch (error) {
        // Expected to throw
      }
    });

    expect(result.current.error).toBe('Failed to update privacy settings');
  });

  it('should set retention policy', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const policy: DataRetentionPolicy = {
      category: 'test_data',
      retentionDays: 30,
      autoDelete: true,
      encryptionRequired: true
    };

    await act(async () => {
      await result.current.setRetentionPolicy(policy);
    });

    expect(mockPrivacyService.setRetentionPolicy).toHaveBeenCalledWith(policy);
  });

  it('should grant sharing permission', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const permission: SharingPermission = {
      userId: testUserId,
      dataType: 'profile',
      permission: 'read',
      granted: true
    };

    await act(async () => {
      await result.current.grantSharingPermission(permission);
    });

    expect(mockPrivacyService.grantSharingPermission).toHaveBeenCalledWith(permission);
  });

  it('should revoke sharing permission', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.revokeSharingPermission('profile');
    });

    expect(mockPrivacyService.revokeSharingPermission).toHaveBeenCalledWith(testUserId, 'profile');
  });

  it('should record consent', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.recordConsent('data_processing', true);
    });

    expect(mockPrivacyService.recordConsent).toHaveBeenCalledWith({
      userId: testUserId,
      consentType: 'data_processing',
      granted: true,
      timestamp: expect.any(Date),
      version: '1.0',
      ipAddress: undefined
    });
  });

  it('should check valid consent', async () => {
    mockPrivacyService.hasValidConsent.mockResolvedValue(true);

    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const hasConsent = await result.current.hasValidConsent('marketing');

    expect(hasConsent).toBe(true);
    expect(mockPrivacyService.hasValidConsent).toHaveBeenCalledWith(testUserId, 'marketing');
  });

  it('should export user data', async () => {
    const mockExportData = {
      userId: testUserId,
      privacySettings: {},
      sharingPermissions: [],
      consentHistory: [],
      exportTimestamp: '2025-07-31T12:00:00.000Z'
    };

    mockPrivacyService.exportUserData.mockResolvedValue(mockExportData);

    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const exportData = await result.current.exportUserData();

    expect(exportData).toEqual(mockExportData);
    expect(mockPrivacyService.exportUserData).toHaveBeenCalledWith(testUserId);
  });

  it('should delete user data', async () => {
    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.deleteUserData();
    });

    expect(mockPrivacyService.deleteUserData).toHaveBeenCalledWith(testUserId);
  });

  it('should generate compliance report', async () => {
    const mockReport = {
      userId: testUserId,
      complianceStatus: {
        hasValidConsent: true,
        dataRetentionCompliant: true,
        encryptionLevel: 'enhanced',
        sharingPermissionsCount: 0
      },
      lastUpdated: '2025-07-31T12:00:00.000Z'
    };

    mockPrivacyService.generateComplianceReport.mockResolvedValue(mockReport);

    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const report = await result.current.generateComplianceReport();

    expect(report).toEqual(mockReport);
    expect(mockPrivacyService.generateComplianceReport).toHaveBeenCalledWith(testUserId);
  });

  it('should set up event listeners on mount', () => {
    renderHook(() => usePrivacyControls(testUserId));

    expect(mockPrivacyService.on).toHaveBeenCalledWith('privacySettingsUpdated', expect.any(Function));
    expect(mockPrivacyService.on).toHaveBeenCalledWith('retentionPolicyUpdated', expect.any(Function));
    expect(mockPrivacyService.on).toHaveBeenCalledWith('sharingPermissionGranted', expect.any(Function));
    expect(mockPrivacyService.on).toHaveBeenCalledWith('sharingPermissionRevoked', expect.any(Function));
    expect(mockPrivacyService.on).toHaveBeenCalledWith('consentRecorded', expect.any(Function));
  });

  it('should clean up event listeners on unmount', () => {
    const { unmount } = renderHook(() => usePrivacyControls(testUserId));

    unmount();

    expect(mockPrivacyService.off).toHaveBeenCalledWith('privacySettingsUpdated', expect.any(Function));
    expect(mockPrivacyService.off).toHaveBeenCalledWith('retentionPolicyUpdated', expect.any(Function));
    expect(mockPrivacyService.off).toHaveBeenCalledWith('sharingPermissionGranted', expect.any(Function));
    expect(mockPrivacyService.off).toHaveBeenCalledWith('sharingPermissionRevoked', expect.any(Function));
    expect(mockPrivacyService.off).toHaveBeenCalledWith('consentRecorded', expect.any(Function));
  });

  it('should handle privacy settings update events', async () => {
    let settingsUpdateHandler: Function;

    mockPrivacyService.on.mockImplementation((event: string, handler: Function) => {
      if (event === 'privacySettingsUpdated') {
        settingsUpdateHandler = handler;
      }
    });

    const { result } = renderHook(() => usePrivacyControls(testUserId));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const updatedSettings = {
      dataRetentionDays: 180,
      allowAnalytics: true,
      allowPersonalization: true,
      shareWithThirdParties: false,
      encryptionLevel: 'maximum',
      anonymizeData: true,
      deleteOnRequest: true
    };

    act(() => {
      settingsUpdateHandler({ userId: testUserId, settings: updatedSettings });
    });

    expect(result.current.privacySettings).toEqual(updatedSettings);
  });

  it('should not reload data if userId is empty', () => {
    renderHook(() => usePrivacyControls(''));

    expect(mockPrivacyService.getPrivacySettings).not.toHaveBeenCalled();
    expect(mockPrivacyService.getRetentionPolicies).not.toHaveBeenCalled();
    expect(mockPrivacyService.getSharingPermissions).not.toHaveBeenCalled();
    expect(mockPrivacyService.getConsentHistory).not.toHaveBeenCalled();
  });

  it('should reload data when userId changes', async () => {
    const { rerender } = renderHook(
      ({ userId }) => usePrivacyControls(userId),
      { initialProps: { userId: 'user1' } }
    );

    await waitFor(() => {
      expect(mockPrivacyService.getPrivacySettings).toHaveBeenCalledWith('user1');
    });

    jest.clearAllMocks();

    rerender({ userId: 'user2' });

    await waitFor(() => {
      expect(mockPrivacyService.getPrivacySettings).toHaveBeenCalledWith('user2');
    });
  });
});
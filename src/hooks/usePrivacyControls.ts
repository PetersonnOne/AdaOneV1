import { useState, useEffect, useCallback } from 'react';
import { 
  privacyControlService, 
  PrivacySettings, 
  DataRetentionPolicy, 
  SharingPermission, 
  ConsentRecord 
} from '../services/PrivacyControlService';

export interface UsePrivacyControlsReturn {
  // Privacy Settings
  privacySettings: PrivacySettings | null;
  updatePrivacySettings: (settings: Partial<PrivacySettings>) => Promise<void>;
  
  // Data Retention
  retentionPolicies: DataRetentionPolicy[];
  setRetentionPolicy: (policy: DataRetentionPolicy) => Promise<void>;
  
  // Sharing Permissions
  sharingPermissions: SharingPermission[];
  grantSharingPermission: (permission: SharingPermission) => Promise<void>;
  revokeSharingPermission: (dataType: string) => Promise<void>;
  
  // Consent Management
  consentHistory: ConsentRecord[];
  recordConsent: (consentType: string, granted: boolean) => Promise<void>;
  hasValidConsent: (consentType: string) => Promise<boolean>;
  
  // Data Management
  exportUserData: () => Promise<any>;
  deleteUserData: () => Promise<void>;
  generateComplianceReport: () => Promise<any>;
  
  // State
  loading: boolean;
  error: string | null;
}

export const usePrivacyControls = (userId: string): UsePrivacyControlsReturn => {
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings | null>(null);
  const [retentionPolicies, setRetentionPolicies] = useState<DataRetentionPolicy[]>([]);
  const [sharingPermissions, setSharingPermissions] = useState<SharingPermission[]>([]);
  const [consentHistory, setConsentHistory] = useState<ConsentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load initial data
  useEffect(() => {
    const loadPrivacyData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [settings, policies, permissions, consents] = await Promise.all([
          privacyControlService.getPrivacySettings(userId),
          privacyControlService.getRetentionPolicies(),
          privacyControlService.getSharingPermissions(userId),
          privacyControlService.getConsentHistory(userId)
        ]);

        setPrivacySettings(settings);
        setRetentionPolicies(policies);
        setSharingPermissions(permissions);
        setConsentHistory(consents);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load privacy data');
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      loadPrivacyData();
    }
  }, [userId]);

  // Set up event listeners
  useEffect(() => {
    const handlePrivacySettingsUpdated = (data: { userId: string; settings: PrivacySettings }) => {
      if (data.userId === userId) {
        setPrivacySettings(data.settings);
      }
    };

    const handleRetentionPolicyUpdated = (policy: DataRetentionPolicy) => {
      setRetentionPolicies(prev => {
        const existingIndex = prev.findIndex(p => p.category === policy.category);
        if (existingIndex >= 0) {
          const updated = [...prev];
          updated[existingIndex] = policy;
          return updated;
        }
        return [...prev, policy];
      });
    };

    const handleSharingPermissionGranted = (permission: SharingPermission) => {
      if (permission.userId === userId) {
        setSharingPermissions(prev => {
          const filtered = prev.filter(p => p.dataType !== permission.dataType);
          return [...filtered, permission];
        });
      }
    };

    const handleSharingPermissionRevoked = (data: { userId: string; dataType: string }) => {
      if (data.userId === userId) {
        setSharingPermissions(prev => prev.filter(p => p.dataType !== data.dataType));
      }
    };

    const handleConsentRecorded = (consent: ConsentRecord) => {
      if (consent.userId === userId) {
        setConsentHistory(prev => [...prev, consent]);
      }
    };

    // Add event listeners
    privacyControlService.on('privacySettingsUpdated', handlePrivacySettingsUpdated);
    privacyControlService.on('retentionPolicyUpdated', handleRetentionPolicyUpdated);
    privacyControlService.on('sharingPermissionGranted', handleSharingPermissionGranted);
    privacyControlService.on('sharingPermissionRevoked', handleSharingPermissionRevoked);
    privacyControlService.on('consentRecorded', handleConsentRecorded);

    return () => {
      privacyControlService.off('privacySettingsUpdated', handlePrivacySettingsUpdated);
      privacyControlService.off('retentionPolicyUpdated', handleRetentionPolicyUpdated);
      privacyControlService.off('sharingPermissionGranted', handleSharingPermissionGranted);
      privacyControlService.off('sharingPermissionRevoked', handleSharingPermissionRevoked);
      privacyControlService.off('consentRecorded', handleConsentRecorded);
    };
  }, [userId]);

  // Privacy Settings Management
  const updatePrivacySettings = useCallback(async (settings: Partial<PrivacySettings>) => {
    try {
      setError(null);
      await privacyControlService.updatePrivacySettings(userId, settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update privacy settings');
      throw err;
    }
  }, [userId]);

  // Data Retention Management
  const setRetentionPolicy = useCallback(async (policy: DataRetentionPolicy) => {
    try {
      setError(null);
      await privacyControlService.setRetentionPolicy(policy);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set retention policy');
      throw err;
    }
  }, []);

  // Sharing Permissions Management
  const grantSharingPermission = useCallback(async (permission: SharingPermission) => {
    try {
      setError(null);
      await privacyControlService.grantSharingPermission(permission);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to grant sharing permission');
      throw err;
    }
  }, []);

  const revokeSharingPermission = useCallback(async (dataType: string) => {
    try {
      setError(null);
      await privacyControlService.revokeSharingPermission(userId, dataType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke sharing permission');
      throw err;
    }
  }, [userId]);

  // Consent Management
  const recordConsent = useCallback(async (consentType: string, granted: boolean) => {
    try {
      setError(null);
      const consent: ConsentRecord = {
        userId,
        consentType,
        granted,
        timestamp: new Date(),
        version: '1.0',
        ipAddress: undefined // Would be populated from request context
      };
      await privacyControlService.recordConsent(consent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record consent');
      throw err;
    }
  }, [userId]);

  const hasValidConsent = useCallback(async (consentType: string): Promise<boolean> => {
    try {
      setError(null);
      return await privacyControlService.hasValidConsent(userId, consentType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check consent');
      return false;
    }
  }, [userId]);

  // Data Management
  const exportUserData = useCallback(async () => {
    try {
      setError(null);
      return await privacyControlService.exportUserData(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export user data');
      throw err;
    }
  }, [userId]);

  const deleteUserData = useCallback(async () => {
    try {
      setError(null);
      await privacyControlService.deleteUserData(userId);
      // Reset local state
      setPrivacySettings(null);
      setSharingPermissions([]);
      setConsentHistory([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user data');
      throw err;
    }
  }, [userId]);

  const generateComplianceReport = useCallback(async () => {
    try {
      setError(null);
      return await privacyControlService.generateComplianceReport(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate compliance report');
      throw err;
    }
  }, [userId]);

  return {
    // Privacy Settings
    privacySettings,
    updatePrivacySettings,
    
    // Data Retention
    retentionPolicies,
    setRetentionPolicy,
    
    // Sharing Permissions
    sharingPermissions,
    grantSharingPermission,
    revokeSharingPermission,
    
    // Consent Management
    consentHistory,
    recordConsent,
    hasValidConsent,
    
    // Data Management
    exportUserData,
    deleteUserData,
    generateComplianceReport,
    
    // State
    loading,
    error
  };
};
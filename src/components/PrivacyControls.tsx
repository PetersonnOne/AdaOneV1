import React, { useState } from 'react';
import { usePrivacyControls } from '../hooks/usePrivacyControls';
import { PrivacySettings, DataRetentionPolicy, SharingPermission } from '../services/PrivacyControlService';

interface PrivacyControlsProps {
  userId: string;
}

export const PrivacyControls: React.FC<PrivacyControlsProps> = ({ userId }) => {
  const {
    privacySettings,
    updatePrivacySettings,
    retentionPolicies,
    setRetentionPolicy,
    sharingPermissions,
    grantSharingPermission,
    revokeSharingPermission,
    consentHistory,
    recordConsent,
    exportUserData,
    deleteUserData,
    generateComplianceReport,
    loading,
    error
  } = usePrivacyControls(userId);

  const [activeTab, setActiveTab] = useState<'settings' | 'retention' | 'sharing' | 'consent' | 'data'>('settings');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (loading) {
    return <div className="privacy-controls loading">Loading privacy controls...</div>;
  }

  if (error) {
    return <div className="privacy-controls error">Error: {error}</div>;
  }

  const handleSettingsUpdate = async (field: keyof PrivacySettings, value: any) => {
    try {
      await updatePrivacySettings({ [field]: value });
    } catch (err) {
      console.error('Failed to update privacy settings:', err);
    }
  };

  const handleExportData = async () => {
    try {
      const data = await exportUserData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `privacy-data-${userId}-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export data:', err);
    }
  };

  const handleDeleteData = async () => {
    try {
      await deleteUserData();
      setShowDeleteConfirm(false);
      alert('Your data has been successfully deleted.');
    } catch (err) {
      console.error('Failed to delete data:', err);
    }
  };

  const renderPrivacySettings = () => (
    <div className="privacy-section">
      <h3>Privacy Settings</h3>
      {privacySettings && (
        <div className="settings-grid">
          <div className="setting-item">
            <label>Data Retention (days):</label>
            <input
              type="number"
              value={privacySettings.dataRetentionDays}
              onChange={(e) => handleSettingsUpdate('dataRetentionDays', parseInt(e.target.value))}
              min="1"
              max="3650"
            />
          </div>
          
          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={privacySettings.allowAnalytics}
                onChange={(e) => handleSettingsUpdate('allowAnalytics', e.target.checked)}
              />
              Allow Analytics
            </label>
          </div>
          
          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={privacySettings.allowPersonalization}
                onChange={(e) => handleSettingsUpdate('allowPersonalization', e.target.checked)}
              />
              Allow Personalization
            </label>
          </div>
          
          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={privacySettings.shareWithThirdParties}
                onChange={(e) => handleSettingsUpdate('shareWithThirdParties', e.target.checked)}
              />
              Share with Third Parties
            </label>
          </div>
          
          <div className="setting-item">
            <label>Encryption Level:</label>
            <select
              value={privacySettings.encryptionLevel}
              onChange={(e) => handleSettingsUpdate('encryptionLevel', e.target.value)}
            >
              <option value="basic">Basic</option>
              <option value="enhanced">Enhanced</option>
              <option value="maximum">Maximum</option>
            </select>
          </div>
          
          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={privacySettings.anonymizeData}
                onChange={(e) => handleSettingsUpdate('anonymizeData', e.target.checked)}
              />
              Anonymize Data
            </label>
          </div>
          
          <div className="setting-item">
            <label>
              <input
                type="checkbox"
                checked={privacySettings.deleteOnRequest}
                onChange={(e) => handleSettingsUpdate('deleteOnRequest', e.target.checked)}
              />
              Allow Delete on Request
            </label>
          </div>
        </div>
      )}
    </div>
  );

  const renderRetentionPolicies = () => (
    <div className="privacy-section">
      <h3>Data Retention Policies</h3>
      <div className="policies-list">
        {retentionPolicies.map((policy, index) => (
          <div key={index} className="policy-item">
            <div className="policy-info">
              <strong>{policy.category}</strong>
              <span>Retention: {policy.retentionDays} days</span>
              <span>Auto-delete: {policy.autoDelete ? 'Yes' : 'No'}</span>
              <span>Encryption: {policy.encryptionRequired ? 'Required' : 'Optional'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSharingPermissions = () => (
    <div className="privacy-section">
      <h3>Sharing Permissions</h3>
      <div className="permissions-list">
        {sharingPermissions.length === 0 ? (
          <p>No sharing permissions granted.</p>
        ) : (
          sharingPermissions.map((permission, index) => (
            <div key={index} className="permission-item">
              <div className="permission-info">
                <strong>{permission.dataType}</strong>
                <span>Permission: {permission.permission}</span>
                {permission.expiresAt && (
                  <span>Expires: {permission.expiresAt.toLocaleDateString()}</span>
                )}
              </div>
              <button
                onClick={() => revokeSharingPermission(permission.dataType)}
                className="revoke-btn"
              >
                Revoke
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderConsentHistory = () => (
    <div className="privacy-section">
      <h3>Consent History</h3>
      <div className="consent-actions">
        <button onClick={() => recordConsent('data_processing', true)}>
          Grant Data Processing Consent
        </button>
        <button onClick={() => recordConsent('marketing', true)}>
          Grant Marketing Consent
        </button>
        <button onClick={() => recordConsent('analytics', true)}>
          Grant Analytics Consent
        </button>
      </div>
      <div className="consent-list">
        {consentHistory.map((consent, index) => (
          <div key={index} className="consent-item">
            <strong>{consent.consentType}</strong>
            <span className={consent.granted ? 'granted' : 'revoked'}>
              {consent.granted ? 'Granted' : 'Revoked'}
            </span>
            <span>{consent.timestamp.toLocaleString()}</span>
            <span>Version: {consent.version}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderDataManagement = () => (
    <div className="privacy-section">
      <h3>Data Management</h3>
      <div className="data-actions">
        <button onClick={handleExportData} className="export-btn">
          Export My Data
        </button>
        <button onClick={generateComplianceReport} className="report-btn">
          Generate Compliance Report
        </button>
        <button 
          onClick={() => setShowDeleteConfirm(true)} 
          className="delete-btn"
        >
          Delete All My Data
        </button>
      </div>
      
      {showDeleteConfirm && (
        <div className="delete-confirm">
          <p>Are you sure you want to delete all your data? This action cannot be undone.</p>
          <button onClick={handleDeleteData} className="confirm-delete">
            Yes, Delete Everything
          </button>
          <button onClick={() => setShowDeleteConfirm(false)} className="cancel-delete">
            Cancel
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="privacy-controls">
      <div className="privacy-header">
        <h2>Privacy Controls</h2>
        <p>Manage your privacy settings and data preferences</p>
      </div>
      
      <div className="privacy-tabs">
        <button 
          className={activeTab === 'settings' ? 'active' : ''}
          onClick={() => setActiveTab('settings')}
        >
          Settings
        </button>
        <button 
          className={activeTab === 'retention' ? 'active' : ''}
          onClick={() => setActiveTab('retention')}
        >
          Retention
        </button>
        <button 
          className={activeTab === 'sharing' ? 'active' : ''}
          onClick={() => setActiveTab('sharing')}
        >
          Sharing
        </button>
        <button 
          className={activeTab === 'consent' ? 'active' : ''}
          onClick={() => setActiveTab('consent')}
        >
          Consent
        </button>
        <button 
          className={activeTab === 'data' ? 'active' : ''}
          onClick={() => setActiveTab('data')}
        >
          Data
        </button>
      </div>
      
      <div className="privacy-content">
        {activeTab === 'settings' && renderPrivacySettings()}
        {activeTab === 'retention' && renderRetentionPolicies()}
        {activeTab === 'sharing' && renderSharingPermissions()}
        {activeTab === 'consent' && renderConsentHistory()}
        {activeTab === 'data' && renderDataManagement()}
      </div>
    </div>
  );
};
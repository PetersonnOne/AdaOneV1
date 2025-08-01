import { useState, useEffect, useCallback } from 'react';
import EnhancedEncryptionService from '../services/EnhancedEncryptionService';

export const useEnhancedEncryption = () => {
  const [encryptionService] = useState(() => EnhancedEncryptionService.getInstance());

  // Key management state
  const [keyPairs, setKeyPairs] = useState([]);
  const [isGeneratingKeys, setIsGeneratingKeys] = useState(false);
  const [keyGenerationError, setKeyGenerationError] = useState(null);

  // Session management state
  const [activeSessions, setActiveSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [sessionError, setSessionError] = useState(null);

  // Encryption/Decryption state
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [encryptionError, setEncryptionError] = useState(null);

  // Secure storage state
  const [secureStorageItems, setSecureStorageItems] = useState([]);
  const [isStoringData, setIsStoringData] = useState(false);
  const [storageError, setStorageError] = useState(null);

  // Audit and monitoring state
  const [auditLogs, setAuditLogs] = useState([]);
  const [privacySettings, setPrivacySettings] = useState({});

  // Initialize data
  useEffect(() => {
    const initializeData = () => {
      setActiveSessions(encryptionService.getActiveSessions());
      setAuditLogs(encryptionService.getAuditLogs());
    };

    initializeData();
  }, [encryptionService]);

  // Event listeners
  useEffect(() => {
    const handleKeyPairGenerated = (keyPair) => {
      setKeyPairs(prev => [...prev, keyPair]);
      setIsGeneratingKeys(false);
      setKeyGenerationError(null);
    };

    const handleSecureSessionCreated = (session) => {
      setActiveSessions(prev => [...prev, session]);
      setCurrentSession(session);
      setIsCreatingSession(false);
      setSessionError(null);
    };

    const handleUserJoinedSession = (data) => {
      setActiveSessions(prev => 
        prev.map(session => 
          session.sessionId === data.session.sessionId ? data.session : session
        )
      );
    };

    const handleSessionExpired = (session) => {
      setActiveSessions(prev => 
        prev.map(s => 
          s.sessionId === session.sessionId ? { ...s, status: 'expired' } : s
        )
      );
    };

    const handlePersonaDataStored = (data) => {
      setSecureStorageItems(prev => [...prev, data]);
      setIsStoringData(false);
      setStorageError(null);
    };

    const handleCameraDataEncrypted = (data) => {
      console.log('Camera data encrypted:', data);
    };

    const handlePrivacyLevelChanged = (data) => {
      setPrivacySettings(prev => ({
        ...prev,
        [data.sessionId]: data.privacyLevel
      }));
    };

    const handleRetentionPolicyChanged = (data) => {
      console.log('Retention policy changed:', data);
    };

    const handleKeysRotated = () => {
      console.log('Keys rotated successfully');
      setKeyPairs([]); // Clear old keys, they will be reloaded
    };

    // Add event listeners
    encryptionService.on('keyPairGenerated', handleKeyPairGenerated);
    encryptionService.on('secureSessionCreated', handleSecureSessionCreated);
    encryptionService.on('userJoinedSession', handleUserJoinedSession);
    encryptionService.on('sessionExpired', handleSessionExpired);
    encryptionService.on('personaDataStored', handlePersonaDataStored);
    encryptionService.on('cameraDataEncrypted', handleCameraDataEncrypted);
    encryptionService.on('privacyLevelChanged', handlePrivacyLevelChanged);
    encryptionService.on('retentionPolicyChanged', handleRetentionPolicyChanged);
    encryptionService.on('keysRotated', handleKeysRotated);

    return () => {
      encryptionService.removeAllListeners();
    };
  }, [encryptionService]);

  // Key management methods
  const generateKeyPair = useCallback(async (algorithm = 'rsa-2048') => {
    setIsGeneratingKeys(true);
    setKeyGenerationError(null);
    
    try {
      const keyPair = await encryptionService.generateKeyPair(algorithm);
      return keyPair;
    } catch (error) {
      setKeyGenerationError(error.message);
      setIsGeneratingKeys(false);
      throw error;
    }
  }, [encryptionService]);

  const rotateKeys = useCallback(async () => {
    try {
      await encryptionService.rotateKeys();
    } catch (error) {
      console.error('Key rotation failed:', error);
      throw error;
    }
  }, [encryptionService]);

  // Encryption/Decryption methods
  const encryptForPeer = useCallback(async (data, recipientPublicKey) => {
    setIsEncrypting(true);
    setEncryptionError(null);
    
    try {
      const encryptedData = await encryptionService.encryptForPeer(data, recipientPublicKey);
      setIsEncrypting(false);
      return encryptedData;
    } catch (error) {
      setEncryptionError(error.message);
      setIsEncrypting(false);
      throw error;
    }
  }, [encryptionService]);

  const decryptFromPeer = useCallback(async (encryptedData, recipientPrivateKey) => {
    setIsDecrypting(true);
    setEncryptionError(null);
    
    try {
      const decryptedData = await encryptionService.decryptFromPeer(encryptedData, recipientPrivateKey);
      setIsDecrypting(false);
      return decryptedData;
    } catch (error) {
      setEncryptionError(error.message);
      setIsDecrypting(false);
      throw error;
    }
  }, [encryptionService]);

  // Session management methods
  const createSecureSession = useCallback(async (sessionType, participants, metadata = {}) => {
    setIsCreatingSession(true);
    setSessionError(null);
    
    try {
      const session = await encryptionService.createSecureSession(sessionType, participants, metadata);
      return session;
    } catch (error) {
      setSessionError(error.message);
      setIsCreatingSession(false);
      throw error;
    }
  }, [encryptionService]);

  const joinSecureSession = useCallback(async (sessionId, userId) => {
    try {
      const session = await encryptionService.joinSecureSession(sessionId, userId);
      return session;
    } catch (error) {
      console.error('Failed to join session:', error);
      throw error;
    }
  }, [encryptionService]);

  // Secure storage methods
  const secureStorePersonaData = useCallback(async (personaId, personaData, accessPolicy) => {
    setIsStoringData(true);
    setStorageError(null);
    
    try {
      const storageId = await encryptionService.secureStorePersonaData(personaId, personaData, accessPolicy);
      return storageId;
    } catch (error) {
      setStorageError(error.message);
      setIsStoringData(false);
      throw error;
    }
  }, [encryptionService]);

  const retrievePersonaData = useCallback(async (storageId, userId) => {
    try {
      const personaData = await encryptionService.retrievePersonaData(storageId, userId);
      return personaData;
    } catch (error) {
      console.error('Failed to retrieve persona data:', error);
      throw error;
    }
  }, [encryptionService]);

  // Camera data encryption methods
  const encryptCameraAnalysisData = useCallback(async (analysisData) => {
    try {
      const encryptedData = await encryptionService.encryptCameraAnalysisData(analysisData);
      return encryptedData;
    } catch (error) {
      console.error('Camera data encryption failed:', error);
      throw error;
    }
  }, [encryptionService]);

  const decryptCameraAnalysisData = useCallback(async (encryptedData) => {
    try {
      const analysisData = await encryptionService.decryptCameraAnalysisData(encryptedData);
      return analysisData;
    } catch (error) {
      console.error('Camera data decryption failed:', error);
      throw error;
    }
  }, [encryptionService]);

  // Privacy control methods
  const setPrivacyLevel = useCallback(async (sessionId, privacyLevel) => {
    try {
      await encryptionService.setPrivacyLevel(sessionId, privacyLevel);
    } catch (error) {
      console.error('Failed to set privacy level:', error);
      throw error;
    }
  }, [encryptionService]);

  const setRetentionPolicy = useCallback(async (sessionId, retentionPolicy) => {
    try {
      await encryptionService.setRetentionPolicy(sessionId, retentionPolicy);
    } catch (error) {
      console.error('Failed to set retention policy:', error);
      throw error;
    }
  }, [encryptionService]);

  // Utility methods
  const getActiveSession = useCallback((sessionId) => {
    return encryptionService.getActiveSession(sessionId);
  }, [encryptionService]);

  const refreshAuditLogs = useCallback(() => {
    setAuditLogs(encryptionService.getAuditLogs());
  }, [encryptionService]);

  const refreshActiveSessions = useCallback(() => {
    setActiveSessions(encryptionService.getActiveSessions());
  }, [encryptionService]);

  const clearErrors = useCallback(() => {
    setKeyGenerationError(null);
    setSessionError(null);
    setEncryptionError(null);
    setStorageError(null);
  }, []);

  return {
    // Key management state
    keyPairs,
    isGeneratingKeys,
    keyGenerationError,

    // Session management state
    activeSessions,
    currentSession,
    isCreatingSession,
    sessionError,

    // Encryption/Decryption state
    isEncrypting,
    isDecrypting,
    encryptionError,

    // Secure storage state
    secureStorageItems,
    isStoringData,
    storageError,

    // Audit and monitoring state
    auditLogs,
    privacySettings,

    // Methods
    generateKeyPair,
    rotateKeys,
    encryptForPeer,
    decryptFromPeer,
    createSecureSession,
    joinSecureSession,
    secureStorePersonaData,
    retrievePersonaData,
    encryptCameraAnalysisData,
    decryptCameraAnalysisData,
    setPrivacyLevel,
    setRetentionPolicy,
    getActiveSession,
    refreshAuditLogs,
    refreshActiveSessions,
    clearErrors,
  };
};

export default useEnhancedEncryption;
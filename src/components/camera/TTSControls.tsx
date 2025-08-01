import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  FlatList,
  Switch,
} from 'react-native';
import TextToSpeechService from '../../services/TextToSpeechService';
import { AIPersona } from '../../types/Persona';

interface TTSControlsProps {
  persona?: AIPersona;
  isVisible?: boolean;
  onClose?: () => void;
}

interface VoiceProfile {
  id: string;
  name: string;
  language: string;
  quality: 'low' | 'normal' | 'high';
  gender?: 'male' | 'female' | 'neutral';
  isDefault?: boolean;
}

const TTSControls: React.FC<TTSControlsProps> = ({
  persona,
  isVisible = true,
  onClose,
}) => {
  const [ttsService] = useState(() => TextToSpeechService.getInstance());
  const [isEnabled, setIsEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [queueLength, setQueueLength] = useState(0);
  const [currentVoice, setCurrentVoice] = useState<VoiceProfile | null>(null);
  const [availableVoices, setAvailableVoices] = useState<VoiceProfile[]>([]);
  const [showVoiceSelector, setShowVoiceSelector] = useState(false);

  useEffect(() => {
    // Set persona when component mounts or persona changes
    if (persona) {
      ttsService.setPersona(persona);
    }

    // Load initial state
    updateServiceStatus();
    loadAvailableVoices();

    // Set up status update interval
    const interval = setInterval(updateServiceStatus, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [persona]);

  const updateServiceStatus = () => {
    const status = ttsService.getServiceStatus();
    setIsEnabled(status.isEnabled);
    setIsSpeaking(status.isSpeaking);
    setQueueLength(status.queueLength);
    setCurrentVoice(status.currentVoice);
  };

  const loadAvailableVoices = () => {
    const voices = ttsService.getAvailableVoices();
    setAvailableVoices(voices);
  };

  const handleToggleEnabled = (enabled: boolean) => {
    ttsService.setEnabled(enabled);
    setIsEnabled(enabled);
  };

  const handleStop = async () => {
    await ttsService.stop();
    updateServiceStatus();
  };

  const handlePause = async () => {
    await ttsService.pause();
    updateServiceStatus();
  };

  const handleResume = async () => {
    await ttsService.resume();
    updateServiceStatus();
  };

  const handleVoiceSelect = (voiceId: string) => {
    const success = ttsService.setVoice(voiceId);
    if (success) {
      updateServiceStatus();
      setShowVoiceSelector(false);
      
      // Test the new voice
      ttsService.testVoice(voiceId, "Voice changed successfully.");
    }
  };

  const handleTestVoice = () => {
    const testText = persona?.name 
      ? `Hello, I'm ${persona.name}. This is how I sound.`
      : "Hello, this is a voice test.";
    
    ttsService.speak(testText, {}, 'high');
  };

  const renderVoiceItem = ({ item }: { item: VoiceProfile }) => (
    <TouchableOpacity
      style={[
        styles.voiceItem,
        currentVoice?.id === item.id && styles.selectedVoiceItem
      ]}
      onPress={() => handleVoiceSelect(item.id)}
    >
      <View style={styles.voiceInfo}>
        <Text style={styles.voiceName}>{item.name}</Text>
        <Text style={styles.voiceDetails}>
          {item.language} • {item.quality} • {item.gender || 'neutral'}
        </Text>
      </View>
      {currentVoice?.id === item.id && (
        <Text style={styles.selectedIndicator}>✓</Text>
      )}
    </TouchableOpacity>
  );

  if (!isVisible) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Voice Assistant</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Enable/Disable Toggle */}
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Voice Feedback</Text>
        <Switch
          value={isEnabled}
          onValueChange={handleToggleEnabled}
          trackColor={{ false: '#E0E0E0', true: '#007AFF' }}
          thumbColor={isEnabled ? '#fff' : '#f4f3f4'}
        />
      </View>

      {isEnabled && (
        <>
          {/* Status Display */}
          <View style={styles.statusContainer}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Status:</Text>
              <Text style={[
                styles.statusValue,
                isSpeaking ? styles.speakingStatus : styles.readyStatus
              ]}>
                {isSpeaking ? 'Speaking' : 'Ready'}
              </Text>
            </View>
            
            {queueLength > 0 && (
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>Queue:</Text>
                <Text style={styles.statusValue}>{queueLength} items</Text>
              </View>
            )}

            {persona && (
              <View style={styles.statusRow}>
                <Text style={styles.statusLabel}>Persona:</Text>
                <Text style={styles.statusValue}>{persona.name}</Text>
              </View>
            )}
          </View>

          {/* Control Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.controlButton, styles.testButton]}
              onPress={handleTestVoice}
              disabled={isSpeaking}
            >
              <Text style={styles.buttonText}>Test Voice</Text>
            </TouchableOpacity>

            {isSpeaking ? (
              <>
                <TouchableOpacity
                  style={[styles.controlButton, styles.pauseButton]}
                  onPress={handlePause}
                >
                  <Text style={styles.buttonText}>Pause</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[styles.controlButton, styles.stopButton]}
                  onPress={handleStop}
                >
                  <Text style={styles.buttonText}>Stop</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.controlButton, styles.resumeButton]}
                onPress={handleResume}
                disabled={queueLength === 0}
              >
                <Text style={styles.buttonText}>Resume</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Voice Selection */}
          <View style={styles.voiceSection}>
            <TouchableOpacity
              style={styles.voiceSelector}
              onPress={() => setShowVoiceSelector(true)}
            >
              <Text style={styles.voiceSelectorLabel}>Voice:</Text>
              <Text style={styles.voiceSelectorValue}>
                {currentVoice?.name || 'Default'}
              </Text>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Voice Selection Modal */}
      <Modal
        visible={showVoiceSelector}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Voice</Text>
            <TouchableOpacity
              onPress={() => setShowVoiceSelector(false)}
              style={styles.modalCloseButton}
            >
              <Text style={styles.modalCloseButtonText}>Done</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={availableVoices}
            renderItem={renderVoiceItem}
            keyExtractor={(item) => item.id}
            style={styles.voiceList}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    padding: 16,
    margin: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  controlRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  controlLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  statusContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusLabel: {
    color: '#ccc',
    fontSize: 14,
  },
  statusValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  speakingStatus: {
    color: '#4CAF50',
  },
  readyStatus: {
    color: '#fff',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  controlButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  testButton: {
    backgroundColor: '#007AFF',
  },
  pauseButton: {
    backgroundColor: '#FF9500',
  },
  stopButton: {
    backgroundColor: '#FF3B30',
  },
  resumeButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  voiceSection: {
    marginTop: 8,
  },
  voiceSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
  },
  voiceSelectorLabel: {
    color: '#ccc',
    fontSize: 14,
    marginRight: 8,
  },
  voiceSelectorValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  chevron: {
    color: '#ccc',
    fontSize: 16,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalCloseButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  voiceList: {
    flex: 1,
  },
  voiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  selectedVoiceItem: {
    backgroundColor: '#f0f8ff',
  },
  voiceInfo: {
    flex: 1,
  },
  voiceName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  voiceDetails: {
    fontSize: 14,
    color: '#666',
  },
  selectedIndicator: {
    color: '#007AFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default TTSControls;
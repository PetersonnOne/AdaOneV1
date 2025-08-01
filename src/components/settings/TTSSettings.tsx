import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  Alert,
} from 'react-native';
import Slider from '@react-native-community/slider';
import TextToSpeechService, { VoiceInfo } from '../../services/TextToSpeechService';

interface TTSSettingsProps {
  onSettingsChange?: () => void;
}

const TTSSettings: React.FC<TTSSettingsProps> = ({ onSettingsChange }) => {
  const [isEnabled, setIsEnabled] = useState(true);
  const [volume, setVolume] = useState(1.0);
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [currentLanguage, setCurrentLanguage] = useState('en-US');
  const [currentVoice, setCurrentVoice] = useState<string | undefined>();
  const [availableVoices, setAvailableVoices] = useState<VoiceInfo[]>([]);
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [isTestPlaying, setIsTestPlaying] = useState(false);

  const ttsService = TextToSpeechService.getInstance();

  useEffect(() => {
    loadCurrentSettings();
  }, []);

  const loadCurrentSettings = async () => {
    setIsEnabled(ttsService.isEnabledTTS());
    setVolume(ttsService.getVolume());
    setRate(ttsService.getRate());
    setPitch(ttsService.getPitch());
    setCurrentLanguage(ttsService.getLanguage());
    setCurrentVoice(ttsService.getCurrentVoice());
    setAvailableVoices(ttsService.getAvailableVoices());
  };

  const handleEnabledChange = (enabled: boolean) => {
    setIsEnabled(enabled);
    ttsService.setEnabled(enabled);
    onSettingsChange?.();
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    ttsService.setVolume(newVolume);
    onSettingsChange?.();
  };

  const handleRateChange = (newRate: number) => {
    setRate(newRate);
    ttsService.setRate(newRate);
    onSettingsChange?.();
  };

  const handlePitchChange = (newPitch: number) => {
    setPitch(newPitch);
    ttsService.setPitch(newPitch);
    onSettingsChange?.();
  };

  const handleVoiceSelect = (voice: VoiceInfo) => {
    setCurrentVoice(voice.identifier);
    setCurrentLanguage(voice.language);
    ttsService.setVoice(voice.identifier);
    setShowVoicePicker(false);
    onSettingsChange?.();
  };

  const testCurrentSettings = async () => {
    if (isTestPlaying) {
      await ttsService.stop();
      setIsTestPlaying(false);
      return;
    }

    setIsTestPlaying(true);
    const testText = "Hello! I'm Ada, your AI assistant. This is how I sound with the current voice settings.";
    
    await ttsService.speakAsAda(testText, 'explanation');
    setIsTestPlaying(false);
  };

  const resetToDefaults = () => {
    Alert.alert(
      'Reset to Defaults',
      'Are you sure you want to reset all TTS settings to their default values?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setVolume(1.0);
            setRate(1.0);
            setPitch(1.0);
            ttsService.setVolume(1.0);
            ttsService.setRate(1.0);
            ttsService.setPitch(1.0);
            onSettingsChange?.();
          },
        },
      ]
    );
  };

  const getCurrentVoiceName = (): string => {
    const voice = availableVoices.find(v => v.identifier === currentVoice);
    return voice ? voice.name : 'Default Voice';
  };

  const renderVoiceItem = ({ item }: { item: VoiceInfo }) => (
    <TouchableOpacity
      style={[
        styles.voiceItem,
        item.identifier === currentVoice && styles.selectedVoiceItem,
      ]}
      onPress={() => handleVoiceSelect(item)}
    >
      <View style={styles.voiceInfo}>
        <Text style={styles.voiceName}>{item.name}</Text>
        <Text style={styles.voiceDetails}>
          {item.language} • {item.quality}
        </Text>
      </View>
      {item.identifier === currentVoice && (
        <Text style={styles.selectedIndicator}>✓</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Text-to-Speech Settings</Text>

      {/* Enable/Disable TTS */}
      <View style={styles.settingRow}>
        <View style={styles.settingInfo}>
          <Text style={styles.settingLabel}>Enable Text-to-Speech</Text>
          <Text style={styles.settingDescription}>
            Ada will speak responses and provide audio feedback
          </Text>
        </View>
        <Switch
          value={isEnabled}
          onValueChange={handleEnabledChange}
          trackColor={{ false: '#E0E0E0', true: '#007AFF' }}
        />
      </View>

      {isEnabled && (
        <>
          {/* Voice Selection */}
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingLabel}>Voice</Text>
              <Text style={styles.settingDescription}>
                Current: {getCurrentVoiceName()}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.selectButton}
              onPress={() => setShowVoicePicker(true)}
            >
              <Text style={styles.selectButtonText}>Select</Text>
            </TouchableOpacity>
          </View>

          {/* Volume Control */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>Volume</Text>
              <Text style={styles.sliderValue}>{Math.round(volume * 100)}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={1}
              step={0.1}
              value={volume}
              onValueChange={handleVolumeChange}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#E0E0E0"
            />
          </View>

          {/* Speech Rate Control */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>Speech Rate</Text>
              <Text style={styles.sliderValue}>{rate.toFixed(1)}x</Text>
            </View>
            <Text style={styles.sliderDescription}>
              How fast Ada speaks (0.5x = slow, 1.0x = normal, 2.0x = fast)
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={2.0}
              step={0.1}
              value={rate}
              onValueChange={handleRateChange}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#E0E0E0"
            />
          </View>

          {/* Pitch Control */}
          <View style={styles.sliderContainer}>
            <View style={styles.sliderHeader}>
              <Text style={styles.sliderLabel}>Pitch</Text>
              <Text style={styles.sliderValue}>{pitch.toFixed(1)}</Text>
            </View>
            <Text style={styles.sliderDescription}>
              Voice pitch (0.5 = low, 1.0 = normal, 2.0 = high)
            </Text>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={2.0}
              step={0.1}
              value={pitch}
              onValueChange={handlePitchChange}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#E0E0E0"
            />
          </View>

          {/* Test and Reset Buttons */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.testButton]}
              onPress={testCurrentSettings}
            >
              <Text style={styles.testButtonText}>
                {isTestPlaying ? 'Stop Test' : 'Test Voice'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.resetButton]}
              onPress={resetToDefaults}
            >
              <Text style={styles.resetButtonText}>Reset to Defaults</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Voice Picker Modal */}
      <Modal
        visible={showVoicePicker}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Voice</Text>
            <TouchableOpacity
              onPress={() => setShowVoicePicker(false)}
              style={styles.closeButton}
            >
              <Text style={styles.closeButtonText}>Done</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={availableVoices}
            renderItem={renderVoiceItem}
            keyExtractor={(item) => item.identifier}
            style={styles.voiceList}
          />
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginVertical: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 20,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  selectButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  selectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  sliderContainer: {
    marginBottom: 24,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sliderLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  sliderValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  sliderDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  testButton: {
    backgroundColor: '#007AFF',
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resetButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  resetButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  closeButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  voiceList: {
    flex: 1,
  },
  voiceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  selectedVoiceItem: {
    backgroundColor: '#e6f3ff',
    borderWidth: 1,
    borderColor: '#007AFF',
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
    fontSize: 18,
    color: '#007AFF',
    fontWeight: 'bold',
  },
});

export default TTSSettings;
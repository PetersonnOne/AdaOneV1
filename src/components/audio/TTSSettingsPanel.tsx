import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Slider from '@react-native-community/slider';
import TextToSpeechService, { TTSSettings } from '../../services/TextToSpeechService';

interface TTSSettingsPanelProps {
  onSettingsChange?: (settings: TTSSettings) => void;
}

const TTSSettingsPanel: React.FC<TTSSettingsPanelProps> = ({
  onSettingsChange,
}) => {
  const [settings, setSettings] = useState<TTSSettings>({
    rate: 0.8,
    pitch: 1.0,
    volume: 0.8,
    language: 'en-US',
    enabled: true,
  });

  const ttsService = TextToSpeechService.getInstance();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const currentSettings = await ttsService.getSettings();
      setSettings(currentSettings);
    } catch (error) {
      console.error('Failed to load TTS settings:', error);
    }
  };

  const updateSetting = async (key: keyof TTSSettings, value: any) => {
    try {
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);
      await ttsService.updateSettings({ [key]: value });
      onSettingsChange?.(newSettings);
    } catch (error) {
      console.error('Failed to update TTS setting:', error);
    }
  };

  const testSpeech = async () => {
    try {
      await ttsService.speak('Hello! This is Ada speaking. How do you like my voice?');
    } catch (error) {
      console.error('Failed to test speech:', error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Text-to-Speech Settings</Text>

      {/* Enable/Disable TTS */}
      <View style={styles.settingRow}>
        <Text style={styles.settingLabel}>Enable Text-to-Speech</Text>
        <Switch
          value={settings.enabled}
          onValueChange={(value) => updateSetting('enabled', value)}
          trackColor={{ false: '#E0E0E0', true: '#007AFF' }}
        />
      </View>

      {settings.enabled && (
        <>
          {/* Speech Rate */}
          <View style={styles.settingContainer}>
            <View style={styles.settingHeader}>
              <Text style={styles.settingLabel}>Speech Rate</Text>
              <Text style={styles.settingValue}>{settings.rate.toFixed(1)}x</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0.1}
              maximumValue={2.0}
              step={0.1}
              value={settings.rate}
              onValueChange={(value) => updateSetting('rate', value)}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#E0E0E0"
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>Slow</Text>
              <Text style={styles.sliderLabel}>Fast</Text>
            </View>
          </View>

          {/* Pitch */}
          <View style={styles.settingContainer}>
            <View style={styles.settingHeader}>
              <Text style={styles.settingLabel}>Pitch</Text>
              <Text style={styles.settingValue}>{settings.pitch.toFixed(1)}</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0.5}
              maximumValue={2.0}
              step={0.1}
              value={settings.pitch}
              onValueChange={(value) => updateSetting('pitch', value)}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#E0E0E0"
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>Low</Text>
              <Text style={styles.sliderLabel}>High</Text>
            </View>
          </View>

          {/* Volume */}
          <View style={styles.settingContainer}>
            <View style={styles.settingHeader}>
              <Text style={styles.settingLabel}>Volume</Text>
              <Text style={styles.settingValue}>{Math.round(settings.volume * 100)}%</Text>
            </View>
            <Slider
              style={styles.slider}
              minimumValue={0.0}
              maximumValue={1.0}
              step={0.1}
              value={settings.volume}
              onValueChange={(value) => updateSetting('volume', value)}
              minimumTrackTintColor="#007AFF"
              maximumTrackTintColor="#E0E0E0"
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>Quiet</Text>
              <Text style={styles.sliderLabel}>Loud</Text>
            </View>
          </View>

          {/* Test Button */}
          <TouchableOpacity style={styles.testButton} onPress={testSpeech}>
            <Text style={styles.testButtonText}>🔊 Test Voice</Text>
          </TouchableOpacity>
        </>
      )}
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
  settingContainer: {
    marginBottom: 24,
  },
  settingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  settingValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sliderLabel: {
    fontSize: 12,
    color: '#666',
  },
  testButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TTSSettingsPanel;
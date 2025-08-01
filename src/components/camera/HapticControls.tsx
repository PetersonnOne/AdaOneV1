import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Slider,
} from 'react-native';
import HapticFeedbackService from '../../services/HapticFeedbackService';
import { AnalysisType } from '../../types/ExperienceAI';
import { AIPersona } from '../../types/Persona';

interface HapticControlsProps {
  persona?: AIPersona;
  isVisible?: boolean;
  onClose?: () => void;
}

const HapticControls: React.FC<HapticControlsProps> = ({
  persona,
  isVisible = true,
  onClose,
}) => {
  const [hapticService] = useState(() => HapticFeedbackService.getInstance());
  const [isEnabled, setIsEnabled] = useState(true);
  const [intensity, setIntensity] = useState<'light' | 'medium' | 'heavy'>('medium');
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.6);
  const [personaAdaptation, setPersonaAdaptation] = useState(true);
  const [analysisTypeFeedback, setAnalysisTypeFeedback] = useState<Record<AnalysisType, boolean>>({
    [AnalysisType.OCR]: true,
    [AnalysisType.OBJECT_DETECTION]: true,
    [AnalysisType.SCENE_UNDERSTANDING]: true,
    [AnalysisType.TEXT_ANALYSIS]: true,
    [AnalysisType.CONTEXT_ANALYSIS]: true,
    [AnalysisType.TUTORIAL_MODE]: true,
  });

  useEffect(() => {
    // Set persona when component mounts or persona changes
    if (persona) {
      hapticService.setPersona(persona);
    }

    // Load current settings
    loadSettings();
  }, [persona]);

  const loadSettings = () => {
    const settings = hapticService.getSettings();
    setIsEnabled(settings.enabled);
    setIntensity(settings.intensity);
    setConfidenceThreshold(settings.confidenceThreshold);
    setPersonaAdaptation(settings.personaAdaptation);
    setAnalysisTypeFeedback(settings.analysisTypeFeedback);
  };

  const handleToggleEnabled = (enabled: boolean) => {
    hapticService.setEnabled(enabled);
    setIsEnabled(enabled);
    
    if (enabled) {
      hapticService.triggerSuccess();
    }
  };

  const handleIntensityChange = (newIntensity: 'light' | 'medium' | 'heavy') => {
    hapticService.setIntensity(newIntensity);
    setIntensity(newIntensity);
    
    // Test the new intensity
    hapticService.testPattern('single_object_detected');
  };

  const handleConfidenceThresholdChange = (value: number) => {
    hapticService.setConfidenceThreshold(value);
    setConfidenceThreshold(value);
  };

  const handlePersonaAdaptationToggle = (enabled: boolean) => {
    hapticService.setPersonaAdaptation(enabled);
    setPersonaAdaptation(enabled);
  };

  const handleAnalysisTypeFeedbackToggle = (type: AnalysisType, enabled: boolean) => {
    hapticService.setAnalysisTypeFeedback(type, enabled);
    setAnalysisTypeFeedback(prev => ({
      ...prev,
      [type]: enabled,
    }));
  };

  const handleTestPattern = async (patternId: string) => {
    await hapticService.testPattern(patternId);
  };

  const getIntensityValue = (intensity: 'light' | 'medium' | 'heavy'): number => {
    switch (intensity) {
      case 'light': return 1;
      case 'medium': return 2;
      case 'heavy': return 3;
      default: return 2;
    }
  };

  const getIntensityFromValue = (value: number): 'light' | 'medium' | 'heavy' => {
    switch (Math.round(value)) {
      case 1: return 'light';
      case 2: return 'medium';
      case 3: return 'heavy';
      default: return 'medium';
    }
  };

  if (!isVisible || !hapticService.isSupported()) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Haptic Feedback</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>×</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Enable/Disable Toggle */}
      <View style={styles.controlRow}>
        <Text style={styles.controlLabel}>Enable Haptic Feedback</Text>
        <Switch
          value={isEnabled}
          onValueChange={handleToggleEnabled}
          trackColor={{ false: '#E0E0E0', true: '#007AFF' }}
          thumbColor={isEnabled ? '#fff' : '#f4f3f4'}
        />
      </View>

      {isEnabled && (
        <>
          {/* Intensity Control */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Intensity</Text>
            <View style={styles.intensityContainer}>
              <Text style={styles.intensityLabel}>Light</Text>
              <Slider
                style={styles.slider}
                minimumValue={1}
                maximumValue={3}
                step={1}
                value={getIntensityValue(intensity)}
                onValueChange={(value) => handleIntensityChange(getIntensityFromValue(value))}
                minimumTrackTintColor="#007AFF"
                maximumTrackTintColor="#E0E0E0"
                thumbStyle={styles.sliderThumb}
              />
              <Text style={styles.intensityLabel}>Heavy</Text>
            </View>
            <Text style={styles.currentIntensity}>Current: {intensity}</Text>
          </View>

          {/* Confidence Threshold */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Confidence Threshold</Text>
            <Text style={styles.sectionDescription}>
              Minimum confidence level to trigger haptic feedback
            </Text>
            <View style={styles.thresholdContainer}>
              <Text style={styles.thresholdLabel}>0%</Text>
              <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={1}
                step={0.1}
                value={confidenceThreshold}
                onValueChange={handleConfidenceThresholdChange}
                minimumTrackTintColor="#007AFF"
                maximumTrackTintColor="#E0E0E0"
              />
              <Text style={styles.thresholdLabel}>100%</Text>
            </View>
            <Text style={styles.currentThreshold}>
              Current: {Math.round(confidenceThreshold * 100)}%
            </Text>
          </View>

          {/* Persona Adaptation */}
          {persona && (
            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlLabel}>Persona Adaptation</Text>
                <Text style={styles.controlDescription}>
                  Adapt feedback intensity based on {persona.name}'s personality
                </Text>
              </View>
              <Switch
                value={personaAdaptation}
                onValueChange={handlePersonaAdaptationToggle}
                trackColor={{ false: '#E0E0E0', true: '#007AFF' }}
                thumbColor={personaAdaptation ? '#fff' : '#f4f3f4'}
              />
            </View>
          )}

          {/* Analysis Type Feedback */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Feedback for Analysis Types</Text>
            {Object.entries(analysisTypeFeedback).map(([type, enabled]) => (
              <View key={type} style={styles.analysisTypeRow}>
                <Text style={styles.analysisTypeLabel}>
                  {type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Text>
                <Switch
                  value={enabled}
                  onValueChange={(value) => handleAnalysisTypeFeedbackToggle(type as AnalysisType, value)}
                  trackColor={{ false: '#E0E0E0', true: '#007AFF' }}
                  thumbColor={enabled ? '#fff' : '#f4f3f4'}
                />
              </View>
            ))}
          </View>

          {/* Test Patterns */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Test Patterns</Text>
            <View style={styles.testButtonContainer}>
              <TouchableOpacity
                style={styles.testButton}
                onPress={() => handleTestPattern('single_text_detected')}
              >
                <Text style={styles.testButtonText}>Text Detected</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.testButton}
                onPress={() => handleTestPattern('single_object_detected')}
              >
                <Text style={styles.testButtonText}>Object Detected</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.testButton}
                onPress={() => handleTestPattern('high_confidence_scene')}
              >
                <Text style={styles.testButtonText}>High Confidence</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.testButton}
                onPress={() => handleTestPattern('tutorial_step_complete')}
              >
                <Text style={styles.testButtonText}>Tutorial Complete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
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
  controlInfo: {
    flex: 1,
    marginRight: 16,
  },
  controlLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  controlDescription: {
    color: '#ccc',
    fontSize: 14,
    marginTop: 2,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    color: '#ccc',
    fontSize: 14,
    marginBottom: 12,
  },
  intensityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  intensityLabel: {
    color: '#ccc',
    fontSize: 14,
    minWidth: 40,
  },
  slider: {
    flex: 1,
    height: 40,
    marginHorizontal: 16,
  },
  sliderThumb: {
    backgroundColor: '#007AFF',
    width: 20,
    height: 20,
  },
  currentIntensity: {
    color: '#007AFF',
    fontSize: 14,
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  thresholdContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  thresholdLabel: {
    color: '#ccc',
    fontSize: 14,
    minWidth: 30,
  },
  currentThreshold: {
    color: '#007AFF',
    fontSize: 14,
    textAlign: 'center',
  },
  analysisTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  analysisTypeLabel: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
  },
  testButtonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  testButton: {
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
    minWidth: '48%',
    alignItems: 'center',
  },
  testButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default HapticControls;
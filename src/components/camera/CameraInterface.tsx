import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Alert,
} from 'react-native';
import { Camera, CameraType } from 'expo-camera';
import { ExperienceAINiche, AnalysisResult, OverlayElement } from '../../types/ExperienceAI';
import { AIPersona } from '../../types/Persona';
import { ExperienceAIService } from '../../services/ExperienceAIService';
import TextToSpeechService from '../../services/TextToSpeechService';
import HapticFeedbackService from '../../services/HapticFeedbackService';
import TutorialService from '../../services/TutorialService';
import TTSControls from './TTSControls';
import HapticControls from './HapticControls';
import TutorialInterface from './TutorialInterface';

interface CameraInterfaceProps {
  niche: ExperienceAINiche;
  onAnalysisResult: (result: AnalysisResult) => void;
  onClose: () => void;
  persona?: AIPersona;
}

const CameraInterface: React.FC<CameraInterfaceProps> = ({
  niche,
  onAnalysisResult,
  onClose,
  persona,
}) => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [type, setType] = useState(CameraType.back);
  const [isActive, setIsActive] = useState(false);
  const [overlayElements, setOverlayElements] = useState<OverlayElement[]>([]);
  const [showTTSControls, setShowTTSControls] = useState(false);
  const [showHapticControls, setShowHapticControls] = useState(false);
  const [showTutorialInterface, setShowTutorialInterface] = useState(false);
  const [audioFeedbackEnabled, setAudioFeedbackEnabled] = useState(true);
  const [hapticFeedbackEnabled, setHapticFeedbackEnabled] = useState(true);
  const [tutorialMode, setTutorialMode] = useState(false);
  const cameraRef = useRef<Camera>(null);
  const experienceAIService = ExperienceAIService.getInstance();
  const ttsService = TextToSpeechService.getInstance();
  const hapticService = HapticFeedbackService.getInstance();
  const tutorialService = TutorialService.getInstance();

  useEffect(() => {
    requestPermissions();
    
    // Set persona for TTS and haptic services
    if (persona) {
      ttsService.setPersona(persona);
      hapticService.setPersona(persona);
    }
    
    // Enable feedback based on settings
    ttsService.setEnabled(audioFeedbackEnabled);
    hapticService.setEnabled(hapticFeedbackEnabled);
  }, [persona, audioFeedbackEnabled, hapticFeedbackEnabled]);

  const requestPermissions = async () => {
    try {
      const granted = await experienceAIService.requestPermissions();
      setHasPermission(granted);
      
      if (!granted) {
        Alert.alert(
          'Camera Permission Required',
          'This feature requires camera access to provide visual AI assistance.',
          [
            { text: 'Cancel', onPress: onClose },
            { text: 'Settings', onPress: () => {/* TODO: Open settings */} },
          ]
        );
      }
    } catch (error) {
      console.error('Permission request error:', error);
      setHasPermission(false);
    }
  };

  const startSession = async () => {
    try {
      await experienceAIService.startCameraSession(niche);
      setIsActive(true);
      
      // Trigger haptic feedback for session start
      if (hapticFeedbackEnabled) {
        await hapticService.triggerAnalysisStart();
      }
      
      startProcessing();
    } catch (error) {
      Alert.alert('Error', 'Failed to start camera session');
      console.error('Start session error:', error);
      
      // Trigger error haptic feedback
      if (hapticFeedbackEnabled) {
        await hapticService.triggerError();
      }
    }
  };

  const stopSession = async () => {
    try {
      await experienceAIService.stopCameraSession();
      setIsActive(false);
      setOverlayElements([]);
    } catch (error) {
      console.error('Stop session error:', error);
    }
  };

  const startProcessing = () => {
    // Process frames periodically
    const interval = setInterval(async () => {
      if (!isActive || !cameraRef.current) {
        clearInterval(interval);
        return;
      }

      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          base64: false,
          skipProcessing: true,
        });

        const result = await experienceAIService.processFrame(photo.uri);
        setOverlayElements(result.overlayElements);
        onAnalysisResult(result);
        
        // Provide audio feedback if enabled
        if (audioFeedbackEnabled && result.confidence > 0.5) {
          await provideAudioFeedback(result);
        }
        
        // Provide haptic feedback if enabled
        if (hapticFeedbackEnabled) {
          await hapticService.triggerAnalysisResult(result);
        }

        // Process tutorial step if in tutorial mode
        if (tutorialMode) {
          const stepCompleted = await tutorialService.processAnalysisResult(result);
          if (stepCompleted) {
            console.log('Tutorial step completed!');
          }
        }
      } catch (error) {
        console.error('Frame processing error:', error);
      }
    }, 1000); // Process every second

    return () => clearInterval(interval);
  };

  const toggleCameraType = () => {
    setType(current => 
      current === CameraType.back ? CameraType.front : CameraType.back
    );
  };

  const provideAudioFeedback = async (result: AnalysisResult) => {
    let feedbackText = '';

    // Generate contextual feedback based on analysis results
    if (result.ocrResults && result.ocrResults.length > 0) {
      const textContent = result.ocrResults.map(ocr => ocr.text).join(', ');
      feedbackText = `I can see text that says: ${textContent}`;
    } else if (result.objectDetections && result.objectDetections.length > 0) {
      const objects = result.objectDetections.map(obj => obj.label).join(', ');
      feedbackText = `I can see: ${objects}`;
    } else if (result.sceneUnderstanding) {
      feedbackText = result.sceneUnderstanding.description;
    } else {
      feedbackText = "I'm analyzing what I see...";
    }

    // Provide niche-specific context
    if (niche.category === 'healthcare' && result.objectDetections) {
      const medicalObjects = result.objectDetections.filter(obj => 
        obj.category === 'medical' || obj.label.includes('pill') || obj.label.includes('medicine')
      );
      if (medicalObjects.length > 0) {
        feedbackText += ". This appears to be medical-related. Please consult a healthcare professional for proper guidance.";
      }
    }

    await ttsService.speakExperienceAIResult(feedbackText, result.confidence);
  };

  const toggleAudioFeedback = () => {
    const newState = !audioFeedbackEnabled;
    setAudioFeedbackEnabled(newState);
    ttsService.setEnabled(newState);
    
    if (newState) {
      ttsService.speak("Audio feedback enabled", {}, 'high');
    }
  };

  const toggleHapticFeedback = () => {
    const newState = !hapticFeedbackEnabled;
    setHapticFeedbackEnabled(newState);
    hapticService.setEnabled(newState);
    
    if (newState) {
      hapticService.triggerSuccess();
    }
  };

  const handleTutorialStart = () => {
    setTutorialMode(true);
    setShowTutorialInterface(false);
  };

  const handleTutorialClose = () => {
    setShowTutorialInterface(false);
    if (tutorialService.getCurrentSession()) {
      tutorialService.stopTutorial();
      setTutorialMode(false);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>Camera permission denied</Text>
        <TouchableOpacity style={styles.button} onPress={onClose}>
          <Text style={styles.buttonText}>Close</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={cameraRef}
        style={styles.camera}
        type={type}
        ratio="16:9"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.nicheTitle}>{niche.title}</Text>
          <View style={styles.headerControls}>
            <TouchableOpacity 
              style={[styles.headerButton, audioFeedbackEnabled && styles.activeHeaderButton]} 
              onPress={toggleAudioFeedback}
            >
              <Text style={styles.headerButtonText}>🔊</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.headerButton, hapticFeedbackEnabled && styles.activeHeaderButton]} 
              onPress={toggleHapticFeedback}
            >
              <Text style={styles.headerButtonText}>📳</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.headerButton} 
              onPress={() => setShowTTSControls(!showTTSControls)}
            >
              <Text style={styles.headerButtonText}>🔊⚙️</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.headerButton} 
              onPress={() => setShowHapticControls(!showHapticControls)}
            >
              <Text style={styles.headerButtonText}>📳⚙️</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.headerButton, tutorialMode && styles.activeHeaderButton]} 
              onPress={() => setShowTutorialInterface(true)}
            >
              <Text style={styles.headerButtonText}>🎓</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.headerButton} onPress={toggleCameraType}>
              <Text style={styles.headerButtonText}>🔄</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Overlay Elements */}
        {overlayElements.map((element) => (
          <View
            key={element.id}
            style={[
              styles.overlayElement,
              {
                left: element.position.x,
                top: element.position.y,
                width: element.position.width,
                height: element.position.height,
                borderColor: element.style.borderColor,
                borderWidth: element.style.borderWidth,
                backgroundColor: element.style.backgroundColor,
              },
            ]}
          >
            <Text
              style={[
                styles.overlayText,
                {
                  color: element.style.color,
                  fontSize: element.style.fontSize,
                  fontWeight: element.style.fontWeight,
                },
              ]}
            >
              {element.content}
            </Text>
          </View>
        ))}

        {/* TTS Controls Overlay */}
        {showTTSControls && (
          <View style={styles.ttsControlsContainer}>
            <TTSControls
              persona={persona}
              isVisible={showTTSControls}
              onClose={() => setShowTTSControls(false)}
            />
          </View>
        )}

        {/* Haptic Controls Overlay */}
        {showHapticControls && (
          <View style={styles.hapticControlsContainer}>
            <HapticControls
              persona={persona}
              isVisible={showHapticControls}
              onClose={() => setShowHapticControls(false)}
            />
          </View>
        )}

        {/* Tutorial Interface */}
        <TutorialInterface
          niche={niche}
          persona={persona}
          isVisible={showTutorialInterface}
          onClose={handleTutorialClose}
          onTutorialStart={handleTutorialStart}
        />

        {/* Controls */}
        <View style={styles.controls}>
          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>
              {tutorialMode ? 'Tutorial Mode' : (isActive ? 'Analyzing...' : 'Ready')}
            </Text>
            {(audioFeedbackEnabled || hapticFeedbackEnabled) && (
              <View style={styles.feedbackStatusContainer}>
                {audioFeedbackEnabled && (
                  <Text style={styles.feedbackStatusText}>
                    🔊 Audio
                  </Text>
                )}
                {hapticFeedbackEnabled && (
                  <Text style={styles.feedbackStatusText}>
                    📳 Haptic
                  </Text>
                )}
              </View>
            )}
          </View>
          
          <TouchableOpacity
            style={[styles.actionButton, isActive && styles.activeButton]}
            onPress={isActive ? stopSession : startSession}
          >
            <Text style={styles.actionButtonText}>
              {isActive ? 'Stop' : 'Start'} Analysis
            </Text>
          </TouchableOpacity>
        </View>
      </Camera>
    </View>
  );
};

const { width, height } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  message: {
    flex: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 18,
    color: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  closeButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  nicheTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    flex: 1,
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  activeHeaderButton: {
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
  },
  headerButtonText: {
    fontSize: 18,
  },
  overlayElement: {
    position: 'absolute',
    borderRadius: 4,
  },
  overlayText: {
    padding: 4,
    fontSize: 12,
    fontWeight: 'bold',
  },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  statusContainer: {
    marginBottom: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
  audioStatusText: {
    color: '#4CAF50',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 4,
  },
  ttsControlsContainer: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  hapticControlsContainer: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    zIndex: 1001,
  },
  feedbackStatusContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 8,
  },
  feedbackStatusText: {
    color: '#4CAF50',
    fontSize: 12,
    marginHorizontal: 8,
  },
  controlButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 15,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 150,
    alignItems: 'center',
  },
  activeButton: {
    backgroundColor: '#FF3B30',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  ttsButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#666',
    opacity: 0.5,
  },
  ttsButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    alignSelf: 'center',
    marginTop: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CameraInterface;
// src/screens/CameraScreen.tsx
// Camera screen with Gemma 3n integration for ExperienceAI

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useFrameProcessor,
  CameraPermissionStatus,
} from 'react-native-vision-camera';
import { runOnJS } from 'react-native-reanimated';
import GemmaNative from '../native/GemmaNative';
import type { ImageInput, InferenceResult } from '../native/GemmaNative.types';
import { colors, typography, spacing } from '../styles';

interface CameraScreenProps {
  navigation?: any;
  onClose?: () => void;
  niche?: string;
}

interface OverlayElement {
  id: string;
  type: 'bounding_box' | 'text_label' | 'arrow' | 'highlight';
  position: { x: number; y: number; width?: number; height?: number };
  content: string;
  confidence?: number;
}

export function CameraScreen({ navigation, onClose, niche = 'general' }: CameraScreenProps) {
  const [cameraPermission, setCameraPermission] = useState<CameraPermissionStatus>('not-determined');
  const [isActive, setIsActive] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<InferenceResult | null>(null);
  const [overlayElements, setOverlayElements] = useState<OverlayElement[]>([]);
  const [captureMode, setCaptureMode] = useState<'single' | 'continuous'>('single');
  
  const devices = useCameraDevices();
  const device = devices.back;
  const cameraRef = useRef<Camera>(null);

  // Check camera permissions on mount
  useEffect(() => {
    checkCameraPermission();
  }, []);

  const checkCameraPermission = async () => {
    const permission = await Camera.getCameraPermissionStatus();
    setCameraPermission(permission);
    
    if (permission === 'not-determined') {
      const newPermission = await Camera.requestCameraPermission();
      setCameraPermission(newPermission);
    }
  };

  // Handle single frame capture and analysis
  const handleCaptureAndAnalyze = useCallback(async () => {
    if (!device || isAnalyzing) return;

    setIsAnalyzing(true);
    setAnalysisResult(null);
    setOverlayElements([]);

    try {
      console.log('📷 Capturing frame for Gemma 3n analysis...');

      // Take a photo
      const photo = await cameraRef.current?.takePhoto({
        qualityPrioritization: 'balanced',
        flash: 'off',
      });

      if (!photo) {
        throw new Error('Failed to capture photo');
      }

      // Prepare image input for native module
      const imageInput: ImageInput = {
        uri: `file://${photo.path}`,
        width: photo.width,
        height: photo.height,
        format: 'jpeg',
      };

      console.log('🤖 Sending image to Gemma 3n for analysis...');

      // Send to Gemma 3n for multimodal inference
      const result = await GemmaNative.inferMultimodal({
        text: `Analyze this image in the context of ${niche}. Describe what you see and provide helpful insights.`,
        image: imageInput,
        persona: 'Ada',
        stream: false,
        analysisTypes: ['ocr', 'object_detection', 'scene_understanding'],
        overlayMode: true,
        tutorialMode: niche === 'education',
      });

      console.log('📥 Received analysis from Gemma 3n:', result.text);

      setAnalysisResult(result);

      // Process overlay elements if available
      if (result.modalities?.image?.overlayElements) {
        const overlays: OverlayElement[] = result.modalities.image.overlayElements.map((element: any, index: number) => ({
          id: `overlay-${index}`,
          type: element.type || 'bounding_box',
          position: element.position,
          content: element.content || '',
          confidence: element.confidence || 0.8,
        }));
        setOverlayElements(overlays);
      }

      // Show success feedback
      Alert.alert(
        'Analysis Complete',
        'Ada has analyzed the image. Check the results below!',
        [{ text: 'OK', style: 'default' }]
      );

    } catch (error) {
      console.error('❌ Camera analysis failed:', error);
      Alert.alert(
        'Analysis Failed',
        'Failed to analyze the image. Please try again.',
        [{ text: 'OK', style: 'default' }]
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [device, isAnalyzing, niche]);

  // Frame processor for continuous analysis (placeholder)
  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    
    if (captureMode === 'continuous') {
      // TODO: Implement continuous frame processing
      // This would require converting frame to image format
      // and sending to native module at intervals
      
      runOnJS(() => {
        // Placeholder for continuous processing
        console.log('Frame processed:', frame.width, 'x', frame.height);
      })();
    }
  }, [captureMode]);

  // Render overlay elements on camera view
  const renderOverlays = () => {
    if (overlayElements.length === 0) return null;

    return (
      <View style={styles.overlayContainer}>
        {overlayElements.map((element) => (
          <View
            key={element.id}
            style={[
              styles.overlayElement,
              {
                left: element.position.x,
                top: element.position.y,
                width: element.position.width || 100,
                height: element.position.height || 100,
              },
              element.type === 'bounding_box' && styles.boundingBox,
              element.type === 'text_label' && styles.textLabel,
              element.type === 'highlight' && styles.highlight,
            ]}
          >
            {element.content && (
              <Text style={styles.overlayText}>
                {element.content}
                {element.confidence && ` (${Math.round(element.confidence * 100)}%)`}
              </Text>
            )}
          </View>
        ))}
      </View>
    );
  };

  // Handle permission denied
  if (cameraPermission === 'denied') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            This feature requires camera access to analyze images with Gemma 3n AI.
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={checkCameraPermission}
          >
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation?.goBack() || onClose?.()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Handle no camera device
  if (!device) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000" />
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>No Camera Available</Text>
          <Text style={styles.permissionText}>
            No camera device was found on this device.
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation?.goBack() || onClose?.()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      
      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          device={device}
          isActive={isActive}
          photo={true}
          frameProcessor={frameProcessor}
        />
        
        {/* Overlay Elements */}
        {renderOverlays()}
        
        {/* Analysis Loading Overlay */}
        {isAnalyzing && (
          <View style={styles.analysisOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.analysisText}>
              Ada is analyzing the image...
            </Text>
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        {/* Top Controls */}
        <View style={styles.topControls}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => navigation?.goBack() || onClose?.()}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
          
          <View style={styles.nicheIndicator}>
            <Text style={styles.nicheText}>{niche.toUpperCase()}</Text>
          </View>
          
          <TouchableOpacity
            style={styles.modeButton}
            onPress={() => setCaptureMode(captureMode === 'single' ? 'continuous' : 'single')}
          >
            <Text style={styles.modeButtonText}>
              {captureMode === 'single' ? '📷' : '🎥'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bottom Controls */}
        <View style={styles.bottomControls}>
          <TouchableOpacity
            style={[styles.captureButton, isAnalyzing && styles.disabledButton]}
            onPress={handleCaptureAndAnalyze}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.captureButtonText}>
                {captureMode === 'single' ? 'Capture & Analyze' : 'Start Analysis'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Analysis Results */}
      {analysisResult && (
        <View style={styles.resultsContainer}>
          <Text style={styles.resultsTitle}>Ada's Analysis:</Text>
          <Text style={styles.resultsText}>{analysisResult.text}</Text>
          {analysisResult.responseTimeMs && (
            <Text style={styles.metricsText}>
              Analysis time: {analysisResult.responseTimeMs}ms
            </Text>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  overlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  overlayElement: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 4,
  },
  boundingBox: {
    borderColor: '#00ff00',
    backgroundColor: 'transparent',
  },
  textLabel: {
    borderColor: '#ffff00',
    backgroundColor: 'rgba(255, 255, 0, 0.2)',
  },
  highlight: {
    borderColor: '#ff0000',
    backgroundColor: 'rgba(255, 0, 0, 0.2)',
  },
  overlayText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 4,
    borderRadius: 2,
  },
  analysisOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  analysisText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  controlsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'box-none',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  nicheIndicator: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  nicheText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modeButtonText: {
    fontSize: 18,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 25,
    minWidth: 200,
    alignItems: 'center',
  },
  captureButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
  resultsContainer: {
    position: 'absolute',
    bottom: 120,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 16,
    borderRadius: 12,
    maxHeight: 150,
  },
  resultsTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  resultsText: {
    color: '#fff',
    fontSize: 12,
    lineHeight: 16,
  },
  metricsText: {
    color: '#ccc',
    fontSize: 10,
    marginTop: 8,
    fontStyle: 'italic',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionTitle: {
    ...typography.h2,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 16,
  },
  permissionText: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  backButtonText: {
    color: colors.primary,
    fontSize: 16,
  },
});
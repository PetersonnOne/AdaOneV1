import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Camera } from 'expo-camera';

export default function App() {
  const [showCamera, setShowCamera] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const requestCameraPermission = async () => {
    try {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
      
      if (status === 'granted') {
        setShowCamera(true);
      } else {
        Alert.alert('Permission Denied', 'Camera permission is required for ExperienceAI');
      }
    } catch (error) {
      console.error('Error requesting camera permission:', error);
      Alert.alert('Error', 'Failed to request camera permission');
    }
  };

  if (showCamera && hasPermission) {
    return (
      <View style={styles.container}>
        <Camera style={styles.camera} type={Camera.Constants.Type.back}>
          <View style={styles.cameraOverlay}>
            <Text style={styles.overlayText}>ExperienceAI Camera Active</Text>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={() => setShowCamera(false)}
            >
              <Text style={styles.closeButtonText}>Close Camera</Text>
            </TouchableOpacity>
          </View>
        </Camera>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>ExperienceAI Platform</Text>
      <Text style={styles.subtitle}>Camera-Based AI Assistant</Text>
      
      <TouchableOpacity 
        style={styles.button} 
        onPress={requestCameraPermission}
      >
        <Text style={styles.buttonText}>Start ExperienceAI Camera</Text>
      </TouchableOpacity>
      
      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          ExperienceAI provides real-time camera analysis with:
        </Text>
        <Text style={styles.featureText}>• OCR Text Recognition</Text>
        <Text style={styles.featureText}>• Object Detection</Text>
        <Text style={styles.featureText}>• Scene Understanding</Text>
        <Text style={styles.featureText}>• AI-Powered Assistance</Text>
      </View>
      
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 30,
  },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 30,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  infoContainer: {
    alignItems: 'flex-start',
    maxWidth: 300,
  },
  infoText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  featureText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  camera: {
    flex: 1,
    width: '100%',
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: 20,
  },
  overlayText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 10,
  },
  closeButton: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: 'center',
  },
  closeButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
});
  if (error) {
    return (
      <ErrorBoundary>
        <AppNavigator />
      </ErrorBoundary>
    );
  }

  // Show expiration screen if app has expired
  if (appExpiration?.isExpired) {
    return <AppExpirationScreen expiration={appExpiration} />;
  }

  // Show main app
  return (
    <ErrorBoundary>
      <AppNavigator />
      <EULAModal visible={showEULA} onAccept={acceptEULA} />
      <StatusBar style="auto" />
    </ErrorBoundary>
  );
}

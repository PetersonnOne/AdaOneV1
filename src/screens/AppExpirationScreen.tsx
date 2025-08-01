import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
  TouchableOpacity,
  Linking
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface AppExpirationScreenProps {
  expiration: {
    isExpired: boolean;
    expirationDate: Date;
    daysRemaining: number;
  };
}

const { width, height } = Dimensions.get('window');

export const AppExpirationScreen: React.FC<AppExpirationScreenProps> = ({ expiration }) => {
  const handleContactSupport = () => {
    Linking.openURL('https://www.everydaygate.com');
  };

  const handleVisitWebsite = () => {
    Linking.openURL('https://www.everydaygate.com');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a0b3d" />
      
      <LinearGradient
        colors={['#1a0b3d', '#2d1b69', '#4c2a85', '#6b3aa0']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.content}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconText}>⏰</Text>
            </View>
          </View>

          {/* Title */}
          <Text style={styles.title}>Preview Version Expired</Text>

          {/* Message */}
          <View style={styles.messageContainer}>
            <Text style={styles.message}>
              Thank you for trying Ada One Preview!
            </Text>
            <Text style={styles.submessage}>
              This App was offered as a Preview for 3 months only, and it has expired. 
              It is advisable that you uninstall it to save device space.
            </Text>
          </View>

          {/* Features highlight */}
          <View style={styles.featuresContainer}>
            <Text style={styles.featuresTitle}>What you experienced:</Text>
            <View style={styles.featuresList}>
              <Text style={styles.featureItem}>• AI Persona System with Ada</Text>
              <Text style={styles.featureItem}>• ExperienceAI Camera Analysis</Text>
              <Text style={styles.featureItem}>• Collaborative Learning Tools</Text>
              <Text style={styles.featureItem}>• Privacy-First On-Device Processing</Text>
              <Text style={styles.featureItem}>• Multi-Domain AI Assistance</Text>
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity style={styles.primaryButton} onPress={handleVisitWebsite}>
              <Text style={styles.primaryButtonText}>Get Full Version</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.secondaryButton} onPress={handleContactSupport}>
              <Text style={styles.secondaryButtonText}>Visit EveryDayGate.com</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>www.EveryDayGate.com</Text>
          <Text style={styles.footerSubtext}>© Copyright July 2025</Text>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 50,
  },
  iconContainer: {
    marginBottom: 30,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  messageContainer: {
    marginBottom: 30,
    alignItems: 'center',
  },
  message: {
    fontSize: 18,
    color: '#d1c7e8',
    textAlign: 'center',
    marginBottom: 10,
    fontWeight: '500',
  },
  submessage: {
    fontSize: 14,
    color: '#b8a9d9',
    textAlign: 'center',
    lineHeight: 20,
  },
  featuresContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 30,
    width: '100%',
    maxWidth: 300,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
    textAlign: 'center',
  },
  featuresList: {
    alignItems: 'flex-start',
  },
  featureItem: {
    fontSize: 14,
    color: '#d1c7e8',
    marginBottom: 8,
    lineHeight: 18,
  },
  actionsContainer: {
    width: '100%',
    maxWidth: 280,
    gap: 15,
  },
  primaryButton: {
    backgroundColor: '#ffffff',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4c2a85',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#b8a9d9',
    marginBottom: 5,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#9b8bb8',
  },
});

export default AppExpirationScreen;
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView
} from 'react-native';

interface TimeVerificationDisclosureProps {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export const TimeVerificationDisclosure: React.FC<TimeVerificationDisclosureProps> = ({
  visible,
  onAccept,
  onDecline
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Internet Time Verification</Text>
            
            <Text style={styles.description}>
              Ada One needs to verify the current date and time to ensure the preview period accuracy.
            </Text>
            
            <View style={styles.disclosureBox}>
              <Text style={styles.disclosureTitle}>Full Disclosure:</Text>
              <Text style={styles.disclosureText}>
                This app will perform a one-time internet connection to reliable time servers 
                (such as WorldTimeAPI or TimeAPI) to verify the current date and time.
              </Text>
              <Text style={styles.disclosureText}>
                • This is the ONLY time the app connects to the internet
              </Text>
              <Text style={styles.disclosureText}>
                • No personal data is transmitted during this process
              </Text>
              <Text style={styles.disclosureText}>
                • Only the current UTC time is retrieved
              </Text>
              <Text style={styles.disclosureText}>
                • This ensures fair preview period enforcement
              </Text>
            </View>
            
            <Text style={styles.note}>
              If you decline, the app will use your device's local time, which may be less accurate.
            </Text>
          </ScrollView>
          
          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.declineButton} onPress={onDecline}>
              <Text style={styles.declineButtonText}>Use Device Time</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.acceptButton} onPress={onAccept}>
              <Text style={styles.acceptButtonText}>Allow Time Verification</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 15,
    maxWidth: 400,
    width: '100%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  content: {
    padding: 25,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 15,
  },
  description: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  disclosureBox: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4c2a85',
  },
  disclosureTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4c2a85',
    marginBottom: 10,
  },
  disclosureText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 18,
  },
  note: {
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    paddingTop: 0,
    gap: 10,
  },
  declineButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  acceptButton: {
    flex: 2,
    backgroundColor: '#4c2a85',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: 'bold',
  },
});

export default TimeVerificationDisclosure;
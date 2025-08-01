import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface EULAModalProps {
  visible: boolean;
  onAccept: () => void;
}

export const EULAModal: React.FC<EULAModalProps> = ({ visible, onAccept }) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>('privacy');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const canContinue = privacyAccepted && termsAccepted;

  const renderPrivacyPolicy = () => (
    <ScrollView style={styles.contentScroll}>
      <Text style={styles.sectionTitle}>PRIVACY POLICY</Text>
      <Text style={styles.lastUpdated}>Last Updated: July 31, 2025</Text>
      
      <Text style={styles.sectionHeader}>1. INTRODUCTION</Text>
      <Text style={styles.bodyText}>
        Ada One is an Asset-on Device AI (ADA) application powered by Gemma 3n technology. 
        This Privacy Policy explains how we handle your information.
      </Text>

      <Text style={styles.sectionHeader}>2. DATA COLLECTION</Text>
      <Text style={styles.bodyText}>
        <Text style={styles.boldText}>On-Device Processing:</Text> All AI processing occurs locally on your device. 
        We do not collect, store, retrieve, publish, manipulate, or make use of any user data that you 
        feed into, create, or develop with Ada One.
      </Text>
      <Text style={styles.bodyText}>
        <Text style={styles.boldText}>Limited Collection:</Text> We only collect User's Full Name and Email 
        for statistical and security reasons if used for illegal activities.
      </Text>

      <Text style={styles.sectionHeader}>3. INTERNET CONNECTIVITY</Text>
      <Text style={styles.bodyText}>
        Ada One performs a one-time internet connection solely to verify current date and time 
        for preview period enforcement. No personal data is transmitted.
      </Text>

      <Text style={styles.sectionHeader}>4. DATA PROTECTION</Text>
      <Text style={styles.bodyText}>
        Data protection is your responsibility. However, Ada One includes comprehensive security 
        and protection features. We do not share your information with third parties.
      </Text>

      <Text style={styles.sectionHeader}>5. CONTACT</Text>
      <Text style={styles.contactInfo}>
        Website: www.EveryDayGate.com{'\n'}
        Email: privacy@everydaygate.com
      </Text>
    </ScrollView>
  );

  const renderTermsOfService = () => (
    <ScrollView style={styles.contentScroll}>
      <Text style={styles.sectionTitle}>TERMS OF SERVICE</Text>
      <Text style={styles.lastUpdated}>Last Updated: July 31, 2025</Text>
      
      <Text style={styles.sectionHeader}>1. PREVIEW VERSION DISCLAIMER</Text>
      <Text style={styles.bodyText}>
        <Text style={styles.boldText}>IMPORTANT:</Text> Ada One is a PREVIEW VERSION for testing only. 
        NOT for production or real-life applications.
      </Text>

      <Text style={styles.sectionHeader}>2. INTENDED USE</Text>
      <Text style={styles.bodyText}>
        Ada One is designed for Educational, Fun, and Entertainment purposes only.
      </Text>

      <Text style={styles.sectionHeader}>3. DISCLAIMER</Text>
      <Text style={styles.bodyText}>
        <Text style={styles.boldText}>ADA ONE IS PROVIDED "AS IS" WITHOUT WARRANTIES.</Text> 
        We accept NO LIABILITY WHATSOEVER for any damages, losses, or harm arising from your use.
      </Text>

      <Text style={styles.sectionHeader}>4. PROHIBITED USES</Text>
      <Text style={styles.bodyText}>
        Do not use for illegal activities, commercial applications, medical/legal advice, 
        or harmful content creation.
      </Text>

      <Text style={styles.sectionHeader}>5. CONTACT</Text>
      <Text style={styles.contactInfo}>
        Website: www.EveryDayGate.com{'\n'}
        Email: legal@everydaygate.com
      </Text>

      <Text style={styles.acknowledgment}>
        BY USING ADA ONE, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND 
        BY THESE TERMS.
      </Text>
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent={true}>
      <StatusBar barStyle="light-content" backgroundColor="#1a0b3d" />
      <LinearGradient colors={['#1a0b3d', '#2d1b69', '#4c2a85']} style={styles.container}>
        
        <View style={styles.header}>
          <Text style={styles.headerTitle}>End User License Agreement</Text>
          <Text style={styles.headerSubtitle}>Please read and accept to continue</Text>
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'privacy' && styles.activeTab]}
            onPress={() => setActiveTab('privacy')}
          >
            <Text style={[styles.tabText, activeTab === 'privacy' && styles.activeTabText]}>
              Privacy Policy
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tab, activeTab === 'terms' && styles.activeTab]}
            onPress={() => setActiveTab('terms')}
          >
            <Text style={[styles.tabText, activeTab === 'terms' && styles.activeTabText]}>
              Terms of Service
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {activeTab === 'privacy' ? renderPrivacyPolicy() : renderTermsOfService()}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setPrivacyAccepted(!privacyAccepted)}
          >
            <View style={[styles.checkbox, privacyAccepted && styles.checkedBox]}>
              {privacyAccepted && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>I have read and accept the Privacy Policy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setTermsAccepted(!termsAccepted)}
          >
            <View style={[styles.checkbox, termsAccepted && styles.checkedBox]}>
              {termsAccepted && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>I have read and accept the Terms of Service</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.continueButton, !canContinue && styles.disabledButton]}
            onPress={() => canContinue && onAccept()}
            disabled={!canContinue}
          >
            <Text style={[styles.continueButtonText, !canContinue && styles.disabledButtonText]}>
              Continue to Ada One
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingTop: 50, paddingHorizontal: 20, paddingBottom: 20, alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#ffffff', textAlign: 'center', marginBottom: 5 },
  headerSubtitle: { fontSize: 14, color: '#b8a9d9', textAlign: 'center' },
  tabContainer: { flexDirection: 'row', marginHorizontal: 20, marginBottom: 10, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 10, padding: 4 },
  tab: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 8 },
  activeTab: { backgroundColor: 'rgba(255, 255, 255, 0.2)' },
  tabText: { fontSize: 14, color: '#b8a9d9', fontWeight: '500' },
  activeTabText: { color: '#ffffff', fontWeight: 'bold' },
  content: { flex: 1, marginHorizontal: 20, backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: 10, marginBottom: 10 },
  contentScroll: { flex: 1, padding: 20 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: '#1a0b3d', textAlign: 'center', marginBottom: 10 },
  lastUpdated: { fontSize: 12, color: '#666', textAlign: 'center', marginBottom: 20, fontStyle: 'italic' },
  sectionHeader: { fontSize: 16, fontWeight: 'bold', color: '#4c2a85', marginTop: 20, marginBottom: 10 },
  bodyText: { fontSize: 14, color: '#333', lineHeight: 20, marginBottom: 10, textAlign: 'justify' },
  boldText: { fontWeight: 'bold', color: '#1a0b3d' },
  contactInfo: { fontSize: 14, color: '#4c2a85', fontWeight: '500', marginTop: 5, marginBottom: 10 },
  acknowledgment: { fontSize: 14, fontWeight: 'bold', color: '#1a0b3d', textAlign: 'center', marginTop: 20, padding: 15, backgroundColor: '#f0f0f0', borderRadius: 8 },
  footer: { padding: 20, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  checkboxContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
  checkbox: { width: 24, height: 24, borderWidth: 2, borderColor: '#ffffff', borderRadius: 4, marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  checkedBox: { backgroundColor: '#ffffff' },
  checkmark: { color: '#4c2a85', fontSize: 16, fontWeight: 'bold' },
  checkboxLabel: { flex: 1, fontSize: 14, color: '#ffffff', lineHeight: 18 },
  continueButton: { backgroundColor: '#ffffff', paddingVertical: 15, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  disabledButton: { backgroundColor: 'rgba(255, 255, 255, 0.3)' },
  continueButtonText: { fontSize: 16, fontWeight: 'bold', color: '#4c2a85' },
  disabledButtonText: { color: 'rgba(76, 42, 133, 0.5)' }
});

export default EULAModal;
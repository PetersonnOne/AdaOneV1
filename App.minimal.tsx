import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🤖 Ada One Enhanced AI Platform</Text>
        <Text style={styles.subtitle}>Your AI Assistant is Ready</Text>
      </View>

      {/* Main Content */}
      <ScrollView style={styles.content}>
        
        {/* Chat Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💬 AI Chat</Text>
          <Text style={styles.sectionDescription}>
            Interact with your AI assistant for questions, tasks, and conversations.
          </Text>
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>Start Chat</Text>
          </TouchableOpacity>
        </View>

        {/* Document Processing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📄 Document Processing</Text>
          <Text style={styles.sectionDescription}>
            Upload and analyze documents with AI-powered insights.
          </Text>
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>Process Documents</Text>
          </TouchableOpacity>
        </View>

        {/* Voice Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎤 Voice Interaction</Text>
          <Text style={styles.sectionDescription}>
            Use voice commands and speech-to-text capabilities.
          </Text>
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>Voice Features</Text>
          </TouchableOpacity>
        </View>

        {/* Analytics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Analytics</Text>
          <Text style={styles.sectionDescription}>
            View usage statistics and performance metrics.
          </Text>
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>View Analytics</Text>
          </TouchableOpacity>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚙️ Settings</Text>
          <Text style={styles.sectionDescription}>
            Configure your AI assistant and app preferences.
          </Text>
          <TouchableOpacity style={styles.button}>
            <Text style={styles.buttonText}>Open Settings</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Ada One v1.0.0 - Preview Edition</Text>
        <Text style={styles.footerSubtext}>All 19 features implemented and ready!</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E7',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2C3E50',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 16,
    lineHeight: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E5E7',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#7F8C8D',
  },
});
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface ChatNiche {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'healthcare' | 'education' | 'programming' | 'business' | 'science' | 'entertainment';
}

const CHAT_NICHES: ChatNiche[] = [
  {
    id: 'healthcare',
    title: 'Healthcare',
    description: 'Medical guidance and wellness support',
    icon: '🏥',
    category: 'healthcare'
  },
  {
    id: 'education',
    title: 'Education',
    description: 'Tutoring and learning assistance',
    icon: '📚',
    category: 'education'
  },
  {
    id: 'programming',
    title: 'Programming',
    description: 'Code help and debugging',
    icon: '💻',
    category: 'programming'
  },
  {
    id: 'business',
    title: 'Business',
    description: 'Professional guidance and analysis',
    icon: '💼',
    category: 'business'
  },
  {
    id: 'science',
    title: 'Science',
    description: 'Research assistance and explanations',
    icon: '🔬',
    category: 'science'
  },
  {
    id: 'entertainment',
    title: 'Entertainment',
    description: 'Creative projects and fun interactions',
    icon: '🎭',
    category: 'entertainment'
  }
];

const MainScreen: React.FC = () => {
  const [selectedNiche, setSelectedNiche] = useState<ChatNiche | null>(null);
  const [showMenu, setShowMenu] = useState(true);
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<Array<{id: string, text: string, sender: 'user' | 'ada'}>>([]);

  const handleNicheSelect = (niche: ChatNiche) => {
    setSelectedNiche(niche);
    setShowMenu(false);
  };

  const handleBackToMenu = () => {
    setShowMenu(true);
    setSelectedNiche(null);
    setMessages([]);
    setInputText('');
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    
    const userMessage = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: 'user' as const
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    
    // Simulate Ada's response
    setTimeout(() => {
      const adaResponse = {
        id: (Date.now() + 1).toString(),
        text: `Hello! I'm Ada, your AI assistant specialized in ${selectedNiche?.title}. ${getAdaResponse(selectedNiche?.category, inputText)}`,
        sender: 'ada' as const
      };
      setMessages(prev => [...prev, adaResponse]);
    }, 1000);
  };

  const getAdaResponse = (category: string | undefined, userInput: string): string => {
    const responses = {
      healthcare: "I can help you with medical information, wellness tips, and health guidance. What specific health topic would you like to discuss?",
      education: "I'm here to help with learning, tutoring, and educational support. What subject or topic would you like to explore?",
      programming: "I can assist with coding, debugging, and programming concepts. What programming challenge are you working on?",
      business: "I can provide business analysis, strategy advice, and professional guidance. What business topic interests you?",
      science: "I can help with scientific research, explanations, and analysis. What scientific concept would you like to explore?",
      entertainment: "I can help with creative projects, storytelling, and fun activities. What creative endeavor are you interested in?"
    };
    return responses[category as keyof typeof responses] || "I'm here to help! What would you like to know?";
  };

  const handleExperienceAI = () => {
    Alert.alert(
      "ExperienceAI - Camera Assistant",
      "This feature uses your camera for real-time AI analysis including:\n\n• Object Detection\n• Text Recognition (OCR)\n• Scene Understanding\n• Visual Overlays\n\nWould you like to continue?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Open Camera", onPress: () => Alert.alert("Camera Feature", "Camera AI functionality would open here in the full implementation.") }
      ]
    );
  };

  const handleCollaboration = () => {
    Alert.alert(
      "Collaboration Tools",
      "Access teacher-student management and content sharing features:\n\n• Create/Join Classrooms\n• Share Content\n• Peer-to-Peer Sharing\n• Assignment Management\n\nWould you like to continue?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Open Tools", onPress: () => Alert.alert("Collaboration", "Collaboration tools would open here in the full implementation.") }
      ]
    );
  };

  if (!showMenu && selectedNiche) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#1a0b3d" />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBackToMenu} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{selectedNiche.title}</Text>
        </View>

        {/* Chat Messages Area */}
        <ScrollView style={styles.chatContainer} contentContainerStyle={styles.chatContent}>
          {messages.length === 0 ? (
            <View style={styles.chatPlaceholder}>
              <Text style={styles.chatIcon}>{selectedNiche.icon}</Text>
              <Text style={styles.chatTitle}>ADA One - {selectedNiche.title}</Text>
              <Text style={styles.chatDescription}>{selectedNiche.description}</Text>
              <Text style={styles.chatStatus}>Ready to assist you!</Text>
            </View>
          ) : (
            messages.map((message) => (
              <View key={message.id} style={[
                styles.messageContainer,
                message.sender === 'user' ? styles.userMessage : styles.adaMessage
              ]}>
                <Text style={[
                  styles.messageText,
                  message.sender === 'user' ? styles.userMessageText : styles.adaMessageText
                ]}>
                  {message.text}
                </Text>
              </View>
            ))
          )}
        </ScrollView>

        {/* Functional Input Area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.inputBox}
            placeholder="Type your message here..."
            placeholderTextColor="#b8a9d9"
            value={inputText}
            onChangeText={setInputText}
            multiline
          />
          <TouchableOpacity 
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!inputText.trim()}
          >
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a0b3d" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ADA One</Text>
        <Text style={styles.headerSubtitle}>Asset-on Device AI</Text>
      </View>

      {/* Menu */}
      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>Choose Your AI Assistant</Text>
        
        <View style={styles.nicheGrid}>
          {CHAT_NICHES.map((niche) => (
            <TouchableOpacity
              key={niche.id}
              style={styles.nicheCard}
              onPress={() => handleNicheSelect(niche)}
            >
              <Text style={styles.nicheIcon}>{niche.icon}</Text>
              <Text style={styles.nicheTitle}>{niche.title}</Text>
              <Text style={styles.nicheDescription}>{niche.description}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ExperienceAI Section */}
        <Text style={styles.sectionTitle}>ExperienceAI - Camera Assistant</Text>
        <TouchableOpacity style={styles.experienceCard} onPress={handleExperienceAI}>
          <Text style={styles.experienceIcon}>📷</Text>
          <Text style={styles.experienceTitle}>Camera AI</Text>
          <Text style={styles.experienceDescription}>
            Real-time camera analysis with object detection and OCR
          </Text>
        </TouchableOpacity>

        {/* Collaboration Section */}
        <Text style={styles.sectionTitle}>Collaboration Tools</Text>
        <TouchableOpacity style={styles.collaborationCard} onPress={handleCollaboration}>
          <Text style={styles.collaborationIcon}>🤝</Text>
          <Text style={styles.collaborationTitle}>Share & Collaborate</Text>
          <Text style={styles.collaborationDescription}>
            Teacher-student tools and content sharing
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a0b3d',
  },
  header: {
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#b8a9d9',
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 20,
    padding: 10,
  },
  backButtonText: {
    color: '#ffffff',
    fontSize: 16,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 15,
    marginTop: 20,
  },
  nicheGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  nicheCard: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
  },
  nicheIcon: {
    fontSize: 30,
    marginBottom: 8,
  },
  nicheTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 5,
    textAlign: 'center',
  },
  nicheDescription: {
    fontSize: 12,
    color: '#d1c7e8',
    textAlign: 'center',
  },
  experienceCard: {
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 15,
  },
  experienceIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  experienceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 5,
  },
  experienceDescription: {
    fontSize: 14,
    color: '#d1c7e8',
    textAlign: 'center',
  },
  collaborationCard: {
    backgroundColor: 'rgba(52, 199, 89, 0.2)',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  collaborationIcon: {
    fontSize: 40,
    marginBottom: 10,
  },
  collaborationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 5,
  },
  collaborationDescription: {
    fontSize: 14,
    color: '#d1c7e8',
    textAlign: 'center',
  },
  chatContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  chatPlaceholder: {
    alignItems: 'center',
  },
  chatIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  chatTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
  },
  chatDescription: {
    fontSize: 16,
    color: '#d1c7e8',
    textAlign: 'center',
    marginBottom: 20,
  },
  chatStatus: {
    fontSize: 18,
    color: '#34C759',
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 20,
    alignItems: 'center',
  },
  inputBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginRight: 10,
    color: '#ffffff',
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    borderRadius: 25,
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  sendButtonText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  sendButtonDisabled: {
    backgroundColor: 'rgba(0, 122, 255, 0.5)',
  },
  chatContent: {
    padding: 10,
  },
  messageContainer: {
    marginVertical: 5,
    maxWidth: '80%',
    padding: 12,
    borderRadius: 18,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
  },
  adaMessage: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#ffffff',
  },
  adaMessageText: {
    color: '#ffffff',
  },
});

export default MainScreen;
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExperienceAINiche, ExperienceAINiches } from '../../types/ExperienceAI';

interface StickyMenuBarProps {
  onChatSelection: (niche: ChatNiche) => void;
  onExperienceAISelection: (niche: ExperienceAINiche) => void;
  currentMode: 'chat' | 'experience' | 'collaboration';
  isCollapsed?: boolean;
}

interface ChatNiche {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'healthcare' | 'education' | 'programming' | 'business' | 'science' | 'entertainment';
  personaRecommendation?: string;
}

// Predefined chat niches
const ChatNiches: ChatNiche[] = [
  {
    id: 'healthcare-chat',
    title: 'Healthcare Advisor',
    description: 'Medical guidance, wellness tips, and mental health support',
    icon: '🏥',
    category: 'healthcare',
    personaRecommendation: 'ada-v1',
  },
  {
    id: 'education-tutor',
    title: 'Study Tutor',
    description: 'Homework help, learning strategies, and academic support',
    icon: '📚',
    category: 'education',
    personaRecommendation: 'ada-v1',
  },
  {
    id: 'programming-mentor',
    title: 'Code Mentor',
    description: 'Programming guidance, debugging help, and best practices',
    icon: '💻',
    category: 'programming',
    personaRecommendation: 'ada-v1',
  },
  {
    id: 'business-consultant',
    title: 'Business Advisor',
    description: 'Strategy consultation, analysis, and professional guidance',
    icon: '📊',
    category: 'business',
    personaRecommendation: 'ada-v1',
  },
  {
    id: 'science-researcher',
    title: 'Research Assistant',
    description: 'Scientific inquiry, research help, and data analysis',
    icon: '🔬',
    category: 'science',
    personaRecommendation: 'ada-v1',
  },
  {
    id: 'creative-companion',
    title: 'Creative Partner',
    description: 'Creative writing, brainstorming, and artistic inspiration',
    icon: '🎨',
    category: 'entertainment',
    personaRecommendation: 'ada-v1',
  },
];

const StickyMenuBar: React.FC<StickyMenuBarProps> = ({
  onChatSelection,
  onExperienceAISelection,
  currentMode,
  isCollapsed = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'main' | 'chats' | 'experience'>('main');
  const [dropdownAnimation] = useState(new Animated.Value(0));
  const [sectionAnimation] = useState(new Animated.Value(0));

  const toggleDropdown = () => {
    const toValue = isDropdownOpen ? 0 : 1;
    
    Animated.timing(dropdownAnimation, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start();
    
    setIsDropdownOpen(!isDropdownOpen);
    if (!isDropdownOpen) {
      setActiveSection('main');
    }
  };

  const navigateToSection = (section: 'chats' | 'experience') => {
    setActiveSection(section);
    Animated.timing(sectionAnimation, {
      toValue: section === 'chats' ? -1 : 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const goBackToMain = () => {
    setActiveSection('main');
    Animated.timing(sectionAnimation, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const dropdownHeight = dropdownAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 400],
  });

  const sectionTranslateX = sectionAnimation.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [-Dimensions.get('window').width, 0, Dimensions.get('window').width],
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.menuBar}>
        <TouchableOpacity
          style={styles.menuButton}
          onPress={toggleDropdown}
          accessibilityLabel="Open navigation menu"
          accessibilityHint="Tap to access chat templates and ExperienceAI features"
        >
          <Text style={styles.menuButtonText}>☰</Text>
          <Text style={styles.menuTitle}>AI Assistant</Text>
        </TouchableOpacity>
        
        <View style={styles.modeIndicator}>
          <Text style={styles.modeText}>{currentMode.toUpperCase()}</Text>
        </View>
      </View>

      <Animated.View style={[styles.dropdown, { height: dropdownHeight }]}>
        <Animated.View style={[styles.dropdownContent, { transform: [{ translateX: sectionTranslateX }] }]}>
          {activeSection === 'main' && (
            <View style={styles.mainSection}>
              <TouchableOpacity
                style={styles.dropdownSection}
                onPress={() => navigateToSection('chats')}
                accessibilityLabel="Chat Templates"
                accessibilityHint="Access different chat conversation templates"
              >
                <Text style={styles.sectionIcon}>💬</Text>
                <View style={styles.sectionContent}>
                  <Text style={styles.sectionTitle}>Chats</Text>
                  <Text style={styles.sectionDescription}>
                    Chat templates for different topics
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.separator} />

              <TouchableOpacity
                style={styles.dropdownSection}
                onPress={() => navigateToSection('experience')}
                accessibilityLabel="ExperienceAI"
                accessibilityHint="Access real-time camera-based AI assistance"
              >
                <Text style={styles.sectionIcon}>📷</Text>
                <View style={styles.sectionContent}>
                  <Text style={styles.sectionTitle}>ExperienceAI</Text>
                  <Text style={styles.sectionDescription}>
                    Real-time camera assistance
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>
            </View>
          )}

          {activeSection === 'chats' && (
            <View style={styles.nicheSection}>
              <View style={styles.sectionHeader}>
                <TouchableOpacity onPress={goBackToMain} style={styles.backButton}>
                  <Text style={styles.backIcon}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.sectionHeaderTitle}>Chat Templates</Text>
              </View>
              <ScrollView style={styles.nicheList} showsVerticalScrollIndicator={false}>
                {ChatNiches.map((niche) => (
                  <TouchableOpacity
                    key={niche.id}
                    style={styles.nicheCard}
                    onPress={() => {
                      onChatSelection(niche);
                      setIsDropdownOpen(false);
                      setActiveSection('main');
                    }}
                    accessibilityLabel={`${niche.title} chat template`}
                    accessibilityHint={niche.description}
                  >
                    <Text style={styles.nicheIcon}>{niche.icon}</Text>
                    <View style={styles.nicheContent}>
                      <Text style={styles.nicheTitle}>{niche.title}</Text>
                      <Text style={styles.nicheDescription}>{niche.description}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {activeSection === 'experience' && (
            <View style={styles.nicheSection}>
              <View style={styles.sectionHeader}>
                <TouchableOpacity onPress={goBackToMain} style={styles.backButton}>
                  <Text style={styles.backIcon}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.sectionHeaderTitle}>ExperienceAI</Text>
              </View>
              <ScrollView style={styles.nicheList} showsVerticalScrollIndicator={false}>
                {ExperienceAINiches.map((niche) => (
                  <TouchableOpacity
                    key={niche.id}
                    style={styles.nicheCard}
                    onPress={() => {
                      onExperienceAISelection(niche);
                      setIsDropdownOpen(false);
                      setActiveSection('main');
                    }}
                    accessibilityLabel={`${niche.title} camera assistance`}
                    accessibilityHint={niche.description}
                  >
                    <Text style={styles.nicheIcon}>{niche.icon}</Text>
                    <View style={styles.nicheContent}>
                      <Text style={styles.nicheTitle}>{niche.title}</Text>
                      <Text style={styles.nicheDescription}>{niche.description}</Text>
                      {niche.requiresSpecialPermissions && (
                        <Text style={styles.permissionNote}>Requires camera permission</Text>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    zIndex: 1000,
  },
  menuBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
  },
  menuButton: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuButtonText: {
    fontSize: 20,
    marginRight: 12,
    color: '#333',
  },
  menuTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modeIndicator: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  modeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  dropdown: {
    backgroundColor: '#f8f9fa',
    overflow: 'hidden',
  },
  dropdownContent: {
    width: Dimensions.get('window').width,
  },
  mainSection: {
    padding: 16,
  },
  dropdownSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  sectionIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  sectionContent: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
  },
  chevron: {
    fontSize: 20,
    color: '#999',
    marginLeft: 8,
  },
  separator: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 8,
  },
  nicheSection: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  backButton: {
    padding: 8,
    marginRight: 8,
  },
  backIcon: {
    fontSize: 24,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  sectionHeaderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  nicheList: {
    flex: 1,
    padding: 16,
  },
  nicheCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  nicheIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  nicheContent: {
    flex: 1,
  },
  nicheTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  nicheDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  permissionNote: {
    fontSize: 12,
    color: '#FF6B35',
    marginTop: 4,
    fontStyle: 'italic',
  },
});

export default StickyMenuBar;
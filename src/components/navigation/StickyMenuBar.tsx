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
  currentMode: 'chat' | 'experience' | 'collaboration' | 'personas' | 'privacy';
  isCollapsed?: boolean;
  onModeChange?: (mode: 'chat' | 'experience' | 'collaboration' | 'personas' | 'privacy') => void;
  activePersona?: any; // AIPersona type
  onPersonaLibraryOpen?: () => void;
  onCollaborationOpen?: () => void;
  onPrivacyOpen?: () => void;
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
  onModeChange,
  activePersona,
  onPersonaLibraryOpen,
  onCollaborationOpen,
  onPrivacyOpen,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<'main' | 'chats' | 'experience' | 'collaboration' | 'personas' | 'privacy'>('main');
  const [dropdownAnimation] = useState(new Animated.Value(0));
  const [sectionAnimation] = useState(new Animated.Value(0));
  const [collapseAnimation] = useState(new Animated.Value(isCollapsed ? 0 : 1));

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

  const navigateToSection = (section: 'chats' | 'experience' | 'collaboration' | 'personas' | 'privacy') => {
    setActiveSection(section);
    let translateValue = 0;
    if (section === 'chats') translateValue = -1;
    else if (section === 'experience') translateValue = 1;
    else if (section === 'collaboration') translateValue = 2;
    else if (section === 'personas') translateValue = 3;
    else if (section === 'privacy') translateValue = 4;
    
    Animated.timing(sectionAnimation, {
      toValue: translateValue,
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
    outputRange: [0, 450], // Increased height to accommodate 5 sections
  });

  const sectionTranslateX = sectionAnimation.interpolate({
    inputRange: [-1, 0, 1, 2, 3, 4],
    outputRange: [
      -Dimensions.get('window').width, 
      0, 
      Dimensions.get('window').width, 
      Dimensions.get('window').width * 2,
      Dimensions.get('window').width * 3,
      Dimensions.get('window').width * 4
    ],
  });

  const menuBarHeight = collapseAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 56],
  });

  // Handle collapse state changes
  useEffect(() => {
    Animated.timing(collapseAnimation, {
      toValue: isCollapsed ? 0 : 1,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isCollapsed]);

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View style={[styles.menuBar, { height: menuBarHeight }]}>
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
      </Animated.View>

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
                    6 chat templates for different topics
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
                    Real-time camera features
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.separator} />

              <TouchableOpacity
                style={styles.dropdownSection}
                onPress={() => navigateToSection('collaboration')}
                accessibilityLabel="Collaboration Hub"
                accessibilityHint="Share content and collaborate with others"
              >
                <Text style={styles.sectionIcon}>🤝</Text>
                <View style={styles.sectionContent}>
                  <Text style={styles.sectionTitle}>Collaboration</Text>
                  <Text style={styles.sectionDescription}>
                    Share content and work together
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.separator} />

              <TouchableOpacity
                style={styles.dropdownSection}
                onPress={() => navigateToSection('personas')}
                accessibilityLabel="Persona Library"
                accessibilityHint="Manage and customize AI personas"
              >
                <Text style={styles.sectionIcon}>🎭</Text>
                <View style={styles.sectionContent}>
                  <Text style={styles.sectionTitle}>Personas</Text>
                  <Text style={styles.sectionDescription}>
                    Manage AI personalities
                  </Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </TouchableOpacity>

              <View style={styles.separator} />

              <TouchableOpacity
                style={styles.dropdownSection}
                onPress={() => navigateToSection('privacy')}
                accessibilityLabel="Privacy Controls"
                accessibilityHint="Manage privacy settings and data controls"
              >
                <Text style={styles.sectionIcon}>🔒</Text>
                <View style={styles.sectionContent}>
                  <Text style={styles.sectionTitle}>Privacy</Text>
                  <Text style={styles.sectionDescription}>
                    Security and privacy settings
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

          {activeSection === 'collaboration' && (
            <View style={styles.nicheSection}>
              <View style={styles.sectionHeader}>
                <TouchableOpacity onPress={goBackToMain} style={styles.backButton}>
                  <Text style={styles.backIcon}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.sectionHeaderTitle}>Collaboration Hub</Text>
              </View>
              <ScrollView style={styles.nicheList} showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onCollaborationOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Open Collaboration Hub"
                  accessibilityHint="Access sharing and collaboration features"
                >
                  <Text style={styles.nicheIcon}>🤝</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Content Sharing Hub</Text>
                    <Text style={styles.nicheDescription}>
                      Share content via QR codes, P2P, and cloud services
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onCollaborationOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Teacher-Student Tools"
                  accessibilityHint="Educational collaboration features"
                >
                  <Text style={styles.nicheIcon}>👩‍🏫</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Teacher-Student Tools</Text>
                    <Text style={styles.nicheDescription}>
                      Classroom management and educational collaboration
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onCollaborationOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Peer Media Sharing"
                  accessibilityHint="Direct device-to-device sharing"
                >
                  <Text style={styles.nicheIcon}>📱</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Peer Media Sharing</Text>
                    <Text style={styles.nicheDescription}>
                      Direct device-to-device file and media sharing
                    </Text>
                  </View>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}

          {activeSection === 'personas' && (
            <View style={styles.nicheSection}>
              <View style={styles.sectionHeader}>
                <TouchableOpacity onPress={goBackToMain} style={styles.backButton}>
                  <Text style={styles.backIcon}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.sectionHeaderTitle}>Persona Library</Text>
              </View>
              <ScrollView style={styles.nicheList} showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onPersonaLibraryOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Open Persona Library"
                  accessibilityHint="Browse and manage AI personas"
                >
                  <Text style={styles.nicheIcon}>🎭</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Browse Personas</Text>
                    <Text style={styles.nicheDescription}>
                      View and select from available AI personalities
                    </Text>
                    {activePersona && (
                      <Text style={styles.activePersonaNote}>
                        Active: {activePersona.name}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onPersonaLibraryOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Create Custom Persona"
                  accessibilityHint="Design your own AI personality"
                >
                  <Text style={styles.nicheIcon}>✨</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Create Custom Persona</Text>
                    <Text style={styles.nicheDescription}>
                      Design and customize your own AI personality
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onPersonaLibraryOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Persona Analytics"
                  accessibilityHint="View persona usage statistics"
                >
                  <Text style={styles.nicheIcon}>📊</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Persona Analytics</Text>
                    <Text style={styles.nicheDescription}>
                      View usage statistics and performance metrics
                    </Text>
                  </View>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}

          {activeSection === 'privacy' && (
            <View style={styles.nicheSection}>
              <View style={styles.sectionHeader}>
                <TouchableOpacity onPress={goBackToMain} style={styles.backButton}>
                  <Text style={styles.backIcon}>‹</Text>
                </TouchableOpacity>
                <Text style={styles.sectionHeaderTitle}>Privacy Controls</Text>
              </View>
              <ScrollView style={styles.nicheList} showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onPrivacyOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Data Privacy Settings"
                  accessibilityHint="Manage how your data is handled"
                >
                  <Text style={styles.nicheIcon}>🔒</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Data Privacy Settings</Text>
                    <Text style={styles.nicheDescription}>
                      Control data collection and storage preferences
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onPrivacyOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Sharing Permissions"
                  accessibilityHint="Manage collaboration and sharing permissions"
                >
                  <Text style={styles.nicheIcon}>🔐</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Sharing Permissions</Text>
                    <Text style={styles.nicheDescription}>
                      Control what content can be shared and with whom
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.nicheCard}
                  onPress={() => {
                    onPrivacyOpen?.();
                    setIsDropdownOpen(false);
                    setActiveSection('main');
                  }}
                  accessibilityLabel="Security Audit"
                  accessibilityHint="Review security settings and activity"
                >
                  <Text style={styles.nicheIcon}>🛡️</Text>
                  <View style={styles.nicheContent}>
                    <Text style={styles.nicheTitle}>Security Audit</Text>
                    <Text style={styles.nicheDescription}>
                      Review security settings and recent activity
                    </Text>
                  </View>
                </TouchableOpacity>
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
  activePersonaNote: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 4,
    fontWeight: '500',
  },
});

export default StickyMenuBar;
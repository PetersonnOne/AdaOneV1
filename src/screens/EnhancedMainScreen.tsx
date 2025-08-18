import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import StickyMenuBar from '../components/navigation/StickyMenuBar';
import TabBasedHomeScreen from '../components/home/TabBasedHomeScreen';
import { ChatScreen } from './ChatScreen';
import ExperienceAIScreen from './camera/ExperienceAIScreen';
import PersonaLibrary from '../components/personas/PersonaLibrary';
import { ContentSharingHub } from '../components/collaboration/ContentSharingHub';
import { PrivacyControls } from '../components/PrivacyControls';
import { ExperienceAINiche } from '../types/ExperienceAI';
import { AIPersona } from '../types/Persona';
import { PersonaManager } from '../services/PersonaManager';
import { useCollaborationOptimization } from '../hooks/useCollaborationOptimization';
import { usePrivacyControls } from '../hooks/usePrivacyControls';
import { useCameraOptimization } from '../hooks/useCameraOptimization';

interface ChatNiche {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'healthcare' | 'education' | 'programming' | 'business' | 'science' | 'entertainment';
  personaRecommendation?: string;
}

type CurrentMode = 'home' | 'chat' | 'experience' | 'collaboration' | 'personas' | 'privacy';

const EnhancedMainScreen: React.FC = () => {
  const [currentMode, setCurrentMode] = useState<CurrentMode>('home');
  const [selectedNiche, setSelectedNiche] = useState<ExperienceAINiche | ChatNiche | null>(null);
  const [activePersona, setActivePersona] = useState<AIPersona | null>(null);
  const [showExperienceAI, setShowExperienceAI] = useState(false);
  const [showPersonaLibrary, setShowPersonaLibrary] = useState(false);
  const [currentUserId] = useState('user-main'); // In real app, this would come from auth

  // Initialize optimization hooks
  const collaborationOptimization = useCollaborationOptimization();
  const privacyControls = usePrivacyControls(currentUserId);
  const cameraOptimization = useCameraOptimization();

  // Initialize services and load active persona
  useEffect(() => {
    initializeServices();
  }, []);

  const initializeServices = async () => {
    try {
      const personaManager = PersonaManager.getInstance();
      const currentPersona = await personaManager.getActivePersona();
      setActivePersona(currentPersona);
    } catch (error) {
      console.error('Failed to initialize services:', error);
    }
  };

  const handleChatSelection = (niche: ChatNiche) => {
    setSelectedNiche(niche);
    setCurrentMode('chat');
    setShowExperienceAI(false);
    console.log('Selected chat niche:', niche);
  };

  const handleExperienceAISelection = (niche: ExperienceAINiche) => {
    setSelectedNiche(niche);
    setCurrentMode('experience');
    setShowExperienceAI(true);
  };

  const handlePersonaSelect = async (persona: AIPersona) => {
    try {
      const personaManager = PersonaManager.getInstance();
      await personaManager.setActivePersona(persona.id);
      setActivePersona(persona);
      setShowPersonaLibrary(false);
      
      // Track persona usage
      await personaManager.trackPersonaUsage(persona.id, 'persona_selection');
      console.log('Selected persona:', persona);
    } catch (error) {
      console.error('Failed to set active persona:', error);
    }
  };

  const handleModeSwitch = (mode: CurrentMode) => {
    setCurrentMode(mode);
    if (mode !== 'experience') {
      setShowExperienceAI(false);
    }
    if (mode !== 'personas') {
      setShowPersonaLibrary(false);
    }
  };

  const renderCurrentScreen = () => {
    switch (currentMode) {
      case 'home':
        return (
          <TabBasedHomeScreen
            onChatSelection={handleChatSelection}
            onExperienceAISelection={handleExperienceAISelection}
            onPersonaLibraryOpen={() => {
              setShowPersonaLibrary(true);
              setCurrentMode('personas');
            }}
            onCollaborationOpen={() => handleModeSwitch('collaboration')}
            onPrivacyOpen={() => handleModeSwitch('privacy')}
            activePersona={activePersona}
          />
        );
      
      case 'chat':
        return (
          <ChatScreen 
            selectedNiche={selectedNiche as ChatNiche}
            activePersona={activePersona}
          />
        );
      
      case 'personas':
        return (
          <PersonaLibrary
            onPersonaSelect={handlePersonaSelect}
            activePersonaId={activePersona?.id}
          />
        );
      
      case 'collaboration':
        return (
          <ContentSharingHub
            activeTab="share"
            onTabChange={(tab) => console.log('Tab changed:', tab)}
            sharingMethods={[
              {
                id: 'qr',
                name: 'QR Code',
                icon: 'qr-code',
                description: 'Share via QR code',
                isAvailable: true,
                requiresPermissions: [],
                supportedContentTypes: ['text', 'image', 'document']
              },
              {
                id: 'p2p',
                name: 'Peer-to-Peer',
                icon: 'wifi',
                description: 'Direct device sharing',
                isAvailable: collaborationOptimization.isOptimized,
                requiresPermissions: ['wifi'],
                supportedContentTypes: ['text', 'image', 'video', 'document']
              }
            ]}
            activeSessions={[]}
            connectedDevices={[]}
            sharingStats={{
              totalShares: collaborationOptimization.metrics.activeConnections,
              successRate: collaborationOptimization.metrics.transferSuccess,
              averageSpeed: collaborationOptimization.metrics.throughput,
              totalData: 0
            }}
          />
        );
      
      case 'privacy':
        return <PrivacyControls userId={currentUserId} />;
      
      default:
        return (
          <TabBasedHomeScreen
            onChatSelection={handleChatSelection}
            onExperienceAISelection={handleExperienceAISelection}
            onPersonaLibraryOpen={() => {
              setShowPersonaLibrary(true);
              setCurrentMode('personas');
            }}
            onCollaborationOpen={() => handleModeSwitch('collaboration')}
            onPrivacyOpen={() => handleModeSwitch('privacy')}
            activePersona={activePersona}
          />
        );
    }
  };

  const renderHeader = () => {
    if (currentMode === 'home') {
      return null; // TabBasedHomeScreen has its own header
    }

    return (
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentMode('home')}
          accessibilityLabel="Back to home"
        >
          <Text style={styles.backIcon}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {currentMode === 'chat' && selectedNiche ? selectedNiche.title : 
           currentMode === 'personas' ? 'Persona Library' :
           currentMode === 'collaboration' ? 'Collaboration Hub' :
           currentMode === 'privacy' ? 'Privacy Controls' :
           'ADA One'}
        </Text>
        <View style={styles.headerSpacer} />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {renderHeader()}
      
      <View style={styles.content}>
        {renderCurrentScreen()}
      </View>

      {/* ExperienceAI Modal */}
      {showExperienceAI && selectedNiche && 'analysisTypes' in selectedNiche && (
        <ExperienceAIScreen
          niche={selectedNiche as ExperienceAINiche}
          persona={activePersona}
          onClose={() => {
            setShowExperienceAI(false);
            setCurrentMode('chat');
          }}
          cameraOptimization={cameraOptimization}
          collaborationOptimization={collaborationOptimization}
        />
      )}

      {/* Performance indicators */}
      {__DEV__ && (
        <View style={styles.debugInfo}>
          {/* Debug info would show optimization status */}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  headerSpacer: {
    width: 40, // Same width as back button for centering
  },
  content: {
    flex: 1,
  },
  debugInfo: {
    position: 'absolute',
    top: 100,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 8,
    borderRadius: 4,
    zIndex: 1000,
  },
});

export default EnhancedMainScreen;
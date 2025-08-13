import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExperienceAINiche, ExperienceAINiches } from '../../types/ExperienceAI';
import { AIPersona } from '../../types/Persona';
import PersonaManager from '../../services/PersonaManager';
import { useCollaborationOptimization } from '../../hooks/useCollaborationOptimization';
import { usePrivacyControls } from '../../hooks/usePrivacyControls';
import { useCameraOptimization } from '../../hooks/useCameraOptimization';
import GemmaNative from '../../native/GemmaNative';
import { gemmaInitializer } from '../../utils/gemmaInitializer';
import GemmaModule, { GemmaModuleHelper } from '../../native/GemmaModule';

interface ChatNiche {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'healthcare' | 'education' | 'programming' | 'business' | 'science' | 'entertainment';
  personaRecommendation?: string;
}

interface TabBasedHomeScreenProps {
  onChatSelection: (niche: ChatNiche) => void;
  onExperienceAISelection: (niche: ExperienceAINiche) => void;
  onPersonaLibraryOpen: () => void;
  onCollaborationOpen: () => void;
  onPrivacyOpen: () => void;
  activePersona?: AIPersona | null;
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

// Collaboration tools data
const CollaborationTools = [
  {
    id: 'content-sharing',
    title: 'Content Sharing Hub',
    description: 'Share content via QR codes, P2P, and cloud services',
    icon: '🤝',
  },
  {
    id: 'teacher-student',
    title: 'Teacher-Student Tools',
    description: 'Classroom management and educational collaboration',
    icon: '👩‍🏫',
  },
  {
    id: 'peer-sharing',
    title: 'Peer Media Sharing',
    description: 'Direct device-to-device file and media sharing',
    icon: '📱',
  },
];

// More section items
const MoreItems = [
  {
    id: 'personas',
    title: 'Persona Library',
    description: 'Manage and customize AI personalities',
    icon: '🎭',
    type: 'personas' as const,
  },
  {
    id: 'privacy',
    title: 'Privacy Controls',
    description: 'Security and privacy settings',
    icon: '🔒',
    type: 'privacy' as const,
  },
  {
    id: 'test-mode',
    title: 'Test Mode',
    description: 'Run integration tests and sample flows',
    icon: '🧪',
    type: 'test' as const,
  },
];

type TabType = 'chats' | 'experience' | 'collaboration' | 'more';

const TabBasedHomeScreen: React.FC<TabBasedHomeScreenProps> = ({
  onChatSelection,
  onExperienceAISelection,
  onPersonaLibraryOpen,
  onCollaborationOpen,
  onPrivacyOpen,
  activePersona,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('chats');
  const [currentUserId] = useState('user-main');
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [isAudioCapturing, setIsAudioCapturing] = useState(false);
  const [isTestMode, setIsTestMode] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);

  // Initialize optimization hooks
  const collaborationOptimization = useCollaborationOptimization();
  const privacyControls = usePrivacyControls(currentUserId);
  const cameraOptimization = useCameraOptimization();

  // Check model status on component mount
  useEffect(() => {
    checkModelStatus();
  }, []);

  const checkModelStatus = async () => {
    try {
      const status = gemmaInitializer.getStatus();
      setIsModelLoaded(status.isModelLoaded);
    } catch (error) {
      console.error('Failed to check model status:', error);
    }
  };

  // Load Gemma 3n model
  const handleLoadModel = async () => {
    if (isModelLoaded) {
      Alert.alert('Model Status', 'Gemma 3n model is already loaded and ready!');
      return;
    }

    setIsLoadingModel(true);
    try {
      console.log('🚀 Loading Gemma 3n model...');
      
      const result = await gemmaInitializer.initialize({
        activateAda: true,
        performanceMode: 'balanced'
      });

      if (result.success) {
        setIsModelLoaded(true);
        Alert.alert(
          'Model Loaded Successfully!',
          `Gemma 3n model loaded in ${result.loadTimeMs}ms. Ada persona is ready for conversations.`,
          [{ text: 'Great!', style: 'default' }]
        );
      } else {
        throw new Error(result.message);
      }
    } catch (error) {
      console.error('❌ Failed to load model:', error);
      Alert.alert(
        'Model Loading Failed',
        'Failed to load the Gemma 3n model. Please try again.',
        [
          { text: 'Retry', onPress: handleLoadModel },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } finally {
      setIsLoadingModel(false);
    }
  };

  // Start audio capture
  const handleStartAudioCapture = async () => {
    if (!isModelLoaded) {
      Alert.alert('Model Required', 'Please load the Gemma 3n model first before starting audio capture.');
      return;
    }

    try {
      if (isAudioCapturing) {
        // Stop audio capture
        await GemmaNative.stopAudioStream();
        setIsAudioCapturing(false);
        Alert.alert('Audio Capture Stopped', 'Audio capture has been stopped.');
      } else {
        // Start audio capture
        await GemmaNative.startAudioStream({
          sampleRate: 16000,
          channels: 1,
          bufferSizeMs: 100,
          enableVAD: true,
          noiseReduction: true
        });
        setIsAudioCapturing(true);
        Alert.alert('Audio Capture Started', 'Audio capture is now active. Speak to interact with Ada!');
      }
    } catch (error) {
      console.error('Audio capture error:', error);
      Alert.alert('Audio Error', 'Failed to start/stop audio capture. Please check microphone permissions.');
    }
  };

  // Open camera for ExperienceAI
  const handleOpenCamera = () => {
    if (!isModelLoaded) {
      Alert.alert('Model Required', 'Please load the Gemma 3n model first before using camera features.');
      return;
    }

    // Switch to ExperienceAI tab and trigger camera
    setActiveTab('experience');
    // Trigger camera opening after a short delay to allow tab switch
    setTimeout(() => {
      const cameraExperienceAI = ExperienceAINiches.find(niche => 
        niche.id === 'healthcare-visual' || niche.id === 'education-camera'
      );
      if (cameraExperienceAI) {
        onExperienceAISelection(cameraExperienceAI);
      }
    }, 300);
  };

  // Open chat interface
  const handleOpenChat = () => {
    if (!isModelLoaded) {
      Alert.alert('Model Required', 'Please load the Gemma 3n model first before starting a chat.');
      return;
    }

    // Switch to chats tab and select a default chat
    setActiveTab('chats');
    // Trigger default chat selection
    setTimeout(() => {
      const defaultChat = ChatNiches[0]; // Healthcare Advisor as default
      onChatSelection(defaultChat);
    }, 300);
  };

  const handleMoreItemPress = (item: typeof MoreItems[0]) => {
    if (item.type === 'personas') {
      onPersonaLibraryOpen();
    } else if (item.type === 'privacy') {
      onPrivacyOpen();
    } else if (item.type === 'test') {
      setIsTestMode(!isTestMode);
      if (!isTestMode) {
        runTestMode();
      } else {
        clearTestResults();
      }
    }
  };

  // Test Mode Functions
  const runTestMode = async () => {
    setTestResults([]);
    const results: string[] = [];
    
    try {
      results.push('🧪 Starting Test Mode...');
      setTestResults([...results]);

      // Test 1: Model Load
      results.push('📥 Testing model load...');
      setTestResults([...results]);
      
      const modelResult = await GemmaModule.loadModel('models/gemma-3n-e2b-it-int4.task', {
        modelId: 'gemma-3n-test',
        useAsset: true,
        performanceMode: {
          useGPU: true,
          cpuThreads: 2,
          memoryOptimization: true
        }
      });
      
      results.push(`✅ Model loaded: ${modelResult.message} (${modelResult.loadTimeMs}ms)`);
      setTestResults([...results]);

      // Test 2: Text Inference with Streaming
      results.push('💬 Testing text inference with streaming...');
      setTestResults([...results]);

      // Set up streaming listener
      const streamTokens: string[] = [];
      const tokenSubscription = GemmaModuleHelper.addEventListener('GemmaStreamToken', (event) => {
        streamTokens.push(event.token);
        results[results.length - 1] = `💬 Streaming tokens: ${streamTokens.join(' ')}`;
        setTestResults([...results]);
      });

      const textResult = await GemmaModule.inferText({
        text: 'Hello Ada, can you tell me about artificial intelligence?',
        persona: 'Ada',
        stream: true,
        maxTokens: 50,
        temperature: 0.7
      });

      tokenSubscription.remove();
      results.push(`✅ Text inference completed: "${textResult.text.substring(0, 50)}..." (${textResult.responseTimeMs}ms)`);
      setTestResults([...results]);

      // Test 3: Image Inference
      results.push('🖼️ Testing image inference...');
      setTestResults([...results]);

      // Create a sample base64 image (1x1 pixel red image)
      const sampleImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      const imageResult = await GemmaModule.inferImage({
        base64: sampleImageBase64,
        textPrompt: 'What do you see in this image?',
        persona: 'Ada'
      });

      results.push(`✅ Image inference completed: "${imageResult.text.substring(0, 50)}..." (${imageResult.responseTimeMs}ms)`);
      setTestResults([...results]);

      // Test 4: Audio Stream Simulation
      results.push('🎤 Testing audio stream...');
      setTestResults([...results]);

      // Start audio stream
      const audioResult = await GemmaModule.startAudioStream(16000);
      results.push(`✅ Audio stream started: ${audioResult.message}`);
      setTestResults([...results]);

      // Simulate pushing audio frames
      results.push('🔊 Pushing synthetic PCM frames...');
      setTestResults([...results]);

      // Push a few synthetic frames (simulate 100ms of audio)
      for (let i = 0; i < 5; i++) {
        if (GemmaModule.pushAudioFrame) {
          await GemmaModule.pushAudioFrame({
            frameData: new Array(160).fill(0), // 160 samples for 10ms at 16kHz
            timestamp: Date.now() + i * 10
          });
        }
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      // Stop audio stream
      await GemmaModule.stopAudioStream();
      results.push('✅ Audio stream stopped and synthetic transcript generated');
      setTestResults([...results]);

      // Test 5: Multimodal Inference
      results.push('🔄 Testing multimodal inference...');
      setTestResults([...results]);

      const multimodalResult = await GemmaModule.inferMultimodal({
        text: 'Analyze this image and provide guidance',
        image: {
          base64: sampleImageBase64
        },
        persona: 'Ada',
        analysisTypes: ['ocr', 'object_detection'],
        overlayMode: true,
        tutorialMode: true
      });

      results.push(`✅ Multimodal inference completed: "${multimodalResult.text.substring(0, 50)}..." (${multimodalResult.responseTimeMs}ms)`);
      setTestResults([...results]);

      // Test 6: Performance Metrics
      results.push('📊 Getting performance metrics...');
      setTestResults([...results]);

      const metrics = await GemmaModule.getPerformanceMetrics();
      results.push(`✅ Performance: ${metrics.frameProcessingTimeMs}ms/frame, ${metrics.memoryUsageMB}MB memory, ${metrics.batteryImpactLevel} battery impact`);
      setTestResults([...results]);

      results.push('🎉 All tests completed successfully!');
      setTestResults([...results]);

    } catch (error) {
      results.push(`❌ Test failed: ${error}`);
      setTestResults([...results]);
      console.error('Test mode error:', error);
    }
  };

  const clearTestResults = () => {
    setTestResults([]);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'chats':
        return (
          <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Chat Templates</Text>
            <Text style={styles.sectionSubtitle}>Choose a specialized AI assistant for your needs</Text>
            <View style={styles.cardGrid}>
              {ChatNiches.map((niche) => (
                <TouchableOpacity
                  key={niche.id}
                  style={styles.card}
                  onPress={() => onChatSelection(niche)}
                  accessibilityLabel={`${niche.title} chat template`}
                  accessibilityHint={niche.description}
                >
                  <Text style={styles.cardIcon}>{niche.icon}</Text>
                  <Text style={styles.cardTitle}>{niche.title}</Text>
                  <Text style={styles.cardDescription}>{niche.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        );

      case 'experience':
        return (
          <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>ExperienceAI</Text>
            <Text style={styles.sectionSubtitle}>Real-time camera-based AI assistance</Text>
            <View style={styles.cardGrid}>
              {ExperienceAINiches.map((niche) => (
                <TouchableOpacity
                  key={niche.id}
                  style={styles.card}
                  onPress={() => onExperienceAISelection(niche)}
                  accessibilityLabel={`${niche.title} camera assistance`}
                  accessibilityHint={niche.description}
                >
                  <Text style={styles.cardIcon}>{niche.icon}</Text>
                  <Text style={styles.cardTitle}>{niche.title}</Text>
                  <Text style={styles.cardDescription}>{niche.description}</Text>
                  {niche.requiresSpecialPermissions && (
                    <Text style={styles.permissionNote}>Requires camera permission</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        );

      case 'collaboration':
        return (
          <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>Collaboration Tools</Text>
            <Text style={styles.sectionSubtitle}>Share content and work together</Text>
            <View style={styles.cardGrid}>
              {CollaborationTools.map((tool) => (
                <TouchableOpacity
                  key={tool.id}
                  style={styles.card}
                  onPress={onCollaborationOpen}
                  accessibilityLabel={tool.title}
                  accessibilityHint={tool.description}
                >
                  <Text style={styles.cardIcon}>{tool.icon}</Text>
                  <Text style={styles.cardTitle}>{tool.title}</Text>
                  <Text style={styles.cardDescription}>{tool.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        );

      case 'more':
        return (
          <ScrollView style={styles.tabContent} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionTitle}>More Options</Text>
            <Text style={styles.sectionSubtitle}>Additional features and settings</Text>
            <View style={styles.cardGrid}>
              {MoreItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.card,
                    item.type === 'test' && isTestMode && styles.activeTestCard
                  ]}
                  onPress={() => handleMoreItemPress(item)}
                  accessibilityLabel={item.title}
                  accessibilityHint={item.description}
                >
                  <Text style={styles.cardIcon}>{item.icon}</Text>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardDescription}>{item.description}</Text>
                  {item.type === 'personas' && activePersona && (
                    <Text style={styles.activePersonaNote}>
                      Active: {activePersona.name}
                    </Text>
                  )}
                  {item.type === 'test' && isTestMode && (
                    <Text style={styles.testModeNote}>
                      Running Tests...
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            
            {/* Test Results Display */}
            {isTestMode && testResults.length > 0 && (
              <View style={styles.testResultsContainer}>
                <Text style={styles.testResultsTitle}>Test Results</Text>
                <ScrollView style={styles.testResultsScroll} nestedScrollEnabled>
                  {testResults.map((result, index) => (
                    <Text key={index} style={styles.testResultText}>
                      {result}
                    </Text>
                  ))}
                </ScrollView>
                <TouchableOpacity
                  style={styles.clearTestButton}
                  onPress={clearTestResults}
                >
                  <Text style={styles.clearTestButtonText}>Clear Results</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ADA One</Text>
        <Text style={styles.headerSubtitle}>Enhanced AI Platform</Text>
        
        {/* Model Status Indicator */}
        <View style={styles.statusContainer}>
          <View style={[styles.statusIndicator, isModelLoaded ? styles.statusLoaded : styles.statusNotLoaded]}>
            <Text style={styles.statusText}>
              {isModelLoaded ? '✅ Gemma 3n Ready' : '⚠️ Model Not Loaded'}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.actionButtonsContainer}>
        <TouchableOpacity
          style={[styles.actionButton, isLoadingModel && styles.disabledButton]}
          onPress={handleLoadModel}
          disabled={isLoadingModel}
          accessibilityLabel="Load Gemma 3n Model"
        >
          {isLoadingModel ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.actionButtonIcon}>🤖</Text>
          )}
          <Text style={styles.actionButtonText}>
            {isModelLoaded ? 'Model Ready' : 'Load Model'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, !isModelLoaded && styles.disabledButton]}
          onPress={handleOpenChat}
          disabled={!isModelLoaded}
          accessibilityLabel="Open Chat with Ada"
        >
          <Text style={styles.actionButtonIcon}>💬</Text>
          <Text style={styles.actionButtonText}>Open Chat</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, !isModelLoaded && styles.disabledButton]}
          onPress={handleOpenCamera}
          disabled={!isModelLoaded}
          accessibilityLabel="Open Camera AI"
        >
          <Text style={styles.actionButtonIcon}>📷</Text>
          <Text style={styles.actionButtonText}>Open Camera</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, !isModelLoaded && styles.disabledButton]}
          onPress={handleStartAudioCapture}
          disabled={!isModelLoaded}
          accessibilityLabel={isAudioCapturing ? "Stop Audio Capture" : "Start Audio Capture"}
        >
          <Text style={styles.actionButtonIcon}>
            {isAudioCapturing ? '🔴' : '🎤'}
          </Text>
          <Text style={styles.actionButtonText}>
            {isAudioCapturing ? 'Stop Audio' : 'Start Audio'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'chats' && styles.activeTab]}
          onPress={() => setActiveTab('chats')}
          accessibilityLabel="Chats tab"
          accessibilityState={{ selected: activeTab === 'chats' }}
        >
          <Text style={styles.tabIcon}>💬</Text>
          <Text style={[styles.tabText, activeTab === 'chats' && styles.activeTabText]}>
            Chats
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'experience' && styles.activeTab]}
          onPress={() => setActiveTab('experience')}
          accessibilityLabel="ExperienceAI tab"
          accessibilityState={{ selected: activeTab === 'experience' }}
        >
          <Text style={styles.tabIcon}>📷</Text>
          <Text style={[styles.tabText, activeTab === 'experience' && styles.activeTabText]}>
            ExperienceAI
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'collaboration' && styles.activeTab]}
          onPress={() => setActiveTab('collaboration')}
          accessibilityLabel="Collaboration tab"
          accessibilityState={{ selected: activeTab === 'collaboration' }}
        >
          <Text style={styles.tabIcon}>🤝</Text>
          <Text style={[styles.tabText, activeTab === 'collaboration' && styles.activeTabText]}>
            Collaboration
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'more' && styles.activeTab]}
          onPress={() => setActiveTab('more')}
          accessibilityLabel="More tab"
          accessibilityState={{ selected: activeTab === 'more' }}
        >
          <Text style={styles.tabIcon}>⚙️</Text>
          <Text style={[styles.tabText, activeTab === 'more' && styles.activeTabText]}>
            More
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <View style={styles.contentContainer}>
        {renderTabContent()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a0b3d',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  statusContainer: {
    marginTop: 12,
    alignItems: 'center',
  },
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  statusLoaded: {
    backgroundColor: '#e8f5e8',
    borderColor: '#4caf50',
  },
  statusNotLoaded: {
    backgroundColor: '#fff3e0',
    borderColor: '#ff9800',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    marginHorizontal: 4,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  disabledButton: {
    backgroundColor: '#ccc',
    opacity: 0.6,
  },
  actionButtonIcon: {
    fontSize: 18,
    marginBottom: 4,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 13,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    paddingHorizontal: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#007AFF',
  },
  tabIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  contentContainer: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    lineHeight: 22,
  },
  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  card: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    alignItems: 'center',
    minHeight: 160,
  },
  cardIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
  },
  permissionNote: {
    fontSize: 11,
    color: '#FF6B35',
    marginTop: 8,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  activePersonaNote: {
    fontSize: 11,
    color: '#007AFF',
    marginTop: 8,
    fontWeight: '500',
    textAlign: 'center',
  },
  activeTestCard: {
    borderColor: '#4CAF50',
    borderWidth: 2,
    backgroundColor: '#f0f8f0',
  },
  testModeNote: {
    fontSize: 11,
    color: '#4CAF50',
    marginTop: 8,
    fontWeight: '500',
    textAlign: 'center',
  },
  testResultsContainer: {
    marginTop: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  testResultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  testResultsScroll: {
    maxHeight: 300,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
  },
  testResultText: {
    fontSize: 12,
    color: '#333',
    marginBottom: 4,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  clearTestButton: {
    marginTop: 12,
    backgroundColor: '#FF6B35',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  clearTestButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default TabBasedHomeScreen;
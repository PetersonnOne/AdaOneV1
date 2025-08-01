import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  ProgressBarAndroid,
  ProgressViewIOS,
  Platform,
} from 'react-native';
import { ExperienceAINiche, TutorialStep, TutorialProgress } from '../../types/ExperienceAI';
import { AIPersona } from '../../types/Persona';
import TutorialService from '../../services/TutorialService';

interface TutorialInterfaceProps {
  niche: ExperienceAINiche;
  persona: AIPersona;
  isVisible: boolean;
  onClose: () => void;
  onTutorialStart: () => void;
}

interface TutorialTemplate {
  id: string;
  name: string;
  description: string;
  niche: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedDuration: number;
  prerequisites: string[];
}

const TutorialInterface: React.FC<TutorialInterfaceProps> = ({
  niche,
  persona,
  isVisible,
  onClose,
  onTutorialStart,
}) => {
  const [tutorialService] = useState(() => TutorialService.getInstance());
  const [availableTutorials, setAvailableTutorials] = useState<TutorialTemplate[]>([]);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [currentStep, setCurrentStep] = useState<TutorialStep | null>(null);
  const [progress, setProgress] = useState<TutorialProgress | null>(null);
  const [showTutorialList, setShowTutorialList] = useState(true);
  const [userSkillLevel, setUserSkillLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');

  useEffect(() => {
    if (isVisible) {
      loadAvailableTutorials();
      checkCurrentSession();
    }
  }, [isVisible, niche]);

  useEffect(() => {
    // Set up session monitoring
    const interval = setInterval(() => {
      if (tutorialService.getCurrentSession()) {
        updateSessionState();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const loadAvailableTutorials = () => {
    const tutorials = tutorialService.getAvailableTutorials(niche);
    setAvailableTutorials(tutorials);
  };

  const checkCurrentSession = () => {
    const session = tutorialService.getCurrentSession();
    if (session) {
      setCurrentSession(session);
      setShowTutorialList(false);
      updateSessionState();
    }
  };

  const updateSessionState = () => {
    const session = tutorialService.getCurrentSession();
    const step = tutorialService.getCurrentStep();
    
    if (session) {
      setCurrentSession(session);
      setCurrentStep(step);
      setProgress(session.progress);
    }
  };

  const handleStartTutorial = async (tutorialId: string) => {
    try {
      const session = await tutorialService.startTutorial(niche, persona, tutorialId);
      setCurrentSession(session);
      setShowTutorialList(false);
      onTutorialStart();
    } catch (error) {
      console.error('Error starting tutorial:', error);
    }
  };

  const handlePauseTutorial = async () => {
    await tutorialService.pauseTutorial();
    updateSessionState();
  };

  const handleResumeTutorial = async () => {
    await tutorialService.resumeTutorial();
    updateSessionState();
  };

  const handleStopTutorial = async () => {
    await tutorialService.stopTutorial();
    setCurrentSession(null);
    setCurrentStep(null);
    setProgress(null);
    setShowTutorialList(true);
  };

  const handleSkillLevelChange = (level: 'beginner' | 'intermediate' | 'advanced') => {
    setUserSkillLevel(level);
    tutorialService.setUserSkillLevel(level);
    loadAvailableTutorials(); // Reload to show appropriate tutorials
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return '#4CAF50';
      case 'intermediate': return '#FF9800';
      case 'advanced': return '#F44336';
      default: return '#666';
    }
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    return `${minutes} min`;
  };

  const renderProgressBar = () => {
    if (!progress) return null;

    const progressValue = progress.totalSteps > 0 ? progress.currentStep / progress.totalSteps : 0;

    if (Platform.OS === 'ios') {
      return (
        <ProgressViewIOS
          style={styles.progressBar}
          progress={progressValue}
          progressTintColor="#007AFF"
          trackTintColor="#E0E0E0"
        />
      );
    } else {
      return (
        <ProgressBarAndroid
          style={styles.progressBar}
          styleAttr="Horizontal"
          progress={progressValue}
          color="#007AFF"
        />
      );
    }
  };

  const renderTutorialList = () => (
    <ScrollView style={styles.tutorialList}>
      <View style={styles.skillLevelSelector}>
        <Text style={styles.skillLevelTitle}>Your Skill Level:</Text>
        <View style={styles.skillLevelButtons}>
          {(['beginner', 'intermediate', 'advanced'] as const).map((level) => (
            <TouchableOpacity
              key={level}
              style={[
                styles.skillLevelButton,
                userSkillLevel === level && styles.activeSkillLevelButton
              ]}
              onPress={() => handleSkillLevelChange(level)}
            >
              <Text style={[
                styles.skillLevelButtonText,
                userSkillLevel === level && styles.activeSkillLevelButtonText
              ]}>
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {availableTutorials.length === 0 ? (
        <View style={styles.noTutorialsContainer}>
          <Text style={styles.noTutorialsText}>
            No tutorials available for {niche.title}
          </Text>
          <Text style={styles.noTutorialsSubtext}>
            Check back later for new tutorials!
          </Text>
        </View>
      ) : (
        availableTutorials.map((tutorial) => (
          <TouchableOpacity
            key={tutorial.id}
            style={styles.tutorialCard}
            onPress={() => handleStartTutorial(tutorial.id)}
          >
            <View style={styles.tutorialHeader}>
              <Text style={styles.tutorialName}>{tutorial.name}</Text>
              <View style={[
                styles.difficultyBadge,
                { backgroundColor: getDifficultyColor(tutorial.difficulty) }
              ]}>
                <Text style={styles.difficultyText}>{tutorial.difficulty}</Text>
              </View>
            </View>
            
            <Text style={styles.tutorialDescription}>{tutorial.description}</Text>
            
            <View style={styles.tutorialMeta}>
              <Text style={styles.tutorialDuration}>
                ⏱️ {formatDuration(tutorial.estimatedDuration)}
              </Text>
              {tutorial.prerequisites.length > 0 && (
                <Text style={styles.tutorialPrereqs}>
                  📋 Prerequisites required
                </Text>
              )}
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );

  const renderActiveTutorial = () => (
    <View style={styles.activeTutorialContainer}>
      <View style={styles.tutorialHeader}>
        <Text style={styles.activeTutorialTitle}>
          {availableTutorials.find(t => t.niche === niche.id)?.name || 'Tutorial'}
        </Text>
        <TouchableOpacity
          style={styles.stopButton}
          onPress={handleStopTutorial}
        >
          <Text style={styles.stopButtonText}>Stop</Text>
        </TouchableOpacity>
      </View>

      {progress && (
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>
            Step {progress.currentStep + 1} of {progress.totalSteps}
          </Text>
          {renderProgressBar()}
          <Text style={styles.progressSubtext}>
            {progress.completedSteps.length} steps completed
          </Text>
        </View>
      )}

      {currentStep && (
        <View style={styles.currentStepContainer}>
          <Text style={styles.stepTitle}>{currentStep.title}</Text>
          <Text style={styles.stepDescription}>{currentStep.description}</Text>
          <Text style={styles.stepAction}>{currentStep.action}</Text>
          
          {currentStep.prerequisites && currentStep.prerequisites.length > 0 && (
            <View style={styles.hintsContainer}>
              <Text style={styles.hintsTitle}>💡 Tips:</Text>
              {currentStep.prerequisites.map((hint, index) => (
                <Text key={index} style={styles.hintText}>• {hint}</Text>
              ))}
            </View>
          )}
        </View>
      )}

      <View style={styles.tutorialControls}>
        {currentSession?.isActive ? (
          <TouchableOpacity
            style={styles.controlButton}
            onPress={handlePauseTutorial}
          >
            <Text style={styles.controlButtonText}>⏸️ Pause</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.controlButton}
            onPress={handleResumeTutorial}
          >
            <Text style={styles.controlButtonText}>▶️ Resume</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {showTutorialList ? 'Choose Tutorial' : 'Tutorial Mode'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        {showTutorialList ? renderTutorialList() : renderActiveTutorial()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  skillLevelSelector: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 16,
    borderRadius: 12,
  },
  skillLevelTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  skillLevelButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  skillLevelButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    marginHorizontal: 4,
    alignItems: 'center',
  },
  activeSkillLevelButton: {
    backgroundColor: '#007AFF',
  },
  skillLevelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  activeSkillLevelButtonText: {
    color: '#fff',
  },
  tutorialList: {
    flex: 1,
    padding: 16,
  },
  noTutorialsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  noTutorialsText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  noTutorialsSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  tutorialCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tutorialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tutorialName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  difficultyText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tutorialDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  tutorialMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tutorialDuration: {
    fontSize: 12,
    color: '#999',
  },
  tutorialPrereqs: {
    fontSize: 12,
    color: '#FF9800',
  },
  activeTutorialContainer: {
    flex: 1,
    padding: 16,
  },
  activeTutorialTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  stopButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  stopButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    marginBottom: 8,
  },
  progressSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  currentStepContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  stepAction: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
    marginBottom: 16,
  },
  hintsContainer: {
    backgroundColor: '#f0f8ff',
    borderRadius: 8,
    padding: 12,
  },
  hintsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  hintText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  tutorialControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 'auto',
    paddingTop: 20,
  },
  controlButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginHorizontal: 8,
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TutorialInterface;
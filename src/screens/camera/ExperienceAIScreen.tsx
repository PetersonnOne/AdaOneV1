import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
} from 'react-native';
import { ExperienceAINiche, AnalysisResult } from '../../types/ExperienceAI';
import { AIPersona } from '../../types/Persona';
import CameraInterface from '../../components/camera/CameraInterface';

interface ExperienceAIScreenProps {
  niche: ExperienceAINiche;
  onClose: () => void;
  persona?: AIPersona;
}

const ExperienceAIScreen: React.FC<ExperienceAIScreenProps> = ({
  niche,
  onClose,
  persona,
}) => {
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);

  const handleAnalysisResult = (result: AnalysisResult) => {
    setAnalysisResults(prev => [...prev.slice(-9), result]); // Keep last 10 results
  };

  return (
    <Modal
      visible={true}
      animationType="slide"
      presentationStyle="fullScreen"
    >
      <View style={styles.container}>
        <CameraInterface
          niche={niche}
          onAnalysisResult={handleAnalysisResult}
          onClose={onClose}
          persona={persona}
        />
        
        {/* Analysis Results Panel (optional overlay) */}
        {analysisResults.length > 0 && (
          <View style={styles.resultsPanel}>
            <Text style={styles.resultsPanelTitle}>Latest Analysis</Text>
            <Text style={styles.resultsText}>
              Confidence: {Math.round((analysisResults[analysisResults.length - 1]?.confidence || 0) * 100)}%
            </Text>
            <Text style={styles.resultsText}>
              Processing Time: {analysisResults[analysisResults.length - 1]?.processingTime || 0}ms
            </Text>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  resultsPanel: {
    position: 'absolute',
    top: 100,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 12,
    borderRadius: 8,
    minWidth: 150,
  },
  resultsPanelTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  resultsText: {
    color: '#fff',
    fontSize: 12,
    marginBottom: 4,
  },
});

export default ExperienceAIScreen;
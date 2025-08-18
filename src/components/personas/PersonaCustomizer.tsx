import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Switch,
} from 'react-native';
import { 
  PersonaConfig, 
  PersonalityTraits, 
  ExpertiseDomain, 
  AIPersona 
} from '../../types/Persona';
import { PersonaManager } from '../../services/PersonaManager';

interface PersonaCustomizerProps {
  existingPersona?: AIPersona;
  onSave: (persona: AIPersona) => void;
  onCancel: () => void;
}

const PersonaCustomizer: React.FC<PersonaCustomizerProps> = ({
  existingPersona,
  onSave,
  onCancel,
}) => {
  const [config, setConfig] = useState<PersonaConfig>({
    name: '',
    description: '',
    personality: {
      confidence: 5,
      friendliness: 5,
      nurturing: 5,
      formality: 5,
      creativity: 5,
      analyticalThinking: 5,
    },
    expertise: [],
    responseStyle: {
      tone: 'friendly',
      verbosity: 'balanced',
      technicalDepth: 'intermediate',
      exampleUsage: 'moderate',
    },
    conversationSettings: {
      maxTokens: 512,
      temperature: 0.7,
      topP: 0.9,
      topK: 40,
      contextWindow: 10,
    },
    specializations: [],
  });

  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (existingPersona) {
      setConfig({
        name: existingPersona.name,
        description: existingPersona.description,
        personality: existingPersona.personality,
        expertise: existingPersona.expertise,
        responseStyle: existingPersona.responseStyle,
        conversationSettings: existingPersona.conversationSettings,
        specializations: existingPersona.specializations,
      });
    }
  }, [existingPersona]);

  const validateAndSave = async () => {
    try {
      const personaManager = PersonaManager.getInstance();
      const validation = personaManager.validatePersonaConfig(config);
      
      if (!validation.isValid) {
        setErrors(validation.errors);
        Alert.alert('Validation Error', validation.errors.join('\n'));
        return;
      }

      let savedPersona: AIPersona;
      if (existingPersona) {
        await personaManager.updatePersona(existingPersona.id, config);
        savedPersona = (await personaManager.getPersona(existingPersona.id))!;
      } else {
        savedPersona = await personaManager.createCustomPersona(config);
      }

      onSave(savedPersona);
    } catch (error) {
      Alert.alert('Error', `Failed to save persona: ${error}`);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {existingPersona ? 'Edit Persona' : 'Create Custom Persona'}
        </Text>
      </View>

      {/* Basic Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic Information</Text>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Name *</Text>
          <TextInput
            style={styles.textInput}
            value={config.name}
            onChangeText={(text) => setConfig(prev => ({ ...prev, name: text }))}
            placeholder="Enter persona name"
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Description *</Text>
          <TextInput
            style={[styles.textInput, styles.multilineInput]}
            value={config.description}
            onChangeText={(text) => setConfig(prev => ({ ...prev, description: text }))}
            placeholder="Describe the persona's characteristics and purpose"
            multiline
            numberOfLines={3}
          />
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={onCancel}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.saveButton]}
          onPress={validateAndSave}
        >
          <Text style={styles.saveButtonText}>
            {existingPersona ? 'Update' : 'Create'} Persona
          </Text>
        </TouchableOpacity>
      </View>

      {/* Error Display */}
      {errors.length > 0 && (
        <View style={styles.errorContainer}>
          {errors.map((error, index) => (
            <Text key={index} style={styles.errorText}>• {error}</Text>
          ))}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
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
  section: {
    backgroundColor: '#fff',
    marginVertical: 8,
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  multilineInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  actionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  cancelButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  errorContainer: {
    backgroundColor: '#ffe6e6',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffcccc',
  },
  errorText: {
    color: '#cc0000',
    fontSize: 14,
    marginBottom: 4,
  },
});

export default PersonaCustomizer;
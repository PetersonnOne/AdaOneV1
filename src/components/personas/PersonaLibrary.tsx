import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
} from 'react-native';
import { AIPersona } from '../../types/Persona';
import { PersonaManager } from '../../services/PersonaManager';

interface PersonaLibraryProps {
  onPersonaSelect: (persona: AIPersona) => void;
  activePersonaId?: string;
}

const PersonaLibrary: React.FC<PersonaLibraryProps> = ({
  onPersonaSelect,
  activePersonaId,
}) => {
  const [personas, setPersonas] = useState<AIPersona[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPersonas();
  }, []);

  const loadPersonas = async () => {
    try {
      setLoading(true);
      const personaManager = PersonaManager.getInstance();
      const availablePersonas = await personaManager.getAvailablePersonas();
      setPersonas(availablePersonas);
    } catch (error) {
      Alert.alert('Error', 'Failed to load personas');
    } finally {
      setLoading(false);
    }
  };

  const renderPersonaCard = ({ item: persona }: { item: AIPersona }) => {
    const isActive = persona.id === activePersonaId;
    
    return (
      <TouchableOpacity
        style={[styles.personaCard, isActive && styles.activePersonaCard]}
        onPress={() => onPersonaSelect(persona)}
      >
        <Text style={styles.personaName}>{persona.name}</Text>
        <Text style={styles.personaDescription}>{persona.description}</Text>
        
        {isActive && (
          <View style={styles.activeIndicator}>
            <Text style={styles.activeText}>ACTIVE</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Persona Library</Text>
      </View>

      <FlatList
        data={personas}
        renderItem={renderPersonaCard}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshing={loading}
        onRefresh={loadPersonas}
      />
    </View>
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
  listContainer: {
    padding: 16,
  },
  personaCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  activePersonaCard: {
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  personaName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  personaDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  activeIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: '#007AFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default PersonaLibrary;
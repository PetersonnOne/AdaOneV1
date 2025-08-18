import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ChatInterface } from '../components/ChatInterface';
import { useChat } from '../hooks/useChat';
import { AIPersona } from '../types/Persona';
import { PersonaManager } from '../services/PersonaManager';
import { gemmaService } from '../services/GemmaService';
import { gemmaInitializer } from '../utils/gemmaInitializer';

interface ChatNiche {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'healthcare' | 'education' | 'programming' | 'business' | 'science' | 'entertainment';
  personaRecommendation?: string;
}

interface ChatScreenProps {
  selectedNiche?: ChatNiche | null;
  activePersona?: AIPersona | null;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ 
  selectedNiche, 
  activePersona 
}) => {
  const chatHook = useChat();
  const [personaContext, setPersonaContext] = useState<string>('');

  useEffect(() => {
    if (activePersona) {
      updatePersonaContext();
    }
  }, [activePersona, selectedNiche]);

  const updatePersonaContext = async () => {
    if (!activePersona) return;

    try {
      const personaManager = PersonaManager.getInstance();
      
      // Create context based on persona and niche
      let context = `You are ${activePersona.name}. ${activePersona.description}`;
      
      if (selectedNiche) {
        context += ` You are currently helping with ${selectedNiche.category} topics, specifically: ${selectedNiche.description}`;
        
        // Find relevant expertise
        const relevantExpertise = activePersona.expertise.find(
          exp => exp.domain === selectedNiche.category
        );
        
        if (relevantExpertise) {
          context += ` Your proficiency in ${selectedNiche.category} is ${relevantExpertise.proficiencyLevel}/10.`;
          if (relevantExpertise.specializations.length > 0) {
            context += ` Your specializations include: ${relevantExpertise.specializations.join(', ')}.`;
          }
        }
      }

      setPersonaContext(context);
      
      // Track persona usage
      await personaManager.trackPersonaUsage(activePersona.id, 'chat_session');
    } catch (error) {
      console.error('Failed to update persona context:', error);
    }
  };

  const handleSendMessage = async (message: string) => {
    try {
      console.log('💬 Sending message to Ada via Gemma 3n:', message);
      
      // Use the enhanced Gemma service with streaming support
      const response = await gemmaService.generateStreamingResponse(
        message,
        {
          maxTokens: 256,
          temperature: 0.7,
          topP: 0.9,
          topK: 40
        },
        (token: string) => {
          // Handle streaming tokens in real-time
          console.log('🔄 Streaming token from Ada:', token);
          // The ChatInterface component will handle the streaming display
        }
      );

      console.log('📥 Complete response from Ada:', response);
      
      // Track persona interaction
      if (activePersona) {
        const personaManager = PersonaManager.getInstance();
        await personaManager.trackPersonaUsage(activePersona.id, 'chat_message');
      }
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      // Fallback to regular chat hook if native fails
      try {
        const contextualMessage = personaContext 
          ? `${personaContext}\n\nUser: ${message}`
          : message;
        await chatHook.sendMessage(contextualMessage);
      } catch (fallbackError) {
        console.error('Fallback also failed:', fallbackError);
      }
    }
  };

  if (!activePersona) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading persona...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Persona and Niche Header */}
      <View style={styles.header}>
        <View style={styles.personaInfo}>
          <Text style={styles.personaName}>{activePersona.name}</Text>
          {selectedNiche && (
            <Text style={styles.nicheInfo}>
              {selectedNiche.title} • {selectedNiche.category}
            </Text>
          )}
        </View>
      </View>

      {/* Chat Interface */}
      <ChatInterface
        messages={chatHook.messages}
        onSendMessage={handleSendMessage}
        isLoading={chatHook.isLoading}
        error={chatHook.error}
        persona={activePersona}
        niche={selectedNiche}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#ffffff',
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
  personaInfo: {
    alignItems: 'center',
  },
  personaName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4c2a85',
    marginBottom: 2,
  },
  nicheInfo: {
    fontSize: 14,
    color: '#666',
    textTransform: 'capitalize',
  },
});
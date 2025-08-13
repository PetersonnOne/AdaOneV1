// src/components/examples/ProductionGemmaDemo.tsx
// Production demo of Gemma 3n integration with Enhanced AI Platform

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image
} from 'react-native';
import { gemmaService } from '../../services/GemmaService';
import { PersonaConfig } from '../../native/GemmaNative.types';
import { colors, typography, spacing } from '../../styles';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  tokens?: number;
  responseTime?: number;
  persona?: string;
}

export function ProductionGemmaDemo() {
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamingText, setCurrentStreamingText] = useState('');
  const [activePersona, setActivePersona] = useState<PersonaConfig | null>(null);
  const [performanceMetrics, setPerformanceMetrics] = useState({
    responseTime: 0,
    tokensPerSecond: 0,
    memoryUsage: 0
  });

  // Ada persona configuration
  const adaPersona: PersonaConfig = {
    id: 'ada-v1',
    name: 'Ada',
    systemPrompt: 'You are Ada, a confident, friendly, and nurturing AI assistant with expertise across healthcare, education, programming, business, and science. Provide helpful, accurate, and engaging responses.',
    personality: {
      confidence: 8,
      friendliness: 9,
      nurturing: 9,
      formality: 6,
      creativity: 7,
      analyticalThinking: 8
    },
    expertise: [
      {
        domain: 'healthcare',
        proficiencyLevel: 9,
        specializations: ['mental health', 'wellness', 'medical guidance']
      },
      {
        domain: 'education',
        proficiencyLevel: 9,
        specializations: ['tutoring', 'creative writing', 'learning strategies']
      },
      {
        domain: 'programming',
        proficiencyLevel: 8,
        specializations: ['code mentoring', 'debugging', 'best practices']
      }
    ]
  };

  // Initialize Gemma 3n model
  useEffect(() => {
    initializeModel();
    return () => {
      // Cleanup on unmount
      gemmaService.dispose();
    };
  }, []);

  const initializeModel = async () => {
    try {
      setIsLoading(true);
      console.log('Initializing Gemma 3n model...');

      // Load the bundled Gemma 3n model
      await gemmaService.loadModel('models/gemma-3n-e2b-it-int4.task');
      
      // Activate Ada persona
      await gemmaService.activatePersona(adaPersona);
      setActivePersona(adaPersona);

      setIsModelLoaded(true);
      console.log('Gemma 3n model loaded successfully with Ada persona');

      // Add welcome message
      const welcomeMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: "Hello! I'm Ada, your AI assistant powered by Gemma 3n. I'm ready to help you with questions about healthcare, education, programming, business, science, and more. What would you like to explore today?",
        timestamp: new Date(),
        persona: 'Ada'
      };
      setMessages([welcomeMessage]);

    } catch (error) {
      console.error('Failed to initialize model:', error);
      Alert.alert(
        'Model Loading Error',
        'Failed to load the Gemma 3n model. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = useCallback(async () => {
    if (!inputText.trim() || !isModelLoaded || isStreaming) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsStreaming(true);
    setCurrentStreamingText('');

    try {
      const startTime = Date.now();
      let streamingResponse = '';

      // Generate streaming response with real Gemma 3n
      const response = await gemmaService.generateStreamingResponse(
        inputText.trim(),
        {
          maxTokens: 512,
          temperature: 0.7,
          topP: 0.9,
          topK: 40
        },
        (token: string) => {
          // Handle streaming tokens
          streamingResponse += token;
          setCurrentStreamingText(streamingResponse);
        }
      );

      const endTime = Date.now();
      const responseTime = endTime - startTime;
      const tokenCount = response.split(' ').length; // Rough token estimation
      const tokensPerSecond = tokenCount / (responseTime / 1000);

      // Update performance metrics
      setPerformanceMetrics({
        responseTime,
        tokensPerSecond,
        memoryUsage: 0 // Would be provided by native bridge
      });

      // Add assistant message
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
        tokens: tokenCount,
        responseTime,
        persona: activePersona?.name
      };

      setMessages(prev => [...prev, assistantMessage]);

    } catch (error) {
      console.error('Failed to generate response:', error);
      Alert.alert(
        'Generation Error',
        'Failed to generate response. Please try again.',
        [{ text: 'OK' }]
      );

      // Add error message
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I apologize, but I encountered an error while processing your request. Please try again.",
        timestamp: new Date(),
        persona: activePersona?.name
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsStreaming(false);
      setCurrentStreamingText('');
    }
  }, [inputText, isModelLoaded, isStreaming, activePersona]);

  const handleTestMultimodal = async () => {
    if (!isModelLoaded) return;

    try {
      setIsLoading(true);
      
      // Test multimodal inference (text + image analysis)
      const result = await gemmaService.generateMultimodalResponse(
        "Analyze this image and describe what you see",
        undefined, // No image for this demo
        {
          analysisTypes: ['scene_understanding', 'object_detection'],
          overlayMode: true,
          tutorialMode: false
        }
      );

      const multimodalMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: result.text || "Multimodal analysis completed. In a real scenario, I would analyze the provided image and describe its contents, detect objects, and provide contextual information.",
        timestamp: new Date(),
        persona: activePersona?.name
      };

      setMessages(prev => [...prev, multimodalMessage]);

    } catch (error) {
      console.error('Multimodal test failed:', error);
      Alert.alert('Test Error', 'Multimodal test failed. This feature requires camera integration.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = (message: Message) => (
    <View key={message.id} style={[
      styles.messageContainer,
      message.role === 'user' ? styles.userMessage : styles.assistantMessage
    ]}>
      <View style={styles.messageHeader}>
        <Text style={styles.messageRole}>
          {message.role === 'user' ? 'You' : (message.persona || 'Assistant')}
        </Text>
        <Text style={styles.messageTime}>
          {message.timestamp.toLocaleTimeString()}
        </Text>
      </View>
      <Text style={styles.messageContent}>{message.content}</Text>
      {message.responseTime && (
        <Text style={styles.messageMetrics}>
          Response time: {message.responseTime}ms | Tokens: {message.tokens}
        </Text>
      )}
    </View>
  );

  if (isLoading && !isModelLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading Gemma 3n Model...</Text>
        <Text style={styles.loadingSubtext}>
          This may take a few moments on first launch
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Gemma 3n Production Demo</Text>
        <Text style={styles.headerSubtitle}>
          {isModelLoaded ? `✅ Model Loaded | Persona: ${activePersona?.name}` : '❌ Model Not Loaded'}
        </Text>
        {performanceMetrics.responseTime > 0 && (
          <Text style={styles.performanceText}>
            Last response: {performanceMetrics.responseTime}ms | 
            {performanceMetrics.tokensPerSecond.toFixed(1)} tokens/sec
          </Text>
        )}
      </View>

      {/* Messages */}
      <ScrollView style={styles.messagesContainer} showsVerticalScrollIndicator={false}>
        {messages.map(renderMessage)}
        
        {/* Streaming indicator */}
        {isStreaming && (
          <View style={[styles.messageContainer, styles.assistantMessage]}>
            <View style={styles.messageHeader}>
              <Text style={styles.messageRole}>{activePersona?.name || 'Assistant'}</Text>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
            <Text style={styles.messageContent}>
              {currentStreamingText}
              <Text style={styles.cursor}>|</Text>
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Test buttons */}
      <View style={styles.testButtonsContainer}>
        <TouchableOpacity
          style={[styles.testButton, !isModelLoaded && styles.disabledButton]}
          onPress={handleTestMultimodal}
          disabled={!isModelLoaded || isLoading}
        >
          <Text style={styles.testButtonText}>Test Multimodal</Text>
        </TouchableOpacity>
      </View>

      {/* Input area */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask Ada anything..."
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={1000}
          editable={isModelLoaded && !isStreaming}
        />
        <TouchableOpacity
          style={[
            styles.sendButton,
            (!inputText.trim() || !isModelLoaded || isStreaming) && styles.disabledButton
          ]}
          onPress={handleSendMessage}
          disabled={!inputText.trim() || !isModelLoaded || isStreaming}
        >
          {isStreaming ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.sendButtonText}>Send</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    ...typography.h2,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  loadingSubtext: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  header: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  performanceText: {
    ...typography.caption,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  messagesContainer: {
    flex: 1,
    padding: spacing.md,
  },
  messageContainer: {
    marginBottom: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: colors.primary,
  },
  assistantMessage: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  messageRole: {
    ...typography.caption,
    fontWeight: 'bold',
    color: colors.textSecondary,
  },
  messageTime: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  messageContent: {
    ...typography.body,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  messageMetrics: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  cursor: {
    color: colors.primary,
    fontWeight: 'bold',
  },
  testButtonsContainer: {
    flexDirection: 'row',
    padding: spacing.md,
    justifyContent: 'center',
  },
  testButton: {
    backgroundColor: colors.secondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    marginHorizontal: spacing.xs,
  },
  testButtonText: {
    ...typography.button,
    color: colors.white,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxHeight: 100,
    marginRight: spacing.sm,
  },
  sendButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  sendButtonText: {
    ...typography.button,
    color: colors.white,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
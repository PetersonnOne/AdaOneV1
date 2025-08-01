// Example usage of InputArea component
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { InputArea, EnhancedInputArea, CompactInputArea } from '../InputArea';
import { MessageBubble } from '../MessageBubble';
import { createMessage } from '../../types';
import { theme } from '../../styles/theme';

export const InputAreaExample: React.FC = () => {
  const [messages, setMessages] = useState([
    createMessage('assistant', 'Hello! How can I help you today?'),
  ]);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSendMessage = async (messageText: string) => {
    // Add user message
    const userMessage = createMessage('user', messageText);
    setMessages(prev => [...prev, userMessage]);

    // Simulate AI response generation
    setIsGenerating(true);
    
    setTimeout(() => {
      const responses = [
        'That\'s an interesting question! Let me think about that.',
        'I understand what you\'re asking. Here\'s my perspective on that.',
        'Great point! I can help you with that.',
        'Thanks for sharing that with me. Here\'s what I think.',
        'I see what you mean. Let me provide some insights.',
      ];
      
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      const assistantMessage = createMessage('assistant', randomResponse, {
        responseTime: 1500,
        tokens: Math.ceil(randomResponse.length / 4),
        modelUsed: 'gemma-2b',
      });
      
      setMessages(prev => [...prev, assistantMessage]);
      setIsGenerating(false);
    }, 1500);
  };

  const handleTextChange = (text: string) => {
    // You can add real-time validation or suggestions here
    console.log('Text changed:', text);
  };

  const suggestions = [
    'How does this work?',
    'Can you explain more?',
    'What are the benefits?',
    'Tell me about...',
  ];

  const handleSuggestionPress = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  const handleVoicePress = () => {
    Alert.alert('Voice Input', 'Voice input feature would be implemented here');
  };

  return (
    <View style={styles.container}>
      {/* Chat Messages */}
      <ScrollView style={styles.messagesContainer} contentContainerStyle={styles.messagesContent}>
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            showTimestamp={true}
            showMetadata={true}
          />
        ))}
        
        {isGenerating && (
          <View style={styles.typingContainer}>
            <Text style={styles.typingText}>Assistant is typing...</Text>
          </View>
        )}
      </ScrollView>

      {/* Input Examples */}
      <View style={styles.inputExamples}>
        <Text style={styles.sectionTitle}>Basic Input Area</Text>
        <InputArea
          onSendMessage={handleSendMessage}
          onTextChange={handleTextChange}
          disabled={isGenerating}
          placeholder="Type your message here..."
          maxLength={1000}
          showCharacterCount={true}
          testID="basic-input"
        />

        <Text style={styles.sectionTitle}>Enhanced Input Area</Text>
        <EnhancedInputArea
          onSendMessage={handleSendMessage}
          onTextChange={handleTextChange}
          disabled={isGenerating}
          placeholder="Enhanced input with suggestions..."
          showSuggestions={true}
          suggestions={suggestions}
          onSuggestionPress={handleSuggestionPress}
          showVoiceInput={true}
          onVoicePress={handleVoicePress}
          testID="enhanced-input"
        />

        <Text style={styles.sectionTitle}>Compact Input Area</Text>
        <CompactInputArea
          onSendMessage={handleSendMessage}
          disabled={isGenerating}
          placeholder="Compact input..."
          testID="compact-input"
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  messagesContainer: {
    flex: 1,
    backgroundColor: theme.colors.background.secondary,
  },

  messagesContent: {
    padding: theme.spacing.md,
  },

  typingContainer: {
    padding: theme.spacing.md,
    alignItems: 'center',
  },

  typingText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.text.tertiary,
    fontStyle: 'italic',
  },

  inputExamples: {
    backgroundColor: theme.colors.background.primary,
    paddingTop: theme.spacing.md,
  },

  sectionTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.xs,
  },
});

// Validation Example
export const InputValidationExample: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [validationResult, setValidationResult] = useState<any>(null);

  const handleTextChange = (text: string) => {
    setInputText(text);
    
    // Import validation function
    import('../../utils/inputUtils').then(({ validateMessageInput }) => {
      const result = validateMessageInput(text);
      setValidationResult(result);
    });
  };

  const handleSendMessage = (message: string) => {
    console.log('Sending message:', message);
    setInputText('');
    setValidationResult(null);
  };

  return (
    <View style={styles.container}>
      <View style={validationStyles.validationContainer}>
        <Text style={validationStyles.title}>Input Validation Example</Text>
        
        {validationResult && (
          <View style={validationStyles.validationResults}>
            <Text style={[
              validationStyles.statusText,
              validationResult.isValid ? validationStyles.validText : validationStyles.invalidText
            ]}>
              Status: {validationResult.isValid ? 'Valid' : 'Invalid'}
            </Text>
            
            {validationResult.errors.length > 0 && (
              <View style={validationStyles.errorsContainer}>
                <Text style={validationStyles.errorsTitle}>Errors:</Text>
                {validationResult.errors.map((error: string, index: number) => (
                  <Text key={index} style={validationStyles.errorText}>• {error}</Text>
                ))}
              </View>
            )}
            
            {validationResult.warnings.length > 0 && (
              <View style={validationStyles.warningsContainer}>
                <Text style={validationStyles.warningsTitle}>Warnings:</Text>
                {validationResult.warnings.map((warning: string, index: number) => (
                  <Text key={index} style={validationStyles.warningText}>• {warning}</Text>
                ))}
              </View>
            )}
          </View>
        )}
      </View>

      <InputArea
        onSendMessage={handleSendMessage}
        onTextChange={handleTextChange}
        placeholder="Type to see validation results..."
        maxLength={100}
        showCharacterCount={true}
        testID="validation-input"
      />
    </View>
  );
};

const validationStyles = StyleSheet.create({
  validationContainer: {
    flex: 1,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background.secondary,
  },

  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
  },

  validationResults: {
    backgroundColor: theme.colors.background.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
  },

  statusText: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.medium,
    marginBottom: theme.spacing.sm,
  },

  validText: {
    color: theme.colors.success,
  },

  invalidText: {
    color: theme.colors.error,
  },

  errorsContainer: {
    marginBottom: theme.spacing.sm,
  },

  errorsTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.error,
    marginBottom: theme.spacing.xs,
  },

  errorText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.error,
    marginLeft: theme.spacing.sm,
  },

  warningsContainer: {
    marginBottom: theme.spacing.sm,
  },

  warningsTitle: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.warning,
    marginBottom: theme.spacing.xs,
  },

  warningText: {
    fontSize: theme.typography.sizes.sm,
    color: theme.colors.warning,
    marginLeft: theme.spacing.sm,
  },
});
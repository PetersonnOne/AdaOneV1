// Example usage of ChatInterface component
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { ChatInterface, EnhancedChatInterface, CompactChatInterface, chatUtils } from '../ChatInterface';
import { Message, createMessage } from '../../types';
import { theme } from '../../styles/theme';

export const ChatInterfaceExample: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    createMessage('assistant', 'Hello! I\'m your AI assistant. How can I help you today?'),
  ]);
  const [showPerformanceMetadata, setShowPerformanceMetadata] = useState(false);

  const handleMessageSent = (message: Message) => {
    console.log('Message sent:', message.content);
  };

  const handleResponseReceived = (message: Message) => {
    console.log('Response received:', message.content);
  };

  const handleError = (error: string) => {
    console.error('Chat error:', error);
    Alert.alert('Error', error);
  };

  const handleClearChat = () => {
    chatUtils.clearConversationWithConfirmation(() => {
      setMessages([createMessage('assistant', 'Chat cleared. How can I help you?')]);
    });
  };

  const handleExportChat = () => {
    const exportText = chatUtils.exportToText(messages);
    console.log('Exported chat:', exportText);
    Alert.alert('Export', 'Chat exported to console (in a real app, this would save to file)');
  };

  const getConversationStats = () => {
    const stats = chatUtils.getConversationStats(messages);
    Alert.alert(
      'Conversation Statistics',
      `Total Messages: ${stats.totalMessages}\n` +
      `User Messages: ${stats.userMessages}\n` +
      `Assistant Messages: ${stats.assistantMessages}\n` +
      `Total Tokens: ${stats.totalTokens}\n` +
      `Average Response Time: ${stats.averageResponseTime.toFixed(0)}ms`
    );
  };

  return (
    <View style={styles.container}>
      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => setShowPerformanceMetadata(!showPerformanceMetadata)}
        >
          <Text style={styles.controlButtonText}>
            {showPerformanceMetadata ? 'Hide' : 'Show'} Metadata
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={getConversationStats}>
          <Text style={styles.controlButtonText}>Stats</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={handleExportChat}>
          <Text style={styles.controlButtonText}>Export</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={handleClearChat}>
          <Text style={styles.controlButtonText}>Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Basic Chat Interface */}
      <ChatInterface
        initialMessages={messages}
        onMessageSent={handleMessageSent}
        onResponseReceived={handleResponseReceived}
        onError={handleError}
        showPerformanceMetadata={showPerformanceMetadata}
        maxMessages={100}
        testID="basic-chat"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  controls: {
    flexDirection: 'row',
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
    gap: theme.spacing.xs,
  },

  controlButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.sm,
    flex: 1,
    alignItems: 'center',
  },

  controlButtonText: {
    color: theme.colors.text.inverse,
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
  },
});

// Enhanced Chat Interface Example
export const EnhancedChatInterfaceExample: React.FC = () => {
  const suggestions = [
    'How does this work?',
    'Can you explain more?',
    'What are the benefits?',
    'Tell me about features',
    'Help me get started',
  ];

  const handleSuggestionPress = (suggestion: string) => {
    console.log('Suggestion pressed:', suggestion);
  };

  const handleMessageSent = (message: Message) => {
    console.log('Enhanced - Message sent:', message.content);
  };

  const handleResponseReceived = (message: Message) => {
    console.log('Enhanced - Response received:', message.content);
  };

  const handleError = (error: string) => {
    console.error('Enhanced - Chat error:', error);
  };

  return (
    <View style={styles.container}>
      <Text style={enhancedStyles.title}>Enhanced Chat Interface</Text>
      
      <EnhancedChatInterface
        showWelcomeMessage={true}
        welcomeMessage="Welcome to the enhanced chat! I have more features and can help you better."
        showSuggestions={true}
        suggestions={suggestions}
        onSuggestionPress={handleSuggestionPress}
        showPerformanceStats={true}
        onMessageSent={handleMessageSent}
        onResponseReceived={handleResponseReceived}
        onError={handleError}
        showPerformanceMetadata={true}
        testID="enhanced-chat"
      />
    </View>
  );
};

const enhancedStyles = StyleSheet.create({
  title: {
    fontSize: theme.typography.sizes.lg,
    fontWeight: theme.typography.weights.bold,
    color: theme.colors.text.primary,
    textAlign: 'center',
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },
});

// Compact Chat Interface Example
export const CompactChatInterfaceExample: React.FC = () => {
  const handleMessageSent = (message: Message) => {
    console.log('Compact - Message sent:', message.content);
  };

  const handleResponseReceived = (message: Message) => {
    console.log('Compact - Response received:', message.content);
  };

  const handleError = (error: string) => {
    console.error('Compact - Chat error:', error);
  };

  return (
    <View style={compactStyles.container}>
      <Text style={compactStyles.title}>Compact Chat Interface</Text>
      
      <CompactChatInterface
        initialMessages={[
          createMessage('assistant', 'Hi! This is a compact chat interface perfect for smaller spaces.'),
        ]}
        onMessageSent={handleMessageSent}
        onResponseReceived={handleResponseReceived}
        onError={handleError}
        testID="compact-chat"
      />
    </View>
  );
};

const compactStyles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.background.primary,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.background.tertiary,
    overflow: 'hidden',
  },

  title: {
    fontSize: theme.typography.sizes.md,
    fontWeight: theme.typography.weights.semibold,
    color: theme.colors.text.primary,
    textAlign: 'center',
    padding: theme.spacing.sm,
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },
});

// Multi-Chat Interface Example (showing multiple chat instances)
export const MultiChatExample: React.FC = () => {
  const [activeChat, setActiveChat] = useState(0);
  
  const chats = [
    {
      id: 0,
      title: 'General Chat',
      messages: [createMessage('assistant', 'Hello! This is the general chat.')],
    },
    {
      id: 1,
      title: 'Technical Support',
      messages: [createMessage('assistant', 'Hi! I\'m here to help with technical questions.')],
    },
    {
      id: 2,
      title: 'Creative Writing',
      messages: [createMessage('assistant', 'Welcome! Let\'s create something amazing together.')],
    },
  ];

  const handleMessageSent = (chatId: number) => (message: Message) => {
    console.log(`Chat ${chatId} - Message sent:`, message.content);
  };

  const handleResponseReceived = (chatId: number) => (message: Message) => {
    console.log(`Chat ${chatId} - Response received:`, message.content);
  };

  const handleError = (chatId: number) => (error: string) => {
    console.error(`Chat ${chatId} - Error:`, error);
  };

  return (
    <View style={multiChatStyles.container}>
      {/* Chat Tabs */}
      <View style={multiChatStyles.tabs}>
        {chats.map((chat) => (
          <TouchableOpacity
            key={chat.id}
            style={[
              multiChatStyles.tab,
              activeChat === chat.id && multiChatStyles.activeTab,
            ]}
            onPress={() => setActiveChat(chat.id)}
          >
            <Text
              style={[
                multiChatStyles.tabText,
                activeChat === chat.id && multiChatStyles.activeTabText,
              ]}
            >
              {chat.title}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Active Chat */}
      <ChatInterface
        key={activeChat} // Force re-render when switching chats
        initialMessages={chats[activeChat].messages}
        onMessageSent={handleMessageSent(activeChat)}
        onResponseReceived={handleResponseReceived(activeChat)}
        onError={handleError(activeChat)}
        testID={`multi-chat-${activeChat}`}
      />
    </View>
  );
};

const multiChatStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background.primary,
  },

  tabs: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background.secondary,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.background.tertiary,
  },

  tab: {
    flex: 1,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },

  activeTab: {
    borderBottomColor: theme.colors.primary,
    backgroundColor: theme.colors.background.primary,
  },

  tabText: {
    fontSize: theme.typography.sizes.sm,
    fontWeight: theme.typography.weights.medium,
    color: theme.colors.text.secondary,
  },

  activeTabText: {
    color: theme.colors.primary,
    fontWeight: theme.typography.weights.semibold,
  },
});
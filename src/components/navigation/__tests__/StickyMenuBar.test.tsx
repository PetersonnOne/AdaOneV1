import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import StickyMenuBar from '../StickyMenuBar';

// Mock the ExperienceAI types
jest.mock('../../../types/ExperienceAI', () => ({
  ExperienceAINiches: [
    {
      id: 'test-niche',
      title: 'Test Niche',
      description: 'Test description',
      icon: '🧪',
      category: 'test',
      analysisTypes: [],
      requiresSpecialPermissions: false,
    },
  ],
}));

describe('StickyMenuBar', () => {
  const mockProps = {
    onChatSelection: jest.fn(),
    onExperienceAISelection: jest.fn(),
    currentMode: 'chat' as const,
    isCollapsed: false,
    onModeChange: jest.fn(),
    onPersonaLibraryOpen: jest.fn(),
    onCollaborationOpen: jest.fn(),
    onPrivacyOpen: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    expect(getByText('AI Assistant')).toBeTruthy();
    expect(getByText('CHAT')).toBeTruthy();
  });

  it('toggles dropdown when menu button is pressed', () => {
    const { getByText, queryByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Initially, dropdown sections should not be visible
    expect(queryByText('Chats')).toBeFalsy();
    
    // Press menu button to open dropdown
    fireEvent.press(getByText('☰'));
    
    // Now dropdown sections should be visible
    expect(getByText('Chats')).toBeTruthy();
    expect(getByText('ExperienceAI')).toBeTruthy();
    expect(getByText('More')).toBeTruthy();
  });

  it('navigates to chat section', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown
    fireEvent.press(getByText('☰'));
    
    // Navigate to chats section
    fireEvent.press(getByText('Chats'));
    
    expect(getByText('Chat Templates')).toBeTruthy();
    expect(getByText('Healthcare Advisor')).toBeTruthy();
  });

  it('navigates to experience section', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown
    fireEvent.press(getByText('☰'));
    
    // Navigate to experience section
    fireEvent.press(getByText('ExperienceAI'));
    
    expect(getByText('ExperienceAI')).toBeTruthy();
  });

  it('navigates to collaboration section', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown
    fireEvent.press(getByText('☰'));
    
    // Navigate to collaboration section
    fireEvent.press(getByText('Collaboration'));
    
    expect(getByText('Collaboration Hub')).toBeTruthy();
    expect(getByText('Content Sharing Hub')).toBeTruthy();
  });

  it('navigates to personas section', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown
    fireEvent.press(getByText('☰'));
    
    // Navigate to personas section
    fireEvent.press(getByText('Personas'));
    
    expect(getByText('Persona Library')).toBeTruthy();
    expect(getByText('Browse Personas')).toBeTruthy();
  });

  it('navigates to privacy section', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown
    fireEvent.press(getByText('☰'));
    
    // Navigate to privacy section
    fireEvent.press(getByText('Privacy'));
    
    expect(getByText('Privacy Controls')).toBeTruthy();
    expect(getByText('Data Privacy Settings')).toBeTruthy();
  });

  it('calls onChatSelection when chat niche is selected', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown and navigate to chats
    fireEvent.press(getByText('☰'));
    fireEvent.press(getByText('Chats'));
    
    // Select a chat niche
    fireEvent.press(getByText('Healthcare Advisor'));
    
    expect(mockProps.onChatSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'healthcare-chat',
        title: 'Healthcare Advisor',
      })
    );
  });

  it('calls onPersonaLibraryOpen when persona library is selected', () => {
    const { getByText } = render(<StickyMenuBar {...mockProps} />);
    
    // Open dropdown and navigate to personas section
    fireEvent.press(getByText('☰'));
    fireEvent.press(getByText('Personas'));
    
    // Select persona library
    fireEvent.press(getByText('Browse Personas'));
    
    expect(mockProps.onPersonaLibraryOpen).toHaveBeenCalled();
  });

  it('shows active persona when provided', () => {
    const propsWithPersona = {
      ...mockProps,
      activePersona: { name: 'Ada' },
    };
    
    const { getByText } = render(<StickyMenuBar {...propsWithPersona} />);
    
    // Open dropdown and navigate to personas section
    fireEvent.press(getByText('☰'));
    fireEvent.press(getByText('Personas'));
    
    expect(getByText('Active: Ada')).toBeTruthy();
  });

  it('handles collapsed state', () => {
    const collapsedProps = {
      ...mockProps,
      isCollapsed: true,
    };
    
    const { getByText } = render(<StickyMenuBar {...collapsedProps} />);
    
    // Menu should still be accessible even when collapsed
    expect(getByText('AI Assistant')).toBeTruthy();
  });
});
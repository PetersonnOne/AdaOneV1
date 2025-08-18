import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import TabBasedHomeScreen from '../TabBasedHomeScreen';

// Mock native modules and services first
jest.mock('../../../native/GemmaModule', () => ({
  __esModule: true,
  default: {
    loadModel: jest.fn().mockResolvedValue({ success: true, loadTimeMs: 50 }),
    inferText: jest.fn().mockResolvedValue({ text: 'Mocked inference', responseTimeMs: 20 }),
    inferImage: jest.fn().mockResolvedValue({ text: 'Mocked image analysis', responseTimeMs: 30 }),
    startAudioStream: jest.fn().mockResolvedValue({ message: 'Stream started' }),
    pushAudioFrame: jest.fn().mockResolvedValue(true),
    stopAudioStream: jest.fn().mockResolvedValue(undefined),
    inferMultimodal: jest.fn().mockResolvedValue({ text: 'Mocked multimodal output', responseTimeMs: 40 }),
    getPerformanceMetrics: jest.fn().mockResolvedValue({ frameProcessingTimeMs: 10, memoryUsageMB: 100, batteryImpactLevel: 'low' }),
  },
  GemmaModuleHelper: {
    addEventListener: jest.fn(() => ({ remove: jest.fn() })),
  },
}));

jest.mock('../../../native/GemmaNative', () => ({
  __esModule: true,
  default: {
    startAudioStream: jest.fn().mockResolvedValue(undefined),
    stopAudioStream: jest.fn().mockResolvedValue(undefined),
  },
  EVENTS: {},
}));

jest.mock('../../../utils/gemmaInitializer', () => ({
  gemmaInitializer: {
    getStatus: jest.fn(() => ({ isModelLoaded: true })),
    initialize: jest.fn().mockResolvedValue({ success: true, loadTimeMs: 100 }),
  },
}));

// Mock hooks
jest.mock('../../../hooks/useCollaborationOptimization', () => ({
  useCollaborationOptimization: () => ({
    isOptimized: true,
    metrics: {
      activeConnections: 0,
      transferSuccess: 0.95,
      throughput: 1024,
    },
  }),
}));

jest.mock('../../../hooks/usePrivacyControls', () => ({
  usePrivacyControls: () => ({
    privacyLevel: 'high',
  }),
}));

jest.mock('../../../hooks/useCameraOptimization', () => ({
  useCameraOptimization: () => ({
    isOptimized: true,
  }),
}));

describe('TabBasedHomeScreen', () => {
  const mockProps = {
    onChatSelection: jest.fn(),
    onExperienceAISelection: jest.fn(),
    onPersonaLibraryOpen: jest.fn(),
    onCollaborationOpen: jest.fn(),
    onPrivacyOpen: jest.fn(),
    activePersona: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with default tab', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    expect(getByText('ADA One')).toBeTruthy();
    expect(getByText('Enhanced AI Platform')).toBeTruthy();
    expect(getByText('Chats')).toBeTruthy();
    expect(getByText('ExperienceAI')).toBeTruthy();
    expect(getByText('Collaboration')).toBeTruthy();
    expect(getByText('More')).toBeTruthy();
  });

  it('shows chat templates by default', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    expect(getByText('Chat Templates')).toBeTruthy();
    expect(getByText('Healthcare Advisor')).toBeTruthy();
    expect(getByText('Study Tutor')).toBeTruthy();
    expect(getByText('Code Mentor')).toBeTruthy();
  });

  it('switches to ExperienceAI tab', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    fireEvent.press(getByText('ExperienceAI'));
    
    expect(getByText('ExperienceAI')).toBeTruthy();
    expect(getByText('Real-time camera-based AI assistance')).toBeTruthy();
  });

  it('switches to Collaboration tab', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    fireEvent.press(getByText('Collaboration'));
    
    expect(getByText('Collaboration Tools')).toBeTruthy();
    expect(getByText('Content Sharing Hub')).toBeTruthy();
    expect(getByText('Teacher-Student Tools')).toBeTruthy();
  });

  it('switches to More tab', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    fireEvent.press(getByText('More'));
    
    expect(getByText('More Options')).toBeTruthy();
    expect(getByText('Persona Library')).toBeTruthy();
    expect(getByText('Privacy Controls')).toBeTruthy();
  });

  it('calls onChatSelection when chat card is pressed', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    fireEvent.press(getByText('Healthcare Advisor'));
    
    expect(mockProps.onChatSelection).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'healthcare-chat',
        title: 'Healthcare Advisor',
      })
    );
  });

  it('calls onPersonaLibraryOpen when persona card is pressed', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    // Switch to More tab
    fireEvent.press(getByText('More'));
    
    // Press persona library card
    fireEvent.press(getByText('Persona Library'));
    
    expect(mockProps.onPersonaLibraryOpen).toHaveBeenCalled();
  });

  it('calls onCollaborationOpen when collaboration card is pressed', () => {
    const { getByText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    // Switch to Collaboration tab
    fireEvent.press(getByText('Collaboration'));
    
    // Press collaboration card
    fireEvent.press(getByText('Content Sharing Hub'));
    
    expect(mockProps.onCollaborationOpen).toHaveBeenCalled();
  });

  it('shows active persona when provided', () => {
    const propsWithPersona = {
      ...mockProps,
      activePersona: { name: 'Ada' },
    };
    
    const { getByText } = render(<TabBasedHomeScreen {...propsWithPersona} />);
    
    // Switch to More tab
    fireEvent.press(getByText('More'));
    
    expect(getByText('Active: Ada')).toBeTruthy();
  });

  it('has proper accessibility labels', () => {
    const { getByLabelText } = render(<TabBasedHomeScreen {...mockProps} />);
    
    expect(getByLabelText('Chats tab')).toBeTruthy();
    expect(getByLabelText('ExperienceAI tab')).toBeTruthy();
    expect(getByLabelText('Collaboration tab')).toBeTruthy();
    expect(getByLabelText('More tab')).toBeTruthy();
  });
});
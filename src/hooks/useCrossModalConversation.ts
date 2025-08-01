import { useState, useEffect, useCallback, useRef } from 'react';
import CrossModalConversationService from '../services/CrossModalConversationService';
import {
  ConversationContext,
  ConversationSuggestion,
  ModeTransition,
  InteractionMode,
  TransitionTrigger,
  TransitionReason,
  CrossModalMessage,
} from '../services/CrossModalConversationService';

interface UseCrossModalConversationOptions {
  conversationId: string;
  initialMode?: InteractionMode;
  enableSuggestions?: boolean;
  autoPreserveContext?: boolean;
}

interface UseCrossModalConversationReturn {
  // Context state
  conversationContext: ConversationContext | null;
  currentMode: InteractionMode;
  continuityScore: number;
  
  // Transition state
  isTransitioning: boolean;
  lastTransition: ModeTransition | null;
  
  // Suggestions
  suggestions: ConversationSuggestion[];
  
  // Actions
  preserveContext: (content: string, additionalContext?: any) => Promise<void>;
  transitionMode: (
    toMode: InteractionMode,
    trigger?: TransitionTrigger,
    reason?: TransitionReason
  ) => Promise<ModeTransition>;
  addMessage: (message: Omit<CrossModalMessage, 'id' | 'timestamp'>) => Promise<CrossModalMessage>;
  refreshSuggestions: () => Promise<void>;
  
  // History
  messageHistory: CrossModalMessage[];
  transitionHistory: ModeTransition[];
  
  // Event handlers
  onModeTransitioned: (callback: (transition: ModeTransition) => void) => void;
  onContextPreserved: (callback: (context: ConversationContext) => void) => void;
  onSuggestionGenerated: (callback: (suggestions: ConversationSuggestion[]) => void) => void;
  
  // Error state
  error: string | null;
  clearError: () => void;
}

export const useCrossModalConversation = (
  options: UseCrossModalConversationOptions
): UseCrossModalConversationReturn => {
  const {
    conversationId,
    initialMode = InteractionMode.CHAT,
    enableSuggestions = true,
    autoPreserveContext = true,
  } = options;

  // Service reference
  const service = useRef(CrossModalConversationService.getInstance());

  // State
  const [conversationContext, setConversationContext] = useState<ConversationContext | null>(null);
  const [currentMode, setCurrentMode] = useState<InteractionMode>(initialMode);
  const [continuityScore, setContinuityScore] = useState<number>(1.0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [lastTransition, setLastTransition] = useState<ModeTransition | null>(null);
  const [suggestions, setSuggestions] = useState<ConversationSuggestion[]>([]);
  const [messageHistory, setMessageHistory] = useState<CrossModalMessage[]>([]);
  const [transitionHistory, setTransitionHistory] = useState<ModeTransition[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Event callbacks
  const eventCallbacks = useRef<{
    onModeTransitioned?: (transition: ModeTransition) => void;
    onContextPreserved?: (context: ConversationContext) => void;
    onSuggestionGenerated?: (suggestions: ConversationSuggestion[]) => void;
  }>({});

  // Initialize conversation context
  useEffect(() => {
    const initializeContext = async () => {
      try {
        const existingContext = service.current.getActiveContext(conversationId);
        if (existingContext) {
          setConversationContext(existingContext);
          setCurrentMode(existingContext.currentMode);
          setContinuityScore(existingContext.continuityScore);
        }

        // Load message history
        const history = await service.current.getCrossModalHistory(conversationId);
        setMessageHistory(history);

        // Load transition history
        const transitions = service.current.getTransitionHistory();
        setTransitionHistory(transitions);

        // Generate initial suggestions if enabled
        if (enableSuggestions) {
          await refreshSuggestions();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize conversation');
      }
    };

    initializeContext();
  }, [conversationId, enableSuggestions]);

  // Setup event listeners
  useEffect(() => {
    const handleModeTransitioned = (data: { conversationId: string; transition: ModeTransition; context: ConversationContext }) => {
      if (data.conversationId === conversationId) {
        setLastTransition(data.transition);
        setConversationContext(data.context);
        setCurrentMode(data.context.currentMode);
        setContinuityScore(data.context.continuityScore);
        setIsTransitioning(false);
        eventCallbacks.current.onModeTransitioned?.(data.transition);
      }
    };

    const handleContextPreserved = (data: { conversationId: string; context: ConversationContext }) => {
      if (data.conversationId === conversationId) {
        setConversationContext(data.context);
        setContinuityScore(data.context.continuityScore);
        eventCallbacks.current.onContextPreserved?.(data.context);
      }
    };

    const handleMessageAdded = (data: { conversationId: string; message: CrossModalMessage }) => {
      if (data.conversationId === conversationId) {
        setMessageHistory(prev => [...prev, data.message]);
      }
    };

    const handleError = (data: { conversationId: string; error: any }) => {
      if (data.conversationId === conversationId) {
        setError(data.error.message || 'An error occurred');
        setIsTransitioning(false);
      }
    };

    service.current.on('modeTransitioned', handleModeTransitioned);
    service.current.on('contextPreserved', handleContextPreserved);
    service.current.on('crossModalMessageAdded', handleMessageAdded);
    service.current.on('modeTransitionError', handleError);
    service.current.on('contextPreservationError', handleError);

    return () => {
      service.current.off('modeTransitioned', handleModeTransitioned);
      service.current.off('contextPreserved', handleContextPreserved);
      service.current.off('crossModalMessageAdded', handleMessageAdded);
      service.current.off('modeTransitionError', handleError);
      service.current.off('contextPreservationError', handleError);
    };
  }, [conversationId]);

  // Actions
  const preserveContext = useCallback(async (content: string, additionalContext?: any) => {
    try {
      setError(null);
      await service.current.preserveConversationContext(
        conversationId,
        currentMode,
        content,
        additionalContext
      );

      // Refresh suggestions after context preservation
      if (enableSuggestions) {
        await refreshSuggestions();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to preserve context');
    }
  }, [conversationId, currentMode, enableSuggestions]);

  const transitionMode = useCallback(async (
    toMode: InteractionMode,
    trigger: TransitionTrigger = TransitionTrigger.MANUAL,
    reason: TransitionReason = TransitionReason.USER_INITIATED
  ): Promise<ModeTransition> => {
    setIsTransitioning(true);
    setError(null);

    try {
      const transition = await service.current.transitionMode(
        conversationId,
        currentMode,
        toMode,
        trigger,
        reason
      );

      // Refresh suggestions after mode transition
      if (enableSuggestions) {
        await refreshSuggestions();
      }

      return transition;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to transition mode');
      setIsTransitioning(false);
      throw err;
    }
  }, [conversationId, currentMode, enableSuggestions]);

  const addMessage = useCallback(async (
    message: Omit<CrossModalMessage, 'id' | 'timestamp'>
  ): Promise<CrossModalMessage> => {
    try {
      setError(null);
      const fullMessage = await service.current.addCrossModalMessage(conversationId, message);

      // Auto-preserve context if enabled
      if (autoPreserveContext) {
        await preserveContext(message.content);
      }

      return fullMessage;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add message');
      throw err;
    }
  }, [conversationId, autoPreserveContext, preserveContext]);

  const refreshSuggestions = useCallback(async () => {
    if (!enableSuggestions) return;

    try {
      const newSuggestions = await service.current.generateContextSuggestions(
        conversationId,
        currentMode
      );
      setSuggestions(newSuggestions);
      eventCallbacks.current.onSuggestionGenerated?.(newSuggestions);
    } catch (err) {
      console.error('Failed to refresh suggestions:', err);
    }
  }, [conversationId, currentMode, enableSuggestions]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Event handler setters
  const onModeTransitioned = useCallback((callback: (transition: ModeTransition) => void) => {
    eventCallbacks.current.onModeTransitioned = callback;
  }, []);

  const onContextPreserved = useCallback((callback: (context: ConversationContext) => void) => {
    eventCallbacks.current.onContextPreserved = callback;
  }, []);

  const onSuggestionGenerated = useCallback((callback: (suggestions: ConversationSuggestion[]) => void) => {
    eventCallbacks.current.onSuggestionGenerated = callback;
  }, []);

  return {
    // Context state
    conversationContext,
    currentMode,
    continuityScore,
    
    // Transition state
    isTransitioning,
    lastTransition,
    
    // Suggestions
    suggestions,
    
    // Actions
    preserveContext,
    transitionMode,
    addMessage,
    refreshSuggestions,
    
    // History
    messageHistory,
    transitionHistory,
    
    // Event handlers
    onModeTransitioned,
    onContextPreserved,
    onSuggestionGenerated,
    
    // Error state
    error,
    clearError,
  };
};

export default useCrossModalConversation;
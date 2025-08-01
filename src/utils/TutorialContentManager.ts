import { ExperienceAINiche, AnalysisType, AnalysisResult } from '../types/ExperienceAI';
import { AIPersona } from '../types/Persona';

interface TutorialContentConfig {
  niche: ExperienceAINiche;
  persona: AIPersona;
  userSkillLevel: 'beginner' | 'intermediate' | 'advanced';
  analysisResult?: AnalysisResult;
}

interface ContextualGuidance {
  instruction: string;
  encouragement: string;
  troubleshooting: string[];
  nextSteps: string[];
}

class TutorialContentManager {
  private static instance: TutorialContentManager;

  private constructor() {}

  public static getInstance(): TutorialContentManager {
    if (!TutorialContentManager.instance) {
      TutorialContentManager.instance = new TutorialContentManager();
    }
    return TutorialContentManager.instance;
  }

  /**
   * Generate contextual guidance based on current analysis results
   */
  public generateContextualGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { niche, persona, userSkillLevel, analysisResult } = config;

    // Base guidance structure
    let guidance: ContextualGuidance = {
      instruction: '',
      encouragement: '',
      troubleshooting: [],
      nextSteps: []
    };

    // Generate niche-specific content
    switch (niche.category) {
      case 'healthcare':
        guidance = this.generateHealthcareGuidance(config);
        break;
      case 'education':
        guidance = this.generateEducationGuidance(config);
        break;
      case 'programming':
        guidance = this.generateProgrammingGuidance(config);
        break;
      case 'business':
        guidance = this.generateBusinessGuidance(config);
        break;
      case 'science':
        guidance = this.generateScienceGuidance(config);
        break;
      default:
        guidance = this.generateGeneralGuidance(config);
    }

    // Personalize with Ada's characteristics
    if (persona.id === 'ada-v1') {
      guidance = this.personalizeForAda(guidance, userSkillLevel);
    }

    return guidance;
  }

  private generateHealthcareGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { userSkillLevel, analysisResult } = config;

    let instruction = '';
    let encouragement = '';
    const troubleshooting: string[] = [];
    const nextSteps: string[] = [];

    if (analysisResult?.ocrResults && analysisResult.ocrResults.length > 0) {
      // Text detected - likely medication label or medical document
      instruction = 'I can see text in the image. Let me help you identify important medical information.';
      encouragement = 'Great! Clear text makes it easier for me to help you safely.';
      
      troubleshooting.push('If text is unclear, try better lighting');
      troubleshooting.push('Hold the camera steady to avoid blur');
      troubleshooting.push('Get closer if the text is too small');
      
      nextSteps.push('Look for medication name and dosage');
      nextSteps.push('Check expiration date');
      nextSteps.push('Verify with healthcare provider if unsure');
    } else if (analysisResult?.objectDetections && analysisResult.objectDetections.length > 0) {
      // Objects detected - medical equipment or supplies
      instruction = 'I can identify medical items in the image. Let me help you understand what I see.';
      encouragement = 'Perfect positioning! I can clearly see the medical items.';
      
      troubleshooting.push('Ensure the entire item is visible');
      troubleshooting.push('Remove any obstructions');
      troubleshooting.push('Use good lighting for clear identification');
      
      nextSteps.push('Identify the medical device or supply');
      nextSteps.push('Check for any usage instructions');
      nextSteps.push('Consult healthcare provider for proper use');
    } else {
      // Low confidence or no clear detection
      instruction = 'Let me help you capture medical information clearly and safely.';
      encouragement = 'Take your time - accuracy is important for medical information.';
      
      troubleshooting.push('Ensure good lighting conditions');
      troubleshooting.push('Hold the camera steady');
      troubleshooting.push('Get the right distance from the subject');
      
      nextSteps.push('Position the medical item clearly in view');
      nextSteps.push('Focus on text or labels if present');
      nextSteps.push('Remember: I provide information, not medical advice');
    }

    // Adjust for skill level
    if (userSkillLevel === 'beginner') {
      instruction = 'Don\'t worry - I\'ll guide you step by step. ' + instruction;
      troubleshooting.unshift('Take your time and don\'t rush');
    } else if (userSkillLevel === 'advanced') {
      nextSteps.push('Consider cross-referencing with medical databases');
      nextSteps.push('Document findings for healthcare provider review');
    }

    return { instruction, encouragement, troubleshooting, nextSteps };
  }

  private generateEducationGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { userSkillLevel, analysisResult } = config;

    let instruction = '';
    let encouragement = '';
    const troubleshooting: string[] = [];
    const nextSteps: string[] = [];

    if (analysisResult?.ocrResults && analysisResult.ocrResults.length > 0) {
      // Educational text detected
      const hasNumbers = analysisResult.ocrResults.some(ocr => /\d/.test(ocr.text));
      const hasMathSymbols = analysisResult.ocrResults.some(ocr => /[+\-*/=()]/.test(ocr.text));

      if (hasNumbers && hasMathSymbols) {
        instruction = 'I can see a math problem! Let me help you work through it step by step.';
        encouragement = 'Excellent! The mathematical expressions are clear and ready for analysis.';
        nextSteps.push('Identify the type of problem (algebra, geometry, etc.)');
        nextSteps.push('Break down the problem into smaller steps');
        nextSteps.push('Work through each step methodically');
      } else {
        instruction = 'I can see educational text. Let me help you understand and analyze it.';
        encouragement = 'Great capture! The text is clear and readable.';
        nextSteps.push('Identify key concepts and terms');
        nextSteps.push('Look for main ideas and supporting details');
        nextSteps.push('Consider how this relates to your learning goals');
      }

      troubleshooting.push('If text is blurry, hold the camera steadier');
      troubleshooting.push('Ensure all parts of the problem are visible');
      troubleshooting.push('Use better lighting if text is hard to read');
    } else {
      instruction = 'Let me help you capture your educational material clearly.';
      encouragement = 'Learning is a journey - let\'s take it one step at a time!';
      
      troubleshooting.push('Make sure the entire problem or text is in frame');
      troubleshooting.push('Use good lighting to avoid shadows');
      troubleshooting.push('Keep the camera parallel to the page');
      
      nextSteps.push('Position your study material clearly');
      nextSteps.push('Focus on one problem or concept at a time');
      nextSteps.push('Ask questions about anything unclear');
    }

    // Skill level adjustments
    if (userSkillLevel === 'beginner') {
      encouragement = 'You\'re doing great! Every expert was once a beginner. ' + encouragement;
      nextSteps.unshift('Don\'t worry about making mistakes - they help us learn');
    } else if (userSkillLevel === 'advanced') {
      nextSteps.push('Consider alternative solution methods');
      nextSteps.push('Think about real-world applications');
    }

    return { instruction, encouragement, troubleshooting, nextSteps };
  }

  private generateProgrammingGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { userSkillLevel, analysisResult } = config;

    let instruction = '';
    let encouragement = '';
    const troubleshooting: string[] = [];
    const nextSteps: string[] = [];

    if (analysisResult?.ocrResults && analysisResult.ocrResults.length > 0) {
      // Code detected
      const codeText = analysisResult.ocrResults.map(ocr => ocr.text).join(' ');
      const hasCodeKeywords = /\b(function|class|if|else|for|while|return|import|def|var|let|const)\b/i.test(codeText);
      const hasBrackets = /[{}()\[\]]/.test(codeText);

      if (hasCodeKeywords && hasBrackets) {
        instruction = 'I can see code! Let me help you review and understand it.';
        encouragement = 'Perfect! The code structure is clearly visible and ready for analysis.';
        nextSteps.push('Identify the programming language');
        nextSteps.push('Analyze the code structure and logic');
        nextSteps.push('Look for potential improvements or issues');
        nextSteps.push('Consider best practices and conventions');
      } else {
        instruction = 'I can see some text that might be code. Let me help you capture it better.';
        encouragement = 'Good start! Let\'s make sure I can see all the important code elements.';
        nextSteps.push('Ensure all code lines are visible');
        nextSteps.push('Check that indentation is clear');
        nextSteps.push('Make sure brackets and symbols are readable');
      }

      troubleshooting.push('Ensure proper indentation is visible');
      troubleshooting.push('Make sure all brackets and symbols are clear');
      troubleshooting.push('Use good contrast between code and background');
    } else {
      instruction = 'Let me help you capture your code clearly for review.';
      encouragement = 'Code review is essential for writing better programs!';
      
      troubleshooting.push('Position the camera to show complete code blocks');
      troubleshooting.push('Ensure good lighting for syntax visibility');
      troubleshooting.push('Include line numbers if available');
      
      nextSteps.push('Capture the complete function or code block');
      nextSteps.push('Focus on one logical section at a time');
      nextSteps.push('Include any error messages if present');
    }

    // Skill level adjustments
    if (userSkillLevel === 'beginner') {
      encouragement = 'Every programmer started where you are now. ' + encouragement;
      nextSteps.unshift('Focus on understanding the basic structure first');
    } else if (userSkillLevel === 'advanced') {
      nextSteps.push('Consider architectural patterns and design principles');
      nextSteps.push('Evaluate performance and scalability implications');
      nextSteps.push('Think about testing and maintainability');
    }

    return { instruction, encouragement, troubleshooting, nextSteps };
  }

  private generateBusinessGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { userSkillLevel, analysisResult } = config;

    let instruction = '';
    let encouragement = '';
    const troubleshooting: string[] = [];
    const nextSteps: string[] = [];

    if (analysisResult?.ocrResults && analysisResult.ocrResults.length > 0) {
      // Business document detected
      const text = analysisResult.ocrResults.map(ocr => ocr.text).join(' ');
      const hasNumbers = /\d+/.test(text);
      const hasPercentages = /%/.test(text);
      const hasCurrency = /[$€£¥]/.test(text);

      if (hasNumbers && (hasPercentages || hasCurrency)) {
        instruction = 'I can see business data with financial information. Let me help you analyze it.';
        encouragement = 'Excellent! The financial data is clearly visible and ready for analysis.';
        nextSteps.push('Identify key performance indicators (KPIs)');
        nextSteps.push('Look for trends and patterns in the data');
        nextSteps.push('Compare against benchmarks or targets');
        nextSteps.push('Consider the business implications');
      } else if (hasNumbers) {
        instruction = 'I can see numerical data. Let me help you understand what these numbers mean.';
        encouragement = 'Great! The data is clear and ready for business analysis.';
        nextSteps.push('Identify what each number represents');
        nextSteps.push('Look for relationships between data points');
        nextSteps.push('Consider the time period and context');
      } else {
        instruction = 'I can see business text. Let me help you extract key information.';
        encouragement = 'Perfect! The document text is clear and readable.';
        nextSteps.push('Identify key business concepts and terms');
        nextSteps.push('Look for action items and decisions');
        nextSteps.push('Note important dates and deadlines');
      }

      troubleshooting.push('Ensure all charts and graphs are fully visible');
      troubleshooting.push('Make sure numerical data is clearly readable');
      troubleshooting.push('Include legends and labels if present');
    } else {
      instruction = 'Let me help you capture your business document for analysis.';
      encouragement = 'Business analysis starts with good data capture!';
      
      troubleshooting.push('Ensure the entire document or chart is visible');
      troubleshooting.push('Use good lighting to avoid glare on papers');
      troubleshooting.push('Keep the camera parallel to the document');
      
      nextSteps.push('Position the business document clearly');
      nextSteps.push('Focus on charts, graphs, or key data sections');
      nextSteps.push('Include any relevant context or headers');
    }

    // Skill level adjustments
    if (userSkillLevel === 'beginner') {
      encouragement = 'Business analysis skills develop with practice. ' + encouragement;
      nextSteps.unshift('Start by identifying the type of business document');
    } else if (userSkillLevel === 'advanced') {
      nextSteps.push('Consider strategic implications and recommendations');
      nextSteps.push('Think about stakeholder impact and communication');
      nextSteps.push('Evaluate data quality and reliability');
    }

    return { instruction, encouragement, troubleshooting, nextSteps };
  }

  private generateScienceGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { userSkillLevel, analysisResult } = config;

    let instruction = '';
    let encouragement = '';
    const troubleshooting: string[] = [];
    const nextSteps: string[] = [];

    if (analysisResult?.objectDetections && analysisResult.objectDetections.length > 0) {
      // Scientific equipment detected
      instruction = 'I can see scientific equipment! Let me help you understand your experimental setup.';
      encouragement = 'Excellent! The experimental setup is clearly visible for analysis.';
      
      nextSteps.push('Identify each piece of equipment and its purpose');
      nextSteps.push('Check the experimental configuration');
      nextSteps.push('Verify measurement tools are properly calibrated');
      nextSteps.push('Document the experimental conditions');
      
      troubleshooting.push('Ensure all equipment is clearly visible');
      troubleshooting.push('Include measurement scales and displays');
      troubleshooting.push('Show connections between equipment pieces');
    } else if (analysisResult?.ocrResults && analysisResult.ocrResults.length > 0) {
      // Scientific data or measurements detected
      const text = analysisResult.ocrResults.map(ocr => ocr.text).join(' ');
      const hasUnits = /\b(mm|cm|m|kg|g|°C|°F|V|A|Hz|mol|L)\b/.test(text);
      const hasNumbers = /\d+/.test(text);

      if (hasNumbers && hasUnits) {
        instruction = 'I can see scientific measurements with units! Let me help you analyze the data.';
        encouragement = 'Perfect! The measurements are clear and include proper units.';
        nextSteps.push('Verify the measurement units are correct');
        nextSteps.push('Check for measurement precision and accuracy');
        nextSteps.push('Consider experimental error and uncertainty');
        nextSteps.push('Compare with expected or theoretical values');
      } else {
        instruction = 'I can see scientific text. Let me help you understand the content.';
        encouragement = 'Great! The scientific information is clearly readable.';
        nextSteps.push('Identify key scientific concepts and principles');
        nextSteps.push('Look for hypotheses and conclusions');
        nextSteps.push('Note experimental procedures and methods');
      }

      troubleshooting.push('Ensure measurement displays are clearly visible');
      troubleshooting.push('Include unit labels and scale markings');
      troubleshooting.push('Capture any error indicators or warnings');
    } else {
      instruction = 'Let me help you capture your scientific work clearly.';
      encouragement = 'Scientific observation and documentation are crucial skills!';
      
      troubleshooting.push('Position equipment or data clearly in view');
      troubleshooting.push('Use adequate lighting for clear visibility');
      troubleshooting.push('Include relevant scales and reference points');
      
      nextSteps.push('Focus on experimental setup or data displays');
      nextSteps.push('Capture measurement tools and their readings');
      nextSteps.push('Document experimental conditions and variables');
    }

    // Skill level adjustments
    if (userSkillLevel === 'beginner') {
      encouragement = 'Science is about curiosity and careful observation. ' + encouragement;
      nextSteps.unshift('Start by identifying what you\'re measuring or observing');
    } else if (userSkillLevel === 'advanced') {
      nextSteps.push('Consider statistical significance and error analysis');
      nextSteps.push('Think about experimental design and controls');
      nextSteps.push('Evaluate reproducibility and validity');
    }

    return { instruction, encouragement, troubleshooting, nextSteps };
  }

  private generateGeneralGuidance(config: TutorialContentConfig): ContextualGuidance {
    const { userSkillLevel, analysisResult } = config;

    let instruction = 'Let me help you explore what I can see and understand.';
    let encouragement = 'Great! I\'m ready to help you analyze whatever you\'d like to show me.';
    const troubleshooting: string[] = [
      'Ensure good lighting for clear visibility',
      'Hold the camera steady to avoid blur',
      'Get the right distance from your subject'
    ];
    const nextSteps: string[] = [
      'Point the camera at objects, text, or scenes',
      'Try different types of content to see what I can identify',
      'Ask me questions about what I see'
    ];

    if (analysisResult) {
      if (analysisResult.ocrResults && analysisResult.ocrResults.length > 0) {
        instruction = 'I can see text! Let me help you read and understand it.';
        encouragement = 'Perfect! The text is clear and ready for analysis.';
        nextSteps.unshift('I can read this text aloud if you\'d like');
      } else if (analysisResult.objectDetections && analysisResult.objectDetections.length > 0) {
        instruction = 'I can identify objects in the image! Let me tell you what I see.';
        encouragement = 'Excellent! The objects are clearly visible for identification.';
        nextSteps.unshift('I can describe the objects and their relationships');
      } else if (analysisResult.sceneUnderstanding) {
        instruction = 'I can understand the overall scene! Let me describe what\'s happening.';
        encouragement = 'Wonderful! I can see the bigger picture of what\'s in the image.';
        nextSteps.unshift('I can provide context about the scene and environment');
      }
    }

    // Skill level adjustments
    if (userSkillLevel === 'beginner') {
      encouragement = 'Welcome! I\'m here to help you discover what AI can do. ' + encouragement;
      nextSteps.unshift('Start with simple, everyday objects to see how I work');
    } else if (userSkillLevel === 'advanced') {
      nextSteps.push('Try complex scenes with multiple elements');
      nextSteps.push('Experiment with different lighting and angles');
      nextSteps.push('Test the limits of what I can analyze');
    }

    return { instruction, encouragement, troubleshooting, nextSteps };
  }

  private personalizeForAda(guidance: ContextualGuidance, skillLevel: string): ContextualGuidance {
    // Add Ada's nurturing and confident personality to the guidance
    const personalizedGuidance = { ...guidance };

    // Make instructions more nurturing and supportive
    personalizedGuidance.instruction = this.addAdaPersonality(guidance.instruction);
    personalizedGuidance.encouragement = this.addAdaEncouragement(guidance.encouragement, skillLevel);

    return personalizedGuidance;
  }

  private addAdaPersonality(instruction: string): string {
    const adaPhrases = [
      'Let me help you with this',
      'I\'m here to guide you through',
      'Together, we can',
      'I\'ll support you as we'
    ];

    const randomPhrase = adaPhrases[Math.floor(Math.random() * adaPhrases.length)];
    return `${randomPhrase} - ${instruction.toLowerCase()}`;
  }

  private addAdaEncouragement(encouragement: string, skillLevel: string): string {
    let adaEncouragement = encouragement;

    if (skillLevel === 'beginner') {
      adaEncouragement = `You're doing wonderfully! ${encouragement} I believe in your ability to learn and grow.`;
    } else if (skillLevel === 'intermediate') {
      adaEncouragement = `I'm impressed with your progress! ${encouragement} You're developing great skills.`;
    } else {
      adaEncouragement = `Your expertise shows! ${encouragement} I enjoy working with someone so capable.`;
    }

    return adaEncouragement;
  }

  /**
   * Generate adaptive hints based on user performance
   */
  public generateAdaptiveHints(
    niche: ExperienceAINiche,
    failureCount: number,
    lastError: string
  ): string[] {
    const hints: string[] = [];

    // Base hints for common issues
    if (failureCount === 1) {
      hints.push('Take your time - there\'s no rush');
      hints.push('Make sure you have good lighting');
    } else if (failureCount === 2) {
      hints.push('Try adjusting your camera angle');
      hints.push('Get a bit closer or further from your subject');
    } else if (failureCount >= 3) {
      hints.push('Let\'s try a different approach');
      hints.push('Would you like me to guide you step by step?');
    }

    // Niche-specific hints
    switch (niche.category) {
      case 'healthcare':
        hints.push('For medication labels, ensure the text is clearly visible');
        hints.push('Remember: I provide information, not medical advice');
        break;
      case 'education':
        hints.push('For math problems, make sure all symbols are clear');
        hints.push('Include the complete problem in the frame');
        break;
      case 'programming':
        hints.push('Ensure code indentation is visible');
        hints.push('Include complete functions or code blocks');
        break;
      case 'business':
        hints.push('For charts, include legends and axis labels');
        hints.push('Make sure all numerical data is readable');
        break;
      case 'science':
        hints.push('Include measurement scales and units');
        hints.push('Show the complete experimental setup');
        break;
    }

    return hints;
  }
}

export default TutorialContentManager;
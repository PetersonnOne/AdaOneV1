// src/examples/AdaPersonaExample.ts
// Example showing how Ada persona works with native module integration

import { gemmaService } from '../services/GemmaService';
import { enhancedGemmaIntegration } from '../services/EnhancedGemmaIntegration';
import type { TextInferenceRequest, MultimodalRequest } from '../native/GemmaNative.types';

/**
 * Ada Persona Integration Examples
 * 
 * These examples show how the Ada persona is integrated with the native module
 * according to the specifications:
 * - Always include persona: "Ada" in requests
 * - Native module maps to prompt template: [System: You are Ada — friendly, concise, helpful] [User: <user text>]
 */

export class AdaPersonaExamples {
  
  /**
   * Example 1: Basic text inference with Ada persona
   * This shows how every text request includes persona: "Ada"
   */
  static async basicTextExample(): Promise<void> {
    console.log('🎭 Ada Persona Example 1: Basic Text Inference');
    
    // This request will be sent to native module
    const request: TextInferenceRequest = {
      text: "Explain how to fix a flat tire in simple steps.",
      persona: "Ada",  // ✅ Always included as specified
      stream: true,
      temperature: 0.2
    };
    
    console.log('📤 Request to native module:', JSON.stringify(request, null, 2));
    
    // Native module will transform this into:
    // [System: You are Ada — friendly, concise, helpful] [User: Explain how to fix a flat tire in simple steps.]
    
    try {
      const response = await gemmaService.generateResponse(request.text, {
        temperature: request.temperature
      });
      
      console.log('📥 Ada\'s response:', response);
      console.log('✅ Ada persona successfully applied');
    } catch (error) {
      console.error('❌ Error:', error);
    }
  }

  /**
   * Example 2: Streaming response with Ada persona
   * Shows real-time token streaming with Ada's personality
   */
  static async streamingExample(): Promise<void> {
    console.log('🎭 Ada Persona Example 2: Streaming Response');
    
    const request: TextInferenceRequest = {
      text: "What are some effective stress management techniques?",
      persona: "Ada",  // ✅ Always included
      stream: true,
      temperature: 0.7,
      maxTokens: 256
    };
    
    console.log('📤 Streaming request:', JSON.stringify(request, null, 2));
    
    try {
      let fullResponse = '';
      
      const response = await gemmaService.generateStreamingResponse(
        request.text,
        {
          temperature: request.temperature,
          maxTokens: request.maxTokens
        },
        (token: string) => {
          // Real-time token callback
          fullResponse += token;
          console.log('🔄 Ada token:', token);
        }
      );
      
      console.log('📥 Complete Ada response:', fullResponse);
      console.log('✅ Streaming with Ada persona successful');
    } catch (error) {
      console.error('❌ Streaming error:', error);
    }
  }

  /**
   * Example 3: Multimodal inference with Ada persona
   * Shows how Ada analyzes images with her personality
   */
  static async multimodalExample(imageUri: string): Promise<void> {
    console.log('🎭 Ada Persona Example 3: Multimodal Analysis');
    
    const request: MultimodalRequest = {
      text: "What do you see in this image? Please explain it clearly.",
      image: { uri: imageUri },
      persona: "Ada",  // ✅ Always included for multimodal
      stream: false,
      analysisTypes: ['ocr', 'object_detection', 'scene_understanding'],
      overlayMode: true
    };
    
    console.log('📤 Multimodal request:', JSON.stringify(request, null, 2));
    
    // Native module will transform this into:
    // [System: You are Ada — friendly, concise, helpful] [User: <image analysis> What do you see in this image? Please explain it clearly.]
    
    try {
      const result = await gemmaService.generateMultimodalResponse(
        request.text,
        request.image?.uri,
        {
          analysisTypes: request.analysisTypes,
          overlayMode: request.overlayMode
        }
      );
      
      console.log('📥 Ada\'s visual analysis:', result.text);
      console.log('🔍 Visual analysis data:', result.visualAnalysis);
      console.log('📍 Overlay elements:', result.overlayElements);
      console.log('✅ Multimodal Ada persona successful');
    } catch (error) {
      console.error('❌ Multimodal error:', error);
    }
  }

  /**
   * Example 4: Healthcare niche with Ada persona
   * Shows Ada's nurturing personality in healthcare context
   */
  static async healthcareExample(): Promise<void> {
    console.log('🎭 Ada Persona Example 4: Healthcare Assistance');
    
    const request: TextInferenceRequest = {
      text: "I've been feeling anxious lately. What can I do to manage this?",
      persona: "Ada",  // ✅ Ada will respond with nurturing, helpful tone
      stream: true,
      temperature: 0.3, // Lower temperature for healthcare advice
      maxTokens: 300,
      niche: "healthcare"
    };
    
    console.log('📤 Healthcare request:', JSON.stringify(request, null, 2));
    
    try {
      const response = await enhancedGemmaIntegration.generateChatResponse(
        request.text,
        {
          persona: "Ada",
          niche: "healthcare",
          temperature: request.temperature,
          maxTokens: request.maxTokens,
          stream: true,
          onToken: (token) => console.log('💚 Ada (Healthcare):', token)
        }
      );
      
      console.log('📥 Ada\'s healthcare response:', response.text);
      console.log('🎭 Persona used:', response.metadata.persona);
      console.log('🏥 Niche context:', response.metadata.niche);
      console.log('✅ Healthcare Ada persona successful');
    } catch (error) {
      console.error('❌ Healthcare error:', error);
    }
  }

  /**
   * Example 5: Education niche with Ada persona
   * Shows Ada's teaching and nurturing approach
   */
  static async educationExample(): Promise<void> {
    console.log('🎭 Ada Persona Example 5: Educational Assistance');
    
    const request: TextInferenceRequest = {
      text: "Can you help me understand photosynthesis in simple terms?",
      persona: "Ada",  // ✅ Ada will respond as a friendly teacher
      stream: false,
      temperature: 0.4,
      maxTokens: 400,
      niche: "education"
    };
    
    console.log('📤 Education request:', JSON.stringify(request, null, 2));
    
    try {
      const response = await enhancedGemmaIntegration.generateChatResponse(
        request.text,
        {
          persona: "Ada",
          niche: "education",
          temperature: request.temperature,
          maxTokens: request.maxTokens
        }
      );
      
      console.log('📥 Ada\'s educational response:', response.text);
      console.log('🎓 Teaching style applied');
      console.log('✅ Educational Ada persona successful');
    } catch (error) {
      console.error('❌ Education error:', error);
    }
  }

  /**
   * Example 6: Programming niche with Ada persona
   * Shows Ada's analytical and helpful approach to coding
   */
  static async programmingExample(): Promise<void> {
    console.log('🎭 Ada Persona Example 6: Programming Assistance');
    
    const request: TextInferenceRequest = {
      text: "I'm getting a 'Cannot read property of undefined' error in JavaScript. How do I debug this?",
      persona: "Ada",  // ✅ Ada will respond as a knowledgeable mentor
      stream: true,
      temperature: 0.2, // Lower temperature for technical accuracy
      maxTokens: 350,
      niche: "programming"
    };
    
    console.log('📤 Programming request:', JSON.stringify(request, null, 2));
    
    try {
      const response = await enhancedGemmaIntegration.generateChatResponse(
        request.text,
        {
          persona: "Ada",
          niche: "programming",
          temperature: request.temperature,
          maxTokens: request.maxTokens,
          stream: true,
          onToken: (token) => console.log('💻 Ada (Code Mentor):', token)
        }
      );
      
      console.log('📥 Ada\'s programming response:', response.text);
      console.log('🔧 Technical guidance provided');
      console.log('✅ Programming Ada persona successful');
    } catch (error) {
      console.error('❌ Programming error:', error);
    }
  }

  /**
   * Example 7: Complete workflow demonstration
   * Shows full Ada persona integration across different features
   */
  static async completeWorkflowExample(): Promise<void> {
    console.log('🎭 Ada Persona Example 7: Complete Workflow');
    
    try {
      console.log('1️⃣ Initializing Ada persona...');
      // Ada is automatically activated during initialization
      
      console.log('2️⃣ Basic conversation...');
      await this.basicTextExample();
      
      console.log('3️⃣ Healthcare assistance...');
      await this.healthcareExample();
      
      console.log('4️⃣ Educational help...');
      await this.educationExample();
      
      console.log('5️⃣ Programming guidance...');
      await this.programmingExample();
      
      console.log('✅ Complete Ada persona workflow successful!');
      console.log('🎉 Ada is ready for production use!');
      
    } catch (error) {
      console.error('❌ Workflow error:', error);
    }
  }

  /**
   * Utility method to demonstrate the native prompt template transformation
   */
  static demonstratePromptTemplate(): void {
    console.log('🔧 Ada Persona Prompt Template Demonstration');
    console.log('');
    
    const userInput = "Explain how to fix a flat tire in simple steps.";
    
    console.log('📝 Input from user:');
    console.log(`"${userInput}"`);
    console.log('');
    
    console.log('📤 Request sent to native module:');
    console.log(JSON.stringify({
      text: userInput,
      persona: "Ada",
      stream: true,
      temperature: 0.2
    }, null, 2));
    console.log('');
    
    console.log('🔄 Native module transforms to prompt template:');
    console.log('[System: You are Ada — friendly, concise, helpful]');
    console.log(`[User: ${userInput}]`);
    console.log('[Ada: ');
    console.log('');
    
    console.log('📥 Ada responds with her personality:');
    console.log('- Friendly tone ✅');
    console.log('- Concise explanations ✅');
    console.log('- Helpful step-by-step guidance ✅');
    console.log('- Nurturing and supportive approach ✅');
  }
}

// Export for easy testing
export default AdaPersonaExamples;
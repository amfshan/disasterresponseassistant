import { GoogleGenAI, Type, Chat } from "@google/genai";
import type { AnalysisResult, ChatMessage } from '../types';
import { fileToBase64 } from '../utils/fileUtils';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
let chatSession: Chat | null = null;

const analysisResponseSchema = {
    type: Type.OBJECT,
    properties: {
        damageAssessment: {
            type: Type.STRING,
            description: "A detailed summary of the observed damage based on the image(s) and text. Synthesize information from all images provided."
        },
        severity: {
            type: Type.STRING,
            enum: ['Low', 'Medium', 'High', 'Critical'],
            description: "An assessment of the overall severity of the damage."
        },
        actionableGuidance: {
            type: Type.ARRAY,
            items: { 
                type: Type.STRING 
            },
            description: "A list of 3-5 immediate, safe steps the user should take. Prioritize personal safety."
        },
        beforeImagePrompt: {
            type: Type.STRING,
            description: "A descriptive prompt for an image generation model to create a picture of this location *before* the disaster. Should be detailed and realistic."
        },
    },
    required: ['damageAssessment', 'severity', 'actionableGuidance', 'beforeImagePrompt']
};


export const analyzeDamage = async (
    imageFiles: File[], 
    description: string, 
    location: { lat: number; lng: number } | null
): Promise<AnalysisResult> => {
  try {
    const imageParts = await Promise.all(imageFiles.map(async (file) => {
      const base64 = await fileToBase64(file);
      return {
        inlineData: {
          mimeType: file.type,
          data: base64,
        },
      };
    }));

    const locationText = location
      ? `\nUser's Location (Latitude, Longitude): "${location.lat}, ${location.lng}"`
      : '';

    const textPart = {
      text: `Analyze the provided image(s) and the user's description of a disaster situation to create a cohesive report. ${locationText}\nUser Description: "${description || 'No description provided.'}"`
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{ role: 'user', parts: [...imageParts, textPart] }],
        config: {
            systemInstruction: "You are an AI assistant for disaster response. Your task is to analyze images and descriptions of damage. Provide a clear, concise, and accurate assessment to help users understand the situation and take immediate, safe actions. Your response must be in JSON format.",
            responseMimeType: 'application/json',
            responseSchema: analysisResponseSchema,
        }
    });
    
    const responseText = response.text.trim();
    return JSON.parse(responseText) as AnalysisResult;

  } catch (error) {
    console.error("Error analyzing damage:", error);
    throw new Error("Failed to get analysis from AI. The model may be unable to process the request.");
  }
};

export const generateBeforeImage = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: `${prompt}, realistic photo, pre-disaster, undamaged`,
            config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '16:9',
            },
        });
    
        if (response.generatedImages && response.generatedImages.length > 0) {
            const base64ImageBytes = response.generatedImages[0].image.imageBytes;
            return `data:image/jpeg;base64,${base64ImageBytes}`;
        } else {
            throw new Error('No image was generated.');
        }

    } catch(error) {
        console.error("Error generating 'before' image:", error);
        throw new Error("Failed to generate the pre-disaster visualization.");
    }
};

export const startChat = (initialContext: AnalysisResult) => {
    const history: ChatMessage[] = [
        {
            role: 'user',
            text: `Here is the initial damage assessment based on my uploaded photos and description. Please use this as context for our conversation:
            - Severity: ${initialContext.severity}
            - Assessment: ${initialContext.damageAssessment}
            - My Immediate Guidance: ${initialContext.actionableGuidance.join(', ')}`
        },
        {
            role: 'model',
            text: "I understand the situation. I'm ready to help. Please ask me any follow-up questions you have about what to do next, how to stay safe, or specific details about the damage."
        }
    ];

    chatSession = ai.chats.create({
        model: 'gemini-2.5-flash',
        history: history.map(msg => ({
            role: msg.role,
            parts: [{ text: msg.text }],
        })),
        config: {
            systemInstruction: 'You are a helpful and empathetic AI assistant for disaster response. Your role is to answer follow-up questions from a user who has just received an initial damage assessment. Be concise, clear, and prioritize safety. Use the context of the initial assessment to provide relevant answers.'
        }
    });
};

export const sendMessageStream = async (message: string) => {
    if (!chatSession) {
        throw new Error("Chat session not initialized.");
    }
    try {
        const responseStream = await chatSession.sendMessageStream({ message });
        return responseStream;
    } catch (error) {
        console.error("Error sending message:", error);
        throw new Error("Failed to get response from the chat AI.");
    }
};

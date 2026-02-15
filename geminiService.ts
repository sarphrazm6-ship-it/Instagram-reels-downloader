
import { GoogleGenAI, Type } from "@google/genai";
import { ReelMetadata } from "../types";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async analyzeLink(link: string): Promise<ReelMetadata | null> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Analyze this Instagram link: ${link}. 
        If it looks like a valid Instagram Reel URL, provide simulated metadata. 
        If it is invalid, return an error structure.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isValid: { type: Type.BOOLEAN },
              title: { type: Type.STRING },
              creator: { type: Type.STRING },
              duration: { type: Type.STRING },
              thumbnail: { type: Type.STRING },
              videoUrl: { type: Type.STRING }
            },
            required: ["isValid"]
          }
        }
      });

      const data = JSON.parse(response.text || '{}');
      
      if (!data.isValid) return null;

      return {
        title: data.title || "Instagram Reel",
        creator: data.creator || "Unknown Creator",
        duration: data.duration || "0:15",
        thumbnail: data.thumbnail || "https://picsum.photos/400/600",
        videoUrl: data.videoUrl || "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
      };
    } catch (error) {
      console.error("Gemini Error:", error);
      return null;
    }
  }
}

export const geminiService = new GeminiService();

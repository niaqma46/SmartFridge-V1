import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface PredictionResult {
  status: string;
  risk: 'low' | 'medium' | 'high';
  recommendation: string;
}

export interface Recipe {
  name: string;
  imageDescription: string;
  ingredients: string[];
  steps: string[];
}

export const aiService = {
  /**
   * Scans an image for an expiry date using Gemini
   */
  async scanExpiryDate(base64Image: string): Promise<Date | null> {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: "Look at this food packaging image and extract the expiry date. Return ONLY the date in YYYY-MM-DD format. If no date is found, return 'null'." },
              { inlineData: { data: base64Image.split(',')[1] || base64Image, mimeType: "image/jpeg" } }
            ]
          }
        ],
      });

      const text = response.text?.trim();
      if (!text || text === 'null') return null;
      
      const date = new Date(text);
      return isNaN(date.getTime()) ? null : date;
    } catch (error) {
      console.error("OCR Error:", error);
      return null;
    }
  },

  /**
   * Analyzes an image to detect food items/ingredients
   */
  async analyzeFridgeImage(base64Image: string): Promise<{ name: string; category: string }[]> {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: "Analyze this image of a fridge or groceries. Identify all food items and their categories. Return a JSON list of objects with 'name' and 'category' (choose from: Vegetables, Fruits, Meat, Seafood, Dairy, Others)." },
              { inlineData: { data: base64Image.split(',')[1] || base64Image, mimeType: "image/jpeg" } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                category: { type: Type.STRING, enum: ["Vegetables", "Fruits", "Meat", "Seafood", "Dairy", "Others"] }
              },
              required: ["name", "category"]
            }
          }
        }
      });

      return JSON.parse(response.text || '[]') as { name: string; category: string }[];
    } catch (error) {
      console.error("Image Analysis Error:", error);
      return [];
    }
  },

  /**
   * Predicts freshness and provides recommendations
   */
  async predictFreshness(item: {
    name: string;
    category: string;
    expiryDate: Date;
    addedDate: Date;
    isOpened: boolean;
    storageType: string;
  }): Promise<PredictionResult> {
    try {
      const prompt = `
        Analyze the freshness of this food item:
        Name: ${item.name}
        Category: ${item.category}
        Added Date: ${item.addedDate.toISOString()}
        Expiry Date: ${item.expiryDate.toISOString()}
        Status: ${item.isOpened ? 'Opened' : 'Unopened'}
        Storage: ${item.storageType}

        Provide a freshness prediction in JSON format with fields:
        "status": A short description of current freshness (e.g., "Highly Fresh", "Slightly Wilted", "Consume within 24h").
        "risk": "low", "medium", or "high".
        "recommendation": A specific action recommendation (e.g., "Freeze now", "Perfect for tonight", "Discard").
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING },
              risk: { type: Type.STRING, enum: ["low", "medium", "high"] },
              recommendation: { type: Type.STRING }
            },
            required: ["status", "risk", "recommendation"]
          }
        }
      });

      return JSON.parse(response.text || '{}') as PredictionResult;
    } catch (error) {
      console.error("Prediction Error:", error);
      return {
        status: "Unknown",
        risk: "medium",
        recommendation: "Use judgment"
      };
    }
  },

  /**
   * Suggests recipes based on available items
   */
  async suggestRecipes(items: string[]): Promise<Recipe[]> {
    try {
      const prompt = `
        Based on these available ingredients: ${items.join(', ')}, 
        suggest 3 simple recipes. 
        Return a list of JSON objects with fields:
        "name": Recipe name
        "imageDescription": Brief description of how the food looks
        "ingredients": List of needed ingredients (highlight which ones are already available)
        "steps": List of cooking steps
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                imageDescription: { type: Type.STRING },
                ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                steps: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["name", "imageDescription", "ingredients", "steps"]
            }
          }
        }
      });

      return JSON.parse(response.text || '[]') as Recipe[];
    } catch (error) {
      console.error("Recipe Error:", error);
      return [];
    }
  }
};

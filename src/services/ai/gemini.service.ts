import { GoogleGenAI } from "@google/genai";

export class GeminiConfigurationError extends Error {
  constructor(message = "GEMINI_API_KEY non configurée ou invalide dans l'environnement.") {
    super(message);
    this.name = "GeminiConfigurationError";
  }
}

export class GeminiApiError extends Error {
  constructor(message: string, public readonly originalError?: unknown) {
    super(message);
    this.name = "GeminiApiError";
  }
}

export interface GeminiGenerateOptions {
  prompt: string;
  systemInstruction?: string;
  responseMimeType?: "text/plain" | "application/json";
  temperature?: number;
}

export interface IGeminiService {
  isConfigured(): boolean;
  getModelName(): string;
  generateText(prompt: string, systemInstruction?: string): Promise<string>;
  generateStructuredJson<T>(prompt: string, systemInstruction?: string): Promise<T>;
}

export class GeminiService implements IGeminiService {
  private client: GoogleGenAI | null = null;
  private readonly modelName: string;
  private readonly configured: boolean;

  constructor(apiKeyOverride?: string, modelOverride?: string) {
    const apiKey = apiKeyOverride ?? process.env.GEMINI_API_KEY;
    this.modelName = modelOverride ?? process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";

    const isPlaceholder = !apiKey ||
      apiKey === "your_gemini_api_key" ||
      apiKey === "placeholder_gemini_api_key" ||
      apiKey.trim().length === 0;

    if (!isPlaceholder && apiKey) {
      try {
        this.client = new GoogleGenAI({ apiKey: apiKey.trim() });
        this.configured = true;
      } catch (err) {
        this.configured = false;
        this.client = null;
      }
    } else {
      this.configured = false;
      this.client = null;
    }
  }

  isConfigured(): boolean {
    return this.configured && this.client !== null;
  }

  getModelName(): string {
    return this.modelName;
  }

  async generateText(prompt: string, systemInstruction?: string): Promise<string> {
    if (!this.isConfigured() || !this.client) {
      throw new GeminiConfigurationError();
    }

    try {
      const response = await this.client.models.generateContent({
        model: this.modelName,
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.1,
        },
      });

      const text = response.text;
      if (!text || text.trim().length === 0) {
        throw new GeminiApiError("Réponse textuelle vide reçue de Google Gemini.");
      }

      return text.trim();
    } catch (err: any) {
      if (err instanceof GeminiApiError || err instanceof GeminiConfigurationError) {
        throw err;
      }

      // Sanitize error message to ensure no sensitive credentials leak
      const safeMessage = (err?.message || "Erreur inconnue de l'API Gemini").replace(
        /key=[^&]+/gi,
        "key=***"
      );
      throw new GeminiApiError(`Échec de l'appel API Google Gemini (${this.modelName}) : ${safeMessage}`, err);
    }
  }

  async generateStructuredJson<T>(prompt: string, systemInstruction?: string): Promise<T> {
    if (!this.isConfigured() || !this.client) {
      throw new GeminiConfigurationError();
    }

    try {
      const response = await this.client.models.generateContent({
        model: this.modelName,
        contents: prompt,
        config: {
          systemInstruction: systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.1,
        },
      });

      const rawJson = response.text;
      if (!rawJson || rawJson.trim().length === 0) {
        throw new GeminiApiError("Réponse JSON vide reçue de Google Gemini.");
      }

      try {
        return JSON.parse(rawJson) as T;
      } catch (parseErr: any) {
        throw new GeminiApiError(`Échec du parsing JSON de la réponse Gemini : ${parseErr.message}`);
      }
    } catch (err: any) {
      if (err instanceof GeminiApiError || err instanceof GeminiConfigurationError) {
        throw err;
      }

      const safeMessage = (err?.message || "Erreur de communication avec Gemini").replace(
        /key=[^&]+/gi,
        "key=***"
      );
      throw new GeminiApiError(`Échec de génération structurée Gemini : ${safeMessage}`, err);
    }
  }
}

let geminiServiceInstance: IGeminiService | null = null;

export function getGeminiService(): IGeminiService {
  if (!geminiServiceInstance) {
    geminiServiceInstance = new GeminiService();
  }
  return geminiServiceInstance;
}

/**
 * Test helper to inject mock Gemini service implementations
 */
export function setGeminiService(service: IGeminiService | null): void {
  geminiServiceInstance = service;
}

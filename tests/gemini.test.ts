import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  GeminiService,
  GeminiConfigurationError,
  setGeminiService,
  getGeminiService,
  IGeminiService,
} from "../src/services/ai/gemini.service";

describe("GeminiService Unit & Safeguards", () => {
  afterEach(() => {
    setGeminiService(null);
  });

  it("initializes with default model gemini-3.5-flash-lite", () => {
    const service = new GeminiService("test_placeholder_key", "gemini-3.5-flash-lite");
    expect(service.getModelName()).toBe("gemini-3.5-flash-lite");
  });

  it("detects placeholder keys and reports isConfigured() as false", () => {
    const serviceWithDefaultPlaceholder = new GeminiService("your_gemini_api_key");
    expect(serviceWithDefaultPlaceholder.isConfigured()).toBe(false);

    const serviceWithEmptyKey = new GeminiService("");
    expect(serviceWithEmptyKey.isConfigured()).toBe(false);
  });

  it("throws GeminiConfigurationError when calling generateText without valid key", async () => {
    const unconfiguredService = new GeminiService("placeholder_gemini_api_key");
    await expect(unconfiguredService.generateText("ping")).rejects.toThrow(
      GeminiConfigurationError
    );
  });

  it("throws GeminiConfigurationError when calling generateStructuredJson without valid key", async () => {
    const unconfiguredService = new GeminiService("placeholder_gemini_api_key");
    await expect(unconfiguredService.generateStructuredJson("ping")).rejects.toThrow(
      GeminiConfigurationError
    );
  });

  it("allows seamless mocking in tests via setGeminiService", async () => {
    const mockService: IGeminiService = {
      isConfigured: () => true,
      getModelName: () => "gemini-3.5-flash-lite-mock",
      generateText: async () => "PONG",
      generateStructuredJson: async <T>() => ({ status: "ok" } as T),
    };

    setGeminiService(mockService);
    const active = getGeminiService();

    expect(active.isConfigured()).toBe(true);
    expect(await active.generateText("PING")).toBe("PONG");
    const json = await active.generateStructuredJson<{ status: string }>("PING");
    expect(json.status).toBe("ok");
  });

  it("sanitizes error messages to ensure API keys are never leaked", async () => {
    const service = new GeminiService("mock_secret_key_12345");
    try {
      // Intentionally trigger with unauthenticated key or inspect error handling
      await service.generateText("test");
    } catch (err: any) {
      expect(err.message).not.toContain("mock_secret_key_12345");
    }
  }, 15000);
});

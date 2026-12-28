import { describe, expect, it } from "vitest";
import {
  extractJsonObject,
  normalizeOpenAiBaseUrl,
  resolveLlmConfig,
} from "@/lib/llmProvider";

describe("Provider-Agnostic LLM Resolver & JSON Extractor", () => {
  it("normalizes OpenAI-compatible and Ollama base URLs cleanly", () => {
    expect(normalizeOpenAiBaseUrl("http://127.0.0.1:11434")).toBe(
      "http://127.0.0.1:11434/v1"
    );
    expect(normalizeOpenAiBaseUrl("http://127.0.0.1:11434/v1/")).toBe(
      "http://127.0.0.1:11434/v1"
    );
    expect(
      normalizeOpenAiBaseUrl("https://api.groq.com/openai/v1/chat/completions")
    ).toBe("https://api.groq.com/openai/v1");
  });

  it("resolves Gemini, local Ollama, OpenAI-compatible, and Demo Fallback accurately", () => {
    const fallback = resolveLlmConfig({});
    expect(fallback.provider).toBe("demo-fallback");
    expect(fallback.configured).toBe(false);

    const gemini = resolveLlmConfig({
      GEMINI_API_KEY: "AQ.example-test-key-123456",
      GEMINI_MODEL: "gemini-3.5-flash-lite",
    });
    expect(gemini.provider).toBe("gemini");
    expect(gemini.configured).toBe(true);
    expect(gemini.isLocal).toBe(false);

    const ollama = resolveLlmConfig({
      LLM_PROVIDER: "ollama",
      OLLAMA_MODEL: "qwen2.5:7b",
    });
    expect(ollama.provider).toBe("ollama");
    expect(ollama.baseUrl).toBe("http://127.0.0.1:11434/v1");
    expect(ollama.isLocal).toBe(true);
    expect(ollama.displayLabel).toBe("Ollama · qwen2.5:7b");

    const custom = resolveLlmConfig({
      LLM_BASE_URL: "https://my-lora-server.example.com/v1",
      LLM_MODEL: "socratia-socratic-7b",
      LLM_API_KEY: "secret-token",
    });
    expect(custom.provider).toBe("openai-compatible");
    expect(custom.isLocal).toBe(false);
    expect(custom.model).toBe("socratia-socratic-7b");
  });

  it("strips DeepSeek/Qwen <think> traces and markdown fences before parsing JSON", () => {
    const raw = `<think>Let me verify the passage ID first.</think>\n\`\`\`json\n{"feedback":"Check Section 1.","abstained":false,"citations":[]}\n\`\`\``;
    const parsed = extractJsonObject(raw) as {
      feedback: string;
      abstained: boolean;
    };
    expect(parsed.feedback).toBe("Check Section 1.");
    expect(parsed.abstained).toBe(false);
  });
});

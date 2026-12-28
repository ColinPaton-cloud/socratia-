import { GoogleGenAI } from "@google/genai";

/**
 * Provider-Agnostic Server-Side LLM Adapter for Socratia.
 *
 * Keeps Socratia 100% vendor-independent while ALL pedagogical rules
 * (4-stage Hint Ladder, Leak Filter, Citation Contract, FSRS, BKT)
 * remain strictly deterministic in TypeScript outside any model.
 *
 * Supported providers (configured via .env.local / Vercel env vars):
 *   1. Gemini API        (default on Vercel: GEMINI_API_KEY + GEMINI_MODEL)
 *   2. Local Ollama      (100% private on Mac/Linux: LLM_PROVIDER=ollama or OLLAMA_MODEL=qwen2.5:7b)
 *   3. OpenAI-Compatible (LM Studio, vLLM, Groq, OpenRouter, or your own LoRA server:
 *                         LLM_BASE_URL + LLM_MODEL + optional LLM_API_KEY)
 *   4. Demo Fallback     (zero-config deterministic fallback when no LLM is reachable)
 */

export type LlmProviderMode =
  | "gemini"
  | "ollama"
  | "openai-compatible"
  | "demo-fallback";

export interface ResolvedLlmConfig {
  provider: LlmProviderMode;
  model: string;
  baseUrl?: string;
  apiKey?: string;
  useVertexAi?: boolean;
  isLocal: boolean;
  configured: boolean;
  displayLabel: string;
}

export function normalizeOpenAiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (trimmed.endsWith("/chat/completions")) {
    return trimmed.replace(/\/chat\/completions$/, "");
  }
  if (/\/v\d+$/.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/v1`;
}

export function isLocalEndpoint(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?/i.test(
    url.trim()
  );
}

/**
 * Resolves the active LLM provider cleanly from environment variables.
 * Accepts an optional env map so unit tests stay 100% pure and deterministic.
 */
export function resolveLlmConfig(
  env: Record<string, string | undefined> = process.env
): ResolvedLlmConfig {
  const requested = (env.LLM_PROVIDER ?? "auto").trim().toLowerCase();
  const geminiKey = env.GEMINI_API_KEY?.trim() ?? "";
  const geminiModel = env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const useVertexAi = env.GOOGLE_GENAI_USE_VERTEXAI === "true";

  const rawCustomUrl = env.LLM_BASE_URL?.trim() ?? "";
  const rawOllamaUrl = env.OLLAMA_BASE_URL?.trim() ?? "";
  const ollamaModel = env.OLLAMA_MODEL?.trim() ?? "";
  const customModel = env.LLM_MODEL?.trim() ?? "";
  const customApiKey = env.LLM_API_KEY?.trim() ?? "";

  if (requested === "demo-fallback" || requested === "none") {
    return {
      provider: "demo-fallback",
      model: "deterministic-fallback",
      isLocal: true,
      configured: false,
      displayLabel: "Demo Fallback · Deterministic",
    };
  }

  if (requested === "ollama") {
    const baseUrl = normalizeOpenAiBaseUrl(
      rawOllamaUrl || rawCustomUrl || "http://127.0.0.1:11434/v1"
    );
    const model = ollamaModel || customModel || "qwen2.5:7b";
    return {
      provider: "ollama",
      model,
      baseUrl,
      apiKey: customApiKey || undefined,
      isLocal: isLocalEndpoint(baseUrl),
      configured: true,
      displayLabel: `Ollama · ${model}`,
    };
  }

  if (requested === "openai-compatible" || requested === "custom") {
    if (rawCustomUrl) {
      const baseUrl = normalizeOpenAiBaseUrl(rawCustomUrl);
      const model = customModel || "local-model";
      const local = isLocalEndpoint(baseUrl);
      return {
        provider: "openai-compatible",
        model,
        baseUrl,
        apiKey: customApiKey || undefined,
        isLocal: local,
        configured: true,
        displayLabel: `${local ? "Local LLM" : "Custom LLM"} · ${model}`,
      };
    }
    return {
      provider: "demo-fallback",
      model: "deterministic-fallback",
      isLocal: true,
      configured: false,
      displayLabel: "Demo Fallback · Deterministic",
    };
  }

  if (requested === "gemini") {
    if (geminiKey.length > 8) {
      return {
        provider: "gemini",
        model: geminiModel,
        apiKey: geminiKey,
        useVertexAi,
        isLocal: false,
        configured: true,
        displayLabel: `Gemini · ${geminiModel}`,
      };
    }
    return {
      provider: "demo-fallback",
      model: "deterministic-fallback",
      isLocal: true,
      configured: false,
      displayLabel: "Demo Fallback · Deterministic",
    };
  }

  // "auto" resolution order:
  // 1. Explicit LLM_BASE_URL (custom server / vLLM / LM Studio / Ollama URL)
  if (rawCustomUrl) {
    const baseUrl = normalizeOpenAiBaseUrl(rawCustomUrl);
    const local = isLocalEndpoint(baseUrl);
    const looksLikeOllama = local && baseUrl.includes(":11434");
    const model = customModel || ollamaModel || "qwen2.5:7b";
    return {
      provider: looksLikeOllama ? "ollama" : "openai-compatible",
      model,
      baseUrl,
      apiKey: customApiKey || undefined,
      isLocal: local,
      configured: true,
      displayLabel: looksLikeOllama
        ? `Ollama · ${model}`
        : `${local ? "Local LLM" : "Custom LLM"} · ${model}`,
    };
  }

  // 2. Explicit OLLAMA_MODEL (zero-URL local Ollama setup)
  if (ollamaModel) {
    const baseUrl = normalizeOpenAiBaseUrl(
      rawOllamaUrl || "http://127.0.0.1:11434/v1"
    );
    return {
      provider: "ollama",
      model: ollamaModel,
      baseUrl,
      apiKey: customApiKey || undefined,
      isLocal: isLocalEndpoint(baseUrl),
      configured: true,
      displayLabel: `Ollama · ${ollamaModel}`,
    };
  }

  // 3. Gemini API key
  if (geminiKey.length > 8) {
    return {
      provider: "gemini",
      model: geminiModel,
      apiKey: geminiKey,
      useVertexAi,
      isLocal: false,
      configured: true,
      displayLabel: `Gemini · ${geminiModel}`,
    };
  }

  // 4. Deterministic Demo Fallback
  return {
    provider: "demo-fallback",
    model: "deterministic-fallback",
    isLocal: true,
    configured: false,
    displayLabel: "Demo Fallback · Deterministic",
  };
}

export function isLlmConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return resolveLlmConfig(env).configured;
}

/**
 * Strips reasoning traces (<think>...</think> from DeepSeek-R1 / Qwen3)
 * and markdown fences before parsing a strict JSON object.
 */
export function extractJsonObject(rawText: string): unknown {
  const withoutThink = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  try {
    return JSON.parse(withoutThink);
  } catch {
    const fenced = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim());
    }
    const start = withoutThink.indexOf("{");
    const end = withoutThink.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(withoutThink.slice(start, end + 1));
    }
    throw new Error("Could not parse JSON object from LLM response");
  }
}

async function callGeminiJson(
  config: ResolvedLlmConfig,
  prompt: string,
  temperature: number
): Promise<string> {
  const ai = new GoogleGenAI(
    config.useVertexAi
      ? { apiKey: config.apiKey ?? "", vertexai: true }
      : { apiKey: config.apiKey ?? "" }
  );

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: config.model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json",
          temperature,
        },
      });
      return response.text ?? "";
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 503 || status === 429 || status === 500;
      if (!retryable || attempt === 2) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
    }
  }
  throw lastErr;
}

async function callOpenAiCompatibleJson(
  config: ResolvedLlmConfig,
  params: {
    prompt: string;
    systemInstruction?: string;
    temperature: number;
    timeoutMs: number;
  }
): Promise<string> {
  const endpoint = `${config.baseUrl}/chat/completions`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`;
  }

  const messages: Array<{ role: "system" | "user"; content: string }> = [];
  if (params.systemInstruction) {
    messages.push({ role: "system", content: params.systemInstruction });
  }
  messages.push({ role: "user", content: params.prompt });

  const sendRequest = async (includeResponseFormat: boolean) => {
    const body: Record<string, unknown> = {
      model: config.model,
      messages,
      temperature: params.temperature,
      stream: false,
    };
    if (includeResponseFormat) {
      body.response_format = { type: "json_object" };
    }

    return fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(params.timeoutMs),
    });
  };

  let lastErr: unknown;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      let res = await sendRequest(true);

      // Some custom/local llama.cpp servers reject `response_format` -> retry cleanly without it
      if ((res.status === 400 || res.status === 422) && attempt === 1) {
        const errText = await res.text().catch(() => "");
        if (/response_format|json_object/i.test(errText)) {
          res = await sendRequest(false);
        } else {
          throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 200)}`);
        }
      }

      if (!res.ok) {
        const retryable =
          res.status === 503 || res.status === 429 || res.status === 500;
        const errText = await res.text().catch(() => "");
        const error = new Error(
          `LLM HTTP ${res.status}: ${errText.slice(0, 200)}`
        );
        if (!retryable || attempt === 2) {
          throw error;
        }
        lastErr = error;
        await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
        continue;
      }

      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = data.choices?.[0]?.message?.content;
      if (!content || typeof content !== "string") {
        throw new Error("Empty completion content from OpenAI-compatible endpoint");
      }
      return content;
    } catch (err) {
      lastErr = err;
      const isTimeout =
        (err as { name?: string })?.name === "TimeoutError" ||
        (err as { name?: string })?.name === "AbortError";
      if (isTimeout || attempt === 2) throw err;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  throw lastErr;
}

export async function generateStructuredJson(params: {
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  timeoutMs?: number;
}): Promise<{
  rawText: string;
  parsed: unknown;
  provider: Exclude<LlmProviderMode, "demo-fallback">;
  model: string;
}> {
  const config = resolveLlmConfig();
  if (!config.configured || config.provider === "demo-fallback") {
    throw new Error("No LLM provider configured");
  }

  const temperature = params.temperature ?? 0.25;
  const timeoutMs = params.timeoutMs ?? (config.isLocal ? 60_000 : 25_000);

  let rawText: string;
  if (config.provider === "gemini") {
    const combinedPrompt = params.systemInstruction
      ? `${params.systemInstruction}\n\n${params.prompt}`
      : params.prompt;
    rawText = await callGeminiJson(config, combinedPrompt, temperature);
  } else {
    rawText = await callOpenAiCompatibleJson(config, {
      prompt: params.prompt,
      systemInstruction: params.systemInstruction,
      temperature,
      timeoutMs,
    });
  }

  const parsed = extractJsonObject(rawText);
  return {
    rawText,
    parsed,
    provider: config.provider,
    model: config.model,
  };
}

/**
 * Selective Retry with Exponential Backoff + Jitter (.agents/rules/security-and-stability.md):
 * - Retries ONLY transient errors: HTTP 429, 408, 5xx, or transient network failures.
 * - NEVER retries client/auth/billing errors: HTTP 400, 401, 402, 403, 404, 422.
 */

export class HttpStatusError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpStatusError";
    this.status = status;
  }
}

export function extractErrorStatus(err: unknown): number | undefined {
  if (err instanceof HttpStatusError) return err.status;
  if (typeof err === "object" && err !== null) {
    const record = err as Record<string, unknown>;
    if (typeof record.status === "number") return record.status;
    if (typeof record.statusCode === "number") return record.statusCode;
    if (
      typeof record.response === "object" &&
      record.response !== null &&
      typeof (record.response as Record<string, unknown>).status === "number"
    ) {
      return (record.response as Record<string, unknown>).status as number;
    }
  }
  return undefined;
}

export function isRetryableStatus(status: number | undefined): boolean {
  if (status === undefined) return false;
  if (status === 429 || status === 408) return true;
  if (status >= 500 && status <= 599) return true;
  return false;
}

export function isRetryableError(err: unknown): boolean {
  const status = extractErrorStatus(err);
  if (status !== undefined) {
    return isRetryableStatus(status);
  }
  // Timeout / Abort should not loop endlessly
  const name =
    typeof err === "object" && err !== null && "name" in err
      ? String((err as { name: unknown }).name)
      : "";
  if (name === "TimeoutError" || name === "AbortError") {
    return false;
  }
  // Transient fetch TypeError (network drop) is retryable
  return err instanceof TypeError;
}

export function computeBackoffDelayMs(
  retryIndex: number,
  baseDelayMs = 400,
  maxDelayMs = 4000,
  rng: () => number = Math.random
): number {
  const exp = Math.min(maxDelayMs, baseDelayMs * Math.pow(2, retryIndex));
  // Equal jitter: 50%..100% of exponential delay to prevent thundering herds
  const jitter = 0.5 + 0.5 * Math.max(0, Math.min(1, rng()));
  return Math.round(exp * jitter);
}

export interface RetryOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  rng?: () => number;
}

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function retryWithBackoff<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 400;
  const maxDelayMs = options.maxDelayMs ?? 4000;
  const sleep = options.sleep ?? defaultSleep;
  const rng = options.rng ?? Math.random;

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await operation(attempt);
    } catch (err) {
      lastError = err;
      if (attempt >= maxRetries || !isRetryableError(err)) {
        throw err;
      }
      const delayMs = computeBackoffDelayMs(attempt, baseDelayMs, maxDelayMs, rng);
      await sleep(delayMs);
    }
  }
  throw lastError;
}

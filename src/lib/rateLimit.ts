/**
 * Lightweight, zero-dependency sliding-window rate limiter for public Vercel deployments.
 * Protects server-side Gemini API quota per visitor IP while preserving graceful
 * deterministic Demo-Fallback behavior for recruiters/visitors.
 */

export interface RateLimitConfig {
  /** Soft cap for real Gemini LLM calls within window */
  maxRequests: number;
  /** Hard cap above which requests receive HTTP 429 to stop abusive bots */
  hardMaxRequests: number;
  windowMs: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  /** True when soft LLM quota is exceeded -> gracefully route to deterministic Demo-Fallback */
  downgradeToDemo: boolean;
  remaining: number;
  resetAtMs: number;
}

export const LLM_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 20,
  hardMaxRequests: 60,
  windowMs: 10 * 60 * 1000, // 10 minutes
};

export const UPLOAD_RATE_LIMIT: RateLimitConfig = {
  maxRequests: 15,
  hardMaxRequests: 25,
  windowMs: 10 * 60 * 1000, // 10 minutes
};

const buckets = new Map<string, number[]>();
const MAX_TRACKED_KEYS = 2000;

function pruneBuckets(now: number, windowMs: number) {
  if (buckets.size <= MAX_TRACKED_KEYS) return;
  for (const [key, timestamps] of buckets.entries()) {
    const fresh = timestamps.filter((t) => now - t < windowMs);
    if (fresh.length === 0) {
      buckets.delete(key);
    } else {
      buckets.set(key, fresh);
    }
  }
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  now = Date.now()
): RateLimitDecision {
  pruneBuckets(now, config.windowMs);

  const prev = buckets.get(key) ?? [];
  const active = prev.filter((t) => now - t < config.windowMs);
  active.push(now);
  buckets.set(key, active);

  const count = active.length;
  const resetAtMs = (active[0] ?? now) + config.windowMs;

  if (count > config.hardMaxRequests) {
    return {
      allowed: false,
      downgradeToDemo: true,
      remaining: 0,
      resetAtMs,
    };
  }

  if (count > config.maxRequests) {
    return {
      allowed: true,
      downgradeToDemo: true,
      remaining: 0,
      resetAtMs,
    };
  }

  return {
    allowed: true,
    downgradeToDemo: false,
    remaining: Math.max(0, config.maxRequests - count),
    resetAtMs,
  };
}

export function resetRateLimitStore(): void {
  buckets.clear();
}

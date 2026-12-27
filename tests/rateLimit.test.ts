import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  resetRateLimitStore,
  type RateLimitConfig,
} from "@/lib/rateLimit";

describe("rateLimit — Public Deployment Protection", () => {
  it("allows normal usage, downgrades gracefully to Demo-Fallback past soft limit, and blocks abusive spikes", () => {
    resetRateLimitStore();
    const cfg: RateLimitConfig = {
      maxRequests: 2,
      hardMaxRequests: 4,
      windowMs: 60_000,
    };

    const t0 = 1_000_000;
    const r1 = checkRateLimit("ip-1", cfg, t0);
    expect(r1.allowed).toBe(true);
    expect(r1.downgradeToDemo).toBe(false);
    expect(r1.remaining).toBe(1);

    const r2 = checkRateLimit("ip-1", cfg, t0 + 100);
    expect(r2.allowed).toBe(true);
    expect(r2.downgradeToDemo).toBe(false);
    expect(r2.remaining).toBe(0);

    // Past soft limit -> still allowed, gracefully routed to deterministic Demo-Fallback
    const r3 = checkRateLimit("ip-1", cfg, t0 + 200);
    expect(r3.allowed).toBe(true);
    expect(r3.downgradeToDemo).toBe(true);

    const r4 = checkRateLimit("ip-1", cfg, t0 + 300);
    expect(r4.allowed).toBe(true);
    expect(r4.downgradeToDemo).toBe(true);

    // Past hard limit -> blocked (HTTP 429)
    const r5 = checkRateLimit("ip-1", cfg, t0 + 400);
    expect(r5.allowed).toBe(false);

    // Window expires -> resets cleanly
    const rAfter = checkRateLimit("ip-1", cfg, t0 + 61_000);
    expect(rAfter.allowed).toBe(true);
    expect(rAfter.downgradeToDemo).toBe(false);
  });
});

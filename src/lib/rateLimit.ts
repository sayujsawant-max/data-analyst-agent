import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Per-IP rate limiter for /api/agent.
//
// We use Upstash Redis (REST API, edge-friendly, free tier is generous) with
// a sliding-window algorithm. The limiter is built lazily so the app still
// works locally without Upstash credentials — in that case `getAgentRateLimiter`
// returns null and the route handler skips rate-limiting entirely.
//
// Two windows are stacked:
//   - Burst:  20 requests per 60 seconds  → catches "click regenerate 30 times"
//   - Daily: 200 requests per 24 hours    → caps a single IP's daily spend
// Whichever runs out first denies the request.

const BURST_LIMIT = 20;
const BURST_WINDOW = "60 s";
const DAILY_LIMIT = 200;
const DAILY_WINDOW = "24 h";

interface Limiters {
  burst: Ratelimit;
  daily: Ratelimit;
}

let cached: Limiters | null | undefined;

export function isRateLimitConfigured(): boolean {
  return (
    !!process.env.UPSTASH_REDIS_REST_URL && !!process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

function buildLimiters(): Limiters | null {
  if (!isRateLimitConfigured()) return null;
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });
  return {
    burst: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(BURST_LIMIT, BURST_WINDOW),
      prefix: "datapilot:agent:burst",
      analytics: false,
    }),
    daily: new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(DAILY_LIMIT, DAILY_WINDOW),
      prefix: "datapilot:agent:daily",
      analytics: false,
    }),
  };
}

export function getAgentRateLimiter(): Limiters | null {
  if (cached === undefined) {
    cached = buildLimiters();
  }
  return cached;
}

export interface RateLimitVerdict {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number; // seconds until the window has space again
  window: "burst" | "daily";
}

export async function checkAgentRateLimit(
  identifier: string,
): Promise<RateLimitVerdict | null> {
  const limiters = getAgentRateLimiter();
  if (!limiters) return null;

  // Check burst first — if you blow the per-minute window you don't get to
  // also exhaust the daily window. Both checks consume from their own bucket.
  const burst = await limiters.burst.limit(identifier);
  if (!burst.success) {
    return {
      allowed: false,
      limit: BURST_LIMIT,
      remaining: 0,
      resetSeconds: Math.max(1, Math.ceil((burst.reset - Date.now()) / 1000)),
      window: "burst",
    };
  }

  const daily = await limiters.daily.limit(identifier);
  if (!daily.success) {
    return {
      allowed: false,
      limit: DAILY_LIMIT,
      remaining: 0,
      resetSeconds: Math.max(1, Math.ceil((daily.reset - Date.now()) / 1000)),
      window: "daily",
    };
  }

  return {
    allowed: true,
    limit: BURST_LIMIT,
    remaining: burst.remaining,
    resetSeconds: Math.max(1, Math.ceil((burst.reset - Date.now()) / 1000)),
    window: "burst",
  };
}

// Best-effort IP extraction. Vercel sets x-forwarded-for and x-real-ip.
// Behind a custom proxy the value is the chain "client, proxy1, proxy2…" —
// the first entry is the real client IP.
export function extractClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip");
  if (real) return real.trim();
  return "anonymous";
}

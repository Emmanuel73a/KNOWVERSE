import { RateLimiter, type RateLimitDecision } from './security.ts';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface RateLimitWindow {
  windowMs: number;
  maxRequests: number;
  label: string;
}

export interface MultiWindowDecision extends RateLimitDecision {
  windowLabel: string;
}

/**
 * Enforces multiple sliding windows (e.g., burst/min + sustained/hour + daily cap)
 * atomically: if any window is exhausted, no quota is consumed in the other windows.
 */
export class MultiWindowRateLimiter {
  private readonly tiers: Array<{ limiter: RateLimiter; label: string }>;

  constructor(windows: RateLimitWindow[], maxKeys = 5000) {
    this.tiers = windows.map((w) => ({
      label: w.label,
      limiter: new RateLimiter({
        windowMs: w.windowMs,
        maxRequests: w.maxRequests,
        maxKeys,
      }),
    }));
  }

  peek(key: string, now = Date.now()): MultiWindowDecision {
    let tightest: MultiWindowDecision | null = null;
    for (const tier of this.tiers) {
      const decision = tier.limiter.peek(key, now);
      if (!decision.allowed) {
        return { ...decision, windowLabel: tier.label };
      }
      if (
        !tightest ||
        decision.remaining < tightest.remaining ||
        (decision.remaining === tightest.remaining &&
          decision.resetEpochSec > tightest.resetEpochSec)
      ) {
        tightest = { ...decision, windowLabel: tier.label };
      }
    }
    return (
      tightest ?? {
        allowed: true,
        retryAfterSec: 0,
        remaining: 0,
        limit: 0,
        resetEpochSec: Math.ceil(now / 1000),
        windowLabel: 'window',
      }
    );
  }

  record(key: string, now = Date.now()): MultiWindowDecision {
    let tightest: MultiWindowDecision | null = null;
    for (const tier of this.tiers) {
      const decision = tier.limiter.record(key, now);
      if (
        !tightest ||
        decision.remaining < tightest.remaining ||
        (decision.remaining === tightest.remaining &&
          decision.resetEpochSec > tightest.resetEpochSec)
      ) {
        tightest = { ...decision, windowLabel: tier.label };
      }
    }
    return (
      tightest ?? {
        allowed: true,
        retryAfterSec: 0,
        remaining: 0,
        limit: 0,
        resetEpochSec: Math.ceil(now / 1000),
        windowLabel: 'window',
      }
    );
  }

  check(key: string): MultiWindowDecision {
    const now = Date.now();
    const preview = this.peek(key, now);
    if (!preview.allowed) return preview;
    return this.record(key, now);
  }
}

/**
 * Checks multiple MultiWindowRateLimiter instances atomically before consuming quota.
 * If every limiter allows the call, records the hit on all of them and returns the tightest decision.
 */
export function checkAndConsumeAll(
  checks: Array<{ limiter: MultiWindowRateLimiter; key: string; message: string }>
): { ok: true; decision: MultiWindowDecision } | { ok: false; decision: MultiWindowDecision; message: string } {
  const now = Date.now();
  for (const item of checks) {
    const preview = item.limiter.peek(item.key, now);
    if (!preview.allowed) {
      return { ok: false, decision: preview, message: item.message };
    }
  }

  let tightest: MultiWindowDecision | null = null;
  for (const item of checks) {
    const recorded = item.limiter.record(item.key, now);
    if (
      !tightest ||
      recorded.remaining < tightest.remaining ||
      (recorded.remaining === tightest.remaining &&
        recorded.resetEpochSec > tightest.resetEpochSec)
    ) {
      tightest = recorded;
    }
  }

  return {
    ok: true,
    decision: tightest ?? {
      allowed: true,
      retryAfterSec: 0,
      remaining: 0,
      limit: 0,
      resetEpochSec: Math.ceil(now / 1000),
      windowLabel: 'window',
    },
  };
}

export function buildRateLimitHeaders(decision: RateLimitDecision): Record<string, string> {
  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(decision.limit),
    'X-RateLimit-Remaining': String(decision.remaining),
    'X-RateLimit-Reset': String(decision.resetEpochSec),
  };
  if (!decision.allowed && decision.retryAfterSec > 0) {
    headers['Retry-After'] = String(decision.retryAfterSec);
  }
  return headers;
}

export function formatRetryWait(retryAfterSec: number): string {
  const secs = Math.max(1, Math.ceil(retryAfterSec));
  if (secs < 60) {
    return `${secs} second${secs === 1 ? '' : 's'}`;
  }
  const mins = Math.ceil(secs / 60);
  if (mins < 60) {
    return `${mins} minute${mins === 1 ? '' : 's'}`;
  }
  const hours = Math.ceil(mins / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

export interface AppRateLimiters {
  healthIp: MultiWindowRateLimiter;
  downloadIp: MultiWindowRateLimiter;
  apiIp: MultiWindowRateLimiter;
  dailyIp: MultiWindowRateLimiter;
  aiUser: MultiWindowRateLimiter;
  generateUser: MultiWindowRateLimiter;
  ttsIp: MultiWindowRateLimiter;
  ttsUser: MultiWindowRateLimiter;
}

/**
 * Shared multi-tier rate limit policy for both Express (server.ts) and Netlify Functions.
 * Combines short burst caps with hourly/daily quotas to prevent sustained abuse or cost spikes.
 */
export function createAppRateLimiters(maxKeys = 5000): AppRateLimiters {
  return {
    healthIp: new MultiWindowRateLimiter(
      [{ windowMs: MINUTE_MS, maxRequests: 60, label: 'minute' }],
      maxKeys
    ),
    downloadIp: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 20, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 100, label: 'hour' },
      ],
      maxKeys
    ),
    apiIp: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 30, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 300, label: 'hour' },
      ],
      maxKeys
    ),
    dailyIp: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 30, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 120, label: 'hour' },
      ],
      maxKeys
    ),
    aiUser: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 15, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 60, label: 'hour' },
        { windowMs: DAY_MS, maxRequests: 100, label: 'day' },
      ],
      maxKeys
    ),
    generateUser: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 3, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 10, label: 'hour' },
        { windowMs: DAY_MS, maxRequests: 20, label: 'day' },
      ],
      maxKeys
    ),
    ttsIp: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 30, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 240, label: 'hour' },
      ],
      maxKeys
    ),
    ttsUser: new MultiWindowRateLimiter(
      [
        { windowMs: MINUTE_MS, maxRequests: 20, label: 'minute' },
        { windowMs: HOUR_MS, maxRequests: 80, label: 'hour' },
        { windowMs: DAY_MS, maxRequests: 200, label: 'day' },
      ],
      maxKeys
    ),
  };
}

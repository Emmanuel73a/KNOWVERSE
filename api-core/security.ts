export const MAX_API_BODY_BYTES = 64 * 1024; // 64 KiB
export const MAX_AI_RESPONSE_BYTES = 64 * 1024; // 64 KiB
export const AI_REQUEST_TIMEOUT_MS = 35_000;

export const SAFE_BASE_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

export const SAFE_API_HEADERS: Record<string, string> = {
  ...SAFE_BASE_HEADERS,
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Cache-Control': 'no-store',
};

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function sanitizePlainObject(input: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(input)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    clean[key] = input[key];
  }
  return clean;
}

export function hasOwn(obj: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

/**
 * Strictly validates that an input value is a string, strips unsafe ASCII control
 * characters, trims outer whitespace, and caps length. Returns null for non-strings.
 */
export function cleanString(
  value: unknown,
  maxLen: number,
  options: { allowNewlines?: boolean } = {}
): string | null {
  if (typeof value !== 'string') return null;
  const controlPattern = options.allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g;
  return value.replace(controlPattern, '').trim().slice(0, maxLen);
}

export function cleanStringArray(
  value: unknown,
  maxItems: number,
  maxItemLen: number
): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    if (result.length >= maxItems) break;
    const cleaned = cleanString(item, maxItemLen);
    if (cleaned) result.push(cleaned);
  }
  return result;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
  limit: number;
  resetEpochSec: number;
}

/**
 * Bounded sliding-window in-memory rate limiter.
 * Tracks at most `maxKeys` distinct buckets and prunes expired entries so
 * spoofed client identifiers cannot exhaust server memory.
 */
export class RateLimiter {
  private readonly buckets = new Map<string, number[]>();
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly maxKeys: number;
  private checksSincePrune = 0;

  constructor(options: { windowMs: number; maxRequests: number; maxKeys?: number }) {
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
    this.maxKeys = options.maxKeys ?? 5000;
  }

  private normalizeKey(rawKey: string): string {
    return (rawKey || 'unknown').slice(0, 128);
  }

  private getActiveTimestamps(key: string, now: number): number[] {
    const cutoff = now - this.windowMs;
    return (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
  }

  private maybePrune(now: number): void {
    this.checksSincePrune += 1;
    if (this.checksSincePrune >= 200 || this.buckets.size > this.maxKeys) {
      this.prune(now);
      this.checksSincePrune = 0;
    }
  }

  /**
   * Checks whether `rawKey` is currently within its quota without recording a hit.
   */
  peek(rawKey: string, now = Date.now()): RateLimitDecision {
    const key = this.normalizeKey(rawKey);
    const active = this.getActiveTimestamps(key, now);

    if (active.length >= this.maxRequests) {
      const oldest = active[0];
      const retryAfterMs = Math.max(1000, this.windowMs - (now - oldest));
      const retryAfterSec = Math.ceil(retryAfterMs / 1000);
      return {
        allowed: false,
        retryAfterSec,
        remaining: 0,
        limit: this.maxRequests,
        resetEpochSec: Math.ceil((oldest + this.windowMs) / 1000),
      };
    }

    const oldest = active[0] ?? now;
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxRequests - active.length),
      limit: this.maxRequests,
      resetEpochSec: Math.ceil((oldest + this.windowMs) / 1000),
    };
  }

  /**
   * Records a hit for `rawKey` and returns the updated decision.
   */
  record(rawKey: string, now = Date.now()): RateLimitDecision {
    const key = this.normalizeKey(rawKey);
    this.maybePrune(now);

    const active = this.getActiveTimestamps(key, now);
    active.push(now);

    if (this.buckets.has(key)) {
      this.buckets.delete(key);
    }
    this.buckets.set(key, active);

    // Hard cap protection if still over maxKeys with all active entries
    while (this.buckets.size > this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey === undefined) break;
      this.buckets.delete(oldestKey);
    }

    const oldest = active[0] ?? now;
    return {
      allowed: true,
      retryAfterSec: 0,
      remaining: Math.max(0, this.maxRequests - active.length),
      limit: this.maxRequests,
      resetEpochSec: Math.ceil((oldest + this.windowMs) / 1000),
    };
  }

  check(rawKey: string): RateLimitDecision {
    const now = Date.now();
    this.maybePrune(now);
    const key = this.normalizeKey(rawKey);
    const decision = this.peek(key, now);
    if (!decision.allowed) {
      const active = this.getActiveTimestamps(key, now);
      if (active.length > 0) this.buckets.set(key, active);
      return decision;
    }
    return this.record(key, now);
  }

  private prune(now: number): void {
    const cutoff = now - this.windowMs;
    for (const [key, timestamps] of this.buckets.entries()) {
      const active = timestamps.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        this.buckets.delete(key);
      } else {
        this.buckets.set(key, active);
      }
    }
  }
}

export class ConcurrencyLimiter {
  private active = 0;
  private readonly maxConcurrent: number;

  constructor(maxConcurrent: number) {
    this.maxConcurrent = maxConcurrent;
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.maxConcurrent) {
      throw Object.assign(
        new Error('The server is currently busy handling other requests. Please try again shortly.'),
        { status: 429 }
      );
    }
    this.active += 1;
    try {
      return await task();
    } finally {
      this.active -= 1;
    }
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage = 'The request took too long to complete. Please try again.'
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(Object.assign(new Error(timeoutMessage), { status: 504 }));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export function getHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const lower = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === lower) {
      const val = headers[key];
      if (Array.isArray(val)) return String(val[0] || '');
      return typeof val === 'string' ? val : '';
    }
  }
  return '';
}

export function extractClientIp(
  headers: Record<string, string | string[] | undefined>,
  fallbackIp?: string
): string {
  const netlifyIp = getHeaderValue(headers, 'x-nf-client-connection-ip').trim();
  if (netlifyIp) return netlifyIp.slice(0, 64);

  if (fallbackIp && fallbackIp.trim()) {
    return fallbackIp.trim().slice(0, 64);
  }

  const forwarded = getHeaderValue(headers, 'x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  return 'unknown';
}

function extractHost(urlString: string): string | null {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.host.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * Blocks cross-site browser POST requests to protect API quota from third-party pages.
 * Same-origin requests and non-browser requests (no Origin and not cross-site) pass.
 */
export function isAllowedRequestOrigin(
  headers: Record<string, string | string[] | undefined>
): boolean {
  const secFetchSite = getHeaderValue(headers, 'sec-fetch-site').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  const origin = getHeaderValue(headers, 'origin').trim();
  if (!origin) {
    return true;
  }

  const originHost = extractHost(origin);
  if (!originHost) {
    return false;
  }

  const allowedHosts = new Set<string>();
  const forwardedHost = getHeaderValue(headers, 'x-forwarded-host').split(',')[0]?.trim();
  const hostHeader = getHeaderValue(headers, 'host').split(',')[0]?.trim();
  if (forwardedHost) allowedHosts.add(forwardedHost.toLowerCase());
  if (hostHeader) allowedHosts.add(hostHeader.toLowerCase());

  for (const envUrl of [process.env.APP_URL, process.env.URL, process.env.DEPLOY_PRIME_URL]) {
    if (envUrl && envUrl !== 'MY_APP_URL') {
      const envHost = extractHost(envUrl);
      if (envHost) allowedHosts.add(envHost);
    }
  }

  return allowedHosts.has(originHost);
}

/**
 * If an Authorization header is supplied on an API call, verify its structural validity
 * so malformed or spoofed headers are rejected rather than ignored.
 */
export function validateOptionalAuthHeader(authHeader: string): boolean {
  if (!authHeader) return true;
  const trimmed = authHeader.trim();
  if (!/^Bearer\s+[A-Za-z0-9\-_=.]+$/.test(trimmed)) {
    return false;
  }
  const token = trimmed.slice(7).trim();
  return token.length >= 20 && token.length <= 4096;
}

export function redactSecrets(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[REDACTED_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9\-_=.]{12,}/gi, 'Bearer [REDACTED_TOKEN]');
}

/**
 * Safely checks whether a resolved path stays strictly inside `baseDir`.
 */
export function isPathInsideDir(resolvedPath: string, baseDir: string, sep: string): boolean {
  const normalizedBase = baseDir.endsWith(sep) ? baseDir : `${baseDir}${sep}`;
  return resolvedPath.startsWith(normalizedBase);
}

/**
 * Verifies a string URL is strictly HTTPS (used for avatars/links).
 */
export function isSafeHttpsUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface JwkKey {
  kid?: string;
  kty?: string;
  alg?: string;
  use?: string;
  n?: string;
  e?: string;
}

interface JwkCache {
  keys: Map<string, crypto.KeyObject>;
  expiresAt: number;
}

const GOOGLE_SECURETOKEN_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const MAX_CLOCK_SKEW_SEC = 60;
const DEFAULT_CACHE_TTL_MS = 60 * 60 * 1000;
const MIN_CACHE_TTL_MS = 5 * 60 * 1000;

let jwkCache: JwkCache | null = null;
let cachedProjectId: string | null = null;

function getFirebaseProjectId(): string {
  const fromEnv = (process.env.FIREBASE_PROJECT_ID || '').trim();
  if (fromEnv && fromEnv !== 'remixed-project-id') {
    return fromEnv;
  }
  if (cachedProjectId) return cachedProjectId;

  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '../../firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { projectId?: unknown };
      if (
        typeof parsed.projectId === 'string' &&
        /^[a-z0-9\-]+$/.test(parsed.projectId) &&
        parsed.projectId !== 'remixed-project-id'
      ) {
        cachedProjectId = parsed.projectId;
        return cachedProjectId;
      }
    } catch {
      // continue checking fallback paths
    }
  }

  throw new Error('Firebase project ID is not configured on the server.');
}

function parseMaxAgeMs(cacheControl: string | null): number {
  if (!cacheControl) return DEFAULT_CACHE_TTL_MS;
  const match = /max-age=(\d+)/i.exec(cacheControl);
  if (!match) return DEFAULT_CACHE_TTL_MS;
  const sec = Number(match[1]);
  if (!Number.isFinite(sec) || sec <= 0) return DEFAULT_CACHE_TTL_MS;
  return Math.max(MIN_CACHE_TTL_MS, Math.min(24 * 60 * 60 * 1000, sec * 1000));
}

async function fetchGooglePublicKeys(forceRefresh = false): Promise<Map<string, crypto.KeyObject>> {
  const now = Date.now();
  if (!forceRefresh && jwkCache && jwkCache.expiresAt > now) {
    return jwkCache.keys;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(GOOGLE_SECURETOKEN_JWKS_URL, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Failed to load Firebase signing keys (${res.status}).`);
    }
    const data = (await res.json()) as { keys?: unknown };
    if (!Array.isArray(data.keys)) {
      throw new Error('Invalid Firebase signing key set.');
    }

    const keys = new Map<string, crypto.KeyObject>();
    for (const raw of data.keys as JwkKey[]) {
      if (!raw || raw.kty !== 'RSA' || !raw.kid || !raw.n || !raw.e) continue;
      try {
        const keyObject = crypto.createPublicKey({
          key: {
            kty: 'RSA',
            n: raw.n,
            e: raw.e,
          },
          format: 'jwk',
        });
        keys.set(raw.kid, keyObject);
      } catch {
        // skip malformed key entries
      }
    }

    if (keys.size === 0) {
      throw new Error('No usable Firebase signing keys available.');
    }

    jwkCache = {
      keys,
      expiresAt: now + parseMaxAgeMs(res.headers.get('cache-control')),
    };
    return keys;
  } finally {
    clearTimeout(timeout);
  }
}

function decodeBase64UrlJson(segment: string): Record<string, unknown> | null {
  try {
    const raw = Buffer.from(segment, 'base64url').toString('utf8');
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

export async function verifyFirebaseIdToken(
  authHeader: string,
  options: { requireEmailVerified?: boolean } = {}
): Promise<
  | { ok: true; user: VerifiedFirebaseUser }
  | { ok: false; status: number; error: string }
> {
  if (!authHeader || !authHeader.trim()) {
    return {
      ok: false,
      status: 401,
      error: 'Please sign in with Google to use AI study tools.',
    };
  }

  const match = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(
    authHeader.trim()
  );
  if (!match) {
    return { ok: false, status: 401, error: 'Invalid sign-in token format.' };
  }

  const token = match[1];
  if (token.length > 4096) {
    return { ok: false, status: 401, error: 'Invalid sign-in token.' };
  }

  const parts = token.split('.');
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson(headerB64);
  const payload = decodeBase64UrlJson(payloadB64);
  if (!header || !payload) {
    return { ok: false, status: 401, error: 'Invalid sign-in token.' };
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return { ok: false, status: 401, error: 'Unsupported sign-in token algorithm.' };
  }

  let projectId: string;
  try {
    projectId = getFirebaseProjectId();
  } catch {
    return { ok: false, status: 503, error: 'Authentication service is not configured.' };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    return { ok: false, status: 401, error: 'Sign-in token is not valid for this application.' };
  }
  if (payload.iss !== expectedIssuer) {
    return { ok: false, status: 401, error: 'Sign-in token issuer is invalid.' };
  }
  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    return { ok: false, status: 401, error: 'Sign-in token subject is invalid.' };
  }
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= nowSec - MAX_CLOCK_SKEW_SEC) {
    return { ok: false, status: 401, error: 'Your sign-in session expired. Please refresh or sign in again.' };
  }
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat > nowSec + MAX_CLOCK_SKEW_SEC) {
    return { ok: false, status: 401, error: 'Sign-in token timestamp is invalid.' };
  }
  if (
    payload.auth_time !== undefined &&
    (typeof payload.auth_time !== 'number' || !Number.isFinite(payload.auth_time) || payload.auth_time > nowSec + MAX_CLOCK_SKEW_SEC)
  ) {
    return { ok: false, status: 401, error: 'Sign-in session time is invalid.' };
  }

  let publicKey: crypto.KeyObject | undefined;
  try {
    let keys = await fetchGooglePublicKeys(false);
    publicKey = keys.get(header.kid);
    if (!publicKey) {
      keys = await fetchGooglePublicKeys(true);
      publicKey = keys.get(header.kid);
    }
  } catch (err) {
    console.error('[KNOWVERSE AUTH ERROR]', err instanceof Error ? err.message : String(err));
    return { ok: false, status: 503, error: 'Unable to verify sign-in right now. Please try again shortly.' };
  }

  if (!publicKey) {
    return { ok: false, status: 401, error: 'Sign-in token key could not be verified.' };
  }

  let validSignature = false;
  try {
    const signedData = Buffer.from(`${headerB64}.${payloadB64}`, 'utf8');
    const signature = Buffer.from(sigB64, 'base64url');
    validSignature = crypto.verify('RSA-SHA256', signedData, publicKey, signature);
  } catch {
    validSignature = false;
  }

  if (!validSignature) {
    return { ok: false, status: 401, error: 'Sign-in token signature verification failed.' };
  }

  const emailVerified = payload.email_verified === true;
  if (options.requireEmailVerified && !emailVerified) {
    return {
      ok: false,
      status: 403,
      error: 'A verified Google email address is required to generate new discoveries.',
    };
  }

  return {
    ok: true,
    user: {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      emailVerified,
    },
  };
}

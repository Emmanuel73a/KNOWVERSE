import fs from 'fs';
import path from 'path';
import {
  handleCompareConcepts,
  handleExplainAgain,
  handleGenerateDiscovery,
  handleGenerateQuiz,
  handleGoDeeper,
} from '../../api-core/discover.ts';
import {
  MAX_API_BODY_BYTES,
  RateLimiter,
  SAFE_API_HEADERS,
  extractClientIp,
  getHeaderValue,
  isAllowedRequestOrigin,
  isPlainObject,
  sanitizePlainObject,
} from '../../api-core/security.ts';
import { verifyFirebaseIdToken } from '../../api-core/firebaseAuth.ts';

interface NetlifyEvent {
  httpMethod?: string;
  path?: string;
  rawUrl?: string;
  headers?: Record<string, string | undefined>;
  body?: string | null;
  isBase64Encoded?: boolean;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const apiGeneralIpLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 30, maxKeys: 2000 });
const apiGeneralUserLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 20, maxKeys: 2000 });
const apiGenerateUserLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 5, maxKeys: 2000 });
const downloadLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 30, maxKeys: 2000 });

const JSON_HEADERS: Record<string, string> = {
  ...SAFE_API_HEADERS,
  'Content-Type': 'application/json; charset=utf-8',
};

function jsonResponse(
  statusCode: number,
  body: Record<string, unknown>,
  extraHeaders: Record<string, string> = {}
): NetlifyResponse {
  return {
    statusCode,
    headers: { ...JSON_HEADERS, ...extraHeaders },
    body: JSON.stringify(body),
  };
}

function getNormalizedRoute(event: NetlifyEvent): string {
  const raw = event.path || '';
  const stripped = raw
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '')
    .replace(/\/+$/, '');
  return stripped || '/';
}

type ParseResult =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; status: number; error: string };

function parseBodyStrict(event: NetlifyEvent): ParseResult {
  if (!event.body) {
    return { ok: true, data: {} };
  }

  // Guard before base64 decoding so huge payloads cannot spike memory
  const maxEncodedChars = event.isBase64Encoded
    ? Math.ceil((MAX_API_BODY_BYTES * 4) / 3) + 16
    : MAX_API_BODY_BYTES;
  if (event.body.length > maxEncodedChars) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  let rawBuffer: Buffer;
  try {
    rawBuffer = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64')
      : Buffer.from(event.body, 'utf8');
  } catch {
    return { ok: false, status: 400, error: 'Invalid request encoding.' };
  }

  if (rawBuffer.byteLength > MAX_API_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload is too large.' };
  }

  try {
    const parsed: unknown = JSON.parse(rawBuffer.toString('utf8'));
    if (!isPlainObject(parsed)) {
      return { ok: false, status: 400, error: 'Request body must be a JSON object.' };
    }
    return { ok: true, data: sanitizePlainObject(parsed) };
  } catch {
    return { ok: false, status: 400, error: 'Malformed JSON request body.' };
  }
}

const DISCOVER_ROUTES: Record<
  string,
  {
    userLimiter: RateLimiter;
    requireEmailVerified?: boolean;
    handler: (input: unknown) => Promise<{ status: number; body: Record<string, unknown> }>;
  }
> = {
  '/discover/generate': {
    userLimiter: apiGenerateUserLimiter,
    requireEmailVerified: true,
    handler: handleGenerateDiscovery,
  },
  '/discover/explain': { userLimiter: apiGeneralUserLimiter, handler: handleExplainAgain },
  '/discover/deeper': { userLimiter: apiGeneralUserLimiter, handler: handleGoDeeper },
  '/discover/compare': { userLimiter: apiGeneralUserLimiter, handler: handleCompareConcepts },
  '/discover/quiz': { userLimiter: apiGeneralUserLimiter, handler: handleGenerateQuiz },
};

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  const method = (event.httpMethod || 'GET').toUpperCase();
  const route = getNormalizedRoute(event);
  const headers = (event.headers || {}) as Record<string, string | string[] | undefined>;

  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        ...SAFE_API_HEADERS,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
      body: '',
    };
  }

  if (route === '/health') {
    if (method !== 'GET') {
      return jsonResponse(405, { error: 'Method not allowed.' }, { Allow: 'GET' });
    }
    return jsonResponse(200, { ok: true });
  }

  if (route === '/readme/download') {
    if (method !== 'GET') {
      return jsonResponse(405, { error: 'Method not allowed.' }, { Allow: 'GET' });
    }
    const clientIp = extractClientIp(headers);
    const check = downloadLimiter.check(clientIp);
    if (!check.allowed) {
      return jsonResponse(
        429,
        { error: 'Too many download requests. Please try again shortly.' },
        { 'Retry-After': String(check.retryAfterSec) }
      );
    }

    const candidates = [
      path.resolve(process.cwd(), 'README.md'),
      path.resolve(process.cwd(), '../../README.md'),
    ];
    const readmePath = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!readmePath) {
      return jsonResponse(404, { error: 'README.md not found.' });
    }
    return {
      statusCode: 200,
      headers: {
        ...SAFE_API_HEADERS,
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="README.md"',
        'Content-Security-Policy': 'sandbox',
      },
      body: fs.readFileSync(readmePath, 'utf8'),
    };
  }

  if (Object.prototype.hasOwnProperty.call(DISCOVER_ROUTES, route)) {
    if (method !== 'POST') {
      return jsonResponse(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    }

    if (!isAllowedRequestOrigin(headers)) {
      return jsonResponse(403, { error: 'Cross-origin requests to this API are not permitted.' });
    }

    const clientIp = extractClientIp(headers);
    const ipCheck = apiGeneralIpLimiter.check(clientIp);
    if (!ipCheck.allowed) {
      return jsonResponse(
        429,
        { error: 'Too many requests from this network. Please wait a moment before trying again.' },
        { 'Retry-After': String(ipCheck.retryAfterSec) }
      );
    }

    const routeConfig = DISCOVER_ROUTES[route];
    const authHeader = getHeaderValue(headers, 'authorization');
    const authResult = await verifyFirebaseIdToken(authHeader, {
      requireEmailVerified: routeConfig.requireEmailVerified,
    });
    if (!authResult.ok) {
      return jsonResponse(authResult.status, { error: authResult.error });
    }

    const uidKey = `uid:${authResult.user.uid}`;
    const userGeneralCheck = apiGeneralUserLimiter.check(uidKey);
    if (!userGeneralCheck.allowed) {
      return jsonResponse(
        429,
        { error: 'Too many requests on your account. Please wait a moment and try again.' },
        { 'Retry-After': String(userGeneralCheck.retryAfterSec) }
      );
    }

    let remaining = userGeneralCheck.remaining;
    if (routeConfig.userLimiter !== apiGeneralUserLimiter) {
      const routeCheck = routeConfig.userLimiter.check(uidKey);
      if (!routeCheck.allowed) {
        return jsonResponse(
          429,
          { error: 'Rate limit reached for this action. Please wait a moment and try again.' },
          { 'Retry-After': String(routeCheck.retryAfterSec) }
        );
      }
      remaining = routeCheck.remaining;
    }

    const parsed = parseBodyStrict(event);
    if (!parsed.ok) {
      return jsonResponse(parsed.status, { error: parsed.error });
    }

    const result = await routeConfig.handler(parsed.data);
    return jsonResponse(result.status, result.body, {
      'X-RateLimit-Remaining': String(remaining),
    });
  }

  return jsonResponse(404, { error: `API route not found: ${method} /api${route}` });
}

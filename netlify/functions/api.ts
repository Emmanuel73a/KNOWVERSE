import fs from 'fs';
import path from 'path';
import {
  handleCompareConcepts,
  handleExplainAgain,
  handleGenerateDiscovery,
  handleGenerateQuiz,
  handleGoDeeper,
} from '../../api-core/discover.ts';
import { handleSynthesizeSpeech } from '../../api-core/tts.ts';
import { handleGetDailyDiscovery } from '../../api-core/dailyDiscovery.ts';
import {
  MAX_API_BODY_BYTES,
  SAFE_API_HEADERS,
  extractClientIp,
  getHeaderValue,
  isAllowedRequestOrigin,
  isPlainObject,
  sanitizePlainObject,
} from '../../api-core/security.ts';
import {
  buildRateLimitHeaders,
  checkAndConsumeAll,
  createAppRateLimiters,
  formatRetryWait,
  type MultiWindowRateLimiter,
} from '../../api-core/rateLimit.ts';
import { verifyFirebaseIdToken } from '../../api-core/firebaseAuth.ts';

interface NetlifyEvent {
  httpMethod?: string;
  path?: string;
  rawUrl?: string;
  queryStringParameters?: Record<string, string | undefined> | null;
  headers?: Record<string, string | undefined>;
  body?: string | null;
  isBase64Encoded?: boolean;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const rateLimiters = createAppRateLimiters(2000);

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
    ipLimiter?: MultiWindowRateLimiter;
    baseUserLimiter?: MultiWindowRateLimiter;
    baseUserMessage?: string;
    routeLimiter?: MultiWindowRateLimiter;
    routeMessage?: string;
    requireEmailVerified?: boolean;
    handler: (input: unknown) => Promise<{ status: number; body: Record<string, unknown> }>;
  }
> = {
  '/discover/generate': {
    routeLimiter: rateLimiters.generateUser,
    requireEmailVerified: true,
    handler: handleGenerateDiscovery,
  },
  '/discover/explain': { handler: handleExplainAgain },
  '/discover/deeper': { handler: handleGoDeeper },
  '/discover/compare': { handler: handleCompareConcepts },
  '/discover/quiz': { handler: handleGenerateQuiz },
  '/discover/tts': {
    ipLimiter: rateLimiters.ttsIp,
    baseUserLimiter: rateLimiters.ttsUser,
    baseUserMessage: 'You have reached the audio narration limit.',
    handler: handleSynthesizeSpeech,
  },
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
    const clientIp = extractClientIp(headers);
    const check = rateLimiters.healthIp.check(clientIp);
    const rlHeaders = buildRateLimitHeaders(check);
    if (!check.allowed) {
      return jsonResponse(
        429,
        {
          error: `Too many health check requests. Please wait ${formatRetryWait(check.retryAfterSec)}.`,
          retryAfterSec: check.retryAfterSec,
        },
        rlHeaders
      );
    }
    return jsonResponse(200, { ok: true }, rlHeaders);
  }

  if (route === '/readme/download') {
    if (method !== 'GET') {
      return jsonResponse(405, { error: 'Method not allowed.' }, { Allow: 'GET' });
    }
    const clientIp = extractClientIp(headers);
    const check = rateLimiters.downloadIp.check(clientIp);
    const rlHeaders = buildRateLimitHeaders(check);
    if (!check.allowed) {
      return jsonResponse(
        429,
        {
          error: `Too many download requests. Please wait ${formatRetryWait(check.retryAfterSec)} before trying again.`,
          retryAfterSec: check.retryAfterSec,
        },
        rlHeaders
      );
    }

    const candidates = [
      path.resolve(process.cwd(), 'README.md'),
      path.resolve(process.cwd(), '../../README.md'),
    ];
    const readmePath = candidates.find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    if (!readmePath) {
      return jsonResponse(404, { error: 'README.md not found.' }, rlHeaders);
    }
    return {
      statusCode: 200,
      headers: {
        ...SAFE_API_HEADERS,
        ...rlHeaders,
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="README.md"',
        'Content-Security-Policy': 'sandbox',
      },
      body: fs.readFileSync(readmePath, 'utf8'),
    };
  }

  if (route === '/discover/daily') {
    if (method !== 'GET') {
      return jsonResponse(405, { error: 'Method not allowed.' }, { Allow: 'GET' });
    }
    const clientIp = extractClientIp(headers);
    const check = rateLimiters.dailyIp.check(clientIp);
    const rlHeaders = buildRateLimitHeaders(check);
    if (!check.allowed) {
      return jsonResponse(
        429,
        {
          error: `Too many requests from this network. Please wait ${formatRetryWait(check.retryAfterSec)} before trying again.`,
          retryAfterSec: check.retryAfterSec,
        },
        rlHeaders
      );
    }

    let rawDate = event.queryStringParameters?.date;
    if (!rawDate && event.rawUrl) {
      try {
        rawDate = new URL(event.rawUrl).searchParams.get('date') || undefined;
      } catch {
        rawDate = undefined;
      }
    }
    const result = await handleGetDailyDiscovery(rawDate);
    return jsonResponse(result.status, result.body, rlHeaders);
  }

  if (Object.prototype.hasOwnProperty.call(DISCOVER_ROUTES, route)) {
    if (method !== 'POST') {
      return jsonResponse(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    }

    if (!isAllowedRequestOrigin(headers)) {
      return jsonResponse(403, { error: 'Cross-origin requests to this API are not permitted.' });
    }

    const routeConfig = DISCOVER_ROUTES[route];
    const clientIp = extractClientIp(headers);
    const ipLimiter = routeConfig.ipLimiter ?? rateLimiters.apiIp;
    const ipCheck = ipLimiter.check(clientIp);
    if (!ipCheck.allowed) {
      return jsonResponse(
        429,
        {
          error: `Too many requests from this network. Please wait ${formatRetryWait(ipCheck.retryAfterSec)} before trying again.`,
          retryAfterSec: ipCheck.retryAfterSec,
        },
        buildRateLimitHeaders(ipCheck)
      );
    }

    const authHeader = getHeaderValue(headers, 'authorization');
    const authResult = await verifyFirebaseIdToken(authHeader, {
      requireEmailVerified: routeConfig.requireEmailVerified,
    });
    if (!authResult.ok) {
      return jsonResponse(authResult.status, { error: authResult.error });
    }

    const uidKey = `uid:${authResult.user.uid}`;
    const checks: Array<{ limiter: MultiWindowRateLimiter; key: string; message: string }> = [
      {
        limiter: routeConfig.baseUserLimiter ?? rateLimiters.aiUser,
        key: uidKey,
        message: routeConfig.baseUserMessage ?? 'Too many AI requests on your account.',
      },
    ];
    if (routeConfig.routeLimiter) {
      checks.push({
        limiter: routeConfig.routeLimiter,
        key: uidKey,
        message: routeConfig.routeMessage ?? 'You have reached the discovery generation limit.',
      });
    }

    const userCheck = checkAndConsumeAll(checks);
    const rlHeaders = buildRateLimitHeaders(userCheck.decision);
    if (!userCheck.ok) {
      return jsonResponse(
        429,
        {
          error: `${userCheck.message} Please wait ${formatRetryWait(userCheck.decision.retryAfterSec)} before trying again.`,
          retryAfterSec: userCheck.decision.retryAfterSec,
        },
        rlHeaders
      );
    }

    const parsed = parseBodyStrict(event);
    if (!parsed.ok) {
      return jsonResponse(parsed.status, { error: parsed.error }, rlHeaders);
    }

    const result = await routeConfig.handler(parsed.data);
    return jsonResponse(result.status, result.body, rlHeaders);
  }

  return jsonResponse(404, { error: `API route not found: ${method} /api${route}` });
}

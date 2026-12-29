import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  handleCompareConcepts,
  handleExplainAgain,
  handleGenerateDiscovery,
  handleGenerateQuiz,
  handleGoDeeper,
} from './api-core/discover.ts';
import { handleSynthesizeSpeech } from './api-core/tts.ts';
import { handleGetDailyDiscovery } from './api-core/dailyDiscovery.ts';
import {
  MAX_API_BODY_BYTES,
  SAFE_API_HEADERS,
  SAFE_BASE_HEADERS,
  extractClientIp,
  getHeaderValue,
  isAllowedRequestOrigin,
  isPathInsideDir,
  redactSecrets,
} from './api-core/security.ts';
import {
  buildRateLimitHeaders,
  checkAndConsumeAll,
  createAppRateLimiters,
  formatRetryWait,
  type MultiWindowRateLimiter,
} from './api-core/rateLimit.ts';
import { verifyFirebaseIdToken } from './api-core/firebaseAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared multi-window rate limiters (burst/min + sustained/hour + daily caps)
const rateLimiters = createAppRateLimiters(5000);

// Production CSP compatible with Google Fonts, Firebase Auth/Firestore, and AI Studio iframe preview
const PROD_CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://www.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' https: data: blob:",
  "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.gstatic.com wss://*.firebaseio.com",
  "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com https://*.google.com",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Global security headers (never sets X-Frame-Options or restrictive COOP so iframe preview & Google popup keep working)
app.use((_req: Request, res: Response, next: NextFunction) => {
  for (const [key, value] of Object.entries(SAFE_BASE_HEADERS)) {
    res.setHeader(key, value);
  }
  if (isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Content-Security-Policy', PROD_CSP);
  }
  next();
});

// Tight security headers for all /api/* routes
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  for (const [key, value] of Object.entries(SAFE_API_HEADERS)) {
    res.setHeader(key, value);
  }
  next();
});

app.use('/api', express.json({ limit: MAX_API_BODY_BYTES, strict: true }));

// Catch malformed JSON and oversized request bodies without leaking HTML/stack traces
app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
  const errObj = err as { type?: string; status?: number } | null;
  if (errObj?.type === 'entity.too.large' || errObj?.status === 413) {
    res.status(413).json({ error: 'Request payload is too large.' });
    return;
  }
  if (err instanceof SyntaxError && errObj?.status === 400) {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }
  next(err);
});

function applyRateLimitHeaders(
  res: Response,
  headers: Record<string, string>
): void {
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value);
  }
}

function guardDiscoverRequest(options: {
  ipLimiter?: MultiWindowRateLimiter;
  baseUserLimiter?: MultiWindowRateLimiter;
  baseUserMessage?: string;
  routeLimiter?: MultiWindowRateLimiter;
  routeMessage?: string;
  requireEmailVerified?: boolean;
}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!isAllowedRequestOrigin(req.headers)) {
      res.status(403).json({ error: 'Cross-origin requests to this API are not permitted.' });
      return;
    }

    const clientIp = extractClientIp(req.headers, req.ip || req.socket.remoteAddress);
    const ipLimiter = options.ipLimiter ?? rateLimiters.apiIp;
    const ipCheck = ipLimiter.check(clientIp);
    if (!ipCheck.allowed) {
      applyRateLimitHeaders(res, buildRateLimitHeaders(ipCheck));
      res.status(429).json({
        error: `Too many requests from this network. Please wait ${formatRetryWait(ipCheck.retryAfterSec)} before trying again.`,
        retryAfterSec: ipCheck.retryAfterSec,
      });
      return;
    }

    const authHeader = getHeaderValue(req.headers, 'authorization');
    const authResult = await verifyFirebaseIdToken(authHeader, {
      requireEmailVerified: options.requireEmailVerified,
    });
    if (!authResult.ok) {
      res.status(authResult.status).json({ error: authResult.error });
      return;
    }

    const uidKey = `uid:${authResult.user.uid}`;
    const checks: Array<{ limiter: MultiWindowRateLimiter; key: string; message: string }> = [
      {
        limiter: options.baseUserLimiter ?? rateLimiters.aiUser,
        key: uidKey,
        message: options.baseUserMessage ?? 'Too many AI requests on your account.',
      },
    ];
    if (options.routeLimiter) {
      checks.push({
        limiter: options.routeLimiter,
        key: uidKey,
        message: options.routeMessage ?? 'You have reached the discovery generation limit.',
      });
    }

    const userCheck = checkAndConsumeAll(checks);
    applyRateLimitHeaders(res, buildRateLimitHeaders(userCheck.decision));
    if (!userCheck.ok) {
      res.status(429).json({
        error: `${userCheck.message} Please wait ${formatRetryWait(userCheck.decision.retryAfterSec)} before trying again.`,
        retryAfterSec: userCheck.decision.retryAfterSec,
      });
      return;
    }

    next();
  };
}

// Health endpoint (lightweight IP cap)
app.get('/api/health', (req: Request, res: Response) => {
  const clientIp = extractClientIp(req.headers, req.ip || req.socket.remoteAddress);
  const check = rateLimiters.healthIp.check(clientIp);
  applyRateLimitHeaders(res, buildRateLimitHeaders(check));
  if (!check.allowed) {
    res.status(429).json({
      error: `Too many health check requests. Please wait ${formatRetryWait(check.retryAfterSec)}.`,
      retryAfterSec: check.retryAfterSec,
    });
    return;
  }
  res.json({ ok: true });
});
app.all('/api/health', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET');
  res.status(405).json({ error: 'Method not allowed.' });
});

// Downloadable README.md endpoint (strictly confined static file path)
app.get('/api/readme/download', (req: Request, res: Response) => {
  const clientIp = extractClientIp(req.headers, req.ip || req.socket.remoteAddress);
  const check = rateLimiters.downloadIp.check(clientIp);
  applyRateLimitHeaders(res, buildRateLimitHeaders(check));
  if (!check.allowed) {
    res.status(429).json({
      error: `Too many download requests. Please wait ${formatRetryWait(check.retryAfterSec)} before trying again.`,
      retryAfterSec: check.retryAfterSec,
    });
    return;
  }

  const readmePath = path.resolve(__dirname, 'README.md');
  if (!isPathInsideDir(readmePath, __dirname, path.sep) || !fs.existsSync(readmePath)) {
    res.status(404).json({ error: 'README.md not found.' });
    return;
  }
  const stat = fs.statSync(readmePath);
  if (!stat.isFile()) {
    res.status(404).json({ error: 'README.md not found.' });
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="README.md"');
  res.setHeader('Content-Security-Policy', 'sandbox');
  res.sendFile(readmePath);
});
app.all('/api/readme/download', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET');
  res.status(405).json({ error: 'Method not allowed.' });
});

// Public server-cached daily discovery endpoint (server-controlled topic, clamped to ±1 day UTC)
app.get('/api/discover/daily', async (req: Request, res: Response) => {
  const clientIp = extractClientIp(req.headers, req.ip || req.socket.remoteAddress);
  const check = rateLimiters.dailyIp.check(clientIp);
  applyRateLimitHeaders(res, buildRateLimitHeaders(check));
  if (!check.allowed) {
    res.status(429).json({
      error: `Too many requests from this network. Please wait ${formatRetryWait(check.retryAfterSec)} before trying again.`,
      retryAfterSec: check.retryAfterSec,
    });
    return;
  }

  const rawDate = typeof req.query.date === 'string' ? req.query.date : undefined;
  const result = await handleGetDailyDiscovery(rawDate);
  res.status(result.status).json(result.body);
});
app.all('/api/discover/daily', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET');
  res.status(405).json({ error: 'Method not allowed.' });
});

const discoverRoutes: Array<{
  path: string;
  ipLimiter?: MultiWindowRateLimiter;
  baseUserLimiter?: MultiWindowRateLimiter;
  baseUserMessage?: string;
  routeLimiter?: MultiWindowRateLimiter;
  routeMessage?: string;
  requireEmailVerified?: boolean;
  handler: (input: unknown) => Promise<{ status: number; body: Record<string, unknown> }>;
}> = [
  {
    path: '/api/discover/generate',
    routeLimiter: rateLimiters.generateUser,
    requireEmailVerified: true,
    handler: handleGenerateDiscovery,
  },
  { path: '/api/discover/explain', handler: handleExplainAgain },
  { path: '/api/discover/deeper', handler: handleGoDeeper },
  { path: '/api/discover/compare', handler: handleCompareConcepts },
  { path: '/api/discover/quiz', handler: handleGenerateQuiz },
  {
    path: '/api/discover/tts',
    ipLimiter: rateLimiters.ttsIp,
    baseUserLimiter: rateLimiters.ttsUser,
    baseUserMessage: 'You have reached the audio narration limit.',
    handler: handleSynthesizeSpeech,
  },
];

for (const route of discoverRoutes) {
  app.post(
    route.path,
    guardDiscoverRequest({
      ipLimiter: route.ipLimiter,
      baseUserLimiter: route.baseUserLimiter,
      baseUserMessage: route.baseUserMessage,
      routeLimiter: route.routeLimiter,
      routeMessage: route.routeMessage,
      requireEmailVerified: route.requireEmailVerified,
    }),
    async (req: Request, res: Response) => {
      const result = await route.handler(req.body);
      res.status(result.status).json(result.body);
    }
  );
  app.all(route.path, (_req: Request, res: Response) => {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
  });
}

// Ensure unknown /api/* routes return JSON instead of empty/HTML responses
app.all('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
});

// Safe fallback error handler for /api/* (never leaks stack traces or secrets)
app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const msg = err instanceof Error ? redactSecrets(err.message) : 'Unexpected server error';
  console.error('[KNOWVERSE UNHANDLED API ERROR]', msg);
  if (res.headersSent) return;
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

// Mount Vite middleware in dev, static dist in production
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { dotfiles: 'ignore' }));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.resolve(distPath, 'index.html');
      if (isPathInsideDir(indexHtml, distPath, path.sep) && fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`KNOWVERSE server listening on http://localhost:${PORT}`);
  });

  // Mitigate slow-loris / stalled-body DoS attacks
  server.headersTimeout = 15_000;
  server.requestTimeout = 45_000;
  server.keepAliveTimeout = 10_000;
  server.maxHeadersCount = 64;
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

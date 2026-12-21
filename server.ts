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
import {
  MAX_API_BODY_BYTES,
  RateLimiter,
  SAFE_API_HEADERS,
  SAFE_BASE_HEADERS,
  extractClientIp,
  getHeaderValue,
  isAllowedRequestOrigin,
  isPathInsideDir,
  redactSecrets,
} from './api-core/security.ts';
import { verifyFirebaseIdToken } from './api-core/firebaseAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Sliding-window rate limiters (bounded memory, enforced by both IP and verified user ID)
const apiGeneralIpLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 30, maxKeys: 5000 });
const apiGeneralUserLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 20, maxKeys: 5000 });
const apiGenerateUserLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 5, maxKeys: 5000 });
const downloadLimiter = new RateLimiter({ windowMs: 60_000, maxRequests: 30, maxKeys: 5000 });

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

function guardDiscoverRequest(options: {
  userLimiter: RateLimiter;
  requireEmailVerified?: boolean;
}) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!isAllowedRequestOrigin(req.headers)) {
      res.status(403).json({ error: 'Cross-origin requests to this API are not permitted.' });
      return;
    }

    const clientIp = extractClientIp(req.headers, req.ip || req.socket.remoteAddress);
    const ipCheck = apiGeneralIpLimiter.check(clientIp);
    if (!ipCheck.allowed) {
      res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests from this network. Please wait a moment before trying again.',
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
    const userGeneralCheck = apiGeneralUserLimiter.check(uidKey);
    if (!userGeneralCheck.allowed) {
      res.setHeader('Retry-After', String(userGeneralCheck.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests on your account. Please wait a moment and try again.',
      });
      return;
    }

    let remaining = userGeneralCheck.remaining;
    if (options.userLimiter !== apiGeneralUserLimiter) {
      const routeCheck = options.userLimiter.check(uidKey);
      if (!routeCheck.allowed) {
        res.setHeader('Retry-After', String(routeCheck.retryAfterSec));
        res.status(429).json({
          error: 'Rate limit reached for this action. Please wait a moment and try again.',
        });
        return;
      }
      remaining = routeCheck.remaining;
    }

    res.setHeader('X-RateLimit-Remaining', String(remaining));
    next();
  };
}

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});
app.all('/api/health', (_req: Request, res: Response) => {
  res.setHeader('Allow', 'GET');
  res.status(405).json({ error: 'Method not allowed.' });
});

// Downloadable README.md endpoint (strictly confined static file path)
app.get('/api/readme/download', (req: Request, res: Response) => {
  const clientIp = extractClientIp(req.headers, req.ip || req.socket.remoteAddress);
  const check = downloadLimiter.check(clientIp);
  if (!check.allowed) {
    res.setHeader('Retry-After', String(check.retryAfterSec));
    res.status(429).json({ error: 'Too many download requests. Please try again shortly.' });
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

const discoverRoutes: Array<{
  path: string;
  userLimiter: RateLimiter;
  requireEmailVerified?: boolean;
  handler: (input: unknown) => Promise<{ status: number; body: Record<string, unknown> }>;
}> = [
  {
    path: '/api/discover/generate',
    userLimiter: apiGenerateUserLimiter,
    requireEmailVerified: true,
    handler: handleGenerateDiscovery,
  },
  { path: '/api/discover/explain', userLimiter: apiGeneralUserLimiter, handler: handleExplainAgain },
  { path: '/api/discover/deeper', userLimiter: apiGeneralUserLimiter, handler: handleGoDeeper },
  { path: '/api/discover/compare', userLimiter: apiGeneralUserLimiter, handler: handleCompareConcepts },
  { path: '/api/discover/quiz', userLimiter: apiGeneralUserLimiter, handler: handleGenerateQuiz },
];

for (const route of discoverRoutes) {
  app.post(
    route.path,
    guardDiscoverRequest({
      userLimiter: route.userLimiter,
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

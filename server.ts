import 'dotenv/config';
import express, { type Request, type Response } from 'express';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Downloadable README.md endpoint
app.get('/api/readme/download', (_req: Request, res: Response) => {
  const readmePath = path.resolve(__dirname, 'README.md');
  if (!fs.existsSync(readmePath)) {
    res.status(404).json({ error: 'README.md not found.' });
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="README.md"');
  res.sendFile(readmePath);
});

// 1. Generate a new verified discovery
app.post('/api/discover/generate', async (req: Request, res: Response) => {
  const result = await handleGenerateDiscovery((req.body ?? {}) as Record<string, unknown>);
  res.status(result.status).json(result.body);
});

// 2. "Explain It Again" — simplify without sacrificing accuracy
app.post('/api/discover/explain', async (req: Request, res: Response) => {
  const result = await handleExplainAgain((req.body ?? {}) as Record<string, unknown>);
  res.status(result.status).json(result.body);
});

// 3. "Go Deeper" — advanced academic analysis with terminology & real references
app.post('/api/discover/deeper', async (req: Request, res: Response) => {
  const result = await handleGoDeeper((req.body ?? {}) as Record<string, unknown>);
  res.status(result.status).json(result.body);
});

// 4. Concept Comparison
app.post('/api/discover/compare', async (req: Request, res: Response) => {
  const result = await handleCompareConcepts((req.body ?? {}) as Record<string, unknown>);
  res.status(result.status).json(result.body);
});

// 5. Generate fresh practice quiz questions
app.post('/api/discover/quiz', async (req: Request, res: Response) => {
  const result = await handleGenerateQuiz((req.body ?? {}) as Record<string, unknown>);
  res.status(result.status).json(result.body);
});

// Ensure unknown /api/* routes return JSON instead of empty/HTML responses
app.all('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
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
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KNOWVERSE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

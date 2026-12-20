import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const CATEGORY_LABELS: Record<string, string> = {
  linguistics: 'English Language and Linguistics',
  literature: 'Literature and Literary Studies',
  science: 'Science and Technology',
  history: 'History and Civilisation',
  philosophy: 'Philosophy and Critical Thinking',
  economics: 'Economics, Business and Society',
  arts: 'Arts, Culture and General Knowledge',
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.'),
      { status: 503 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sendGeminiError(res: Response, err: unknown, fallbackMessage: string) {
  const message = err instanceof Error ? err.message : String(err);
  const statusHint = (err as { status?: number })?.status;

  let status = typeof statusHint === 'number' ? statusHint : 500;
  let userMessage = message || fallbackMessage;

  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    status = 403;
    userMessage = 'The Gemini API key was rejected. Please verify it in Settings > Secrets.';
  } else if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    status = 429;
    userMessage = 'Rate limit reached for knowledge generation. Please wait a moment and try again.';
  } else if (message.includes('NOT_FOUND')) {
    status = 404;
    userMessage = 'The configured AI model is unavailable. Please try again later.';
  }

  console.error('[KNOWVERSE API ERROR]', { status, message });
  res.status(status).json({ error: userMessage });
}

function safeJsonParse<T>(raw: string | undefined, fallbackLabel: string): T {
  if (!raw) {
    throw new Error(`Empty response received for ${fallbackLabel}.`);
  }
  const trimmed = raw.trim().replace(/^```json\s*/i, '').replace(/```\s*$/, '');
  return JSON.parse(trimmed) as T;
}

const SYSTEM_BASE = `You are the chief research editor for KNOWVERSE, an intellectual daily knowledge discovery platform focused primarily on English Language, Linguistics, Literature, and Communication, while covering science, history, philosophy, economics, and culture.

Editorial standards:
1. Accuracy above all: Never fabricate academic theories, dates, etymologies, terminology, historical events, or scholarly citations. Only cite real, well-established authors, works, and institutions.
2. Distinguish clearly between established scholarly consensus, working hypotheses, and debated interpretations in the epistemicNote field.
3. Intellectual substance: Avoid superficial trivia, recycled listicle facts, or overly simplistic definitions. Write with calm editorial elegance and precision.
4. Contextual relevance: Where genuinely fitting and authentic, include examples reflecting African and Ghanaian linguistic, literary, or historical contexts alongside global examples.
5. Clarity: Make rigorous concepts lucid and memorable without condescending to the reader.`;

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
  try {
    const ai = getGeminiClient();
    const {
      categoryId = 'linguistics',
      subcategory,
      difficulty = 'intermediate',
      existingTitles = [],
      focusHint = '',
    } = req.body ?? {};

    const validCategory = CATEGORY_LABELS[categoryId] ? categoryId : 'linguistics';
    const categoryLabel = CATEGORY_LABELS[validCategory];
    const safeDifficulty = ['foundational', 'intermediate', 'advanced'].includes(difficulty)
      ? difficulty
      : 'intermediate';

    const avoidList = Array.isArray(existingTitles)
      ? existingTitles.slice(0, 60).map((t) => String(t).slice(0, 120))
      : [];

    const prompt = `Research and compose one genuinely fascinating, lesser-known daily knowledge discovery for KNOWVERSE.

Category: ${categoryLabel} (${validCategory})
${subcategory ? `Subcategory focus: ${String(subcategory).slice(0, 100)}` : ''}
Difficulty level: ${safeDifficulty}
${focusHint ? `Specific curiosity hint: ${String(focusHint).slice(0, 200)}` : ''}
${avoidList.length > 0 ? `DO NOT repeat or closely duplicate any of these existing titles:\n- ${avoidList.join('\n- ')}` : ''}

Requirements:
- If the category is linguistics, prioritize captivating real linguistic concepts (e.g., pragmatics, phonetics, morphology, etymology, sociolinguistics, psycholinguistics, discourse analysis, Ghanaian English or Akan-English contact features, rare grammatical structures, semantic shifts, or rhetorical phenomena).
- Include 3 quiz questions mixing question types: one "multiple_choice" (4 options), one "true_false" (options: ["True", "False"]), and one "fill_blank" (with a single concise exact answer word/phrase).
- Include 2–4 real, verifiable references (books, linguists, peer-reviewed concepts, or reputable reference works — never invent page numbers or DOIs).
- Provide pronunciation (IPA) and etymology if relevant to linguistics/literature; otherwise empty string.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_BASE,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            subcategory: { type: 'string' },
            pronunciation: { type: 'string' },
            etymology: { type: 'string' },
            readTimeMinutes: { type: 'integer' },
            concept: { type: 'string' },
            deepExplanation: { type: 'string' },
            interestingExample: { type: 'string' },
            realWorldApplication: { type: 'string' },
            didYouKnow: { type: 'string' },
            whyItMatters: { type: 'string' },
            epistemicNote: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['multiple_choice', 'true_false', 'fill_blank'] },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answer: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['type', 'prompt', 'options', 'answer', 'explanation'],
              },
            },
            furtherExploration: { type: 'array', items: { type: 'string' } },
            references: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'title',
            'subcategory',
            'concept',
            'deepExplanation',
            'interestingExample',
            'realWorldApplication',
            'didYouKnow',
            'whyItMatters',
            'epistemicNote',
            'questions',
            'furtherExploration',
            'references',
            'readTimeMinutes',
          ],
        },
      },
    });

    const parsed = safeJsonParse<Record<string, unknown>>(
      interaction.output_text,
      'discovery generation'
    );

    res.json({
      discovery: {
        ...parsed,
        categoryId: validCategory,
        isLinguistCorner: validCategory === 'linguistics',
        difficulty: safeDifficulty,
        readTimeMinutes: Math.max(2, Math.min(12, Number(parsed.readTimeMinutes) || 4)),
      },
    });
  } catch (err) {
    sendGeminiError(res, err, 'Failed to generate a new discovery.');
  }
});

// 2. "Explain It Again" — simplify without sacrificing accuracy
app.post('/api/discover/explain', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { title, concept, deepExplanation, category } = req.body ?? {};
    if (!title || !concept) {
      res.status(400).json({ error: 'Discovery title and concept are required.' });
      return;
    }

    const prompt = `Re-explain the following concept in plain, memorable, everyday language without losing factual accuracy. Use one crisp analogy grounded in daily life (and feel free to draw from relatable Ghanaian or universal everyday scenes if natural). Keep it structured and concise (under 220 words total).

Title: ${String(title).slice(0, 180)}
Category: ${String(category || '').slice(0, 100)}
Core Concept: ${String(concept).slice(0, 1000)}
Original Explanation: ${String(deepExplanation || '').slice(0, 3000)}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_BASE,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            analogy: { type: 'string' },
            oneSentenceTakeaway: { type: 'string' },
            commonMisconception: { type: 'string' },
          },
          required: ['summary', 'analogy', 'oneSentenceTakeaway', 'commonMisconception'],
        },
      },
    });

    const data = safeJsonParse(interaction.output_text, 'simplified explanation');
    res.json(data);
  } catch (err) {
    sendGeminiError(res, err, 'Failed to simplify explanation.');
  }
});

// 3. "Go Deeper" — advanced academic analysis with terminology & real references
app.post('/api/discover/deeper', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { title, concept, deepExplanation, category } = req.body ?? {};
    if (!title || !concept) {
      res.status(400).json({ error: 'Discovery title and concept are required.' });
      return;
    }

    const prompt = `Provide an advanced, graduate-seminar-level academic expansion of this discovery. Include precise disciplinary terminology, theoretical debates or nuances, historical lineage of the idea, and real, verifiable scholarly readings (never fabricate titles, dates, or citations). Keep prose rigorous, clear, and well-structured.

Title: ${String(title).slice(0, 180)}
Category: ${String(category || '').slice(0, 100)}
Core Concept: ${String(concept).slice(0, 1000)}
Baseline Explanation: ${String(deepExplanation || '').slice(0, 3000)}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_BASE,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            academicAnalysis: { type: 'string' },
            keyTerms: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  term: { type: 'string' },
                  definition: { type: 'string' },
                },
                required: ['term', 'definition'],
              },
            },
            openQuestions: { type: 'array', items: { type: 'string' } },
            scholarlyReadings: { type: 'array', items: { type: 'string' } },
          },
          required: ['academicAnalysis', 'keyTerms', 'openQuestions', 'scholarlyReadings'],
        },
      },
    });

    const data = safeJsonParse(interaction.output_text, 'deep analysis');
    res.json(data);
  } catch (err) {
    sendGeminiError(res, err, 'Failed to generate deeper academic analysis.');
  }
});

// 4. Concept Comparison
app.post('/api/discover/compare', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { first, second } = req.body ?? {};
    if (!first?.title || !second?.title) {
      res.status(400).json({ error: 'Two concepts are required for comparison.' });
      return;
    }

    const prompt = `Compare these two intellectual concepts thoughtfully and concisely. Highlight structural parallels, decisive differences, a surprising conceptual bridge, and when a thinker should distinguish between them.

Concept A: ${String(first.title).slice(0, 180)} (${String(first.category || '').slice(0, 80)})
Definition A: ${String(first.concept || '').slice(0, 800)}

Concept B: ${String(second.title).slice(0, 180)} (${String(second.category || '').slice(0, 80)})
Definition B: ${String(second.concept || '').slice(0, 800)}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_BASE,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            synthesis: { type: 'string' },
            sharedPrinciples: { type: 'array', items: { type: 'string' } },
            keyDifferences: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dimension: { type: 'string' },
                  firstConcept: { type: 'string' },
                  secondConcept: { type: 'string' },
                },
                required: ['dimension', 'firstConcept', 'secondConcept'],
              },
            },
            surprisingBridge: { type: 'string' },
            practicalTakeaway: { type: 'string' },
          },
          required: ['synthesis', 'sharedPrinciples', 'keyDifferences', 'surprisingBridge', 'practicalTakeaway'],
        },
      },
    });

    const data = safeJsonParse(interaction.output_text, 'concept comparison');
    res.json(data);
  } catch (err) {
    sendGeminiError(res, err, 'Failed to compare concepts.');
  }
});

// 5. Generate fresh practice quiz questions
app.post('/api/discover/quiz', async (req: Request, res: Response) => {
  try {
    const ai = getGeminiClient();
    const { title, concept, deepExplanation } = req.body ?? {};
    if (!title || !concept) {
      res.status(400).json({ error: 'Discovery title and concept are required.' });
      return;
    }

    const prompt = `Create 3 fresh, thought-provoking comprehension questions for the discovery below. Do not write trivial recall questions — test genuine understanding. Include exactly one "multiple_choice" (4 options), one "true_false" (options: ["True", "False"]), and one "fill_blank" (short 1–3 word exact answer).

Title: ${String(title).slice(0, 180)}
Concept: ${String(concept).slice(0, 1000)}
Explanation: ${String(deepExplanation || '').slice(0, 3000)}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_BASE,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: { type: 'string', enum: ['multiple_choice', 'true_false', 'fill_blank'] },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  answer: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['type', 'prompt', 'options', 'answer', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const data = safeJsonParse(interaction.output_text, 'quiz generation');
    res.json(data);
  } catch (err) {
    sendGeminiError(res, err, 'Failed to generate practice quiz.');
  }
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

import fs from 'fs';
import path from 'path';
import {
  handleCompareConcepts,
  handleExplainAgain,
  handleGenerateDiscovery,
  handleGenerateQuiz,
  handleGoDeeper,
} from '../../api-core/discover.ts';

interface NetlifyEvent {
  httpMethod?: string;
  path?: string;
  rawUrl?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const JSON_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json; charset=utf-8',
};

function jsonResponse(statusCode: number, body: Record<string, unknown>): NetlifyResponse {
  return {
    statusCode,
    headers: JSON_HEADERS,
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

function parseBody(event: NetlifyEvent): Record<string, unknown> {
  if (!event.body) return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  const method = (event.httpMethod || 'GET').toUpperCase();
  const route = getNormalizedRoute(event);

  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      body: '',
    };
  }

  if (method === 'GET' && route === '/health') {
    return jsonResponse(200, { ok: true });
  }

  if (method === 'GET' && route === '/readme/download') {
    const candidates = [
      path.resolve(process.cwd(), 'README.md'),
      path.resolve(process.cwd(), '../../README.md'),
    ];
    const readmePath = candidates.find((p) => fs.existsSync(p));
    if (!readmePath) {
      return jsonResponse(404, { error: 'README.md not found.' });
    }
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': 'attachment; filename="README.md"',
      },
      body: fs.readFileSync(readmePath, 'utf8'),
    };
  }

  if (method === 'POST') {
    const body = parseBody(event);

    if (route === '/discover/generate') {
      const result = await handleGenerateDiscovery(body);
      return jsonResponse(result.status, result.body);
    }
    if (route === '/discover/explain') {
      const result = await handleExplainAgain(body);
      return jsonResponse(result.status, result.body);
    }
    if (route === '/discover/deeper') {
      const result = await handleGoDeeper(body);
      return jsonResponse(result.status, result.body);
    }
    if (route === '/discover/compare') {
      const result = await handleCompareConcepts(body);
      return jsonResponse(result.status, result.body);
    }
    if (route === '/discover/quiz') {
      const result = await handleGenerateQuiz(body);
      return jsonResponse(result.status, result.body);
    }
  }

  return jsonResponse(404, { error: `API route not found: ${method} /api${route}` });
}

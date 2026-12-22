import { auth } from './firebase';
import type {
  CategoryId,
  ComparisonResult,
  DifficultyLevel,
  Discovery,
  ExplainAgainResult,
  GoDeeperResult,
  QuizQuestion,
} from '../types';

function formatClientRetryWait(retryAfterHeader: string | null): string | null {
  if (!retryAfterHeader) return null;
  const seconds = Number(retryAfterHeader.trim());
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  const rounded = Math.ceil(seconds);
  if (rounded < 60) return `${rounded} second${rounded === 1 ? '' : 's'}`;
  const mins = Math.ceil(rounded / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'}`;
  const hours = Math.ceil(mins / 60);
  return `${hours} hour${hours === 1 ? '' : 's'}`;
}

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Please sign in with Google to use AI study tools.');
  }

  const idToken = await currentUser.getIdToken();
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    if (response.status === 429) {
      const waitText =
        formatClientRetryWait(response.headers.get('retry-after')) ||
        (payload &&
        typeof payload === 'object' &&
        'retryAfterSec' in payload &&
        Number(payload.retryAfterSec) > 0
          ? formatClientRetryWait(String(payload.retryAfterSec))
          : null);
      if (payload && typeof payload === 'object' && 'error' in payload && payload.error) {
        const message = String(payload.error);
        if (waitText && !/\b(second|minute|hour)/i.test(message)) {
          throw new Error(`${message} Please wait ${waitText}.`);
        }
        throw new Error(message);
      }
      throw new Error(
        waitText
          ? `Rate limit reached. Please wait ${waitText} before trying again.`
          : 'Rate limit reached. Please wait a moment before trying again.'
      );
    }
    if (payload && typeof payload === 'object' && 'error' in payload && payload.error) {
      throw new Error(String(payload.error));
    }
    if (response.status === 404) {
      throw new Error(
        `Unable to reach ${url} (404). Please refresh the page or re-publish the app so the latest backend server is running.`
      );
    }
    throw new Error(`Request failed (${response.status}).`);
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error(
      `Unexpected response from ${url}. Please make sure the app server is running.`
    );
  }

  return payload as T;
}

export async function generateDiscoveryFromAI(params: {
  categoryId: CategoryId;
  subcategory?: string;
  difficulty?: DifficultyLevel;
  existingTitles: string[];
  focusHint?: string;
}): Promise<Discovery> {
  const data = await postJson<{ discovery: Omit<Discovery, 'id' | 'publishedDate' | 'sourceType'> }>(
    '/api/discover/generate',
    params
  );

  const d = data.discovery;
  if (!d || typeof d !== 'object' || typeof d.title !== 'string' || !d.title.trim()) {
    throw new Error('Received an incomplete discovery from the server. Please try again.');
  }
  const slug = d.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const stamp = Date.now().toString(36).slice(-5);
  const today = new Date().toISOString().slice(0, 10);
  const validCategories: CategoryId[] = [
    'linguistics',
    'literature',
    'science',
    'history',
    'philosophy',
    'economics',
    'arts',
  ];
  const safeCategory: CategoryId = validCategories.includes(d.categoryId)
    ? d.categoryId
    : params.categoryId;

  return {
    ...d,
    categoryId: safeCategory,
    readTimeMinutes: Math.max(2, Math.min(12, Math.round(Number(d.readTimeMinutes) || 4))),
    questions: Array.isArray(d.questions) ? d.questions.slice(0, 5) : [],
    furtherExploration: Array.isArray(d.furtherExploration)
      ? d.furtherExploration.filter((s): s is string => typeof s === 'string').slice(0, 8)
      : [],
    references: Array.isArray(d.references)
      ? d.references.filter((s): s is string => typeof s === 'string').slice(0, 8)
      : [],
    id: `${slug || 'discovery'}-${stamp}`,
    publishedDate: today,
    sourceType: 'ai_generated',
    popularityScore: 95,
  };
}

export async function explainConceptAgain(discovery: Discovery): Promise<ExplainAgainResult> {
  return postJson<ExplainAgainResult>('/api/discover/explain', {
    title: discovery.title,
    category: discovery.categoryId,
    concept: discovery.concept,
    deepExplanation: discovery.deepExplanation,
  });
}

export async function goDeeperConcept(discovery: Discovery): Promise<GoDeeperResult> {
  return postJson<GoDeeperResult>('/api/discover/deeper', {
    title: discovery.title,
    category: discovery.categoryId,
    concept: discovery.concept,
    deepExplanation: discovery.deepExplanation,
  });
}

export async function compareConcepts(
  first: Discovery,
  second: Discovery
): Promise<ComparisonResult> {
  return postJson<ComparisonResult>('/api/discover/compare', {
    first: { title: first.title, category: first.categoryId, concept: first.concept },
    second: { title: second.title, category: second.categoryId, concept: second.concept },
  });
}

export async function generateFreshQuiz(discovery: Discovery): Promise<QuizQuestion[]> {
  const data = await postJson<{ questions: QuizQuestion[] }>('/api/discover/quiz', {
    title: discovery.title,
    concept: discovery.concept,
    deepExplanation: discovery.deepExplanation,
  });
  return Array.isArray(data.questions) ? data.questions : [];
}

import type {
  CategoryId,
  ComparisonResult,
  DifficultyLevel,
  Discovery,
  ExplainAgainResult,
  GoDeeperResult,
  QuizQuestion,
} from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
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
  const slug = d.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const stamp = Date.now().toString(36).slice(-5);
  const today = new Date().toISOString().slice(0, 10);

  return {
    ...d,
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

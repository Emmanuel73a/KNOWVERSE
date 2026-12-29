import type { CategoryId, Discovery } from '../types';

const SEEN_KEY = 'knowverse_seen_daily_v1';
const CACHE_KEY = 'knowverse_daily_cache_v1';
const MAX_SEEN_ENTRIES = 365;
const MAX_CACHED_DISCOVERIES = 30;

const VALID_CATEGORIES = new Set<string>([
  'linguistics',
  'literature',
  'science',
  'history',
  'philosophy',
  'economics',
  'arts',
]);

export interface SeenDailyEntry {
  date: string;
  id: string;
  title: string;
}

function isValidCategory(cat: unknown): cat is CategoryId {
  return typeof cat === 'string' && VALID_CATEGORIES.has(cat);
}

export function loadSeenDailyHistory(): SeenDailyEntry[] {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw || raw.length > 256 * 1024) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SeenDailyEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as SeenDailyEntry).date === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test((item as SeenDailyEntry).date) &&
          typeof (item as SeenDailyEntry).id === 'string' &&
          typeof (item as SeenDailyEntry).title === 'string'
      )
      .slice(-MAX_SEEN_ENTRIES);
  } catch {
    return [];
  }
}

export function recordSeenDailyEntry(
  history: SeenDailyEntry[],
  dateIso: string,
  discovery: Discovery
): SeenDailyEntry[] {
  const existingIdx = history.findIndex((e) => e.date === dateIso && e.id === discovery.id);
  if (existingIdx !== -1) return history;
  // Replace an earlier fallback pick for the same date once the fresh daily edition arrives
  const filtered = history.filter((e) => e.date !== dateIso);
  const next = [...filtered, { date: dateIso, id: discovery.id, title: discovery.title }].slice(
    -MAX_SEEN_ENTRIES
  );
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadCachedDailyDiscoveries(): Discovery[] {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw || raw.length > 512 * 1024) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Discovery =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as Discovery).id === 'string' &&
          typeof (item as Discovery).title === 'string' &&
          isValidCategory((item as Discovery).categoryId)
      )
      .slice(0, MAX_CACHED_DISCOVERIES);
  } catch {
    return [];
  }
}

export function saveCachedDailyDiscoveries(discoveries: Discovery[]): Discovery[] {
  const map = new Map<string, Discovery>();
  for (const d of discoveries) {
    if (d && typeof d.id === 'string' && d.id.startsWith('daily-')) {
      map.set(d.id, d);
    }
  }
  const trimmed = Array.from(map.values())
    .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate))
    .slice(0, MAX_CACHED_DISCOVERIES);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
  return trimmed;
}

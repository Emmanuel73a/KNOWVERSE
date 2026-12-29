import { handleGenerateDiscovery, type ApiResult } from './discover.ts';

interface CategoryTrack {
  categoryId:
    | 'linguistics'
    | 'literature'
    | 'science'
    | 'history'
    | 'philosophy'
    | 'economics'
    | 'arts';
  subcategories: string[];
}

const LINGUISTICS_TRACK: CategoryTrack = {
  categoryId: 'linguistics',
  subcategories: [
    'Pragmatics & Conversational Nuance',
    'Phonetics & Speech Acoustics',
    'Morphology & Word Formation',
    'Etymology & Semantic Shift',
    'Sociolinguistics & Language Variation',
    'Psycholinguistics & Language Processing',
    'World Englishes & Ghanaian English Features',
    'Historical Linguistics & Language Change',
    'Syntax & Surprising Sentence Structures',
    'Rhetoric, Persuasion & Discourse Analysis',
    'Translation, Idioms & Untranslatable Concepts',
    'Writing Systems, Scripts & Orthography',
    'Sign Languages & Non-Verbal Grammar',
    'Child Language Acquisition & Bilingualism',
  ],
};

const OTHER_TRACKS: CategoryTrack[] = [
  {
    categoryId: 'literature',
    subcategories: [
      'Narrative Devices & Unreliable Voices',
      'African & Ghanaian Drama and Orality',
      'Poetic Form, Meter & Sound',
      'Classical Rhetoric & Literary Archetypes',
      'Speculative Fiction & Worldbuilding',
      'Essays, Satire & Moral Commentary',
      'Comparative World Mythology',
      'Tragedy, Comedy & Dramatic Irony',
      'Literary Translation & Voice',
      'Microfiction, Aphorisms & Epigrams',
    ],
  },
  {
    categoryId: 'science',
    subcategories: [
      'Cognitive Neuroscience & Perception',
      'Evolutionary Biology & Adaptation',
      'Everyday Physics & Hidden Mechanics',
      'Astronomy & Cosmological Scale',
      'Memory, Attention & Decision Science',
      'Ecology, Symbiosis & Emergent Systems',
      'Computing Concepts & Information Theory',
      'Materials Science & Biomimicry',
      'Earth Systems & Atmospheric Phenomena',
      'Statistics, Probability & Intuition Traps',
    ],
  },
  {
    categoryId: 'history',
    subcategories: [
      'Ancient Egypt, Mesopotamia & Mediterranean World',
      'East Asian History — China, Korea & Japan',
      'South Asian History — India, Persia & Silk Roads',
      'Islamic Golden Age & Centres of Learning',
      'European History, Renaissance & Revolutions',
      'History of the Americas — Maya, Inca & Modern Eras',
      'African Civilisations, Empires & Global Trade',
      'History of Books, Printing & Libraries',
      'Maritime Routes, Navigation & Cultural Exchange',
      'History of Science, Medicine & Forgotten Inventions',
      'Cartography, Calendars & Timekeeping Worldwide',
      'Legal Codes, Guilds & Civic Institutions',
      'Archaeology of Everyday Objects Around the World',
      'Historical Myths & Surprising Misconceptions',
    ],
  },
  {
    categoryId: 'philosophy',
    subcategories: [
      'Logic, Fallacies & Mental Models',
      'Epistemology & How We Know',
      'Moral Philosophy & Everyday Ethics',
      'African Philosophical Traditions & Proverbs',
      'Philosophy of Language & Meaning',
      'Aesthetics & What Makes Things Compelling',
      'Thought Experiments & Paradoxes',
      'Stoicism, Virtue & Practical Wisdom',
      'Political Philosophy & Social Contracts',
      'Phenomenology & Conscious Experience',
    ],
  },
  {
    categoryId: 'economics',
    subcategories: [
      'Behavioural Economics & Everyday Choices',
      'Incentives, Markets & Unintended Effects',
      'Economic History & Monetary Curiosities',
      'Game Theory & Strategic Cooperation',
      'Urban Economics & Everyday Infrastructure',
      'Trust, Reputation & Informal Markets',
      'Information Asymmetry & Signalling',
      'Public Goods, Commons & Collective Action',
      'Work, Attention & Productivity Economics',
      'Trade Networks & Value Creation',
    ],
  },
  {
    categoryId: 'arts',
    subcategories: [
      'Cinema, Editing & Visual Storytelling',
      'Architecture & Human-Scale Spaces',
      'Music Theory, Rhythm & Perception',
      'West African Textiles, Symbols & Visual Codes',
      'Typography, Book Design & Readability',
      'Photography, Framing & Light',
      'Design Principles & Everyday Affordances',
      'Theatre, Stagecraft & Performance',
      'Colour Theory & Cultural Meaning',
      'Museums, Archives & Cultural Memory',
    ],
  },
];

// Paired with subcategories so the daily generator explores fresh angles across years without looping
const EDITORIAL_LENSES: string[] = [
  'a phenomenon people experience almost every day without knowing it has a name',
  'a surprising pattern found in everyday spoken conversation or storytelling',
  'a concept with a memorable origin story that changed how scholars think',
  'a subtle mental blind spot or perceptual illusion anyone can test on the spot',
  'a fascinating parallel between African or Ghanaian cultural practice and global ideas',
  'a lesser-known rule that quietly shapes modern media, writing, or design',
  'a classic paradox or riddle with a crisp, satisfying plain-English answer',
  'a turning point where an old word, custom, or tool took on a brand-new meaning',
  'a hidden structure inside jokes, headlines, songs, or proverbs',
  'a small design or wording detail that dramatically alters how people respond',
  'a brilliant insight from a historical thinker that still feels surprisingly modern',
  'a curious edge case that reveals how human brains build meaning or make predictions',
  'an underappreciated technique used by great writers, speakers, or craftspeople',
  'a cross-cultural comparison showing how different societies solve the same puzzle',
  'a rare word, rule, or mechanism that solves an everyday frustration',
  'a famous experiment or observation whose everyday lesson most people miss',
  'a quiet social norm that holds teams, markets, or conversations together',
];

const SEED_TITLES: string[] = [
  'Semantic Satiation',
  'Auto-Antonyms (Contronyms)',
  'Eggcorns',
  'Capitonyms',
  'Garden-Path Sentences',
  'Heteronyms',
  'Conversational Implicature',
  'Mondegreens',
  'Spoonerisms',
  'The Bouba–Kiki Effect',
  'Orality & Hybrid Voice in Ghanaian Drama',
  'Chekhov’s Gun',
  'Dramatic Irony',
  'The Unreliable Narrator',
  'The Default Mode Network',
  'The Doppler Effect',
  'Cognitive Dissonance',
  'Biomimicry',
  'Akan Goldweights (Abrammuo)',
  'The Rosetta Stone',
  'The Silk Road',
  'Gutenberg’s Printing Press',
  'The House of Wisdom in Baghdad',
  'Chesterton’s Fence',
  'The Ship of Theseus',
  'Occam’s Razor',
  'Goodhart’s Law',
  'Opportunity Cost',
  'The Tragedy of the Commons',
  'The Kuleshov Effect',
  'Pareidolia',
  'Wabi-Sabi & Kintsugi',
];

const DIFFICULTY_CYCLE = ['foundational', 'intermediate', 'intermediate', 'advanced'] as const;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_CACHE_ENTRIES = 14;
const ONE_DAY_MS = 86_400_000;

interface CachedDailyEntry {
  discovery: Record<string, unknown>;
  createdAtMs: number;
}

const dailyCache = new Map<string, CachedDailyEntry>();
const inFlightDaily = new Map<string, Promise<ApiResult>>();

function getUtcDayNumber(dateIso: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / ONE_DAY_MS);
}

function getServerUtcDateIso(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

function isValidCalendarDate(dateIso: string): boolean {
  if (!DATE_PATTERN.test(dateIso)) return false;
  const [y, m, d] = dateIso.split('-').map(Number);
  if (y < 2024 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

function buildDailyPlan(dateIso: string): {
  categoryId: CategoryTrack['categoryId'];
  subcategory: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  focusHint: string;
} {
  const day = getUtcDayNumber(dateIso);
  // Keep KNOWVERSE's editorial rhythm: 2 of every 3 days spotlight Linguistics, 1 day rotates across all other disciplines
  const isLinguisticsDay = ((day % 3) + 3) % 3 !== 2;

  if (isLinguisticsDay) {
    const lingStep = Math.floor(day / 3) * 2 + (((day % 3) + 3) % 3);
    const subIdx = ((lingStep * 5) % LINGUISTICS_TRACK.subcategories.length + LINGUISTICS_TRACK.subcategories.length) % LINGUISTICS_TRACK.subcategories.length;
    const lensIdx = ((lingStep * 7 + day) % EDITORIAL_LENSES.length + EDITORIAL_LENSES.length) % EDITORIAL_LENSES.length;
    return {
      categoryId: LINGUISTICS_TRACK.categoryId,
      subcategory: LINGUISTICS_TRACK.subcategories[subIdx],
      difficulty: DIFFICULTY_CYCLE[((lingStep % DIFFICULTY_CYCLE.length) + DIFFICULTY_CYCLE.length) % DIFFICULTY_CYCLE.length],
      focusHint: `Daily edition (${dateIso}). Explore ${EDITORIAL_LENSES[lensIdx]}. Pick a crisp, authentic, non-obvious concept distinct from previous entries.`,
    };
  }

  const otherStep = Math.floor(day / 3);
  const trackIdx = ((otherStep % OTHER_TRACKS.length) + OTHER_TRACKS.length) % OTHER_TRACKS.length;
  const track = OTHER_TRACKS[trackIdx];
  const cycleRound = Math.floor(otherStep / OTHER_TRACKS.length);
  const subIdx = ((cycleRound * 3 + trackIdx) % track.subcategories.length + track.subcategories.length) % track.subcategories.length;
  const lensIdx = ((otherStep * 5 + 3) % EDITORIAL_LENSES.length + EDITORIAL_LENSES.length) % EDITORIAL_LENSES.length;

  return {
    categoryId: track.categoryId,
    subcategory: track.subcategories[subIdx],
    difficulty: DIFFICULTY_CYCLE[((otherStep % DIFFICULTY_CYCLE.length) + DIFFICULTY_CYCLE.length) % DIFFICULTY_CYCLE.length],
    focusHint:
      track.categoryId === 'history'
        ? `Daily edition (${dateIso}). Explore ${EDITORIAL_LENSES[lensIdx]}. Draw from diverse world history across Europe, Asia, the Middle East, the Americas, Oceania, and Africa—do not limit history topics to Ghana alone.`
        : `Daily edition (${dateIso}). Explore ${EDITORIAL_LENSES[lensIdx]}. Pick a crisp, authentic, non-obvious concept distinct from previous entries.`,
  };
}

function storeInCache(dateIso: string, discovery: Record<string, unknown>): void {
  if (dailyCache.has(dateIso)) {
    dailyCache.delete(dateIso);
  }
  dailyCache.set(dateIso, { discovery, createdAtMs: Date.now() });
  while (dailyCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = dailyCache.keys().next().value;
    if (!oldestKey) break;
    dailyCache.delete(oldestKey);
  }
}

/**
 * Generates or returns the cached server-curated daily discovery for a date within ±1 day of UTC today.
 * Strictly ignores any user-supplied prompts so this public endpoint cannot be abused for arbitrary generation
 * or quota exhaustion across fake calendar dates.
 */
export async function handleGetDailyDiscovery(rawDate?: unknown): Promise<ApiResult> {
  const serverToday = getServerUtcDateIso();
  const requested = typeof rawDate === 'string' && rawDate.trim() ? rawDate.trim() : serverToday;

  if (!isValidCalendarDate(requested)) {
    return {
      status: 400,
      body: { error: 'Please provide a valid date in YYYY-MM-DD format.' },
    };
  }

  // Strictly clamp to ±1 day of server UTC today to handle global timezones without letting callers farm arbitrary dates
  const dayDelta = Math.abs(getUtcDayNumber(requested) - getUtcDayNumber(serverToday));
  if (dayDelta > 1) {
    return {
      status: 400,
      body: { error: 'Daily discoveries can only be requested for today.' },
    };
  }

  const cached = dailyCache.get(requested);
  if (cached) {
    return {
      status: 200,
      body: { discovery: cached.discovery, cached: true },
    };
  }

  const existingPromise = inFlightDaily.get(requested);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<ApiResult> => {
    const plan = buildDailyPlan(requested);
    const avoidTitles: string[] = [...SEED_TITLES];
    for (const entry of dailyCache.values()) {
      const title = typeof entry.discovery.title === 'string' ? entry.discovery.title : '';
      if (title && !avoidTitles.includes(title)) {
        avoidTitles.push(title);
      }
    }

    const result = await handleGenerateDiscovery({
      categoryId: plan.categoryId,
      subcategory: plan.subcategory,
      difficulty: plan.difficulty,
      focusHint: plan.focusHint,
      existingTitles: avoidTitles.slice(0, 120),
    });

    if (result.status !== 200 || !result.body.discovery || typeof result.body.discovery !== 'object') {
      return result;
    }

    const generated = result.body.discovery as Record<string, unknown>;
    const dailyDiscovery: Record<string, unknown> = {
      ...generated,
      id: `daily-${requested}`,
      publishedDate: requested,
      sourceType: 'ai_generated',
      popularityScore: 98,
    };

    storeInCache(requested, dailyDiscovery);
    return {
      status: 200,
      body: { discovery: dailyDiscovery, cached: false },
    };
  })().finally(() => {
    inFlightDaily.delete(requested);
  });

  inFlightDaily.set(requested, promise);
  return promise;
}

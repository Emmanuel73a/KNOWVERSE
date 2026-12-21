import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  Search,
  Home as HomeIcon,
  Compass,
  BookA,
  Library as LibraryIcon,
  GraduationCap,
  Plus,
  Bookmark,
  Sun,
  Moon,
  ArrowRight,
  User as UserIcon,
  Shuffle,
  X,
  Settings as SettingsIcon,
  Download,
  Bell,
  Menu,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CATEGORIES, CATEGORY_MAP, HERO_IMAGE_URL } from './data/categories';
import { SEED_DISCOVERIES, getTodaysDiscovery } from './data/seedDiscoveries';
import type {
  AppView,
  BookmarkRecord,
  CategoryId,
  DifficultyLevel,
  Discovery,
  FlashcardRecord,
  ProgressRecord,
  UserProfile,
} from './types';
import {
  auth,
  fetchPublishedDiscoveries,
  fetchUserBookmarks,
  fetchUserFlashcards,
  fetchUserProgress,
  loadOrCreateUserProfile,
  onAuthStateChanged,
  publishDiscoveryDoc,
  removeBookmarkDoc,
  saveBookmarkDoc,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
  updateUserPreferences,
  updateUserStats,
  upsertFlashcardDoc,
  upsertProgressDoc,
} from './lib/firebase';
import { generateDiscoveryFromAI } from './lib/api';
import { shouldSendToday, showDiscoveryNotification } from './lib/notifications';
import { CategoryVisual } from './components/CategoryVisual';
import { DiscoveryCard } from './components/DiscoveryCard';
import { DiscoveryReader } from './components/DiscoveryReader';
import { GenerateDiscoveryModal } from './components/GenerateDiscoveryModal';
import { MyLearningView } from './components/MyLearningView';
import { AccountView } from './components/AccountView';
import { SettingsView } from './components/SettingsView';
import { DashboardView } from './components/DashboardView';

const GUEST_STORAGE_KEY = 'knowverse_guest_state_v1';

const DEFAULT_GUEST_PROFILE: UserProfile = {
  uid: 'guest',
  displayName: 'Guest Reader',
  email: '',
  streakCount: 0,
  longestStreak: 0,
  lastReadDate: '',
  totalCompleted: 0,
  totalQuizzesPassed: 0,
  totalSaved: 0,
  categoriesExploredCount: 0,
  preferredCategories: ['linguistics', 'literature', 'philosophy'],
  dailyGoal: '1_daily',
  theme: 'light',
  notificationEnabled: false,
  notificationTime: '07:00',
  notificationFrequency: 'daily',
  eveningReviewEnabled: false,
  eveningReviewTime: '20:00',
};

function todayIso(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function computeUpdatedStreak(lastReadDate: string, currentStreak: number, longestStreak: number) {
  const today = todayIso();
  if (lastReadDate === today) {
    return { streakCount: currentStreak, longestStreak, lastReadDate: today };
  }
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yIso = todayIso(yesterday);
  const nextStreak = lastReadDate === yIso ? currentStreak + 1 : 1;
  return {
    streakCount: nextStreak,
    longestStreak: Math.max(longestStreak, nextStreak),
    lastReadDate: today,
  };
}

function formatReadableDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${iso}T12:00:00`));
  } catch {
    return iso;
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_GUEST_PROFILE);
  const [currentDate, setCurrentDate] = useState<string>(() => todayIso());

  const [publishedDiscoveries, setPublishedDiscoveries] = useState<Discovery[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, ProgressRecord>>({});
  const [flashcards, setFlashcards] = useState<FlashcardRecord[]>([]);

  const [view, setView] = useState<AppView>('home');
  const [learningInitialTab, setLearningInitialTab] = useState<
    'overview' | 'saved' | 'flashcards' | 'badges' | 'notes'
  >('overview');
  const [activeDiscovery, setActiveDiscovery] = useState<Discovery | null>(null);
  const [inAppReminder, setInAppReminder] = useState<{
    discovery: Discovery;
    title: string;
    body: string;
  } | null>(null);
  const [categoriesMenuOpen, setCategoriesMenuOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Explore & Library filters
  const [exploreCategory, setExploreCategory] = useState<CategoryId | 'all'>('all');
  const [exploreDifficulty, setExploreDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [exploreSort, setExploreSort] = useState<'newest' | 'popular' | 'shortest'>('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [linguistSubfilter, setLinguistSubfilter] = useState<string>('all');

  // AI Generation modal state
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genDefaultCat, setGenDefaultCat] = useState<CategoryId>('linguistics');
  const [genDefaultHint, setGenDefaultHint] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    undoAction?: () => void;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastNotifiedRef = useRef<string>('');

  const showToast = useCallback((message: string, undoAction?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undoAction });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, undoAction ? 4500 : 2800);
  }, []);

  // Close categories drawer on Escape key
  useEffect(() => {
    if (!categoriesMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCategoriesMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [categoriesMenuOpen]);

  // Combined discoveries library (AI published + curated seeds, deduplicated by id)
  const allDiscoveries = useMemo(() => {
    const map = new Map<string, Discovery>();
    publishedDiscoveries.forEach((d) => map.set(d.id, d));
    SEED_DISCOVERIES.forEach((d) => {
      if (!map.has(d.id)) map.set(d.id, d);
    });
    return Array.from(map.values()).sort((a, b) =>
      b.publishedDate.localeCompare(a.publishedDate)
    );
  }, [publishedDiscoveries]);

  // Keep currentDate synced when midnight passes or user returns to the tab
  useEffect(() => {
    const syncDate = () => {
      const next = todayIso();
      setCurrentDate((prev) => (prev === next ? prev : next));
    };
    const timer = window.setInterval(syncDate, 60000);
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
    };
  }, []);

  const todayDiscovery = useMemo(
    () => getTodaysDiscovery(allDiscoveries, profile.preferredCategories, currentDate),
    [allDiscoveries, profile.preferredCategories, currentDate]
  );

  // Load guest localStorage state on initial boot
  useEffect(() => {
    const hasCategory = (id: unknown): id is CategoryId =>
      typeof id === 'string' && Object.prototype.hasOwnProperty.call(CATEGORY_MAP, id);
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (!raw || raw.length > 512 * 1024) return;
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      const data = parsed as Record<string, unknown>;

      if (data.profile && typeof data.profile === 'object' && !Array.isArray(data.profile)) {
        const p = data.profile as Record<string, unknown>;
        setProfile((prev) => ({
          ...prev,
          streakCount:
            typeof p.streakCount === 'number' && Number.isFinite(p.streakCount)
              ? Math.max(0, Math.min(10000, Math.round(p.streakCount)))
              : prev.streakCount,
          longestStreak:
            typeof p.longestStreak === 'number' && Number.isFinite(p.longestStreak)
              ? Math.max(0, Math.min(10000, Math.round(p.longestStreak)))
              : prev.longestStreak,
          lastReadDate:
            typeof p.lastReadDate === 'string' && /^(|\d{4}-\d{2}-\d{2})$/.test(p.lastReadDate)
              ? p.lastReadDate
              : prev.lastReadDate,
          preferredCategories: Array.isArray(p.preferredCategories)
            ? p.preferredCategories.filter(hasCategory)
            : prev.preferredCategories,
          dailyGoal:
            p.dailyGoal === '1_daily' || p.dailyGoal === '2_deep' || p.dailyGoal === '3_explorer'
              ? p.dailyGoal
              : prev.dailyGoal,
          theme:
            p.theme === 'light' || p.theme === 'dark' || p.theme === 'system'
              ? p.theme
              : prev.theme,
          notificationEnabled:
            typeof p.notificationEnabled === 'boolean'
              ? p.notificationEnabled
              : prev.notificationEnabled,
          notificationTime:
            typeof p.notificationTime === 'string' && /^[0-2]\d:[0-5]\d$/.test(p.notificationTime)
              ? p.notificationTime
              : prev.notificationTime,
          notificationFrequency:
            p.notificationFrequency === 'daily' ||
            p.notificationFrequency === 'weekdays' ||
            p.notificationFrequency === 'weekends'
              ? p.notificationFrequency
              : prev.notificationFrequency,
          eveningReviewEnabled:
            typeof p.eveningReviewEnabled === 'boolean'
              ? p.eveningReviewEnabled
              : prev.eveningReviewEnabled,
          eveningReviewTime:
            typeof p.eveningReviewTime === 'string' && /^[0-2]\d:[0-5]\d$/.test(p.eveningReviewTime)
              ? p.eveningReviewTime
              : prev.eveningReviewTime,
        }));
      }
      if (Array.isArray(data.bookmarks)) {
        setBookmarks(
          data.bookmarks.filter(
            (b): b is BookmarkRecord =>
              Boolean(b) &&
              typeof b === 'object' &&
              typeof (b as BookmarkRecord).discoveryId === 'string' &&
              hasCategory((b as BookmarkRecord).categoryId)
          )
        );
      }
      if (
        data.progressMap &&
        typeof data.progressMap === 'object' &&
        !Array.isArray(data.progressMap)
      ) {
        const cleanProgress: Record<string, ProgressRecord> = {};
        for (const [k, v] of Object.entries(data.progressMap as Record<string, unknown>)) {
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          if (
            v &&
            typeof v === 'object' &&
            typeof (v as ProgressRecord).discoveryId === 'string' &&
            hasCategory((v as ProgressRecord).categoryId)
          ) {
            cleanProgress[k] = v as ProgressRecord;
          }
        }
        setProgressMap(cleanProgress);
      }
      if (Array.isArray(data.flashcards)) {
        setFlashcards(
          data.flashcards.filter(
            (c): c is FlashcardRecord =>
              Boolean(c) &&
              typeof c === 'object' &&
              typeof (c as FlashcardRecord).id === 'string' &&
              hasCategory((c as FlashcardRecord).categoryId)
          )
        );
      }
      if (Array.isArray(data.publishedDiscoveries)) {
        setPublishedDiscoveries(
          data.publishedDiscoveries.filter(
            (d): d is Discovery =>
              Boolean(d) &&
              typeof d === 'object' &&
              typeof (d as Discovery).id === 'string' &&
              typeof (d as Discovery).title === 'string' &&
              hasCategory((d as Discovery).categoryId)
          )
        );
      }
    } catch {
      // ignore corrupted guest cache
    }
  }, []);

  // Persist guest state to localStorage when signed out
  useEffect(() => {
    if (!authReady || firebaseUser) return;
    try {
      localStorage.setItem(
        GUEST_STORAGE_KEY,
        JSON.stringify({
          profile,
          bookmarks,
          progressMap,
          flashcards,
          publishedDiscoveries,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [authReady, firebaseUser, profile, bookmarks, progressMap, flashcards, publishedDiscoveries]);

  // Test Firestore connectivity once on startup
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Subscribe to Firebase Auth
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const [prof, bm, prog, cards, shared] = await Promise.all([
            loadOrCreateUserProfile(user),
            fetchUserBookmarks(user.uid),
            fetchUserProgress(user.uid),
            fetchUserFlashcards(user.uid),
            fetchPublishedDiscoveries(),
          ]);
          setProfile(prof);
          setBookmarks(bm);
          const pMap: Record<string, ProgressRecord> = {};
          prog.forEach((p) => {
            pMap[p.discoveryId] = p;
          });
          setProgressMap(pMap);
          setFlashcards(cards);
          setPublishedDiscoveries(shared);
        } catch (err) {
          console.error('Failed loading user data:', err);
          showToast('Signed in, though some cloud data could not be loaded.');
        }
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [showToast]);

  // Sync light/dark/system theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark');
    };
    if (profile.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      apply(media.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    }
    apply(profile.theme);
  }, [profile.theme]);

  // Deep link handling (?discovery=<id>) and notification click listener
  useEffect(() => {
    const openById = (id: string) => {
      const found = allDiscoveries.find((d) => d.id === id);
      if (found) {
        setActiveDiscovery(found);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    const params = new URLSearchParams(window.location.search);
    const linked = params.get('discovery');
    if (linked) {
      openById(linked);
    }
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) openById(custom.detail);
    };
    window.addEventListener('knowverse:open-discovery', handler);
    return () => window.removeEventListener('knowverse:open-discovery', handler);
  }, [allDiscoveries]);

  const triggerInAppReminder = useCallback((discovery: Discovery, isEveningReview = false) => {
    setInAppReminder({
      discovery,
      title: isEveningReview
        ? `Evening review: ${discovery.title}`
        : 'Your daily discovery is ready',
      body: isEveningReview
        ? "Revisit today's concept and complete your quick recall quiz."
        : `Explore today's concept: ${discovery.title}.`,
    });
  }, []);

  // Gentle local notification check immediately and every 15 seconds
  useEffect(() => {
    if (!profile.notificationEnabled) return;
    const checkSchedule = () => {
      if (!shouldSendToday(profile.notificationFrequency)) return;
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const stamp = `${todayIso()}-${hhmm}`;
      if (lastNotifiedRef.current === stamp) return;

      if (hhmm === profile.notificationTime) {
        lastNotifiedRef.current = stamp;
        showDiscoveryNotification(todayDiscovery, false);
        triggerInAppReminder(todayDiscovery, false);
      } else if (profile.eveningReviewEnabled && hhmm === profile.eveningReviewTime) {
        lastNotifiedRef.current = stamp;
        showDiscoveryNotification(todayDiscovery, true);
        triggerInAppReminder(todayDiscovery, true);
      }
    };
    checkSchedule();
    const timer = window.setInterval(checkSchedule, 15000);
    return () => window.clearInterval(timer);
  }, [
    profile.notificationEnabled,
    profile.notificationTime,
    profile.notificationFrequency,
    profile.eveningReviewEnabled,
    profile.eveningReviewTime,
    todayDiscovery,
    triggerInAppReminder,
  ]);

  const savedSet = useMemo(() => new Set(bookmarks.map((b) => b.discoveryId)), [bookmarks]);

  const navigate = (nextView: AppView) => {
    setActiveDiscovery(null);
    if (nextView === 'saved') {
      setLearningInitialTab('saved');
      setView('learning');
    } else if (nextView === 'learning') {
      setLearningInitialTab('overview');
      setView('learning');
    } else {
      setView(nextView);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDiscovery = (d: Discovery) => {
    setActiveDiscovery(d);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistStats = useCallback(
    async (
      nextProgressMap: Record<string, ProgressRecord>,
      nextBookmarks: BookmarkRecord[],
      forceStreakUpdate = false
    ) => {
      const completedItems = Object.values(nextProgressMap).filter((p) => p.completed);
      const passedCount = Object.values(nextProgressMap).filter((p) => p.quizPassed).length;
      const exploredCats = new Set(completedItems.map((p) => p.categoryId)).size;

      const streakPatch = forceStreakUpdate
        ? computeUpdatedStreak(profile.lastReadDate, profile.streakCount, profile.longestStreak)
        : {
            streakCount: profile.streakCount,
            longestStreak: profile.longestStreak,
            lastReadDate: profile.lastReadDate,
          };

      const stats = {
        ...streakPatch,
        totalCompleted: completedItems.length,
        totalQuizzesPassed: passedCount,
        totalSaved: nextBookmarks.length,
        categoriesExploredCount: exploredCats,
      };

      setProfile((prev) => ({ ...prev, ...stats }));

      if (firebaseUser) {
        await updateUserStats(firebaseUser.uid, stats);
      }
    },
    [firebaseUser, profile.lastReadDate, profile.longestStreak, profile.streakCount]
  );

  const handleToggleSave = async (discovery: Discovery) => {
    const exists = savedSet.has(discovery.id);
    if (exists) {
      const removed = bookmarks.find((b) => b.discoveryId === discovery.id);
      const next = bookmarks.filter((b) => b.discoveryId !== discovery.id);
      setBookmarks(next);
      if (firebaseUser) {
        await removeBookmarkDoc(firebaseUser.uid, discovery.id);
      }
      await persistStats(progressMap, next, false);
      showToast(`Removed “${discovery.title}” from saved.`, removed ? () => {
        setBookmarks((curr) => (curr.some((b) => b.discoveryId === removed.discoveryId) ? curr : [removed, ...curr]));
        if (firebaseUser) {
          saveBookmarkDoc(firebaseUser.uid, removed).catch(() => {});
        }
      } : undefined);
    } else {
      const record: BookmarkRecord = {
        userId: firebaseUser?.uid || 'guest',
        discoveryId: discovery.id,
        title: discovery.title,
        categoryId: discovery.categoryId,
        subcategory: discovery.subcategory,
        difficulty: discovery.difficulty,
        concept: discovery.concept.slice(0, 800),
      };
      const next = [record, ...bookmarks];
      setBookmarks(next);
      showToast(`Saved “${discovery.title}” to your collection.`);
      if (firebaseUser) {
        await saveBookmarkDoc(firebaseUser.uid, record);
      }
      await persistStats(progressMap, next, false);
    }
  };

  const handleMarkComplete = async (discovery: Discovery) => {
    const existing = progressMap[discovery.id];
    const nextRecord: ProgressRecord = {
      userId: firebaseUser?.uid || 'guest',
      discoveryId: discovery.id,
      title: discovery.title,
      categoryId: discovery.categoryId,
      completed: true,
      completedDate: existing?.completedDate || todayIso(),
      quizBestScore: existing?.quizBestScore || 0,
      quizAttempts: existing?.quizAttempts || 0,
      quizPassed: existing?.quizPassed || false,
      note: existing?.note || '',
    };
    const nextMap = { ...progressMap, [discovery.id]: nextRecord };
    setProgressMap(nextMap);
    if (firebaseUser) {
      await upsertProgressDoc(firebaseUser.uid, nextRecord, Boolean(existing));
    }
    await persistStats(nextMap, bookmarks, true);
    showToast(`Marked “${discovery.title}” complete.`);
  };

  const handleQuizComplete = async (
    discovery: Discovery,
    scorePercent: number,
    passed: boolean
  ) => {
    const existing = progressMap[discovery.id];
    const nextRecord: ProgressRecord = {
      userId: firebaseUser?.uid || 'guest',
      discoveryId: discovery.id,
      title: discovery.title,
      categoryId: discovery.categoryId,
      completed: existing?.completed || passed,
      completedDate: existing?.completedDate || (passed ? todayIso() : ''),
      quizBestScore: Math.max(existing?.quizBestScore || 0, scorePercent),
      quizAttempts: (existing?.quizAttempts || 0) + 1,
      quizPassed: Boolean(existing?.quizPassed || passed),
      note: existing?.note || '',
    };
    const nextMap = { ...progressMap, [discovery.id]: nextRecord };
    setProgressMap(nextMap);
    if (firebaseUser) {
      await upsertProgressDoc(firebaseUser.uid, nextRecord, Boolean(existing));
    }
    await persistStats(nextMap, bookmarks, passed);
  };

  const handleSaveNote = async (discovery: Discovery, note: string) => {
    const existing = progressMap[discovery.id];
    const nextRecord: ProgressRecord = {
      userId: firebaseUser?.uid || 'guest',
      discoveryId: discovery.id,
      title: discovery.title,
      categoryId: discovery.categoryId,
      completed: existing?.completed || false,
      completedDate: existing?.completedDate || '',
      quizBestScore: existing?.quizBestScore || 0,
      quizAttempts: existing?.quizAttempts || 0,
      quizPassed: existing?.quizPassed || false,
      note: note.slice(0, 4000),
    };
    const nextMap = { ...progressMap, [discovery.id]: nextRecord };
    setProgressMap(nextMap);
    if (firebaseUser) {
      await upsertProgressDoc(firebaseUser.uid, nextRecord, Boolean(existing));
    }
  };

  const handleAddFlashcard = async (discovery: Discovery) => {
    const cardId = `fc-${discovery.id}`.slice(0, 128);
    if (flashcards.some((c) => c.id === cardId)) return;
    const card: FlashcardRecord = {
      id: cardId,
      userId: firebaseUser?.uid || 'guest',
      discoveryId: discovery.id,
      front: discovery.title.slice(0, 300),
      back: discovery.concept.slice(0, 1000),
      categoryId: discovery.categoryId,
      mastered: false,
      reviewCount: 0,
    };
    setFlashcards((prev) => [card, ...prev]);
    showToast(`Added “${discovery.title}” to your flashcard deck.`);
    if (firebaseUser) {
      await upsertFlashcardDoc(firebaseUser.uid, card, false);
    }
  };

  const handleToggleFlashcardMastered = async (card: FlashcardRecord) => {
    const updated: FlashcardRecord = {
      ...card,
      mastered: !card.mastered,
      reviewCount: card.reviewCount + 1,
    };
    setFlashcards((prev) => prev.map((c) => (c.id === card.id ? updated : c)));
    if (firebaseUser) {
      await upsertFlashcardDoc(firebaseUser.uid, updated, true);
    }
  };

  const handleUpdatePreferences = async (
    patch: Partial<
      Pick<
        UserProfile,
        | 'displayName'
        | 'preferredCategories'
        | 'dailyGoal'
        | 'theme'
        | 'notificationEnabled'
        | 'notificationTime'
        | 'notificationFrequency'
        | 'eveningReviewEnabled'
        | 'eveningReviewTime'
      >
    >
  ) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    if (firebaseUser) {
      await updateUserPreferences(firebaseUser.uid, patch);
    }
  };

  const handleSignIn = async (redirectToDashboard = true) => {
    try {
      await signInWithGoogle();
      if (redirectToDashboard) {
        setActiveDiscovery(null);
        setView('dashboard');
      }
      showToast('Signed in to KNOWVERSE.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      showToast(msg);
      throw err instanceof Error ? err : new Error(msg);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setFirebaseUser(null);
    setProfile(DEFAULT_GUEST_PROFILE);
    setBookmarks([]);
    setProgressMap({});
    setFlashcards([]);
    setPublishedDiscoveries([]);
    setView((prev) => (prev === 'dashboard' ? 'home' : prev));
    showToast('Signed out.');
  };

  const openGenerator = (categoryId: CategoryId = 'linguistics', hint = '') => {
    setGenDefaultCat(categoryId);
    setGenDefaultHint(hint);
    setGenError(null);
    setGenModalOpen(true);
  };

  const handleGenerateDiscovery = async (params: {
    categoryId: CategoryId;
    subcategory: string;
    difficulty: DifficultyLevel;
    focusHint: string;
  }) => {
    setGenLoading(true);
    setGenError(null);
    try {
      const generated = await generateDiscoveryFromAI({
        categoryId: params.categoryId,
        subcategory: params.subcategory || undefined,
        difficulty: params.difficulty,
        existingTitles: allDiscoveries.map((d) => d.title),
        focusHint: params.focusHint || undefined,
      });

      let savedEntry = generated;
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          savedEntry = await publishDiscoveryDoc(firebaseUser.uid, generated);
        } catch (err) {
          console.warn('Could not persist generated discovery to cloud library:', err);
        }
      }

      setPublishedDiscoveries((prev) => [savedEntry, ...prev]);
      setGenModalOpen(false);
      openDiscovery(savedEntry);
      showToast(`New discovery published: ${savedEntry.title}`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate discovery.');
    } finally {
      setGenLoading(false);
    }
  };

  const linguistDiscoveries = useMemo(
    () => allDiscoveries.filter((d) => d.categoryId === 'linguistics' || d.isLinguistCorner),
    [allDiscoveries]
  );

  const linguistSubcategories = useMemo(() => {
    const subs = new Set(linguistDiscoveries.map((d) => d.subcategory));
    return ['all', ...Array.from(subs)];
  }, [linguistDiscoveries]);

  const filteredExploreDiscoveries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allDiscoveries
      .filter((d) => (exploreCategory === 'all' ? true : d.categoryId === exploreCategory))
      .filter((d) => (exploreDifficulty === 'all' ? true : d.difficulty === exploreDifficulty))
      .filter((d) => {
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.concept.toLowerCase().includes(q) ||
          d.subcategory.toLowerCase().includes(q) ||
          CATEGORY_MAP[d.categoryId].name.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (exploreSort === 'popular') return (b.popularityScore || 0) - (a.popularityScore || 0);
        if (exploreSort === 'shortest') return a.readTimeMinutes - b.readTimeMinutes;
        return b.publishedDate.localeCompare(a.publishedDate);
      });
  }, [allDiscoveries, exploreCategory, exploreDifficulty, exploreSort, searchQuery]);

  const toggleQuickTheme = () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    handleUpdatePreferences({ theme: isDarkNow ? 'light' : 'dark' });
  };

  const openSurpriseDiscovery = () => {
    const unread = allDiscoveries.filter((d) => !progressMap[d.id]?.completed && d.id !== todayDiscovery.id);
    const pool = unread.length > 0 ? unread : allDiscoveries;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    openDiscovery(pick);
  };

  const completedCount = Object.values(progressMap).filter((p) => p.completed).length;
  const completedTodayCount = Object.values(progressMap).filter(
    (p) => p.completed && p.completedDate === currentDate
  ).length;
  const dailyGoalTarget =
    profile.dailyGoal === '3_explorer' ? 3 : profile.dailyGoal === '2_deep' ? 2 : 1;
  const quizzesPassedCount = Object.values(progressMap).filter((p) => p.quizPassed).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5] transition-colors duration-200 pb-16 md:pb-0">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#E4E7EC] dark:border-[#262D38] bg-[#F8F9FB]/95 dark:bg-[#0D1117]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Categories hamburger + single text element wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCategoriesMenuOpen((prev) => !prev)}
              aria-label="Browse categories"
              aria-expanded={categoriesMenuOpen}
              aria-controls="categories-drawer"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:border-[#98A2B3] dark:hover:border-[#4A5568] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-serif text-xl font-semibold tracking-tight text-[#111827] dark:text-[#F0F2F5] whitespace-nowrap shrink-0 cursor-pointer"
            >
              KNOWVERSE
            </button>
          </div>

          {/* Zone 2: clean single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-3.5 lg:gap-5 text-[13px] lg:text-sm font-medium"
          >
            {(
              [
                { id: 'home', label: 'Home' },
                ...(firebaseUser ? [{ id: 'dashboard' as AppView, label: 'Dashboard' }] : []),
                { id: 'explore', label: 'Explore' },
                { id: 'linguists-corner', label: "Linguist's Corner" },
                { id: 'library', label: 'Library' },
                { id: 'learning', label: 'My Learning' },
                { id: 'settings', label: 'Settings' },
              ] as { id: AppView; label: string }[]
            ).map((item) => {
              const active = !activeDiscovery && view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#1E3A8A] dark:border-[#60A5FA] text-[#111827] dark:text-[#F0F2F5]'
                      : 'border-transparent text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#111827] dark:hover:text-[#F0F2F5]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Dedicated Account action */}
          <button
            type="button"
            onClick={() => navigate('account')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !activeDiscovery && view === 'account'
                ? 'border-[#1E3A8A] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE]'
                : 'border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:border-[#98A2B3] dark:hover:border-[#4A5568]'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>{firebaseUser ? profile.displayName.split(' ')[0] : 'Account'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeDiscovery ? (
          <DiscoveryReader
            discovery={activeDiscovery}
            allDiscoveries={allDiscoveries}
            isSaved={savedSet.has(activeDiscovery.id)}
            progress={progressMap[activeDiscovery.id]}
            hasFlashcard={flashcards.some((c) => c.discoveryId === activeDiscovery.id)}
            onBack={() => setActiveDiscovery(null)}
            onToggleSave={handleToggleSave}
            onMarkComplete={handleMarkComplete}
            onQuizComplete={handleQuizComplete}
            onSaveNote={handleSaveNote}
            onAddFlashcard={handleAddFlashcard}
            onSelectConcept={openDiscovery}
            onGenerateRelated={(topicTitle, catId) => openGenerator(catId, topicTitle)}
            isAuthenticated={Boolean(firebaseUser)}
            onSignIn={() => handleSignIn(false)}
          />
        ) : view === 'home' ? (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-12">
            {/* Hero Daily Discovery Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-4">
                  <span className="font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                    Today’s Discovery
                  </span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{formatReadableDate(currentDate)}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{CATEGORY_MAP[todayDiscovery.categoryId].shortName}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span className="tabular-nums">{todayDiscovery.readTimeMinutes} min read</span>
                </p>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-medium tracking-tight leading-[1.08] text-[#111827] dark:text-[#F0F2F5] mb-4">
                  {todayDiscovery.title}
                </h1>

                {todayDiscovery.pronunciation && (
                  <p className="font-mono text-sm text-[#525B6B] dark:text-[#9BA3B0] mb-5">
                    {todayDiscovery.pronunciation}
                  </p>
                )}

                <p className="text-base sm:text-lg leading-relaxed text-[#424B5A] dark:text-[#C5CCD6] max-w-[56ch] mb-8">
                  {todayDiscovery.concept}
                </p>

                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => openDiscovery(todayDiscovery)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Read today’s discovery
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={openSurpriseDiscovery}
                    className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4" />
                    Surprise me
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleSave(todayDiscovery)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 text-sm text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={savedSet.has(todayDiscovery.id) ? 'currentColor' : 'none'}
                    />
                    {savedSet.has(todayDiscovery.id) ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-[#E4E7EC] dark:border-[#262D38] bg-[#ECEFF3] dark:bg-[#161B22]">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt="Antique open lexicon dictionary, brass magnifying loupe, fountain pen, and phonetic sketch notebook on pale stone."
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <CategoryVisual
                      categoryId="linguistics"
                      aspectClass="h-full"
                      className="w-full h-full"
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Quiet Navigation Strip */}
            <section className="border-t border-[#E4E7EC] dark:border-[#262D38] pt-7 flex flex-wrap items-center justify-between gap-4 text-sm">
              <button
                type="button"
                onClick={() => setCategoriesMenuOpen(true)}
                className="inline-flex items-center gap-2 font-medium text-[#111827] dark:text-[#F0F2F5] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors cursor-pointer"
              >
                <Menu className="w-4 h-4" />
                Browse all {CATEGORIES.length} categories
              </button>
              <div className="flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => navigate('linguists-corner')}
                  className="text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors cursor-pointer whitespace-nowrap"
                >
                  The Linguist’s Corner →
                </button>
                <button
                  type="button"
                  onClick={() => navigate('library')}
                  className="text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Full Library →
                </button>
              </div>
            </section>
          </div>
        ) : view === 'linguists-corner' ? (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
            <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-[#E4E7EC] dark:border-[#262D38] pb-10">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-mono text-[#8C5E14] dark:text-[#FBBF24]">
                  Category A · Primary Sanctuary
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#111827] dark:text-[#F0F2F5]">
                  The Linguist’s Corner
                </h1>
                <p className="text-base leading-relaxed text-[#424B5A] dark:text-[#C5CCD6] max-w-[56ch]">
                  Etymology, semantics, pragmatics, phonetics, syntax, and the captivating hidden mechanics of English and human language—including African and Ghanaian discourse traditions.
                </p>
                <button
                  type="button"
                  onClick={() => openGenerator('linguistics')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Discover a new linguistic concept
                </button>
              </div>
              <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#E4E7EC] dark:border-[#262D38]">
                <CategoryVisual categoryId="linguistics" aspectClass="aspect-[16/10]" />
              </div>
            </header>

            <div className="flex flex-wrap gap-1.5">
              {linguistSubcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setLinguistSubfilter(sub)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    linguistSubfilter === sub
                      ? 'bg-[#111827] dark:bg-[#F0F2F5] text-white dark:text-[#111827]'
                      : 'bg-[#EEF1F5] dark:bg-[#1C222B] text-[#424B5A] dark:text-[#C5CCD6] hover:bg-[#E4E7EC] dark:hover:bg-[#262E3A]'
                  }`}
                >
                  {sub === 'all' ? 'All Linguistics' : sub}
                </button>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {linguistDiscoveries
                .filter((d) =>
                  linguistSubfilter === 'all' ? true : d.subcategory === linguistSubfilter
                )
                .map((d) => (
                  <DiscoveryCard
                    key={d.id}
                    discovery={d}
                    isSaved={savedSet.has(d.id)}
                    isCompleted={Boolean(progressMap[d.id]?.completed)}
                    onOpen={openDiscovery}
                    onToggleSave={handleToggleSave}
                  />
                ))}
            </div>
          </div>
        ) : view === 'explore' || view === 'library' ? (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E7EC] dark:border-[#262D38] pb-6">
              <div>
                <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-1.5">
                  {view === 'library' ? 'Published Archive' : 'Browse Disciplines'}
                </p>
                <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] dark:text-[#F0F2F5]">
                  {view === 'library' ? 'Knowledge Library' : 'Explore Discoveries'}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => openGenerator(exploreCategory === 'all' ? 'linguistics' : exploreCategory)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Generate discovery
              </button>
            </header>

            {/* Search & Filters */}
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-[#525B6B] dark:text-[#9BA3B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search concepts, words, disciplines..."
                    className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="p-1 rounded text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#111827] dark:hover:text-[#F0F2F5] absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  aria-label="Filter by difficulty"
                  value={exploreDifficulty}
                  onChange={(e) => setExploreDifficulty(e.target.value as DifficultyLevel | 'all')}
                  className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5]"
                >
                  <option value="all">All levels</option>
                  <option value="foundational">Foundational</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <select
                  aria-label="Sort discoveries"
                  value={exploreSort}
                  onChange={(e) => setExploreSort(e.target.value as 'newest' | 'popular' | 'shortest')}
                  className="px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5]"
                >
                  <option value="newest">Newest first</option>
                  <option value="popular">Most popular</option>
                  <option value="shortest">Shortest read</option>
                </select>
              </div>

              {/* Quick Topic Shortcuts */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#525B6B] dark:text-[#9BA3B0]">
                <span>Try:</span>
                {['Ghanaian', 'Pronunciation', 'Syntax', 'Memory', 'Economics', 'Film'].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchQuery(term)}
                    className="text-[#1E3A8A] dark:text-[#93C5FD] hover:underline cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
                {(exploreCategory !== 'all' || exploreDifficulty !== 'all' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setExploreCategory('all');
                      setExploreDifficulty('all');
                      setSearchQuery('');
                    }}
                    className="ml-auto font-medium text-[#111827] dark:text-[#F0F2F5] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setExploreCategory('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    exploreCategory === 'all'
                      ? 'bg-[#111827] dark:bg-[#F0F2F5] text-white dark:text-[#111827]'
                      : 'bg-[#EEF1F5] dark:bg-[#1C222B] text-[#424B5A] dark:text-[#C5CCD6] hover:bg-[#E4E7EC] dark:hover:bg-[#262E3A]'
                  }`}
                >
                  All ({allDiscoveries.length})
                </button>
                {CATEGORIES.map((cat) => {
                  const count = allDiscoveries.filter((d) => d.categoryId === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setExploreCategory(cat.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                        exploreCategory === cat.id
                          ? 'bg-[#111827] dark:bg-[#F0F2F5] text-white dark:text-[#111827]'
                          : 'bg-[#EEF1F5] dark:bg-[#1C222B] text-[#424B5A] dark:text-[#C5CCD6] hover:bg-[#E4E7EC] dark:hover:bg-[#262E3A]'
                      }`}
                    >
                      {cat.shortName} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredExploreDiscoveries.length === 0 ? (
              <div className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-10 text-center space-y-4">
                <p className="font-serif text-xl text-[#111827] dark:text-[#F0F2F5]">
                  No matching discoveries found
                </p>
                <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0]">
                  Clear your filters or generate a fresh discovery about “{searchQuery || 'your topic'}”.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openGenerator(
                      exploreCategory === 'all' ? 'linguistics' : exploreCategory,
                      searchQuery
                    )
                  }
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
                >
                  Research with AI
                </button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredExploreDiscoveries.map((d) => (
                  <DiscoveryCard
                    key={d.id}
                    discovery={d}
                    isSaved={savedSet.has(d.id)}
                    isCompleted={Boolean(progressMap[d.id]?.completed)}
                    onOpen={openDiscovery}
                    onToggleSave={handleToggleSave}
                  />
                ))}
              </div>
            )}
          </div>
        ) : view === 'learning' ? (
          <MyLearningView
            key={learningInitialTab}
            initialTab={learningInitialTab}
            allDiscoveries={allDiscoveries}
            bookmarks={bookmarks}
            progressMap={progressMap}
            flashcards={flashcards}
            streakCount={profile.streakCount}
            longestStreak={profile.longestStreak}
            onOpenDiscovery={openDiscovery}
            onToggleSave={handleToggleSave}
            onToggleFlashcardMastered={handleToggleFlashcardMastered}
            onExploreLibrary={() => navigate('explore')}
          />
        ) : view === 'dashboard' ? (
          <DashboardView
            profile={profile}
            isAuthenticated={Boolean(firebaseUser)}
            todayDiscovery={todayDiscovery}
            allDiscoveries={allDiscoveries}
            bookmarks={bookmarks}
            progressMap={progressMap}
            flashcards={flashcards}
            completedCount={completedCount}
            completedTodayCount={completedTodayCount}
            dailyGoalTarget={dailyGoalTarget}
            quizzesPassedCount={quizzesPassedCount}
            onOpenDiscovery={openDiscovery}
            onOpenLearning={(tab = 'overview') => {
              setActiveDiscovery(null);
              setLearningInitialTab(tab);
              setView('learning');
            }}
            onOpenExplore={() => navigate('explore')}
            onOpenAccount={() => navigate('account')}
            onOpenSettings={() => navigate('settings')}
            onSignIn={handleSignIn}
          />
        ) : view === 'account' ? (
          <AccountView
            profile={profile}
            isAuthenticated={Boolean(firebaseUser)}
            completedCount={completedCount}
            savedCount={bookmarks.length}
            quizzesPassedCount={quizzesPassedCount}
            onUpdateDisplayName={async (displayName) => {
              await handleUpdatePreferences({ displayName });
            }}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onOpenSettings={() => navigate('settings')}
            onOpenLearning={() => navigate('learning')}
            onOpenDashboard={() => navigate('dashboard')}
          />
        ) : (
          <SettingsView
            profile={profile}
            todayDiscovery={todayDiscovery}
            onUpdatePreferences={handleUpdatePreferences}
            onPreviewReminder={(isEveningReview) =>
              triggerInAppReminder(todayDiscovery, isEveningReview)
            }
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E4E7EC] dark:border-[#262D38] mt-16 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#525B6B] dark:text-[#9BA3B0]">
          <p className="font-serif text-sm text-[#111827] dark:text-[#F0F2F5]">
            KNOWVERSE — A new discovery. Every single day.
          </p>
          <div className="flex items-center gap-5 flex-wrap">
            <button
              type="button"
              onClick={toggleQuickTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors cursor-pointer"
            >
              {profile.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  Light mode
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  Dark mode
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('saved')}
              className="hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors cursor-pointer"
            >
              Saved ({bookmarks.length})
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors cursor-pointer"
              >
                Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('account')}
              className="hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors cursor-pointer"
            >
              Account
            </button>
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors cursor-pointer"
            >
              Settings
            </button>
            <a
              href="/api/readme/download"
              download="README.md"
              className="inline-flex items-center gap-1 hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              README.md
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (compact <= 56px to respect 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-[#E4E7EC] dark:border-[#262D38] bg-[#F8F9FB]/95 dark:bg-[#0D1117]/95 backdrop-blur-sm grid grid-cols-6"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: HomeIcon },
            { id: 'explore', label: 'Explore', icon: Compass },
            { id: 'linguists-corner', label: 'Linguist', icon: BookA },
            { id: 'library', label: 'Library', icon: LibraryIcon },
            { id: 'learning', label: 'Learn', icon: GraduationCap },
            { id: 'settings', label: 'Settings', icon: SettingsIcon },
          ] as { id: AppView; label: string; icon: typeof HomeIcon }[]
        ).map(({ id, label, icon: Icon }) => {
          const active = !activeDiscovery && view === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                active
                  ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                  : 'text-[#525B6B] dark:text-[#9BA3B0]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Categories Hamburger Drawer */}
      {categoriesMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Knowledge categories"
        >
          <button
            type="button"
            aria-label="Close categories menu"
            onClick={() => setCategoriesMenuOpen(false)}
            className="fixed inset-0 bg-[#111827]/40 backdrop-blur-[1px] cursor-pointer"
          />
          <aside
            id="categories-drawer"
            className="relative z-10 w-full max-w-xs bg-[#F8F9FB] dark:bg-[#0D1117] border-r border-[#E4E7EC] dark:border-[#262D38] h-full flex flex-col shadow-2xl"
          >
            <div className="px-5 h-16 border-b border-[#E4E7EC] dark:border-[#262D38] flex items-center justify-between gap-3 shrink-0">
              <p className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5]">
                Categories
              </p>
              <button
                type="button"
                onClick={() => setCategoriesMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-[#525B6B] dark:text-[#9BA3B0] hover:bg-[#EEF1F5] dark:hover:bg-[#1C222B] hover:text-[#111827] dark:hover:text-[#F0F2F5] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setExploreCategory('all');
                  navigate('explore');
                  setCategoriesMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm flex items-center justify-between transition-colors cursor-pointer ${
                  !activeDiscovery && view === 'explore' && exploreCategory === 'all'
                    ? 'bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE] font-medium'
                    : 'text-[#111827] dark:text-[#F0F2F5] hover:bg-[#EEF1F5] dark:hover:bg-[#1C222B]'
                }`}
              >
                <span>All discoveries</span>
                <span className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
                  {allDiscoveries.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate('linguists-corner');
                  setCategoriesMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm flex items-center justify-between transition-colors cursor-pointer ${
                  !activeDiscovery && view === 'linguists-corner'
                    ? 'bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE] font-medium'
                    : 'text-[#111827] dark:text-[#F0F2F5] hover:bg-[#EEF1F5] dark:hover:bg-[#1C222B]'
                }`}
              >
                <span>The Linguist’s Corner</span>
                <span className="text-xs font-mono text-[#8C5E14] dark:text-[#FBBF24]">
                  Featured
                </span>
              </button>

              <div className="pt-3 mt-3 border-t border-[#E4E7EC] dark:border-[#262D38] space-y-1">
                <p className="px-3.5 pb-1 text-[11px] font-mono uppercase tracking-wider text-[#525B6B] dark:text-[#9BA3B0]">
                  Disciplines A–G
                </p>
                {CATEGORIES.map((cat) => {
                  const count = allDiscoveries.filter((d) => d.categoryId === cat.id).length;
                  const active =
                    !activeDiscovery && view === 'explore' && exploreCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setExploreCategory(cat.id);
                        navigate('explore');
                        setCategoriesMenuOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        active
                          ? 'bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE] font-medium'
                          : 'text-[#262E3B] dark:text-[#DCE1E8] hover:bg-[#EEF1F5] dark:hover:bg-[#1C222B]'
                      }`}
                    >
                      <span className="leading-snug">
                        <span className="font-mono text-xs text-[#525B6B] dark:text-[#9BA3B0] mr-2">
                          {cat.letter}
                        </span>
                        {cat.name}
                      </span>
                      <span className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] tabular-nums shrink-0 mt-0.5">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border-t border-[#E4E7EC] dark:border-[#262D38] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCategoriesMenuOpen(false);
                  openGenerator('linguistics');
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Generate new concept
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* AI Generation Modal */}
      <GenerateDiscoveryModal
        open={genModalOpen}
        defaultCategoryId={genDefaultCat}
        defaultFocusHint={genDefaultHint}
        loading={genLoading}
        error={genError}
        isAuthenticated={Boolean(firebaseUser)}
        onSignIn={() => handleSignIn(false)}
        onClose={() => !genLoading && setGenModalOpen(false)}
        onGenerate={handleGenerateDiscovery}
      />

      {/* In-App Discovery Reminder Banner */}
      {inAppReminder && (
        <div
          role="alert"
          className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-50 rounded-xl border border-[#DCE3EE] dark:border-[#2C3B52] bg-white dark:bg-[#161B22] shadow-xl p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#93C5FD] flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F0F2F5] leading-snug">
                  {inAppReminder.title}
                </p>
                <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1 leading-relaxed">
                  {inAppReminder.body}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInAppReminder(null)}
              aria-label="Dismiss reminder"
              className="p-1 text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#111827] dark:hover:text-[#F0F2F5] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setInAppReminder(null)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg text-[#525B6B] dark:text-[#9BA3B0] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => {
                openDiscovery(inAppReminder.discovery);
                setInAppReminder(null);
              }}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
            >
              Read now
            </button>
          </div>
        </div>
      )}

      {/* Quiet Toast Feedback with Optional Undo */}
      {toast && (
        <div
          role="status"
          className={`fixed ${inAppReminder ? 'bottom-52 md:bottom-36' : 'bottom-20 md:bottom-6'} right-6 z-50 px-4 py-2.5 rounded-lg bg-[#111827] dark:bg-[#F0F2F5] text-white dark:text-[#111827] text-xs font-medium shadow-lg flex items-center gap-3`}
        >
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="underline font-semibold cursor-pointer whitespace-nowrap"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

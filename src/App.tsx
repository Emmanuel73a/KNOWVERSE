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
  ArrowLeft,
  ArrowRight,
  User as UserIcon,
  Shuffle,
  X,
  Settings as SettingsIcon,
  Download,
  Bell,
  Menu,
} from 'lucide-react';
import { MotionConfig, AnimatePresence, motion } from 'framer-motion';
import type { User } from 'firebase/auth';
import { CATEGORIES, CATEGORY_MAP } from './data/categories';
import { resolveDiscoveryImage } from './data/conceptImages';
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
  fetchDiscoveryById,
  fetchPublishedDiscoveries,
  fetchUserBookmarks,
  fetchUserFlashcards,
  fetchUserProgress,
  loadOrCreateUserProfile,
  onAuthStateChanged,
  publishDailyDiscoveryDoc,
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
import { fetchDailyDiscovery, generateDiscoveryFromAI } from './lib/api';
import {
  loadCachedDailyDiscoveries,
  loadSeenDailyHistory,
  recordSeenDailyEntry,
  saveCachedDailyDiscoveries,
  type SeenDailyEntry,
} from './lib/dailyHistory';
import { shouldSendToday, showDiscoveryNotification } from './lib/notifications';
import { CategoryVisual } from './components/CategoryVisual';
import { CategoryCard } from './components/CategoryCard';
import { DiscoveryCard } from './components/DiscoveryCard';
import { DiscoveryReader } from './components/DiscoveryReader';
import { GenerateDiscoveryModal } from './components/GenerateDiscoveryModal';
import { MyLearningView } from './components/MyLearningView';
import { AccountView } from './components/AccountView';
import { SettingsView } from './components/SettingsView';
import { DashboardView } from './components/DashboardView';
import {
  KV_EASE,
  PageTransition,
  ScrollReveal,
  StaggerGrid,
  StaggerItem,
  ThemeToggleIcon,
} from './components/MotionPrimitives';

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
  const [dailyDiscoveries, setDailyDiscoveries] = useState<Discovery[]>(() =>
    loadCachedDailyDiscoveries()
  );
  const [seenHistory, setSeenHistory] = useState<SeenDailyEntry[]>(() =>
    loadSeenDailyHistory()
  );
  const [cloudLibraryLoaded, setCloudLibraryLoaded] = useState(false);
  const [dailyLoading, setDailyLoading] = useState(false);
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
  const [heroBookmarkPop, setHeroBookmarkPop] = useState(0);
  const [reminderKey, setReminderKey] = useState(0);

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
  const dailyFetchAttemptedRef = useRef<Set<string>>(new Set());
  const currentDateRef = useRef<string>(currentDate);
  currentDateRef.current = currentDate;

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

  // Combined discoveries library (daily fresh editions + AI published + curated seeds, deduplicated by id)
  const allDiscoveries = useMemo(() => {
    const map = new Map<string, Discovery>();
    dailyDiscoveries.forEach((d) => map.set(d.id, d));
    publishedDiscoveries.forEach((d) => map.set(d.id, d));
    SEED_DISCOVERIES.forEach((d) => {
      if (!map.has(d.id)) map.set(d.id, d);
    });
    return Array.from(map.values()).sort((a, b) =>
      b.publishedDate.localeCompare(a.publishedDate)
    );
  }, [dailyDiscoveries, publishedDiscoveries]);

  const allDiscoveriesRef = useRef<Discovery[]>(allDiscoveries);
  allDiscoveriesRef.current = allDiscoveries;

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

  const previouslySeenIds = useMemo(
    () => new Set(seenHistory.filter((entry) => entry.date !== currentDate).map((e) => e.id)),
    [seenHistory, currentDate]
  );

  const todayDiscovery = useMemo(
    () =>
      getTodaysDiscovery(
        allDiscoveries,
        profile.preferredCategories,
        currentDate,
        previouslySeenIds
      ),
    [allDiscoveries, profile.preferredCategories, currentDate, previouslySeenIds]
  );

  const todayImage = useMemo(
    () => resolveDiscoveryImage(todayDiscovery, currentDate),
    [todayDiscovery, currentDate]
  );

  useEffect(() => {
    setHeroImgFailed(false);
  }, [todayImage.src]);

  // Record the shown daily concept in local history so future days never reshuffle it
  useEffect(() => {
    setSeenHistory((prev) => recordSeenDailyEntry(prev, currentDate, todayDiscovery));
  }, [currentDate, todayDiscovery]);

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
          const [prof, bm, prog, cards, shared, cloudDaily] = await Promise.all([
            loadOrCreateUserProfile(user),
            fetchUserBookmarks(user.uid),
            fetchUserProgress(user.uid),
            fetchUserFlashcards(user.uid),
            fetchPublishedDiscoveries(),
            fetchDiscoveryById(`daily-${currentDateRef.current}`),
          ]);
          setProfile(prof);
          setBookmarks(bm);
          const pMap: Record<string, ProgressRecord> = {};
          prog.forEach((p) => {
            pMap[p.discoveryId] = p;
          });
          setProgressMap(pMap);
          setFlashcards(cards);
          const mergedShared = cloudDaily && !shared.some((d) => d.id === cloudDaily.id)
            ? [cloudDaily, ...shared]
            : shared;
          setPublishedDiscoveries(mergedShared);
          if (cloudDaily) {
            setDailyDiscoveries((prev) => {
              const next = [cloudDaily, ...prev.filter((d) => d.id !== cloudDaily.id)];
              return saveCachedDailyDiscoveries(next);
            });
          }
        } catch (err) {
          console.error('Failed loading user data:', err);
          showToast('Signed in, though some cloud data could not be loaded.');
        }
      }
      setCloudLibraryLoaded(true);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [showToast]);

  // Automatically fetch a fresh, unique daily discovery when today's edition does not yet exist
  useEffect(() => {
    if (!authReady || !cloudLibraryLoaded) return;
    const dailyId = `daily-${currentDate}`;
    if (allDiscoveriesRef.current.some((d) => d.id === dailyId)) return;
    if (dailyFetchAttemptedRef.current.has(dailyId)) return;
    dailyFetchAttemptedRef.current.add(dailyId);

    let cancelled = false;
    setDailyLoading(true);

    (async () => {
      try {
        // Signed-in users check Firestore directly first in case the date rolled over past midnight
        if (firebaseUser) {
          const existingCloud = await fetchDiscoveryById(dailyId);
          if (existingCloud) {
            if (!cancelled) {
              setDailyDiscoveries((prev) =>
                saveCachedDailyDiscoveries([existingCloud, ...prev.filter((d) => d.id !== existingCloud.id)])
              );
              setPublishedDiscoveries((prev) =>
                prev.some((d) => d.id === existingCloud.id) ? prev : [existingCloud, ...prev]
              );
            }
            return;
          }
        }

        const { discovery } = await fetchDailyDiscovery(currentDate);
        if (cancelled) return;

        let resolved = discovery;
        if (firebaseUser && firebaseUser.emailVerified) {
          resolved = await publishDailyDiscoveryDoc(firebaseUser.uid, discovery);
          if (cancelled) return;
          setPublishedDiscoveries((prev) =>
            prev.some((d) => d.id === resolved.id) ? prev : [resolved, ...prev]
          );
        }

        setDailyDiscoveries((prev) =>
          saveCachedDailyDiscoveries([resolved, ...prev.filter((d) => d.id !== resolved.id)])
        );
      } catch (err) {
        // Keep displaying the best unseen curated concept silently if offline or rate-limited
        console.warn('Could not fetch fresh daily discovery:', err);
      } finally {
        if (!cancelled) setDailyLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, cloudLibraryLoaded, currentDate, firebaseUser]);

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
    setReminderKey((k) => k + 1);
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

  const selectExploreDiscipline = (nextCategory: CategoryId | 'all') => {
    setExploreCategory(nextCategory);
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
      const existingTitles = Array.from(
        new Set([
          ...allDiscoveries.map((d) => d.title),
          ...seenHistory.map((e) => e.title),
        ])
      ).slice(0, 120);

      const generated = await generateDiscoveryFromAI({
        categoryId: params.categoryId,
        subcategory: params.subcategory || undefined,
        difficulty: params.difficulty,
        existingTitles,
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
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] transition-colors duration-250 pb-16 md:pb-0">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2]/92 dark:bg-[#0E1512]/92 backdrop-blur-md transition-colors duration-250">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Categories hamburger + single text element wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCategoriesMenuOpen((prev) => !prev)}
              aria-label="Browse categories"
              aria-expanded={categoriesMenuOpen}
              aria-controls="categories-drawer"
              className="kv-btn-secondary group inline-flex items-center justify-center w-9 h-9 rounded-lg cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-serif text-xl font-semibold tracking-tight text-[#14201C] dark:text-[#EEF3F0] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              KNOWVERSE
            </button>
          </div>

          {/* Zone 2: clean single-line text links with left-to-right animated underline */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 lg:gap-1.5 text-[13px] lg:text-sm font-medium"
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
                  data-active={active ? 'true' : 'false'}
                  onClick={() => navigate(item.id)}
                  className={`kv-nav-link px-2.5 py-1.5 rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#DDE9DF]/70 dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949]'
                      : 'text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] hover:bg-[#DDE9DF]/35 dark:hover:bg-[#182620]'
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
            className={`group inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
              !activeDiscovery && view === 'account'
                ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF]/75 dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949]'
                : 'kv-btn-secondary'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5 kv-nav-icon" />
            <span>{firebaseUser ? profile.displayName.split(' ')[0] : 'Account'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <AnimatePresence mode="wait">
        {activeDiscovery ? (
          <PageTransition pageKey={`discovery-${activeDiscovery.id}`}>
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
          </PageTransition>
        ) : view === 'home' ? (
          <PageTransition pageKey="view-home">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 space-y-12">
            {/* Hero Daily Discovery Split */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-7 flex flex-col justify-center">
                <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-4">
                  <span className="font-semibold text-[#174C3C] dark:text-[#E9B949]">
                    Today’s Discovery
                  </span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{formatReadableDate(currentDate)}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span>{CATEGORY_MAP[todayDiscovery.categoryId].shortName}</span>
                  <span aria-hidden="true" className="mx-2">·</span>
                  <span className="tabular-nums">{todayDiscovery.readTimeMinutes} min read</span>
                  {dailyLoading && (
                    <>
                      <span aria-hidden="true" className="mx-2">·</span>
                      <span className="italic text-[#174C3C]/80 dark:text-[#7FD1AE]/80">
                        Preparing today’s new concept…
                      </span>
                    </>
                  )}
                </p>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[54px] font-medium tracking-tight leading-[1.08] text-[#14201C] dark:text-[#EEF3F0] mb-4">
                  {todayDiscovery.title}
                </h1>

                {todayDiscovery.pronunciation && (
                  <p className="font-mono text-sm text-[#4E5D57] dark:text-[#9EB0A8] mb-5">
                    {todayDiscovery.pronunciation}
                  </p>
                )}

                <p className="text-base sm:text-lg leading-relaxed text-[#3F4E48] dark:text-[#C4D3CB] max-w-[56ch] mb-8">
                  {todayDiscovery.concept}
                </p>

                <div className="flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => openDiscovery(todayDiscovery)}
                    className="kv-btn-primary group inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Read today’s discovery
                    <ArrowRight className="w-4 h-4 kv-arrow-right" />
                  </button>
                  <button
                    type="button"
                    onClick={openSurpriseDiscovery}
                    className="kv-btn-secondary group inline-flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12" />
                    Surprise me
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHeroBookmarkPop((k) => k + 1);
                      handleToggleSave(todayDiscovery);
                    }}
                    className={`kv-btn-ghost group inline-flex items-center gap-1.5 px-3 py-2.5 text-sm rounded-lg cursor-pointer whitespace-nowrap ${
                      savedSet.has(todayDiscovery.id)
                        ? 'text-[#174C3C] dark:text-[#E9B949] bg-[#DDE9DF]/65 dark:bg-[#1D2E27] font-medium'
                        : 'text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] hover:bg-[#DDE9DF]/45 dark:hover:bg-[#182620]'
                    }`}
                  >
                    <span key={heroBookmarkPop} className={heroBookmarkPop > 0 ? 'inline-flex kv-bookmark-pop' : 'inline-flex'}>
                      <Bookmark
                        className="w-4 h-4 transition-transform duration-200 group-hover:scale-110"
                        fill={savedSet.has(todayDiscovery.id) ? 'currentColor' : 'none'}
                      />
                    </span>
                    {savedSet.has(todayDiscovery.id) ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <button
                  type="button"
                  onClick={() => openDiscovery(todayDiscovery)}
                  aria-label={`Read today’s discovery: ${todayDiscovery.title}`}
                  className="kv-discovery-card group block w-full h-full min-h-[260px] rounded-xl overflow-hidden border bg-[#DDE9DF]/45 dark:bg-[#141F1B] cursor-pointer text-left"
                >
                  {!heroImgFailed ? (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.img
                        key={todayImage.src}
                        src={todayImage.src}
                        alt={todayImage.alt}
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.35, ease: KV_EASE }}
                        className="kv-zoom-media w-full h-full object-cover"
                      />
                    </AnimatePresence>
                  ) : (
                    <CategoryVisual
                      categoryId={todayDiscovery.categoryId}
                      alt={todayImage.alt}
                      aspectClass="h-full"
                      className="w-full h-full"
                    />
                  )}
                  <div className="kv-discovery-reveal absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-[#102820]/90 via-[#102820]/70 to-transparent text-white flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] text-[#E9B949] font-medium">
                        {CATEGORY_MAP[todayDiscovery.categoryId].shortName} · {todayDiscovery.readTimeMinutes} min read
                      </p>
                      <p className="font-serif text-base font-medium leading-tight mt-0.5">
                        {todayDiscovery.title}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0">
                      Discover
                      <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
                    </span>
                  </div>
                </button>
              </div>
            </section>

            {/* Quiet Navigation Strip */}
            <ScrollReveal>
              <section className="border-t border-[#DCE2DC] dark:border-[#24342D] pt-7 flex flex-wrap items-center justify-between gap-4 text-sm">
                <button
                  type="button"
                  onClick={() => setCategoriesMenuOpen(true)}
                  className="group inline-flex items-center gap-2 font-medium text-[#14201C] dark:text-[#EEF3F0] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer"
                >
                  <Menu className="w-4 h-4 transition-transform duration-200 group-hover:scale-110" />
                  Browse all {CATEGORIES.length} categories
                </button>
                <div className="flex flex-wrap items-center gap-6">
                  <button
                    type="button"
                    onClick={() => navigate('linguists-corner')}
                    className="group inline-flex items-center gap-1 text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    The Linguist’s Corner
                    <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('library')}
                    className="group inline-flex items-center gap-1 text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Full Library
                    <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
                  </button>
                </div>
              </section>
            </ScrollReveal>
          </div>
          </PageTransition>
        ) : view === 'linguists-corner' ? (
          <PageTransition pageKey="view-linguists">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
            <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-[#DCE2DC] dark:border-[#24342D] pb-10">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-mono text-[#8A6110] dark:text-[#E9B949]">
                  Category A · Primary Sanctuary
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#14201C] dark:text-[#EEF3F0]">
                  The Linguist’s Corner
                </h1>
                <p className="text-base leading-relaxed text-[#3F4E48] dark:text-[#C4D3CB] max-w-[56ch]">
                  Etymology, semantics, pragmatics, phonetics, syntax, and the captivating hidden mechanics of English and human language—including African and Ghanaian discourse traditions.
                </p>
                <button
                  type="button"
                  onClick={() => openGenerator('linguistics')}
                  className="kv-btn-primary group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
                  Discover a new linguistic concept
                </button>
              </div>
              <div className="group lg:col-span-5 rounded-xl overflow-hidden border border-[#DCE2DC] dark:border-[#24342D] transition-all duration-300 hover:border-[#174C3C] dark:hover:border-[#6CC39F] hover:shadow-[var(--kv-card-shadow-hover)]">
                <CategoryVisual categoryId="linguistics" aspectClass="aspect-[16/10]" />
              </div>
            </header>

            <div className="flex flex-wrap gap-1.5">
              {linguistSubcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setLinguistSubfilter(sub)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                    linguistSubfilter === sub
                      ? 'bg-[#174C3C] dark:bg-[#E9B949] text-white dark:text-[#14201C] shadow-sm'
                      : 'bg-[#DDE9DF]/65 dark:bg-[#192822] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#DDE9DF] dark:hover:bg-[#21352D]'
                  }`}
                >
                  {sub === 'all' ? 'All Linguistics' : sub}
                </button>
              ))}
            </div>

            <StaggerGrid gridKey={`ling-${linguistSubfilter}`} className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {linguistDiscoveries
                .filter((d) =>
                  linguistSubfilter === 'all' ? true : d.subcategory === linguistSubfilter
                )
                .map((d) => (
                  <StaggerItem key={d.id} className="h-full">
                    <DiscoveryCard
                      discovery={d}
                      isSaved={savedSet.has(d.id)}
                      isCompleted={Boolean(progressMap[d.id]?.completed)}
                      onOpen={openDiscovery}
                      onToggleSave={handleToggleSave}
                    />
                  </StaggerItem>
                ))}
            </StaggerGrid>
          </div>
          </PageTransition>
        ) : view === 'explore' || view === 'library' ? (
          <PageTransition pageKey={`view-${view}`}>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-8">
            <AnimatePresence mode="wait" initial={false}>
              {view === 'explore' && exploreCategory !== 'all' ? (
                <motion.header
                  key={`discipline-header-${exploreCategory}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.28, ease: KV_EASE }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center border-b border-[#DCE2DC] dark:border-[#24342D] pb-8"
                >
                  <div className="lg:col-span-8 space-y-3.5">
                    <button
                      type="button"
                      onClick={() => selectExploreDiscipline('all')}
                      className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#174C3C] dark:text-[#86D5B4] hover:text-[#1F634E] dark:hover:text-[#E9B949] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-1" />
                      All disciplines
                    </button>
                    <p className="text-xs font-mono text-[#8A6110] dark:text-[#E9B949] tabular-nums">
                      Category {CATEGORY_MAP[exploreCategory].letter} · {filteredExploreDiscoveries.length}{' '}
                      {filteredExploreDiscoveries.length === 1 ? 'concept' : 'concepts'}
                    </p>
                    <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-medium tracking-tight text-[#14201C] dark:text-[#EEF3F0]">
                      {CATEGORY_MAP[exploreCategory].name}
                    </h1>
                    <p className="text-sm sm:text-base leading-relaxed text-[#3F4E48] dark:text-[#C4D3CB] max-w-[60ch]">
                      {CATEGORY_MAP[exploreCategory].description}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openGenerator(exploreCategory)}
                        className="kv-btn-primary group inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
                        Generate {CATEGORY_MAP[exploreCategory].shortName.toLowerCase()} concept
                      </button>
                    </div>
                  </div>
                  {CATEGORY_MAP[exploreCategory].imageUrl && (
                    <div className="hidden sm:block lg:col-span-4 rounded-xl overflow-hidden border border-[#DCE2DC] dark:border-[#24342D] shadow-sm">
                      <CategoryVisual
                        categoryId={exploreCategory}
                        aspectClass="aspect-[16/10]"
                      />
                    </div>
                  )}
                </motion.header>
              ) : (
                <motion.div
                  key={`overview-top-${view}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.24, ease: KV_EASE }}
                  className="space-y-8"
                >
                  <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCE2DC] dark:border-[#24342D] pb-6">
                    <div>
                      <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1.5">
                        {view === 'library' ? 'Published Archive' : 'Browse Disciplines'}
                      </p>
                      <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
                        {view === 'library' ? 'Knowledge Library' : 'Explore Discoveries'}
                      </h1>
                    </div>
                    <button
                      type="button"
                      onClick={() => openGenerator(exploreCategory === 'all' ? 'linguistics' : exploreCategory)}
                      className="kv-btn-primary group inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4 transition-transform duration-200 group-hover:rotate-90" />
                      Generate discovery
                    </button>
                  </header>

                  {/* Interactive Category Cards Grid (on Explore overview) */}
                  {view === 'explore' && (
                    <section aria-label="Knowledge disciplines" className="space-y-4">
                      <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
                        Disciplines
                      </h2>
                      <StaggerGrid gridKey="explore-categories" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {CATEGORIES.map((cat) => (
                          <StaggerItem key={cat.id} className="h-full">
                            <CategoryCard
                              category={cat}
                              count={allDiscoveries.filter((d) => d.categoryId === cat.id).length}
                              active={false}
                              onSelect={(id) => selectExploreDiscipline(id)}
                            />
                          </StaggerItem>
                        ))}
                      </StaggerGrid>
                    </section>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Discipline Switcher & Compact Search/Filters */}
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => selectExploreDiscipline('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap ${
                    exploreCategory === 'all'
                      ? 'bg-[#174C3C] dark:bg-[#E9B949] text-white dark:text-[#14201C] shadow-sm'
                      : 'bg-[#DDE9DF]/65 dark:bg-[#192822] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#DDE9DF] dark:hover:bg-[#21352D]'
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
                      onClick={() => selectExploreDiscipline(cat.id)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap tabular-nums ${
                        exploreCategory === cat.id
                          ? 'bg-[#174C3C] dark:bg-[#E9B949] text-white dark:text-[#14201C] shadow-sm'
                          : 'bg-[#DDE9DF]/65 dark:bg-[#192822] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#DDE9DF] dark:hover:bg-[#21352D]'
                      }`}
                    >
                      {cat.shortName} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-3 items-center">
                <div className="group relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-[#4E5D57] dark:text-[#9EB0A8] group-hover:scale-110 group-focus-within:scale-110 group-focus-within:text-[#174C3C] dark:group-focus-within:text-[#E9B949] transition-all duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      exploreCategory === 'all'
                        ? 'Search concepts, words, disciplines...'
                        : `Search in ${CATEGORY_MAP[exploreCategory].shortName}...`
                    }
                    className="w-full pl-10 pr-9 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-white dark:bg-[#141F1B] text-[#14201C] dark:text-[#EEF3F0] hover:border-[#174C3C]/50 dark:hover:border-[#6CC39F]/50 focus:outline-none focus:border-[#174C3C] dark:focus:border-[#E9B949] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="p-1 rounded text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#14201C] dark:hover:text-[#EEF3F0] absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer transition-transform active:scale-90"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <select
                  aria-label="Filter by difficulty"
                  value={exploreDifficulty}
                  onChange={(e) => setExploreDifficulty(e.target.value as DifficultyLevel | 'all')}
                  className="px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-white dark:bg-[#141F1B] text-[#14201C] dark:text-[#EEF3F0] hover:border-[#174C3C]/60 dark:hover:border-[#6CC39F]/60 transition-colors cursor-pointer"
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
                  className="px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-white dark:bg-[#141F1B] text-[#14201C] dark:text-[#EEF3F0] hover:border-[#174C3C]/60 dark:hover:border-[#6CC39F]/60 transition-colors cursor-pointer"
                >
                  <option value="newest">Newest first</option>
                  <option value="popular">Most popular</option>
                  <option value="shortest">Shortest read</option>
                </select>
              </div>

              {(exploreCategory !== 'all' || exploreDifficulty !== 'all' || searchQuery) && (
                <div className="flex flex-wrap items-center justify-end gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setExploreCategory('all');
                      setExploreDifficulty('all');
                      setSearchQuery('');
                    }}
                    className="font-medium text-[#14201C] dark:text-[#EEF3F0] hover:text-[#174C3C] dark:hover:text-[#E9B949] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              )}
            </div>

            {filteredExploreDiscoveries.length === 0 ? (
              <div className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-10 text-center space-y-4">
                <p className="font-serif text-xl text-[#14201C] dark:text-[#EEF3F0]">
                  No matching discoveries found
                </p>
                <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8]">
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
                  className="kv-btn-primary px-4 py-2 text-sm font-medium rounded-lg cursor-pointer"
                >
                  Research with AI
                </button>
              </div>
            ) : (
              <StaggerGrid
                gridKey={`${view}-${exploreCategory}-${exploreDifficulty}-${exploreSort}-${searchQuery}`}
                className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
              >
                {filteredExploreDiscoveries.map((d) => (
                  <StaggerItem key={d.id} className="h-full">
                    <DiscoveryCard
                      discovery={d}
                      isSaved={savedSet.has(d.id)}
                      isCompleted={Boolean(progressMap[d.id]?.completed)}
                      onOpen={openDiscovery}
                      onToggleSave={handleToggleSave}
                    />
                  </StaggerItem>
                ))}
              </StaggerGrid>
            )}
          </div>
          </PageTransition>
        ) : view === 'learning' ? (
          <PageTransition pageKey="view-learning">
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
          </PageTransition>
        ) : view === 'dashboard' ? (
          <PageTransition pageKey="view-dashboard">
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
          </PageTransition>
        ) : view === 'account' ? (
          <PageTransition pageKey="view-account">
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
          </PageTransition>
        ) : (
          <PageTransition pageKey="view-settings">
          <SettingsView
            profile={profile}
            todayDiscovery={todayDiscovery}
            onUpdatePreferences={handleUpdatePreferences}
            onPreviewReminder={(isEveningReview) =>
              triggerInAppReminder(todayDiscovery, isEveningReview)
            }
          />
          </PageTransition>
        )}
        </AnimatePresence>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#DCE2DC] dark:border-[#24342D] mt-16 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-[#4E5D57] dark:text-[#9EB0A8]">
          <p className="font-serif text-sm text-[#14201C] dark:text-[#EEF3F0]">
            KNOWVERSE — A new discovery. Every single day.
          </p>
          <div className="flex items-center gap-5 flex-wrap">
            <button
              type="button"
              onClick={toggleQuickTheme}
              className="group inline-flex items-center gap-1.5 hover:text-[#174C3C] dark:hover:text-[#E9B949] transition-colors cursor-pointer"
            >
              <ThemeToggleIcon isDark={profile.theme === 'dark'} />
              {profile.theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </button>
            <button
              type="button"
              onClick={() => navigate('saved')}
              className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer"
            >
              Saved ({bookmarks.length})
            </button>
            {firebaseUser && (
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer"
              >
                Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('account')}
              className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer"
            >
              Account
            </button>
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer"
            >
              Settings
            </button>
            <a
              href="/api/readme/download"
              download="README.md"
              className="group inline-flex items-center gap-1 hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors"
            >
              <Download className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-y-0.5" />
              README.md
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (compact <= 56px to respect 15% mobile sticky cap) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2]/95 dark:bg-[#0E1512]/95 backdrop-blur-md grid grid-cols-6"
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
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors active:scale-95 ${
                active
                  ? 'text-[#174C3C] dark:text-[#E9B949]'
                  : 'text-[#4E5D57] dark:text-[#9EB0A8]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Categories Hamburger Drawer */}
      <AnimatePresence>
      {categoriesMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Knowledge categories"
        >
          <motion.button
            type="button"
            aria-label="Close categories menu"
            onClick={() => setCategoriesMenuOpen(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 bg-[#0E1512]/45 backdrop-blur-[2px] cursor-pointer"
          />
          <motion.aside
            id="categories-drawer"
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.3, ease: KV_EASE }}
            className="relative z-10 w-full max-w-xs bg-[#F8F7F2] dark:bg-[#0E1512] border-r border-[#DCE2DC] dark:border-[#24342D] h-full flex flex-col shadow-2xl"
          >
            <div className="px-5 h-16 border-b border-[#DCE2DC] dark:border-[#24342D] flex items-center justify-between gap-3 shrink-0">
              <p className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0]">
                Categories
              </p>
              <button
                type="button"
                onClick={() => setCategoriesMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-[#4E5D57] dark:text-[#9EB0A8] hover:bg-[#DDE9DF]/65 dark:hover:bg-[#1D2E27] hover:text-[#174C3C] dark:hover:text-[#EEF3F0] transition-all cursor-pointer active:scale-90"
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
                className={`group w-full text-left px-3.5 py-2.5 rounded-lg text-sm flex items-center justify-between transition-all duration-200 hover:translate-x-0.5 cursor-pointer ${
                  !activeDiscovery && view === 'explore' && exploreCategory === 'all'
                    ? 'bg-[#DDE9DF] dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949] font-medium'
                    : 'text-[#14201C] dark:text-[#EEF3F0] hover:bg-[#DDE9DF]/55 dark:hover:bg-[#182620]'
                }`}
              >
                <span>All discoveries</span>
                <span className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
                  {allDiscoveries.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigate('linguists-corner');
                  setCategoriesMenuOpen(false);
                }}
                className={`group w-full text-left px-3.5 py-2.5 rounded-lg text-sm flex items-center justify-between transition-all duration-200 hover:translate-x-0.5 cursor-pointer ${
                  !activeDiscovery && view === 'linguists-corner'
                    ? 'bg-[#DDE9DF] dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949] font-medium'
                    : 'text-[#14201C] dark:text-[#EEF3F0] hover:bg-[#DDE9DF]/55 dark:hover:bg-[#182620]'
                }`}
              >
                <span>The Linguist’s Corner</span>
                <span className="text-xs font-mono text-[#8A6110] dark:text-[#E9B949]">
                  Featured
                </span>
              </button>

              <div className="pt-3 mt-3 border-t border-[#DCE2DC] dark:border-[#24342D] space-y-1">
                <p className="px-3.5 pb-1 text-[11px] font-mono uppercase tracking-wider text-[#4E5D57] dark:text-[#9EB0A8]">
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
                      className={`group w-full text-left px-3.5 py-2.5 rounded-lg text-sm transition-all duration-200 hover:translate-x-0.5 cursor-pointer flex items-start justify-between gap-3 ${
                        active
                          ? 'bg-[#DDE9DF] dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949] font-medium'
                          : 'text-[#24332E] dark:text-[#D5E2DB] hover:bg-[#DDE9DF]/55 dark:hover:bg-[#182620] hover:text-[#174C3C] dark:hover:text-[#7FD1AE]'
                      }`}
                    >
                      <span className="leading-snug">
                        <span className="font-mono text-xs text-[#4E5D57] dark:text-[#9EB0A8] mr-2">
                          {cat.letter}
                        </span>
                        {cat.name}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums shrink-0 mt-0.5">
                        {count}
                        <ArrowRight className="w-3 h-3 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-[#174C3C] dark:text-[#E9B949]" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border-t border-[#DCE2DC] dark:border-[#24342D] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCategoriesMenuOpen(false);
                  openGenerator('linguistics');
                }}
                className="kv-btn-primary group w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-90" />
                Generate new concept
              </button>
            </div>
          </motion.aside>
        </div>
      )}
      </AnimatePresence>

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
      <AnimatePresence>
      {inAppReminder && (
        <motion.div
          key={`rem-${reminderKey}`}
          role="alert"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.28, ease: KV_EASE }}
          className="fixed bottom-20 md:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-50 rounded-xl border border-[#DCE2DC] dark:border-[#2A3F35] bg-white dark:bg-[#141F1B] shadow-xl p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#DDE9DF] dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949] flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-4 h-4 kv-bell-ring" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#14201C] dark:text-[#EEF3F0] leading-snug">
                  {inAppReminder.title}
                </p>
                <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-1 leading-relaxed">
                  {inAppReminder.body}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setInAppReminder(null)}
              aria-label="Dismiss reminder"
              className="p-1 text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#14201C] dark:hover:text-[#EEF3F0] cursor-pointer shrink-0 transition-transform active:scale-90"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setInAppReminder(null)}
              className="kv-btn-ghost px-3 py-1.5 text-xs font-medium rounded-lg text-[#4E5D57] dark:text-[#9EB0A8] hover:bg-[#DDE9DF]/55 dark:hover:bg-[#1D2E27] cursor-pointer"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => {
                openDiscovery(inAppReminder.discovery);
                setInAppReminder(null);
              }}
              className="kv-btn-primary px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
            >
              Read now
            </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Quiet Toast Feedback with Optional Undo */}
      <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.98 }}
          transition={{ duration: 0.22, ease: KV_EASE }}
          className={`fixed ${inAppReminder ? 'bottom-52 md:bottom-36' : 'bottom-20 md:bottom-6'} right-6 z-50 px-4 py-2.5 rounded-lg bg-[#174C3C] dark:bg-[#E9B949] text-white dark:text-[#14201C] text-xs font-medium shadow-lg flex items-center gap-3`}
        >
          <span>{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="underline font-semibold cursor-pointer whitespace-nowrap hover:opacity-80 transition-opacity"
            >
              Undo
            </button>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}

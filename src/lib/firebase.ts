import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  BookmarkRecord,
  Discovery,
  FlashcardRecord,
  ProgressRecord,
  UserProfile,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  const hostname =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Google Sign-In is not yet authorized for "${hostname}". Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and tap Sign in with Google again.';
    case 'auth/popup-closed-by-user':
      return 'The sign-in window was closed before finishing. Tap Sign in with Google to try again.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open. Please close it and try again.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is not enabled for this Firebase project. Enable it in Firebase Console → Authentication → Sign-in method.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Google Sign-In. Please check your internet connection and try again.';
    default:
      return error instanceof Error
        ? error.message.replace(/^Firebase:\s*/i, '')
        : 'Unable to sign in with Google right now. Please try again.';
  }
}

export async function signInWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    throw new Error(formatAuthError(error));
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128) || 'item';
}

export function createDefaultProfile(user: User): UserProfile {
  return {
    uid: user.uid,
    displayName: (user.displayName || user.email?.split('@')[0] || 'Scholar').slice(0, 100),
    email: (user.email || '').slice(0, 200),
    photoURL:
      user.photoURL && /^https:\/\//i.test(user.photoURL)
        ? user.photoURL.slice(0, 500)
        : undefined,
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
}

export async function loadOrCreateUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ...createDefaultProfile(user),
        ...data,
        uid: user.uid,
      } as UserProfile;
    }

    const base = createDefaultProfile(user);
    const payload: Record<string, unknown> = {
      uid: base.uid,
      displayName: base.displayName,
      email: base.email,
      streakCount: base.streakCount,
      longestStreak: base.longestStreak,
      lastReadDate: base.lastReadDate,
      totalCompleted: base.totalCompleted,
      totalQuizzesPassed: base.totalQuizzesPassed,
      totalSaved: base.totalSaved,
      categoriesExploredCount: base.categoriesExploredCount,
      preferredCategories: base.preferredCategories,
      dailyGoal: base.dailyGoal,
      theme: base.theme,
      notificationEnabled: base.notificationEnabled,
      notificationTime: base.notificationTime,
      notificationFrequency: base.notificationFrequency,
      eveningReviewEnabled: base.eveningReviewEnabled,
      eveningReviewTime: base.eveningReviewTime,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (base.photoURL) {
      payload.photoURL = base.photoURL;
    }
    await setDoc(ref, payload);
    return base;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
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
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) sanitized.displayName = patch.displayName.slice(0, 100);
    if (patch.preferredCategories !== undefined)
      sanitized.preferredCategories = patch.preferredCategories.slice(0, 7);
    if (patch.dailyGoal !== undefined) sanitized.dailyGoal = patch.dailyGoal;
    if (patch.theme !== undefined) sanitized.theme = patch.theme;
    if (patch.notificationEnabled !== undefined)
      sanitized.notificationEnabled = patch.notificationEnabled;
    if (patch.notificationTime !== undefined) sanitized.notificationTime = patch.notificationTime;
    if (patch.notificationFrequency !== undefined)
      sanitized.notificationFrequency = patch.notificationFrequency;
    if (patch.eveningReviewEnabled !== undefined)
      sanitized.eveningReviewEnabled = patch.eveningReviewEnabled;
    if (patch.eveningReviewTime !== undefined) sanitized.eveningReviewTime = patch.eveningReviewTime;
    await updateDoc(doc(db, 'users', uid), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserStats(
  uid: string,
  stats: Pick<
    UserProfile,
    | 'streakCount'
    | 'longestStreak'
    | 'lastReadDate'
    | 'totalCompleted'
    | 'totalQuizzesPassed'
    | 'totalSaved'
    | 'categoriesExploredCount'
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      streakCount: Math.max(0, Math.min(10000, Math.round(stats.streakCount))),
      longestStreak: Math.max(0, Math.min(10000, Math.round(stats.longestStreak))),
      lastReadDate: stats.lastReadDate.slice(0, 10),
      totalCompleted: Math.max(0, Math.min(100000, Math.round(stats.totalCompleted))),
      totalQuizzesPassed: Math.max(0, Math.min(100000, Math.round(stats.totalQuizzesPassed))),
      totalSaved: Math.max(0, Math.min(100000, Math.round(stats.totalSaved))),
      categoriesExploredCount: Math.max(0, Math.min(7, Math.round(stats.categoriesExploredCount))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserBookmarks(uid: string): Promise<BookmarkRecord[]> {
  const path = `users/${uid}/bookmarks`;
  try {
    const q = query(collection(db, 'users', uid, 'bookmarks'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BookmarkRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveBookmarkDoc(uid: string, record: BookmarkRecord): Promise<void> {
  const id = sanitizeId(record.discoveryId);
  const path = `users/${uid}/bookmarks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', id), {
      userId: uid,
      discoveryId: id,
      title: record.title.slice(0, 180),
      categoryId: record.categoryId,
      subcategory: record.subcategory.slice(0, 120),
      difficulty: record.difficulty,
      concept: record.concept.slice(0, 800),
      savedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmarkDoc(uid: string, discoveryId: string): Promise<void> {
  const id = sanitizeId(discoveryId);
  const path = `users/${uid}/bookmarks/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'bookmarks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserProgress(uid: string): Promise<ProgressRecord[]> {
  const path = `users/${uid}/progress`;
  try {
    const q = query(collection(db, 'users', uid, 'progress'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ProgressRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertProgressDoc(
  uid: string,
  record: ProgressRecord,
  isExisting: boolean
): Promise<void> {
  const id = sanitizeId(record.discoveryId);
  const path = `users/${uid}/progress/${id}`;
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'users', uid, 'progress', id), {
        completed: record.completed,
        completedDate: record.completedDate.slice(0, 10),
        quizBestScore: Math.max(0, Math.min(100, Math.round(record.quizBestScore))),
        quizAttempts: Math.max(0, Math.min(1000, Math.round(record.quizAttempts))),
        quizPassed: record.quizPassed,
        note: record.note.slice(0, 4000),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'progress', id), {
        userId: uid,
        discoveryId: id,
        title: record.title.slice(0, 180),
        categoryId: record.categoryId,
        completed: record.completed,
        completedDate: record.completedDate.slice(0, 10),
        quizBestScore: Math.max(0, Math.min(100, Math.round(record.quizBestScore))),
        quizAttempts: Math.max(0, Math.min(1000, Math.round(record.quizAttempts))),
        quizPassed: record.quizPassed,
        note: record.note.slice(0, 4000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchUserFlashcards(uid: string): Promise<FlashcardRecord[]> {
  const path = `users/${uid}/flashcards`;
  try {
    const q = query(collection(db, 'users', uid, 'flashcards'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<FlashcardRecord, 'id'>), id: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertFlashcardDoc(
  uid: string,
  card: FlashcardRecord,
  isExisting: boolean
): Promise<void> {
  const id = sanitizeId(card.id);
  const path = `users/${uid}/flashcards/${id}`;
  try {
    if (isExisting) {
      await updateDoc(doc(db, 'users', uid, 'flashcards', id), {
        mastered: card.mastered,
        reviewCount: Math.max(0, Math.min(10000, Math.round(card.reviewCount))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'users', uid, 'flashcards', id), {
        userId: uid,
        discoveryId: sanitizeId(card.discoveryId),
        front: card.front.slice(0, 300),
        back: card.back.slice(0, 1000),
        categoryId: card.categoryId,
        mastered: card.mastered,
        reviewCount: Math.max(0, Math.min(10000, Math.round(card.reviewCount))),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function fetchPublishedDiscoveries(): Promise<Discovery[]> {
  const path = 'discoveries';
  try {
    const q = query(
      collection(db, 'discoveries'),
      where('sourceType', 'in', ['curated', 'ai_generated']),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Discovery);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchDiscoveryById(discoveryId: string): Promise<Discovery | null> {
  const id = sanitizeId(discoveryId);
  try {
    const snap = await getDoc(doc(db, 'discoveries', id));
    if (!snap.exists()) return null;
    return snap.data() as Discovery;
  } catch {
    return null;
  }
}

function buildDiscoveryPayload(uid: string, discovery: Discovery, id: string): Record<string, unknown> {
  const safeExamples = Array.isArray(discovery.examples)
    ? discovery.examples
        .filter(
          (item) =>
            item &&
            typeof item.title === 'string' &&
            typeof item.detail === 'string' &&
            item.title.trim().length > 0 &&
            item.detail.trim().length > 0
        )
        .slice(0, 4)
        .map((item) => ({
          title: item.title.trim().slice(0, 120),
          detail: item.detail.trim().slice(0, 700),
        }))
    : [];

  // Firestore rules enforce minLength >= 10 on several narrative fields; ensure fallback strings satisfy schema safely
  const safeNarrative = (raw: string | undefined, fallback: string, maxLen: number): string => {
    const cleaned = (raw || '').trim();
    return (cleaned.length >= 10 ? cleaned : fallback).slice(0, maxLen);
  };

  const payload: Record<string, unknown> = {
    id,
    title: discovery.title.slice(0, 180),
    categoryId: discovery.categoryId,
    subcategory: (discovery.subcategory || 'General Knowledge').slice(0, 120),
    isLinguistCorner: Boolean(discovery.isLinguistCorner),
    difficulty: discovery.difficulty,
    readTimeMinutes: Math.max(1, Math.min(30, Math.round(discovery.readTimeMinutes || 4))),
    publishedDate: discovery.publishedDate.slice(0, 10),
    concept: safeNarrative(discovery.concept, discovery.title, 1000),
    deepExplanation: safeNarrative(
      discovery.deepExplanation,
      discovery.concept || discovery.title,
      6000
    ),
    interestingExample: safeNarrative(
      discovery.interestingExample,
      safeExamples[0]?.detail || discovery.concept || discovery.title,
      2500
    ),
    realWorldApplication: safeNarrative(
      discovery.realWorldApplication,
      safeExamples[1]?.detail || discovery.whyItMatters || discovery.concept,
      2500
    ),
    didYouKnow: safeNarrative(discovery.didYouKnow, discovery.concept, 1200),
    whyItMatters: safeNarrative(discovery.whyItMatters, discovery.concept, 1800),
    epistemicNote: (discovery.epistemicNote || 'Verified knowledge entry.').slice(0, 600),
    questions: Array.isArray(discovery.questions) ? discovery.questions.slice(0, 5) : [],
    furtherExploration: Array.isArray(discovery.furtherExploration)
      ? discovery.furtherExploration.slice(0, 8)
      : [],
    references: Array.isArray(discovery.references) ? discovery.references.slice(0, 8) : [],
    authorUid: uid,
    sourceType: 'ai_generated',
    createdAt: serverTimestamp(),
  };
  if (safeExamples.length > 0) {
    payload.examples = safeExamples;
  }
  if (discovery.pronunciation) {
    payload.pronunciation = discovery.pronunciation.slice(0, 120);
  }
  if (discovery.etymology) {
    payload.etymology = discovery.etymology.slice(0, 400);
  }
  return payload;
}

export async function publishDiscoveryDoc(uid: string, discovery: Discovery): Promise<Discovery> {
  const id = sanitizeId(discovery.id);
  const path = `discoveries/${id}`;
  const payload = buildDiscoveryPayload(uid, discovery, id);
  try {
    await setDoc(doc(db, 'discoveries', id), payload);
    return { ...discovery, id, authorUid: uid, sourceType: 'ai_generated' };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function publishDailyDiscoveryDoc(
  uid: string,
  discovery: Discovery
): Promise<Discovery> {
  const id = sanitizeId(discovery.id);
  const payload = buildDiscoveryPayload(uid, discovery, id);
  try {
    // Check first so we don't trigger a redundant write/permission error if another user archived today
    const existing = await getDoc(doc(db, 'discoveries', id));
    if (existing.exists()) {
      return existing.data() as Discovery;
    }
    await setDoc(doc(db, 'discoveries', id), payload);
    return { ...discovery, id, authorUid: uid, sourceType: 'ai_generated' };
  } catch (error) {
    // Race condition: another user created today's immutable doc at the same instant
    const existing = await fetchDiscoveryById(id);
    if (existing) return existing;
    console.warn('Could not archive daily discovery to Firestore:', error);
    return discovery;
  }
}

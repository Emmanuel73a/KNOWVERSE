import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  GraduationCap,
  Layers,
  Loader2,
  LogIn,
  Settings as SettingsIcon,
  User as UserIcon,
} from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import type {
  BookmarkRecord,
  Discovery,
  FlashcardRecord,
  ProgressRecord,
  UserProfile,
} from '../types';

interface DashboardViewProps {
  profile: UserProfile;
  isAuthenticated: boolean;
  todayDiscovery: Discovery;
  allDiscoveries: Discovery[];
  bookmarks: BookmarkRecord[];
  progressMap: Record<string, ProgressRecord>;
  flashcards: FlashcardRecord[];
  completedCount: number;
  completedTodayCount: number;
  dailyGoalTarget: number;
  quizzesPassedCount: number;
  onOpenDiscovery: (discovery: Discovery) => void;
  onOpenLearning: (tab?: 'overview' | 'saved' | 'flashcards' | 'badges' | 'notes') => void;
  onOpenExplore: () => void;
  onOpenAccount: () => void;
  onOpenSettings: () => void;
  onSignIn: () => Promise<void>;
}

export function DashboardView({
  profile,
  isAuthenticated,
  todayDiscovery,
  allDiscoveries,
  bookmarks,
  progressMap,
  flashcards,
  completedCount,
  completedTodayCount,
  dailyGoalTarget,
  quizzesPassedCount,
  onOpenDiscovery,
  onOpenLearning,
  onOpenExplore,
  onOpenAccount,
  onOpenSettings,
  onSignIn,
}: DashboardViewProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSignInClick = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in with Google right now. Please try again.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <section className="rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#93C5FD] flex items-center justify-center mx-auto">
            <UserIcon className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#111827] dark:text-[#F0F2F5]">
            Sign in to view your dashboard
          </h1>
          <p className="text-sm leading-relaxed text-[#525B6B] dark:text-[#9BA3B0] max-w-md mx-auto">
            Track today’s goal, learning streak, quizzes passed, and saved concepts in one personal space synced across devices.
          </p>
          {authError && (
            <div
              role="alert"
              className="text-left p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-xs leading-relaxed text-[#991B1B] dark:text-[#FECACA]"
            >
              {authError}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSignInClick}
              disabled={signingIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
            <button
              type="button"
              onClick={onOpenExplore}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer whitespace-nowrap"
            >
              Keep exploring
            </button>
          </div>
        </section>
      </div>
    );
  }

  const firstName = profile.displayName.split(' ')[0] || 'Scholar';
  const savedDiscoveries = bookmarks
    .slice(0, 3)
    .map((bm) => allDiscoveries.find((d) => d.id === bm.discoveryId))
    .filter((d): d is Discovery => Boolean(d));
  const todayCompleted = Boolean(progressMap[todayDiscovery.id]?.completed);
  const dueFlashcardsCount = flashcards.filter((c) => !c.mastered).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-1.5">
            Personal Dashboard
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] dark:text-[#F0F2F5]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] mt-1.5">
            Your daily learning progress, streak, quizzes, and reading list at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAccount}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer whitespace-nowrap"
          >
            Account
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer whitespace-nowrap"
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            Settings
          </button>
        </div>
      </header>

      {/* Learning Rhythm Strip (moved from Home page for signed-in accounts) */}
      <section className="grid grid-cols-2 md:grid-cols-4 border-y border-[#E4E7EC] dark:border-[#262D38] py-7 gap-6">
        <button
          type="button"
          onClick={() => onOpenLearning('overview')}
          className="text-left group cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Today’s goal</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
            {completedTodayCount} / {dailyGoalTarget}
          </p>
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1">
            {completedTodayCount >= dailyGoalTarget
              ? 'Goal complete for today'
              : `${dailyGoalTarget - completedTodayCount} more to hit your goal`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLearning('overview')}
          className="text-left group cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Learning streak</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
            {profile.streakCount} {profile.streakCount === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1">
            {profile.streakCount > 0 ? 'Keep the rhythm going' : 'Start day 1 today'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLearning('overview')}
          className="text-left group cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Quizzes passed</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
            {quizzesPassedCount}
          </p>
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1">
            {completedCount} total read
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLearning('saved')}
          className="text-left group cursor-pointer"
        >
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1">Saved concepts</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
            {bookmarks.length}
          </p>
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-1">
            Open reading list →
          </p>
        </button>
      </section>

      {/* Today's Discovery Focus + Quick Shortcuts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2.5">
            <p className="text-xs font-mono text-[#1E3A8A] dark:text-[#93C5FD]">
              {todayCompleted ? 'Completed Today' : 'Today’s Discovery'} ·{' '}
              {CATEGORY_MAP[todayDiscovery.categoryId].shortName} · {todayDiscovery.readTimeMinutes}{' '}
              min read
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#111827] dark:text-[#F0F2F5]">
              {todayDiscovery.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#424B5A] dark:text-[#C5CCD6] max-w-[58ch]">
              {todayDiscovery.concept}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenDiscovery(todayDiscovery)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer whitespace-nowrap"
            >
              {todayCompleted ? 'Review discovery' : 'Read today’s discovery'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenExplore}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              Explore topics
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-6 sm:p-7 space-y-3">
          <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] mb-3">
            Study Shortcuts
          </h2>
          <button
            type="button"
            onClick={() => onOpenLearning('overview')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[#E4E7EC] dark:border-[#262D38] hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#111827] dark:text-[#F0F2F5]">
              <GraduationCap className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD]" />
              Progress & badges
            </span>
            <ArrowRight className="w-4 h-4 text-[#525B6B] dark:text-[#9BA3B0]" />
          </button>
          <button
            type="button"
            onClick={() => onOpenLearning('flashcards')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[#E4E7EC] dark:border-[#262D38] hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#111827] dark:text-[#F0F2F5]">
              <Layers className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" />
              Flashcards deck
            </span>
            <span className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
              {dueFlashcardsCount} to review
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenLearning('saved')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[#E4E7EC] dark:border-[#262D38] hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#111827] dark:text-[#F0F2F5]">
              <Bookmark className="w-4 h-4 text-[#8C5E14] dark:text-[#FBBF24]" />
              Saved reading list
            </span>
            <span className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
              {bookmarks.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenLearning('notes')}
            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[#E4E7EC] dark:border-[#262D38] hover:bg-[#F8F9FB] dark:hover:bg-[#1C222B] text-left transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#111827] dark:text-[#F0F2F5]">
              <BookOpen className="w-4 h-4 text-[#4338CA] dark:text-[#A5B4FC]" />
              Study notes
            </span>
            <ArrowRight className="w-4 h-4 text-[#525B6B] dark:text-[#9BA3B0]" />
          </button>
        </section>
      </div>

      {/* Saved Reading List Preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-serif text-2xl font-medium text-[#111827] dark:text-[#F0F2F5]">
            Your Reading List
          </h2>
          <button
            type="button"
            onClick={() => onOpenLearning('saved')}
            className="text-sm font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:underline cursor-pointer whitespace-nowrap"
          >
            View all saved →
          </button>
        </div>

        {savedDiscoveries.length === 0 ? (
          <div className="rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-8 text-center space-y-3">
            <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0]">
              You haven’t saved any discoveries yet. Bookmark concepts while reading to revisit them here.
            </p>
            <button
              type="button"
              onClick={onOpenExplore}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer"
            >
              Browse discoveries
            </button>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {savedDiscoveries.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onOpenDiscovery(d)}
                className="text-left rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] hover:border-[#98A2B3] dark:hover:border-[#4A5568] p-5 space-y-2 transition-colors cursor-pointer"
              >
                <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0]">
                  {CATEGORY_MAP[d.categoryId].shortName} · {d.readTimeMinutes} min read
                </p>
                <h3 className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5]">
                  {d.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#525B6B] dark:text-[#9BA3B0] line-clamp-2">
                  {d.concept}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

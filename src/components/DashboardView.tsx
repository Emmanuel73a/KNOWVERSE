import { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  Loader2,
  LogIn,
  Settings as SettingsIcon,
  User as UserIcon,
} from 'lucide-react';
import { CATEGORY_MAP, DIFFICULTY_LABELS } from '../data/categories';
import type {
  BookmarkRecord,
  Discovery,
  FlashcardRecord,
  ProgressRecord,
  UserProfile,
} from '../types';
import { ScrollReveal, StaggerGrid, StaggerItem } from './MotionPrimitives';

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
        <section className="rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] p-8 sm:p-10 text-center space-y-5 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-[#DDE9DF] dark:bg-[#1E3129] text-[#174C3C] dark:text-[#7FD1AE] flex items-center justify-center mx-auto">
            <UserIcon className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
            Sign in to view your dashboard
          </h1>
          <p className="text-sm leading-relaxed text-[#4E5D57] dark:text-[#9EB0A8] max-w-md mx-auto">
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
              className="kv-btn-primary group inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4 kv-arrow-right" />
              )}
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
            <button
              type="button"
              onClick={onOpenExplore}
              className="kv-btn-secondary px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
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
  const recommendedDiscoveries = allDiscoveries
    .filter(
      (d) =>
        d.id !== todayDiscovery.id &&
        !progressMap[d.id]?.completed &&
        !bookmarks.some((bm) => bm.discoveryId === d.id)
    )
    .slice(0, 3);
  const showcaseList = savedDiscoveries.length > 0 ? savedDiscoveries : recommendedDiscoveries;
  const isShowingSaved = savedDiscoveries.length > 0;
  const todayCompleted = Boolean(progressMap[todayDiscovery.id]?.completed);
  const dueFlashcardsCount = flashcards.filter((c) => !c.mastered).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1.5">
            Personal Dashboard
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] mt-1.5">
            Your daily learning progress, streak, quizzes, and reading list at a glance.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenAccount}
            className="kv-btn-secondary px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            Account
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="kv-btn-secondary group inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <SettingsIcon className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-45" />
            Settings
          </button>
        </div>
      </header>

      {/* Learning Rhythm Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 border-y border-[#DCE2DC] dark:border-[#24342D] py-7 gap-6">
        <button
          type="button"
          onClick={() => onOpenLearning('overview')}
          className="text-left group cursor-pointer rounded-lg p-2 -m-2 hover:bg-[#DDE9DF]/45 dark:hover:bg-[#192822] transition-colors duration-200"
        >
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1">Today’s goal</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] tabular-nums group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
            {completedTodayCount} / {dailyGoalTarget}
          </p>
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-1">
            {completedTodayCount >= dailyGoalTarget
              ? 'Goal complete for today'
              : `${dailyGoalTarget - completedTodayCount} more to hit your goal`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLearning('overview')}
          className="text-left group cursor-pointer rounded-lg p-2 -m-2 hover:bg-[#DDE9DF]/45 dark:hover:bg-[#192822] transition-colors duration-200"
        >
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1 inline-flex items-center gap-1.5">
            Learning streak
            <Flame className="w-3.5 h-3.5 kv-streak-icon text-[#D49724] dark:text-[#E9B949]" />
          </p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] tabular-nums group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
            {profile.streakCount} {profile.streakCount === 1 ? 'day' : 'days'}
          </p>
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-1">
            {profile.streakCount > 0 ? 'Keep the rhythm going' : 'Start day 1 today'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLearning('overview')}
          className="text-left group cursor-pointer rounded-lg p-2 -m-2 hover:bg-[#DDE9DF]/45 dark:hover:bg-[#192822] transition-colors duration-200"
        >
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1">Quizzes passed</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] tabular-nums group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
            {quizzesPassedCount}
          </p>
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-1">
            {completedCount} total read
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenLearning('saved')}
          className="text-left group cursor-pointer rounded-lg p-2 -m-2 hover:bg-[#DDE9DF]/45 dark:hover:bg-[#192822] transition-colors duration-200"
        >
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1">Saved concepts</p>
          <p className="font-serif text-2xl sm:text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] tabular-nums group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
            {bookmarks.length}
          </p>
          <p className="text-xs text-[#174C3C] dark:text-[#7FD1AE] mt-1 inline-flex items-center gap-1">
            Open reading list
            <ArrowRight className="w-3 h-3 kv-arrow-right" />
          </p>
        </button>
      </section>

      {/* Today's Discovery Focus + Quick Shortcuts */}
      <ScrollReveal>
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="kv-discovery-card group lg:col-span-7 rounded-xl border p-6 sm:p-7 flex flex-col justify-between gap-6">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#174C3C] via-[#1F634E] to-[#E9B949] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"
            />
            <div className="space-y-2.5">
              <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE]">
                {todayCompleted ? 'Completed Today' : 'Concept of the Day'} ·{' '}
                {CATEGORY_MAP[todayDiscovery.categoryId].shortName} · {todayDiscovery.readTimeMinutes}{' '}
                min read
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                {todayDiscovery.title}
              </h2>
              <p className="text-sm leading-relaxed text-[#3F4E48] dark:text-[#C4D3CB] max-w-[58ch]">
                {todayDiscovery.concept}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenDiscovery(todayDiscovery)}
                className="kv-btn-primary group/btn inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                {todayCompleted ? 'Review discovery' : 'Read today’s discovery'}
                <ArrowRight className="w-4 h-4 kv-arrow-right" />
              </button>
              <button
                type="button"
                onClick={onOpenExplore}
                className="kv-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-4 h-4" />
                Explore topics
              </button>
            </div>
          </section>

          <section className="lg:col-span-5 rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] p-6 sm:p-7 space-y-3">
            <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] mb-3">
              Study Shortcuts
            </h2>
            {[
              {
                label: 'Progress & badges',
                icon: GraduationCap,
                iconClass: 'text-[#174C3C] dark:text-[#7FD1AE]',
                onClick: () => onOpenLearning('overview'),
                trailing: <ArrowRight className="w-4 h-4 kv-arrow-right text-[#4E5D57] dark:text-[#9EB0A8]" />,
              },
              {
                label: 'Flashcards deck',
                icon: Layers,
                iconClass: 'text-[#1E6B63] dark:text-[#7DD3C8]',
                onClick: () => onOpenLearning('flashcards'),
                trailing: (
                  <span className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
                    {dueFlashcardsCount} to review
                  </span>
                ),
              },
              {
                label: 'Saved reading list',
                icon: Bookmark,
                iconClass: 'text-[#B68523] dark:text-[#E9B949]',
                onClick: () => onOpenLearning('saved'),
                trailing: (
                  <span className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
                    {bookmarks.length}
                  </span>
                ),
              },
              {
                label: 'Study notes',
                icon: BookOpen,
                iconClass: 'text-[#2F6F58] dark:text-[#96DABF]',
                onClick: () => onOpenLearning('notes'),
                trailing: <ArrowRight className="w-4 h-4 kv-arrow-right text-[#4E5D57] dark:text-[#9EB0A8]" />,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="group w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-[#DCE2DC] dark:border-[#24342D] hover:border-[#174C3C] dark:hover:border-[#6CC39F] hover:bg-[#F0F6F1] dark:hover:bg-[#1B2A24] text-left transition-all duration-200 hover:translate-x-0.5 active:scale-[0.99] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5 text-sm font-medium text-[#14201C] dark:text-[#EEF3F0]">
                    <Icon className={`w-4 h-4 kv-nav-icon ${item.iconClass}`} />
                    {item.label}
                  </span>
                  {item.trailing}
                </button>
              );
            })}
          </section>
        </div>
      </ScrollReveal>

      {/* Saved Reading List or Recommended Topics */}
      <ScrollReveal delay={0.05}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-serif text-2xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
              {isShowingSaved ? 'Your Reading List' : 'Recommended Topics'}
            </h2>
            <button
              type="button"
              onClick={() => (isShowingSaved ? onOpenLearning('saved') : onOpenExplore())}
              className="group inline-flex items-center gap-1 text-sm font-medium text-[#174C3C] dark:text-[#7FD1AE] hover:text-[#1F634E] dark:hover:text-[#E9B949] transition-colors cursor-pointer whitespace-nowrap"
            >
              {isShowingSaved ? 'View all saved' : 'Explore all topics'}
              <ArrowRight className="w-4 h-4 kv-arrow-right" />
            </button>
          </div>

          <StaggerGrid gridKey={isShowingSaved ? 'dash-saved' : 'dash-rec'} className="grid gap-5 md:grid-cols-3">
            {showcaseList.map((d) => (
              <StaggerItem key={d.id}>
                <button
                  type="button"
                  onClick={() => onOpenDiscovery(d)}
                  className="kv-discovery-card group w-full h-full text-left rounded-xl border p-5 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-2">
                    <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8]">
                      <span className="text-[#174C3C] dark:text-[#7FD1AE] font-medium">
                        {CATEGORY_MAP[d.categoryId].shortName}
                      </span>{' '}
                      · {d.readTimeMinutes} min · {DIFFICULTY_LABELS[d.difficulty]}
                    </p>
                    <h3 className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                      {d.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#4E5D57] dark:text-[#A9BCB3] line-clamp-2">
                      {d.concept}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#174C3C] dark:text-[#E9B949] pt-2 border-t border-[#E6EBE6] dark:border-[#21312A]">
                    Discover More
                    <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
                  </span>
                </button>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      </ScrollReveal>
    </div>
  );
}

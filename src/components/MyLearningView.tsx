import { useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { BADGE_DEFINITIONS, type BadgeStats } from '../data/badges';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import type {
  BookmarkRecord,
  Discovery,
  FlashcardRecord,
  ProgressRecord,
} from '../types';
import { DiscoveryCard } from './DiscoveryCard';
import { FlashcardsDeck } from './FlashcardsDeck';

interface MyLearningViewProps {
  initialTab?: 'overview' | 'saved' | 'flashcards' | 'badges' | 'notes';
  allDiscoveries: Discovery[];
  bookmarks: BookmarkRecord[];
  progressMap: Record<string, ProgressRecord>;
  flashcards: FlashcardRecord[];
  streakCount: number;
  longestStreak: number;
  onOpenDiscovery: (discovery: Discovery) => void;
  onToggleSave: (discovery: Discovery) => void;
  onToggleFlashcardMastered: (card: FlashcardRecord) => void;
  onExploreLibrary: () => void;
}

export function MyLearningView({
  initialTab = 'overview',
  allDiscoveries,
  bookmarks,
  progressMap,
  flashcards,
  streakCount,
  longestStreak,
  onOpenDiscovery,
  onToggleSave,
  onToggleFlashcardMastered,
  onExploreLibrary,
}: MyLearningViewProps) {
  const [tab, setTab] = useState<'overview' | 'saved' | 'flashcards' | 'badges' | 'notes'>(
    initialTab
  );

  const progressList = Object.values(progressMap);
  const completedList = progressList.filter((p) => p.completed);
  const linguisticsCompleted = completedList.filter((p) => p.categoryId === 'linguistics').length;
  const quizzesPassed = progressList.filter((p) => p.quizPassed).length;
  const categoriesExplored = new Set(completedList.map((p) => p.categoryId));
  const notesList = progressList.filter((p) => p.note.trim().length > 0);

  const badgeStats: BadgeStats = {
    totalCompleted: completedList.length,
    linguisticsCompleted,
    totalQuizzesPassed: quizzesPassed,
    totalSaved: bookmarks.length,
    streakCount,
    longestStreak,
    categoriesExploredCount: categoriesExplored.size,
  };

  const savedDiscoveries = bookmarks
    .map((b) => allDiscoveries.find((d) => d.id === b.discoveryId))
    .filter((d): d is Discovery => Boolean(d));

  const tabs: { id: typeof tab; label: string }[] = [
    { id: 'overview', label: 'Progress' },
    { id: 'saved', label: `Saved (${bookmarks.length})` },
    { id: 'flashcards', label: `Flashcards (${flashcards.length})` },
    { id: 'badges', label: 'Badges' },
    { id: 'notes', label: `Notes (${notesList.length})` },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14 space-y-10">
      <header className="space-y-2 border-b border-[#E4E7EC] dark:border-[#262D38] pb-8">
        <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0]">
          Personal Study Record
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] dark:text-[#F0F2F5]">
          My Learning
        </h1>
        <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] max-w-2xl">
          Track your reading consistency, revisit bookmarked concepts, review flashcards, and cultivate depth across disciplines.
        </p>

        {/* Sub-navigation segmented control */}
        <div className="pt-6 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-[#111827] dark:bg-[#F0F2F5] text-white dark:text-[#111827]'
                  : 'bg-[#EEF1F5] dark:bg-[#1C222B] text-[#424B5A] dark:text-[#C5CCD6] hover:bg-[#E4E7EC] dark:hover:bg-[#262E3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Progress KPI Row */}
      {tab === 'overview' && (
        <div className="space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Current streak', value: `${streakCount} ${streakCount === 1 ? 'day' : 'days'}` },
              { label: 'Discoveries read', value: String(completedList.length) },
              { label: 'Quizzes passed', value: String(quizzesPassed) },
              { label: 'Categories explored', value: `${categoriesExplored.size} / 7` },
            ].map((stat) => (
              <div
                key={stat.label}
                className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6"
              >
                <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-2">{stat.label}</p>
                <p className="font-serif text-3xl font-medium text-[#111827] dark:text-[#F0F2F5] tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Discipline Coverage */}
          <section className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 sm:p-8">
            <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] mb-6">
              Discipline Coverage
            </h2>
            <div className="space-y-4">
              {CATEGORIES.map((cat) => {
                const totalInCat = allDiscoveries.filter((d) => d.categoryId === cat.id).length;
                const readInCat = completedList.filter((p) => p.categoryId === cat.id).length;
                const pct = totalInCat > 0 ? Math.min(100, Math.round((readInCat / totalInCat) * 100)) : 0;

                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#111827] dark:text-[#F0F2F5] font-medium">
                        {cat.letter}. {cat.name}
                      </span>
                      <span className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
                        {readInCat} / {totalInCat}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#ECEFF3] dark:bg-[#232A35] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: cat.accentHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Completed History */}
          <section>
            <h2 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] mb-4">
              Reading History
            </h2>
            {completedList.length === 0 ? (
              <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] py-6">
                No completed discoveries yet. Open today’s featured concept and mark it complete to begin your record.
              </p>
            ) : (
              <div className="divide-y divide-[#E4E7EC] dark:divide-[#262D38] border-y border-[#E4E7EC] dark:border-[#262D38]">
                {completedList.map((item) => {
                  const full = allDiscoveries.find((d) => d.id === item.discoveryId);
                  return (
                    <div
                      key={item.discoveryId}
                      className="py-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => full && onOpenDiscovery(full)}
                          className="font-serif text-lg text-[#111827] dark:text-[#F0F2F5] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                        <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mt-0.5 tabular-nums">
                          {CATEGORY_MAP[item.categoryId]?.shortName}
                          {item.completedDate ? ` · ${item.completedDate}` : ''}
                          {item.quizAttempts > 0 ? ` · Best quiz: ${item.quizBestScore}%` : ''}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4]">
                        <CheckCircle2 className="w-4 h-4" />
                        Completed
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Saved Discoveries */}
      {tab === 'saved' && (
        <div>
          {savedDiscoveries.length === 0 ? (
            <div className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-10 text-center">
              <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] mb-2">
                Your saved collection is empty
              </h3>
              <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] max-w-md mx-auto mb-6">
                Bookmark intriguing concepts while reading so you can revisit them anytime.
              </p>
              <button
                type="button"
                onClick={onExploreLibrary}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                Explore discoveries
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {savedDiscoveries.map((d) => (
                <DiscoveryCard
                  key={d.id}
                  discovery={d}
                  isSaved={true}
                  isCompleted={Boolean(progressMap[d.id]?.completed)}
                  onOpen={onOpenDiscovery}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Flashcards */}
      {tab === 'flashcards' && (
        <FlashcardsDeck
          cards={flashcards}
          onToggleMastered={onToggleFlashcardMastered}
          onExploreLibrary={onExploreLibrary}
        />
      )}

      {/* Achievement Badges */}
      {tab === 'badges' && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const earned = badge.isEarned(badgeStats);
            const prog = badge.progress(badgeStats);
            const pct = Math.round((prog.current / prog.target) * 100);
            return (
              <div
                key={badge.id}
                className={`border rounded-xl p-6 transition-colors ${
                  earned
                    ? 'border-[#1E3A8A]/40 dark:border-[#60A5FA]/40 bg-[#F4F7FC] dark:bg-[#141D2B]'
                    : 'border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <Award
                    className={`w-6 h-6 shrink-0 ${
                      earned
                        ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                        : 'text-[#98A2B3] dark:text-[#4B5563]'
                    }`}
                  />
                  <span className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
                    {earned ? 'Earned' : `${prog.current}/${prog.target}`}
                  </span>
                </div>
                <h3 className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5] mb-1.5">
                  {badge.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#525B6B] dark:text-[#9BA3B0] mb-4">
                  {badge.description}
                </p>
                <div className="h-1.5 rounded-full bg-[#E4E7EC] dark:bg-[#262D38] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1E3A8A] dark:bg-[#60A5FA] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Personal Notes */}
      {tab === 'notes' && (
        <div className="space-y-4">
          {notesList.length === 0 ? (
            <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] py-6">
              You have not written any study notes yet. Open any discovery to jot down reflections or personal examples.
            </p>
          ) : (
            notesList.map((item) => {
              const full = allDiscoveries.find((d) => d.id === item.discoveryId);
              return (
                <article
                  key={item.discoveryId}
                  className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6"
                >
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <button
                      type="button"
                      onClick={() => full && onOpenDiscovery(full)}
                      className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <span className="text-xs text-[#525B6B] dark:text-[#9BA3B0]">
                      {CATEGORY_MAP[item.categoryId]?.shortName}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#424B5A] dark:text-[#C5CCD6] whitespace-pre-line">
                    {item.note}
                  </p>
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

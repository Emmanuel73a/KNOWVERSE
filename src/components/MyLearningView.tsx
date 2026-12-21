import { useState } from 'react';
import { Award, CheckCircle2, Flame } from 'lucide-react';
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
import { StaggerGrid, StaggerItem } from './MotionPrimitives';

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
      <header className="space-y-2 border-b border-[#DCE2DC] dark:border-[#24342D] pb-8">
        <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE]">
          Personal Study Record
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
          My Learning
        </h1>
        <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] max-w-2xl">
          Track your reading consistency, revisit bookmarked concepts, review flashcards, and cultivate depth across disciplines.
        </p>

        {/* Sub-navigation segmented control */}
        <div className="pt-6 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                tab === t.id
                  ? 'bg-[#174C3C] dark:bg-[#E9B949] text-white dark:text-[#14201C] shadow-sm'
                  : 'bg-[#DDE9DF]/65 dark:bg-[#192822] text-[#3F4E48] dark:text-[#C4D3CB] hover:bg-[#DDE9DF] dark:hover:bg-[#21352D]'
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
          <StaggerGrid gridKey="learn-kpi" className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[
              { label: 'Current streak', value: `${streakCount} ${streakCount === 1 ? 'day' : 'days'}`, isStreak: true },
              { label: 'Discoveries read', value: String(completedList.length), isStreak: false },
              { label: 'Quizzes passed', value: String(quizzesPassed), isStreak: false },
              { label: 'Categories explored', value: `${categoriesExplored.size} / 7`, isStreak: false },
            ].map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="kv-discovery-card group border rounded-xl p-6 h-full">
                  <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-2 inline-flex items-center gap-1.5">
                    {stat.label}
                    {stat.isStreak && (
                      <Flame className="w-3.5 h-3.5 kv-streak-icon text-[#D49724] dark:text-[#E9B949]" />
                    )}
                  </p>
                  <p className="font-serif text-3xl font-medium text-[#14201C] dark:text-[#EEF3F0] tabular-nums group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                    {stat.value}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>

          {/* Discipline Coverage */}
          <section className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-6 sm:p-8">
            <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] mb-6">
              Discipline Coverage
            </h2>
            <div className="space-y-4">
              {CATEGORIES.map((cat) => {
                const totalInCat = allDiscoveries.filter((d) => d.categoryId === cat.id).length;
                const readInCat = completedList.filter((p) => p.categoryId === cat.id).length;
                const pct = totalInCat > 0 ? Math.min(100, Math.round((readInCat / totalInCat) * 100)) : 0;

                return (
                  <div key={cat.id} className="space-y-1.5 group">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#14201C] dark:text-[#EEF3F0] font-medium group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                        {cat.letter}. {cat.name}
                      </span>
                      <span className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
                        {readInCat} / {totalInCat}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#DDE9DF]/65 dark:bg-[#1E3129] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500 ease-out"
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
            <h2 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] mb-4">
              Reading History
            </h2>
            {completedList.length === 0 ? (
              <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] py-6">
                No completed discoveries yet. Open today’s featured concept and mark it complete to begin your record.
              </p>
            ) : (
              <div className="divide-y divide-[#DCE2DC] dark:divide-[#24342D] border-y border-[#DCE2DC] dark:border-[#24342D]">
                {completedList.map((item) => {
                  const full = allDiscoveries.find((d) => d.id === item.discoveryId);
                  return (
                    <div
                      key={item.discoveryId}
                      className="py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#DDE9DF]/25 dark:hover:bg-[#192822]/60 px-2 -mx-2 rounded-lg transition-colors"
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => full && onOpenDiscovery(full)}
                          className="font-serif text-lg text-[#14201C] dark:text-[#EEF3F0] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer"
                        >
                          {item.title}
                        </button>
                        <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mt-0.5 tabular-nums">
                          {CATEGORY_MAP[item.categoryId]?.shortName}
                          {item.completedDate ? ` · ${item.completedDate}` : ''}
                          {item.quizAttempts > 0 ? ` · Best quiz: ${item.quizBestScore}%` : ''}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#174C3C] dark:text-[#7FD1AE]">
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
            <div className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-10 text-center">
              <h3 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] mb-2">
                Your saved collection is empty
              </h3>
              <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] max-w-md mx-auto mb-6">
                Bookmark intriguing concepts while reading so you can revisit them anytime.
              </p>
              <button
                type="button"
                onClick={onExploreLibrary}
                className="kv-btn-primary px-4 py-2 text-sm font-medium rounded-lg cursor-pointer"
              >
                Explore discoveries
              </button>
            </div>
          ) : (
            <StaggerGrid gridKey="learn-saved" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {savedDiscoveries.map((d) => (
                <StaggerItem key={d.id} className="h-full">
                  <DiscoveryCard
                    discovery={d}
                    isSaved={true}
                    isCompleted={Boolean(progressMap[d.id]?.completed)}
                    onOpen={onOpenDiscovery}
                    onToggleSave={onToggleSave}
                  />
                </StaggerItem>
              ))}
            </StaggerGrid>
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
        <StaggerGrid gridKey="learn-badges" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const earned = badge.isEarned(badgeStats);
            const prog = badge.progress(badgeStats);
            const pct = Math.round((prog.current / prog.target) * 100);
            return (
              <StaggerItem key={badge.id}>
                <div
                  className={`kv-discovery-card group border rounded-xl p-6 h-full ${
                    earned
                      ? 'border-[#174C3C]/45 dark:border-[#E9B949]/45 bg-[#EEF5EF] dark:bg-[#192B24]'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <Award
                      className={`w-6 h-6 shrink-0 transition-transform duration-300 group-hover:scale-110 ${
                        earned
                          ? 'text-[#174C3C] dark:text-[#E9B949]'
                          : 'text-[#8C9B94] dark:text-[#4F635A]'
                      }`}
                    />
                    <span className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
                      {earned ? 'Earned' : `${prog.current}/${prog.target}`}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] mb-1.5">
                    {badge.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#4E5D57] dark:text-[#9EB0A8] mb-4">
                    {badge.description}
                  </p>
                  <div className="h-1.5 rounded-full bg-[#DCE2DC] dark:bg-[#24342D] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#174C3C] dark:bg-[#E9B949] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}

      {/* Personal Notes */}
      {tab === 'notes' && (
        <div className="space-y-4">
          {notesList.length === 0 ? (
            <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] py-6">
              You have not written any study notes yet. Open any discovery to jot down reflections or personal examples.
            </p>
          ) : (
            notesList.map((item) => {
              const full = allDiscoveries.find((d) => d.id === item.discoveryId);
              return (
                <article
                  key={item.discoveryId}
                  className="kv-discovery-card group border rounded-xl p-6"
                >
                  <div className="flex items-baseline justify-between gap-4 mb-2">
                    <button
                      type="button"
                      onClick={() => full && onOpenDiscovery(full)}
                      className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <span className="text-xs text-[#4E5D57] dark:text-[#9EB0A8]">
                      {CATEGORY_MAP[item.categoryId]?.shortName}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#3F4E48] dark:text-[#C4D3CB] whitespace-pre-line">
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

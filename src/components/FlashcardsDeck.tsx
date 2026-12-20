import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, CheckCircle2 } from 'lucide-react';
import { CATEGORY_MAP } from '../data/categories';
import type { FlashcardRecord } from '../types';

interface FlashcardsDeckProps {
  cards: FlashcardRecord[];
  onToggleMastered: (card: FlashcardRecord) => void;
  onExploreLibrary: () => void;
}

export function FlashcardsDeck({
  cards,
  onToggleMastered,
  onExploreLibrary,
}: FlashcardsDeckProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) {
    return (
      <div className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-10 text-center">
        <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] mb-2">
          No flashcards yet
        </h3>
        <p className="text-sm text-[#525B6B] dark:text-[#9BA3B0] max-w-md mx-auto mb-6">
          Open any discovery essay and click “Add Flashcard” to build your personal spaced-review deck.
        </p>
        <button
          type="button"
          onClick={onExploreLibrary}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer"
        >
          Browse discoveries
        </button>
      </div>
    );
  }

  const safeIndex = Math.min(index, cards.length - 1);
  const card = cards[safeIndex];
  const category = CATEGORY_MAP[card.categoryId];

  const handlePrev = () => {
    setFlipped(false);
    setIndex((i) => (i - 1 + cards.length) % cards.length);
  };

  const handleNext = () => {
    setFlipped(false);
    setIndex((i) => (i + 1) % cards.length);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between text-xs text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
        <span>
          Card {safeIndex + 1} of {cards.length}
        </span>
        <span>
          {cards.filter((c) => c.mastered).length} mastered
        </span>
      </div>

      <div className="flashcard-stage h-[290px] sm:h-[310px]">
        <div
          onClick={() => setFlipped((f) => !f)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          aria-label="Flip flashcard"
          className={`flashcard-inner relative w-full h-full cursor-pointer ${
            flipped ? 'flashcard-flipped' : ''
          }`}
        >
          {/* Front Face */}
          <div className="flashcard-face absolute inset-0 rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-8 flex flex-col justify-between">
            <p className="text-xs font-mono text-[#1E3A8A] dark:text-[#93C5FD]">
              {category.shortName} · Concept
            </p>
            <p className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] dark:text-[#F0F2F5] text-center leading-tight">
              {card.front}
            </p>
            <p className="text-xs text-center text-[#525B6B] dark:text-[#9BA3B0] inline-flex items-center justify-center gap-1.5">
              <RotateCw className="w-3.5 h-3.5" />
              Click to reveal definition
            </p>
          </div>

          {/* Back Face */}
          <div className="flashcard-face flashcard-back absolute inset-0 rounded-xl border border-[#1E3A8A]/30 dark:border-[#60A5FA]/30 bg-[#F2F5FA] dark:bg-[#131A26] p-8 flex flex-col justify-between">
            <p className="text-xs font-mono text-[#1E3A8A] dark:text-[#93C5FD]">
              {card.front} · Definition
            </p>
            <p className="text-base sm:text-lg leading-relaxed text-[#111827] dark:text-[#F0F2F5] text-center overflow-y-auto">
              {card.back}
            </p>
            <p className="text-xs text-center text-[#525B6B] dark:text-[#9BA3B0]">
              Reviewed {card.reviewCount} {card.reviewCount === 1 ? 'time' : 'times'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleMastered(card)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
            card.mastered
              ? 'bg-[#0F766E] text-white'
              : 'border border-[#0F766E] dark:border-[#2DD4BF] text-[#0F766E] dark:text-[#5EEAD4] hover:bg-[#F0FDFA] dark:hover:bg-[#102A27]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {card.mastered ? 'Mastered' : 'Mark mastered'}
        </button>
      </div>
    </div>
  );
}

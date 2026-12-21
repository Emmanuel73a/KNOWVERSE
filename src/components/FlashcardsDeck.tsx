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
      <div className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-10 text-center">
        <h3 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] mb-2">
          No flashcards yet
        </h3>
        <p className="text-sm text-[#4E5D57] dark:text-[#9EB0A8] max-w-md mx-auto mb-6">
          Open any discovery essay and click “Add Flashcard” to build your personal spaced-review deck.
        </p>
        <button
          type="button"
          onClick={onExploreLibrary}
          className="kv-btn-primary px-4 py-2 text-sm font-medium rounded-lg cursor-pointer"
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
      <div className="flex items-center justify-between text-xs text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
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
          className={`flashcard-inner group relative w-full h-full cursor-pointer ${
            flipped ? 'flashcard-flipped' : ''
          }`}
        >
          {/* Front Face */}
          <div className="flashcard-face absolute inset-0 rounded-xl border border-[#DCE2DC] dark:border-[#24342D] group-hover:border-[#174C3C] dark:group-hover:border-[#6CC39F] bg-white dark:bg-[#141F1B] p-8 flex flex-col justify-between transition-all duration-300 group-hover:shadow-[var(--kv-card-shadow-hover)]">
            <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE]">
              {category.shortName} · Concept
            </p>
            <p className="font-serif text-3xl sm:text-4xl font-medium text-[#14201C] dark:text-[#EEF3F0] text-center leading-tight">
              {card.front}
            </p>
            <p className="text-xs text-center text-[#4E5D57] dark:text-[#9EB0A8] inline-flex items-center justify-center gap-1.5">
              <RotateCw className="w-3.5 h-3.5 transition-transform duration-300 group-hover:rotate-90" />
              Click to reveal definition
            </p>
          </div>

          {/* Back Face */}
          <div className="flashcard-face flashcard-back absolute inset-0 rounded-xl border border-[#174C3C]/35 dark:border-[#E9B949]/35 bg-[#EEF5EF] dark:bg-[#192B24] p-8 flex flex-col justify-between shadow-lg">
            <p className="text-xs font-mono text-[#174C3C] dark:text-[#E9B949]">
              {card.front} · Definition
            </p>
            <p className="text-base sm:text-lg leading-relaxed text-[#14201C] dark:text-[#EEF3F0] text-center overflow-y-auto">
              {card.back}
            </p>
            <p className="text-xs text-center text-[#4E5D57] dark:text-[#9EB0A8]">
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
            className="kv-btn-secondary group inline-flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 kv-arrow-left" />
            Previous
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="kv-btn-secondary group inline-flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4 kv-arrow-right" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleMastered(card)}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 active:scale-95 cursor-pointer ${
            card.mastered
              ? 'bg-[#174C3C] text-white shadow-sm'
              : 'border border-[#174C3C] dark:border-[#6CC39F] text-[#174C3C] dark:text-[#7FD1AE] hover:bg-[#DDE9DF]/70 dark:hover:bg-[#192B24]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {card.mastered ? 'Mastered' : 'Mark mastered'}
        </button>
      </div>
    </div>
  );
}

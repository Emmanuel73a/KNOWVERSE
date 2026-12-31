import { useEffect, useState } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Clock } from 'lucide-react';
import { CATEGORY_MAP, DIFFICULTY_LABELS } from '../data/categories';
import { resolveDiscoveryImage } from '../data/conceptImages';
import type { Discovery } from '../types';
import { CategoryVisual } from './CategoryVisual';

interface DiscoveryCardProps {
  discovery: Discovery;
  isSaved: boolean;
  isCompleted: boolean;
  onOpen: (discovery: Discovery) => void;
  onToggleSave: (discovery: Discovery) => void;
  compact?: boolean;
  showImage?: boolean;
}

export function DiscoveryCard({
  discovery,
  isSaved,
  isCompleted,
  onOpen,
  onToggleSave,
  compact = false,
  showImage,
}: DiscoveryCardProps) {
  const category = CATEGORY_MAP[discovery.categoryId];
  const [popKey, setPopKey] = useState(0);
  const shouldShowImage = showImage ?? !compact;
  const resolvedImage = resolveDiscoveryImage(discovery, discovery.publishedDate);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedImage.src]);

  const handleBookmarkClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setPopKey((k) => k + 1);
    onToggleSave(discovery);
  };

  return (
    <article
      className="kv-discovery-card group flex flex-col justify-between h-full border rounded-xl p-6"
    >
      {/* Subtle forest-to-gold hairline indicator sweeping on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 z-20 h-[2px] bg-gradient-to-r from-[#174C3C] via-[#1F634E] to-[#E9B949] origin-left scale-x-0 group-hover:scale-x-100 group-focus-within:scale-x-100 transition-transform duration-300 ease-out"
      />

      <div className="relative z-10">
        {shouldShowImage && (
          <button
            type="button"
            onClick={() => onOpen(discovery)}
            aria-label={`Open ${discovery.title}`}
            className="block relative -mx-6 -mt-6 mb-5 w-[calc(100%+3rem)] aspect-[16/9] overflow-hidden bg-[#DDE9DF]/45 dark:bg-[#192620] cursor-pointer text-left"
          >
            {!imgFailed ? (
              <img
                src={resolvedImage.src}
                alt={resolvedImage.alt}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setImgFailed(true)}
                className="kv-zoom-media w-full h-full object-cover"
              />
            ) : (
              <CategoryVisual
                categoryId={discovery.categoryId}
                alt={resolvedImage.alt}
                aspectClass="aspect-[16/9]"
                className="w-full h-full"
              />
            )}
          </button>
        )}

        <div className="flex items-start justify-between gap-4 mb-3">
          <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] leading-relaxed">
            <span className="font-semibold text-[#174C3C] dark:text-[#7FD1AE]">
              {category.shortName}
            </span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{discovery.subcategory}</span>
          </p>
          <button
            type="button"
            onClick={handleBookmarkClick}
            aria-label={isSaved ? `Remove ${discovery.title} from saved` : `Save ${discovery.title}`}
            className={`relative z-20 p-1.5 -m-1.5 rounded-lg transition-all duration-200 shrink-0 cursor-pointer active:scale-90 ${
              isSaved
                ? 'text-[#174C3C] dark:text-[#E9B949] bg-[#DDE9DF]/65 dark:bg-[#1E3129]'
                : 'text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] hover:bg-[#DDE9DF]/60 dark:hover:bg-[#1E3129]'
            }`}
          >
            <span key={popKey} className={popKey > 0 ? 'inline-flex kv-bookmark-pop' : 'inline-flex'}>
              <Bookmark
                className="w-4 h-4 transition-transform duration-200 group-hover:scale-105"
                fill={isSaved ? 'currentColor' : 'none'}
              />
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpen(discovery)}
          className="text-left w-full cursor-pointer rounded focus-visible:outline-none"
        >
          <h3 className="font-serif text-xl font-medium text-[#14201C] dark:text-[#EEF3F0] leading-snug mb-2 group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors duration-250">
            {discovery.title}
          </h3>
          {discovery.pronunciation && !compact && (
            <p className="font-mono text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
              {discovery.pronunciation}
            </p>
          )}
          <p className={`text-sm leading-relaxed text-[#3F4E48] dark:text-[#C4D3CB] ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>
            {discovery.concept}
          </p>
        </button>
      </div>

      {/* Default quiet metadata footer */}
      <div className="relative z-10 pt-5 mt-5 border-t border-[#E6EBE6] dark:border-[#21312A] flex items-center justify-between gap-3 text-xs text-[#4E5D57] dark:text-[#9EB0A8]">
        <div className="flex items-center gap-1.5 tabular-nums truncate">
          <span>{DIFFICULTY_LABELS[discovery.difficulty]}</span>
          <span aria-hidden="true">·</span>
          <span>{discovery.readTimeMinutes} min read</span>
          {isCompleted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#174C3C] dark:text-[#7FD1AE] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Read
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => onOpen(discovery)}
          className="inline-flex items-center gap-1 font-medium text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200"
        >
          Read essay
          <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
        </button>
      </div>

      {/* Special Knowledge Discovery hover reveal drawer (compositor-only, zero layout shift) */}
      <div
        onClick={() => onOpen(discovery)}
        aria-hidden="true"
        className="kv-discovery-reveal absolute inset-x-0 bottom-0 z-10 p-5 bg-[#EEF4EE]/97 dark:bg-[#162720]/97 backdrop-blur-sm border-t border-[#174C3C]/20 dark:border-[#7FD1AE]/25 cursor-pointer flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#174C3C] dark:text-[#86D5B4]">
          <span>{category.shortName}</span>
          <span className="inline-flex items-center gap-1.5 tabular-nums text-[#4E5D57] dark:text-[#A9BCB3]">
            <Clock className="w-3 h-3" />
            {discovery.readTimeMinutes} min
            <span aria-hidden="true">·</span>
            {DIFFICULTY_LABELS[discovery.difficulty]}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#22322C] dark:text-[#DCE8E2] line-clamp-2">
          {discovery.whyItMatters || discovery.concept}
        </p>
        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-[#8A6110] dark:text-[#E9B949] font-medium">
            {isCompleted ? 'Completed' : discovery.subcategory}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#174C3C] dark:text-[#E9B949]">
            Discover More
            <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
          </span>
        </div>
      </div>
    </article>
  );
}

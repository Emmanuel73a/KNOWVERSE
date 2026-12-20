import { Bookmark, CheckCircle2 } from 'lucide-react';
import { CATEGORY_MAP, DIFFICULTY_LABELS } from '../data/categories';
import type { Discovery } from '../types';

interface DiscoveryCardProps {
  discovery: Discovery;
  isSaved: boolean;
  isCompleted: boolean;
  onOpen: (discovery: Discovery) => void;
  onToggleSave: (discovery: Discovery) => void;
  compact?: boolean;
}

export function DiscoveryCard({
  discovery,
  isSaved,
  isCompleted,
  onOpen,
  onToggleSave,
  compact = false,
}: DiscoveryCardProps) {
  const category = CATEGORY_MAP[discovery.categoryId];

  return (
    <article
      className="group flex flex-col justify-between h-full border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-6 transition-colors duration-200 hover:border-[#B6C0CE] dark:hover:border-[#3D4756]"
    >
      <div>
        <div className="flex items-start justify-between gap-4 mb-3">
          <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] leading-relaxed">
            <span className="font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
              {category.shortName}
            </span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{discovery.subcategory}</span>
          </p>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(discovery);
            }}
            aria-label={isSaved ? `Remove ${discovery.title} from saved` : `Save ${discovery.title}`}
            className="p-1.5 -m-1.5 rounded-lg text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] transition-colors shrink-0 cursor-pointer"
          >
            <Bookmark
              className="w-4 h-4"
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpen(discovery)}
          className="text-left w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A8A] rounded"
        >
          <h3 className="font-serif text-xl font-medium text-[#111827] dark:text-[#F0F2F5] leading-snug mb-2 group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
            {discovery.title}
          </h3>
          {discovery.pronunciation && !compact && (
            <p className="font-mono text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-3">
              {discovery.pronunciation}
            </p>
          )}
          <p className={`text-sm leading-relaxed text-[#424B5A] dark:text-[#C5CCD6] ${compact ? 'line-clamp-2' : 'line-clamp-3'}`}>
            {discovery.concept}
          </p>
        </button>
      </div>

      <div className="pt-5 mt-5 border-t border-[#ECEFF3] dark:border-[#232A35] flex items-center justify-between gap-3 text-xs text-[#525B6B] dark:text-[#9BA3B0]">
        <div className="flex items-center gap-1.5 tabular-nums truncate">
          <span>{DIFFICULTY_LABELS[discovery.difficulty]}</span>
          <span aria-hidden="true">·</span>
          <span>{discovery.readTimeMinutes} min read</span>
          {isCompleted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#0F766E] dark:text-[#5EEAD4] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Read
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => onOpen(discovery)}
          className="font-medium text-[#111827] dark:text-[#F0F2F5] hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          Read essay
        </button>
      </div>
    </article>
  );
}

import { useState } from 'react';
import { CATEGORY_MAP } from '../data/categories';
import type { CategoryId } from '../types';

interface CategoryVisualProps {
  categoryId: CategoryId;
  overrideImageUrl?: string;
  alt?: string;
  className?: string;
  aspectClass?: string;
}

export function CategoryVisual({
  categoryId,
  overrideImageUrl,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: CategoryVisualProps) {
  const [failed, setFailed] = useState(false);
  const category = CATEGORY_MAP[categoryId];
  const src = overrideImageUrl || category?.imageUrl;

  if (src && !failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#ECEFF3] dark:bg-[#1C222B] ${aspectClass} ${className}`}
      >
        <img
          src={src}
          alt={alt || category.imageAlt || category.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Intentional architectural SVG & typographic plate for Economics, Arts, or fallback
  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between p-6 border-b border-[#E4E7EC] dark:border-[#262D38] bg-[#EEF1F5] dark:bg-[#161C26] text-[#111827] dark:text-[#F0F2F5] ${aspectClass} ${className}`}
      aria-label={alt || category.name}
    >
      <svg
        viewBox="0 0 320 200"
        className="absolute inset-0 w-full h-full opacity-[0.14] dark:opacity-[0.18]"
        fill="none"
        aria-hidden="true"
      >
        {categoryId === 'economics' ? (
          <>
            <line x1="20" y1="160" x2="300" y2="160" stroke="currentColor" strokeWidth="1.2" />
            <line x1="20" y1="120" x2="300" y2="120" stroke="currentColor" strokeWidth="0.7" />
            <line x1="20" y1="80" x2="300" y2="80" stroke="currentColor" strokeWidth="0.7" />
            <path d="M24 148 Q 95 140 135 96 T 296 42" stroke="currentColor" strokeWidth="2" />
            <path d="M24 62 Q 110 112 195 130 T 296 146" stroke="currentColor" strokeWidth="1.4" strokeDasharray="5 5" />
            <circle cx="152" cy="108" r="5" fill="currentColor" />
          </>
        ) : (
          <>
            <rect x="40" y="28" width="90" height="140" stroke="currentColor" strokeWidth="1.2" />
            <rect x="148" y="28" width="132" height="62" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="214" cy="134" r="36" stroke="currentColor" strokeWidth="1.4" />
            <line x1="178" y1="134" x2="250" y2="134" stroke="currentColor" strokeWidth="0.9" />
            <line x1="214" y1="98" x2="214" y2="170" stroke="currentColor" strokeWidth="0.9" />
          </>
        )}
      </svg>

      <div className="relative flex items-center justify-between text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0]">
        <span>Section {category.letter}</span>
        <span>Archive Plate</span>
      </div>
      <div className="relative">
        <p className="font-serif text-xl font-medium tracking-tight leading-snug max-w-[16ch]">
          {category.shortName}
        </p>
      </div>
    </div>
  );
}

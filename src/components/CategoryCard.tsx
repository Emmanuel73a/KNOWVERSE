import {
  ArrowRight,
  BookA,
  BookOpen,
  FlaskConical,
  Landmark,
  Lightbulb,
  LineChart,
  Palette,
} from 'lucide-react';
import type { CategoryId, CategoryMeta } from '../types';

const CATEGORY_ICONS: Record<CategoryId, typeof BookA> = {
  linguistics: BookA,
  literature: BookOpen,
  science: FlaskConical,
  history: Landmark,
  philosophy: Lightbulb,
  economics: LineChart,
  arts: Palette,
};

interface CategoryCardProps {
  category: CategoryMeta;
  count: number;
  active?: boolean;
  onSelect: (categoryId: CategoryId) => void;
}

export function CategoryCard({
  category,
  count,
  active = false,
  onSelect,
}: CategoryCardProps) {
  const Icon = CATEGORY_ICONS[category.id];

  return (
    <button
      type="button"
      onClick={() => onSelect(category.id)}
      className={`kv-category-card group w-full text-left rounded-xl border p-5 flex flex-col justify-between gap-4 cursor-pointer ${
        active
          ? 'border-[#174C3C] dark:border-[#6CC39F] bg-[#EEF5EF] dark:bg-[#192B24] shadow-[0_0_0_1px_rgba(23,76,60,0.18)]'
          : ''
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div
            className={`kv-category-icon w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
              active
                ? 'bg-[#174C3C] text-white dark:bg-[#6CC39F] dark:text-[#0E1512]'
                : 'bg-[#DDE9DF]/80 dark:bg-[#1E3129] text-[#174C3C] dark:text-[#86D5B4]'
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
          <span className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
            {category.letter} · {count}
          </span>
        </div>

        <div>
          <h3 className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] leading-snug group-hover:text-[#174C3C] dark:group-hover:text-[#86D5B4] transition-colors duration-200">
            {category.shortName}
          </h3>
          <p className="kv-category-desc text-xs leading-relaxed text-[#4E5D57] dark:text-[#A9BCB3] mt-1.5 line-clamp-2">
            {category.description}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#E6EBE6] dark:border-[#21312A] text-xs font-medium text-[#174C3C] dark:text-[#86D5B4]">
        <span className="text-[#4E5D57] dark:text-[#9EB0A8] font-normal">
          {category.isPrimary ? 'Primary focus' : 'Discipline'}
        </span>
        <span className="kv-category-explore inline-flex items-center gap-1 whitespace-nowrap">
          Explore
          <ArrowRight className="w-3.5 h-3.5 kv-arrow-right" />
        </span>
      </div>
    </button>
  );
}

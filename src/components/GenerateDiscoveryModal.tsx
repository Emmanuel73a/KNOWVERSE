import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import type { CategoryId, DifficultyLevel } from '../types';

interface GenerateDiscoveryModalProps {
  open: boolean;
  defaultCategoryId?: CategoryId;
  defaultFocusHint?: string;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  onSignIn: () => Promise<void>;
  onClose: () => void;
  onGenerate: (params: {
    categoryId: CategoryId;
    subcategory: string;
    difficulty: DifficultyLevel;
    focusHint: string;
  }) => void;
}

export function GenerateDiscoveryModal({
  open,
  defaultCategoryId = 'linguistics',
  defaultFocusHint = '',
  loading,
  error,
  isAuthenticated,
  onSignIn,
  onClose,
  onGenerate,
}: GenerateDiscoveryModalProps) {
  const [categoryId, setCategoryId] = useState<CategoryId>(defaultCategoryId);
  const [subcategory, setSubcategory] = useState<string>('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('intermediate');
  const [focusHint, setFocusHint] = useState<string>(defaultFocusHint);

  useEffect(() => {
    if (open) {
      setCategoryId(defaultCategoryId);
      setSubcategory('');
      setFocusHint(defaultFocusHint);
    }
  }, [open, defaultCategoryId, defaultFocusHint]);

  if (!open) return null;

  const selectedCategory = CATEGORY_MAP[categoryId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({ categoryId, subcategory, difficulty, focusHint: focusHint.trim() });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="generate-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-1">
              Knowledge Generation Engine
            </p>
            <h2
              id="generate-modal-title"
              className="font-serif text-2xl font-medium text-[#111827] dark:text-[#F0F2F5]"
            >
              Generate a new discovery
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#525B6B] dark:text-[#9BA3B0] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="gen-category"
              className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
            >
              Category
            </label>
            <select
              id="gen-category"
              value={categoryId}
              disabled={loading}
              onChange={(e) => {
                setCategoryId(e.target.value as CategoryId);
                setSubcategory('');
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.letter}. {cat.name}
                  {cat.isPrimary ? ' (Primary)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gen-subcategory"
                className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
              >
                Subtopic (optional)
              </label>
              <select
                id="gen-subcategory"
                value={subcategory}
                disabled={loading}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5]"
              >
                <option value="">Any subtopic</option>
                {selectedCategory.subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="gen-difficulty"
                className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
              >
                Depth level
              </label>
              <select
                id="gen-difficulty"
                value={difficulty}
                disabled={loading}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5]"
              >
                <option value="foundational">Foundational</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="gen-hint"
              className="block text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
            >
              Specific topic or curiosity (optional)
            </label>
            <input
              id="gen-hint"
              type="text"
              maxLength={200}
              value={focusHint}
              disabled={loading}
              onChange={(e) => setFocusHint(e.target.value)}
              placeholder="e.g., Spoonerisms, Akan proverbs, or cognitive bias"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5]"
            />
          </div>

          {!isAuthenticated && (
            <div className="p-3.5 rounded-lg bg-[#EFF6FF] dark:bg-[#162338] border border-[#BFDBFE] dark:border-[#294066] text-xs text-[#1E3A8A] dark:text-[#BFDBFE] flex flex-wrap items-center justify-between gap-3">
              <span>Sign in with Google to generate new discoveries and save them to your account.</span>
              <button
                type="button"
                onClick={() => {
                  onSignIn().catch(() => {});
                }}
                className="px-3 py-1.5 rounded-lg bg-[#1E3A8A] text-white font-medium hover:bg-[#172E6E] cursor-pointer whitespace-nowrap"
              >
                Sign in with Google
              </button>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-sm text-[#991B1B] dark:text-[#FECACA]">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !isAuthenticated}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Researching concept...' : 'Generate discovery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

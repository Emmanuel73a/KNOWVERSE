import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Loader2 } from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP } from '../data/categories';
import type { CategoryId, DifficultyLevel } from '../types';
import { KV_EASE } from './MotionPrimitives';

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

  const selectedCategory = CATEGORY_MAP[categoryId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({ categoryId, subcategory, difficulty, focusHint: focusHint.trim() });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="generate-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.26, ease: KV_EASE }}
            className="w-full max-w-lg rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] p-6 sm:p-8 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1">
                  Knowledge Generation Engine
                </p>
                <h2
                  id="generate-modal-title"
                  className="font-serif text-2xl font-medium text-[#14201C] dark:text-[#EEF3F0]"
                >
                  Generate a new discovery
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#4E5D57] dark:text-[#9EB0A8] hover:bg-[#DDE9DF]/65 dark:hover:bg-[#1D2E27] hover:text-[#174C3C] dark:hover:text-[#EEF3F0] transition-all cursor-pointer active:scale-90"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="gen-category"
                  className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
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
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] transition-colors focus:border-[#174C3C] dark:focus:border-[#E9B949] focus:outline-none"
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
                    className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
                  >
                    Subtopic (optional)
                  </label>
                  <select
                    id="gen-subcategory"
                    value={subcategory}
                    disabled={loading}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] transition-colors focus:border-[#174C3C] dark:focus:border-[#E9B949] focus:outline-none"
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
                    className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
                  >
                    Depth level
                  </label>
                  <select
                    id="gen-difficulty"
                    value={difficulty}
                    disabled={loading}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] transition-colors focus:border-[#174C3C] dark:focus:border-[#E9B949] focus:outline-none"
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
                  className="block text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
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
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] transition-colors focus:border-[#174C3C] dark:focus:border-[#E9B949] focus:outline-none"
                />
              </div>

              {!isAuthenticated && (
                <div className="p-3.5 rounded-lg bg-[#EEF5EF] dark:bg-[#192B24] border border-[#174C3C]/20 dark:border-[#6CC39F]/30 text-xs text-[#174C3C] dark:text-[#C5E8D8] flex flex-wrap items-center justify-between gap-3">
                  <span>Sign in with Google to generate new discoveries and save them to your account.</span>
                  <button
                    type="button"
                    onClick={() => {
                      onSignIn().catch(() => {});
                    }}
                    className="kv-btn-primary px-3 py-1.5 rounded-lg font-medium cursor-pointer whitespace-nowrap"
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
                  className="kv-btn-secondary px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !isAuthenticated}
                  className="kv-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? 'Researching concept...' : 'Generate discovery'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

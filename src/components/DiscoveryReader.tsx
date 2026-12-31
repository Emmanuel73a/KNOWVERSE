import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Share2,
  Layers,
  BookOpen,
  Lightbulb,
  Scale,
  Loader2,
  Save,
  Check,
  Volume2,
  Square,
  ChevronLeft,
  ChevronRight,
  Type,
} from 'lucide-react';
import { CATEGORY_MAP, DIFFICULTY_LABELS } from '../data/categories';
import { resolveDiscoveryImage } from '../data/conceptImages';
import type {
  ComparisonResult,
  Discovery,
  ExplainAgainResult,
  GoDeeperResult,
  ProgressRecord,
} from '../types';
import { CategoryVisual } from './CategoryVisual';
import { QuizPanel } from './QuizPanel';
import { AudioNarrationBar } from './AudioNarrationBar';
import { compareConcepts, explainConceptAgain, goDeeperConcept } from '../lib/api';
import { loadVoicePreferences, pronounceTermSlowly } from '../lib/speech';

interface DiscoveryReaderProps {
  discovery: Discovery;
  allDiscoveries: Discovery[];
  isSaved: boolean;
  progress?: ProgressRecord;
  hasFlashcard: boolean;
  onBack: () => void;
  onToggleSave: (discovery: Discovery) => void;
  onMarkComplete: (discovery: Discovery) => void;
  onQuizComplete: (discovery: Discovery, scorePercent: number, passed: boolean) => void;
  onSaveNote: (discovery: Discovery, note: string) => Promise<void>;
  onAddFlashcard: (discovery: Discovery) => void;
  onSelectConcept: (discovery: Discovery) => void;
  onGenerateRelated: (topicTitle: string, categoryId: Discovery['categoryId']) => void;
  isAuthenticated: boolean;
  onSignIn: () => Promise<void>;
}

export function DiscoveryReader({
  discovery,
  allDiscoveries,
  isSaved,
  progress,
  hasFlashcard,
  onBack,
  onToggleSave,
  onMarkComplete,
  onQuizComplete,
  onSaveNote,
  onAddFlashcard,
  onSelectConcept,
  onGenerateRelated,
  isAuthenticated,
  onSignIn,
}: DiscoveryReaderProps) {
  const category = CATEGORY_MAP[discovery.categoryId];
  const coverImage = resolveDiscoveryImage(discovery, discovery.publishedDate);
  const [noteDraft, setNoteDraft] = useState(progress?.note || '');
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [bookmarkPopKey, setBookmarkPopKey] = useState(0);

  // Interactive AI tools state
  const [explainData, setExplainData] = useState<ExplainAgainResult | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);

  const [deeperData, setDeeperData] = useState<GoDeeperResult | null>(null);
  const [deeperLoading, setDeeperLoading] = useState(false);
  const [deeperError, setDeeperError] = useState<string | null>(null);

  const [compareOpen, setCompareOpen] = useState(false);
  const [compareTargetId, setCompareTargetId] = useState('');
  const [compareData, setCompareData] = useState<ComparisonResult | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  // Reading comfort & narration player state
  const [readProgress, setReadProgress] = useState(0);
  const [largeText, setLargeText] = useState(false);
  const [audioOpen, setAudioOpen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  useEffect(() => {
    setNoteDraft(progress?.note || '');
  }, [discovery.id, progress?.note]);

  useEffect(() => {
    stopSpeech();
    setAudioOpen(false);
    setExplainData(null);
    setExplainError(null);
    setDeeperData(null);
    setDeeperError(null);
    setCompareData(null);
    setCompareError(null);
    setCompareOpen(false);
    const other = allDiscoveries.find((d) => d.id !== discovery.id);
    setCompareTargetId(other?.id || '');
    return () => stopSpeech();
  }, [discovery.id, allDiscoveries]);

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [discovery.id]);

  const handlePronounceTitle = () => {
    pronounceTermSlowly(discovery.title, loadVoicePreferences().deviceVoiceURI);
  };

  const handleExplain = async () => {
    if (explainData) return;
    setExplainLoading(true);
    setExplainError(null);
    try {
      const res = await explainConceptAgain(discovery);
      setExplainData(res);
    } catch (err) {
      setExplainError(err instanceof Error ? err.message : 'Unable to simplify right now.');
    } finally {
      setExplainLoading(false);
    }
  };

  const handleDeeper = async () => {
    if (deeperData) return;
    setDeeperLoading(true);
    setDeeperError(null);
    try {
      const res = await goDeeperConcept(discovery);
      setDeeperData(res);
    } catch (err) {
      setDeeperError(err instanceof Error ? err.message : 'Unable to load deeper analysis right now.');
    } finally {
      setDeeperLoading(false);
    }
  };

  const handleCompare = async () => {
    const target = allDiscoveries.find((d) => d.id === compareTargetId);
    if (!target) return;
    setCompareLoading(true);
    setCompareError(null);
    try {
      const res = await compareConcepts(discovery, target);
      setCompareData(res);
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : 'Unable to compare these concepts.');
    } finally {
      setCompareLoading(false);
    }
  };

  const handleSaveNote = async () => {
    await onSaveNote(discovery, noteDraft);
    setNoteSavedToast(true);
    window.setTimeout(() => setNoteSavedToast(false), 2200);
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/?discovery=${encodeURIComponent(discovery.id)}`;
    const shareText = `${discovery.title} — ${discovery.concept}\nRead on KNOWVERSE: ${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: discovery.title, text: discovery.concept, url });
      } else {
        await navigator.clipboard.writeText(shareText);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2200);
      }
    } catch {
      try {
        await navigator.clipboard.writeText(shareText);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2200);
      } catch {
        // ignore clipboard denial
      }
    }
  };

  const relatedInLibrary = allDiscoveries
    .filter((d) => d.id !== discovery.id && d.categoryId === discovery.categoryId)
    .slice(0, 3);

  const paragraphs = discovery.deepExplanation.split(/\n\n+/).filter(Boolean);
  const compareOptions = allDiscoveries.filter((d) => d.id !== discovery.id);
  const compareTarget = allDiscoveries.find((d) => d.id === compareTargetId);
  const currentIndex = allDiscoveries.findIndex((d) => d.id === discovery.id);
  const prevDiscovery = currentIndex > 0 ? allDiscoveries[currentIndex - 1] : null;
  const nextDiscovery =
    currentIndex >= 0 && currentIndex < allDiscoveries.length - 1
      ? allDiscoveries[currentIndex + 1]
      : null;
  const canPronounce = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const canListen = isAuthenticated || canPronounce;

  return (
    <>
      {/* Subtle compositor-only reading progress line */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 h-[2px] z-20 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-gradient-to-r from-[#174C3C] to-[#E9B949] origin-left transition-transform duration-150"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>

      <article className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Top breadcrumb & controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#DCE2DC] dark:border-[#24342D]">
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-2 text-sm font-medium text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 kv-arrow-left" />
          Back
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setBookmarkPopKey((k) => k + 1);
              onToggleSave(discovery);
            }}
            className={`group inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap ${
              isSaved
                ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF]/80 dark:bg-[#1D2E27] text-[#174C3C] dark:text-[#E9B949]'
                : 'kv-btn-secondary'
            }`}
          >
            <span key={bookmarkPopKey} className={bookmarkPopKey > 0 ? 'inline-flex kv-bookmark-pop' : 'inline-flex'}>
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
            </span>
            {isSaved ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={() => onAddFlashcard(discovery)}
            disabled={hasFlashcard}
            className="kv-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            {hasFlashcard ? 'In Flashcards' : 'Add Flashcard'}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="kv-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
          >
            {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            {copiedShare ? 'Link copied' : 'Share'}
          </button>

          <button
            type="button"
            onClick={() => onMarkComplete(discovery)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-all duration-200 active:scale-95 cursor-pointer whitespace-nowrap ${
              progress?.completed
                ? 'bg-[#1F634E] text-white shadow-sm'
                : 'kv-btn-primary'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {progress?.completed ? 'Completed' : 'Mark complete'}
          </button>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="max-w-3xl mb-10">
        <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-4">
          <span className="font-semibold text-[#174C3C] dark:text-[#7FD1AE]">
            {category.name}
          </span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span>{discovery.subcategory}</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span>{DIFFICULTY_LABELS[discovery.difficulty]}</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="tabular-nums">{discovery.readTimeMinutes} min read</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span className="tabular-nums">{discovery.publishedDate}</span>
        </p>

        <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#14201C] dark:text-[#EEF3F0] leading-[1.12] mb-5">
          {discovery.title}
        </h1>

        {(discovery.pronunciation || discovery.etymology) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#4E5D57] dark:text-[#9EB0A8] mb-6">
            {discovery.pronunciation && (
              <span className="inline-flex items-center gap-2 font-mono text-[#14201C] dark:text-[#E2ECE7]">
                {discovery.pronunciation}
                {canPronounce && (
                  <button
                    type="button"
                    onClick={handlePronounceTitle}
                    aria-label={`Hear pronunciation of ${discovery.title}`}
                    className="p-1 rounded hover:bg-[#DDE9DF]/65 dark:hover:bg-[#1D2E27] text-[#174C3C] dark:text-[#7FD1AE] transition-all cursor-pointer active:scale-90"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                )}
              </span>
            )}
            {discovery.etymology && <span className="italic">{discovery.etymology}</span>}
          </div>
        )}

        {/* The Concept */}
        <p className={`font-serif leading-relaxed text-[#24332E] dark:text-[#DCE8E2] pt-5 border-t border-[#DCE2DC] dark:border-[#24342D] ${largeText ? 'text-2xl' : 'text-xl'}`}>
          {discovery.concept}
        </p>

        {/* Friendly Quick Jump & Reading Comfort Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 border-t border-[#E6EBE6] dark:border-[#21312A] text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[#4E5D57] dark:text-[#9EB0A8]">
            <a href="#closer-look" className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors whitespace-nowrap">
              Closer look
            </a>
            <a href="#examples" className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors whitespace-nowrap">
              Examples
            </a>
            <a href="#discovery-quiz" className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors whitespace-nowrap">
              Jump to quiz
            </a>
            <a href="#personal-note" className="hover:text-[#174C3C] dark:hover:text-[#7FD1AE] transition-colors whitespace-nowrap">
              My notes
            </a>
          </div>

          <div className="flex items-center gap-3">
            {canListen && (
              <button
                type="button"
                onClick={() => {
                  if (audioOpen) {
                    stopSpeech();
                    setAudioOpen(false);
                  } else {
                    setAudioOpen(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 font-medium text-[#174C3C] dark:text-[#7FD1AE] hover:underline cursor-pointer whitespace-nowrap"
              >
                {audioOpen && isSpeaking ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                {audioOpen ? 'Close audio' : 'Listen'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#EEF3F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Type className="w-3.5 h-3.5" />
              {largeText ? 'Standard text' : 'Larger text'}
            </button>
          </div>
        </div>

        {audioOpen && (
          <AudioNarrationBar
            discovery={discovery}
            isAuthenticated={isAuthenticated}
            onClose={() => {
              stopSpeech();
              setAudioOpen(false);
            }}
            onPlayingChange={setIsSpeaking}
            onSignIn={onSignIn}
          />
        )}
      </header>

      {/* Two-Column Asymmetric Reading Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-12">
          {/* Lead Visual */}
          <figure>
            <div className="group rounded-xl overflow-hidden border border-[#DCE2DC] dark:border-[#24342D] transition-all duration-300 hover:border-[#174C3C] dark:hover:border-[#6CC39F] hover:shadow-[var(--kv-card-shadow-hover)]">
              <CategoryVisual
                categoryId={discovery.categoryId}
                overrideImageUrl={coverImage.src}
                alt={coverImage.alt}
                aspectClass="aspect-[16/9]"
              />
            </div>
            <figcaption className="text-xs italic text-[#4E5D57] dark:text-[#9EB0A8] mt-2.5">
              Archive plate — {category.name} · {discovery.subcategory}
            </figcaption>
          </figure>

          {/* Interactive Depth Controls Bar */}
          <div className="flex flex-wrap items-center gap-3 pb-6 border-b border-[#DCE2DC] dark:border-[#24342D]">
            <button
              type="button"
              onClick={handleExplain}
              disabled={explainLoading}
              className="kv-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              {explainLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lightbulb className="w-4 h-4 text-[#B68523] dark:text-[#E9B949]" />
              )}
              Explain It Again
            </button>

            <button
              type="button"
              onClick={handleDeeper}
              disabled={deeperLoading}
              className="kv-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              {deeperLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookOpen className="w-4 h-4 text-[#174C3C] dark:text-[#7FD1AE]" />
              )}
              Go Deeper
            </button>

            <button
              type="button"
              onClick={() => setCompareOpen((v) => !v)}
              className="kv-btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-4 h-4 text-[#1E6B63] dark:text-[#7DD3C8]" />
              Compare Concepts
            </button>
          </div>

          {/* Explain It Again Output */}
          {!isAuthenticated && (explainError || deeperError || compareError) && (
            <div className="kv-dropdown-in p-4 rounded-xl bg-[#EEF5EF] dark:bg-[#192B24] border border-[#174C3C]/20 dark:border-[#6CC39F]/30 text-xs text-[#174C3C] dark:text-[#C5E8D8] flex flex-wrap items-center justify-between gap-3">
              <span>Sign in with Google to use Explain It Again, Go Deeper, Compare, and fresh quizzes.</span>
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
          {explainError && isAuthenticated && (
            <div className="kv-dropdown-in p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-sm text-[#991B1B] dark:text-[#FECACA]">
              {explainError}
            </div>
          )}
          {explainData && (
            <section className="kv-dropdown-in rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-[#EEF5EF] dark:bg-[#172620] p-6 md:p-7 space-y-4">
              <p className="text-xs font-mono text-[#174C3C] dark:text-[#E9B949]">
                Simplified Explanation — Explain It Again
              </p>
              <p className="text-[15px] leading-relaxed text-[#111827] dark:text-[#F0F2F5]">
                {explainData.summary}
              </p>
              <div className="pt-3 border-t border-[#DDE3EE] dark:border-[#243044] grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1">
                    Everyday analogy
                  </p>
                  <p className="text-sm leading-relaxed text-[#262E3B] dark:text-[#D5DBE5]">
                    {explainData.analogy}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-1">
                    Avoid this misconception
                  </p>
                  <p className="text-sm leading-relaxed text-[#262E3B] dark:text-[#D5DBE5]">
                    {explainData.commonMisconception}
                  </p>
                </div>
              </div>
              <p className="font-serif italic text-base text-[#174C3C] dark:text-[#E9B949] pt-2">
                “{explainData.oneSentenceTakeaway}”
              </p>
            </section>
          )}

          {/* Go Deeper Output */}
          {deeperError && isAuthenticated && (
            <div className="kv-dropdown-in p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-sm text-[#991B1B] dark:text-[#FECACA]">
              {deeperError}
            </div>
          )}
          {deeperData && (
            <section className="kv-dropdown-in rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] p-6 md:p-7 space-y-5">
              <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE]">
                Advanced Seminar Notes — Go Deeper
              </p>
              <p className="text-[15px] leading-[1.78] text-[#1F2F2A] dark:text-[#DCE8E2] whitespace-pre-line">
                {deeperData.academicAnalysis}
              </p>
              {deeperData.keyTerms?.length > 0 && (
                <div className="pt-4 border-t border-[#E6EBE6] dark:border-[#21312A]">
                  <p className="text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
                    Key terminology
                  </p>
                  <dl className="space-y-2.5">
                    {deeperData.keyTerms.map((kt, i) => (
                      <div key={i} className="text-sm leading-relaxed">
                        <dt className="inline font-semibold text-[#14201C] dark:text-[#EEF3F0]">
                          {kt.term}:{' '}
                        </dt>
                        <dd className="inline text-[#3F4E48] dark:text-[#C4D3CB]">
                          {kt.definition}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {deeperData.scholarlyReadings?.length > 0 && (
                <div className="pt-4 border-t border-[#E6EBE6] dark:border-[#21312A]">
                  <p className="text-xs font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-2">
                    Suggested scholarly reading
                  </p>
                  <ul className="space-y-1.5 text-sm text-[#3F4E48] dark:text-[#C4D3CB] list-disc pl-5">
                    {deeperData.scholarlyReadings.map((ref, i) => (
                      <li key={i}>{ref}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Compare Concepts Panel */}
          {compareOpen && (
            <section className="kv-dropdown-in rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] p-6 space-y-4">
              <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE]">
                Concept Comparison
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label
                    htmlFor="compare-select"
                    className="block text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
                  >
                    Compare “{discovery.title}” with:
                  </label>
                  <select
                    id="compare-select"
                    value={compareTargetId}
                    onChange={(e) => {
                      setCompareTargetId(e.target.value);
                      setCompareData(null);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0]"
                  >
                    {compareOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.title} ({CATEGORY_MAP[opt.categoryId].shortName})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleCompare}
                  disabled={compareLoading || !compareTargetId}
                  className="kv-btn-primary px-4 py-2.5 text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {compareLoading ? 'Comparing...' : 'Run comparison'}
                </button>
              </div>
              {compareError && isAuthenticated && (
                <p className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">{compareError}</p>
              )}
              {compareData && compareTarget && (
                <div className="pt-4 border-t border-[#ECEFF3] dark:border-[#232A35] space-y-4">
                  <p className="text-sm leading-relaxed text-[#1F2937] dark:text-[#DCE1E8]">
                    {compareData.synthesis}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#E4E7EC] dark:border-[#262D38] text-left text-xs text-[#525B6B] dark:text-[#9BA3B0]">
                          <th className="py-2 pr-4 font-medium">Dimension</th>
                          <th className="py-2 pr-4 font-medium">{discovery.title}</th>
                          <th className="py-2 font-medium">{compareTarget.title}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEFF3] dark:divide-[#232A35]">
                        {compareData.keyDifferences.map((row, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 pr-4 font-medium text-[#111827] dark:text-[#F0F2F5] align-top">
                              {row.dimension}
                            </td>
                            <td className="py-2.5 pr-4 text-[#424B5A] dark:text-[#C5CCD6] align-top">
                              {row.firstConcept}
                            </td>
                            <td className="py-2.5 text-[#424B5A] dark:text-[#C5CCD6] align-top">
                              {row.secondConcept}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-sm leading-relaxed text-[#262E3B] dark:text-[#DCE1E8] pt-2">
                    <span className="font-semibold">Surprising connection: </span>
                    {compareData.surprisingBridge}
                  </p>
                </div>
              )}
            </section>
          )}

          {/* A Closer Look (Deep Explanation) */}
          <section id="closer-look" className="max-w-[68ch] scroll-mt-24">
            <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-3">
              A Closer Look
            </p>
            <div className={`space-y-5 leading-[1.82] text-[#262E3B] dark:text-[#DCE1E8] ${largeText ? 'text-[18px]' : 'text-[16px]'}`}>
              {paragraphs.map((para, index) => (
                <p key={index} className={index === 0 ? 'editorial-dropcap' : ''}>
                  {para}
                </p>
              ))}
            </div>
          </section>

          {/* Examples & Everyday Life */}
          <section id="examples" className="pt-8 border-t border-[#DCE2DC] dark:border-[#24342D] scroll-mt-24">
            {discovery.examples && discovery.examples.length > 0 ? (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-mono text-[#174C3C] dark:text-[#7FD1AE] mb-1">
                    {discovery.examples.length} Clear Examples
                  </p>
                  <h2 className="font-serif text-2xl font-medium text-[#14201C] dark:text-[#EEF3F0]">
                    See it in action
                  </h2>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  {discovery.examples.map((ex, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] p-5 transition-all duration-200 hover:border-[#174C3C]/50 dark:hover:border-[#6CC39F]/50"
                    >
                      <p className="text-xs font-mono text-[#8A6110] dark:text-[#E9B949] tabular-nums mb-1.5">
                        0{idx + 1}
                      </p>
                      <h3 className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] mb-2">
                        {ex.title}
                      </h3>
                      <p className={`leading-[1.7] text-[#35443F] dark:text-[#CAD8D1] ${largeText ? 'text-[16.5px]' : 'text-[14.5px]'}`}>
                        {ex.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid gap-8 md:grid-cols-2">
                <div>
                  <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-2.5">
                    How It Shows Up
                  </p>
                  <p className={`leading-[1.75] text-[#262E3B] dark:text-[#DCE1E8] ${largeText ? 'text-[17px]' : 'text-[15px]'}`}>
                    {discovery.interestingExample}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-2.5">
                    In Real Life
                  </p>
                  <p className={`leading-[1.75] text-[#262E3B] dark:text-[#DCE1E8] ${largeText ? 'text-[17px]' : 'text-[15px]'}`}>
                    {discovery.realWorldApplication}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Did You Know? (Editorial Pull Statement) */}
          <section className="py-8 border-y border-[#DCE2DC] dark:border-[#24342D]">
            <p className="text-xs font-mono text-[#8A6110] dark:text-[#E9B949] mb-3">
              Did You Know?
            </p>
            <p className="font-serif text-xl sm:text-2xl leading-relaxed text-[#14201C] dark:text-[#EEF3F0] max-w-[54ch]">
              {discovery.didYouKnow}
            </p>
          </section>

          {/* Why It Matters */}
          <section className="max-w-[68ch]">
            <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-2.5">
              Why It Matters
            </p>
            <p className={`leading-[1.8] text-[#24332E] dark:text-[#DCE8E2] ${largeText ? 'text-[18px]' : 'text-[16px]'}`}>
              {discovery.whyItMatters}
            </p>
          </section>

          {/* 09. Test Your Knowledge */}
          <QuizPanel
            discovery={discovery}
            bestScore={progress?.quizBestScore || 0}
            onQuizComplete={(score, passed) => onQuizComplete(discovery, score, passed)}
          />
        </div>

        {/* Margin Rail (Right 4 cols) */}
        <aside className="lg:col-span-4 space-y-8">
          {/* Epistemic Note */}
          <div className="border-t border-[#DCE2DC] dark:border-[#24342D] pt-5">
            <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-2">
              Epistemic Status
            </p>
            <p className="text-xs leading-relaxed text-[#3F4E48] dark:text-[#B9C9C1]">
              {discovery.epistemicNote}
            </p>
          </div>

          {/* Personal Notes */}
          <div className="border border-[#DCE2DC] dark:border-[#24342D] bg-white dark:bg-[#141F1B] rounded-xl p-5">
            <label
              htmlFor="personal-note"
              className="block text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-2.5"
            >
              Personal Notes
            </label>
            <textarea
              id="personal-note"
              rows={5}
              maxLength={4000}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Write a reflection, connection, or example from your own experience..."
              className="w-full p-3 text-sm leading-relaxed rounded-lg border border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0] focus:outline-none focus:border-[#174C3C] dark:focus:border-[#E9B949] resize-y"
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums">
                {noteSavedToast ? 'Saved to your notes' : `${noteDraft.length}/4000`}
              </span>
              <button
                type="button"
                onClick={handleSaveNote}
                className="kv-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save note
              </button>
            </div>
          </div>

          {/* Further Exploration */}
          <div className="border-t border-[#DCE2DC] dark:border-[#24342D] pt-5">
            <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
              Explore Next
            </p>
            <ul className="space-y-2.5">
              {discovery.furtherExploration.map((topic) => (
                <li key={topic}>
                  <button
                    type="button"
                    onClick={() => onGenerateRelated(topic, discovery.categoryId)}
                    className="group text-left text-sm text-[#174C3C] dark:text-[#7FD1AE] hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <span>Explore “{topic}”</span>
                    <ChevronRight className="w-3.5 h-3.5 kv-arrow-right" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Sources & References */}
          {discovery.references.length > 0 && (
            <div className="border-t border-[#DCE2DC] dark:border-[#24342D] pt-5">
              <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
                Sources & Further Reading
              </p>
              <ol className="space-y-2.5 text-xs leading-relaxed text-[#4E5D57] dark:text-[#9EB0A8] list-decimal pl-4">
                {discovery.references.map((ref, idx) => (
                  <li key={idx}>{ref}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Related in Library */}
          {relatedInLibrary.length > 0 && (
            <div className="border-t border-[#DCE2DC] dark:border-[#24342D] pt-5">
              <p className="text-xs font-mono text-[#4E5D57] dark:text-[#9EB0A8] mb-3">
                Also in {category.shortName}
              </p>
              <div className="space-y-3">
                {relatedInLibrary.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectConcept(rel)}
                    className="block text-left w-full group p-2 -mx-2 rounded-lg hover:bg-[#DDE9DF]/45 dark:hover:bg-[#192822] transition-colors cursor-pointer"
                  >
                    <p className="font-serif text-base text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                      {rel.title}
                    </p>
                    <p className="text-xs text-[#4E5D57] dark:text-[#9EB0A8] line-clamp-1 mt-0.5">
                      {rel.subcategory}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Previous / Next Discovery Navigation */}
      {(prevDiscovery || nextDiscovery) && (
        <nav
          aria-label="Adjacent discoveries"
          className="mt-14 pt-8 border-t border-[#DCE2DC] dark:border-[#24342D] grid grid-cols-1 sm:grid-cols-2 gap-6"
        >
          {prevDiscovery ? (
            <button
              type="button"
              onClick={() => onSelectConcept(prevDiscovery)}
              className="kv-discovery-card group text-left p-5 rounded-xl border cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5">
                <ChevronLeft className="w-3.5 h-3.5 kv-arrow-left" />
                Previous discovery
              </span>
              <p className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                {prevDiscovery.title}
              </p>
            </button>
          ) : (
            <div />
          )}
          {nextDiscovery && (
            <button
              type="button"
              onClick={() => onSelectConcept(nextDiscovery)}
              className="kv-discovery-card group text-left sm:text-right p-5 rounded-xl border cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5">
                Next discovery
                <ChevronRight className="w-3.5 h-3.5 kv-arrow-right" />
              </span>
              <p className="font-serif text-lg font-medium text-[#14201C] dark:text-[#EEF3F0] group-hover:text-[#174C3C] dark:group-hover:text-[#7FD1AE] transition-colors">
                {nextDiscovery.title}
              </p>
            </button>
          )}
        </nav>
      )}
    </article>
    </>
  );
}

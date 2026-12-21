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
import type {
  ComparisonResult,
  Discovery,
  ExplainAgainResult,
  GoDeeperResult,
  ProgressRecord,
} from '../types';
import { CategoryVisual } from './CategoryVisual';
import { QuizPanel } from './QuizPanel';
import { compareConcepts, explainConceptAgain, goDeeperConcept } from '../lib/api';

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
  const [noteDraft, setNoteDraft] = useState(progress?.note || '');
  const [noteSavedToast, setNoteSavedToast] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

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

  // Reading comfort & speech playback state
  const [readProgress, setReadProgress] = useState(0);
  const [largeText, setLargeText] = useState(false);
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

  const speakText = (text: string, isFullArticle = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isFullArticle && isSpeaking) {
      stopSpeech();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = isFullArticle ? 0.96 : 0.85;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    if (isFullArticle) setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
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
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <>
      {/* Subtle compositor-only reading progress line */}
      <div
        aria-hidden="true"
        className="fixed top-16 left-0 right-0 h-[2px] z-20 bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#1E3A8A] dark:bg-[#60A5FA] origin-left transition-transform duration-150"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>

      <article className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Top breadcrumb & controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E4E7EC] dark:border-[#262D38]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#111827] dark:hover:text-[#F0F2F5] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onToggleSave(discovery)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              isSaved
                ? 'border-[#1E3A8A] dark:border-[#60A5FA] bg-[#EFF6FF] dark:bg-[#162338] text-[#1E3A8A] dark:text-[#BFDBFE]'
                : 'border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={() => onAddFlashcard(discovery)}
            disabled={hasFlashcard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            {hasFlashcard ? 'In Flashcards' : 'Add Flashcard'}
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:bg-[#F2F4F7] dark:hover:bg-[#1F2630] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            {copiedShare ? 'Link copied' : 'Share'}
          </button>

          <button
            type="button"
            onClick={() => onMarkComplete(discovery)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              progress?.completed
                ? 'bg-[#0F766E] text-white'
                : 'bg-[#1E3A8A] text-white hover:bg-[#172E6E]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {progress?.completed ? 'Completed' : 'Mark complete'}
          </button>
        </div>
      </div>

      {/* Editorial Header */}
      <header className="max-w-3xl mb-10">
        <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-4">
          <span className="font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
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

        <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-[#111827] dark:text-[#F0F2F5] leading-[1.12] mb-5">
          {discovery.title}
        </h1>

        {(discovery.pronunciation || discovery.etymology) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#525B6B] dark:text-[#9BA3B0] mb-6">
            {discovery.pronunciation && (
              <span className="inline-flex items-center gap-2 font-mono text-[#111827] dark:text-[#E6E9EE]">
                {discovery.pronunciation}
                {canSpeak && (
                  <button
                    type="button"
                    onClick={() => speakText(discovery.title, false)}
                    aria-label={`Hear pronunciation of ${discovery.title}`}
                    className="p-1 rounded hover:bg-[#EEF1F5] dark:hover:bg-[#1C222B] text-[#1E3A8A] dark:text-[#93C5FD] transition-colors cursor-pointer"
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
        <p className={`font-serif leading-relaxed text-[#262E3B] dark:text-[#DCE1E8] pt-5 border-t border-[#E4E7EC] dark:border-[#262D38] ${largeText ? 'text-2xl' : 'text-xl'}`}>
          {discovery.concept}
        </p>

        {/* Friendly Quick Jump & Reading Comfort Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 border-t border-[#ECEFF3] dark:border-[#232A35] text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[#525B6B] dark:text-[#9BA3B0]">
            <a href="#closer-look" className="hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap">
              Closer look
            </a>
            <a href="#examples" className="hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap">
              Examples
            </a>
            <a href="#discovery-quiz" className="hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap">
              Jump to quiz
            </a>
            <a href="#personal-note" className="hover:text-[#1E3A8A] dark:hover:text-[#93C5FD] transition-colors whitespace-nowrap">
              My notes
            </a>
          </div>

          <div className="flex items-center gap-3">
            {canSpeak && (
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `${discovery.title}. ${discovery.concept} ${discovery.deepExplanation}`,
                    true
                  )
                }
                className="inline-flex items-center gap-1.5 font-medium text-[#1E3A8A] dark:text-[#93C5FD] hover:underline cursor-pointer whitespace-nowrap"
              >
                {isSpeaking ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                {isSpeaking ? 'Stop audio' : 'Listen'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setLargeText((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[#525B6B] dark:text-[#9BA3B0] hover:text-[#111827] dark:hover:text-[#F0F2F5] cursor-pointer whitespace-nowrap"
            >
              <Type className="w-3.5 h-3.5" />
              {largeText ? 'Standard text' : 'Larger text'}
            </button>
          </div>
        </div>
      </header>

      {/* Two-Column Asymmetric Reading Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-8 space-y-12">
          {/* Lead Visual */}
          <figure>
            <div className="rounded-xl overflow-hidden border border-[#E4E7EC] dark:border-[#262D38]">
              <CategoryVisual
                categoryId={discovery.categoryId}
                alt={`Illustration representing ${discovery.title} in ${category.name}`}
                aspectClass="aspect-[16/9]"
              />
            </div>
            <figcaption className="text-xs italic text-[#525B6B] dark:text-[#9BA3B0] mt-2.5">
              Archive plate — {category.name} · {discovery.subcategory}
            </figcaption>
          </figure>

          {/* Interactive Depth Controls Bar */}
          <div className="flex flex-wrap items-center gap-3 pb-6 border-b border-[#E4E7EC] dark:border-[#262D38]">
            <button
              type="button"
              onClick={handleExplain}
              disabled={explainLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {explainLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Lightbulb className="w-4 h-4 text-[#8C5E14] dark:text-[#FBBF24]" />
              )}
              Explain It Again
            </button>

            <button
              type="button"
              onClick={handleDeeper}
              disabled={deeperLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {deeperLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <BookOpen className="w-4 h-4 text-[#1E3A8A] dark:text-[#93C5FD]" />
              )}
              Go Deeper
            </button>

            <button
              type="button"
              onClick={() => setCompareOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-white dark:bg-[#161B22] text-[#111827] dark:text-[#F0F2F5] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4]" />
              Compare Concepts
            </button>
          </div>

          {/* Explain It Again Output */}
          {!isAuthenticated && (explainError || deeperError || compareError) && (
            <div className="p-4 rounded-xl bg-[#EFF6FF] dark:bg-[#162338] border border-[#BFDBFE] dark:border-[#294066] text-xs text-[#1E3A8A] dark:text-[#BFDBFE] flex flex-wrap items-center justify-between gap-3">
              <span>Sign in with Google to use Explain It Again, Go Deeper, Compare, and fresh quizzes.</span>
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
          {explainError && isAuthenticated && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-sm text-[#991B1B] dark:text-[#FECACA]">
              {explainError}
            </div>
          )}
          {explainData && (
            <section className="rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-[#F2F5FA] dark:bg-[#131A26] p-6 md:p-7 space-y-4">
              <p className="text-xs font-mono text-[#1E3A8A] dark:text-[#93C5FD]">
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
              <p className="font-serif italic text-base text-[#1E3A8A] dark:text-[#93C5FD] pt-2">
                “{explainData.oneSentenceTakeaway}”
              </p>
            </section>
          )}

          {/* Go Deeper Output */}
          {deeperError && isAuthenticated && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#2C1616] border border-[#FECACA] dark:border-[#5C2323] text-sm text-[#991B1B] dark:text-[#FECACA]">
              {deeperError}
            </div>
          )}
          {deeperData && (
            <section className="rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-6 md:p-7 space-y-5">
              <p className="text-xs font-mono text-[#1E3A8A] dark:text-[#93C5FD]">
                Advanced Seminar Notes — Go Deeper
              </p>
              <p className="text-[15px] leading-[1.78] text-[#1F2937] dark:text-[#DCE1E8] whitespace-pre-line">
                {deeperData.academicAnalysis}
              </p>
              {deeperData.keyTerms?.length > 0 && (
                <div className="pt-4 border-t border-[#ECEFF3] dark:border-[#232A35]">
                  <p className="text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-3">
                    Key terminology
                  </p>
                  <dl className="space-y-2.5">
                    {deeperData.keyTerms.map((kt, i) => (
                      <div key={i} className="text-sm leading-relaxed">
                        <dt className="inline font-semibold text-[#111827] dark:text-[#F0F2F5]">
                          {kt.term}:{' '}
                        </dt>
                        <dd className="inline text-[#424B5A] dark:text-[#C5CCD6]">
                          {kt.definition}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
              {deeperData.scholarlyReadings?.length > 0 && (
                <div className="pt-4 border-t border-[#ECEFF3] dark:border-[#232A35]">
                  <p className="text-xs font-medium text-[#525B6B] dark:text-[#9BA3B0] mb-2">
                    Suggested scholarly reading
                  </p>
                  <ul className="space-y-1.5 text-sm text-[#424B5A] dark:text-[#C5CCD6] list-disc pl-5">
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
            <section className="rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] p-6 space-y-4">
              <p className="text-xs font-mono text-[#0F766E] dark:text-[#5EEAD4]">
                Concept Comparison
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label
                    htmlFor="compare-select"
                    className="block text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1.5"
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
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D0D5DD] dark:border-[#303846] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5]"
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
                  className="px-4 py-2.5 text-sm font-medium rounded-lg bg-[#0F766E] text-white hover:bg-[#115E59] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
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
          <section id="examples" className="grid gap-8 md:grid-cols-2 pt-8 border-t border-[#E4E7EC] dark:border-[#262D38] scroll-mt-24">
            <div>
              <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-2.5">
                How It Shows Up
              </p>
              <p className={`leading-[1.75] text-[#262E3B] dark:text-[#DCE1E8] ${largeText ? 'text-[17px]' : 'text-[15px]'}`}>
                {discovery.interestingExample}
              </p>
            </div>
            <div>
              <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-2.5">
                In Real Life
              </p>
              <p className={`leading-[1.75] text-[#262E3B] dark:text-[#DCE1E8] ${largeText ? 'text-[17px]' : 'text-[15px]'}`}>
                {discovery.realWorldApplication}
              </p>
            </div>
          </section>

          {/* Did You Know? (Editorial Pull Statement) */}
          <section className="py-8 border-y border-[#D6DCE5] dark:border-[#2D3542]">
            <p className="text-xs font-mono text-[#8C5E14] dark:text-[#FBBF24] mb-3">
              Did You Know?
            </p>
            <p className="font-serif text-xl sm:text-2xl leading-relaxed text-[#111827] dark:text-[#F0F2F5] max-w-[54ch]">
              {discovery.didYouKnow}
            </p>
          </section>

          {/* Why It Matters */}
          <section className="max-w-[68ch]">
            <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-2.5">
              Why It Matters
            </p>
            <p className={`leading-[1.8] text-[#262E3B] dark:text-[#DCE1E8] ${largeText ? 'text-[18px]' : 'text-[16px]'}`}>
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
          <div className="border-t border-[#E4E7EC] dark:border-[#262D38] pt-5">
            <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-2">
              Epistemic Status
            </p>
            <p className="text-xs leading-relaxed text-[#424B5A] dark:text-[#B8C0CC]">
              {discovery.epistemicNote}
            </p>
          </div>

          {/* Personal Notes */}
          <div className="border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] rounded-xl p-5">
            <label
              htmlFor="personal-note"
              className="block text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-2.5"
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
              className="w-full p-3 text-sm leading-relaxed rounded-lg border border-[#E4E7EC] dark:border-[#262D38] bg-[#F8F9FB] dark:bg-[#0D1117] text-[#111827] dark:text-[#F0F2F5] focus:outline-none focus:ring-2 focus:ring-[#1E3A8A] resize-y"
            />
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-xs text-[#525B6B] dark:text-[#9BA3B0] tabular-nums">
                {noteSavedToast ? 'Saved to your notes' : `${noteDraft.length}/4000`}
              </span>
              <button
                type="button"
                onClick={handleSaveNote}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#111827] dark:bg-[#F0F2F5] text-white dark:text-[#111827] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save note
              </button>
            </div>
          </div>

          {/* Further Exploration */}
          <div className="border-t border-[#E4E7EC] dark:border-[#262D38] pt-5">
            <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-3">
              Explore Next
            </p>
            <ul className="space-y-2.5">
              {discovery.furtherExploration.map((topic) => (
                <li key={topic}>
                  <button
                    type="button"
                    onClick={() => onGenerateRelated(topic, discovery.categoryId)}
                    className="text-left text-sm text-[#1E3A8A] dark:text-[#93C5FD] hover:underline cursor-pointer"
                  >
                    Explore “{topic}” →
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Sources & References */}
          {discovery.references.length > 0 && (
            <div className="border-t border-[#E4E7EC] dark:border-[#262D38] pt-5">
              <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-3">
                Sources & Further Reading
              </p>
              <ol className="space-y-2.5 text-xs leading-relaxed text-[#525B6B] dark:text-[#9BA3B0] list-decimal pl-4">
                {discovery.references.map((ref, idx) => (
                  <li key={idx}>{ref}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Related in Library */}
          {relatedInLibrary.length > 0 && (
            <div className="border-t border-[#E4E7EC] dark:border-[#262D38] pt-5">
              <p className="text-xs font-mono text-[#525B6B] dark:text-[#9BA3B0] mb-3">
                Also in {category.shortName}
              </p>
              <div className="space-y-3">
                {relatedInLibrary.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectConcept(rel)}
                    className="block text-left w-full group cursor-pointer"
                  >
                    <p className="font-serif text-base text-[#111827] dark:text-[#F0F2F5] group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
                      {rel.title}
                    </p>
                    <p className="text-xs text-[#525B6B] dark:text-[#9BA3B0] line-clamp-1 mt-0.5">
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
          className="mt-14 pt-8 border-t border-[#E4E7EC] dark:border-[#262D38] grid grid-cols-1 sm:grid-cols-2 gap-6"
        >
          {prevDiscovery ? (
            <button
              type="button"
              onClick={() => onSelectConcept(prevDiscovery)}
              className="group text-left p-5 rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] hover:border-[#98A2B3] dark:hover:border-[#4A5568] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1.5">
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous discovery
              </span>
              <p className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5] group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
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
              className="group text-left sm:text-right p-5 rounded-xl border border-[#E4E7EC] dark:border-[#262D38] bg-white dark:bg-[#161B22] hover:border-[#98A2B3] dark:hover:border-[#4A5568] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-xs text-[#525B6B] dark:text-[#9BA3B0] mb-1.5">
                Next discovery
                <ChevronRight className="w-3.5 h-3.5" />
              </span>
              <p className="font-serif text-lg font-medium text-[#111827] dark:text-[#F0F2F5] group-hover:text-[#1E3A8A] dark:group-hover:text-[#93C5FD] transition-colors">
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

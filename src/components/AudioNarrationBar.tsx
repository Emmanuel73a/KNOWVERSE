import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Square,
  SlidersHorizontal,
  Loader2,
  Sparkles,
  Volume2,
  X,
  Check,
} from 'lucide-react';
import type { Discovery } from '../types';
import { synthesizeSpeech } from '../lib/api';
import {
  NARRATION_STYLE_LIST,
  SPEED_OPTIONS,
  STUDIO_VOICE_LIST,
  buildNarrationSections,
  buildSentenceSegments,
  createAudioObjectUrl,
  getFriendlyBrowserVoiceName,
  getRankedBrowserVoices,
  loadVoicePreferences,
  resolveBrowserVoice,
  saveVoicePreferences,
  type NarrationStyleId,
  type StudioVoiceId,
  type VoiceEngine,
  type VoicePreferences,
} from '../lib/speech';

interface AudioNarrationBarProps {
  discovery: Discovery;
  isAuthenticated: boolean;
  onClose: () => void;
  onPlayingChange?: (playing: boolean) => void;
  onSignIn: () => Promise<void>;
}

const MAX_CACHE_ENTRIES = 12;

export function AudioNarrationBar({
  discovery,
  isAuthenticated,
  onClose,
  onPlayingChange,
  onSignIn,
}: AudioNarrationBarProps) {
  const sections = useMemo(() => buildNarrationSections(discovery), [discovery]);
  const [prefs, setPrefs] = useState<VoicePreferences>(() => loadVoicePreferences());
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [controlsOpen, setControlsOpen] = useState(false);

  const [sectionIndex, setSectionIndex] = useState(0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [sectionProgress, setSectionProgress] = useState(0);
  const [activeEngineUsed, setActiveEngineUsed] = useState<VoiceEngine>(
    isAuthenticated ? prefs.engine : 'device'
  );
  const [notice, setNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const inflightRef = useRef<Map<string, Promise<string>>>(new Map());
  const pauseTimerRef = useRef<number | null>(null);
  const segmentIndexRef = useRef(0);
  const sessionTokenRef = useRef(0);
  const prefsRef = useRef(prefs);
  const statusRef = useRef(status);

  useEffect(() => {
    prefsRef.current = prefs;
    saveVoicePreferences(prefs);
  }, [prefs]);

  useEffect(() => {
    statusRef.current = status;
    onPlayingChange?.(status === 'playing' || status === 'loading');
  }, [status, onPlayingChange]);

  // Load ranked natural browser voices asynchronously (Chrome/Safari/Edge safe)
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const refresh = () => setBrowserVoices(getRankedBrowserVoices());
    refresh();
    const synth = window.speechSynthesis;
    const prev = synth.onvoiceschanged;
    synth.onvoiceschanged = () => {
      refresh();
      if (typeof prev === 'function') prev.call(synth, new Event('voiceschanged'));
    };
    return () => {
      synth.onvoiceschanged = prev;
    };
  }, []);

  const clearDeviceSpeech = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const clearAudioElement = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.pause();
      audio.src = '';
    }
  }, []);

  const stopAll = useCallback(() => {
    sessionTokenRef.current += 1;
    clearDeviceSpeech();
    clearAudioElement();
    segmentIndexRef.current = 0;
    setSectionProgress(0);
    setStatus('idle');
  }, [clearAudioElement, clearDeviceSpeech]);

  // Clean up object URLs only when unmounting
  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      sessionTokenRef.current += 1;
      clearDeviceSpeech();
      clearAudioElement();
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, [clearAudioElement, clearDeviceSpeech]);

  // Fetch or retrieve cached Studio audio URL
  const fetchStudioUrl = useCallback(
    async (index: number, voiceId: StudioVoiceId, styleId: NarrationStyleId): Promise<string> => {
      const section = sections[index];
      if (!section) throw new Error('Section not found.');
      const key = `${discovery.id}:${section.id}:${voiceId}:${styleId}`;
      const cached = cacheRef.current.get(key);
      if (cached) {
        // Refresh LRU position
        cacheRef.current.delete(key);
        cacheRef.current.set(key, cached);
        return cached;
      }

      const existingPromise = inflightRef.current.get(key);
      if (existingPromise) return existingPromise;

      const promise = (async () => {
        try {
          const res = await synthesizeSpeech({
            text: section.text,
            voiceId,
            styleId,
          });
          const objectUrl = createAudioObjectUrl(res.audioBase64, res.mimeType);
          cacheRef.current.set(key, objectUrl);
          while (cacheRef.current.size > MAX_CACHE_ENTRIES) {
            const oldestKey = cacheRef.current.keys().next().value;
            if (!oldestKey) break;
            const oldestUrl = cacheRef.current.get(oldestKey);
            if (oldestUrl) URL.revokeObjectURL(oldestUrl);
            cacheRef.current.delete(oldestKey);
          }
          return objectUrl;
        } finally {
          inflightRef.current.delete(key);
        }
      })();

      inflightRef.current.set(key, promise);
      return promise;
    },
    [discovery.id, sections]
  );

  // Forward ref so playSection can chain cleanly to the next section
  const playSectionRef = useRef<(index: number, forceEngine?: VoiceEngine) => void>(() => {});

  const playWithDeviceVoice = useCallback(
    (index: number, token: number, startSegment = 0) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setStatus('idle');
        setNotice('Audio playback is not supported in this browser.');
        return;
      }

      const section = sections[index];
      if (!section) {
        setStatus('idle');
        return;
      }

      setActiveEngineUsed('device');
      setStatus('playing');
      const segments = buildSentenceSegments(section.text, index === 0);
      if (!segments.length) {
        setStatus('idle');
        return;
      }

      const voice = resolveBrowserVoice(prefsRef.current.deviceVoiceURI);
      let cursor = Math.min(Math.max(0, startSegment), segments.length - 1);
      segmentIndexRef.current = cursor;

      const speakNext = () => {
        if (sessionTokenRef.current !== token) return;
        if (cursor >= segments.length) {
          setSectionProgress(1);
          if (index + 1 < sections.length) {
            pauseTimerRef.current = window.setTimeout(() => {
              if (sessionTokenRef.current !== token) return;
              playSectionRef.current(index + 1, 'device');
            }, 720);
          } else {
            setStatus('idle');
            setSectionProgress(0);
          }
          return;
        }

        const seg = segments[cursor];
        segmentIndexRef.current = cursor;
        setSectionProgress(cursor / segments.length);

        const utterance = new SpeechSynthesisUtterance(seg.text);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang;
        }
        // Keep browser delivery calm & natural without sounding sluggish or distorted
        utterance.rate = Math.min(1.25, Math.max(0.72, prefsRef.current.speed * 0.96));
        utterance.pitch = 0.98;

        utterance.onend = () => {
          if (sessionTokenRef.current !== token) return;
          cursor += 1;
          // Scale pause gently with speed so cadence stays natural
          const scaledPause = Math.round(seg.pauseAfterMs / Math.max(0.85, prefsRef.current.speed));
          pauseTimerRef.current = window.setTimeout(speakNext, scaledPause);
        };

        utterance.onerror = (event) => {
          if (sessionTokenRef.current !== token) return;
          if (event.error === 'canceled' || event.error === 'interrupted') return;
          setStatus('idle');
        };

        window.speechSynthesis.speak(utterance);
      };

      speakNext();
    },
    [sections]
  );

  const playSection = useCallback(
    async (index: number, forceEngine?: VoiceEngine) => {
      if (index < 0 || index >= sections.length) {
        stopAll();
        return;
      }

      sessionTokenRef.current += 1;
      const token = sessionTokenRef.current;
      clearDeviceSpeech();
      clearAudioElement();

      setSectionIndex(index);
      setSectionProgress(0);
      segmentIndexRef.current = 0;

      const desiredEngine: VoiceEngine =
        forceEngine ?? (isAuthenticated ? prefsRef.current.engine : 'device');

      if (desiredEngine === 'studio' && isAuthenticated) {
        setStatus('loading');
        setActiveEngineUsed('studio');
        setNotice(null);

        try {
          const url = await fetchStudioUrl(
            index,
            prefsRef.current.studioVoiceId,
            prefsRef.current.styleId
          );
          if (sessionTokenRef.current !== token) return;

          if (!audioRef.current) {
            audioRef.current = new Audio();
          }
          const audio = audioRef.current;
          audio.src = url;
          audio.playbackRate = prefsRef.current.speed;
          audio.preservesPitch = true;

          audio.ontimeupdate = () => {
            if (sessionTokenRef.current !== token || !audio.duration) return;
            setSectionProgress(Math.min(1, audio.currentTime / audio.duration));
          };

          audio.onended = () => {
            if (sessionTokenRef.current !== token) return;
            setSectionProgress(1);
            if (index + 1 < sections.length) {
              // Calm editorial pause between sections before continuing
              pauseTimerRef.current = window.setTimeout(() => {
                if (sessionTokenRef.current !== token) return;
                playSectionRef.current(index + 1, 'studio');
              }, 620);
            } else {
              setStatus('idle');
              setSectionProgress(0);
            }
          };

          audio.onerror = () => {
            if (sessionTokenRef.current !== token) return;
            setNotice('Switched to your device voice for smooth playback.');
            playWithDeviceVoice(index, token, 0);
          };

          await audio.play();
          if (sessionTokenRef.current !== token) {
            audio.pause();
            return;
          }
          setStatus('playing');

          // Silently prefetch the next section so transitions stay effortless
          if (index + 1 < sections.length) {
            fetchStudioUrl(
              index + 1,
              prefsRef.current.studioVoiceId,
              prefsRef.current.styleId
            ).catch(() => {});
          }
        } catch (err) {
          if (sessionTokenRef.current !== token) return;
          const msg = err instanceof Error ? err.message : '';
          setNotice(
            msg && /limit|wait/i.test(msg)
              ? `${msg} Continuing with your device voice.`
              : 'Studio voice is unavailable right now — using your device voice.'
          );
          playWithDeviceVoice(index, token, 0);
        }
        return;
      }

      setNotice(null);
      playWithDeviceVoice(index, token, 0);
    },
    [
      clearAudioElement,
      clearDeviceSpeech,
      fetchStudioUrl,
      isAuthenticated,
      playWithDeviceVoice,
      sections.length,
      stopAll,
    ]
  );

  useEffect(() => {
    playSectionRef.current = (idx: number, forceEngine?: VoiceEngine) => {
      void playSection(idx, forceEngine);
    };
  }, [playSection]);

  // Reset & autoplay immediately when opened for a discovery
  useEffect(() => {
    setSectionIndex(0);
    setSectionProgress(0);
    setNotice(null);
    void playSection(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discovery.id]);

  // Live speed updates while playing Studio audio
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = prefs.speed;
      audioRef.current.preservesPitch = true;
    }
  }, [prefs.speed]);

  const handleTogglePlayPause = () => {
    if (status === 'loading') return;

    if (status === 'playing') {
      if (activeEngineUsed === 'studio' && audioRef.current) {
        audioRef.current.pause();
        setStatus('paused');
      } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        sessionTokenRef.current += 1;
        clearDeviceSpeech();
        setStatus('paused');
      }
      return;
    }

    if (status === 'paused') {
      if (activeEngineUsed === 'studio' && audioRef.current && audioRef.current.src) {
        void audioRef.current.play().then(() => setStatus('playing'));
      } else {
        sessionTokenRef.current += 1;
        playWithDeviceVoice(sectionIndex, sessionTokenRef.current, segmentIndexRef.current);
      }
      return;
    }

    void playSection(sectionIndex);
  };

  const handleSelectEngine = (engine: VoiceEngine) => {
    const next = { ...prefs, engine };
    setPrefs(next);
    prefsRef.current = next;
    if (engine === 'studio' && !isAuthenticated) return;
    if (status !== 'idle') {
      void playSection(sectionIndex, engine);
    }
  };

  const handleSelectStudioVoice = (studioVoiceId: StudioVoiceId) => {
    const next: VoicePreferences = { ...prefs, engine: 'studio', studioVoiceId };
    setPrefs(next);
    prefsRef.current = next;
    if (isAuthenticated && status !== 'idle') {
      void playSection(sectionIndex, 'studio');
    }
  };

  const handleSelectStyle = (styleId: NarrationStyleId) => {
    const next: VoicePreferences = { ...prefs, engine: 'studio', styleId };
    setPrefs(next);
    prefsRef.current = next;
    if (isAuthenticated && status !== 'idle') {
      void playSection(sectionIndex, 'studio');
    }
  };

  const handleSelectDeviceVoice = (deviceVoiceURI: string) => {
    const next: VoicePreferences = { ...prefs, engine: 'device', deviceVoiceURI };
    setPrefs(next);
    prefsRef.current = next;
    if (status !== 'idle') {
      void playSection(sectionIndex, 'device');
    }
  };

  const handleSelectSpeed = (speed: number) => {
    const next: VoicePreferences = { ...prefs, speed };
    setPrefs(next);
    prefsRef.current = next;
    if (activeEngineUsed === 'studio' && audioRef.current) {
      audioRef.current.playbackRate = speed;
      audioRef.current.preservesPitch = true;
    } else if (activeEngineUsed === 'device' && status === 'playing') {
      sessionTokenRef.current += 1;
      clearDeviceSpeech();
      playWithDeviceVoice(sectionIndex, sessionTokenRef.current, segmentIndexRef.current);
    }
  };

  const currentSection = sections[sectionIndex] || sections[0];
  const currentStudioVoice =
    STUDIO_VOICE_LIST.find((v) => v.id === prefs.studioVoiceId) || STUDIO_VOICE_LIST[0];
  const currentStyle =
    NARRATION_STYLE_LIST.find((s) => s.id === prefs.styleId) || NARRATION_STYLE_LIST[0];
  const resolvedBrowserVoice = resolveBrowserVoice(prefs.deviceVoiceURI);
  const activeVoiceLabel =
    activeEngineUsed === 'studio' && isAuthenticated
      ? `${currentStudioVoice.name} · ${currentStyle.label}`
      : resolvedBrowserVoice
        ? getFriendlyBrowserVoiceName(resolvedBrowserVoice)
        : 'Device voice';

  return (
    <div
      role="region"
      aria-label="Article narration player"
      className="kv-dropdown-in mt-5 rounded-xl border border-[#C8D6CC] dark:border-[#2A3F35] bg-[#EEF5EF]/85 dark:bg-[#14221D] p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Transport & Status */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => void playSection(sectionIndex - 1)}
            disabled={sectionIndex === 0}
            aria-label="Previous section"
            className="p-2 rounded-lg text-[#3F4E48] dark:text-[#A6B8B0] hover:bg-[#DDE9DF] dark:hover:bg-[#1E312A] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleTogglePlayPause}
            aria-label={status === 'playing' ? 'Pause narration' : 'Play narration'}
            className="kv-btn-primary w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            {status === 'loading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : status === 'playing' ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void playSection(sectionIndex + 1)}
            disabled={sectionIndex >= sections.length - 1}
            aria-label="Next section"
            className="p-2 rounded-lg text-[#3F4E48] dark:text-[#A6B8B0] hover:bg-[#DDE9DF] dark:hover:bg-[#1E312A] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <div className="min-w-0 pl-1">
            <p className="text-xs font-semibold text-[#14201C] dark:text-[#EEF3F0] truncate flex items-center gap-1.5">
              {activeEngineUsed === 'studio' && isAuthenticated ? (
                <Sparkles className="w-3.5 h-3.5 text-[#B68523] dark:text-[#E9B949] shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#174C3C] dark:text-[#7FD1AE] shrink-0" />
              )}
              <span className="truncate">{currentSection?.label}</span>
              <span className="font-normal text-[#4E5D57] dark:text-[#9EB0A8] tabular-nums shrink-0">
                · {sectionIndex + 1}/{sections.length}
              </span>
            </p>
            <p className="text-[11px] text-[#4E5D57] dark:text-[#9EB0A8] truncate mt-0.5">
              {status === 'loading' ? 'Preparing narration…' : activeVoiceLabel}
            </p>
          </div>
        </div>

        {/* Right: Speed, Voice Settings, Close */}
        <div className="flex items-center gap-1.5">
          <div className="hidden sm:flex items-center bg-[#F8F7F2] dark:bg-[#0E1512] border border-[#DCE2DC] dark:border-[#24342D] rounded-lg p-0.5">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => handleSelectSpeed(spd)}
                className={`px-2 py-1 text-[11px] font-medium rounded-md tabular-nums transition-colors cursor-pointer ${
                  prefs.speed === spd
                    ? 'bg-[#174C3C] text-white'
                    : 'text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C] dark:hover:text-[#EEF3F0]'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setControlsOpen((v) => !v)}
            aria-expanded={controlsOpen}
            aria-label="Voice and pacing settings"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              controlsOpen
                ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#DDE9DF] dark:bg-[#1E312A] text-[#174C3C] dark:text-[#E9B949]'
                : 'border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#3F4E48] dark:text-[#B9C9C1] hover:border-[#174C3C] dark:hover:border-[#6CC39F]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">Voice</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopAll();
              onClose();
            }}
            aria-label="Stop and close audio player"
            className="p-1.5 rounded-lg text-[#4E5D57] dark:text-[#9EB0A8] hover:bg-[#DDE9DF] dark:hover:bg-[#1E312A] hover:text-[#14201C] dark:hover:text-[#EEF3F0] transition-colors cursor-pointer"
          >
            {status === 'playing' || status === 'loading' ? (
              <Square className="w-3.5 h-3.5" />
            ) : (
              <X className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Section Progress Track */}
      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
        {sections.map((sec, idx) => {
          const fill = idx < sectionIndex ? 1 : idx === sectionIndex ? sectionProgress : 0;
          return (
            <button
              key={sec.id}
              type="button"
              tabIndex={-1}
              onClick={() => void playSection(idx)}
              className="flex-1 h-1.5 rounded-full bg-[#D5E0D7] dark:bg-[#23342C] overflow-hidden cursor-pointer"
            >
              <div
                className="h-full bg-[#174C3C] dark:bg-[#E9B949] origin-left transition-transform duration-200"
                style={{ transform: `scaleX(${fill})` }}
              />
            </button>
          );
        })}
      </div>

      {notice && (
        <p className="mt-2.5 text-[11px] text-[#7A5610] dark:text-[#E9B949]">{notice}</p>
      )}

      {/* Expandable Voice, Tone & Speed Panel */}
      {controlsOpen && (
        <div className="kv-dropdown-in mt-4 pt-4 border-t border-[#D3DFD6] dark:border-[#24382F] space-y-4">
          {/* Mobile speed row */}
          <div className="sm:hidden">
            <p className="text-[11px] font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-2">
              Reading pace
            </p>
            <div className="flex items-center gap-1.5">
              {SPEED_OPTIONS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => handleSelectSpeed(spd)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg border tabular-nums cursor-pointer ${
                    prefs.speed === spd
                      ? 'bg-[#174C3C] border-[#174C3C] text-white'
                      : 'border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#4E5D57] dark:text-[#9EB0A8]'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>
          </div>

          {/* Engine toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2] dark:bg-[#0E1512] p-0.5">
              <button
                type="button"
                onClick={() => handleSelectEngine('studio')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  prefs.engine === 'studio'
                    ? 'bg-[#174C3C] text-white'
                    : 'text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Studio Voice
              </button>
              <button
                type="button"
                onClick={() => handleSelectEngine('device')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  prefs.engine === 'device'
                    ? 'bg-[#174C3C] text-white'
                    : 'text-[#4E5D57] dark:text-[#9EB0A8] hover:text-[#174C3C]'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" />
                Device Voice
              </button>
            </div>

            {prefs.engine === 'studio' && !isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  onSignIn().catch(() => {});
                }}
                className="text-xs font-medium text-[#174C3C] dark:text-[#E9B949] hover:underline cursor-pointer"
              >
                Sign in with Google for Studio Voice
              </button>
            )}
          </div>

          {/* Studio voices & tone presets */}
          {prefs.engine === 'studio' && (
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-2">
                  Narrator
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {STUDIO_VOICE_LIST.map((voice) => {
                    const selected = prefs.studioVoiceId === voice.id;
                    return (
                      <button
                        key={voice.id}
                        type="button"
                        onClick={() => handleSelectStudioVoice(voice.id)}
                        className={`text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                          selected
                            ? 'border-[#174C3C] dark:border-[#E9B949] bg-[#F8F7F2] dark:bg-[#192B24]'
                            : 'border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2]/60 dark:bg-[#0E1512]/60 hover:border-[#174C3C]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#14201C] dark:text-[#EEF3F0]">
                            {voice.name}
                          </span>
                          {selected && (
                            <Check className="w-3.5 h-3.5 text-[#174C3C] dark:text-[#E9B949]" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#4E5D57] dark:text-[#9EB0A8] mt-0.5">
                          {voice.register} · {voice.tone}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-2">
                  Tone & cadence
                </p>
                <div className="flex flex-wrap gap-2">
                  {NARRATION_STYLE_LIST.map((style) => {
                    const selected = prefs.styleId === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        title={style.description}
                        onClick={() => handleSelectStyle(style.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#174C3C] bg-[#174C3C] text-white'
                            : 'border-[#DCE2DC] dark:border-[#24342D] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#3F4E48] dark:text-[#B9C9C1] hover:border-[#174C3C]'
                        }`}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Device voice selector */}
          {prefs.engine === 'device' && (
            <div>
              <label
                htmlFor="device-voice-select"
                className="block text-[11px] font-medium text-[#4E5D57] dark:text-[#9EB0A8] mb-1.5"
              >
                Best natural voices on this device
              </label>
              <select
                id="device-voice-select"
                value={resolvedBrowserVoice?.voiceURI || ''}
                onChange={(e) => handleSelectDeviceVoice(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#C8D2C9] dark:border-[#2E4239] bg-[#F8F7F2] dark:bg-[#0E1512] text-[#14201C] dark:text-[#EEF3F0]"
              >
                {browserVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {getFriendlyBrowserVoiceName(v)} ({v.lang})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#4E5D57] dark:text-[#9EB0A8] mt-1.5">
                Reads sentence by sentence with gentle pauses between ideas. Sign in for Studio AI narration.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

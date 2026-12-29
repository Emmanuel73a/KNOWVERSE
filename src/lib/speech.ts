import type { Discovery } from '../types';

export type StudioVoiceId = 'aoede' | 'charon' | 'kore' | 'zephyr' | 'orus';
export type NarrationStyleId = 'documentary' | 'conversational' | 'calm' | 'crisp';
export type VoiceEngine = 'studio' | 'device';

export interface StudioVoiceMeta {
  id: StudioVoiceId;
  name: string;
  register: string;
  tone: string;
  description: string;
}

export interface NarrationStyleMeta {
  id: NarrationStyleId;
  label: string;
  description: string;
}

export interface VoicePreferences {
  engine: VoiceEngine;
  studioVoiceId: StudioVoiceId;
  styleId: NarrationStyleId;
  deviceVoiceURI: string;
  speed: number;
}

export interface NarrationSection {
  id: string;
  label: string;
  text: string;
}

export interface SpeechSegment {
  text: string;
  pauseAfterMs: number;
}

export const STUDIO_VOICE_LIST: StudioVoiceMeta[] = [
  {
    id: 'aoede',
    name: 'Aoede',
    register: 'Warm mezzo',
    tone: 'Relaxed & engaging',
    description: 'Effortless essay narration with natural conversational warmth.',
  },
  {
    id: 'charon',
    name: 'Charon',
    register: 'Deep baritone',
    tone: 'Calm documentary',
    description: 'Measured, resonant storytelling built for deep ideas.',
  },
  {
    id: 'kore',
    name: 'Kore',
    register: 'Poised alto',
    tone: 'Clear & authoritative',
    description: 'Steady editorial delivery with crisp pronunciation.',
  },
  {
    id: 'zephyr',
    name: 'Zephyr',
    register: 'Bright soprano',
    tone: 'Inviting storyteller',
    description: 'Radiant, approachable cadence for lively reading.',
  },
  {
    id: 'orus',
    name: 'Orus',
    register: 'Grounded baritone',
    tone: 'Steady mentor',
    description: 'Calm, deliberate pacing with reassuring clarity.',
  },
];

export const NARRATION_STYLE_LIST: NarrationStyleMeta[] = [
  {
    id: 'documentary',
    label: 'Documentary',
    description: 'Measured, reflective cadence with gentle pauses.',
  },
  {
    id: 'conversational',
    label: 'Conversational',
    description: 'Warm, natural rhythm like speaking to a friend.',
  },
  {
    id: 'calm',
    label: 'Calm',
    description: 'Slower, soothing pace with longer sentence breaths.',
  },
  {
    id: 'crisp',
    label: 'Lecture',
    description: 'Articulate, steady pacing for dense terminology.',
  },
];

export const SPEED_OPTIONS = [0.8, 0.9, 1.0, 1.1, 1.25] as const;

const PREFS_STORAGE_KEY = 'knowverse.voicePrefs.v1';

export const DEFAULT_VOICE_PREFS: VoicePreferences = {
  engine: 'studio',
  studioVoiceId: 'aoede',
  styleId: 'documentary',
  deviceVoiceURI: '',
  speed: 0.9,
};

export function loadVoicePreferences(): VoicePreferences {
  if (typeof window === 'undefined') return DEFAULT_VOICE_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_PREFS;
    const parsed = JSON.parse(raw) as Partial<VoicePreferences>;
    const validVoice = STUDIO_VOICE_LIST.some((v) => v.id === parsed.studioVoiceId);
    const validStyle = NARRATION_STYLE_LIST.some((s) => s.id === parsed.styleId);
    const speed =
      typeof parsed.speed === 'number' && parsed.speed >= 0.7 && parsed.speed <= 1.35
        ? parsed.speed
        : DEFAULT_VOICE_PREFS.speed;
    return {
      engine: parsed.engine === 'device' ? 'device' : 'studio',
      studioVoiceId: validVoice ? parsed.studioVoiceId! : DEFAULT_VOICE_PREFS.studioVoiceId,
      styleId: validStyle ? parsed.styleId! : DEFAULT_VOICE_PREFS.styleId,
      deviceVoiceURI: typeof parsed.deviceVoiceURI === 'string' ? parsed.deviceVoiceURI : '',
      speed,
    };
  } catch {
    return DEFAULT_VOICE_PREFS;
  }
}

export function saveVoicePreferences(prefs: VoicePreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

const NOVELTY_VOICE_PATTERN =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|fred|good news|hysterical|jester|junior|organ|pipe organ|ralph|superstar|trinoids|whisper|wobble|zarvox|espeak|compact)\b/i;

function scoreBrowserVoice(voice: SpeechSynthesisVoice): number {
  const name = voice.name || '';
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.startsWith('en')) return -1000;
  if (NOVELTY_VOICE_PATTERN.test(name)) return -500;

  let score = 0;
  // Prefer modern neural / natural cloud & OS voices
  if (/natural|online/i.test(name)) score += 120;
  if (/premium/i.test(name)) score += 110;
  if (/enhanced|neural/i.test(name)) score += 95;
  if (/google uk english female/i.test(name)) score += 78;
  if (/google uk english male/i.test(name)) score += 76;
  if (/google us english/i.test(name)) score += 70;
  if (/aria|jenny|sonia|libby|ava|zoe|allison|serena|daniel|oliver|ryan|brian|samantha|karen|moira|tessa/i.test(name)) {
    score += 45;
  }
  if (/microsoft/i.test(name)) score += 20;
  if (/en-gb|en-us|en-au|en-ie|en-gh/i.test(lang)) score += 12;
  if (voice.default) score += 5;
  if (!voice.localService) score += 4;
  return score;
}

export function getRankedBrowserVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return [];

  const english = all
    .map((voice) => ({ voice, score: scoreBrowserVoice(voice) }))
    .filter((entry) => entry.score > -200)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.voice);

  return english.length > 0 ? english : all.slice(0, 8);
}

export function resolveBrowserVoice(preferredURI?: string): SpeechSynthesisVoice | null {
  const ranked = getRankedBrowserVoices();
  if (!ranked.length) return null;
  if (preferredURI) {
    const match = ranked.find((v) => v.voiceURI === preferredURI);
    if (match) return match;
  }
  return ranked[0];
}

export function getFriendlyBrowserVoiceName(voice: SpeechSynthesisVoice): string {
  return (voice.name || 'Device voice')
    .replace(/^Microsoft\s+/i, '')
    .replace(/^Apple\s+/i, '')
    .replace(/\s*\(Enhanced\)/i, ' · Enhanced')
    .replace(/\s*\(Premium\)/i, ' · Premium')
    .replace(/\s*Online\s*\(Natural\)\s*-\s*/i, ' · Natural ')
    .replace(/\s*-\s*English\s*\([^)]+\)/i, '')
    .trim();
}

/**
 * Cleans written text so spoken synthesis pauses cleanly instead of racing through symbols.
 */
export function normalizeForSpeech(text: string): string {
  return text
    .replace(/[*_`~#]+/g, '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s*;\s*/g, ', ')
    .replace(/\s*\.\.\.\s*/g, '… ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Breaks a discovery into natural, bite-sized sections for fast time-to-first-audio
 * and safe serverless WAV payload sizes (well under Netlify's 6 MB response cap).
 */
export function buildNarrationSections(discovery: Discovery): NarrationSection[] {
  const MAX_SECTION_CHARS = 720;
  const sections: NarrationSection[] = [];

  const introText = `${discovery.title}. ${discovery.concept}`.trim();
  sections.push({
    id: 'intro',
    label: 'Introduction',
    text: introText.slice(0, 880),
  });

  const paragraphs = discovery.deepExplanation
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  let buffer = '';
  let sectionIdx = 1;
  const flush = () => {
    const trimmed = buffer.trim();
    if (!trimmed) return;
    sections.push({
      id: `section-${sectionIdx}`,
      label: `Part ${sectionIdx}`,
      text: trimmed,
    });
    sectionIdx += 1;
    buffer = '';
  };

  for (const para of paragraphs) {
    if (para.length > MAX_SECTION_CHARS) {
      flush();
      const sentences = para.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [para];
      for (const sentence of sentences) {
        const cleanSentence = sentence.trim();
        if (!cleanSentence) continue;
        if (buffer && buffer.length + cleanSentence.length + 1 > MAX_SECTION_CHARS) {
          flush();
        }
        buffer = buffer ? `${buffer} ${cleanSentence}` : cleanSentence;
      }
      flush();
      continue;
    }

    if (buffer && buffer.length + para.length + 2 > MAX_SECTION_CHARS) {
      flush();
    }
    buffer = buffer ? `${buffer}\n\n${para}` : para;
  }
  flush();

  if (discovery.whyItMatters && discovery.whyItMatters.trim()) {
    sections.push({
      id: 'takeaway',
      label: 'Why It Matters',
      text: `Why it matters. ${discovery.whyItMatters.trim()}`.slice(0, 880),
    });
  }

  return sections;
}

/**
 * Splits a section into short sentence segments with deliberate editorial pause durations.
 * Prevents rushed wall-of-sound delivery and Chrome's ~15-second SpeechSynthesis bug.
 */
export function buildSentenceSegments(text: string, isIntro = false): SpeechSegment[] {
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const segments: SpeechSegment[] = [];

  paragraphs.forEach((para, pIdx) => {
    const rawSentences = para.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [para];
    rawSentences.forEach((raw, sIdx) => {
      const cleaned = normalizeForSpeech(raw);
      if (!cleaned) return;
      const isLastInPara = sIdx === rawSentences.length - 1;
      const isLastPara = pIdx === paragraphs.length - 1;
      let pauseAfterMs = 340;
      if (isIntro && sIdx === 0) pauseAfterMs = 560;
      else if (isLastInPara && !isLastPara) pauseAfterMs = 680;
      else if (isLastInPara && isLastPara) pauseAfterMs = 500;
      else if (cleaned.endsWith('?') || cleaned.endsWith('!')) pauseAfterMs = 420;
      else if (cleaned.length > 130) pauseAfterMs = 440;

      // Further break very long single sentences (>210 chars) at commas to stay natural
      if (cleaned.length > 210) {
        const clauses = cleaned.match(/[^,]+,?\s*/g) || [cleaned];
        let chunk = '';
        clauses.forEach((clause, cIdx) => {
          const piece = clause.trim();
          if (!piece) return;
          if (chunk && chunk.length + piece.length + 1 > 165) {
            segments.push({ text: chunk, pauseAfterMs: 180 });
            chunk = piece;
          } else {
            chunk = chunk ? `${chunk} ${piece}` : piece;
          }
          if (cIdx === clauses.length - 1 && chunk) {
            segments.push({ text: chunk, pauseAfterMs });
          }
        });
      } else {
        segments.push({ text: cleaned, pauseAfterMs });
      }
    });
  });

  return segments;
}

/**
 * Instant, slow, clear pronunciation for IPA/word headers using the best local voice.
 */
export function pronounceTermSlowly(term: string, preferredURI?: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(normalizeForSpeech(term));
  const bestVoice = resolveBrowserVoice(preferredURI);
  if (bestVoice) {
    utterance.voice = bestVoice;
    utterance.lang = bestVoice.lang;
  }
  utterance.rate = 0.78;
  utterance.pitch = 0.99;
  window.speechSynthesis.speak(utterance);
}

/**
 * Safely decodes a base64 audio string into a browser Blob URL.
 */
export function createAudioObjectUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

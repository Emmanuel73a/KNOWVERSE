import { GoogleGenAI } from '@google/genai';
import {
  AI_REQUEST_TIMEOUT_MS,
  ConcurrencyLimiter,
  cleanString,
  hasOwn,
  isPlainObject,
  sanitizePlainObject,
  withTimeout,
} from './security.ts';
import { normalizeGeminiError, type ApiResult } from './discover.ts';

const MAX_TTS_INPUT_CHARS = 900;
const MAX_TTS_AUDIO_BYTES = 4_200_000; // Stays safely under Netlify Functions' 6 MB JSON payload limit
const TTS_ALLOWED_MIME = new Set(['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/ogg']);
const ttsConcurrency = new ConcurrencyLimiter(4);

// Curated editorial voices modeled after calm, expressive documentary & audiobook narration
export const STUDIO_VOICES: Record<
  string,
  { geminiVoice: string; label: string; language: string; defaultStyle: string }
> = {
  charon: {
    geminiVoice: 'Charon',
    label: 'Charon',
    language: 'en-US',
    defaultStyle:
      'Calm, warm, unhurried documentary narrator with a resonant lower register. Speak at a thoughtful, measured pace with gentle pauses after commas and periods, natural breathing, and subtle curiosity. Never rush.',
  },
  aoede: {
    geminiVoice: 'Aoede',
    label: 'Aoede',
    language: 'en-US',
    defaultStyle:
      'Warm, effortless, articulate essay narrator with relaxed, conversational phrasing. Keep an unhurried, inviting cadence with soft pauses between ideas and gentle melodic variation so it feels engaging, never robotic or rushed.',
  },
  kore: {
    geminiVoice: 'Kore',
    label: 'Kore',
    language: 'en-US',
    defaultStyle:
      'Composed, clear, poised editorial reader with steady warmth and authority. Read deliberately at a comfortable listening pace, giving key terms subtle emphasis and allowing natural beats at punctuation.',
  },
  zephyr: {
    geminiVoice: 'Zephyr',
    label: 'Zephyr',
    language: 'en-US',
    defaultStyle:
      'Bright, clear, welcoming storyteller with natural warmth and expressive inflection. Maintain a relaxed, easy-to-follow pace with crisp enunciation and thoughtful pauses between clauses.',
  },
  orus: {
    geminiVoice: 'Orus',
    label: 'Orus',
    language: 'en-US',
    defaultStyle:
      'Steady, grounded, contemplative mentor with a rich lower-middle voice. Speak slowly and deliberately with reassuring calm, crisp diction, and purposeful pauses between thoughts.',
  },
};

export const NARRATION_STYLES: Record<string, string> = {
  documentary:
    'Measured, reflective documentary pacing (calm and unhurried). Pause briefly at commas and em-dashes, let key ideas land with quiet emphasis, and vary pitch subtly to keep the listener engaged.',
  conversational:
    'Warm, natural, engaging conversation as if explaining a fascinating idea to a friend over tea. Relaxed cadence, lively but never rushed, gentle rise and fall in tone.',
  calm:
    'Slow, soothing, meditative reading pace with soft phrasing, generous pauses after each sentence, and warm, reassuring delivery.',
  crisp:
    'Clear, articulate, well-paced lecture delivery—steady and intelligent, giving unfamiliar terms careful pronunciation without rushing.',
};

let cachedAudioAi: GoogleGenAI | null = null;
let cachedKey = '';

// Dedicated module-scope client configured for v1beta (required for Gemini TTS models)
function getAudioGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured on the server.'),
      { status: 503, publicMessage: 'Studio narration is not configured on the server yet.' }
    );
  }
  if (!cachedAudioAi || cachedKey !== apiKey) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = apiKey;
  }
  return cachedAudioAi;
}

/**
 * Normalizes written prose for natural spoken rhythm ("write for the ear, not the eye").
 * Preserves punctuation cues that guide Gemini TTS pauses without altering meaning.
 */
function prepareSpokenText(raw: string): string {
  return raw
    // Strip markdown emphasis / inline backticks that confuse pronunciation
    .replace(/[*_`~#]+/g, '')
    // Replace slashes inside IPA or paired terms with gentle separation
    .replace(/\s*[—–]\s*/g, ' — ')
    .replace(/\s*\.\.\.\s*/g, '… ')
    // Add natural spacing around paragraph breaks so the narrator takes a breath
    .replace(/\n{2,}/g, '. \n\n')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\.\s*\./g, '.')
    .trim();
}

export async function handleSynthesizeSpeech(rawInput: unknown): Promise<ApiResult> {
  if (!isPlainObject(rawInput)) {
    return { status: 400, body: { error: 'Invalid request body.' } };
  }
  const input = sanitizePlainObject(rawInput);

  const cleanedText = cleanString(input.text, MAX_TTS_INPUT_CHARS, { allowNewlines: true });
  if (!cleanedText || cleanedText.length < 2) {
    return { status: 400, body: { error: 'Text to narrate is required.' } };
  }

  const voiceId =
    input.voiceId === undefined || input.voiceId === ''
      ? 'aoede'
      : cleanString(input.voiceId, 24)?.toLowerCase() || '';
  if (!voiceId || !hasOwn(STUDIO_VOICES, voiceId)) {
    return { status: 400, body: { error: 'Please select a valid narration voice.' } };
  }

  const styleId =
    input.styleId === undefined || input.styleId === ''
      ? 'documentary'
      : cleanString(input.styleId, 24)?.toLowerCase() || '';
  if (!styleId || !hasOwn(NARRATION_STYLES, styleId)) {
    return { status: 400, body: { error: 'Please select a valid narration style.' } };
  }

  const voice = STUDIO_VOICES[voiceId];
  const styleCue = NARRATION_STYLES[styleId];
  const spokenText = prepareSpokenText(cleanedText);
  if (!spokenText) {
    return { status: 400, body: { error: 'Nothing readable found in the supplied text.' } };
  }

  try {
    const audioAi = getAudioGeminiClient();
    const styleDirective = `${voice.defaultStyle} ${styleCue}`;

    const interaction = await ttsConcurrency.run(() =>
      withTimeout(
        audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: spokenText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: styleDirective,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: voice.language,
                voice: voice.geminiVoice,
              },
            ],
          },
          store: false,
        } as Parameters<typeof audioAi.interactions.create>[0]),
        AI_REQUEST_TIMEOUT_MS,
        'Audio narration took too long to generate. Please try again.'
      )
    );

    const outputAudio = (
      interaction as { output_audio?: { data?: string; mime_type?: string } }
    )?.output_audio;

    if (!outputAudio?.data || typeof outputAudio.data !== 'string') {
      return {
        status: 502,
        body: { error: 'The voice service returned an empty audio clip. Please try again.' },
      };
    }

    // Approximate decoded size from base64 length before returning
    const approxBytes = Math.floor((outputAudio.data.length * 3) / 4);
    if (approxBytes > MAX_TTS_AUDIO_BYTES) {
      return {
        status: 502,
        body: { error: 'The generated audio clip exceeded the safe size limit. Please try a shorter section.' },
      };
    }

    const rawMime = typeof outputAudio.mime_type === 'string'
      ? outputAudio.mime_type.split(';')[0].trim().toLowerCase()
      : 'audio/wav';
    const safeMime = TTS_ALLOWED_MIME.has(rawMime) ? rawMime : 'audio/wav';

    return {
      status: 200,
      body: {
        audioBase64: outputAudio.data,
        mimeType: safeMime,
        voiceId,
        styleId,
      },
    };
  } catch (err) {
    return normalizeGeminiError(err, 'Unable to generate studio narration right now.');
  }
}

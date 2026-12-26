/**
 * Shared Natural Neural Voice Service for StudyFlow AI
 * Strictly enforces the user's Permanent Voice Lock and separates the
 * locked English AI Teacher voice from the dedicated Telugu AI Teacher voice.
 */

import {
  LockedTtsVoiceName,
  LockedVoiceSpeed,
  resolveLockedVoiceForSpeech,
  updateLockedVoiceSettings,
} from './voiceLockService';

export type NaturalVoiceSpeed = LockedVoiceSpeed;
export type NaturalVoiceName = LockedTtsVoiceName;

export interface SpeakNaturalOptions {
  language?: string;
  speed?: NaturalVoiceSpeed;
  /** Optional explicit track override ('english' | 'telugu') — defaults to auto/locked setting. */
  forceTrack?: 'english' | 'telugu';
  /** Ignored while Permanent Voice Lock is active unless bypassLock is explicitly true (e.g. preview). */
  voiceName?: NaturalVoiceName;
  bypassLock?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

const audioBlobUrlCache = new Map<string, string>();
const MAX_CACHE_SIZE = 40;

let activeAudioEl: HTMLAudioElement | null = null;
let activeAbortCtrl: AbortController | null = null;
let activeSessionId = 0;
let serverTtsCooldownUntilMs = 0;

function speedToRate(speed?: NaturalVoiceSpeed): number {
  if (speed === 'slow') return 0.86;
  if (speed === 'fast') return 1.18;
  return 1.0;
}

function cleanSpeechText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*#`_~>•|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1400);
}

function storeInCache(key: string, url: string): void {
  if (audioBlobUrlCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = audioBlobUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = audioBlobUrlCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      audioBlobUrlCache.delete(oldestKey);
    }
  }
  audioBlobUrlCache.set(key, url);
}

export function stopNaturalVoice(): void {
  activeSessionId += 1;
  if (activeAbortCtrl) {
    try {
      activeAbortCtrl.abort();
    } catch {
      // ignore
    }
    activeAbortCtrl = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function pauseNaturalVoice(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
    } catch {
      // ignore
    }
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.pause();
    } catch {
      // ignore
    }
  }
}

export function resumeNaturalVoice(): void {
  if (activeAudioEl) {
    try {
      void activeAudioEl.play();
    } catch {
      // ignore
    }
    return;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }
  }
}

export function pickLockedBrowserVoice(
  locale: string,
  savedVoiceName: string,
  track: 'english' | 'telugu'
): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return undefined;

  // 1. Always prefer the exact previously locked device voice so it never shifts randomly
  if (savedVoiceName) {
    const exactLocked = voices.find((v) => v.name === savedVoiceName);
    if (exactLocked) return exactLocked;
  }

  // 2. Otherwise pick the single highest-clarity voice and lock it once for consistency
  const langPrefix = locale.slice(0, 2).toLowerCase();
  const exact = voices.filter((v) => v.lang.toLowerCase() === locale.toLowerCase());
  const prefix = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const pool = exact.length ? exact : prefix;
  if (!pool.length) return undefined;

  const qualityScore = (v: SpeechSynthesisVoice) => {
    const n = v.name.toLowerCase();
    let score = 0;
    if (/natural|neural|wavenet|online/.test(n)) score += 5;
    if (/google|microsoft/.test(n)) score += 3;
    if (/neerja|heera|shruti|mohan|prabhat|samantha|ava|aria|zira|rishi|veena/.test(n)) score += 2;
    if (v.localService === false) score += 1;
    return score;
  };
  const chosen = [...pool].sort((a, b) => qualityScore(b) - qualityScore(a))[0];

  if (chosen && !savedVoiceName) {
    updateLockedVoiceSettings(
      track === 'telugu'
        ? { teluguBrowserVoiceName: chosen.name }
        : { englishBrowserVoiceName: chosen.name },
      { userExplicitChange: true }
    );
  }
  return chosen;
}

function playBrowserFallback(
  text: string,
  sessionId: number,
  resolved: ReturnType<typeof resolveLockedVoiceForSpeech>,
  opts: SpeakNaturalOptions
): void {
  if (sessionId !== activeSessionId) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const locale = resolved.track === 'telugu' ? 'te-IN' : 'en-IN';
    utter.lang = locale;
    const preferred = pickLockedBrowserVoice(locale, resolved.browserVoiceName, resolved.track);
    if (preferred) utter.voice = preferred;
    utter.rate = speedToRate(resolved.speed);
    utter.pitch = resolved.pitch;
    utter.onstart = () => {
      if (sessionId === activeSessionId) opts.onStart?.();
    };
    utter.onend = () => {
      if (sessionId === activeSessionId) opts.onEnd?.();
    };
    utter.onerror = () => {
      if (sessionId === activeSessionId) {
        opts.onError?.();
        opts.onEnd?.();
      }
    };
    window.speechSynthesis.speak(utter);
  } catch {
    opts.onEnd?.();
  }
}

export async function speakClearVoice(
  rawText: string,
  opts: SpeakNaturalOptions = {}
): Promise<void> {
  const clean = cleanSpeechText(rawText);
  if (!clean) {
    opts.onEnd?.();
    return;
  }

  stopNaturalVoice();
  const sessionId = activeSessionId;

  const resolved = resolveLockedVoiceForSpeech({
    text: clean,
    languageHint: opts.language,
    forceTrack: opts.forceTrack,
    overrideSpeed: opts.speed,
  });

  const voiceName = opts.bypassLock && opts.voiceName ? opts.voiceName : resolved.voiceName;
  const speed = resolved.speed;
  const languageMode = resolved.languageMode;
  const rate = speedToRate(speed);
  const cacheKey = `${resolved.track}:${voiceName}:${languageMode}:${speed}:${clean.slice(0, 180)}:${clean.length}`;

  const playUrl = async (url: string) => {
    if (sessionId !== activeSessionId) return;
    const audio = new Audio(url);
    audio.playbackRate = rate;
    activeAudioEl = audio;
    audio.onplay = () => {
      if (sessionId === activeSessionId) opts.onStart?.();
    };
    audio.onended = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      if (sessionId === activeSessionId) opts.onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudioEl === audio) activeAudioEl = null;
      playBrowserFallback(clean, sessionId, resolved, opts);
    };
    try {
      await audio.play();
    } catch {
      if (activeAudioEl === audio) activeAudioEl = null;
      playBrowserFallback(clean, sessionId, resolved, opts);
    }
  };

  const cachedUrl = audioBlobUrlCache.get(cacheKey);
  if (cachedUrl) {
    opts.onStart?.();
    await playUrl(cachedUrl);
    return;
  }

  if (Date.now() < serverTtsCooldownUntilMs) {
    opts.onStart?.();
    playBrowserFallback(clean, sessionId, resolved, opts);
    return;
  }

  const ctrl = new AbortController();
  activeAbortCtrl = ctrl;
  opts.onStart?.();

  try {
    const resp = await fetch('/api/voice-tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        text: clean,
        languageMode,
        speed,
        voiceName,
        styleOverride: resolved.lockedStylePrompt,
      }),
    });
    if (sessionId !== activeSessionId) return;
    if (resp.status === 429) {
      serverTtsCooldownUntilMs = Date.now() + 10 * 60_000;
      playBrowserFallback(clean, sessionId, resolved, opts);
      return;
    }
    if (!resp.ok) {
      throw new Error(`TTS failed (${resp.status})`);
    }
    const data = (await resp.json()) as {
      audioBase64?: string;
      mimeType?: string;
      fallback?: string;
      quotaExceeded?: boolean;
    };
    if (sessionId !== activeSessionId) return;
    if (data.fallback === 'browser' || data.quotaExceeded || !data.audioBase64) {
      if (data.quotaExceeded) {
        serverTtsCooldownUntilMs = Date.now() + 10 * 60_000;
      }
      playBrowserFallback(clean, sessionId, resolved, opts);
      return;
    }

    const byteChars = atob(data.audioBase64);
    const bytes = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      bytes[i] = byteChars.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
    const url = URL.createObjectURL(blob);
    storeInCache(cacheKey, url);
    await playUrl(url);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return;
    if (sessionId !== activeSessionId) return;
    playBrowserFallback(clean, sessionId, resolved, opts);
  } finally {
    if (activeAbortCtrl === ctrl) activeAbortCtrl = null;
  }
}

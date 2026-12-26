import { LanguageCode } from '../i18n/types';

export type MicPreference = 'unset' | 'allowed' | 'denied';
export type BrowserMicState = 'granted' | 'denied' | 'prompt' | 'unsupported';

const MIC_PREF_KEY = 'studyflow_mic_permission_v1';

export function getMicPreference(): MicPreference {
  try {
    const val = localStorage.getItem(MIC_PREF_KEY);
    if (val === 'allowed' || val === 'denied') return val;
  } catch {
    // ignore storage errors
  }
  return 'unset';
}

export function setMicPreference(pref: MicPreference): void {
  try {
    localStorage.setItem(MIC_PREF_KEY, pref);
    window.dispatchEvent(new CustomEvent('studyflow-mic-pref-changed', { detail: pref }));
  } catch {
    // ignore storage errors
  }
}

export async function queryBrowserMicState(): Promise<BrowserMicState> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return 'unsupported';
  }
  try {
    if (navigator.permissions?.query) {
      const status = await navigator.permissions.query({
        name: 'microphone' as PermissionName,
      });
      if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
        return status.state;
      }
    }
  } catch {
    // Some browsers (e.g. Safari) don't support microphone in permissions.query
  }
  return 'prompt';
}

export interface MicRequestResult {
  ok: boolean;
  stream?: MediaStream;
  error?: string;
  denied?: boolean;
}

export async function requestBrowserMicrophoneStream(): Promise<MicRequestResult> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return {
      ok: false,
      error: 'Microphone access is not supported in this browser or context.',
    };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    setMicPreference('allowed');
    return { ok: true, stream };
  } catch (err) {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setMicPreference('denied');
      return {
        ok: false,
        denied: true,
        error:
          'Microphone permission was blocked. Please click Allow in your browser address bar or enable Microphone Access in Settings.',
      };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return {
        ok: false,
        error: 'No microphone was found on this device. Connect a microphone and try again.',
      };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return {
        ok: false,
        error: 'Your microphone is currently in use by another app. Close it and try again.',
      };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Could not access the microphone.',
    };
  }
}

export function stopMediaStream(stream: MediaStream | null | undefined): void {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // ignore
    }
  });
}

export function getBestAudioRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Could not read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export async function transcribeAudioBlob(
  blob: Blob,
  language: LanguageCode | string
): Promise<string> {
  const base64 = await blobToBase64(blob);
  if (!base64) throw new Error('Recorded audio was empty.');
  const resp = await fetch('/api/transcribe-voice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      audioBase64: base64,
      mimeType: blob.type || 'audio/webm',
      language,
    }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data?.error || 'Could not transcribe your voice.');
  }
  return typeof data?.transcript === 'string' ? data.transcript.trim() : '';
}

export function getBcp47SpeechLocale(lang: LanguageCode | string): string {
  const map: Record<string, string> = {
    en: 'en-IN',
    hi: 'hi-IN',
    te: 'te-IN',
    ta: 'ta-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
    mr: 'mr-IN',
    bn: 'bn-IN',
    gu: 'gu-IN',
    pa: 'pa-IN',
    ur: 'ur-PK',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    ar: 'ar-SA',
    zh: 'zh-CN',
    ja: 'ja-JP',
    ko: 'ko-KR',
    pt: 'pt-BR',
    ru: 'ru-RU',
  };
  return map[lang] || 'en-US';
}

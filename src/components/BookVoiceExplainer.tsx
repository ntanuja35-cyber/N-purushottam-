import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  BookOpen,
  Check,
  Loader2,
  Mic,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { APBookSpec } from '../data/apBooksCatalog';
import { AP_CURRICULUM_TIERS } from '../data/apSyllabus';
import { getLanguageMeta, SUPPORTED_LANGUAGES } from '../i18n/languages';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import { CurriculumTierId } from '../types/study';

interface BookVoiceExplainerProps {
  tierId: CurriculumTierId;
  books: APBookSpec[];
  selectedBook: APBookSpec | null;
  onSelectBook: (bookId: string) => void;
  language: LanguageCode;
  onSaveAsNote?: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

interface BookExplanationResult {
  transcript?: string;
  headline: string;
  summary: string;
  keyPoints: string[];
  examTip: string;
  spokenScript: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

const EXTRA_VOICE_LANGUAGES = [
  { code: 'ur', label: 'اردو · Urdu', bcp47: 'ur-IN' },
  { code: 'sa', label: 'संस्कृतम् · Sanskrit', bcp47: 'sa-IN' },
  { code: 'or', label: 'ଓଡ଼ିଆ · Odia', bcp47: 'or-IN' },
] as const;

function resolveSpeechLocale(langCode: string): string {
  const extra = EXTRA_VOICE_LANGUAGES.find((l) => l.code === langCode);
  if (extra) return extra.bcp47;
  if (langCode === 'en') return 'en-IN';
  return getLanguageMeta(langCode).bcp47;
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function BookVoiceExplainer({
  tierId,
  books,
  selectedBook,
  onSelectBook,
  language,
  onSaveAsNote,
}: BookVoiceExplainerProps) {
  const st = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;
  const activeBook = selectedBook || books[0] || null;

  const [outputLang, setOutputLang] = useState<string>(language);
  const [question, setQuestion] = useState<string>('');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [micMode, setMicMode] = useState<'idle' | 'speech' | 'recording'>('idle');
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [isExplaining, setIsExplaining] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<BookExplanationResult | null>(null);
  const [explainedBookId, setExplainedBookId] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const speechTranscriptRef = useRef<string>('');
  const speechSubmittedRef = useRef<boolean>(false);

  useEffect(() => {
    setOutputLang(language);
  }, [language]);

  // Clear saved badge when book or explanation changes
  useEffect(() => {
    setSavedNotice(false);
  }, [activeBook?.id, explanation]);

  const stopSpeechPlayback = () => {
    stopNaturalVoice();
    setIsSpeaking(false);
  };

  const stopActiveCapture = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setMicMode('idle');
  };

  // Cleanup audio capture and TTS on unmount
  useEffect(() => {
    return () => {
      stopActiveCapture();
      stopSpeechPlayback();
    };
  }, []);

  const speakText = (text: string, langCode: string) => {
    if (!text.trim()) return;
    void speakClearVoice(text, {
      language: langCode,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const requestExplanation = async (params: {
    book: APBookSpec;
    questionText?: string;
    audioBase64?: string;
    audioMimeType?: string;
    langOverride?: string;
  }) => {
    const langToUse = params.langOverride || outputLang;
    stopSpeechPlayback();
    setIsExplaining(true);
    setErrorMsg(null);

    try {
      const resp = await fetch('/api/explain-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId,
          bookTitle: params.book.title,
          nativeTitle: params.book.nativeTitle,
          chapters: params.book.chapters,
          question: params.questionText,
          audioBase64: params.audioBase64,
          audioMimeType: params.audioMimeType,
          targetLanguage: langToUse,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not explain this book right now.');
      }

      const result: BookExplanationResult = {
        transcript: typeof data?.transcript === 'string' ? data.transcript : undefined,
        headline:
          typeof data?.headline === 'string' && data.headline.trim()
            ? data.headline
            : params.book.title,
        summary: typeof data?.summary === 'string' ? data.summary : '',
        keyPoints: Array.isArray(data?.keyPoints)
          ? data.keyPoints.filter((p: unknown): p is string => typeof p === 'string')
          : [],
        examTip: typeof data?.examTip === 'string' ? data.examTip : '',
        spokenScript: typeof data?.spokenScript === 'string' ? data.spokenScript : data?.summary || '',
      };

      setExplanation(result);
      setExplainedBookId(params.book.id);
      if (result.transcript && !params.questionText) {
        setQuestion(result.transcript);
      }
      if (autoSpeak && result.spokenScript) {
        speakText(result.spokenScript, langToUse);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate voice explanation.');
    } finally {
      setIsExplaining(false);
    }
  };

  const startMediaRecorderFallback = async (book: APBookSpec) => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg(
        'Microphone recording is not available in this browser. Type your question or tap any chapter below to explain.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
        }
        setMicMode('idle');

        if (blob.size < 250) {
          setErrorMsg('No voice audio detected. Hold or speak clearly into your microphone.');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          if (base64) {
            void requestExplanation({
              book,
              audioBase64: base64,
              audioMimeType: mimeType,
            });
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setMicMode('recording');
      setLiveTranscript('');
      setErrorMsg(null);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setErrorMsg(
          'Microphone permission was denied. Allow microphone access in your browser site settings or type your question below.'
        );
      } else {
        setErrorMsg('Could not access your microphone. Please check your audio device or type below.');
      }
      setMicMode('idle');
    }
  };

  const handleToggleMic = async () => {
    if (!activeBook) return;
    setErrorMsg(null);
    stopSpeechPlayback();

    if (micMode === 'speech') {
      recognitionRef.current?.stop();
      setMicMode('idle');
      return;
    }

    if (micMode === 'recording') {
      mediaRecorderRef.current?.stop();
      return;
    }

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      await startMediaRecorderFallback(activeBook);
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = resolveSpeechLocale(outputLang);
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      speechTranscriptRef.current = '';
      speechSubmittedRef.current = false;

      recognition.onresult = (event) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result && result[0]) {
            combined += result[0].transcript;
            if (result.isFinal) hasFinal = true;
          }
        }
        const cleaned = combined.trim();
        speechTranscriptRef.current = cleaned;
        setLiveTranscript(cleaned);
        if (cleaned) {
          setQuestion(cleaned);
        }

        if (hasFinal && cleaned && !speechSubmittedRef.current) {
          speechSubmittedRef.current = true;
          setMicMode('idle');
          void requestExplanation({ book: activeBook, questionText: cleaned });
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMsg(
            'Microphone access is blocked. Allow microphone permission in your browser settings or type a chapter/question below.'
          );
          setMicMode('idle');
          return;
        }
        if (event.error === 'audio-capture' || event.error === 'network' || event.error === 'language-not-supported') {
          recognitionRef.current = null;
          setMicMode('idle');
          void startMediaRecorderFallback(activeBook);
          return;
        }
        if (event.error === 'no-speech') {
          setErrorMsg('No speech heard. Tap the microphone again and ask about any chapter.');
        }
        setMicMode('idle');
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setMicMode('idle');
        const spoken = speechTranscriptRef.current.trim();
        if (spoken && !speechSubmittedRef.current) {
          speechSubmittedRef.current = true;
          void requestExplanation({ book: activeBook, questionText: spoken });
        }
      };

      recognitionRef.current = recognition;
      setLiveTranscript('');
      setMicMode('speech');
      recognition.start();
    } catch {
      setMicMode('idle');
      await startMediaRecorderFallback(activeBook);
    }
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBook) return;
    const trimmed = question.trim();
    void requestExplanation({
      book: activeBook,
      questionText:
        trimmed ||
        `Explain ${activeBook.title} (${activeBook.nativeTitle}) clearly with key concepts and simple examples.`,
    });
  };

  const handleExplainChapter = (chapter: string) => {
    if (!activeBook) return;
    const prompt = `Explain the chapter "${chapter}" from ${activeBook.title} step by step with examples.`;
    setQuestion(prompt);
    void requestExplanation({ book: activeBook, questionText: prompt });
  };

  const handleExplainWholeBook = () => {
    if (!activeBook) return;
    const prompt = `Give a clear overview and chapter-by-chapter explanation of ${activeBook.title} for ${st.tierNames[tierId]}.`;
    setQuestion(prompt);
    void requestExplanation({ book: activeBook, questionText: prompt });
  };

  const handleSaveNote = () => {
    if (!explanation || !activeBook || !onSaveAsNote) return;
    const body = [
      explanation.summary,
      '',
      'Key Concepts:',
      ...explanation.keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`),
      '',
      explanation.examTip ? `Exam Tip: ${explanation.examTip}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    onSaveAsNote({
      title: `${activeBook.title} — ${explanation.headline}`.slice(0, 120),
      subject:
        activeBook.subjectTag ||
        activeBook.bookLanguage ||
        st.tierNames[tierId] ||
        AP_CURRICULUM_TIERS[tierId].board,
      cues: activeBook.chapters.slice(0, 5).join('\n'),
      body,
      summary: explanation.examTip || explanation.summary,
    });
    setSavedNotice(true);
  };

  const defaultOutputOptions = useMemo(
    () => [
      ...SUPPORTED_LANGUAGES.map((l) => ({
        code: l.code,
        label: `${l.nativeName} · ${l.englishName}`,
      })),
      ...EXTRA_VOICE_LANGUAGES.map((l) => ({
        code: l.code,
        label: l.label,
      })),
    ],
    []
  );

  if (!activeBook) return null;

  const isListening = micMode !== 'idle';

  return (
    <section
      id="book-voice-explainer"
      aria-label="Microphone Book Explainer"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Top Bar: Title, Book Selector, Voice Language */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-sky-400">
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span>
              {st.tierNames[tierId]} · AP SCERT & NCERT Voice Tutor
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-display font-medium text-slate-900 dark:text-slate-50">
            Speak & Explain Any Textbook Chapter
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tap the microphone to ask any doubt in your voice, or click a chapter below to hear an explanation aloud.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:w-[460px] shrink-0">
          <label className="block">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Selected Textbook
            </span>
            <select
              value={activeBook.id}
              onChange={(e) => {
                onSelectBook(e.target.value);
                setErrorMsg(null);
              }}
              className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              {books.map((book) => (
                <option key={book.id} value={book.id}>
                  [{book.board}] {book.title}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Voice & Explanation Language
            </span>
            <select
              value={outputLang}
              onChange={(e) => setOutputLang(e.target.value)}
              className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
            >
              {defaultOutputOptions.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Microphone Capture & Prompt Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <button
          type="button"
          onClick={() => void handleToggleMic()}
          disabled={isExplaining}
          className={`inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-medium rounded-lg border transition-colors shrink-0 ${
            isListening
              ? 'bg-red-600 hover:bg-red-700 text-white border-red-600'
              : 'bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white border-blue-700 dark:border-sky-600'
          } disabled:opacity-60`}
        >
          {isListening ? (
            <>
              <Square className="w-4 h-4 fill-current" />
              <span>
                {micMode === 'recording' ? 'Stop & Explain Voice' : 'Listening... Tap to Stop'}
              </span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>Ask with Microphone</span>
            </>
          )}
        </button>

        <form onSubmit={handleSubmitText} className="flex-1 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask anything from "${activeBook.title}" (e.g., Explain chapter 1)...`}
            className="flex-1 h-11 px-3.5 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isExplaining}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-4 text-xs font-medium rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isExplaining ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Explain</span>
            </button>
            <button
              type="button"
              disabled={isExplaining}
              onClick={handleExplainWholeBook}
              className="inline-flex items-center justify-center gap-1.5 h-11 px-3.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
              <span>Full Book</span>
            </button>
          </div>
        </form>
      </div>

      {/* Auto-Read Toggle + Live Voice Preview */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoSpeak}
            onChange={(e) => {
              const checked = e.target.checked;
              setAutoSpeak(checked);
              if (!checked) stopSpeechPlayback();
            }}
            className="rounded border-slate-300 dark:border-slate-600 text-blue-700"
          />
          <span>Automatically read explanation aloud when ready</span>
        </label>

        {isListening && (
          <span className="font-mono-tabular text-red-600 dark:text-red-400">
            {micMode === 'recording'
              ? 'Recording voice clip... speak now, then tap Stop & Explain Voice.'
              : liveTranscript
              ? `Heard: "${liveTranscript}"`
              : 'Microphone active — speak your textbook question now.'}
          </span>
        )}
      </div>

      {/* Quick Clickable Chapter Strip for Selected Book */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              {activeBook.board} · {activeBook.title} ({activeBook.nativeTitle}) — Tap a Chapter to Explain
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {activeBook.chapters.map((chapter, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isExplaining}
              onClick={() => handleExplainChapter(chapter)}
              className="px-2.5 py-1.5 text-xs text-start rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-blue-600 dark:hover:border-sky-500 hover:text-blue-700 dark:hover:text-sky-300 disabled:opacity-60 transition-colors"
            >
              <span className="font-mono-tabular text-slate-400 dark:text-slate-500 mr-1.5">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              {chapter}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Error Alert */}
      {errorMsg && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 text-xs text-red-800 dark:text-red-200 flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Loading Indicator */}
      {isExplaining && (
        <div className="p-5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center gap-3 text-sm text-slate-700 dark:text-slate-200">
          <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-sky-400 shrink-0" />
          <span>
            Preparing textbook explanation for <strong>{activeBook.title}</strong>...
          </span>
        </div>
      )}

      {/* Structured Explanation Output + Read Aloud & Save to Notes */}
      {!isExplaining && explanation && (
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-700">
            <div className="space-y-1">
              {explanation.transcript && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <strong className="font-medium text-slate-700 dark:text-slate-200">
                    Your Voice Question:
                  </strong>{' '}
                  “{explanation.transcript}”
                </p>
              )}
              <h3 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-50">
                {explanation.headline}
              </h3>
              {explainedBookId && explainedBookId !== activeBook.id && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Showing explanation for previously selected textbook. Ask again to update for {activeBook.title}.
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isSpeaking) {
                    stopSpeechPlayback();
                  } else {
                    speakText(explanation.spokenScript || explanation.summary, outputLang);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  isSpeaking
                    ? 'bg-blue-700 text-white border-blue-700 dark:bg-sky-600 dark:border-sky-600'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isSpeaking ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Stop Voice</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Read Aloud</span>
                  </>
                )}
              </button>

              {onSaveAsNote && (
                <button
                  type="button"
                  disabled={savedNotice}
                  onClick={handleSaveNote}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {savedNotice ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Saved to Notes</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save Explanation to Notes</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
            {explanation.summary}
          </p>

          {explanation.keyPoints.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Key Points & Examples
              </h4>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                {explanation.keyPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono-tabular text-xs text-blue-700 dark:text-sky-400 font-semibold mt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {explanation.examTip && (
            <div className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <strong className="font-semibold text-blue-700 dark:text-sky-400">
                Exam Tip:{' '}
              </strong>
              {explanation.examTip}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  FilePlus2,
  Layers,
  ScanLine,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { SCANNER_TRANSLATIONS } from '../i18n/scannerLocales';
import { LanguageCode } from '../i18n/types';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import { ScanMode, ScanResult } from '../types/study';

interface ScannerViewProps {
  language: LanguageCode;
  onSaveToNotes: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
  onSaveAsDeck: (payload: {
    title: string;
    subject: string;
    description: string;
    cards: Array<{ front: string; back: string; hint?: string }>;
  }) => void;
  onOpenNotes: () => void;
  onOpenFlashcards: () => void;
}

async function compressImageFile(
  file: Blob
): Promise<{ dataUrl: string; base64: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not load image file.'));
      el.src = bitmapUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas unavailable.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const base64 = dataUrl.split(',')[1] || '';
    return { dataUrl, base64, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function ScannerView({
  language,
  onSaveToNotes,
  onSaveAsDeck,
  onOpenNotes,
  onOpenFlashcards,
}: ScannerViewProps) {
  const st = SCANNER_TRANSLATIONS[language] || SCANNER_TRANSLATIONS.en;

  const [scanMode, setScanMode] = useState<ScanMode>('translate');
  const [targetLanguage, setTargetLanguage] = useState<LanguageCode>(language);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{
    base64: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  } | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<
    'translation' | 'original' | 'terms' | 'cards'
  >('translation');

  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [savedNoteSuccess, setSavedNoteSuccess] = useState(false);
  const [savedDeckSuccess, setSavedDeckSuccess] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync default output language when global UI language changes
  useEffect(() => {
    setTargetLanguage(language);
  }, [language]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const stopSpeech = () => {
    stopNaturalVoice();
    setIsSpeaking(false);
  };

  const handleReadAloud = (textToSpeak: string, langCode: string) => {
    if (!textToSpeak.trim()) return;
    void speakClearVoice(textToSpeak, {
      language: langCode,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  useEffect(() => {
    return () => {
      stopSpeech();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleFilePicked = async (file: Blob) => {
    try {
      setErrorMsg(null);
      setSavedNoteSuccess(false);
      setSavedDeckSuccess(false);
      const compressed = await compressImageFile(file);
      setPreviewUrl(compressed.dataUrl);
      setImagePayload({
        base64: compressed.base64,
        mimeType: compressed.mimeType,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to read selected image.');
    }
  };

  // Support Ctrl+V image paste
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            void handleFilePicked(blob);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(st.cameraUnavailable);
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(st.cameraUnavailable);
      stopCamera();
    }
  };

  const captureFromCamera = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.88)
    );
    stopCamera();
    if (blob) {
      await handleFilePicked(blob);
    }
  };

  const handleAnalyze = async () => {
    if (!imagePayload) return;
    setIsAnalyzing(true);
    setErrorMsg(null);
    setSavedNoteSuccess(false);
    setSavedDeckSuccess(false);

    try {
      const res = await fetch('/api/scan-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePayload.base64,
          mimeType: imagePayload.mimeType,
          scanMode,
          targetLanguage,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Scanner request failed.');
      }

      setResult(data as ScanResult);
      if (scanMode === 'flashcards') {
        setActiveResultTab('cards');
      } else {
        setActiveResultTab('translation');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to scan image.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveNote = () => {
    if (!result) return;
    const bodyParts = [
      result.translatedText,
      result.explanation ? `\n${st.explanationHeading}:\n${result.explanation}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    onSaveToNotes({
      title: result.title,
      subject: result.subject,
      cues: result.cornellCues,
      body: bodyParts,
      summary: result.summary,
    });
    setSavedNoteSuccess(true);
  };

  const handleSaveDeck = () => {
    if (!result || result.flashcards.length === 0) return;
    onSaveAsDeck({
      title: result.title,
      subject: result.subject,
      description: result.summary,
      cards: result.flashcards,
    });
    setSavedDeckSuccess(true);
  };

  const handleCopyOriginal = async () => {
    if (!result?.extractedText) return;
    try {
      await navigator.clipboard.writeText(result.extractedText);
      setCopiedOriginal(true);
      window.setTimeout(() => setCopiedOriginal(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Capture & Options Panel (5 cols) */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        {/* Scan Mode Selector */}
        <div
          role="tablist"
          aria-label="Scan mode"
          className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {(
            [
              { id: 'translate', label: st.modeTranslate },
              { id: 'solve', label: st.modeSolve },
              { id: 'notes', label: st.modeNotes },
              { id: 'flashcards', label: st.modeFlashcards },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              role="tab"
              type="button"
              aria-selected={scanMode === item.id}
              onClick={() => setScanMode(item.id)}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors truncate ${
                scanMode === item.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Target Mother Language */}
        <label className="block">
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
            {st.targetLanguageLabel}
          </span>
          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value as LanguageCode)}
            className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-600"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeName === lang.englishName
                  ? lang.nativeName
                  : `${lang.nativeName} · ${lang.englishName}`}
              </option>
            ))}
          </select>
        </label>

        {/* Camera Viewfinder OR Upload Dropzone OR Image Preview */}
        {cameraActive ? (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-950 aspect-[4/3]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={captureFromCamera}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>{st.capturePhoto}</span>
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {st.closeCamera}
              </button>
            </div>
          </div>
        ) : previewUrl ? (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950 max-h-80 flex items-center justify-center">
              <img
                src={previewUrl}
                alt={st.uploadTitle}
                className="max-h-80 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setPreviewUrl(null);
                  setImagePayload(null);
                  setErrorMsg(null);
                }}
                aria-label={st.clearImageBtn}
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-900 text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleAnalyze}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white disabled:opacity-60 transition-colors"
              >
                <ScanLine className="w-4 h-4" />
                <span>{isAnalyzing ? st.analyzingBtn : st.analyzeBtn}</span>
              </button>
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {st.chooseFile}
              </button>
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFilePicked(file);
            }}
            className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-7 text-center space-y-4 bg-slate-50/70 dark:bg-slate-950/40"
          >
            <Upload className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {st.uploadTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {st.uploadSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{st.chooseFile}</span>
              </button>
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{st.useCamera}</span>
              </button>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFilePicked(file);
            e.target.value = '';
          }}
        />

        {cameraError && (
          <p className="text-xs text-amber-700 dark:text-amber-400">{cameraError}</p>
        )}

        {errorMsg && (
          <p role="alert" className="text-xs text-red-700 dark:text-red-400">
            {errorMsg}
          </p>
        )}
      </section>

      {/* Right Result Stage (7 cols) */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {isAnalyzing ? (
          <div className="p-12 text-center space-y-4">
            <div className="w-8 h-8 rounded-full border-2 border-blue-700 dark:border-sky-400 border-t-transparent animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {st.analyzingStatus}
            </p>
          </div>
        ) : !result ? (
          <div className="p-12 text-center space-y-3">
            <ScanLine className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="text-lg font-display font-medium text-slate-900 dark:text-slate-100">
              {st.emptyResultTitle}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {st.emptyResultDesc}
            </p>
          </div>
        ) : (
          <div>
            {/* Result Header */}
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {result.subject} · {st.detectedLabel}: {result.detectedLanguage}
                  </p>
                  <h2 className="text-xl font-display font-medium text-slate-900 dark:text-slate-100 mt-1 text-balance">
                    {result.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (isSpeaking) {
                        stopSpeech();
                      } else {
                        const fullScript = `${result.title}. ${result.translatedText}. Explanation: ${result.explanation}`;
                        handleReadAloud(fullScript, targetLanguage);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      isSpeaking
                        ? 'bg-blue-700 text-white border-blue-700 dark:bg-sky-600 dark:border-sky-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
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
                        <span>Read Aloud Scan</span>
                      </>
                    )}
                  </button>

                  {savedNoteSuccess ? (
                    <button
                      type="button"
                      onClick={onOpenNotes}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{st.openInNotes}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                      <span>{st.saveToNotesBtn}</span>
                    </button>
                  )}

                  {result.flashcards.length > 0 &&
                    (savedDeckSuccess ? (
                      <button
                        type="button"
                        onClick={onOpenFlashcards}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{st.openInFlashcards}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSaveDeck}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{st.saveDeckBtn}</span>
                      </button>
                    ))}
                </div>
              </div>

              {/* Result Sub-tabs */}
              <div
                role="tablist"
                aria-label="Scan output sections"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                {(
                  [
                    { id: 'translation', label: st.tabTranslation },
                    { id: 'original', label: st.tabOriginal },
                    { id: 'terms', label: `${st.tabTerms} (${result.keyTerms.length})` },
                    { id: 'cards', label: `${st.tabCards} (${result.flashcards.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={activeResultTab === tab.id}
                    onClick={() => setActiveResultTab(tab.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activeResultTab === tab.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Result Body */}
            <div className="p-6 space-y-6">
              {activeResultTab === 'translation' && (
                <>
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {st.translatedHeading}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                      {result.translatedText}
                    </p>
                  </div>

                  <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {st.explanationHeading}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                      {result.explanation}
                    </p>
                  </div>

                  {result.summary && (
                    <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        {st.summaryHeading}
                      </h3>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                        {result.summary}
                      </p>
                    </div>
                  )}
                </>
              )}

              {activeResultTab === 'original' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      {st.originalHeading}
                    </h3>
                    <button
                      type="button"
                      onClick={handleCopyOriginal}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {copiedOriginal ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{st.copiedBtn}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{st.copyBtn}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                    {result.extractedText}
                  </p>
                </div>
              )}

              {activeResultTab === 'terms' && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {st.keyTermsHeading}
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {result.keyTerms.map((item, idx) => (
                      <div key={idx} className="py-3 space-y-1">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.term}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          {item.meaning}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeResultTab === 'cards' && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {st.generatedCardsHeading}
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {result.flashcards.map((card, idx) => (
                      <div key={idx} className="py-3.5 space-y-1.5">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {idx + 1}. {card.front}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          {card.back}
                        </p>
                        {card.hint && (
                          <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                            {card.hint}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  Car,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  ExternalLink,
  Factory,
  FileText,
  Gamepad2,
  Globe,
  Globe2,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  Landmark,
  LayoutGrid,
  Loader2,
  MapPin,
  MessageSquareText,
  Mic,
  Newspaper,
  Pin,
  Rocket,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  TrainFront,
  Trash2,
  Trees,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import {
  AI_CATEGORY_GROUPS,
  AiCategoryGroup,
  UNIVERSAL_AI_CATEGORIES,
  UniversalAiCategory,
} from '../data/universalAiCategories';
import { askUniversalAIStream, SharedAiSource } from '../services/universalAiService';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  blobToBase64,
  getBcp47SpeechLocale,
  getBestAudioRecorderMime,
  requestBrowserMicrophoneStream,
  stopMediaStream,
} from '../utils/microphoneAccess';

interface CanvaAiWorkspaceViewProps {
  language: LanguageCode;
  grade: string;
  displayName: string;
  studyId: string;
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenVoiceTalk: () => void;
}

interface WorkspaceTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  spokenScript?: string;
  sources?: SharedAiSource[];
  imagePreview?: string;
  docName?: string;
  usedWebSearch?: boolean;
}

const PINNED_STORAGE_KEY = 'studyflow_canva_pinned_cats_v1';
const COMPACT_STORAGE_KEY = 'studyflow_canva_compact_grid_v1';

function renderCategoryIcon(name: UniversalAiCategory['iconName'], className = 'w-6 h-6') {
  switch (name) {
    case 'MessageSquareText':
      return <MessageSquareText className={className} />;
    case 'Globe2':
      return <Globe2 className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Factory':
      return <Factory className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'MapPin':
      return <MapPin className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Rocket':
      return <Rocket className={className} />;
    case 'GraduationCap':
      return <GraduationCap className={className} />;
    case 'Mic':
      return <Mic className={className} />;
    case 'Image':
      return <ImageIcon className={className} />;
    case 'FileText':
      return <FileText className={className} />;
    case 'Newspaper':
      return <Newspaper className={className} />;
    case 'TrainFront':
      return <TrainFront className={className} />;
    case 'Trees':
      return <Trees className={className} />;
    case 'Trophy':
      return <Trophy className={className} />;
  }
}

export function CanvaAiWorkspaceView({
  language,
  grade,
  displayName,
  studyId,
  onNavigateTab,
  onOpenVoiceTalk,
}: CanvaAiWorkspaceViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<UniversalAiCategory | null>(null);
  const [activeGroup, setActiveGroup] = useState<AiCategoryGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [customizeMode, setCustomizeMode] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [compactGrid, setCompactGrid] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COMPACT_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(PINNED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return ['universal-chat', 'vehicle-info', 'ai-study-tutor'];
  });

  // Dedicated Category Answer Workspace state (per-category cached conversations)
  const [threadsByCat, setThreadsByCat] = useState<Record<string, WorkspaceTurn[]>>({});
  const [questionInput, setQuestionInput] = useState('');
  const [webSearch, setWebSearch] = useState(true);
  const [isAsking, setIsAsking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speakingTurnId, setSpeakingTurnId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    preview: string;
    name: string;
  } | null>(null);
  const [attachedDoc, setAttachedDoc] = useState<{ name: string; text: string } | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const answersEndRef = useRef<HTMLDivElement | null>(null);

  const stopSpeech = useCallback(() => {
    stopNaturalVoice();
    setSpeakingTurnId(null);
  }, []);

  const stopMicHardware = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
      stopMicHardware();
    };
  }, [stopSpeech, stopMicHardware]);

  useEffect(() => {
    try {
      localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(pinnedIds));
    } catch {
      // ignore
    }
  }, [pinnedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPACT_STORAGE_KEY, compactGrid ? '1' : '0');
    } catch {
      // ignore
    }
  }, [compactGrid]);

  const currentTurns = selectedCategory ? threadsByCat[selectedCategory.id] || [] : [];

  useEffect(() => {
    if (selectedCategory && currentTurns.length > 0) {
      answersEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedCategory, currentTurns.length, isAsking]);

  const openCategory = (cat: UniversalAiCategory, initialPrompt?: string) => {
    stopSpeech();
    setSelectedCategory(cat);
    setWebSearch(cat.defaultWebSearch !== false);
    setErrorMsg(null);
    setAttachedImage(null);
    setAttachedDoc(null);
    setQuestionInput(initialPrompt || '');
    if (initialPrompt && initialPrompt.trim()) {
      void runCategoryQuery(cat, { prompt: initialPrompt.trim() });
      setQuestionInput('');
    }
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const handleCopyId = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(studyId).catch(() => {});
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const speakTurn = (turnId: string, script: string) => {
    if (speakingTurnId === turnId) {
      stopSpeech();
      return;
    }
    void speakClearVoice(script, {
      language,
      speed: 'normal',
      voiceName: 'Kore',
      onStart: () => setSpeakingTurnId(turnId),
      onEnd: () => setSpeakingTurnId(null),
      onError: () => setSpeakingTurnId(null),
    });
  };

  const runCategoryQuery = useCallback(
    async (
      cat: UniversalAiCategory,
      opts: {
        prompt?: string;
        audioBase64?: string;
        audioMimeType?: string;
      }
    ) => {
      const cleanPrompt = (opts.prompt || '').trim();
      const img = attachedImage;
      const doc = attachedDoc;

      if (!cleanPrompt && !opts.audioBase64 && !img && !doc) return;

      setIsAsking(true);
      setErrorMsg(null);
      setAttachedImage(null);
      setAttachedDoc(null);

      const now = Date.now();
      const userTurnId = `u_${now}`;
      const aiTurnId = `a_${now + 1}`;
      const initialUserText =
        cleanPrompt ||
        (doc ? `Analyze document: ${doc.name}` : '') ||
        (img ? `Analyze image: ${img.name}` : 'Voice question...');

      const placeholderUser: WorkspaceTurn = {
        id: userTurnId,
        role: 'user',
        text: initialUserText,
        imagePreview: img?.preview,
        docName: doc?.name,
      };
      const placeholderAi: WorkspaceTurn = {
        id: aiTurnId,
        role: 'assistant',
        text: '',
      };

      setThreadsByCat((prev) => ({
        ...prev,
        [cat.id]: [...(prev[cat.id] || []), placeholderUser, placeholderAi],
      }));

      try {
        const res = await askUniversalAIStream(
          {
            prompt: cleanPrompt || undefined,
            audioBase64: opts.audioBase64,
            audioMimeType: opts.audioMimeType,
            imageBase64: img?.base64,
            imageMimeType: img?.mimeType,
            imagePreview: img?.preview,
            documentName: doc?.name,
            documentText: doc?.text,
            language,
            grade: grade || 'Class 10',
            moduleContext: `${cat.title} — ${cat.systemHint}`,
            enableWebSearch: webSearch,
            includeSharedMemory: true,
            saveToSharedMemory: true,
          },
          {
            onChunk: (fullText) => {
              setThreadsByCat((prev) => ({
                ...prev,
                [cat.id]: (prev[cat.id] || []).map((t) =>
                  t.id === aiTurnId ? { ...t, text: fullText } : t
                ),
              }));
            },
          }
        );

        const finalUserText =
          res.transcript.trim() ||
          cleanPrompt ||
          (doc ? `Analyze document: ${doc.name}` : '') ||
          (img ? `Analyze image: ${img.name}` : 'Voice question');

        setThreadsByCat((prev) => ({
          ...prev,
          [cat.id]: (prev[cat.id] || []).map((t) => {
            if (t.id === userTurnId) return { ...t, text: finalUserText };
            if (t.id === aiTurnId) {
              return {
                ...t,
                text: res.reply,
                spokenScript: res.spokenScript,
                sources: res.sources,
                usedWebSearch: res.usedWebSearch,
              };
            }
            return t;
          }),
        }));

        if (cat.openVoiceModal && res.spokenScript) {
          speakTurn(aiTurnId, res.spokenScript);
        }
      } catch (err) {
        if (img) setAttachedImage(img);
        if (doc) setAttachedDoc(doc);
        setThreadsByCat((prev) => ({
          ...prev,
          [cat.id]: (prev[cat.id] || []).filter((t) => t.id !== userTurnId && t.id !== aiTurnId),
        }));
        setErrorMsg(err instanceof Error ? err.message : 'Could not get an AI answer right now.');
      } finally {
        setIsAsking(false);
      }
    },
    [attachedImage, attachedDoc, language, grade, webSearch]
  );

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim();
    if (!clean) return;
    // Smartly route RTO/vehicle queries to Vehicle Info, otherwise Universal AI Chat
    const isVehicle = /\b(rto|number plate|plate|ap\s?\d{2}|ts\s?\d{2}|mh\s?\d{2}|dl\s?\d{2}|ka\s?\d{2}|tn\s?\d{2}|car|bike|tata|ev|vehicle)\b/i.test(
      clean
    );
    const isFactory = /\b(factory|steel plant|manufacturing|industry|industrial)\b/i.test(clean);
    const isSpace = /\b(planet|space|nasa|isro|chandrayaan|galaxy|black hole|mars|moon|satellite)\b/i.test(clean);
    const targetId = isVehicle
      ? 'vehicle-info'
      : isFactory
      ? 'factory-finder'
      : isSpace
      ? 'space-explorer'
      : 'universal-chat';
    const cat =
      UNIVERSAL_AI_CATEGORIES.find((c) => c.id === targetId) || UNIVERSAL_AI_CATEGORIES[0];
    openCategory(cat, clean);
    setSearchQuery('');
  };

  const handleToggleMic = async () => {
    if (!selectedCategory || isAsking) return;
    if (isRecording) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      } else {
        stopMicHardware();
      }
      return;
    }

    stopSpeech();
    setErrorMsg(null);
    if (typeof MediaRecorder === 'undefined') {
      setErrorMsg('Voice recording is not supported in this browser.');
      return;
    }

    const res = await requestBrowserMicrophoneStream();
    if (!res.ok || !res.stream) {
      setErrorMsg(res.error || 'Please allow microphone access to ask by voice.');
      return;
    }

    const stream = res.stream;
    streamRef.current = stream;
    chunksRef.current = [];
    const mime = getBestAudioRecorderMime();
    const recorder = mime
      ? new MediaRecorder(stream, { mimeType: mime })
      : new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
    };

    const activeCat = selectedCategory;
    recorder.onstop = async () => {
      const recordedMime = recorder.mimeType || mime || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type: recordedMime });
      chunksRef.current = [];
      stopMicHardware();
      if (blob.size < 400) {
        setErrorMsg('No voice detected. Tap mic, speak clearly, then tap stop.');
        return;
      }
      try {
        const base64 = await blobToBase64(blob);
        const note = questionInput.trim();
        setQuestionInput('');
        await runCategoryQuery(activeCat, {
          audioBase64: base64,
          audioMimeType: recordedMime,
          prompt: note || undefined,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not process voice audio.');
      }
    };

    recorder.start(200);
    setIsRecording(true);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image size must be under 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const idx = dataUrl.indexOf(',');
      if (idx === -1) return;
      setAttachedImage({
        base64: dataUrl.slice(idx + 1),
        mimeType: file.type || 'image/jpeg',
        preview: dataUrl,
        name: file.name,
      });
      setErrorMsg(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDocPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setErrorMsg('Document size must be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text.trim()) {
        setErrorMsg('That file appears to be empty.');
        return;
      }
      setAttachedDoc({ name: file.name, text: text.slice(0, 18000) });
      setErrorMsg(null);
    };
    reader.readAsText(file);
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = UNIVERSAL_AI_CATEGORIES.filter((cat) => {
      const matchesGroup = activeGroup === 'all' || cat.group === activeGroup;
      if (!matchesGroup) return false;
      if (!q) return true;
      return (
        cat.title.toLowerCase().includes(q) ||
        cat.shortDesc.toLowerCase().includes(q) ||
        cat.groupLabel.toLowerCase().includes(q) ||
        cat.suggestedQuestions.some((sq) => sq.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) => {
      const ap = pinnedIds.includes(a.id) ? 0 : 1;
      const bp = pinnedIds.includes(b.id) ? 0 : 1;
      return ap - bp;
    });
  }, [activeGroup, searchQuery, pinnedIds]);

  // DEDICATED INTERACTIVE CATEGORY ANSWER WORKSPACE
  if (selectedCategory) {
    return (
      <div className="space-y-5 animate-fade-in">
        {/* Top navigation + Category Welcome Banner */}
        <div
          className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${selectedCategory.gradientClass} text-white p-6 sm:p-8 shadow-xl`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/15 blur-2xl"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                stopMicHardware();
                setSelectedCategory(null);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to AI Workspace</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {selectedCategory.openVoiceModal && (
                <button
                  type="button"
                  onClick={onOpenVoiceTalk}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-900 hover:bg-white/90 text-xs font-semibold shadow-sm"
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Open Live Voice Panel</span>
                </button>
              )}
              {selectedCategory.quickLinkTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab(selectedCategory.quickLinkTab!)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-xs font-semibold transition-colors"
                >
                  <span>{selectedCategory.quickLinkLabel}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="relative flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0 shadow-inner">
              {renderCategoryIcon(selectedCategory.iconName, 'w-7 h-7 text-white')}
            </div>
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-medium text-white/80">
                {selectedCategory.groupLabel} · {grade || 'Class 10'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
                {selectedCategory.welcomeTitle}
              </h2>
              <p className="text-sm text-white/90 max-w-2xl leading-relaxed">
                {selectedCategory.shortDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Main Interactive Ask Box */}
        <div className="rounded-3xl bg-white/90 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-lg p-5 sm:p-6 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = questionInput.trim();
              if ((!clean && !attachedImage && !attachedDoc) || isAsking) return;
              setQuestionInput('');
              void runCategoryQuery(selectedCategory, { prompt: clean });
            }}
            className="space-y-3"
          >
            <div className="relative">
              <textarea
                rows={2}
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    const clean = questionInput.trim();
                    if ((clean || attachedImage || attachedDoc) && !isAsking) {
                      setQuestionInput('');
                      void runCategoryQuery(selectedCategory, { prompt: clean });
                    }
                  }
                }}
                placeholder={selectedCategory.placeholder}
                aria-label="Ask your question"
                className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/70 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
              />
            </div>

            {/* Attachment previews */}
            {(attachedImage || attachedDoc) && (
              <div className="flex flex-wrap items-center gap-2">
                {attachedImage && (
                  <div className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
                    <img
                      src={attachedImage.preview}
                      alt={attachedImage.name}
                      className="w-8 h-8 rounded-lg object-cover"
                    />
                    <span className="max-w-[180px] truncate text-slate-700 dark:text-slate-200 font-medium">
                      {attachedImage.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      aria-label="Remove image"
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {attachedDoc && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
                    <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span className="max-w-[200px] truncate text-slate-700 dark:text-slate-200 font-medium">
                      {attachedDoc.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachedDoc(null)}
                      aria-label="Remove document"
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImagePick}
                  className="hidden"
                />
                <input
                  ref={docInputRef}
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={handleDocPick}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={handleToggleMic}
                  disabled={isAsking}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-semibold border transition-colors ${
                    isRecording
                      ? 'bg-rose-600 border-rose-600 text-white animate-pulse'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop &amp; Send</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-rose-500" />
                      <span>Voice</span>
                    </>
                  )}
                </button>

                {(selectedCategory.supportsImage || selectedCategory.id === 'universal-chat') && (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={isAsking}
                    className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ImagePlus className="w-3.5 h-3.5 text-orange-500" />
                    <span>Upload Image</span>
                  </button>
                )}

                {selectedCategory.supportsDocument && (
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    disabled={isAsking}
                    className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileText className="w-3.5 h-3.5 text-teal-500" />
                    <span>Upload Doc</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setWebSearch((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl text-xs font-medium border transition-colors ${
                    webSearch
                      ? 'border-indigo-300 dark:border-indigo-500/50 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Web Search {webSearch ? 'On' : 'Off'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {currentTurns.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setThreadsByCat((prev) => ({ ...prev, [selectedCategory.id]: [] }));
                    }}
                    className="inline-flex items-center gap-1 px-3 h-10 rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={(!questionInput.trim() && !attachedImage && !attachedDoc) || isAsking}
                  className={`inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-gradient-to-r ${selectedCategory.gradientClass} text-white text-xs font-semibold shadow-md hover:brightness-110 disabled:opacity-45 transition-all`}
                >
                  {isAsking ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Thinking...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Ask AI</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Suggested Questions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Suggested questions — click any to ask right away
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {selectedCategory.suggestedQuestions.map((sq, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isAsking}
                  onClick={() => void runCategoryQuery(selectedCategory, { prompt: sq })}
                  className="text-left px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 hover:border-indigo-300 dark:hover:border-indigo-700 text-xs text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-between gap-2 disabled:opacity-50"
                >
                  <span className="line-clamp-2">{sq}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2"
            >
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Answer & Follow-up Conversation Area */}
        {(currentTurns.length > 0 || isAsking) && (
          <div className="space-y-4">
            {currentTurns.map((turn) => (
              <div
                key={turn.id}
                className={`rounded-3xl p-5 sm:p-6 ${
                  turn.role === 'user'
                    ? 'bg-indigo-600 text-white ml-6 sm:ml-16 shadow-md'
                    : 'bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-lg mr-0 sm:mr-8 space-y-3'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5 text-xs opacity-75">
                  <span className="font-semibold">
                    {turn.role === 'user' ? displayName || 'You' : `${selectedCategory.title} AI`}
                  </span>
                  {turn.role === 'assistant' && turn.usedWebSearch && (
                    <span>Researched with live web</span>
                  )}
                </div>

                {turn.imagePreview && (
                  <img
                    src={turn.imagePreview}
                    alt="Uploaded question image"
                    className="max-h-56 rounded-2xl object-contain border border-white/20 mb-2"
                  />
                )}
                {turn.docName && (
                  <p className="text-xs opacity-90 mb-1">Attached file: {turn.docName}</p>
                )}

                <div className="text-sm leading-relaxed whitespace-pre-wrap">{turn.text}</div>

                {turn.role === 'assistant' && turn.sources && turn.sources.length > 0 && (
                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Sources
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {turn.sources.map((src, sIdx) => (
                        <a
                          key={sIdx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-indigo-700 dark:text-indigo-300 hover:underline max-w-[260px] truncate"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          <span className="truncate">{src.title || src.uri}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {turn.role === 'assistant' && turn.spokenScript && (
                  <div className="pt-1 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => speakTurn(turn.id, turn.spokenScript!)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
                    >
                      {speakingTurnId === turn.id ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>Stop Reading</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Read Aloud</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ))}

            {isAsking && (
              <div className="rounded-3xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 p-5 flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                <span>StudyFlow AI is preparing your answer...</span>
              </div>
            )}
            <div ref={answersEndRef} />
          </div>
        )}

        {/* Quick Switch to Other Categories */}
        <div className="pt-2 space-y-2.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Switch to another AI category
          </p>
          <div className="flex flex-wrap gap-2">
            {UNIVERSAL_AI_CATEGORIES.filter((c) => c.id !== selectedCategory.id).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => openCategory(cat)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors"
              >
                {renderCategoryIcon(cat.iconName, 'w-3.5 h-3.5')}
                <span>{cat.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // CANVA-STYLE VISUAL AI HOME DASHBOARD
  return (
    <div className="space-y-7">
      {/* Vibrant Hero Creation & Discovery Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-500 text-white p-6 sm:p-9 shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-cyan-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 w-72 h-72 rounded-full bg-fuchsia-400/20 blur-3xl"
        />

        <div className="relative max-w-3xl mx-auto text-center space-y-5">
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/85">
            <span>StudyFlow AI Visual Workspace</span>
            <span aria-hidden="true">·</span>
            <span>{displayName}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleCopyId}
              className="inline-flex items-center gap-1 font-mono-tabular font-semibold text-white hover:underline"
              title="Copy your online User ID"
            >
              <span>ID: {studyId}</span>
              {copiedId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            </button>
          </div>

          <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-tight leading-tight">
            What would you like to explore today?
          </h2>

          <form
            onSubmit={handleHeroSearchSubmit}
            className="flex items-center gap-2 p-2 rounded-2xl bg-white/95 dark:bg-slate-950/90 text-slate-900 dark:text-slate-100 shadow-2xl max-w-2xl mx-auto"
          >
            <Search className="w-5 h-5 text-indigo-500 ml-2.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools or ask anything (AP 30 plate, space, science, factories)..."
              aria-label="Search tools or ask StudyFlow AI"
              className="flex-1 h-10 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none min-w-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenVoiceTalk}
              aria-label="Open global voice assistant"
              title="Talk with StudyFlow AI"
              className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-300 inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 transition-colors"
            >
              <Mic className="w-4 h-4" />
              <span className="hidden sm:inline">Voice</span>
            </button>
            <button
              type="submit"
              disabled={!searchQuery.trim()}
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          </form>

          {/* Featured One-Click Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab('study-flow-ai')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-semibold transition-colors"
            >
              <GraduationCap className="w-4 h-4" />
              <span>AI Tutor Studio</span>
            </button>
          </div>
        </div>
      </section>

      {/* Category Filter Tabs + Customize Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter AI workspace categories"
          className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 backdrop-blur-sm"
        >
          {AI_CATEGORY_GROUPS.map((grp) => {
            const active = activeGroup === grp.id;
            return (
              <button
                key={grp.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveGroup(grp.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {grp.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCompactGrid((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{compactGrid ? 'Spacious View' : 'Compact View'}</span>
          </button>
          <button
            type="button"
            onClick={() => setCustomizeMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${
              customizeMode
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{customizeMode ? 'Done Pinning' : 'Customize'}</span>
          </button>
        </div>
      </div>

      {/* 16 Interactive Canva-Style Visual Category Cards */}
      <section aria-label="Universal AI Categories">
        <div
          className={`grid gap-4 ${
            compactGrid
              ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {filteredCategories.map((cat) => {
            const isPinned = pinnedIds.includes(cat.id);
            return (
              <div
                key={cat.id}
                className={`group relative rounded-3xl bg-white/90 dark:bg-slate-900/85 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 ${cat.borderAccentClass} shadow-sm hover:shadow-xl transition-all duration-200 hover:-translate-y-1 flex flex-col overflow-hidden`}
              >
                {/* Colorful Canva-style Top Visual Header */}
                <button
                  type="button"
                  onClick={() => (customizeMode ? togglePin(cat.id) : openCategory(cat))}
                  className="text-left flex-1 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-3xl"
                >
                  <div
                    className={`relative w-full ${
                      compactGrid ? 'h-20 px-4' : 'h-24 px-5'
                    } bg-gradient-to-br ${cat.gradientClass} flex items-center justify-between overflow-hidden`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 120 120"
                      className="absolute -right-5 -bottom-6 w-28 h-28 text-white/15 transition-transform duration-300 group-hover:scale-110"
                    >
                      <circle cx="60" cy="60" r="48" fill="currentColor" />
                      <circle cx="25" cy="30" r="18" fill="currentColor" opacity="0.6" />
                    </svg>
                    <div className="relative w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-white shadow-inner transition-transform duration-200 group-hover:scale-105">
                      {renderCategoryIcon(cat.iconName, 'w-6 h-6')}
                    </div>
                    {isPinned && (
                      <span className="relative text-[11px] font-semibold text-white/90 inline-flex items-center gap-1">
                        <Pin className="w-3 h-3 fill-current" />
                        {!compactGrid && 'Pinned'}
                      </span>
                    )}
                  </div>

                  {/* Card Copy */}
                  <div className={`${compactGrid ? 'p-3.5' : 'p-5'} flex-1 flex flex-col justify-between gap-3`}>
                    <div className="space-y-1">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {cat.groupLabel}
                      </p>
                      <h3 className="text-base font-display font-bold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                        {cat.title}
                      </h3>
                      {!compactGrid && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {cat.shortDesc}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-300 pt-1">
                      <span>{customizeMode ? (isPinned ? 'Click to unpin' : 'Click to pin') : 'Open workspace'}</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </button>
              </div>
            );
          })}
        </div>

        {filteredCategories.length === 0 && (
          <div className="rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No category matched “{searchQuery}”. Press Ask AI above to answer it directly!
            </p>
            <button
              type="button"
              onClick={() => openCategory(UNIVERSAL_AI_CATEGORIES[0], searchQuery)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask “{searchQuery}”</span>
            </button>
          </div>
        )}
      </section>

      {/* Expandable StudyFlow Quick Modules */}
      <section className="rounded-3xl bg-white/80 dark:bg-slate-900/75 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setMoreToolsOpen((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
        >
          <div>
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              More StudyFlow Interactive Studios &amp; Games
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chess Arena, Brain Games, Syllabus, Exams &amp; Flashcards
            </p>
          </div>
          {moreToolsOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-500" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-500" />
          )}
        </button>

        {moreToolsOpen && (
          <div className="px-5 pb-5 pt-1 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-100 dark:border-slate-800">
            {[
              { tab: 'syllabus' as ActiveTab, label: 'Syllabus & Quizzes', icon: BookOpen, color: 'text-emerald-600 dark:text-emerald-400' },
              { tab: 'exams' as ActiveTab, label: 'Exam System', icon: GraduationCap, color: 'text-indigo-600 dark:text-indigo-400' },
              { tab: 'chess-arena' as ActiveTab, label: 'Chess Arena Online', icon: Gamepad2, color: 'text-orange-600 dark:text-orange-400' },
              { tab: 'brain-power' as ActiveTab, label: '50 Brain Games', icon: Sparkles, color: 'text-fuchsia-600 dark:text-fuchsia-400' },
              { tab: 'world-explorer' as ActiveTab, label: '3D World Atlas', icon: Globe2, color: 'text-sky-600 dark:text-sky-400' },
              { tab: 'india-govt' as ActiveTab, label: 'India Govt & Politics 🇮🇳', icon: Landmark, color: 'text-amber-600 dark:text-amber-400' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.tab}
                  type="button"
                  onClick={() => onNavigateTab(item.tab)}
                  className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 text-left flex items-center gap-2.5 transition-all hover:-translate-y-0.5"
                >
                  <Icon className={`w-4 h-4 shrink-0 ${item.color}`} />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Code2,
  Compass,
  ExternalLink,
  FlaskConical,
  Globe,
  History,
  ImagePlus,
  Loader2,
  Mail,
  Mic,
  MicOff,
  Moon,
  Palette,
  Pencil,
  Play,
  Plus,
  School,
  Search,
  Sparkles,
  Star,
  Sun,
  Trash2,
  TrendingUp,
  Upload,
  X,
  Cloud,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { ActiveTab } from '../types/study';
import {
  BROWSER_ACCENT_COLORS,
  BROWSER_MODULE_PRESETS,
  BROWSER_WALLPAPERS,
  BrowserPreferences,
  BrowserState,
  getShortcutIconUrl,
  isValidHttpUrl,
  QuickShortcut,
  SEARCH_SUGGESTIONS,
  SearchEngineId,
  SHORTCUT_ICON_CHOICES,
} from '../data/browserHomeData';
import { StudyFlowLogo } from './StudyFlowLogo';
import { getTabIcon } from './BrowserTabBar';
import { askUniversalAIStream } from '../services/universalAiService';
import { CartoonTeacherCharacter } from '../data/cartoonCharacters';
import { CartoonCharacterAvatar } from './CartoonCharacterAvatar';
import { CartoonCharacterPicker } from './CartoonCharacterPicker';
import { HomeYouTubeClassesShelf } from './HomeYouTubeClassesShelf';

interface BrowserHomeViewProps {
  language: LanguageCode;
  isDark: boolean;
  studentName: string;
  grade: string;
  browserState: BrowserState;
  activeCartoonChar: CartoonTeacherCharacter;
  onSelectCartoonChar: (char: CartoonTeacherCharacter) => void;
  onUpdatePrefs: (patch: Partial<BrowserPreferences>) => void;
  onUpdateShortcuts: (next: QuickShortcut[]) => void;
  onToggleBookmark: (item: {
    title: string;
    url?: string;
    internalTab?: ActiveTab;
    query?: string;
    colorHex?: string;
  }) => void;
  onRecordHistory: (entry: {
    title: string;
    url?: string;
    internalTab?: ActiveTab;
    query?: string;
  }) => void;
  onRecordSearch: (query: string, engine: SearchEngineId) => void;
  onClearSearchHistory: () => void;
  onDeleteSearchHistoryItem: (id: string) => void;
  onOpenTab: (
    tab: ActiveTab,
    opts?: { query?: string; engine?: SearchEngineId; newTab?: boolean }
  ) => void;
  onToggleDark: () => void;
  onOpenSettings: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
  onOpenProfile: () => void;
}

const ENGINE_OPTIONS: Array<{
  id: SearchEngineId;
  label: string;
  teluguLabel: string;
  placeholder: string;
}> = [
  {
    id: 'smart-ai',
    label: 'Smart AI',
    teluguLabel: 'స్మార్ట్ AI',
    placeholder: 'Ask any study question, formula, or topic...',
  },
  {
    id: 'google',
    label: 'Google',
    teluguLabel: 'గూగుల్',
    placeholder: 'Search Google & AI Overview...',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    teluguLabel: 'యూట్యూబ్',
    placeholder: 'Search educational videos & lessons...',
  },
  {
    id: 'wikipedia',
    label: 'Wikipedia',
    teluguLabel: 'వికీపీడియా',
    placeholder: 'Search encyclopedia articles (EN / TE)...',
  },
  {
    id: 'dictionary',
    label: 'Dictionary',
    teluguLabel: 'నిఘంటువు',
    placeholder: 'Look up any English or Telugu word meaning...',
  },
  {
    id: 'study-materials',
    label: 'Study Materials',
    teluguLabel: 'స్టడీ మెటీరియల్స్',
    placeholder: 'Jump to syllabus, notes, papers or AI Tutor...',
  },
];

const MODULE_CATEGORIES: Array<'All' | 'Core' | 'AI & Voice' | 'Study' | 'Labs & 3D' | 'Arena'> = [
  'All',
  'Core',
  'AI & Voice',
  'Study',
  'Labs & 3D',
  'Arena',
];

function renderIconByKey(iconKey: string, className = 'w-5 h-5') {
  switch (iconKey) {
    case 'search':
      return <Search className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'school':
      return <School className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'drive':
      return <Cloud className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'dict':
      return <Compass className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'compass':
      return <Compass className={className} />;
    default:
      return <Globe className={className} />;
  }
}

const ShortcutIconGlyph: React.FC<{ shortcut: QuickShortcut }> = ({ shortcut }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const faviconUrl = useMemo(() => getShortcutIconUrl(shortcut.url), [shortcut.url]);

  if (faviconUrl && !imgFailed && shortcut.url) {
    return (
      <img
        src={faviconUrl}
        alt=""
        width={24}
        height={24}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-6 h-6 rounded-md object-contain"
      />
    );
  }
  return renderIconByKey(shortcut.iconKey, 'w-5 h-5 text-white');
};

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getGreetingText(hour: number, language: LanguageCode, name: string): string {
  const safeName = name.trim() || (language === 'te' ? 'విద్యార్థి' : 'Student');
  if (language === 'te') {
    if (hour < 12) return `శుభోదయం, ${safeName}!`;
    if (hour < 17) return `శుభ మధ్యాహ్నం, ${safeName}!`;
    return `శుభ సాయంత్రం, ${safeName}!`;
  }
  if (language === 'hi') {
    if (hour < 12) return `सुप्रभात, ${safeName}!`;
    if (hour < 17) return `शुभ दोपहर, ${safeName}!`;
    return `शुभ संध्या, ${safeName}!`;
  }
  if (hour < 12) return `Good Morning, ${safeName}!`;
  if (hour < 17) return `Good Afternoon, ${safeName}!`;
  return `Good Evening, ${safeName}!`;
}

function engineToTab(engine: SearchEngineId): ActiveTab {
  switch (engine) {
    case 'google':
      return 'google-search';
    case 'youtube':
      return 'youtube-search';
    case 'wikipedia':
      return 'wiki-reader';
    case 'dictionary':
      return 'dictionary';
    case 'study-materials':
      return 'syllabus';
    case 'smart-ai':
    default:
      return 'study-flow-ai';
  }
}

export const BrowserHomeView: React.FC<BrowserHomeViewProps> = ({
  language,
  isDark,
  studentName,
  grade,
  browserState,
  activeCartoonChar,
  onSelectCartoonChar,
  onUpdatePrefs,
  onUpdateShortcuts,
  onToggleBookmark,
  onRecordHistory,
  onRecordSearch,
  onClearSearchHistory,
  onDeleteSearchHistoryItem,
  onOpenTab,
  onToggleDark,
  onOpenSettings,
  onChangeLanguage,
  onOpenProfile,
}) => {
  const { prefs, shortcuts, bookmarks, history, searchHistory } = browserState;

  const [now, setNow] = useState(() => new Date());
  const [searchText, setSearchText] = useState('');
  const [engine, setEngine] = useState<SearchEngineId>('smart-ai');
  const [searchFocused, setSearchFocused] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  // Quick inline AI answer state
  const [quickAiLoading, setQuickAiLoading] = useState(false);
  const [quickAiQuestion, setQuickAiQuestion] = useState('');
  const [quickAiAnswer, setQuickAiAnswer] = useState('');
  const [quickAiError, setQuickAiError] = useState<string | null>(null);

  // Module category filter & bottom utility shelf
  const [moduleCategory, setModuleCategory] =
    useState<(typeof MODULE_CATEGORIES)[number]>('All');
  const [utilityTab, setUtilityTab] = useState<'bookmarks' | 'recent' | 'frequent' | 'guides'>(
    'bookmarks'
  );

  // Shortcut drag / modal
  const [dragShortcutId, setDragShortcutId] = useState<string | null>(null);
  const [shortcutModalOpen, setShortcutModalOpen] = useState(false);
  const [editingShortcut, setEditingShortcut] = useState<QuickShortcut | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [scTitle, setScTitle] = useState('');
  const [scUrl, setScUrl] = useState('');
  const [scInternalTab, setScInternalTab] = useState<ActiveTab | ''>('');
  const [scIconKey, setScIconKey] = useState('globe');
  const [scColorHex, setScColorHex] = useState('#2563eb');
  const [scError, setScError] = useState<string | null>(null);

  // Wallpaper & Theme Customizer Modal
  const [showCustomizer, setShowCustomizer] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const activeWallpaper = useMemo(() => {
    if (prefs.wallpaperId === 'custom' && prefs.customWallpaperDataUrl) {
      return {
        id: 'custom' as const,
        label: 'Custom Image',
        kind: 'custom' as const,
        imageSrc: prefs.customWallpaperDataUrl,
        previewCss: `url(${prefs.customWallpaperDataUrl}) center/cover no-repeat`,
        scrimClass: 'bg-gradient-to-b from-slate-950/58 via-slate-950/42 to-slate-950/80',
        recommendedMode: 'dark' as const,
      };
    }
    return (
      BROWSER_WALLPAPERS.find((w) => w.id === prefs.wallpaperId) || BROWSER_WALLPAPERS[0]
    );
  }, [prefs.wallpaperId, prefs.customWallpaperDataUrl]);

  const useLightInk =
    activeWallpaper.recommendedMode === 'dark' ||
    activeWallpaper.kind === 'custom' ||
    (activeWallpaper.recommendedMode === 'any' && isDark) ||
    (activeWallpaper.id === 'clean-canvas' && isDark);

  const blurClass =
    prefs.overlayBlur === 'none'
      ? ''
      : prefs.overlayBlur === 'deep'
      ? 'backdrop-blur-md'
      : 'backdrop-blur-[2px]';

  const clockStr = now.toLocaleTimeString(language === 'te' ? 'te-IN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const dateStr = now.toLocaleDateString(language === 'te' ? 'te-IN' : 'en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const filteredSuggestions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return SEARCH_SUGGESTIONS.filter((s) => {
      if (!q) return true;
      return s.text.toLowerCase().includes(q) || s.teluguText.toLowerCase().includes(q);
    }).slice(0, 6);
  }, [searchText]);

  const recentHistory = useMemo(
    () => [...history].sort((a, b) => b.visitedAt - a.visitedAt).slice(0, 10),
    [history]
  );

  const frequentHistory = useMemo(
    () => [...history].sort((a, b) => b.count - a.count || b.visitedAt - a.visitedAt).slice(0, 10),
    [history]
  );

  const visibleModules = useMemo(() => {
    const base = BROWSER_MODULE_PRESETS.filter((m) => m.tab !== 'browser-home');
    if (moduleCategory === 'All') return base;
    return base.filter((m) => m.category === moduleCategory);
  }, [moduleCategory]);

  const handleToggleFavoriteModule = (tab: ActiveTab) => {
    const exists = prefs.favoriteModules.includes(tab);
    const next = exists
      ? prefs.favoriteModules.filter((t) => t !== tab)
      : [...prefs.favoriteModules, tab];
    onUpdatePrefs({ favoriteModules: next });
  };

  const runQuickAi = async (promptText: string) => {
    const q = promptText.trim();
    if (!q) return;
    setQuickAiQuestion(q);
    setQuickAiAnswer('');
    setQuickAiError(null);
    setQuickAiLoading(true);
    setSearchFocused(false);
    onRecordSearch(q, 'smart-ai');
    try {
      const res = await askUniversalAIStream(
        {
          prompt: q,
          language,
          grade: grade || 'Class 10',
          teacherName: activeCartoonChar.name,
          moduleContext: 'Browser Homepage Quick AI Answer',
          enableWebSearch: true,
          includeSharedMemory: true,
          saveToSharedMemory: false,
        },
        {
          onChunk: (full) => setQuickAiAnswer(full),
        }
      );
      setQuickAiAnswer(res.reply);
    } catch (err) {
      setQuickAiError(err instanceof Error ? err.message : 'Unable to reach AI Tutor right now.');
    } finally {
      setQuickAiLoading(false);
    }
  };

  const handleSearchSubmit = (
    rawQuery?: string,
    targetEngine: SearchEngineId = engine,
    openInNewTab = false
  ) => {
    const q = (rawQuery ?? searchText).trim();
    if (!q) return;
    setSearchFocused(false);

    // Direct URL entry
    const maybeUrl = isValidHttpUrl(q);
    if (maybeUrl && !q.includes(' ')) {
      onRecordHistory({ title: maybeUrl.replace(/^https?:\/\//, ''), url: maybeUrl });
      onOpenTab('google-search', { query: q, engine: 'google', newTab: openInNewTab });
      return;
    }

    onRecordSearch(q, targetEngine);
    if (targetEngine === 'smart-ai' && !openInNewTab) {
      void runQuickAi(q);
      return;
    }
    const targetTab = engineToTab(targetEngine);
    onOpenTab(targetTab, { query: q, engine: targetEngine, newTab: openInNewTab });
  };

  const handleVoiceToggle = () => {
    setVoiceNotice(null);
    if (voiceListening) {
      recognitionRef.current?.stop();
      setVoiceListening(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice(
        language === 'te'
          ? 'ఈ బ్రౌజర్‌లో వాయిస్ సెర్చ్ అందుబాటులో లేదు.'
          : 'Voice search is not supported in this browser. Try Chrome or Edge.'
      );
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setSearchText(transcript);
          setSearchFocused(false);
          handleSearchSubmit(transcript, engine, false);
        }
      };
      rec.onerror = () => {
        setVoiceListening(false);
        setVoiceNotice('Microphone permission blocked or no speech detected.');
      };
      rec.onend = () => {
        setVoiceListening(false);
      };
      recognitionRef.current = rec;
      setVoiceListening(true);
      rec.start();
    } catch {
      setVoiceListening(false);
      setVoiceNotice('Could not start voice search microphone.');
    }
  };

  // Shortcut CRUD & reordering
  const openAddShortcut = () => {
    setEditingShortcut(null);
    setScTitle('');
    setScUrl('');
    setScInternalTab('');
    setScIconKey('globe');
    setScColorHex(prefs.accentHex || '#2563eb');
    setScError(null);
    setShortcutModalOpen(true);
  };

  const openEditShortcut = (sc: QuickShortcut) => {
    setEditingShortcut(sc);
    setScTitle(sc.title);
    setScUrl(sc.url || '');
    setScInternalTab(sc.internalTab || '');
    setScIconKey(sc.iconKey);
    setScColorHex(sc.colorHex);
    setScError(null);
    setShortcutModalOpen(true);
  };

  const handleSaveShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = scTitle.trim();
    if (!cleanTitle) {
      setScError('Please enter a shortcut name.');
      return;
    }
    let normalizedUrl: string | undefined;
    if (scUrl.trim()) {
      const valid = isValidHttpUrl(scUrl);
      if (!valid) {
        setScError('Enter a valid website URL (e.g. https://example.com or example.com).');
        return;
      }
      normalizedUrl = valid;
    }
    if (!normalizedUrl && !scInternalTab) {
      setScError('Provide either a website URL or choose a StudyFlow tab.');
      return;
    }

    if (editingShortcut) {
      onUpdateShortcuts(
        shortcuts.map((s) =>
          s.id === editingShortcut.id
            ? {
                ...s,
                title: cleanTitle,
                url: normalizedUrl,
                internalTab: scInternalTab || undefined,
                iconKey: scIconKey,
                colorHex: scColorHex,
              }
            : s
        )
      );
    } else {
      const newSc: QuickShortcut = {
        id: `sc-${Date.now()}`,
        title: cleanTitle,
        url: normalizedUrl,
        internalTab: scInternalTab || undefined,
        iconKey: scIconKey,
        colorHex: scColorHex,
        category: scInternalTab ? 'study' : 'web',
        visitCount: 0,
      };
      onUpdateShortcuts([...shortcuts, newSc]);
    }
    setShortcutModalOpen(false);
  };

  const handleMoveShortcut = (id: string, delta: number) => {
    const idx = shortcuts.findIndex((s) => s.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= shortcuts.length) return;
    const copy = [...shortcuts];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    onUpdateShortcuts(copy);
  };

  const handleDropShortcut = (targetId: string) => {
    if (!dragShortcutId || dragShortcutId === targetId) return;
    const fromIdx = shortcuts.findIndex((s) => s.id === dragShortcutId);
    const toIdx = shortcuts.findIndex((s) => s.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...shortcuts];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    onUpdateShortcuts(copy);
    setDragShortcutId(null);
  };

  const bumpShortcutVisit = (sc: QuickShortcut) => {
    onUpdateShortcuts(
      shortcuts.map((s) => (s.id === sc.id ? { ...s, visitCount: (s.visitCount || 0) + 1 } : s))
    );
    onRecordHistory({
      title: sc.title,
      url: sc.url,
      internalTab: sc.internalTab,
    });
  };

  const handleCustomWallpaperFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid PNG, JPG, or WebP image file.');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setUploadError('Image must be 2.5 MB or smaller so it fits safely in browser storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdatePrefs({
          wallpaperId: 'custom',
          customWallpaperDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const currentEngineMeta = ENGINE_OPTIONS.find((e) => e.id === engine) || ENGINE_OPTIONS[0];
  const primaryText = useLightInk ? 'text-white' : 'text-slate-900';
  const secondaryText = useLightInk ? 'text-white/80' : 'text-slate-600';
  const glassTopBtn = useLightInk
    ? 'bg-slate-950/38 hover:bg-slate-950/60 border-white/18 text-white'
    : 'bg-white/75 hover:bg-white border-slate-300/80 text-slate-800';
  const glassPanel = useLightInk
    ? 'bg-slate-950/48 border-white/15 text-white backdrop-blur-xl'
    : 'bg-white/82 border-slate-200/90 text-slate-900 backdrop-blur-xl';

  return (
    <div className="relative min-h-[calc(100vh-110px)] w-full overflow-hidden">
      {/* Dynamic Wallpaper Layer */}
      {activeWallpaper.kind === 'image' || activeWallpaper.kind === 'custom' ? (
        <img
          src={activeWallpaper.imageSrc}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none ${
            activeWallpaper.kind === 'clean' ? 'bg-slate-100 dark:bg-slate-950' : ''
          }`}
          style={
            activeWallpaper.kind === 'gradient'
              ? { background: activeWallpaper.previewCss }
              : undefined
          }
        />
      )}

      {/* Subtle Animated Compositor-Only Light Ribbons */}
      {prefs.animatedBackground && activeWallpaper.kind !== 'clean' && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl animate-pulse"
            style={{
              background: `radial-gradient(circle, ${prefs.accentHex}, transparent 70%)`,
              animationDuration: '7s',
            }}
          />
          <div
            className="absolute bottom-[-120px] right-[-80px] w-[460px] h-[460px] rounded-full opacity-22 blur-3xl animate-pulse"
            style={{
              background: 'radial-gradient(circle, #06b6d4, transparent 70%)',
              animationDuration: '9s',
            }}
          />
        </div>
      )}

      {/* Contrast Scrim & Optional Blur */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none ${activeWallpaper.scrimClass} ${blurClass}`}
      />

      {/* Foreground Content */}
      <div className="relative z-10 max-w-[1160px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col gap-7 sm:gap-9">
        {/* Top Brand & Personalization Row */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <StudyFlowLogo size={38} accentHex={prefs.accentHex} />
            <div className="min-w-0 leading-tight">
              <p className={`text-base sm:text-lg font-display font-bold tracking-tight truncate ${primaryText}`}>
                StudyFlow AI
              </p>
              <p className={`text-[11px] font-medium truncate ${secondaryText}`}>
                {language === 'te' ? 'స్మార్ట్ స్టడీ బ్రౌజర్' : 'Smart Student Browser'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {prefs.showGreetingClock && (
              <div
                className={`hidden md:flex items-center gap-2 h-9 px-3 rounded-xl border text-xs font-mono-tabular backdrop-blur-md ${glassTopBtn}`}
              >
                <Clock className="w-3.5 h-3.5 opacity-80" />
                <span className="font-semibold">{clockStr}</span>
                <span className="opacity-50">·</span>
                <span className="font-sans text-[11px] opacity-85">{dateStr}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowCustomizer(true)}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold backdrop-blur-md transition-colors whitespace-nowrap shrink-0 ${glassTopBtn}`}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: prefs.accentHex }} />
              <span>{language === 'te' ? 'కస్టమైజ్' : 'Customize'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border backdrop-blur-md transition-colors shrink-0 ${glassTopBtn}`}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <label
              className={`inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border backdrop-blur-md text-xs font-medium shrink-0 ${glassTopBtn}`}
            >
              <Globe className="w-3.5 h-3.5 opacity-80" />
              <span className="sr-only">Language</span>
              <select
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-slate-900 text-white">
                    {l.code.toUpperCase()} · {l.nativeName}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={onOpenProfile}
              className={`inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-xl border backdrop-blur-md transition-colors shrink-0 ${glassTopBtn}`}
            >
              <span
                className="w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                style={{ backgroundColor: prefs.accentHex }}
              >
                {(studentName.trim() || 'ST').slice(0, 2).toUpperCase()}
              </span>
              <span className="text-xs font-semibold hidden sm:inline max-w-[100px] truncate">
                {studentName.trim() || 'Student'}
              </span>
            </button>
          </div>
        </header>

        {/* Hero Greeting + Centered Smart Search Bar */}
        <section className="flex flex-col items-center text-center pt-2 sm:pt-6 gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h1
              className={`text-3xl sm:text-5xl font-display font-bold tracking-tight text-balance drop-shadow-xs ${primaryText}`}
            >
              {getGreetingText(now.getHours(), language, studentName)}
            </h1>
            <p className={`text-sm sm:text-base font-medium ${secondaryText}`}>
              {language === 'te'
                ? 'గూగుల్, యూట్యూబ్, వికీపీడియా, AI ట్యూటర్ మరియు మీ అన్ని స్టడీ టూల్స్ ఒకే చోట.'
                : 'Search the web, ask StudyFlow AI, or launch any lab, class, and study tool in a new tab.'}
            </p>
          </div>

          {/* Smart Search Omnibox */}
          <div ref={searchBoxRef} className="relative w-full max-w-3xl text-left">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSearchSubmit(searchText, engine, false);
              }}
              className="flex flex-col sm:flex-row sm:items-center gap-2 p-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-700/90 shadow-2xl backdrop-blur-xl transition-all focus-within:ring-2"
              style={{ boxShadow: '0 24px 60px -20px rgba(2, 6, 23, 0.48)' }}
            >
              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                <select
                  aria-label="Search engine"
                  value={engine}
                  onChange={(e) => setEngine(e.target.value as SearchEngineId)}
                  className="h-10 px-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 focus:outline-none cursor-pointer shrink-0"
                >
                  {ENGINE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {language === 'te' ? opt.teluguLabel : opt.label}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  value={searchText}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={currentEngineMeta.placeholder}
                  aria-label="Smart browser search bar"
                  className="flex-1 min-w-0 h-10 px-2 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  title={voiceListening ? 'Stop voice search' : 'Voice search (EN / TE)'}
                  aria-label="Voice search"
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    voiceListening
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {voiceListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleSearchSubmit(searchText, engine, true)}
                  title="Open search in a separate tab"
                  className="h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
                >
                  {language === 'te' ? 'కొత్త ట్యాబ్' : 'New Tab'}
                </button>

                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: prefs.accentHex }}
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{language === 'te' ? 'వెతకండి' : 'Search'}</span>
                </button>
              </div>
            </form>

            {voiceNotice && (
              <p className="mt-2 px-3 py-1.5 rounded-lg bg-slate-900/85 text-amber-200 text-xs inline-block">
                {voiceNotice}
              </p>
            )}

            {/* Autocomplete: Recent Searches + Educational Suggestions */}
            {searchFocused && (
              <div className="mt-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/98 dark:bg-slate-900/98 shadow-2xl overflow-hidden z-40 relative">
                {searchHistory.length > 0 && (
                  <div className="p-2.5 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between px-2 pb-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                        <History className="w-3 h-3" />
                        {language === 'te' ? 'ఇటీవలి సెర్చ్‌లు' : 'Recent Searches'}
                      </span>
                      <button
                        type="button"
                        onClick={onClearSearchHistory}
                        className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        {language === 'te' ? 'అన్నీ తొలగించు' : 'Clear all'}
                      </button>
                    </div>
                    <div className="space-y-0.5 max-h-40 overflow-y-auto">
                      {searchHistory.slice(0, 6).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 group"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSearchText(item.query);
                              setEngine(item.engine);
                              handleSearchSubmit(item.query, item.engine, false);
                            }}
                            className="flex-1 min-w-0 text-left flex items-center gap-2 text-xs text-slate-800 dark:text-slate-100"
                          >
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{item.query}</span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              · {item.engine}
                            </span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.query}`}
                            onClick={() => onDeleteSearchHistoryItem(item.id)}
                            className="p-1 text-slate-400 hover:text-rose-500 opacity-70 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-2.5">
                  <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-blue-500" />
                    {language === 'te' ? 'సూచించిన ప్రశ్నలు' : 'Suggested Study Searches'}
                  </p>
                  <div className="space-y-0.5">
                    {filteredSuggestions.map((s) => {
                      const label = language === 'te' ? s.teluguText : s.text;
                      return (
                        <button
                          key={s.text}
                          type="button"
                          onClick={() => {
                            setSearchText(label);
                            setEngine(s.engine);
                            handleSearchSubmit(label, s.engine, false);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-lg text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <span className="truncate flex items-center gap-2">
                            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{label}</span>
                          </span>
                          <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap shrink-0">
                            {s.engine}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Quick Inline AI Answer Card */}
            {(quickAiLoading || quickAiAnswer || quickAiError) && (
              <div className="mt-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-4 sm:p-5 shadow-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CartoonCharacterAvatar character={activeCartoonChar} mode="portrait" size="xs" speaking={quickAiLoading} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {activeCartoonChar.name} · Quick AI Answer
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {quickAiQuestion}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTab('study-flow-ai', { query: quickAiQuestion, newTab: true })
                      }
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white"
                      style={{ backgroundColor: prefs.accentHex }}
                    >
                      Open in AI Tutor
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenTab('google-search', { query: quickAiQuestion, newTab: true })
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Google Tab
                    </button>
                    <button
                      type="button"
                      aria-label="Close AI answer"
                      onClick={() => {
                        setQuickAiAnswer('');
                        setQuickAiError(null);
                        setQuickAiQuestion('');
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {quickAiLoading && !quickAiAnswer && (
                  <p className="text-xs text-slate-500 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Thinking with web &amp; study knowledge...
                  </p>
                )}
                {quickAiError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{quickAiError}</p>
                )}
                {quickAiAnswer && (
                  <div className="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap max-h-64 overflow-y-auto pr-1">
                    {quickAiAnswer}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Opera Speed Dial: Quick Website Shortcuts */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className={`text-sm font-bold tracking-tight ${primaryText}`}>
                {language === 'te' ? 'స్పీడ్ డయల్ షార్ట్‌కట్‌లు' : 'Speed Dial Shortcuts'}
              </h2>
              <p className={`text-xs ${secondaryText}`}>
                {language === 'te'
                  ? 'క్లిక్ చేసి తెరవండి · డ్రాగ్ చేసి క్రమం మార్చండి'
                  : 'Click to open · Drag tiles to rearrange · Hover to edit or delete'}
              </p>
            </div>
            <button
              type="button"
              onClick={openAddShortcut}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border text-xs font-semibold backdrop-blur-md transition-colors ${glassTopBtn}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'te' ? 'షార్ట్‌కట్ జోడించు' : 'Add Shortcut'}</span>
            </button>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {shortcuts.map((sc, idx) => {
              const isExternalOnly = Boolean(sc.url && !sc.internalTab);
              const tileInner = (
                <>
                  <span
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shadow-md shrink-0 overflow-hidden bg-white/95 dark:bg-slate-900"
                    style={
                      !sc.url
                        ? { backgroundColor: sc.colorHex }
                        : { border: `1px solid ${sc.colorHex}35` }
                    }
                  >
                    <ShortcutIconGlyph shortcut={sc} />
                  </span>
                  <span className="text-xs font-semibold truncate max-w-full">{sc.title}</span>
                </>
              );

              return (
                <div
                  key={sc.id}
                  draggable
                  onDragStart={() => setDragShortcutId(sc.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropShortcut(sc.id);
                  }}
                  onDragEnd={() => setDragShortcutId(null)}
                  className={`group relative rounded-2xl border p-3 flex flex-col items-center justify-center gap-2 transition-transform hover:-translate-y-0.5 ${glassPanel}`}
                >
                  {isExternalOnly ? (
                    <a
                      href={sc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => bumpShortcutVisit(sc)}
                      className="w-full flex flex-col items-center gap-2 text-center"
                    >
                      {tileInner}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        bumpShortcutVisit(sc);
                        if (sc.internalTab) {
                          onOpenTab(sc.internalTab, { newTab: true });
                        }
                      }}
                      className="w-full flex flex-col items-center gap-2 text-center"
                    >
                      {tileInner}
                    </button>
                  )}

                  {/* Quick Hover Actions */}
                  <div className="absolute top-1.5 right-1.5 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    {idx > 0 && (
                      <button
                        type="button"
                        aria-label={`Move ${sc.title} left`}
                        onClick={() => handleMoveShortcut(sc.id, -1)}
                        className="w-5 h-5 rounded-md bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900"
                      >
                        <ArrowLeft className="w-2.5 h-2.5" />
                      </button>
                    )}
                    {idx < shortcuts.length - 1 && (
                      <button
                        type="button"
                        aria-label={`Move ${sc.title} right`}
                        onClick={() => handleMoveShortcut(sc.id, 1)}
                        className="w-5 h-5 rounded-md bg-slate-900/75 text-white flex items-center justify-center hover:bg-slate-900"
                      >
                        <ArrowRight className="w-2.5 h-2.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Edit ${sc.title}`}
                      onClick={() => openEditShortcut(sc)}
                      className="w-5 h-5 rounded-md bg-slate-900/75 text-white flex items-center justify-center hover:bg-blue-600"
                    >
                      <Pencil className="w-2.5 h-2.5" />
                    </button>
                    {confirmDeleteId === sc.id ? (
                      <button
                        type="button"
                        aria-label={`Confirm delete ${sc.title}`}
                        onClick={() => {
                          onUpdateShortcuts(shortcuts.filter((item) => item.id !== sc.id));
                          setConfirmDeleteId(null);
                        }}
                        className="px-1.5 h-5 rounded-md bg-rose-600 text-white text-[9px] font-bold"
                      >
                        Del
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${sc.title}`}
                        onClick={() => setConfirmDeleteId(sc.id)}
                        className="w-5 h-5 rounded-md bg-slate-900/75 text-white flex items-center justify-center hover:bg-rose-600"
                      >
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* All Classes & Courses Live YouTube Video Hub */}
        <HomeYouTubeClassesShelf
          language={language}
          useLightInk={useLightInk}
          accentHex={prefs.accentHex}
          glassPanelClass={glassPanel}
          onOpenTab={onOpenTab}
        />

        {/* StudyFlow AI Tabs & Favourite Features Grid */}
        {prefs.showModuleStrip && (
          <section className={`rounded-3xl border p-4 sm:p-5 space-y-4 ${glassPanel}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold tracking-tight">
                  {language === 'te' ? 'అధ్యయన ట్యాబ్‌లు & ఫీచర్లు' : 'StudyFlow Tabs & Features'}
                </h2>
                <p className={`text-xs ${useLightInk ? 'text-white/70' : 'text-slate-500'}`}>
                  {language === 'te'
                    ? 'ఏ ఫీచర్‌నైనా నేరుగా కొత్త బ్రౌజర్ ట్యాబ్‌లో తెరవండి'
                    : 'Open any AI tutor, lab, game, or study workspace directly as a tab'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {MODULE_CATEGORIES.map((cat) => {
                  const active = moduleCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setModuleCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'text-white'
                          : useLightInk
                          ? 'text-white/75 hover:bg-white/10'
                          : 'text-slate-600 hover:bg-slate-200/80'
                      }`}
                      style={active ? { backgroundColor: prefs.accentHex } : undefined}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {visibleModules.map((mod) => {
                const Icon = getTabIcon(mod.tab);
                const isFav = prefs.favoriteModules.includes(mod.tab);
                return (
                  <div
                    key={mod.tab}
                    className={`group relative rounded-xl border p-2.5 flex items-center gap-2 transition-colors ${
                      useLightInk
                        ? 'border-white/12 bg-white/6 hover:bg-white/14'
                        : 'border-slate-200/80 bg-white/70 hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTab(mod.tab, { newTab: true })}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white"
                        style={{ backgroundColor: mod.accentHex }}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold truncate">
                          {language === 'te' ? mod.teluguLabel : mod.label}
                        </span>
                        <span
                          className={`block text-[10px] truncate ${
                            useLightInk ? 'text-white/60' : 'text-slate-500'
                          }`}
                        >
                          {mod.category}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={isFav ? `Unpin ${mod.label}` : `Favourite ${mod.label}`}
                      onClick={() => handleToggleFavoriteModule(mod.tab)}
                      className={`p-1 rounded-md shrink-0 transition-colors ${
                        isFav
                          ? 'text-amber-400'
                          : 'opacity-40 group-hover:opacity-100 hover:text-amber-400'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Bottom Utility Shelf: Bookmarks, Recently Visited, Frequently Visited, Cartoon Guides */}
        <section className={`rounded-3xl border p-4 sm:p-5 space-y-4 ${glassPanel}`}>
          <div className="flex flex-wrap items-center gap-1.5 border-b border-current/10 pb-3">
            {[
              { id: 'bookmarks' as const, label: `Bookmarks (${bookmarks.length})`, Icon: Bookmark },
              { id: 'recent' as const, label: 'Recently Visited', Icon: Clock },
              { id: 'frequent' as const, label: 'Frequently Visited', Icon: TrendingUp },
              { id: 'guides' as const, label: 'Cartoon Guides (25)', Icon: Sparkles },
            ].map(({ id, label, Icon }) => {
              const active = utilityTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setUtilityTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white'
                      : useLightInk
                      ? 'text-white/75 hover:bg-white/10'
                      : 'text-slate-600 hover:bg-slate-200/80'
                  }`}
                  style={active ? { backgroundColor: prefs.accentHex } : undefined}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {utilityTab === 'bookmarks' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {bookmarks.length === 0 ? (
                <p className="text-xs opacity-70 col-span-full py-4 text-center">
                  No bookmarks yet. Click the star icon in the address bar to save any page.
                </p>
              ) : (
                bookmarks.map((bm) => (
                  <div
                    key={bm.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border ${
                      useLightInk
                        ? 'border-white/12 bg-white/6 hover:bg-white/12'
                        : 'border-slate-200/80 bg-white/70 hover:bg-white'
                    }`}
                  >
                    {bm.url && !bm.internalTab ? (
                      <a
                        href={bm.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 min-w-0 flex-1 text-xs font-semibold"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="truncate">{bm.title}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          bm.internalTab && onOpenTab(bm.internalTab, { query: bm.query, newTab: true })
                        }
                        className="flex items-center gap-2 min-w-0 flex-1 text-left text-xs font-semibold"
                      >
                        <Bookmark className="w-3.5 h-3.5 shrink-0 text-amber-400 fill-amber-400" />
                        <span className="truncate">{bm.title}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove bookmark ${bm.title}`}
                      onClick={() =>
                        onToggleBookmark({
                          title: bm.title,
                          url: bm.url,
                          internalTab: bm.internalTab,
                          query: bm.query,
                        })
                      }
                      className="p-1 opacity-55 hover:opacity-100 hover:text-rose-400 shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {(utilityTab === 'recent' || utilityTab === 'frequent') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {(utilityTab === 'recent' ? recentHistory : frequentHistory).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    if (entry.internalTab) {
                      onOpenTab(entry.internalTab, { query: entry.query, newTab: true });
                    } else if (entry.url) {
                      onOpenTab('google-search', { query: entry.url, newTab: true });
                    }
                  }}
                  className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                    useLightInk
                      ? 'border-white/12 bg-white/6 hover:bg-white/12'
                      : 'border-slate-200/80 bg-white/70 hover:bg-white'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold truncate">{entry.title}</span>
                    <span
                      className={`block text-[10px] font-mono-tabular ${
                        useLightInk ? 'text-white/60' : 'text-slate-500'
                      }`}
                    >
                      {entry.count} {entry.count === 1 ? 'visit' : 'visits'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {utilityTab === 'guides' && (
            <div className="space-y-3 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 rounded-2xl p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CartoonCharacterAvatar character={activeCartoonChar} mode="full" size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">
                      {activeCartoonChar.name} ({activeCartoonChar.teluguName}) · {activeCartoonChar.role}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {activeCartoonChar.specialty}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenTab('avatar-classroom', { newTab: true })}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold"
                  >
                    AI Classroom
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTab('live-ai', { newTab: true })}
                    className="px-3 py-1.5 rounded-lg text-white text-[11px] font-semibold"
                    style={{ backgroundColor: prefs.accentHex }}
                  >
                    Live AI Talk
                  </button>
                </div>
              </div>
              <CartoonCharacterPicker
                selectedId={activeCartoonChar.id}
                onSelect={onSelectCartoonChar}
                compact
              />
            </div>
          )}
        </section>
      </div>

      {/* Add / Edit Shortcut Modal */}
      {shortcutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveShortcut}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {editingShortcut ? 'Edit Shortcut' : 'Add Quick Website Shortcut'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShortcutModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">Name</span>
                <input
                  type="text"
                  value={scTitle}
                  onChange={(e) => setScTitle(e.target.value)}
                  placeholder="e.g. Khan Academy"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500/35"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Website URL (optional)
                </span>
                <input
                  type="text"
                  value={scUrl}
                  onChange={(e) => setScUrl(e.target.value)}
                  placeholder="https://www.khanacademy.org"
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500/35"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-600 dark:text-slate-300">
                  Or Open StudyFlow Tab
                </span>
                <select
                  value={scInternalTab}
                  onChange={(e) => setScInternalTab(e.target.value as ActiveTab | '')}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none"
                >
                  <option value="">External website only</option>
                  {BROWSER_MODULE_PRESETS.filter((p) => p.tab !== 'browser-home').map((p) => (
                    <option key={p.tab} value={p.tab}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">Icon</span>
                <div className="grid grid-cols-6 gap-1.5">
                  {SHORTCUT_ICON_CHOICES.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setScIconKey(opt.key)}
                      title={opt.label}
                      className={`h-9 rounded-xl border flex items-center justify-center transition-colors ${
                        scIconKey === opt.key
                          ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {renderIconByKey(opt.key, 'w-4 h-4')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-600 dark:text-slate-300 block">
                  Tile Accent Color
                </span>
                <div className="flex items-center gap-2">
                  {BROWSER_ACCENT_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.label}
                      onClick={() => setScColorHex(c.hex)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        scColorHex === c.hex ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              {scError && <p className="text-rose-600 dark:text-rose-400 text-[11px]">{scError}</p>}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShortcutModalOpen(false)}
                className="px-3.5 h-9 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 h-9 rounded-xl text-white text-xs font-bold"
                style={{ backgroundColor: prefs.accentHex }}
              >
                {editingShortcut ? 'Save Changes' : 'Add Shortcut'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Wallpaper & Theme Customizer Modal */}
      {showCustomizer && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4" style={{ color: prefs.accentHex }} />
                <h3 className="text-sm font-bold">Customize Browser Theme &amp; Wallpaper</h3>
              </div>
              <button
                type="button"
                aria-label="Close customizer"
                onClick={() => setShowCustomizer(false)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Wallpaper Gallery */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Dynamic Wallpapers
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {BROWSER_WALLPAPERS.map((wp) => {
                  const selected = prefs.wallpaperId === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ wallpaperId: wp.id })}
                      className={`group relative h-20 rounded-xl overflow-hidden border-2 transition-all text-left ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-blue-500 border-white'
                          : 'border-slate-200 dark:border-slate-700 hover:opacity-95'
                      }`}
                    >
                      <div className="absolute inset-0" style={{ background: wp.previewCss }} />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 to-transparent p-2">
                        <span className="text-[11px] font-semibold text-white">
                          {language === 'te' ? wp.teluguLabel : wp.label}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Upload Custom Image */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCustomWallpaperFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Custom Wallpaper</span>
                </button>
                {prefs.customWallpaperDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePrefs({ wallpaperId: 'aurora-horizon', customWallpaperDataUrl: '' })
                    }
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Clear Custom</span>
                  </button>
                )}
                {uploadError && <p className="text-xs text-rose-500 w-full">{uploadError}</p>}
              </div>
            </div>

            {/* Accent Color */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Browser Accent Theme
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {BROWSER_ACCENT_COLORS.map((c) => {
                  const active = prefs.accentHex === c.hex;
                  return (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => onUpdatePrefs({ accentHex: c.hex })}
                      className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border text-xs font-medium ${
                        active
                          ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c.hex }} />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Visual Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-semibold">Animated Background Glow</span>
                <input
                  type="checkbox"
                  checked={prefs.animatedBackground}
                  onChange={(e) => onUpdatePrefs({ animatedBackground: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-semibold">Show Live Clock</span>
                <input
                  type="checkbox"
                  checked={prefs.showGreetingClock}
                  onChange={(e) => onUpdatePrefs({ showGreetingClock: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
              </label>
              <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <span className="font-semibold">Show StudyFlow Module Grid</span>
                <input
                  type="checkbox"
                  checked={prefs.showModuleStrip}
                  onChange={(e) => onUpdatePrefs({ showModuleStrip: e.target.checked })}
                  className="w-4 h-4 accent-blue-600"
                />
              </label>
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <span className="font-semibold">Wallpaper Blur</span>
                <select
                  value={prefs.overlayBlur}
                  onChange={(e) =>
                    onUpdatePrefs({ overlayBlur: e.target.value as 'none' | 'soft' | 'deep' })
                  }
                  className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg text-xs font-medium"
                >
                  <option value="none">Crisp</option>
                  <option value="soft">Soft</option>
                  <option value="deep">Deep</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleDark}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{isDark ? 'Switch to Light' : 'Switch to Dark'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomizer(false);
                    onOpenSettings();
                  }}
                  className="px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  All App Settings
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomizer(false)}
                className="px-4 h-9 rounded-xl text-white text-xs font-bold"
                style={{ backgroundColor: prefs.accentHex }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

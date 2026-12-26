import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  BellOff,
  BookOpen,
  Compass,
  Globe,
  Home,
  Menu,
  Mic,
  Moon,
  MousePointer,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { createSeedWorkspace } from './data/seedData';
import { getTranslations, interpolate } from './i18n';
import { getLanguageMeta, SUPPORTED_LANGUAGES } from './i18n/languages';
import { LanguageCode } from './i18n/types';
import {
  ActiveTab,
  BitDifficulty,
  CurriculumTierId,
  ExamGoal,
  Flashcard,
  FlashcardDifficulty,
  FocusMode,
  GeneratedLevelCacheEntry,
  LevelCompletionRecord,
  ReviewRating,
  StudyNote,
  StudySessionLog,
  StudyWorkspaceState,
} from './types/study';
import { calculateNextReview } from './utils/sm2';
import { playFocusChime } from './utils/sound';
import { OverviewView } from './components/OverviewView';
import { SyllabusView } from './components/SyllabusView';
import { FlashcardBatchItem, FlashcardsView } from './components/FlashcardsView';
import { NotesView } from './components/NotesView';
import { ScannerView } from './components/ScannerView';
import { PlannerView } from './components/PlannerView';
import { ResumeBuilderView } from './components/ResumeBuilderView';
import { YogaRelaxView } from './components/YogaRelaxView';
import { ModelPapersPanel } from './components/ModelPapersPanel';
import { StudyScheduleView } from './components/StudyScheduleView';
import { StudyBoardAssistantView } from './components/StudyBoardAssistantView';
import { FriendsSocialView } from './components/FriendsSocialView';
import { IndiaGovtHubView } from './components/IndiaGovtHubView';
import { StudyFlowAiView } from './components/StudyFlowAiView';
import { CollaborationHubView } from './components/CollaborationHubView';
import { ExamSystemView } from './components/ExamSystemView';
import { UniverseFutureIndiaView } from './components/UniverseFutureIndiaView';
import { RewardsPortalsView } from './components/RewardsPortalsView';
import { KnowledgeUniverseGameView } from './components/KnowledgeUniverseGameView';
import { AvatarClassroomView } from './components/AvatarClassroomView';
import { ChessArenaView } from './components/ChessArenaView';
import { BrainTrainingArenaView } from './components/BrainTrainingArenaView';
import { MultiplayerLobbyView } from './components/MultiplayerLobbyView';
import { Global3DWorldExplorerView } from './components/Global3DWorldExplorerView';
import { SecurityPrivacyDashboardView } from './components/SecurityPrivacyDashboardView';
import { MediaPermissionsManagerView } from './components/MediaPermissionsManagerView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { useFirebase } from './contexts/FirebaseContext';
import { getSocialScheduleStrings } from './i18n/socialScheduleLocales';
import { APP_BOX_MODULES, IntroVideoOverlay } from './components/IntroVideoOverlay';
import {
  BlueCursorEffect,
  CURSOR_EFFECT_OPTIONS,
  CursorEffectMode,
} from './components/BlueCursorEffect';
import { SCANNER_TRANSLATIONS } from './i18n/scannerLocales';
import { SYLLABUS_TRANSLATIONS } from './i18n/syllabusLocales';
import { ScreenTimeBar } from './components/ScreenTimeBar';
import { StudioSettingsModal } from './components/StudioSettingsModal';
import { LiveAiWaveformIcon } from './components/LiveAiWaveformIcon';
import { FuturisticAiBackground } from './components/FuturisticAiBackground';
import { LiveAiAssistantView } from './components/LiveAiAssistantView';
import { UniversalQuickAskBar } from './components/UniversalQuickAskBar';
import { TypingMasterView } from './components/TypingMasterView';
import { LiveClockBadge } from './components/LiveClockBadge';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  formatLocalDate,
  getCurrentDateISO,
  getCurrentHHMM,
  getCurrentWeekdayShort,
  useSynchronizedClock,
} from './services/timeService';
import {
  loadStudioProfile,
  saveStudioProfile,
  StudioProfileSettings,
} from './data/studioProfiles';
import {
  CartoonTeacherCharacter,
  getCartoonCharacterById,
  getSelectedCartoonCharacterId,
  setSelectedCartoonCharacterId,
  subscribeCartoonCharacterChange,
} from './data/cartoonCharacters';
import { CartoonCharacterAvatar } from './components/CartoonCharacterAvatar';
import { CartoonCharacterPicker } from './components/CartoonCharacterPicker';
import { BrowserTabBar } from './components/BrowserTabBar';
import { BrowserHomeView } from './components/BrowserHomeView';
import {
  DictionaryTabView,
  GoogleSearchTabView,
  WikipediaTabView,
  YouTubeStudyTabView,
} from './components/BrowserSearchViews';
import { ScienceLab3DView } from './components/ScienceLab3DView';
import { ScienceMuseumUniverseView } from './components/ScienceMuseumUniverseView';
import { BusinessPitchGeneratorView } from './components/BusinessPitchGeneratorView';
import {
  BrowserPreferences,
  BrowserState,
  BrowserTabItem,
  getTabDefaultTitle,
  isValidHttpUrl,
  loadBrowserState,
  QuickShortcut,
  saveBrowserState,
  SearchEngineId,
} from './data/browserHomeData';

const STORAGE_KEY = 'folio_study_workspace_v1';
const THEME_KEY = 'folio_study_theme';
const LANG_KEY = 'folio_study_lang_v1';
const LEVELS_KEY = 'folio_study_levels_v1';
const BITS_CACHE_KEY = 'folio_study_bits_cache_v1';
const CURSOR_KEY = 'studyflow_cursor_effect_v2';

function detectInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANG_KEY) as LanguageCode | null;
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
    const navLang = (navigator.language || 'en').slice(0, 2).toLowerCase() as LanguageCode;
    if (SUPPORTED_LANGUAGES.some((l) => l.code === navLang)) {
      return navLang;
    }
  } catch {
    // Fallback to English
  }
  return 'en';
}

function loadWorkspace(lang: LanguageCode): StudyWorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudyWorkspaceState;
      if (parsed && Array.isArray(parsed.decks) && Array.isArray(parsed.cards)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed workspace
  }
  return createSeedWorkspace(lang);
}

function formatShortClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>(detectInitialLanguage);
  const t = useMemo(() => getTranslations(language), [language]);
  const langMeta = useMemo(() => getLanguageMeta(language), [language]);
  const [cursorEffect, setCursorEffect] = useState<CursorEffectMode>(() => {
    try {
      const saved = localStorage.getItem(CURSOR_KEY) as CursorEffectMode | null;
      if (saved && CURSOR_EFFECT_OPTIONS.some((opt) => opt.id === saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'pixel-trail';
  });

  const [workspace, setWorkspace] = useState<StudyWorkspaceState>(() =>
    loadWorkspace(detectInitialLanguage())
  );
  const [pendingInvite, setPendingInvite] = useState<{
    groupId: string;
    inviteCode?: string;
  } | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const gid = params.get('joinGroup')?.trim();
      const inv = params.get('invite')?.trim();
      if (gid) return { groupId: gid, inviteCode: inv || undefined };
    } catch {
      // ignore
    }
    return null;
  });

  const [browserState, setBrowserState] = useState<BrowserState>(() => {
    const initial = loadBrowserState();
    if (pendingInvite) {
      const collabExisting = initial.tabs.find((t) => t.tab === 'collab');
      if (collabExisting) {
        return { ...initial, activeBrowserTabId: collabExisting.id };
      }
      const collabTab: BrowserTabItem = {
        id: `tab-collab-${Date.now()}`,
        title: 'Collaborate',
        tab: 'collab',
        lastVisitedAt: Date.now(),
      };
      return {
        ...initial,
        tabs: [...initial.tabs, collabTab],
        activeBrowserTabId: collabTab.id,
      };
    }
    return initial;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (pendingInvite) return 'collab';
    const current = browserState.tabs.find((t) => t.id === browserState.activeBrowserTabId);
    return current?.tab || 'browser-home';
  });
  const [navHistory, setNavHistory] = useState<ActiveTab[]>(() => [
    pendingInvite ? 'collab' : 'browser-home',
  ]);
  const [navCursor, setNavCursor] = useState(0);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [omniboxListening, setOmniboxListening] = useState(false);
  const skipHistoryPushRef = useRef(false);
  const omniboxRecRef = useRef<{
    lang: string;
    interimResults: boolean;
    maxAlternatives: number;
    start: () => void;
    stop: () => void;
    onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
    onerror: (() => void) | null;
    onend: (() => void) | null;
  } | null>(null);

  const [overviewSubTab, setOverviewSubTab] = useState<'desk' | 'planner'>('desk');
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [startDeckStudy, setStartDeckStudy] = useState(false);
  const [showIntroVideo, setShowIntroVideo] = useState<boolean>(() => {
    if (pendingInvite) return false;
    try {
      return sessionStorage.getItem('studyflow_intro_seen_v1') !== '1';
    } catch {
      return true;
    }
  });

  const [levelProgress, setLevelProgress] = useState<Record<string, LevelCompletionRecord>>(() => {
    try {
      const raw = localStorage.getItem(LEVELS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore parse errors
    }
    return {};
  });

  const [generatedCache, setGeneratedCache] = useState<Record<string, GeneratedLevelCacheEntry>>(
    () => {
      try {
        const raw = localStorage.getItem(BITS_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch {
        // Ignore parse errors
      }
      return {};
    }
  );

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const [studioProfile, setStudioProfile] = useState<StudioProfileSettings>(() =>
    loadStudioProfile()
  );
  const [showStudioSettings, setShowStudioSettings] = useState(false);
  const [settingsSetupMode, setSettingsSetupMode] = useState(false);
  // Held strictly in React memory (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [activeCartoonChar, setActiveCartoonChar] = useState<CartoonTeacherCharacter>(() =>
    getCartoonCharacterById(getSelectedCartoonCharacterId())
  );

  useEffect(() => {
    return subscribeCartoonCharacterChange((next) => setActiveCartoonChar(next));
  }, []);

  useEffect(() => {
    saveBrowserState(browserState);
  }, [browserState]);

  useEffect(() => {
    return () => {
      omniboxRecRef.current?.stop();
    };
  }, []);

  // Keep browser tab strip and navigation history synced whenever any existing module calls setActiveTab
  useEffect(() => {
    setBrowserState((prev) => {
      const current = prev.tabs.find((t) => t.id === prev.activeBrowserTabId);
      if (current && current.tab === activeTab) return prev;
      const existing = prev.tabs.find((t) => t.tab === activeTab && !t.query);
      if (existing) {
        return {
          ...prev,
          activeBrowserTabId: existing.id,
          tabs: prev.tabs.map((t) =>
            t.id === existing.id ? { ...t, lastVisitedAt: Date.now() } : t
          ),
        };
      }
      const nextId = `tab-${activeTab}-${Date.now()}`;
      const newTab: BrowserTabItem = {
        id: nextId,
        title: getTabDefaultTitle(activeTab),
        tab: activeTab,
        lastVisitedAt: Date.now(),
      };
      return {
        ...prev,
        tabs: [...prev.tabs, newTab].slice(-16),
        activeBrowserTabId: nextId,
      };
    });

    if (skipHistoryPushRef.current) {
      skipHistoryPushRef.current = false;
      return;
    }
    if (navHistory[navCursor] !== activeTab) {
      const nextHist = [...navHistory.slice(0, navCursor + 1), activeTab].slice(-30);
      setNavHistory(nextHist);
      setNavCursor(nextHist.length - 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const activeBrowserTab = useMemo(
    () =>
      browserState.tabs.find((t) => t.id === browserState.activeBrowserTabId) ||
      browserState.tabs[0],
    [browserState.tabs, browserState.activeBrowserTabId]
  );

  const handleRecordBrowserHistory = (entry: {
    title: string;
    url?: string;
    internalTab?: ActiveTab;
    query?: string;
  }) => {
    const keyTitle = entry.title.trim();
    if (!keyTitle) return;
    setBrowserState((prev) => {
      const idx = prev.history.findIndex(
        (h) =>
          (entry.url && h.url === entry.url) ||
          (entry.internalTab && h.internalTab === entry.internalTab && (h.query || '') === (entry.query || ''))
      );
      if (idx >= 0) {
        const updated = [...prev.history];
        updated[idx] = {
          ...updated[idx],
          visitedAt: Date.now(),
          count: (updated[idx].count || 1) + 1,
        };
        return { ...prev, history: updated };
      }
      return {
        ...prev,
        history: [
          {
            id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: keyTitle,
            url: entry.url,
            internalTab: entry.internalTab,
            query: entry.query,
            visitedAt: Date.now(),
            count: 1,
          },
          ...prev.history,
        ].slice(0, 40),
      };
    });
  };

  const handleRecordSearchHistory = (query: string, engine: SearchEngineId) => {
    const q = query.trim();
    if (!q) return;
    setBrowserState((prev) => ({
      ...prev,
      searchHistory: [
        { id: `sh-${Date.now()}`, query: q, engine, searchedAt: Date.now() },
        ...prev.searchHistory.filter(
          (item) => !(item.query.toLowerCase() === q.toLowerCase() && item.engine === engine)
        ),
      ].slice(0, 20),
    }));
  };

  const handleOpenBrowserTab = (
    tab: ActiveTab,
    opts?: { query?: string; engine?: SearchEngineId; newTab?: boolean }
  ) => {
    const q = opts?.query?.trim();
    const forceNew = Boolean(opts?.newTab);
    const title = getTabDefaultTitle(tab, q);
    setBrowserState((prev) => {
      const reusable = !forceNew
        ? prev.tabs.find((t) => t.tab === tab && (!q || t.query === q))
        : prev.tabs.find((t) => t.tab === tab && !q && !t.query);
      if (reusable) {
        return {
          ...prev,
          activeBrowserTabId: reusable.id,
          tabs: prev.tabs.map((t) =>
            t.id === reusable.id
              ? { ...t, query: q ?? t.query, engine: opts?.engine ?? t.engine, lastVisitedAt: Date.now() }
              : t
          ),
        };
      }
      const nextId = `tab-${tab}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const item: BrowserTabItem = {
        id: nextId,
        title,
        tab,
        query: q,
        engine: opts?.engine,
        lastVisitedAt: Date.now(),
      };
      return {
        ...prev,
        tabs: [...prev.tabs, item].slice(-16),
        activeBrowserTabId: nextId,
      };
    });
    if (tab !== 'browser-home') {
      handleRecordBrowserHistory({ title, internalTab: tab, query: q });
    }
    setActiveTab(tab);
    if (tab !== 'flashcards') setActiveDeckId(null);
  };

  const handleSelectBrowserTab = (tabId: string) => {
    const target = browserState.tabs.find((t) => t.id === tabId);
    if (!target) return;
    setBrowserState((prev) => ({
      ...prev,
      activeBrowserTabId: tabId,
      tabs: prev.tabs.map((t) => (t.id === tabId ? { ...t, lastVisitedAt: Date.now() } : t)),
    }));
    setActiveTab(target.tab);
    if (target.tab !== 'flashcards') setActiveDeckId(null);
  };

  const handleCloseBrowserTab = (tabId: string) => {
    if (browserState.tabs.length <= 1) return;
    const idx = browserState.tabs.findIndex((t) => t.id === tabId);
    const remaining = browserState.tabs.filter((t) => t.id !== tabId);
    if (browserState.activeBrowserTabId !== tabId) {
      setBrowserState((prev) => ({
        ...prev,
        tabs: prev.tabs.filter((t) => t.id !== tabId),
      }));
      return;
    }
    const fallback = remaining[Math.max(0, idx - 1)] || remaining[0];
    setBrowserState((prev) => ({
      ...prev,
      tabs: prev.tabs.filter((t) => t.id !== tabId),
      activeBrowserTabId: fallback.id,
    }));
    setActiveTab(fallback.tab);
  };

  const handleReorderBrowserTabs = (fromIndex: number, toIndex: number) => {
    setBrowserState((prev) => {
      const next = [...prev.tabs];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);
      return { ...prev, tabs: next };
    });
  };

  const handleUpdateActiveTabQuery = (nextQuery: string) => {
    const clean = nextQuery.trim();
    setBrowserState((prev) => ({
      ...prev,
      tabs: prev.tabs.map((t) =>
        t.id === prev.activeBrowserTabId
          ? { ...t, query: clean, title: getTabDefaultTitle(t.tab, clean) }
          : t
      ),
    }));
  };

  const handleBrowserGoBack = () => {
    if (navCursor <= 0) return;
    const nextIdx = navCursor - 1;
    skipHistoryPushRef.current = true;
    setNavCursor(nextIdx);
    setActiveTab(navHistory[nextIdx]);
  };

  const handleBrowserGoForward = () => {
    if (navCursor >= navHistory.length - 1) return;
    const nextIdx = navCursor + 1;
    skipHistoryPushRef.current = true;
    setNavCursor(nextIdx);
    setActiveTab(navHistory[nextIdx]);
  };

  const handleOmniboxSubmit = (rawInput: string, openInNewTab: boolean) => {
    const val = rawInput.trim();
    if (!val) return;
    const url = isValidHttpUrl(val);
    if (url && !val.includes(' ')) {
      handleRecordBrowserHistory({ title: url.replace(/^https?:\/\//, ''), url });
    }
    handleRecordSearchHistory(val, 'google');
    handleOpenBrowserTab('google-search', { query: val, engine: 'google', newTab: openInNewTab });
  };

  const handleToggleBookmark = (item: {
    title: string;
    url?: string;
    internalTab?: ActiveTab;
    query?: string;
    colorHex?: string;
  }) => {
    setBrowserState((prev) => {
      const existsIdx = prev.bookmarks.findIndex(
        (b) =>
          (item.url && b.url === item.url && !item.internalTab) ||
          (item.internalTab && b.internalTab === item.internalTab && (b.query || '') === (item.query || ''))
      );
      if (existsIdx >= 0) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter((_, i) => i !== existsIdx),
        };
      }
      return {
        ...prev,
        bookmarks: [
          {
            id: `bm-${Date.now()}`,
            title: item.title,
            url: item.url,
            internalTab: item.internalTab,
            query: item.query,
            colorHex: item.colorHex || prev.prefs.accentHex || '#2563eb',
            addedAt: Date.now(),
          },
          ...prev.bookmarks,
        ],
      };
    });
  };

  const isCurrentTabBookmarked = useMemo(
    () =>
      browserState.bookmarks.some(
        (b) =>
          b.internalTab === activeTab &&
          (b.query || '') === (activeBrowserTab?.query || '')
      ),
    [browserState.bookmarks, activeTab, activeBrowserTab?.query]
  );

  const handleGlobalVoiceSearch = () => {
    if (omniboxListening) {
      omniboxRecRef.current?.stop();
      setOmniboxListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => NonNullable<typeof omniboxRecRef.current>;
      webkitSpeechRecognition?: new () => NonNullable<typeof omniboxRecRef.current>;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    try {
      const rec = new Ctor();
      rec.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          handleOmniboxSubmit(transcript, false);
        }
      };
      rec.onerror = () => setOmniboxListening(false);
      rec.onend = () => setOmniboxListening(false);
      omniboxRecRef.current = rec;
      setOmniboxListening(true);
      rec.start();
    } catch {
      setOmniboxListening(false);
    }
  };

  const handleUpdateBrowserPrefs = (patch: Partial<BrowserPreferences>) => {
    setBrowserState((prev) => ({
      ...prev,
      prefs: { ...prev.prefs, ...patch },
    }));
  };

  const handleUpdateBrowserShortcuts = (next: QuickShortcut[]) => {
    setBrowserState((prev) => ({ ...prev, shortcuts: next }));
  };

  const handleLockAdmin = () => {
    const token = adminToken;
    setAdminToken(null);
    if (activeTab === 'admin-dashboard') {
      setActiveTab('overview');
    }
    if (token) {
      void fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  };

  useEffect(() => {
    saveStudioProfile(studioProfile);
    document.documentElement.style.setProperty(
      '--studio-accent',
      studioProfile.themeColorHex || '#4338ca'
    );
  }, [studioProfile]);

  // Sync HTML lang and dir attributes & persist language
  useEffect(() => {
    document.documentElement.lang = langMeta.bcp47;
    document.documentElement.dir = langMeta.dir;
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language, langMeta]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // Ignore storage quota errors
    }
  }, [workspace]);

  useEffect(() => {
    try {
      localStorage.setItem(LEVELS_KEY, JSON.stringify(levelProgress));
    } catch {
      // Ignore storage quota errors
    }
  }, [levelProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(BITS_CACHE_KEY, JSON.stringify(generatedCache));
    } catch {
      // Ignore storage quota errors
    }
  }, [generatedCache]);

  const [focusDurations, setFocusDurations] = useState<Record<FocusMode, number>>({
    focus: 25,
    shortBreak: 5,
    longBreak: 15,
  });
  const [focusMode, setFocusMode] = useState<FocusMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [focusSubject, setFocusSubject] = useState<string>(() => t.seed.subjects.bio);
  const [focusTaskTitle, setFocusTaskTitle] = useState<string>(() => t.seed.tasks.t1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const {
    user,
    signInWithGoogle,
    updateDisplayName,
    alarms,
    timetable,
    awardPoints,
    unreadNotificationsCount,
    activeDisplayName,
    activeStudyId,
    activeLevel,
    activeXp,
  } = useFirebase();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_sidebar_collapsed_v1') === '1';
    } catch {
      return false;
    }
  });
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [isAppLocked, setIsAppLocked] = useState<boolean>(false);
  const [sidebarSearch, setSidebarSearch] = useState<string>('');
  const [ringingAlarm, setRingingAlarm] = useState<{
    id: string;
    title: string;
    subject: string;
    timeHHMM: string;
  } | null>(null);
  const firedMinuteKeysRef = useRef<Set<string>>(new Set());

  const totalSeconds = focusDurations[focusMode] * 60;

  const subjects = useMemo(() => {
    const set = new Set<string>([
      t.seed.subjects.bio,
      t.seed.subjects.math,
      t.seed.subjects.hist,
      ...workspace.decks.map((d) => d.subject),
      ...workspace.notes.map((n) => n.subject),
      ...workspace.exams.map((e) => e.subject),
    ]);
    return Array.from(set).filter((s) => s && s !== t.seed.subjects.all && s !== 'All Subjects');
  }, [t, workspace.decks, workspace.notes, workspace.exams]);

  // Handle language switch
  const handleLanguageChange = (nextLang: LanguageCode) => {
    const nextT = getTranslations(nextLang);
    setLanguage(nextLang);

    // If the user hasn't customized their workspace yet, localize the starter study content too
    if (!workspace.hasUserEdits) {
      setWorkspace(createSeedWorkspace(nextLang));
      setFocusSubject(nextT.seed.subjects.bio);
      setFocusTaskTitle(nextT.seed.tasks.t1);
    } else if (!subjects.includes(focusSubject)) {
      setFocusSubject(nextT.seed.subjects.bio);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(CURSOR_KEY, cursorEffect);
    } catch {
      // ignore
    }
  }, [cursorEffect]);

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning]);

  useEffect(() => {
    if (isRunning && secondsLeft === 0) {
      setIsRunning(false);
      if (soundEnabled) playFocusChime();

      if (focusMode === 'focus') {
        const loggedMinutes = focusDurations.focus;
        const todayISO = getCurrentDateISO();
        setWorkspace((prev) => ({
          ...prev,
          hasUserEdits: true,
          sessions: [
            {
              id: `sess-${Date.now()}`,
              subject: focusSubject,
              activity: focusTaskTitle.trim() || `${focusSubject} · ${t.overview.focusMode}`,
              minutes: loggedMinutes,
              dateISO: todayISO,
              mode: 'Focus Timer',
            },
            ...prev.sessions,
          ],
        }));
        awardPoints(15, { studyMinutes: loggedMinutes });
        setStatusNotice(
          interpolate(t.notices.loggedFocus, {
            minutes: loggedMinutes,
            subject: focusSubject,
          })
        );
      } else {
        setStatusNotice(t.notices.breakComplete);
      }

      setSecondsLeft(focusDurations[focusMode] * 60);
    }
  }, [
    isRunning,
    secondsLeft,
    soundEnabled,
    focusMode,
    focusDurations,
    focusSubject,
    focusTaskTitle,
    t,
  ]);

  // Global Background Study Alarm & Daily Timetable Monitor
  useEffect(() => {
    const checkAlarms = () => {
      const hhmm = getCurrentHHMM();
      const todayShort = getCurrentWeekdayShort();
      const dateStamp = `${getCurrentDateISO()}:${hhmm}`;

      for (const alarm of alarms) {
        if (!alarm.enabled) continue;
        if (alarm.timeHHMM !== hhmm) continue;
        if (alarm.days.length > 0 && !alarm.days.includes(todayShort)) continue;

        const key = `${alarm.id}:${dateStamp}`;
        if (firedMinuteKeysRef.current.has(key)) continue;
        firedMinuteKeysRef.current.add(key);

        if (alarm.soundEnabled) playFocusChime();
        setRingingAlarm({
          id: alarm.id,
          title: alarm.title,
          subject: alarm.subject,
          timeHHMM: hhmm,
        });
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification(`${t.appName} Study Alarm · ${hhmm}`, {
              body: `${alarm.title} (${alarm.subject})`,
            });
          } catch {
            // ignore notification restrictions
          }
        }
        return;
      }

      for (const slot of timetable) {
        if (!slot.alarmEnabled || slot.completedToday) continue;
        if (slot.startTime !== hhmm) continue;
        const matchesDay =
          slot.dayOfWeek === 'Daily' ||
          slot.dayOfWeek === todayShort ||
          (slot.dayOfWeek === 'Weekdays' && todayShort !== 'Sun' && todayShort !== 'Sat');
        if (!matchesDay) continue;

        const key = `${slot.id}:${dateStamp}`;
        if (firedMinuteKeysRef.current.has(key)) continue;
        firedMinuteKeysRef.current.add(key);

        playFocusChime();
        setRingingAlarm({
          id: slot.id,
          title: `Timetable: ${slot.topic}`,
          subject: slot.subject,
          timeHHMM: hhmm,
        });
        return;
      }
    };

    const timerId = window.setInterval(checkAlarms, 15000);
    return () => window.clearInterval(timerId);
  }, [alarms, timetable, t.appName]);

  useEffect(() => {
    if (isRunning) {
      document.title = `${formatShortClock(secondsLeft)} · ${t.appName}`;
    } else {
      document.title = t.appName;
    }
  }, [isRunning, secondsLeft, t.appName]);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  const handleSelectFocusMode = (mode: FocusMode) => {
    setIsRunning(false);
    setFocusMode(mode);
    setSecondsLeft(focusDurations[mode] * 60);
  };

  const handleToggleTimer = () => setIsRunning((r) => !r);

  const handleResetTimer = () => {
    setIsRunning(false);
    setSecondsLeft(focusDurations[focusMode] * 60);
  };

  const handleAdjustDuration = (mode: FocusMode, minutes: number) => {
    const clamped = Math.max(5, Math.min(90, minutes));
    setFocusDurations((prev) => ({ ...prev, [mode]: clamped }));
    if (mode === focusMode && !isRunning) {
      setSecondsLeft(clamped * 60);
    }
  };

  const handleCompleteSessionNow = () => {
    const elapsedMinutes = Math.max(1, Math.round((totalSeconds - secondsLeft) / 60));
    setIsRunning(false);
    setSecondsLeft(totalSeconds);
    const todayISO = getCurrentDateISO();
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      sessions: [
        {
          id: `sess-${Date.now()}`,
          subject: focusSubject,
          activity: focusTaskTitle.trim() || `${focusSubject} · ${t.overview.focusMode}`,
          minutes: elapsedMinutes,
          dateISO: todayISO,
          mode: 'Focus Timer',
        },
        ...prev.sessions,
      ],
    }));
    setStatusNotice(
      interpolate(t.notices.loggedFocus, {
        minutes: elapsedMinutes,
        subject: focusSubject,
      })
    );
  };

  const handleToggleTask = (taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      tasks: prev.tasks.map((task) =>
        task.id === taskId ? { ...task, completed: !task.completed } : task
      ),
    }));
  };

  const handleAddTask = (
    title: string,
    subject: string,
    dueLabel: string,
    estimatedMinutes: number
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      tasks: [
        {
          id: `task-${Date.now()}`,
          title,
          subject,
          dueLabel,
          estimatedMinutes,
          completed: false,
          createdAt: Date.now(),
        },
        ...prev.tasks,
      ],
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      tasks: prev.tasks.filter((task) => task.id !== taskId),
    }));
  };

  const handleCreateDeck = (
    title: string,
    subject: string,
    description: string,
    meta?: { chapter?: string; language?: 'en' | 'te' | 'bilingual' }
  ): string => {
    const id = `deck-${Date.now()}`;
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      decks: [
        {
          id,
          title,
          subject,
          description,
          chapter: meta?.chapter,
          language: meta?.language,
          createdAt: Date.now(),
        },
        ...prev.decks,
      ],
    }));
    return id;
  };

  const handleDeleteDeck = (deckId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      decks: prev.decks.filter((d) => d.id !== deckId),
      cards: prev.cards.filter((c) => c.deckId !== deckId),
    }));
    if (activeDeckId === deckId) {
      setActiveDeckId(null);
    }
  };

  const handleAddCard = (
    deckId: string,
    front: string,
    back: string,
    hint?: string,
    meta?: {
      example?: string;
      difficulty?: FlashcardDifficulty;
      chapter?: string;
      language?: 'en' | 'te' | 'bilingual';
    }
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      cards: [
        ...prev.cards,
        {
          id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          deckId,
          front,
          back,
          hint,
          example: meta?.example,
          difficulty: meta?.difficulty,
          chapter: meta?.chapter,
          language: meta?.language,
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          nextReviewAt: Date.now(),
        },
      ],
    }));
  };

  const handleAddCardsBatch = (deckId: string, items: FlashcardBatchItem[]) => {
    if (!items.length) return;
    const baseTime = Date.now();
    const newCards: Flashcard[] = items.map((item, idx) => ({
      id: `card-${baseTime}-${idx}`,
      deckId,
      front: item.front,
      back: item.back,
      hint: item.hint,
      example: item.example,
      chapter: item.chapter,
      difficulty: item.difficulty,
      language: item.language,
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      nextReviewAt: baseTime,
    }));
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      cards: [...prev.cards, ...newCards],
    }));
  };

  const handleUpdateCard = (cardId: string, patch: Partial<Flashcard>) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      cards: prev.cards.map((c) => (c.id === cardId ? { ...c, ...patch } : c)),
    }));
  };

  const handleDeleteCard = (cardId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      cards: prev.cards.filter((c) => c.id !== cardId),
    }));
  };

  const handleReviewCard = (cardId: string, rating: ReviewRating) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      cards: prev.cards.map((c) => (c.id === cardId ? calculateNextReview(c, rating) : c)),
    }));
  };

  const handleLogReviewSession = (subject: string, cardsReviewed: number) => {
    const estMinutes = Math.max(5, Math.round(cardsReviewed * 1.5));
    const todayISO = getCurrentDateISO();
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      sessions: [
        {
          id: `sess-${Date.now()}`,
          subject,
          activity: `${t.planner.modeFlashcardReview} (${cardsReviewed})`,
          minutes: estMinutes,
          dateISO: todayISO,
          mode: 'Flashcard Review',
        },
        ...prev.sessions,
      ],
    }));
  };

  const handleCreateNote = (subject: string): string => {
    const id = `note-${Date.now()}`;
    const newNote: StudyNote = {
      id,
      title: t.notes.untitledNote,
      subject,
      layout: 'cornell',
      cues: '',
      body: '',
      summary: '',
      updatedAt: Date.now(),
    };
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      notes: [newNote, ...prev.notes],
    }));
    return id;
  };

  const handleUpdateNote = (noteId: string, patch: Partial<StudyNote>) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      notes: prev.notes.map((n) =>
        n.id === noteId ? { ...n, ...patch, updatedAt: Date.now() } : n
      ),
    }));
  };

  const handleDeleteNote = (noteId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      notes: prev.notes.filter((n) => n.id !== noteId),
    }));
  };

  const handleAddExam = (exam: Omit<ExamGoal, 'id'>) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      exams: [...prev.exams, { ...exam, id: `exam-${Date.now()}` }],
    }));
  };

  const handleUpdateExamTopics = (examId: string, delta: number) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      exams: prev.exams.map((ex) => {
        if (ex.id !== examId) return ex;
        const nextVal = Math.max(0, Math.min(ex.topicsTotal, ex.topicsCompleted + delta));
        return { ...ex, topicsCompleted: nextVal };
      }),
    }));
  };

  const handleDeleteExam = (examId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      exams: prev.exams.filter((e) => e.id !== examId),
    }));
  };

  const handleLogSession = (session: Omit<StudySessionLog, 'id'>) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      sessions: [{ ...session, id: `sess-${Date.now()}` }, ...prev.sessions],
    }));
  };

  const handleDeleteSession = (sessionId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
  };

  const handleResetWorkspace = () => {
    const fresh = createSeedWorkspace(language);
    setWorkspace(fresh);
    setFocusSubject(t.seed.subjects.bio);
    setFocusTaskTitle(t.seed.tasks.t1);
    setConfirmReset(false);
    setActiveDeckId(null);
    setStatusNotice(t.notices.sampleRestored);
  };

  const st = SCANNER_TRANSLATIONS[language] || SCANNER_TRANSLATIONS.en;
  const sylT = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;
  const socT = getSocialScheduleStrings(language);

  const handleCompleteLevel = (
    tierId: CurriculumTierId,
    level: number,
    difficulty: BitDifficulty,
    score: number,
    total: number
  ) => {
    const key = `${tierId}:${level}:${difficulty}`;
    setLevelProgress((prev) => {
      const existing = prev[key];
      return {
        ...prev,
        [key]: {
          tierId,
          level,
          difficulty,
          bestScore: existing ? Math.max(existing.bestScore, score) : score,
          total,
          attempts: (existing?.attempts ?? 0) + 1,
          updatedAt: Date.now(),
        },
      };
    });
    awardPoints(10 + score * 3, { quizzesPlayed: 1 });
  };

  const handleSaveGeneratedCache = (cacheKey: string, entry: GeneratedLevelCacheEntry) => {
    setGeneratedCache((prev) => ({ ...prev, [cacheKey]: entry }));
  };

  const handleSaveBitAsFlashcard = (payload: {
    subject: string;
    front: string;
    back: string;
    hint?: string;
  }) => {
    const now = Date.now();
    const deckTitle = 'Saved Syllabus & Current Affairs';
    setWorkspace((prev) => {
      const existingDeck = prev.decks.find((d) => d.title === deckTitle);
      const deckId = existingDeck ? existingDeck.id : `deck-syl-${now}`;
      const nextDecks = existingDeck
        ? prev.decks
        : [
            {
              id: deckId,
              title: deckTitle,
              subject: payload.subject,
              description: sylT.pageTitle,
              createdAt: now,
            },
            ...prev.decks,
          ];
      return {
        ...prev,
        hasUserEdits: true,
        decks: nextDecks,
        cards: [
          ...prev.cards,
          {
            id: `card-${now}`,
            deckId,
            front: payload.front,
            back: payload.back,
            hint: payload.hint,
            repetitions: 0,
            intervalDays: 0,
            easeFactor: 2.5,
            nextReviewAt: now,
          },
        ],
      };
    });
    setStatusNotice(sylT.savedToDeckNotice);
  };

  const handleLogQuizSession = (
    subject: string,
    level: number,
    difficulty: BitDifficulty
  ) => {
    const todayISO = getCurrentDateISO();
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      sessions: [
        {
          id: `sess-${Date.now()}`,
          subject,
          activity: `${sylT.levelPrefix} ${level} (${difficulty})`,
          minutes: 10,
          dateISO: todayISO,
          mode: 'Practice Problems',
        },
        ...prev.sessions,
      ],
    }));
  };

  const handleSaveScannedNote = (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => {
    const newNote: StudyNote = {
      id: `note-${Date.now()}`,
      title: payload.title,
      subject: payload.subject,
      layout: 'cornell',
      cues: payload.cues,
      body: payload.body,
      summary: payload.summary,
      updatedAt: Date.now(),
    };
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      notes: [newNote, ...prev.notes],
    }));
    setStatusNotice(st.savedToNotesMsg);
  };

  const [initialNoteId, setInitialNoteId] = useState<string | null>(null);
  const [papersTierId, setPapersTierId] = useState<CurriculumTierId>('class-10');
  const [papersSubject, setPapersSubject] = useState<string>('All Subjects');

  const handleSaveCourseNote = (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }): string => {
    const newId = `note-${Date.now()}`;
    const newNote: StudyNote = {
      id: newId,
      title: payload.title,
      subject: payload.subject,
      layout: 'cornell',
      cues: payload.cues,
      body: payload.body,
      summary: payload.summary,
      updatedAt: Date.now(),
    };
    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      notes: [newNote, ...prev.notes],
    }));
    setInitialNoteId(newId);
    setActiveTab('notes');
    setStatusNotice(st.savedToNotesMsg);
    return newId;
  };

  const handleSaveScannedDeck = (payload: {
    title: string;
    subject: string;
    description: string;
    cards: Array<{ front: string; back: string; hint?: string }>;
  }) => {
    const deckId = `deck-${Date.now()}`;
    const now = Date.now();
    const newCards = payload.cards.map((c, idx) => ({
      id: `card-${now}-${idx}`,
      deckId,
      front: c.front,
      back: c.back,
      hint: c.hint,
      repetitions: 0,
      intervalDays: 0,
      easeFactor: 2.5,
      nextReviewAt: now,
    }));

    setWorkspace((prev) => ({
      ...prev,
      hasUserEdits: true,
      decks: [
        {
          id: deckId,
          title: payload.title,
          subject: payload.subject,
          description: payload.description,
          createdAt: now,
        },
        ...prev.decks,
      ],
      cards: [...prev.cards, ...newCards],
    }));
    setActiveDeckId(deckId);
    setStatusNotice(st.savedDeckMsg);
  };

  const syncedClock = useSynchronizedClock(15000);
  const todayFormatted = formatLocalDate(syncedClock.nowMs, {
    locale: langMeta.bcp47,
    timeZone: syncedClock.timeZone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const sectionHeading: Record<ActiveTab, { title: string; subtitle: string }> = {
    overview:
      overviewSubTab === 'planner'
        ? {
            title: t.sections.plannerTitle,
            subtitle: t.sections.plannerSubtitle,
          }
        : {
            title: t.sections.overviewTitle,
            subtitle: `${todayFormatted} · ${t.sections.overviewSubtitleSuffix}`,
          },
    syllabus: {
      title: sylT.pageTitle,
      subtitle: sylT.pageSubtitle,
    },
    flashcards: {
      title: t.sections.flashcardsTitle,
      subtitle: t.sections.flashcardsSubtitle,
    },
    notes: {
      title: t.sections.notesTitle,
      subtitle: t.sections.notesSubtitle,
    },
    scanner: {
      title: st.pageTitle,
      subtitle: st.pageSubtitle,
    },
    resume: {
      title: 'AI Resume & CV Builder',
      subtitle: 'Instantly generate ATS-optimized professional summaries, work experience bullet points, and interview tips.',
    },
    yoga: {
      title: 'Yoga & Mindfulness for Study',
      subtitle: 'Relieve exam stress, combat mental fatigue, and restore focus with guided breathing and yoga postures.',
    },
    papers: {
      title: 'Exam Model Question Papers',
      subtitle: 'Official Board & Competitive Model Question Papers with step-by-step marking schemes and model answers.',
    },
    schedule: {
      title: socT.schedulePageTitle,
      subtitle: socT.schedulePageSubtitle,
    },
    board: {
      title: socT.boardPageTitle,
      subtitle: socT.boardPageSubtitle,
    },
    friends: {
      title: socT.friendsPageTitle,
      subtitle: socT.friendsPageSubtitle,
    },
    'live-ai': {
      title:
        language === 'te'
          ? 'లైవ్ AI అసిస్టెంట్ · రియల్-టైమ్ వాయిస్ & కెమెరా టీచర్'
          : language === 'hi'
          ? 'लाइव AI असिस्टेंट · रियल-टाइम वॉइस और कैमरा टीचर'
          : 'Live AI Assistant · Real-Time Voice & Camera Tutor',
      subtitle:
        language === 'te'
          ? 'తెలుగు మరియు ఇంగ్లీష్‌లో రియల్-టైమ్ వాయిస్ సంభాషణ, లైవ్ కెమెరా వివరణ, క్విజ్, నోట్స్ & పూర్తి యాప్ నియంత్రణ.'
          : language === 'hi'
          ? 'तेलुगु और अंग्रेज़ी में रियल-टाइम वॉइस बातचीत, लाइव कैमरा स्पष्टीकरण, क्विज़ और पूर्ण ऐप नियंत्रण।'
          : 'Real-time voice & camera tutoring with separate locked English and Telugu teachers, instant interruption, and full app voice control.',
    },
    'study-flow-ai': {
      title:
        language === 'te'
          ? 'స్టడీ ఫ్లో AI · స్మార్ట్ స్టడీ చాట్‌బాట్'
          : language === 'hi'
          ? 'स्टडी फ्लो AI · स्मार्ट स्टडी चैटबॉट'
          : 'Study Flow AI · Personal Learning Chatbot',
      subtitle:
        language === 'te'
          ? 'తెలుగు, హిందీ & ఇంగ్లీష్‌లో దశలవారీ సమాధానాలు, Snap & Solve, నోట్స్, క్విజ్ & కోడింగ్ సహాయం.'
          : language === 'hi'
          ? 'तेलुगु, हिंदी और अंग्रेज़ी में चरण-दर-चरण उत्तर, Snap & Solve, नोट्स, क्विज़ और कोडिंग सहायता।'
          : 'Step-by-step explanations, Snap & Solve math, notes, quizzes, coding & translation in Telugu, Hindi, and English.',
    },
    collab: {
      title:
        language === 'te'
          ? 'స్టడీ ఫ్లో కొలాబ్ హబ్'
          : language === 'hi'
          ? 'स्टडी फ्लो सहयोग हब'
          : 'Collaboration Hub',
      subtitle:
        language === 'te'
          ? 'స్టడీ గ్రూపులు, రియల్-టైమ్ చాట్, గ్రూప్ స్టడీ రూమ్స్, నోట్స్ షేరింగ్, ప్రాజెక్టులు & డౌట్ ఫోరమ్.'
          : language === 'hi'
          ? 'स्टडी ग्रुप्स, रियल-टाइम चैट, स्टडी रूम, नोट्स शेयरिंग, टीम प्रोजेक्ट्स और डाउट फ़ोरम।'
          : 'Study groups, real-time chat, group study rooms, shared notes & PDFs, collaborative projects, and doubt forum.',
    },
    exams: {
      title: 'Advanced Examination System & Question Bank',
      subtitle:
        'Online Mock Tests, Previous Question Papers, Timed Exam Hall Simulation, Performance Trends & Weak-Topic Revision.',
    },
    universe: {
      title: 'Universe, Solar System, All Satellites & Future India Hub',
      subtitle:
        'Explore interactive celestial & ISRO/global satellite orbits, ask Cosmic AI, run STEM algorithms, and showcase Young Inventor projects.',
    },
    portals: {
      title: 'Rewards, Portfolio, Parent & Teacher Portals',
      subtitle:
        'Track XP & streaks, unlock badges & certificates, manage your academic portfolio, and connect Parent & Teacher dashboards.',
    },
    'knowledge-world': {
      title: 'Smart Study Hub · 3D Open-World Knowledge Universe',
      subtitle:
        'Explore 7 interactive 3D biome landmarks, complete quests for Coins & Gems, race science hover-karts, and customize your 3D room.',
    },
    'avatar-classroom': {
      title: '3D AI Avatar Classroom, Video Studio & Mistake Detector',
      subtitle:
        'Learn live with animated 3D AI professors in English, Telugu & Hindi, generate narrated 3D video lessons, and audit mistakes step-by-step.',
    },
    'chess-arena': {
      title: 'Grandmaster Chess Arena & Online Multiplayer with User ID',
      subtitle:
        'Play against AI, pass & play, or challenge online friends using unique User ID (`STUDY1025`), solve chess puzzles, and train with AI avatar grandmasters.',
    },
    'brain-power': {
      title: 'Brain Power · Mind Master (50 Brain Training Games)',
      subtitle:
        'Sharpen your memory, logic, reaction time, and math skills across 50 interactive games with 5 difficulty levels and daily streaks.',
    },
    'video-studio': {
      title: 'AI Video Studio & Masterclass Creator',
      subtitle:
        'Generate AI video scripts, narrated lectures, and educational video chapters.',
    },
    'multiplayer-lobby': {
      title: 'Multiplayer Gaming Lobby & Arena',
      subtitle:
        'Free Fire inspired 3D avatar customizer, online friend invitations, room codes, and 1v1 multiplayer brain battles.',
    },
    'world-explorer': {
      title: 'Global 3D World Explorer & AI Atlas',
      subtitle:
        'Interactive 3D spinning globe, 195+ countries, flags, capitals, monuments, geography quizzes and AI professor assistant.',
    },
    'security-privacy': {
      title: 'Security & Privacy Dashboard',
      subtitle:
        'Biometric Face ID authentication, app lock, session management, and zero-knowledge privacy data protection.',
    },
    'media-permissions': {
      title: 'Global Camera & Microphone Access Manager',
      subtitle:
        'Centralized hardware permission control across 12+ AI video, voice, and collaboration modules.',
    },
    'admin-dashboard': {
      title: 'AI Administrator Dashboard',
      subtitle:
        'System health monitoring, model configuration, usage analytics, and permanent AI knowledge base.',
    },
    'typing-master': {
      title: 'Ultimate Typing Master · Online Arena',
      subtitle:
        '12 interactive typing modes, 15s–5m speed tests, touch-typing lessons, AI Typing Coach, global leaderboard, and live User ID multiplayer battles.',
    },
    'india-govt': {
      title:
        language === 'te'
          ? 'భారత ప్రభుత్వం, రాజ్యాంగం & ఆంధ్రప్రదేశ్ విజ్ఞాన కేంద్రం 🇮🇳'
          : 'India Government & Politics Knowledge Hub 🇮🇳',
      subtitle:
        language === 'te'
          ? 'భారత రాజ్యాంగం, పార్లమెంట్, 15 శాఖలు, IAS/IPS/DEO/MEO సేవలు, ఆంధ్రప్రదేశ్ 26 జిల్లాలు, జీవిత చరిత్రలు & మ్యాప్‌లు.'
          : 'Indian Constitution, Parliament, 15 Government Departments, Civil Services (IAS/IPS/DEO/MEO), Andhra Pradesh 26 Districts, Biographies & Interactive Maps.',
    },
    'browser-home': {
      title: 'StudyFlow AI Browser Home',
      subtitle: 'Smart search, Speed Dial shortcuts, dynamic wallpapers, and instant access to every learning tab.',
    },
    'google-search': {
      title: language === 'te' ? 'గూగుల్ & AI స్మార్ట్ సెర్చ్' : 'Google & AI Web Search',
      subtitle: 'Live web-grounded AI overviews, Wikipedia results, and direct Google Search links.',
    },
    'youtube-search': {
      title: language === 'te' ? 'యూట్యూబ్ లెర్నింగ్ ట్యాబ్' : 'YouTube Learning Studio',
      subtitle: 'Search curated educational lessons, channels, and embed YouTube videos directly in StudyFlow.',
    },
    'wiki-reader': {
      title: language === 'te' ? 'వికీపీడియా రీడర్' : 'Wikipedia Knowledge Reader',
      subtitle: 'Browse clean English and Telugu encyclopedia articles, save notes, and ask AI to simplify.',
    },
    dictionary: {
      title: language === 'te' ? 'స్మార్ట్ నిఘంటువు' : 'Bilingual Smart Dictionary',
      subtitle: 'Instant definitions, pronunciations, audio playback, and English-Telugu AI explanations.',
    },
    'physics-lab': {
      title: language === 'te' ? 'ఫిజిక్స్ వర్చువల్ ల్యాబ్' : 'Physics Virtual Lab & Simulations',
      subtitle: 'Interactive pendulum dynamics, Ohm’s Law circuit builder, and guided experiment procedures.',
    },
    'biology-lab': {
      title: language === 'te' ? 'బయాలజీ వర్చువల్ ల్యాబ్' : 'Biology Virtual Lab & DNA Explorer',
      subtitle: 'Plant and animal cell explorer, organelle guides, DNA transcription, and 3D lab studio.',
    },
    '3d-learning': {
      title: language === 'te' ? '3D లెర్నింగ్ & అగ్నిపర్వత సిమ్యులేషన్' : '3D Learning Universe & Volcano Lab',
      subtitle: 'Explore 32 interactive 3D educational exhibits including Volcano eruption, Space, Human Body & Engineering.',
    },
    'business-pitch': {
      title:
        language === 'te'
          ? 'AI బిజినెస్ పిచ్ & ట్యాగ్ జనరేటర్'
          : language === 'hi'
          ? 'AI बिज़नेस पिच और टैग जेनरेटर'
          : 'AI Business Pitch & Tag Generator',
      subtitle:
        language === 'te'
          ? 'మీ వ్యాపారం లేదా యాప్ ఐడియా నుండి ప్రొఫెషనల్ పిచ్, ట్యాగ్‌లు, హ్యాష్‌ట్యాగ్‌లు, స్లోగన్లు & ప్రజెంటేషన్ కంటెంట్ రూపొందించండి.'
          : language === 'hi'
          ? 'अपने बिज़नेस या ऐप आइडिया से प्रोफेशनल पिच, टैग्स, हैशटैग्स, स्लोगन और प्रेज़ेंटेशन कंटेंट बनाएं।'
          : 'Generate professional pitches, 10–30 tailored tags & hashtags, slogans, proposals, and investor decks powered by Gemini AI.',
    },
  };

  const getNavLabel = (id: ActiveTab): string => {
    switch (id) {
      case 'overview':
        return t.nav.overview;
      case 'syllabus':
        return sylT.navLabel;
      case 'papers':
        return 'Papers';
      case 'flashcards':
        return t.nav.flashcards;
      case 'notes':
        return t.nav.notes;
      case 'scanner':
        return st.navLabel;
      case 'resume':
        return 'Resume';
      case 'yoga':
        return 'Yoga';
      case 'schedule':
        return socT.navSchedule;
      case 'board':
        return socT.navBoard;
      case 'friends':
        return socT.navFriends;
      case 'live-ai':
        return language === 'te' ? 'లైవ్ AI' : language === 'hi' ? 'लाइव AI' : 'Live AI';
      case 'study-flow-ai':
        return language === 'te' ? 'స్టడీ ఫ్లో AI' : language === 'hi' ? 'स्टडी फ्लो AI' : 'Study Flow AI';
      case 'collab':
        return language === 'te' ? 'కొలాబ్ హబ్' : language === 'hi' ? 'सहयोग हब' : 'Collaborate';
      case 'exams':
        return 'Exams';
      case 'universe':
        return 'Universe';
      case 'portals':
        return 'Portals';
      case 'knowledge-world':
        return '3D Universe';
      case 'avatar-classroom':
        return '3D AI Class';
      case 'chess-arena':
        return 'Chess Arena';
      case 'brain-power':
        return 'Brain Games';
      case 'video-studio':
        return 'Video Studio';
      case 'multiplayer-lobby':
        return 'Multiplayer Lobby';
      case 'world-explorer':
        return '3D World Explorer';
      case 'security-privacy':
        return 'Security & Privacy';
      case 'media-permissions':
        return 'Camera & Mic';
      case 'admin-dashboard':
        return 'Admin Dashboard';
      case 'typing-master':
        return 'Typing Master';
      case 'india-govt':
        return language === 'te' ? 'భారత ప్రభుత్వం 🇮🇳' : 'India Govt Hub 🇮🇳';
      case 'browser-home':
        return language === 'te' ? 'హోమ్' : 'Browser Home';
      case 'google-search':
        return language === 'te' ? 'గూగుల్ సెర్చ్' : 'Google Search';
      case 'youtube-search':
        return language === 'te' ? 'యూట్యూబ్' : 'YouTube';
      case 'wiki-reader':
        return language === 'te' ? 'వికీపీడియా' : 'Wikipedia';
      case 'dictionary':
        return language === 'te' ? 'నిఘంటువు' : 'Dictionary';
      case 'physics-lab':
        return language === 'te' ? 'ఫిజిక్స్ ల్యాబ్' : 'Physics Lab';
      case 'biology-lab':
        return language === 'te' ? 'బయాలజీ ల్యాబ్' : 'Biology Lab';
      case '3d-learning':
        return language === 'te' ? '3D లెర్నింగ్' : '3D Learning';
      case 'business-pitch':
        return language === 'te'
          ? 'బిజినెస్ పిచ్ & ట్యాగ్స్'
          : language === 'hi'
          ? 'बिज़नेस पिच & टैग्स'
          : 'Business Pitch & Tags';
      default:
        return 'Study Hub';
    }
  };

  const handleCloseIntro = (targetTab?: ActiveTab) => {
    try {
      sessionStorage.setItem('studyflow_intro_seen_v1', '1');
    } catch {
      // ignore
    }
    setShowIntroVideo(false);
    if (targetTab) {
      setActiveTab(targetTab);
      if (targetTab !== 'flashcards') {
        setActiveDeckId(null);
      }
    }
  };

  const handleToggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('studyflow_sidebar_collapsed_v1', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const sidebarGroups: Array<{ title: string; ids: ActiveTab[] }> = [
    { title: 'Workspace & AI', ids: ['overview', 'live-ai', 'study-flow-ai', 'collab', 'board'] },
    {
      title: '3D Learning Universe',
      ids: ['knowledge-world', 'avatar-classroom', 'universe', 'world-explorer'],
    },
    { title: 'Games & Brain Gym', ids: ['typing-master', 'chess-arena', 'brain-power', 'multiplayer-lobby'] },
    { title: 'Study & Exams', ids: ['syllabus', 'india-govt', 'exams', 'papers', 'flashcards', 'notes', 'scanner'] },
    { title: 'Planner & Community', ids: ['schedule', 'friends', 'portals', 'security-privacy', 'media-permissions'] },
    { title: 'Career & Wellness', ids: ['resume', 'yoga', 'business-pitch'] },
  ];

  const activeGroupTitle =
    sidebarGroups.find((g) => g.ids.includes(activeTab))?.title || 'Workspace';

  const moduleMap = useMemo(
    () => new Map(APP_BOX_MODULES.map((m) => [m.id, m])),
    []
  );

  const normalizedSidebarQuery = sidebarSearch.trim().toLowerCase();

  const renderSidebarBody = (isDrawer: boolean) => {
    const isCompact = !isDrawer && sidebarCollapsed;
    return (
      <>
        {/* Sidebar Brand & Collapse Control */}
        <div
          className={`h-16 px-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center ${
            isCompact ? 'justify-center' : 'justify-between gap-2'
          } shrink-0`}
        >
          {!isCompact && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('browser-home');
                setActiveDeckId(null);
                if (isDrawer) setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 min-w-0 text-start"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-600 via-blue-600 to-cyan-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-purple-500/25">
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="text-lg font-display font-bold tracking-tight gradient-text truncate">
                {t.appName}
              </span>
            </button>
          )}

          {isDrawer ? (
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleToggleSidebarCollapsed}
              aria-label={isCompact ? 'Expand left sidebar' : 'Collapse left sidebar'}
              title={isCompact ? 'Expand left sidebar' : 'Collapse left sidebar'}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              {isCompact ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Quick Search Filter */}
        {!isCompact && (
          <div className="px-3 pt-3 pb-1 shrink-0">
            <label className="relative flex items-center">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Jump to feature..."
                aria-label="Filter features in sidebar"
                className="w-full h-9 pl-8 pr-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </label>
          </div>
        )}

        {/* Categorized Feature List */}
        <nav
          aria-label="Workspace features"
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4"
        >
          <button
            type="button"
            title="Browser Home — Speed Dial, Smart Search & Tabs"
            onClick={() => {
              handleOpenBrowserTab('browser-home');
              if (isDrawer) setMobileSidebarOpen(false);
            }}
            className={`group w-full flex items-center ${
              isCompact ? 'justify-center px-0 py-2' : 'gap-2.5 px-2.5 py-2'
            } rounded-xl border transition-all duration-150 ${
              activeTab === 'browser-home'
                ? 'bg-gradient-to-r from-blue-600/15 to-cyan-500/15 border-blue-400/60 text-blue-700 dark:text-cyan-200 shadow-xs'
                : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/8 hover:border-indigo-200/50'
            }`}
          >
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-2xs"
              style={{ backgroundColor: browserState.prefs.accentHex }}
            >
              <Home className="w-4 h-4" />
            </span>
            {!isCompact && (
              <span className="text-[13px] font-semibold truncate whitespace-nowrap">
                {language === 'te' ? 'బ్రౌజర్ హోమ్' : 'Browser Home'}
              </span>
            )}
          </button>

          {sidebarGroups.map((group) => {
            const visibleItems = group.ids
              .map((id) => moduleMap.get(id))
              .filter((mod): mod is NonNullable<typeof mod> => {
                if (!mod) return false;
                if (!normalizedSidebarQuery || isCompact) return true;
                const hay = `${getNavLabel(mod.id)} ${mod.title} ${mod.subtitle}`.toLowerCase();
                return hay.includes(normalizedSidebarQuery);
              });

            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                {!isCompact && (
                  <p className="px-2.5 pb-0.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    {group.title}
                  </p>
                )}

                {visibleItems.map((mod) => {
                  const isActive = activeTab === mod.id;
                  const IconComp = mod.Icon;
                  const label = getNavLabel(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      title={isCompact ? `${label} — ${mod.subtitle}` : mod.subtitle}
                      onClick={() => {
                        setActiveTab(mod.id);
                        if (mod.id !== 'flashcards') {
                          setActiveDeckId(null);
                        }
                        if (isDrawer) setMobileSidebarOpen(false);
                      }}
                      className={`group w-full flex items-center ${
                        isCompact ? 'justify-center px-0 py-2' : 'justify-between gap-2.5 px-2.5 py-2'
                      } rounded-xl border transition-all duration-150 ${
                        isActive
                          ? 'bg-gradient-to-r from-violet-500/15 via-blue-500/15 to-cyan-500/15 dark:from-violet-500/25 dark:via-blue-500/22 dark:to-cyan-500/22 border-violet-300/80 dark:border-cyan-500/40 text-violet-800 dark:text-cyan-200 shadow-xs'
                          : 'border-transparent text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/8 hover:border-indigo-200/50 dark:hover:border-indigo-500/25 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`relative w-8 h-8 rounded-lg ${mod.iconBg} ${mod.iconColor} flex items-center justify-center shadow-2xs transition-transform duration-150 group-hover:scale-105 shrink-0`}
                        >
                          <IconComp className="w-4 h-4" />
                          {mod.id === 'collab' && unreadNotificationsCount > 0 && (
                            <span className="absolute -top-1 -right-1 min-w-[15px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono-tabular font-semibold flex items-center justify-center">
                              {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                            </span>
                          )}
                        </span>
                        {!isCompact && (
                          <span className="text-[13px] font-semibold truncate whitespace-nowrap">
                            {label}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Scholar Identity Strip */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-2.5 shrink-0">
          <button
            type="button"
            title={`${activeDisplayName} · ${activeStudyId} · Level ${activeLevel} (${activeXp} XP)`}
            onClick={() => {
              setActiveTab('portals');
              if (isDrawer) setMobileSidebarOpen(false);
            }}
            className={`w-full flex items-center ${
              isCompact ? 'justify-center px-0 py-1.5' : 'gap-2.5 px-2.5 py-2'
            } rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-start`}
          >
            <span className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {activeDisplayName.slice(0, 2).toUpperCase()}
            </span>
            {!isCompact && (
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {activeDisplayName}
                </span>
                <span className="block text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                  {activeStudyId} · Lv {activeLevel} · {activeXp} XP
                </span>
              </span>
            )}
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="relative isolate min-h-screen ai-universe-bg text-slate-900 dark:text-slate-100 flex">
      <FuturisticAiBackground isDark={isDark} />
      <BlueCursorEffect mode={cursorEffect} />
      {showIntroVideo && (
        <IntroVideoOverlay
          language={language}
          appName={t.appName}
          onSelectLanguage={handleLanguageChange}
          onEnterWorkspace={handleCloseIntro}
          getNavLabel={getNavLabel}
        />
      )}

      {/* Desktop Persistent Left Navigation Sidebar */}
      <aside
        aria-label="Primary Sidebar Navigation"
        className={`hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 bg-white/78 dark:bg-slate-950/72 backdrop-blur-xl border-r border-indigo-200/60 dark:border-indigo-500/20 shadow-[4px_0_24px_-12px_rgba(99,102,241,0.16)] transition-all duration-200 ${
          sidebarCollapsed ? 'w-[78px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile & Tablet Left Slide-Over Navigation Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
          />
          <aside
            aria-label="Mobile Sidebar Navigation"
            className="relative z-10 w-72 max-w-[85vw] h-full bg-white/92 dark:bg-slate-950/92 backdrop-blur-xl border-r border-indigo-200/60 dark:border-indigo-500/25 flex flex-col shadow-2xl"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Right Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Streamlined Top Bar: Mobile Menu + Breadcrumb + Language + Setup + Primary Focus CTA */}
        <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/76 backdrop-blur-xl border-b border-indigo-200/60 dark:border-indigo-500/20 shadow-[0_4px_24px_-14px_rgba(124,58,237,0.2)]">
          <div className="h-[2.5px] w-full sf-neon-top-bar" aria-hidden="true" />
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('browser-home');
                  setActiveDeckId(null);
                }}
                className="lg:hidden text-lg font-display font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
              >
                {t.appName}
              </button>

              <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                <span className="truncate">{activeGroupTitle}</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {getNavLabel(activeTab)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LiveClockBadge />
              <div className="hidden md:block">
                <ScreenTimeBar accentHex={studioProfile.themeColorHex} />
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('live-ai')}
                aria-label="Open Live AI Assistant"
                title="LIVE AI · Real-Time English & Telugu Voice Assistant"
                className={`live-ai-header-btn inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 h-9 text-[11px] font-extrabold tracking-wide rounded-xl border transition-all whitespace-nowrap shrink-0 ${
                  activeTab === 'live-ai'
                    ? 'bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 border-sky-400 text-white shadow-md'
                    : 'bg-gradient-to-r from-indigo-600/95 via-violet-600/95 to-cyan-500/95 hover:brightness-110 border-indigo-400/50 text-white shadow-sm'
                }`}
              >
                <LiveAiWaveformIcon className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">LIVE AI</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-600" />
                )}
              </button>

              <label className="hidden xl:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 shrink-0">
                <Globe className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400 shrink-0" aria-hidden="true" />
                <span className="sr-only">{t.toolbar.languageLabel}</span>
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value as LanguageCode)}
                  aria-label={t.toolbar.languageLabel}
                  className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer pr-1 max-w-[125px]"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option
                      key={lang.code}
                      value={lang.code}
                      className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {lang.nativeName === lang.englishName
                        ? lang.nativeName
                        : `${lang.nativeName} · ${lang.englishName}`}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => {
                  setSettingsSetupMode(!studioProfile.setupCompleted);
                  setShowStudioSettings(true);
                }}
                title="Open Your Profile"
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                {studioProfile.photoDataUrl ? (
                  <img
                    src={studioProfile.photoDataUrl}
                    alt={studioProfile.name || 'Student profile'}
                    className="w-6 h-6 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <span
                    className="w-6 h-6 rounded-full text-[10px] font-bold text-white flex items-center justify-center shrink-0"
                    style={{ backgroundColor: studioProfile.themeColorHex || '#4338ca' }}
                  >
                    {(studioProfile.name.trim() || activeDisplayName || 'ST')
                      .slice(0, 2)
                      .toUpperCase()}
                  </span>
                )}
                <span className="hidden sm:flex flex-col items-start leading-none text-left max-w-[96px]">
                  <span className="text-[11px] font-semibold truncate max-w-full">
                    {studioProfile.name.trim() || activeDisplayName || 'Student'}
                  </span>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {studioProfile.grade}
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettingsSetupMode(false);
                  setShowStudioSettings(true);
                }}
                aria-label="Open Settings"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Settings className="w-3.5 h-3.5" style={{ color: studioProfile.themeColorHex || '#4338ca' }} />
                <span className="hidden sm:inline">Settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('overview');
                  setOverviewSubTab('desk');
                  handleToggleTimer();
                }}
                className="px-3 sm:px-3.5 h-9 text-xs font-medium rounded-xl text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 font-mono-tabular"
                style={{ backgroundColor: studioProfile.themeColorHex || '#4338ca' }}
              >
                {isRunning
                  ? `${t.header.pause} ${formatShortClock(secondsLeft)}`
                  : t.header.startFocus}
              </button>
            </div>
          </div>
          <BrowserTabBar
            tabs={browserState.tabs}
            activeTabId={browserState.activeBrowserTabId}
            activeTab={activeTab}
            activeQuery={activeBrowserTab?.query}
            language={language}
            accentHex={browserState.prefs.accentHex}
            canGoBack={navCursor > 0}
            canGoForward={navCursor < navHistory.length - 1}
            isBookmarked={isCurrentTabBookmarked}
            onSelectTab={handleSelectBrowserTab}
            onCloseTab={handleCloseBrowserTab}
            onNewTab={(targetTab = 'browser-home', query, engine) =>
              handleOpenBrowserTab(targetTab, { query, engine, newTab: true })
            }
            onReorderTabs={handleReorderBrowserTabs}
            onGoBack={handleBrowserGoBack}
            onGoForward={handleBrowserGoForward}
            onReload={() => setReloadNonce((n) => n + 1)}
            onOmniboxSubmit={handleOmniboxSubmit}
            onToggleBookmark={() =>
              handleToggleBookmark({
                title: activeBrowserTab?.title || getNavLabel(activeTab),
                internalTab: activeTab,
                query: activeBrowserTab?.query,
              })
            }
            onOpenSettings={() => {
              setSettingsSetupMode(false);
              setShowStudioSettings(true);
            }}
            onToggleVoiceSearch={handleGlobalVoiceSearch}
            isListeningVoice={omniboxListening}
          />
        </header>

        {/* Full-Bleed Browser Homepage View */}
        {activeTab === 'browser-home' ? (
          <main className="flex-1 w-full min-w-0">
            <ErrorBoundary
              resetKey={`browser-home-${reloadNonce}`}
              sectionName="Browser Homepage"
              onReset={() => setActiveTab('overview')}
            >
              <BrowserHomeView
                language={language}
                isDark={isDark}
                studentName={studioProfile.name.trim() || activeDisplayName || 'Student'}
                grade={studioProfile.grade || 'Class 10'}
                browserState={browserState}
                activeCartoonChar={activeCartoonChar}
                onSelectCartoonChar={(ch) => {
                  setSelectedCartoonCharacterId(ch.id);
                  setActiveCartoonChar(ch);
                }}
                onUpdatePrefs={handleUpdateBrowserPrefs}
                onUpdateShortcuts={handleUpdateBrowserShortcuts}
                onToggleBookmark={handleToggleBookmark}
                onRecordHistory={handleRecordBrowserHistory}
                onRecordSearch={handleRecordSearchHistory}
                onClearSearchHistory={() =>
                  setBrowserState((prev) => ({ ...prev, searchHistory: [] }))
                }
                onDeleteSearchHistoryItem={(id) =>
                  setBrowserState((prev) => ({
                    ...prev,
                    searchHistory: prev.searchHistory.filter((item) => item.id !== id),
                  }))
                }
                onOpenTab={handleOpenBrowserTab}
                onToggleDark={() => setIsDark((d) => !d)}
                onOpenSettings={() => {
                  setSettingsSetupMode(false);
                  setShowStudioSettings(true);
                }}
                onChangeLanguage={handleLanguageChange}
                onOpenProfile={() => {
                  setSettingsSetupMode(!studioProfile.setupCompleted);
                  setShowStudioSettings(true);
                }}
              />
            </ErrorBoundary>
          </main>
        ) : (
        /* Main Content Container */
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-7 space-y-6">
        {/* Ringing Study Alarm Banner */}
        {ringingAlarm && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-blue-700 dark:bg-sky-600 text-white shadow-lg flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center animate-bounce">
                <AlarmClock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-mono-tabular uppercase tracking-wider text-blue-100">
                  {socT.alarmRingingTitle} · {ringingAlarm.timeHHMM}
                </p>
                <p className="text-sm font-semibold">
                  {ringingAlarm.title} ({ringingAlarm.subject})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const current = ringingAlarm;
                  setRingingAlarm(null);
                  window.setTimeout(() => {
                    playFocusChime();
                    setRingingAlarm(current);
                  }, 5 * 60 * 1000);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold"
              >
                {socT.snoozeAlarmBtn}
              </button>
              <button
                type="button"
                onClick={() => setRingingAlarm(null)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-blue-800 text-xs font-semibold hover:bg-blue-50"
              >
                <BellOff className="w-3.5 h-3.5" />
                <span>{socT.dismissAlarmBtn}</span>
              </button>
            </div>
          </div>
        )}

        {/* Workspace Context Toolbar */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-medium text-slate-900 dark:text-slate-50 text-balance">
              {sectionHeading[activeTab]?.title || 'StudyFlow AI'}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {sectionHeading[activeTab]?.subtitle || 'Personal learning hub & AI assistant.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {statusNotice && (
              <span
                role="status"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 mr-1"
              >
                {statusNotice}
              </span>
            )}

            {/* Cursor Effect Selector */}
            <label className="hidden md:inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200">
              <MousePointer
                className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0"
                aria-hidden="true"
              />
              <span className="sr-only">Cursor Effect</span>
              <select
                value={cursorEffect}
                onChange={(e) => setCursorEffect(e.target.value as CursorEffectMode)}
                aria-label="Cursor Effect"
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer pr-1"
              >
                {CURSOR_EFFECT_OPTIONS.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              aria-label={isDark ? t.toolbar.light : t.toolbar.dark}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? t.toolbar.light : t.toolbar.dark}</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetWorkspace}
                  className="px-3 h-9 text-xs font-medium rounded-lg bg-red-600 hover:bg-red-700 text-white whitespace-nowrap shrink-0"
                >
                  {t.toolbar.confirmReset}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 h-9 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {t.toolbar.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.toolbar.resetData}</span>
              </button>
            )}
          </div>
        </div>

        <ErrorBoundary
          resetKey={`${activeTab}-${reloadNonce}`}
          sectionName="Active Study Module"
          onReset={() => setActiveTab('browser-home')}
        >
        {activeTab === 'business-pitch' && (
          <BusinessPitchGeneratorView
            key={`bp-${reloadNonce}`}
            language={language}
            accentHex="#059669"
            onSaveAsNote={(payload) => {
              handleSaveCourseNote(payload);
            }}
          />
        )}

        {activeTab === 'google-search' && (
          <GoogleSearchTabView
            key={`g-${activeBrowserTab?.id}-${reloadNonce}`}
            initialQuery={activeBrowserTab?.query || ''}
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            accentHex={browserState.prefs.accentHex}
            onUpdateQuery={handleUpdateActiveTabQuery}
            onOpenTab={(tab, query) => handleOpenBrowserTab(tab, { query, newTab: true })}
            onSaveAsNote={(payload) => {
              handleSaveCourseNote(payload);
            }}
          />
        )}

        {activeTab === 'youtube-search' && (
          <YouTubeStudyTabView
            key={`yt-${activeBrowserTab?.id}-${reloadNonce}`}
            initialQuery={activeBrowserTab?.query || ''}
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            accentHex={browserState.prefs.accentHex}
            onUpdateQuery={handleUpdateActiveTabQuery}
            onOpenTab={(tab, query) => handleOpenBrowserTab(tab, { query, newTab: true })}
            onSaveAsNote={(payload) => {
              handleSaveCourseNote(payload);
            }}
          />
        )}

        {activeTab === 'wiki-reader' && (
          <WikipediaTabView
            key={`wk-${activeBrowserTab?.id}-${reloadNonce}`}
            initialQuery={activeBrowserTab?.query || ''}
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            accentHex={browserState.prefs.accentHex}
            onUpdateQuery={handleUpdateActiveTabQuery}
            onOpenTab={(tab, query) => handleOpenBrowserTab(tab, { query, newTab: true })}
            onSaveAsNote={(payload) => {
              handleSaveCourseNote(payload);
            }}
          />
        )}

        {activeTab === 'dictionary' && (
          <DictionaryTabView
            key={`dc-${activeBrowserTab?.id}-${reloadNonce}`}
            initialQuery={activeBrowserTab?.query || ''}
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            accentHex={browserState.prefs.accentHex}
            onUpdateQuery={handleUpdateActiveTabQuery}
            onOpenTab={(tab, query) => handleOpenBrowserTab(tab, { query, newTab: true })}
            onSaveAsNote={(payload) => {
              handleSaveCourseNote(payload);
            }}
          />
        )}

        {activeTab === 'physics-lab' && (
          <ScienceLab3DView
            key={`phys-${reloadNonce}`}
            levelProgress={levelProgress}
            language={language}
            isDark={isDark}
            studioProfile={studioProfile}
            initialSubTab="virtual-lab"
            initialLabBranch="physics"
            onNavigateTab={(tab) => handleOpenBrowserTab(tab, { newTab: true })}
            onToggleDark={() => setIsDark((d) => !d)}
            onUpdateStudioProfile={(patch) => setStudioProfile((p) => ({ ...p, ...patch }))}
            onOpenSettings={() => {
              setSettingsSetupMode(false);
              setShowStudioSettings(true);
            }}
          />
        )}

        {activeTab === 'biology-lab' && (
          <ScienceLab3DView
            key={`bio-${reloadNonce}`}
            levelProgress={levelProgress}
            language={language}
            isDark={isDark}
            studioProfile={studioProfile}
            initialSubTab="virtual-lab"
            initialLabBranch="biology"
            onNavigateTab={(tab) => handleOpenBrowserTab(tab, { newTab: true })}
            onToggleDark={() => setIsDark((d) => !d)}
            onUpdateStudioProfile={(patch) => setStudioProfile((p) => ({ ...p, ...patch }))}
            onOpenSettings={() => {
              setSettingsSetupMode(false);
              setShowStudioSettings(true);
            }}
          />
        )}

        {activeTab === '3d-learning' && (
          <ScienceMuseumUniverseView
            key={`3dl-${reloadNonce}`}
            language={language}
            onNavigateTab={(tab) => handleOpenBrowserTab(tab, { newTab: true })}
          />
        )}

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-white/30 dark:border-cyan-400/30 bg-gradient-to-r from-purple-600 via-blue-600 via-55% to-cyan-500 p-4 sm:p-5 text-white shadow-lg shadow-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
              <div className="flex items-start gap-3.5 relative z-10">
                <div className="w-11 h-11 rounded-2xl bg-white/18 backdrop-blur-md border border-white/30 flex items-center justify-center shrink-0 shadow-sm">
                  <LiveAiWaveformIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold leading-snug">
                    {language === 'te'
                      ? 'స్టడీఫ్లో లైవ్ AI అసిస్టెంట్ · రియల్-టైమ్ టీచర్'
                      : 'StudyFlow Live AI Assistant · Real-Time Voice & Camera'}
                  </h2>
                  <p className="text-xs text-white/85 mt-0.5">
                    {language === 'te'
                      ? 'తెలుగు & ఇంగ్లీష్ టీచర్లతో సహజంగా మాట్లాడండి, కెమెరాలో పాఠాలు చూపించండి, యాప్‌ను వాయిస్‌తో నియంత్రించండి.'
                      : 'Speak naturally with separate locked English & Telugu teachers, share your camera for diagrams, and control every feature by voice.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('live-ai')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold shadow-sm transition-transform hover:scale-[1.02] active:scale-95 whitespace-nowrap shrink-0"
              >
                <Mic className="w-4 h-4 text-emerald-600" />
                <span>{language === 'te' ? 'లైవ్ AI ప్రారంభించండి' : 'Launch Live AI'}</span>
              </button>
            </div>
            <UniversalQuickAskBar
              language={language}
              grade={studioProfile.grade || 'Class 10'}
              teacherName={activeCartoonChar.name}
              onOpenVoiceTalk={() => setActiveTab('live-ai')}
            />
            <div className="rounded-2xl border border-amber-200/80 dark:border-amber-800/60 bg-white/90 dark:bg-slate-900/80 p-4 space-y-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CartoonCharacterAvatar character={activeCartoonChar} mode="full" size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {activeCartoonChar.name} ({activeCartoonChar.teluguName}) · {activeCartoonChar.role}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {activeCartoonChar.specialty} — Explains lessons in Classroom, StudyFlow AI &amp; Live AI
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('avatar-classroom')}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold"
                  >
                    AI Classroom
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('study-flow-ai')}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold"
                  >
                    StudyFlow AI
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('live-ai')}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                  >
                    Live AI Talk
                  </button>
                </div>
              </div>
              <CartoonCharacterPicker
                selectedId={activeCartoonChar.id}
                onSelect={(c) => setActiveCartoonChar(setSelectedCartoonCharacterId(c.id))}
                compact
                label="All 25 Cartoon Lesson Explainers"
              />
            </div>
            <div
              role="tablist"
              aria-label={t.nav.overview}
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={overviewSubTab === 'desk'}
                onClick={() => setOverviewSubTab('desk')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  overviewSubTab === 'desk'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sylT.studyDeskTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={overviewSubTab === 'planner'}
                onClick={() => setOverviewSubTab('planner')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  overviewSubTab === 'planner'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {sylT.examPlannerTab}
              </button>
            </div>

            {overviewSubTab === 'desk' ? (
              <OverviewView
                t={t}
                subjects={subjects}
                allSubjectsLabel={t.seed.subjects.all}
                todayLabel={t.seed.todayLabel}
                tasks={workspace.tasks}
                decks={workspace.decks}
                cards={workspace.cards}
                sessions={workspace.sessions}
                weeklyGoalHours={workspace.weeklyGoalHours}
                onUpdateWeeklyGoal={(hours) =>
                  setWorkspace((prev) => ({
                    ...prev,
                    hasUserEdits: true,
                    weeklyGoalHours: hours,
                  }))
                }
                onToggleTask={handleToggleTask}
                onAddTask={handleAddTask}
                onDeleteTask={handleDeleteTask}
                onStartDeckReview={(deckId) => {
                  setActiveDeckId(deckId);
                  setStartDeckStudy(true);
                  setActiveTab('flashcards');
                }}
                onNavigateFlashcards={() => {
                  setActiveDeckId(null);
                  setStartDeckStudy(false);
                  setActiveTab('flashcards');
                }}
                focusMode={focusMode}
                secondsLeft={secondsLeft}
                totalSeconds={totalSeconds}
                isRunning={isRunning}
                focusSubject={focusSubject}
                focusTaskTitle={focusTaskTitle}
                soundEnabled={soundEnabled}
                focusDurations={focusDurations}
                onSelectFocusMode={handleSelectFocusMode}
                onToggleTimer={handleToggleTimer}
                onResetTimer={handleResetTimer}
                onCompleteSessionNow={handleCompleteSessionNow}
                onChangeFocusSubject={setFocusSubject}
                onChangeFocusTaskTitle={setFocusTaskTitle}
                onToggleSound={() => setSoundEnabled((s) => !s)}
                onAdjustDuration={handleAdjustDuration}
              />
            ) : (
              <PlannerView
                t={t}
                exams={workspace.exams}
                sessions={workspace.sessions}
                subjects={subjects}
                onAddExam={handleAddExam}
                onUpdateExamTopics={handleUpdateExamTopics}
                onDeleteExam={handleDeleteExam}
                onLogSession={handleLogSession}
                onDeleteSession={handleDeleteSession}
              />
            )}
          </div>
        )}

        {activeTab === 'syllabus' && (
          <SyllabusView
            language={language}
            levelProgress={levelProgress}
            generatedCache={generatedCache}
            onSaveGeneratedCache={handleSaveGeneratedCache}
            onCompleteLevel={handleCompleteLevel}
            onSaveBitAsFlashcard={handleSaveBitAsFlashcard}
            onLogQuizSession={handleLogQuizSession}
            onSavePaperAsNote={(payload) => {
              handleSaveCourseNote(payload);
            }}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardsView
            t={t}
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            studentName={studioProfile.name?.trim() || activeDisplayName}
            studentId={activeStudyId}
            notes={workspace.notes}
            decks={workspace.decks}
            cards={workspace.cards}
            subjects={subjects}
            activeDeckId={activeDeckId}
            initialStudyMode={startDeckStudy}
            onSelectDeck={(deckId, study = false) => {
              setActiveDeckId(deckId);
              setStartDeckStudy(study);
            }}
            onCreateDeck={handleCreateDeck}
            onDeleteDeck={handleDeleteDeck}
            onAddCard={handleAddCard}
            onAddCardsBatch={handleAddCardsBatch}
            onUpdateCard={handleUpdateCard}
            onDeleteCard={handleDeleteCard}
            onReviewCard={handleReviewCard}
            onLogReviewSession={handleLogReviewSession}
            onAwardCoins={(amount) =>
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                coins: (prev.coins ?? 0) + amount,
              }))
            }
          />
        )}

        {activeTab === 'papers' && (
          <ModelPapersPanel
            language={language}
            tierId={papersTierId}
            selectedSubject={papersSubject}
            onChangeSubject={setPapersSubject}
            onSavePaperAsNote={handleSaveCourseNote}
          />
        )}

        {activeTab === 'notes' && (
          <NotesView
            t={t}
            locale={langMeta.bcp47}
            language={language}
            notes={workspace.notes}
            subjects={subjects}
            initialSelectedNoteId={initialNoteId}
            onCreateNote={handleCreateNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
            onSaveCourseNote={handleSaveCourseNote}
          />
        )}

        {activeTab === 'scanner' && (
          <ScannerView
            language={language}
            onSaveToNotes={handleSaveScannedNote}
            onSaveAsDeck={handleSaveScannedDeck}
            onOpenNotes={() => setActiveTab('notes')}
            onOpenFlashcards={() => {
              setStartDeckStudy(false);
              setActiveTab('flashcards');
            }}
          />
        )}

        {activeTab === 'resume' && (
          <ResumeBuilderView
            language={language}
            onSaveAsNote={(payload) => {
              const id = `note-${Date.now()}`;
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                notes: [
                  {
                    id,
                    title: payload.title,
                    subject: payload.subject,
                    layout: 'cornell',
                    cues: payload.cues,
                    body: payload.body,
                    summary: payload.summary,
                    updatedAt: Date.now(),
                  },
                  ...prev.notes,
                ],
              }));
              setStatusNotice('Resume saved successfully to Notes!');
            }}
          />
        )}

        {activeTab === 'yoga' && (
          <YogaRelaxView
            language={language}
            onSaveAsNote={(payload) => {
              const id = `note-${Date.now()}`;
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                notes: [
                  {
                    id,
                    title: payload.title,
                    subject: payload.subject,
                    layout: 'cornell',
                    cues: payload.cues,
                    body: payload.body,
                    summary: payload.summary,
                    updatedAt: Date.now(),
                  },
                  ...prev.notes,
                ],
              }));
                setStatusNotice('Yoga routine saved successfully to Notes!');
            }}
          />
        )}

        {activeTab === 'schedule' && (
          <StudyScheduleView
            language={language}
            sessions={workspace.sessions}
            weeklyGoalHours={workspace.weeklyGoalHours}
            levelProgress={levelProgress}
            subjects={subjects}
            focusMode={focusMode}
            secondsLeft={secondsLeft}
            isRunning={isRunning}
            focusSubject={focusSubject}
            focusDurations={focusDurations}
            onSelectFocusMode={handleSelectFocusMode}
            onToggleTimer={handleToggleTimer}
            onResetTimer={handleResetTimer}
            onAdjustDuration={handleAdjustDuration}
            onChangeFocusSubject={setFocusSubject}
            onTriggerTestAlarm={() =>
              setRingingAlarm({
                id: 'test-alarm',
                title: 'Study Session Ready',
                subject: focusSubject,
                timeHHMM: new Date().toTimeString().slice(0, 5),
              })
            }
          />
        )}

        {activeTab === 'board' && (
          <StudyBoardAssistantView
            language={language}
            subjects={subjects}
            onSaveAsNote={handleSaveCourseNote}
          />
        )}

        {activeTab === 'friends' && (
          <FriendsSocialView
            language={language}
            subjects={subjects}
            levelProgress={levelProgress}
          />
        )}

        {activeTab === 'india-govt' && (
          <IndiaGovtHubView
            language={language}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'live-ai' && (
          <LiveAiAssistantView
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            studentName={studioProfile.name?.trim() || activeDisplayName}
            isDark={isDark}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onToggleDark={(nextDark) => setIsDark(nextDark)}
            onSaveAsNote={(payload) => {
              const id = `note-${Date.now()}`;
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                notes: [
                  {
                    id,
                    title: payload.title,
                    subject: payload.subject,
                    layout: 'cornell',
                    cues: payload.cues,
                    body: payload.body,
                    summary: payload.summary,
                    updatedAt: Date.now(),
                  },
                  ...prev.notes,
                ],
              }));
            }}
            onOpenSettings={() => {
              setSettingsSetupMode(false);
              setShowStudioSettings(true);
            }}
          />
        )}

        {activeTab === 'study-flow-ai' && (
          <StudyFlowAiView
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            displayName={studioProfile.name?.trim() || activeDisplayName}
            studyId={activeStudyId}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenVoiceTalk={() => setActiveTab('live-ai')}
            onSaveAsNote={(payload) => {
              const id = `note-${Date.now()}`;
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                notes: [
                  {
                    id,
                    title: payload.title,
                    subject: payload.subject,
                    layout: 'cornell',
                    cues: payload.cues,
                    body: payload.body,
                    summary: payload.summary,
                    updatedAt: Date.now(),
                  },
                  ...prev.notes,
                ],
              }));
              setStatusNotice('Study Flow AI response saved to Notes!');
              return id;
            }}
            onSaveAsFlashcardDeck={(payload) => {
              handleSaveScannedDeck({
                title: payload.title,
                subject: payload.subject,
                description: 'Generated by Study Flow AI',
                cards: payload.cards,
              });
            }}
          />
        )}

        {activeTab === 'collab' && (
          <CollaborationHubView
            notes={workspace.notes}
            subjects={subjects}
            initialInviteParams={pendingInvite}
            onClearInitialInvite={() => {
              setPendingInvite(null);
              try {
                const url = new URL(window.location.href);
                url.searchParams.delete('joinGroup');
                url.searchParams.delete('invite');
                window.history.replaceState({}, '', url.pathname + url.search);
              } catch {
                // ignore
              }
            }}
          />
        )}

        {activeTab === 'exams' && (
          <ExamSystemView
            language={language}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'universe' && (
          <UniverseFutureIndiaView
            language={language}
            onOpenStudyFlowAi={() => setActiveTab('study-flow-ai')}
          />
        )}

        {activeTab === 'portals' && <RewardsPortalsView />}

        {activeTab === 'knowledge-world' && (
          <KnowledgeUniverseGameView
            language={language}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'avatar-classroom' && (
          <AvatarClassroomView
            language={language}
            grade={studioProfile.grade || 'Class 10'}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onSaveAsNote={(payload) => {
              const id = `note-${Date.now()}`;
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                notes: [
                  {
                    id,
                    title: payload.title,
                    subject: payload.subject,
                    layout: 'cornell',
                    cues: payload.cues,
                    body: payload.body,
                    summary: payload.summary,
                    updatedAt: Date.now(),
                  },
                  ...prev.notes,
                ],
              }));
            }}
            onSaveFlashcards={(payload) => {
              const deckId = handleCreateDeck(
                payload.deckTitle,
                payload.subject,
                payload.description,
                { language: payload.language }
              );
              handleAddCardsBatch(
                deckId,
                payload.cards.map((c) => ({
                  front: c.front,
                  back: c.back,
                  hint: c.hint,
                  example: c.example,
                  difficulty: c.difficulty,
                  language: payload.language,
                }))
              );
            }}
            onAwardCoins={(amount) =>
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                coins: (prev.coins ?? 0) + amount,
              }))
            }
          />
        )}

        {activeTab === 'typing-master' && (
          <TypingMasterView
            language={language}
            userId={activeStudyId}
            displayName={studioProfile.name?.trim() || activeDisplayName}
            isSignedIn={Boolean(user)}
            onSignIn={() => {
              signInWithGoogle().catch(() => {});
            }}
            onAwardPoints={(pts) => {
              awardPoints(pts, {});
            }}
            onUpdateDisplayName={(nextName) => {
              updateDisplayName(nextName).catch(() => {});
            }}
          />
        )}

        {activeTab === 'chess-arena' && (
          <ChessArenaView language={language} />
        )}

        {activeTab === 'brain-power' && (
          <BrainTrainingArenaView language={language} />
        )}

        {activeTab === 'multiplayer-lobby' && (
          <MultiplayerLobbyView
            displayName={activeDisplayName}
            studyId={activeStudyId}
            level={activeLevel}
            xp={activeXp}
            coins={workspace.coins ?? 500}
            onAwardXpAndCoins={(xpDelta, coinsDelta) => {
              awardPoints(xpDelta, {});
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                coins: (prev.coins ?? 500) + coinsDelta,
              }));
            }}
          />
        )}

        {activeTab === 'world-explorer' && (
          <Global3DWorldExplorerView
            language={language}
            onAwardXpAndCoins={(xpDelta, coinsDelta) => {
              awardPoints(xpDelta, {});
              setWorkspace((prev) => ({
                ...prev,
                hasUserEdits: true,
                coins: (prev.coins ?? 500) + coinsDelta,
              }));
            }}
          />
        )}

        {activeTab === 'security-privacy' && (
          <SecurityPrivacyDashboardView
            onLockApp={() => setIsAppLocked(true)}
          />
        )}

        {activeTab === 'media-permissions' && (
          <MediaPermissionsManagerView language={language} />
        )}

        {activeTab === 'admin-dashboard' &&
          (adminToken ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/40">
                <span className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Admin Dashboard unlocked via Studio Settings (session stored in memory only).
                </span>
                <button
                  type="button"
                  onClick={handleLockAdmin}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
                >
                  Lock &amp; Exit Admin
                </button>
              </div>
              <AdminDashboardView
                language={language}
                adminToken={adminToken}
                onPrimaryProfileSaved={(saved) => {
                  setStudioProfile((prev) => ({
                    ...prev,
                    name: prev.name.trim() ? prev.name : saved.adminName,
                    gmail: prev.gmail.trim() ? prev.gmail : saved.contactEmail || prev.gmail,
                    setupCompleted: true,
                  }));
                }}
              />
            </div>
          ) : (
            <div className="max-w-md mx-auto my-12 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center space-y-4 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Admin Dashboard Locked
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                This dashboard is only accessible through Studio Settings after entering the admin password.
              </p>
              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsSetupMode(false);
                    setShowStudioSettings(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
                >
                  Open Studio Settings
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('overview')}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Go to Dashboard
                </button>
              </div>
            </div>
          ))}
        </ErrorBoundary>
        </main>
        )}

        {isAppLocked && (
          <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-8 text-center space-y-6 shadow-2xl">
              <div className="w-20 h-20 mx-auto rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400">
                <span className="text-3xl">🔒</span>
              </div>
              <div>
                <h3 className="text-2xl font-display font-bold text-white">Smart Study Hub Locked</h3>
                <p className="text-xs text-slate-400 mt-1">Authenticate with Face ID or PIN to resume your study session.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAppLocked(false)}
                className="w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg transition-transform active:scale-95"
              >
                Unlock with Face ID / PIN
              </button>
            </div>
          </div>
        )}

        {activeTab !== 'browser-home' && (
        <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md mt-10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span>{t.footer.savedLocally}</span>
            <span className="font-mono-tabular">
              {interpolate(t.footer.summaryCounts, {
                decks: workspace.decks.length,
                notes: workspace.notes.length,
                tasks: workspace.tasks.filter((item) => !item.completed).length,
              })}
            </span>
          </div>
        </footer>
        )}
      </div>

      {/* Persistent Global AI Floating Dock (LIVE AI + StudyFlow AI Chat) */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        {activeTab !== 'live-ai' && (
          <button
            type="button"
            onClick={() => setActiveTab('live-ai')}
            aria-label="Open Live AI Voice Assistant"
            title="Open LIVE AI Real-Time Voice Assistant"
            className="live-ai-header-btn relative w-13 h-13 rounded-full bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-500 hover:brightness-110 text-white shadow-xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 group border border-white/25"
          >
            <LiveAiWaveformIcon className="w-5 h-5" />
            <span className="absolute right-16 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-slate-800">
              LIVE AI · Voice Assistant
            </span>
          </button>
        )}

        {activeTab !== 'study-flow-ai' && (
          <button
            type="button"
            onClick={() => setActiveTab('study-flow-ai')}
            aria-label="Open AI Chatbot"
            title="Open StudyFlow AI Chatbot"
            className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-2xl flex items-center justify-center transition-transform hover:scale-105 active:scale-95 group"
          >
            <Sparkles className="w-6 h-6" />
            <span className="absolute right-16 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap border border-slate-800">
              Open StudyFlow AI Chat
            </span>
          </button>
        )}
      </div>
      <StudioSettingsModal
        open={showStudioSettings}
        isSetupMode={settingsSetupMode}
        profile={studioProfile}
        language={language}
        isDark={isDark}
        onChangeLanguage={(nextLang) => handleLanguageChange(nextLang)}
        onToggleDark={(nextDark) => setIsDark(nextDark)}
        onSaveProfile={(nextProfile) => setStudioProfile(nextProfile)}
        onClose={() => setShowStudioSettings(false)}
        isAdminUnlocked={Boolean(adminToken)}
        onAdminUnlocked={(token) => setAdminToken(token)}
        onOpenAdminDashboard={() => {
          setShowStudioSettings(false);
          setActiveTab('admin-dashboard');
        }}
        onAdminLock={handleLockAdmin}
      />
    </div>
  );
}

import { ActiveTab } from '../types/study';
import wallpaperAuroraHorizon from '../assets/images/wallpaper_aurora_horizon_1797932149656.jpg';
import wallpaperMidnightCyber from '../assets/images/wallpaper_midnight_cyber_1797932150719.jpg';
import wallpaperDaylightAlpine from '../assets/images/wallpaper_daylight_alpine_1797932151205.jpg';
import wallpaperOrbitalStudy from '../assets/images/wallpaper_orbital_study_1797932152317.jpg';

export type SearchEngineId =
  | 'smart-ai'
  | 'google'
  | 'youtube'
  | 'wikipedia'
  | 'dictionary'
  | 'study-materials';

export type WallpaperId =
  | 'aurora-horizon'
  | 'midnight-cyber'
  | 'daylight-alpine'
  | 'orbital-study'
  | 'gx-ember'
  | 'prism-flow'
  | 'clean-canvas'
  | 'custom';

export interface WallpaperOption {
  id: WallpaperId;
  label: string;
  teluguLabel: string;
  kind: 'image' | 'gradient' | 'clean' | 'custom';
  imageSrc?: string;
  previewCss: string;
  scrimClass: string;
  recommendedMode: 'dark' | 'light' | 'any';
}

export interface BrowserTabItem {
  id: string;
  title: string;
  tab: ActiveTab;
  query?: string;
  engine?: SearchEngineId;
  pinned?: boolean;
  lastVisitedAt: number;
}

export interface QuickShortcut {
  id: string;
  title: string;
  url?: string;
  internalTab?: ActiveTab;
  defaultQuery?: string;
  iconKey: string;
  colorHex: string;
  category: 'web' | 'study' | 'ai' | 'tool';
  visitCount: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url?: string;
  internalTab?: ActiveTab;
  query?: string;
  colorHex: string;
  addedAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url?: string;
  internalTab?: ActiveTab;
  query?: string;
  visitedAt: number;
  count: number;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  engine: SearchEngineId;
  searchedAt: number;
}

export interface BrowserPreferences {
  wallpaperId: WallpaperId;
  customWallpaperDataUrl: string;
  animatedBackground: boolean;
  overlayBlur: 'none' | 'soft' | 'deep';
  showGreetingClock: boolean;
  showModuleStrip: boolean;
  accentHex: string;
  favoriteModules: ActiveTab[];
}

export interface BrowserState {
  tabs: BrowserTabItem[];
  activeBrowserTabId: string;
  shortcuts: QuickShortcut[];
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  searchHistory: SearchHistoryItem[];
  prefs: BrowserPreferences;
}

export const BROWSER_STORAGE_KEY = 'studyflow_browser_home_v1';

export const BROWSER_WALLPAPERS: WallpaperOption[] = [
  {
    id: 'aurora-horizon',
    label: 'Aurora Horizon',
    teluguLabel: 'అరోరా హారిజన్',
    kind: 'image',
    imageSrc: wallpaperAuroraHorizon,
    previewCss: `url(${wallpaperAuroraHorizon}) center/cover no-repeat`,
    scrimClass: 'bg-gradient-to-b from-slate-950/60 via-slate-950/42 to-slate-950/78',
    recommendedMode: 'dark',
  },
  {
    id: 'midnight-cyber',
    label: 'GX Obsidian Waves',
    teluguLabel: 'GX అబ్సిడియన్ వేవ్స్',
    kind: 'image',
    imageSrc: wallpaperMidnightCyber,
    previewCss: `url(${wallpaperMidnightCyber}) center/cover no-repeat`,
    scrimClass: 'bg-gradient-to-b from-slate-950/48 via-slate-950/32 to-slate-950/72',
    recommendedMode: 'dark',
  },
  {
    id: 'daylight-alpine',
    label: 'Daylight Alpine',
    teluguLabel: 'డేలైట్ ఆల్పైన్',
    kind: 'image',
    imageSrc: wallpaperDaylightAlpine,
    previewCss: `url(${wallpaperDaylightAlpine}) center/cover no-repeat`,
    scrimClass: 'bg-gradient-to-b from-white/50 via-white/30 to-slate-900/58',
    recommendedMode: 'light',
  },
  {
    id: 'orbital-study',
    label: 'Orbital Earth',
    teluguLabel: 'ఆర్బిటల్ ఎర్త్',
    kind: 'image',
    imageSrc: wallpaperOrbitalStudy,
    previewCss: `url(${wallpaperOrbitalStudy}) center/cover no-repeat`,
    scrimClass: 'bg-gradient-to-b from-slate-950/45 via-slate-950/30 to-slate-950/78',
    recommendedMode: 'dark',
  },
  {
    id: 'gx-ember',
    label: 'Crimson & Cobalt GX',
    teluguLabel: 'క్రిమ్సన్ & కోబాల్ట్',
    kind: 'gradient',
    previewCss:
      'radial-gradient(ellipse 80% 60% at 15% 15%, rgba(225, 29, 72, 0.42), transparent 60%), radial-gradient(ellipse 75% 55% at 88% 20%, rgba(37, 99, 235, 0.45), transparent 62%), radial-gradient(ellipse 70% 55% at 50% 95%, rgba(15, 23, 42, 0.95), #090d1a)',
    scrimClass: 'bg-slate-950/28',
    recommendedMode: 'dark',
  },
  {
    id: 'prism-flow',
    label: 'Edge Prism Mist',
    teluguLabel: 'ఎడ్జ్ ప్రిజం మిస్ట్',
    kind: 'gradient',
    previewCss:
      'radial-gradient(ellipse 68% 58% at 12% 18%, rgba(56, 189, 248, 0.34), transparent 62%), radial-gradient(ellipse 72% 55% at 86% 12%, rgba(129, 140, 248, 0.34), transparent 60%), radial-gradient(ellipse 65% 52% at 62% 92%, rgba(45, 212, 191, 0.28), transparent 62%), linear-gradient(135deg, #f1f5f9 0%, #e0e7ff 50%, #f0fdfa 100%)',
    scrimClass: 'bg-white/25 dark:bg-slate-950/55',
    recommendedMode: 'any',
  },
  {
    id: 'clean-canvas',
    label: 'Clean Minimal',
    teluguLabel: 'క్లీన్ మినిమల్',
    kind: 'clean',
    previewCss: 'linear-gradient(160deg, #0f172a 0%, #1e293b 100%)',
    scrimClass: 'bg-transparent',
    recommendedMode: 'any',
  },
];

export const BROWSER_ACCENT_COLORS = [
  { hex: '#2563eb', label: 'Chrome Blue' },
  { hex: '#e11d48', label: 'GX Crimson' },
  { hex: '#0d9488', label: 'Edge Teal' },
  { hex: '#4f46e5', label: 'Royal Indigo' },
  { hex: '#d97706', label: 'Solar Amber' },
  { hex: '#0284c7', label: 'Azure Sky' },
];

export const BROWSER_MODULE_PRESETS: Array<{
  tab: ActiveTab;
  label: string;
  teluguLabel: string;
  category: 'Core' | 'AI & Voice' | 'Study' | 'Labs & 3D' | 'Arena' | 'Career & Wellness' | 'System';
  accentHex: string;
  routeSlug: string;
}> = [
  { tab: 'browser-home', label: 'Home', teluguLabel: 'హోమ్', category: 'Core', accentHex: '#2563eb', routeSlug: 'home' },
  { tab: 'google-search', label: 'Google Search', teluguLabel: 'గూగుల్ సెర్చ్', category: 'Core', accentHex: '#0284c7', routeSlug: 'google' },
  { tab: 'youtube-search', label: 'YouTube', teluguLabel: 'యూట్యూబ్', category: 'Core', accentHex: '#dc2626', routeSlug: 'youtube' },
  { tab: 'overview', label: 'Dashboard', teluguLabel: 'డాష్‌బోర్డ్', category: 'Core', accentHex: '#4f46e5', routeSlug: 'dashboard' },
  { tab: 'study-flow-ai', label: 'AI Tutor', teluguLabel: 'AI ట్యూటర్', category: 'AI & Voice', accentHex: '#2563eb', routeSlug: 'ai-tutor' },
  { tab: 'live-ai', label: 'Live AI', teluguLabel: 'లైవ్ AI', category: 'AI & Voice', accentHex: '#0d9488', routeSlug: 'live-ai' },
  { tab: 'syllabus', label: 'Study Materials', teluguLabel: 'స్టడీ మెటీరియల్స్', category: 'Study', accentHex: '#0369a1', routeSlug: 'materials' },
  { tab: 'flashcards', label: 'Flashcards', teluguLabel: 'ఫ్లాష్‌కార్డ్స్', category: 'Study', accentHex: '#d97706', routeSlug: 'flashcards' },
  { tab: 'notes', label: 'Notes', teluguLabel: 'నోట్స్', category: 'Study', accentHex: '#059669', routeSlug: 'notes' },
  { tab: 'avatar-classroom', label: 'Online Classes', teluguLabel: 'ఆన్‌లైన్ క్లాసులు', category: 'AI & Voice', accentHex: '#4338ca', routeSlug: 'classes' },
  { tab: 'typing-master', label: 'Typing Master', teluguLabel: 'టైపింగ్ మాస్టర్', category: 'Arena', accentHex: '#0891b2', routeSlug: 'typing' },
  { tab: 'chess-arena', label: 'Chess', teluguLabel: 'చెస్', category: 'Arena', accentHex: '#334155', routeSlug: 'chess' },
  { tab: 'physics-lab', label: 'Physics Lab', teluguLabel: 'ఫిజిక్స్ ల్యాబ్', category: 'Labs & 3D', accentHex: '#2563eb', routeSlug: 'physics-lab' },
  { tab: 'biology-lab', label: 'Biology Lab', teluguLabel: 'బయాలజీ ల్యాబ్', category: 'Labs & 3D', accentHex: '#16a34a', routeSlug: 'biology-lab' },
  { tab: '3d-learning', label: '3D Learning', teluguLabel: '3D లెర్నింగ్', category: 'Labs & 3D', accentHex: '#7c3aed', routeSlug: '3d-learning' },
  { tab: 'exams', label: 'Exam Prep', teluguLabel: 'పరీక్షల సన్నద్ధత', category: 'Study', accentHex: '#b45309', routeSlug: 'exams' },
  { tab: 'world-explorer', label: '3D Countries', teluguLabel: '3D దేశాలు', category: 'Labs & 3D', accentHex: '#0f766e', routeSlug: 'countries' },
  { tab: 'papers', label: 'Model Papers', teluguLabel: 'మోడల్ పేపర్లు', category: 'Study', accentHex: '#1d4ed8', routeSlug: 'papers' },
  { tab: 'board', label: 'AI Board Tutor', teluguLabel: 'AI బోర్డ్ ట్యూటర్', category: 'AI & Voice', accentHex: '#0284c7', routeSlug: 'board-tutor' },
  { tab: 'india-govt', label: 'India Govt Hub', teluguLabel: 'భారత ప్రభుత్వం', category: 'Study', accentHex: '#ea580c', routeSlug: 'india-govt' },
  { tab: 'wiki-reader', label: 'Wikipedia', teluguLabel: 'వికీపీడియా', category: 'Core', accentHex: '#475569', routeSlug: 'wikipedia' },
  { tab: 'dictionary', label: 'Dictionary', teluguLabel: 'నిఘంటువు', category: 'Core', accentHex: '#0d9488', routeSlug: 'dictionary' },
  { tab: 'business-pitch', label: 'Business Pitch & Tags', teluguLabel: 'బిజినెస్ పిచ్ & ట్యాగ్స్', category: 'Career & Wellness', accentHex: '#059669', routeSlug: 'business-pitch' },
];

export const SEARCH_SUGGESTIONS: Array<{
  text: string;
  teluguText: string;
  engine: SearchEngineId;
}> = [
  { text: "Newton's three laws of motion with examples", teluguText: 'న్యూటన్ గతి నియమాలు ఉదాహరణలతో', engine: 'smart-ai' },
  { text: 'Class 10 Quadratic Equations solved formulas', teluguText: '10వ తరగతి వర్గ సమీకరణాలు సూత్రాలు', engine: 'study-materials' },
  { text: 'Human heart structure and circulation', teluguText: 'మానవ గుండె నిర్మాణం మరియు రక్త ప్రసరణ', engine: 'youtube' },
  { text: 'Photosynthesis equation explained simply', teluguText: 'కిరణజన్య సంయోగక్రియ సమీకరణం', engine: 'wikipedia' },
  { text: 'Thermodynamics', teluguText: 'థర్మోడైనమిక్స్ అర్థం', engine: 'dictionary' },
  { text: 'AP SCERT Class 10 model question papers', teluguText: 'AP SCERT 10వ తరగతి మోడల్ పేపర్లు', engine: 'google' },
  { text: 'How does the Indian Parliament work?', teluguText: 'భారత పార్లమెంట్ ఎలా పనిచేస్తుంది?', engine: 'smart-ai' },
  { text: 'Periodic table trends chemistry tutorial', teluguText: 'ఆవర్తన పట్టిక రసాయన శాస్త్రం', engine: 'youtube' },
];

export const SHORTCUT_ICON_CHOICES = [
  { key: 'globe', label: 'Web' },
  { key: 'search', label: 'Search' },
  { key: 'play', label: 'Video' },
  { key: 'book', label: 'Book' },
  { key: 'school', label: 'Class' },
  { key: 'sparkles', label: 'AI' },
  { key: 'drive', label: 'Cloud' },
  { key: 'mail', label: 'Mail' },
  { key: 'dict', label: 'Dict' },
  { key: 'code', label: 'Code' },
  { key: 'flask', label: 'Lab' },
  { key: 'compass', label: 'Explore' },
];

export const DEFAULT_SHORTCUTS: QuickShortcut[] = [
  {
    id: 'sc-google',
    title: 'Google',
    url: 'https://www.google.com',
    internalTab: 'google-search',
    iconKey: 'search',
    colorHex: '#2563eb',
    category: 'web',
    visitCount: 8,
  },
  {
    id: 'sc-youtube',
    title: 'YouTube',
    url: 'https://www.youtube.com',
    internalTab: 'youtube-search',
    iconKey: 'play',
    colorHex: '#dc2626',
    category: 'web',
    visitCount: 7,
  },
  {
    id: 'sc-wikipedia',
    title: 'Wikipedia',
    url: 'https://www.wikipedia.org',
    internalTab: 'wiki-reader',
    iconKey: 'book',
    colorHex: '#334155',
    category: 'study',
    visitCount: 5,
  },
  {
    id: 'sc-classroom',
    title: 'Classroom',
    url: 'https://classroom.google.com',
    iconKey: 'school',
    colorHex: '#059669',
    category: 'study',
    visitCount: 4,
  },
  {
    id: 'sc-chatgpt',
    title: 'ChatGPT',
    url: 'https://chatgpt.com',
    iconKey: 'sparkles',
    colorHex: '#0f766e',
    category: 'ai',
    visitCount: 4,
  },
  {
    id: 'sc-drive',
    title: 'Google Drive',
    url: 'https://drive.google.com',
    iconKey: 'drive',
    colorHex: '#d97706',
    category: 'tool',
    visitCount: 3,
  },
  {
    id: 'sc-gmail',
    title: 'Gmail',
    url: 'https://mail.google.com',
    iconKey: 'mail',
    colorHex: '#e11d48',
    category: 'tool',
    visitCount: 3,
  },
  {
    id: 'sc-dictionary',
    title: 'Dictionary',
    url: 'https://dictionary.cambridge.org',
    internalTab: 'dictionary',
    iconKey: 'dict',
    colorHex: '#0284c7',
    category: 'study',
    visitCount: 3,
  },
  {
    id: 'sc-khan',
    title: 'Khan Academy',
    url: 'https://www.khanacademy.org',
    iconKey: 'compass',
    colorHex: '#15803d',
    category: 'study',
    visitCount: 2,
  },
  {
    id: 'sc-ncert',
    title: 'NCERT Books',
    url: 'https://ncert.nic.in/textbook.php',
    internalTab: 'syllabus',
    iconKey: 'book',
    colorHex: '#4f46e5',
    category: 'study',
    visitCount: 2,
  },
  {
    id: 'sc-github',
    title: 'GitHub',
    url: 'https://github.com',
    iconKey: 'code',
    colorHex: '#1e293b',
    category: 'tool',
    visitCount: 1,
  },
  {
    id: 'sc-studyflow-ai',
    title: 'AI Tutor',
    internalTab: 'study-flow-ai',
    iconKey: 'sparkles',
    colorHex: '#4338ca',
    category: 'ai',
    visitCount: 6,
  },
];

export const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-ai-tutor',
    title: 'StudyFlow AI Tutor',
    internalTab: 'study-flow-ai',
    colorHex: '#4338ca',
    addedAt: Date.now() - 86400_000 * 3,
  },
  {
    id: 'bm-live-ai',
    title: 'Live AI Voice Teacher',
    internalTab: 'live-ai',
    colorHex: '#0d9488',
    addedAt: Date.now() - 86400_000 * 2,
  },
  {
    id: 'bm-physics',
    title: 'Physics 3D Lab',
    internalTab: 'physics-lab',
    colorHex: '#2563eb',
    addedAt: Date.now() - 86400_000,
  },
  {
    id: 'bm-khan',
    title: 'Khan Academy',
    url: 'https://www.khanacademy.org',
    colorHex: '#15803d',
    addedAt: Date.now() - 43200_000,
  },
];

export function createDefaultBrowserTabs(): BrowserTabItem[] {
  const now = Date.now();
  return [
    { id: 'tab-home', title: 'Home', tab: 'browser-home', pinned: true, lastVisitedAt: now },
    { id: 'tab-dashboard', title: 'Dashboard', tab: 'overview', lastVisitedAt: now - 1000 },
    { id: 'tab-ai-tutor', title: 'AI Tutor', tab: 'study-flow-ai', lastVisitedAt: now - 2000 },
    { id: 'tab-live-ai', title: 'Live AI', tab: 'live-ai', lastVisitedAt: now - 3000 },
  ];
}

export function createDefaultBrowserState(): BrowserState {
  const tabs = createDefaultBrowserTabs();
  return {
    tabs,
    activeBrowserTabId: tabs[0].id,
    shortcuts: DEFAULT_SHORTCUTS,
    bookmarks: DEFAULT_BOOKMARKS,
    history: [
      { id: 'h-1', title: 'Google', url: 'https://www.google.com', internalTab: 'google-search', visitedAt: Date.now() - 300_000, count: 5 },
      { id: 'h-2', title: 'YouTube Learning', url: 'https://www.youtube.com', internalTab: 'youtube-search', visitedAt: Date.now() - 600_000, count: 4 },
      { id: 'h-3', title: 'StudyFlow AI Tutor', internalTab: 'study-flow-ai', visitedAt: Date.now() - 900_000, count: 6 },
      { id: 'h-4', title: 'Physics Lab', internalTab: 'physics-lab', visitedAt: Date.now() - 1800_000, count: 3 },
    ],
    searchHistory: [],
    prefs: {
      wallpaperId: 'aurora-horizon',
      customWallpaperDataUrl: '',
      animatedBackground: true,
      overlayBlur: 'soft',
      showGreetingClock: true,
      showModuleStrip: true,
      accentHex: '#2563eb',
      favoriteModules: [
        'study-flow-ai',
        'live-ai',
        'overview',
        'syllabus',
        'flashcards',
        'notes',
        'avatar-classroom',
        'physics-lab',
        'biology-lab',
        '3d-learning',
        'typing-master',
        'chess-arena',
        'exams',
      ],
    },
  };
}

export function loadBrowserState(): BrowserState {
  try {
    const raw = localStorage.getItem(BROWSER_STORAGE_KEY);
    if (!raw) return createDefaultBrowserState();
    const parsed = JSON.parse(raw) as Partial<BrowserState>;
    const defaults = createDefaultBrowserState();
    const tabs =
      Array.isArray(parsed.tabs) && parsed.tabs.length > 0
        ? parsed.tabs.filter(
            (t) =>
              t &&
              typeof t.id === 'string' &&
              typeof t.tab === 'string' &&
              (t.tab as string) !== 'doraemon-learning'
          )
        : defaults.tabs;
    const safeTabs = tabs.length > 0 ? tabs : defaults.tabs;
    const activeId =
      parsed.activeBrowserTabId && safeTabs.some((t) => t.id === parsed.activeBrowserTabId)
        ? parsed.activeBrowserTabId
        : safeTabs[0].id;
    const mergedPrefs = {
      ...defaults.prefs,
      ...(parsed.prefs || {}),
    };
    const filteredFavorites = Array.isArray(mergedPrefs.favoriteModules)
      ? mergedPrefs.favoriteModules.filter((m) => (m as string) !== 'doraemon-learning')
      : defaults.prefs.favoriteModules;
    return {
      tabs: safeTabs,
      activeBrowserTabId: activeId,
      shortcuts:
        Array.isArray(parsed.shortcuts) && parsed.shortcuts.length > 0
          ? parsed.shortcuts
          : defaults.shortcuts,
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : defaults.bookmarks,
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 40) : defaults.history,
      searchHistory: Array.isArray(parsed.searchHistory)
        ? parsed.searchHistory.slice(0, 20)
        : defaults.searchHistory,
      prefs: {
        ...mergedPrefs,
        favoriteModules: filteredFavorites,
      },
    };
  } catch {
    return createDefaultBrowserState();
  }
}

export function saveBrowserState(state: BrowserState): void {
  try {
    localStorage.setItem(BROWSER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors (e.g., very large custom wallpaper)
  }
}

export function getRouteAddress(tab: ActiveTab, query?: string): string {
  const preset = BROWSER_MODULE_PRESETS.find((p) => p.tab === tab);
  const slug = preset?.routeSlug || tab;
  if (query && query.trim()) {
    return `studyflow://${slug}?q=${encodeURIComponent(query.trim())}`;
  }
  return `studyflow://${slug}`;
}

export function getTabDefaultTitle(tab: ActiveTab, query?: string): string {
  const preset = BROWSER_MODULE_PRESETS.find((p) => p.tab === tab);
  const base = preset?.label || tab;
  if (query && query.trim()) {
    const clean = query.trim();
    return `${base}: ${clean.length > 18 ? clean.slice(0, 18) + '…' : clean}`;
  }
  return base;
}

export function isValidHttpUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
    } catch {
      return null;
    }
  }
  // Domain-like string without spaces (e.g. "wikipedia.org" or "bbc.com/news")
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed) && !trimmed.includes(' ')) {
    try {
      return new URL(`https://${trimmed}`).toString();
    } catch {
      return null;
    }
  }
  return null;
}

export function getShortcutIconUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return `${parsed.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim();
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const embedIdx = parts.indexOf('embed');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    // not a url
  }
  return null;
}

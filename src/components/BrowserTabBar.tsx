import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Box,
  Briefcase,
  Compass,
  FlaskConical,
  Globe,
  Home,
  Keyboard,
  Layers,
  LayoutDashboard,
  Lock,
  Mic,
  MicOff,
  NotebookPen,
  Play,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Swords,
  X,
  Dna,
  GraduationCap,
  ClipboardCheck,
  Radio,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import {
  BROWSER_MODULE_PRESETS,
  BrowserTabItem,
  getRouteAddress,
  SearchEngineId,
} from '../data/browserHomeData';

interface BrowserTabBarProps {
  tabs: BrowserTabItem[];
  activeTabId: string;
  activeTab: ActiveTab;
  activeQuery?: string;
  language: LanguageCode;
  accentHex: string;
  canGoBack: boolean;
  canGoForward: boolean;
  isBookmarked: boolean;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: (targetTab?: ActiveTab, query?: string, engine?: SearchEngineId) => void;
  onReorderTabs: (fromIndex: number, toIndex: number) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onOmniboxSubmit: (input: string, openInNewTab: boolean) => void;
  onToggleBookmark: () => void;
  onOpenSettings: () => void;
  onToggleVoiceSearch?: () => void;
  isListeningVoice?: boolean;
}

export function getTabIcon(tab: ActiveTab) {
  switch (tab) {
    case 'browser-home':
      return Home;
    case 'google-search':
      return Search;
    case 'youtube-search':
      return Play;
    case 'wiki-reader':
      return BookOpen;
    case 'dictionary':
      return Compass;
    case 'overview':
      return LayoutDashboard;
    case 'study-flow-ai':
      return Sparkles;
    case 'live-ai':
      return Radio;
    case 'syllabus':
      return BookOpen;
    case 'flashcards':
      return Layers;
    case 'notes':
      return NotebookPen;
    case 'avatar-classroom':
      return GraduationCap;
    case 'typing-master':
      return Keyboard;
    case 'chess-arena':
      return Swords;
    case 'physics-lab':
      return FlaskConical;
    case 'biology-lab':
      return Dna;
    case '3d-learning':
    case 'knowledge-world':
    case 'world-explorer':
      return Box;
    case 'exams':
    case 'papers':
      return ClipboardCheck;
    case 'business-pitch':
      return Briefcase;
    default:
      return Globe;
  }
}

export const BrowserTabBar: React.FC<BrowserTabBarProps> = ({
  tabs,
  activeTabId,
  activeTab,
  activeQuery,
  language,
  accentHex,
  canGoBack,
  canGoForward,
  isBookmarked,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onReorderTabs,
  onGoBack,
  onGoForward,
  onReload,
  onOmniboxSubmit,
  onToggleBookmark,
  onOpenSettings,
  onToggleVoiceSearch,
  isListeningVoice = false,
}) => {
  const [addressDraft, setAddressDraft] = useState(() => getRouteAddress(activeTab, activeQuery));
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [showNewTabMenu, setShowNewTabMenu] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const formattedAddress = useMemo(
    () => getRouteAddress(activeTab, activeQuery),
    [activeTab, activeQuery]
  );

  useEffect(() => {
    if (!isEditingAddress) {
      setAddressDraft(formattedAddress);
    }
  }, [formattedAddress, isEditingAddress]);

  useEffect(() => {
    if (!showNewTabMenu) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowNewTabMenu(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [showNewTabMenu]);

  const handleAddressForm = (e: React.FormEvent) => {
    e.preventDefault();
    const val = addressDraft.trim();
    if (!val) return;
    setIsEditingAddress(false);
    if (val.startsWith('studyflow://')) {
      const slug = val.replace('studyflow://', '').split('?')[0];
      const match = BROWSER_MODULE_PRESETS.find((p) => p.routeSlug === slug);
      if (match) {
        onNewTab(match.tab);
        return;
      }
    }
    onOmniboxSubmit(val, false);
  };

  return (
    <div className="bg-slate-100/95 dark:bg-slate-950/95 border-b border-slate-200 dark:border-slate-800 backdrop-blur-xl select-none">
      {/* Row 1: Chrome / Opera GX-Inspired Tab Strip */}
      <div className="flex items-end gap-1 px-2 sm:px-3 pt-1.5 overflow-x-auto no-scrollbar">
        <div className="flex items-end gap-1 min-w-0 flex-1 overflow-x-auto">
          {tabs.map((item, idx) => {
            const isActive = item.id === activeTabId;
            const Icon = getTabIcon(item.tab);
            const label =
              language === 'te'
                ? BROWSER_MODULE_PRESETS.find((p) => p.tab === item.tab && !item.query)?.teluguLabel ||
                  item.title
                : item.title;

            return (
              <div
                key={item.id}
                role="tab"
                aria-selected={isActive}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    onReorderTabs(dragIdx, idx);
                  }
                  setDragIdx(null);
                }}
                onDragEnd={() => setDragIdx(null)}
                onClick={() => onSelectTab(item.id)}
                className={`group relative flex items-center gap-2 h-9 px-3 rounded-t-xl border-t border-x text-xs font-medium transition-all shrink-0 max-w-[185px] min-w-[100px] ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 border-slate-300/90 dark:border-slate-700/90 text-slate-900 dark:text-white shadow-xs z-10'
                    : 'bg-slate-200/60 dark:bg-slate-900/45 border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-200/95 dark:hover:bg-slate-800/75 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute top-0 inset-x-2 h-[2px] rounded-full"
                    style={{ backgroundColor: accentHex }}
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className="w-3.5 h-3.5 shrink-0"
                  style={isActive ? { color: accentHex } : undefined}
                />
                <span className="truncate flex-1 text-[11.5px] whitespace-nowrap">{label}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${label} tab`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(item.id);
                    }}
                    className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? 'text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-slate-700'
                        : 'text-slate-400 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 hover:text-slate-900 dark:hover:text-white hover:bg-slate-300/70 dark:hover:bg-slate-700'
                    }`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* + New Tab Button with Launcher Popover */}
        <div className="relative shrink-0 pb-1 pl-1" ref={menuRef}>
          <button
            type="button"
            onClick={() => setShowNewTabMenu((v) => !v)}
            title={language === 'te' ? 'కొత్త ట్యాబ్ తెరవండి' : 'Open new tab or choose page'}
            aria-label="Open new browser tab"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>

          {showNewTabMenu && (
            <div className="absolute right-0 top-9 w-80 max-w-[90vw] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3 z-50 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  {language === 'te' ? 'కొత్త ట్యాబ్ తెరవండి' : 'Open New Tab'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onNewTab('browser-home');
                    setShowNewTabMenu(false);
                  }}
                  className="text-[11px] font-semibold hover:underline"
                  style={{ color: accentHex }}
                >
                  {language === 'te' ? 'హోమ్ పేజీ' : 'New Home Tab'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-72 overflow-y-auto pr-0.5">
                {BROWSER_MODULE_PRESETS.filter((p) => p.tab !== 'browser-home').map((preset) => {
                  const Icon = getTabIcon(preset.tab);
                  return (
                    <button
                      key={preset.tab}
                      type="button"
                      onClick={() => {
                        onNewTab(preset.tab);
                        setShowNewTabMenu(false);
                      }}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Icon
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: preset.accentHex }}
                      />
                      <span className="truncate font-medium">
                        {language === 'te' ? preset.teluguLabel : preset.label}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    onOpenSettings();
                    setShowNewTabMenu(false);
                  }}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                  <span className="truncate font-medium">
                    {language === 'te' ? 'సెట్టింగులు' : 'Settings'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Compact Smart Browser Omnibox Bar (Desktop + Tablet) */}
      <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            title="Back"
            aria-label="Go back"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            title="Forward"
            aria-label="Go forward"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onReload}
            title="Reload tab"
            aria-label="Reload current tab"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNewTab('browser-home')}
            title="Home"
            aria-label="Go to browser home"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>

        <form onSubmit={handleAddressForm} className="flex-1 min-w-0 relative flex items-center">
          <Lock
            className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 absolute left-3 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={isEditingAddress ? addressDraft : formattedAddress}
            onFocus={(e) => {
              setIsEditingAddress(true);
              setAddressDraft(activeQuery || formattedAddress);
              e.currentTarget.select();
            }}
            onBlur={() => setIsEditingAddress(false)}
            onChange={(e) => setAddressDraft(e.target.value)}
            placeholder="Search Google, YouTube, Wikipedia, or ask StudyFlow AI..."
            aria-label="Browser address and smart search bar"
            className="w-full h-8 pl-8 pr-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-950/80 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/35 focus:bg-white dark:focus:bg-slate-950 transition-colors"
          />
          <div className="absolute right-1.5 flex items-center gap-0.5">
            {onToggleVoiceSearch && (
              <button
                type="button"
                onClick={onToggleVoiceSearch}
                title={isListeningVoice ? 'Stop voice search' : 'Voice search'}
                aria-label="Voice search"
                className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                  isListeningVoice
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isListeningVoice ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleBookmark}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark this tab'}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                isBookmarked
                  ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/50'
                  : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-amber-500' : ''}`} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

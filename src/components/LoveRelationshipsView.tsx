import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Heart,
  HeartHandshake,
  Home,
  Loader2,
  Lock,
  MessageCircleHeart,
  Mic,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import {
  INITIAL_LOVE_RELATIONSHIP_ENTRIES,
  LEGACY_FRIENDS_FUN_STORAGE_KEY,
  LOVE_RELATIONSHIPS_STORAGE_KEY,
  LoveRelationshipCategory,
  LoveRelationshipEntry,
  normalizeEntryKey,
  normalizeRelationshipCategory,
} from '../data/loveRelationshipsData';
import { speakClearVoice } from '../services/naturalVoiceService';

interface LoveRelationshipsViewProps {
  language: LanguageCode;
  onNavigateTab: (tab: ActiveTab) => void;
}

const ROMANTIC_CARD_THEMES = [
  {
    headerGrad: 'from-rose-700 via-rose-600 to-pink-600',
    cardBorder:
      'border-rose-200/80 dark:border-rose-900/50 hover:border-rose-400 dark:hover:border-rose-500/70',
    heartColor: 'text-rose-600 dark:text-rose-400',
    categoryText: 'text-rose-700 dark:text-rose-300',
  },
  {
    headerGrad: 'from-rose-800 via-pink-700 to-rose-600',
    cardBorder:
      'border-pink-200/80 dark:border-pink-900/50 hover:border-pink-400 dark:hover:border-pink-500/70',
    heartColor: 'text-pink-600 dark:text-pink-400',
    categoryText: 'text-pink-700 dark:text-pink-300',
  },
  {
    headerGrad: 'from-fuchsia-700 via-rose-600 to-pink-600',
    cardBorder:
      'border-fuchsia-200/80 dark:border-fuchsia-900/50 hover:border-fuchsia-400 dark:hover:border-fuchsia-500/70',
    heartColor: 'text-fuchsia-600 dark:text-fuchsia-400',
    categoryText: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    headerGrad: 'from-rose-600 via-red-600 to-rose-700',
    cardBorder:
      'border-red-200/80 dark:border-red-900/50 hover:border-red-400 dark:hover:border-red-500/70',
    heartColor: 'text-red-600 dark:text-red-400',
    categoryText: 'text-red-700 dark:text-red-300',
  },
  {
    headerGrad: 'from-pink-700 via-rose-600 to-amber-600',
    cardBorder:
      'border-rose-200/80 dark:border-rose-900/50 hover:border-amber-400 dark:hover:border-rose-400/70',
    heartColor: 'text-rose-600 dark:text-rose-400',
    categoryText: 'text-rose-700 dark:text-rose-300',
  },
  {
    headerGrad: 'from-purple-700 via-fuchsia-600 to-rose-600',
    cardBorder:
      'border-purple-200/80 dark:border-purple-900/50 hover:border-purple-400 dark:hover:border-purple-500/70',
    heartColor: 'text-purple-600 dark:text-purple-400',
    categoryText: 'text-purple-700 dark:text-purple-300',
  },
  {
    headerGrad: 'from-rose-700 via-pink-600 to-fuchsia-700',
    cardBorder:
      'border-rose-200/80 dark:border-rose-900/50 hover:border-rose-400 dark:hover:border-rose-500/70',
    heartColor: 'text-rose-600 dark:text-rose-400',
    categoryText: 'text-rose-700 dark:text-rose-300',
  },
  {
    headerGrad: 'from-red-700 via-rose-600 to-pink-600',
    cardBorder:
      'border-pink-200/80 dark:border-pink-900/50 hover:border-rose-400 dark:hover:border-rose-500/70',
    heartColor: 'text-rose-600 dark:text-rose-400',
    categoryText: 'text-rose-700 dark:text-rose-300',
  },
];

function getCategoryDisplayName(
  category: Exclude<LoveRelationshipCategory, 'all'>,
  isTe: boolean
): string {
  switch (category) {
    case 'love':
      return isTe ? 'ప్రేమ (Love)' : 'Love';
    case 'crush':
      return isTe ? 'క్రష్ (Crush)' : 'Crush';
    case 'best-friends':
      return isTe ? 'బెస్ట్ ఫ్రెండ్స్' : 'Best Friends';
    case 'family':
      return isTe ? 'కుటుంబం (Family)' : 'Family';
  }
}

function formatEntryNoteEn(entry: LoveRelationshipEntry): string {
  if (entry.noteEn && entry.noteEn.trim()) return entry.noteEn;
  return `${entry.person} ❤️ ${entry.favorite}`;
}

function formatEntryNoteTe(entry: LoveRelationshipEntry): string {
  if (entry.noteTe && entry.noteTe.trim()) return entry.noteTe;
  return `${entry.person} ❤️ ${entry.favorite}`;
}

function loadLocalLoveRelationships(): LoveRelationshipEntry[] {
  try {
    const raw =
      localStorage.getItem(LOVE_RELATIONSHIPS_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_FRIENDS_FUN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Array<Partial<LoveRelationshipEntry>>;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((item) => item && typeof item.person === 'string' && typeof item.favorite === 'string')
          .map((item, idx) => ({
            id: item.id || `lr-local-${idx}`,
            person: item.person as string,
            favorite: item.favorite as string,
            badge: item.badge || 'Love',
            category: normalizeRelationshipCategory(item.category),
            noteEn: item.noteEn,
            noteTe: item.noteTe,
            accentIndex: typeof item.accentIndex === 'number' ? item.accentIndex : idx % 8,
            isDefaultSeed: item.isDefaultSeed,
            updatedAt: item.updatedAt || new Date().toISOString(),
          }));
      }
    }
  } catch {
    // ignore storage read failures
  }
  return INITIAL_LOVE_RELATIONSHIP_ENTRIES;
}

export function LoveRelationshipsView({ language, onNavigateTab }: LoveRelationshipsViewProps) {
  const [displayLang, setDisplayLang] = useState<'en' | 'te'>(() =>
    language === 'te' ? 'te' : 'en'
  );
  useEffect(() => {
    if (language === 'te') setDisplayLang('te');
    else if (language === 'en') setDisplayLang('en');
  }, [language]);

  const isTe = displayLang === 'te';

  const [entries, setEntries] = useState<LoveRelationshipEntry[]>(loadLocalLoveRelationships);
  const [loadingServer, setLoadingServer] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<LoveRelationshipCategory>('all');

  // Add / Edit Modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<LoveRelationshipEntry | null>(null);
  const [formPerson, setFormPerson] = useState('');
  const [formFavorite, setFormFavorite] = useState('');
  const [formBadge, setFormBadge] = useState('Love');
  const [formCategory, setFormCategory] =
    useState<Exclude<LoveRelationshipCategory, 'all'>>('love');
  const [formNoteEn, setFormNoteEn] = useState('');
  const [formNoteTe, setFormNoteTe] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);

  // Per-card delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Quick AI Q&A state
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const persistLocal = useCallback((list: LoveRelationshipEntry[]) => {
    try {
      localStorage.setItem(LOVE_RELATIONSHIPS_STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore quota failures
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/love-relationships')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed to load'))))
      .then((data: { entries?: LoveRelationshipEntry[] }) => {
        if (!active) return;
        if (Array.isArray(data.entries)) {
          const normalized = data.entries.map((item, idx) => ({
            ...item,
            category: normalizeRelationshipCategory(item.category),
            accentIndex: typeof item.accentIndex === 'number' ? item.accentIndex : idx % 8,
          }));
          setEntries(normalized);
          persistLocal(normalized);
        }
        setSyncError(null);
      })
      .catch(() => {
        if (active) {
          setSyncError(
            isTe
              ? 'ఆఫ్‌లైన్ మోడ్‌లో మీ ప్రైవేట్ కార్డులు చూపబడుతున్నాయి.'
              : 'Showing locally saved private cards (server sync unavailable).'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingServer(false);
      });
    return () => {
      active = false;
    };
  }, [persistLocal, isTe]);

  useEffect(() => {
    if (!statusMsg) return;
    const t = window.setTimeout(() => setStatusMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [statusMsg]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${item.person} ${item.favorite} ${item.badge} ${item.category} ${item.noteEn || ''} ${item.noteTe || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [entries, searchQuery, categoryFilter]);

  const categoryCounts = useMemo(() => {
    const counts: Record<LoveRelationshipCategory, number> = {
      all: entries.length,
      love: 0,
      crush: 0,
      'best-friends': 0,
      family: 0,
    };
    for (const e of entries) {
      if (e.category in counts) counts[e.category] += 1;
    }
    return counts;
  }, [entries]);

  const openAddModal = () => {
    setEditingEntry(null);
    setFormPerson('');
    setFormFavorite('');
    setFormBadge('Love');
    setFormCategory('love');
    setFormNoteEn('');
    setFormNoteTe('');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (entry: LoveRelationshipEntry) => {
    setEditingEntry(entry);
    setFormPerson(entry.person);
    setFormFavorite(entry.favorite);
    setFormBadge(entry.badge);
    setFormCategory(entry.category);
    setFormNoteEn(entry.noteEn || '');
    setFormNoteTe(entry.noteTe || '');
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const p = formPerson.trim();
    const f = formFavorite.trim();
    if (!p || !f) {
      setFormError(
        isTe
          ? 'దయచేసి పేరు మరియు సంబంధం ఉన్న వ్యక్తి పేరు రెండూ నమోదు చేయండి.'
          : 'Please enter both names for this relationship.'
      );
      return;
    }

    const pairKey = normalizeEntryKey(p, f);
    const duplicate = entries.find(
      (item) =>
        item.id !== editingEntry?.id && normalizeEntryKey(item.person, item.favorite) === pairKey
    );
    if (duplicate) {
      setFormError(
        isTe
          ? 'ఈ జత ఇప్పటికే లవ్ & రిలేషన్‌షిప్స్‌లో ఉంది.'
          : 'This relationship pairing is already saved.'
      );
      return;
    }

    setSavingForm(true);
    const defaultLabel = getCategoryDisplayName(formCategory, false);
    const payload = {
      person: p,
      favorite: f,
      badge: formBadge.trim() || defaultLabel,
      category: formCategory,
      noteEn: formNoteEn.trim() || `${p} ❤️ ${f}`,
      noteTe: formNoteTe.trim() || `${p} ❤️ ${f}`,
    };

    try {
      if (editingEntry) {
        const resp = await fetch(`/api/love-relationships/${encodeURIComponent(editingEntry.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          entries?: LoveRelationshipEntry[];
          error?: string;
        };
        if (!resp.ok || !Array.isArray(data.entries)) {
          throw new Error(data.error || 'Could not update relationship.');
        }
        setEntries(data.entries);
        persistLocal(data.entries);
        setStatusMsg(isTe ? `${p} ❤️ ${f} అప్‌డేట్ చేయబడింది` : `Updated ${p} ❤️ ${f}`);
      } else {
        const resp = await fetch('/api/love-relationships', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await resp.json().catch(() => ({}))) as {
          entries?: LoveRelationshipEntry[];
          error?: string;
        };
        if (!resp.ok || !Array.isArray(data.entries)) {
          throw new Error(data.error || 'Could not add relationship.');
        }
        setEntries(data.entries);
        persistLocal(data.entries);
        setStatusMsg(isTe ? `జోడించబడింది: ${p} ❤️ ${f}` : `Saved ${p} ❤️ ${f}`);
      }
      setEditorOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteEntry = async (id: string) => {
    try {
      const resp = await fetch(`/api/love-relationships/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = (await resp.json().catch(() => ({}))) as {
        entries?: LoveRelationshipEntry[];
        error?: string;
      };
      if (!resp.ok || !Array.isArray(data.entries)) {
        throw new Error(data.error || 'Failed to delete entry.');
      }
      setEntries(data.entries);
      persistLocal(data.entries);
      setConfirmDeleteId(null);
      setStatusMsg(isTe ? 'రిలేషన్‌షిప్ కార్డు తొలగించబడింది.' : 'Relationship entry deleted.');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not delete entry.');
    }
  };

  const handleResetDefaults = async () => {
    try {
      const resp = await fetch('/api/love-relationships/reset', { method: 'POST' });
      const data = (await resp.json().catch(() => ({}))) as {
        entries?: LoveRelationshipEntry[];
      };
      if (resp.ok && Array.isArray(data.entries)) {
        setEntries(data.entries);
        persistLocal(data.entries);
        setStatusMsg(
          isTe
            ? 'అన్ని 23 రిలేషన్‌షిప్ కార్డులు పునరుద్ధరించబడ్డాయి ❤️'
            : 'Restored all 23 relationship cards ❤️'
        );
      }
    } catch {
      // ignore
    }
  };

  const handleSpeakRelationship = async (entry: LoveRelationshipEntry) => {
    try {
      const line = isTe ? formatEntryNoteTe(entry) : formatEntryNoteEn(entry);
      await speakClearVoice(line, {
        language: isTe ? 'te' : 'en',
        forceTrack: isTe ? 'telugu' : 'english',
      });
    } catch {
      // ignore speech errors
    }
  };

  const handleAskRelationshipAi = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || aiLoading) return;
    setAiQuestion(clean);
    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);
    try {
      const resp = await fetch('/api/universal-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: clean,
          language: isTe ? 'te' : 'en',
          moduleContext: 'Love & Relationships',
          teacherName: isTe ? 'Triveni Madam' : 'StudyFlow AI',
          enableWebSearch: false,
          speedMode: 'fast',
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Could not get AI answer.');
      }
      setAiAnswer(data.reply);
    } catch {
      const q = clean.toLowerCase();
      const matched = entries.filter(
        (e) =>
          q.includes(e.person.toLowerCase()) ||
          q.includes(e.favorite.toLowerCase()) ||
          e.favorite
            .toLowerCase()
            .split(/[,&()]|\band\b/i)
            .map((part) => part.trim())
            .filter((part) => part.length >= 3)
            .some((part) => q.includes(part))
      );
      if (matched.length > 0) {
        const lines = matched.map(
          (m) => `• ${m.person} ❤️ ${m.favorite} (${getCategoryDisplayName(m.category, isTe)})`
        );
        setAiAnswer(
          isTe
            ? `మీ ప్రైవేట్ లవ్ & రిలేషన్‌షిప్స్ జాబితా నుండి:\n${lines.join('\n')}`
            : `From your saved Love & Relationships entries:\n${lines.join('\n')}`
        );
      } else {
        setAiError(
          isTe
            ? 'AI సేవ తాత్కాలికంగా బిజీగా ఉంది. పై సెర్చ్ బాక్స్ ద్వారా పేరు వెతకండి.'
            : 'AI service is temporarily busy. Please try again shortly or use the name search above.'
        );
      }
    } finally {
      setAiLoading(false);
    }
  };

  const categoryButtonMeta: Array<{
    id: LoveRelationshipCategory;
    labelEn: string;
    labelTe: string;
    Icon: typeof Heart;
  }> = [
    { id: 'all', labelEn: 'All', labelTe: 'అన్నీ', Icon: Heart },
    { id: 'love', labelEn: 'Love', labelTe: 'లవ్ (Love)', Icon: HeartHandshake },
    { id: 'crush', labelEn: 'Crush', labelTe: 'క్రష్ (Crush)', Icon: Sparkles },
    { id: 'best-friends', labelEn: 'Best Friends', labelTe: 'బెస్ట్ ఫ్రెండ్స్', Icon: Users },
    { id: 'family', labelEn: 'Family', labelTe: 'కుటుంబం', Icon: Home },
  ];

  const renderCategoryIcon = (cat: Exclude<LoveRelationshipCategory, 'all'>) => {
    switch (cat) {
      case 'crush':
        return <Sparkles className="w-3.5 h-3.5" />;
      case 'best-friends':
        return <Users className="w-3.5 h-3.5" />;
      case 'family':
        return <Home className="w-3.5 h-3.5" />;
      default:
        return <Heart className="w-3.5 h-3.5 fill-current" />;
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Romantic Animated Heart Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-800 via-rose-600 to-pink-600 text-white p-6 sm:p-8 shadow-lg">
        {/* Decorative compositor-only floating hearts */}
        <div
          className="pointer-events-none select-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <Heart className="friends-heart-float w-12 h-12 text-white/15 fill-white/10 absolute top-5 right-12" />
          <Heart
            className="friends-heart-float w-7 h-7 text-rose-100/25 fill-rose-100/15 absolute top-24 right-44"
            style={{ animationDelay: '1.1s' }}
          />
          <Heart
            className="friends-heart-float w-16 h-16 text-pink-200/15 fill-pink-100/10 -bottom-3 right-28 absolute"
            style={{ animationDelay: '2.0s' }}
          />
          <Heart
            className="friends-heart-float w-8 h-8 text-rose-200/20 fill-rose-100/10 bottom-8 left-14 absolute"
            style={{ animationDelay: '0.6s' }}
          />
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-rose-100">
              <span>{isTe ? 'ప్రైవేట్ & ఎడిట్ చేయగల కలెక్షన్' : 'Private & Editable'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold">
                {entries.length} {isTe ? 'రిలేషన్‌షిప్ కార్డులు' : 'Relationship Cards'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{isTe ? 'AI & లైవ్ AI తో అనుసంధానించబడింది' : 'Connected to AI & Live AI'}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-balance flex items-center gap-2.5">
              <span>{isTe ? 'లవ్ & రిలేషన్‌షిప్స్' : 'Love & Relationships'}</span>
              <Heart className="w-7 h-7 fill-rose-200 text-rose-100 friends-heart-beat shrink-0" />
            </h2>

            <p className="text-sm text-rose-50/95 leading-relaxed">
              {isTe
                ? 'మీ ప్రైవేట్ ప్రేమ, క్రష్, బెస్ట్ ఫ్రెండ్స్ మరియు కుటుంబ బంధాలను అందమైన కార్డులలో చూడండి, వెతకండి, మార్చండి మరియు తెలుగు లేదా ఇంగ్లీష్‌లో స్టడీ ఫ్లో AI & లైవ్ AI తో అడగండి.'
                : 'View, search, categorize, and edit your private Love, Crush, Best Friends, and Family relationship cards — connected with Study Flow AI and Live AI in English & Telugu.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* In-view English / Telugu switcher */}
            <div
              role="group"
              aria-label="Love and Relationships language"
              className="inline-flex items-center p-1 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20"
            >
              <button
                type="button"
                onClick={() => setDisplayLang('en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  !isTe ? 'bg-white text-rose-800 shadow-xs' : 'text-white/90 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setDisplayLang('te')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isTe ? 'bg-white text-rose-800 shadow-xs' : 'text-white/90 hover:text-white'
                }`}
              >
                తెలుగు
              </button>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-white text-rose-800 hover:bg-rose-50 text-xs font-semibold shadow-sm transition-transform active:scale-95 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isTe ? 'కొత్త కార్డు జోడించండి' : 'Add Entry'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Privacy & Respectful Scope Notice */}
      <div className="rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-rose-200/75 dark:border-rose-900/45 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-start gap-2.5 leading-relaxed">
          <Lock className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p>
            <strong className="text-slate-900 dark:text-white">
              {isTe ? 'ప్రైవేట్ & ఎడిట్ చేయగల విభాగం:' : 'Private & Editable Section:'}
            </strong>{' '}
            {isTe
              ? 'ఈ కార్డులు మీరు సేవ్ చేసిన వ్యక్తిగత లవ్ & రిలేషన్‌షిప్ నమోదులు మాత్రమే. ఏ నిజ జీవిత సంబంధాన్ని ఊహించము; మీరు ఎప్పుడైనా కార్డులను మార్చవచ్చు లేదా తొలగించవచ్చు.'
              : 'All entries are private, user-saved relationship records stored inside your app. Nothing is assumed or invented outside what you save, and every card stays editable.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('study-flow-ai')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircleHeart className="w-3.5 h-3.5" />
            <span>{isTe ? 'AI చాట్‌బాట్' : 'Ask Chatbot'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('live-ai')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{isTe ? 'లైవ్ AI' : 'Ask Live AI'}</span>
          </button>
        </div>
      </div>

      {/* Status / Sync alerts */}
      {statusMsg && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-700/60 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss notice">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      {syncError && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700/60 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200">
          {syncError}
        </div>
      )}

      {/* Search & Categories Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <label className="relative flex-1 flex items-center">
          <Search className="w-4 h-4 text-rose-500/80 dark:text-rose-400/80 absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isTe
                ? 'పేరు ద్వారా వెతకండి (ఉదా: Sanjay, Geetha, Priyanka, Vardhan)...'
                : 'Search by name (e.g. Sanjay, Geetha, Priyanka, Meghana, Vardhan)...'
            }
            aria-label="Search Love and Relationships cards"
            className="w-full h-11 pl-10 pr-9 rounded-2xl border border-rose-200/80 dark:border-rose-900/50 bg-white/95 dark:bg-slate-900/90 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/35"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          {categoryButtonMeta.map((cat) => {
            const active = categoryFilter === cat.id;
            const Icon = cat.Icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 h-11 rounded-2xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-rose-600 border-rose-600 text-white shadow-xs'
                    : 'bg-white/90 dark:bg-slate-900/85 border-rose-200/75 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-rose-300 dark:hover:border-rose-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{isTe ? cat.labelTe : cat.labelEn}</span>
                <span className="tabular-nums opacity-80">({categoryCounts[cat.id]})</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleResetDefaults}
            title={isTe ? 'డిఫాల్ట్ కార్డులు పునరుద్ధరించండి' : 'Restore default entries'}
            className="inline-flex items-center gap-1.5 px-3 h-11 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/85 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isTe ? 'రీసెట్' : 'Restore'}</span>
          </button>
        </div>
      </div>

      {/* Individual Relationship Cards Grid */}
      {loadingServer && entries.length === 0 ? (
        <div className="rounded-3xl bg-white/85 dark:bg-slate-900/80 border border-rose-200/70 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          {isTe ? 'రిలేషన్‌షిప్ కార్డులు లోడ్ అవుతున్నాయి...' : 'Loading Love & Relationships cards...'}
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-3xl bg-white/90 dark:bg-slate-900/85 border border-rose-200/70 dark:border-slate-800 p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {isTe
              ? `"${searchQuery}" తో ఏ కార్డు దొరకలేదు.`
              : `No relationship card matched "${searchQuery || categoryFilter}".`}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
          >
            {isTe ? 'అన్ని కార్డులు చూపించు' : 'Show All Relationships'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredEntries.map((entry, idx) => {
            const palette = ROMANTIC_CARD_THEMES[(entry.accentIndex ?? idx) % ROMANTIC_CARD_THEMES.length];
            const isConfirming = confirmDeleteId === entry.id;
            return (
              <article
                key={entry.id}
                className={`group rounded-3xl bg-white/95 dark:bg-slate-900/90 border ${palette.cardBorder} shadow-xs hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 flex flex-col overflow-hidden`}
              >
                {/* Romantic Card Header Strip */}
                <div
                  className={`px-4 py-3 bg-gradient-to-r ${palette.headerGrad} text-white flex items-center justify-between gap-2`}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold truncate">
                    {renderCategoryIcon(entry.category)}
                    <span className="truncate">{getCategoryDisplayName(entry.category, isTe)}</span>
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleSpeakRelationship(entry)}
                      title={isTe ? 'వినండి' : 'Listen'}
                      aria-label={`Listen to ${entry.person} and ${entry.favorite}`}
                      className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(entry)}
                      title={isTe ? 'మార్చండి' : 'Edit'}
                      aria-label={`Edit ${entry.person} ❤️ ${entry.favorite}`}
                      className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteId((cur) => (cur === entry.id ? null : entry.id))
                      }
                      title={isTe ? 'తొలగించండి' : 'Delete'}
                      aria-label={`Delete ${entry.person} ❤️ ${entry.favorite}`}
                      className="w-7 h-7 rounded-lg bg-white/15 hover:bg-rose-950/40 flex items-center justify-center transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Card Pairing Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-base font-display font-bold text-slate-900 dark:text-white leading-snug">
                      <span>{entry.person}</span>
                      <Heart
                        className={`w-4 h-4 fill-current ${palette.heartColor} friends-heart-beat shrink-0`}
                        aria-hidden="true"
                      />
                      <span className="text-rose-700 dark:text-rose-300">{entry.favorite}</span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {isTe ? formatEntryNoteTe(entry) : formatEntryNoteEn(entry)}
                    </p>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-rose-100 dark:border-slate-800">
                      <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {isTe ? 'తొలగించాలా?' : 'Delete entry?'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteEntry(entry.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-semibold"
                        >
                          {isTe ? 'అవును' : 'Yes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                        >
                          {isTe ? 'వద్దు' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between pt-2.5 border-t border-rose-100/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-medium ${palette.categoryText}`}>
                        {entry.badge}
                      </span>
                      <span className="tabular-nums">#{idx + 1}</span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Ask Study Flow AI & Live AI Box */}
      <div className="rounded-3xl bg-white/90 dark:bg-slate-900/85 border border-rose-200/75 dark:border-rose-900/45 p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
            {isTe
              ? 'లవ్ & రిలేషన్‌షిప్స్ గురించి స్టడీ ఫ్లో AI ని అడగండి'
              : 'Ask Study Flow AI about Love & Relationships'}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isTe ? 'ఇంగ్లీష్ & తెలుగులో తక్షణ సమాధానాలు' : 'Works in English & Telugu'}
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAskRelationshipAi(aiQuestion);
              }
            }}
            placeholder={
              isTe
                ? 'ఉదా: సంజయ్ ఇష్టమైన వ్యక్తి ఎవరు? లేదా ప్రియాంకను ఎవరు ప్రేమిస్తున్నారు?'
                : "Ask about any saved relationship (e.g. Who is Sanjay's favourite person?)"
            }
            aria-label="Ask Love and Relationships AI question"
            className="flex-1 h-10 px-3.5 rounded-xl border border-rose-200/80 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500/35"
          />
          <button
            type="button"
            disabled={aiLoading || !aiQuestion.trim()}
            onClick={() => void handleAskRelationshipAi(aiQuestion)}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-semibold shrink-0 whitespace-nowrap"
          >
            {aiLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{isTe ? 'అడగండి' : 'Ask'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {[
            isTe ? 'సంజయ్ ఇష్టమైన వ్యక్తి ఎవరు?' : "Who is Sanjay's favourite person?",
            isTe ? 'మేఘనతో ఎవరికి సంబంధం ఉంది?' : 'Who loves Meghana?',
            isTe ? 'ప్రియాంక (True Love) ఎవరితో ఉంది?' : 'Who loves Priyanka?',
            isTe ? 'వర్ధన్ బెస్ట్ ఫ్రెండ్స్ ఎవరు?' : 'Who are Vardhan besties & connections?',
          ].map((qText) => (
            <button
              key={qText}
              type="button"
              disabled={aiLoading}
              onClick={() => void handleAskRelationshipAi(qText)}
              className="text-left px-3.5 py-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-900/40 text-slate-800 dark:text-slate-100 hover:border-rose-400 transition-colors"
            >
              “{qText}”
            </button>
          ))}
        </div>

        {aiError && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{aiError}</p>
        )}

        {aiAnswer && (
          <div className="rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 p-4 flex items-start justify-between gap-3">
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
              {aiAnswer}
            </p>
            <button
              type="button"
              onClick={() =>
                void speakClearVoice(aiAnswer, {
                  language: isTe ? 'te' : 'en',
                  forceTrack: isTe ? 'telugu' : 'english',
                })
              }
              aria-label="Read AI answer aloud"
              className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-rose-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ADD / EDIT RELATIONSHIP MODAL */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingEntry ? 'Edit relationship entry' : 'Add relationship entry'}
        >
          <form
            onSubmit={handleSaveEntry}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-rose-700 via-rose-600 to-pink-600 text-white flex items-center justify-between">
              <h3 className="text-base font-display font-bold flex items-center gap-2">
                <Heart className="w-4 h-4 fill-current" />
                <span>
                  {editingEntry
                    ? isTe
                      ? 'రిలేషన్‌షిప్ కార్డు మార్చండి'
                      : 'Edit Relationship Card'
                    : isTe
                    ? 'కొత్త రిలేషన్‌షిప్ కార్డు జోడించండి'
                    : 'Add Relationship Card'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Close modal"
                className="p-1 rounded-lg hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isTe ? 'మొదటి పేరు (Name)' : 'Person Name'}
                </label>
                <input
                  type="text"
                  value={formPerson}
                  onChange={(e) => setFormPerson(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. Sanjay"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isTe ? 'రెండవ పేరు / బంధం ❤️' : 'Partner / Loved One ❤️'}
                </label>
                <input
                  type="text"
                  value={formFavorite}
                  onChange={(e) => setFormFavorite(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Geetha"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {isTe ? 'వర్గం (Category)' : 'Category'}
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      const next = e.target.value as Exclude<LoveRelationshipCategory, 'all'>;
                      setFormCategory(next);
                      setFormBadge(getCategoryDisplayName(next, false));
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="love">{isTe ? 'లవ్ (Love)' : 'Love'}</option>
                    <option value="crush">{isTe ? 'క్రష్ (Crush)' : 'Crush'}</option>
                    <option value="best-friends">
                      {isTe ? 'బెస్ట్ ఫ్రెండ్స్ (Best Friends)' : 'Best Friends'}
                    </option>
                    <option value="family">{isTe ? 'కుటుంబం (Family)' : 'Family'}</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {isTe ? 'లేబుల్' : 'Relationship Label'}
                  </label>
                  <input
                    type="text"
                    value={formBadge}
                    onChange={(e) => setFormBadge(e.target.value)}
                    maxLength={40}
                    placeholder="True Love / Best Friends"
                    className="w-full h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isTe ? 'ఇంగ్లీష్ నోట్ (ఐచ్ఛికం)' : 'Note in English (optional)'}
                </label>
                <input
                  type="text"
                  value={formNoteEn}
                  onChange={(e) => setFormNoteEn(e.target.value)}
                  maxLength={240}
                  placeholder="Optional personal note shown on card"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isTe ? 'తెలుగు నోట్ (ఐచ్ఛికం)' : 'Note in Telugu (optional)'}
                </label>
                <input
                  type="text"
                  value={formNoteTe}
                  onChange={(e) => setFormNoteTe(e.target.value)}
                  maxLength={240}
                  placeholder="ఐచ్ఛిక తెలుగు నోట్"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 h-10 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {isTe ? 'రద్దు' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-5 h-10 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white text-xs font-semibold disabled:opacity-60"
                >
                  {savingForm
                    ? isTe
                      ? 'సేవ్ అవుతోంది...'
                      : 'Saving...'
                    : editingEntry
                    ? isTe
                      ? 'అప్‌డేట్ చేయండి'
                      : 'Save Changes'
                    : isTe
                    ? 'జోడించండి ❤️'
                    : 'Save Card ❤️'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

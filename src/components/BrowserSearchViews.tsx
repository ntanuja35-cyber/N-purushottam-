import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkPlus,
  BookOpen,
  ExternalLink,
  Globe,
  GraduationCap,
  Loader2,
  Play,
  Search,
  Sparkles,
  Volume2,
  X,
  Youtube,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import { askUniversalAIStream, SharedAiSource } from '../services/universalAiService';
import { extractYouTubeVideoId } from '../data/browserHomeData';
import {
  getPresetQueryForLanguage,
  loadSavedYouTubeVideos,
  saveSavedYouTubeVideos,
  YOUTUBE_COURSE_CATEGORIES,
  YOUTUBE_COURSE_PRESETS,
  YOUTUBE_MASTER_CHANNELS,
  YouTubeCourseCategoryId,
  YouTubeCoursePreset,
  YouTubeVideoItem,
} from '../data/youtubeCoursesData';

interface SharedSearchTabProps {
  initialQuery?: string;
  language: LanguageCode;
  grade: string;
  accentHex: string;
  onUpdateQuery: (q: string) => void;
  onOpenTab: (tab: ActiveTab, query?: string) => void;
  onSaveAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

interface WikiSummaryItem {
  pageid: number;
  title: string;
  snippet: string;
}

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, '&');
}

export const GoogleSearchTabView: React.FC<SharedSearchTabProps> = ({
  initialQuery = '',
  language,
  grade,
  accentHex,
  onUpdateQuery,
  onOpenTab,
  onSaveAsNote,
}) => {
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [aiReply, setAiReply] = useState('');
  const [sources, setSources] = useState<SharedAiSource[]>([]);
  const [wikiHits, setWikiHits] = useState<WikiSummaryItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const runSearch = useCallback(
    async (qRaw: string) => {
      const q = qRaw.trim();
      if (!q) return;
      setActiveQuery(q);
      onUpdateQuery(q);
      setLoading(true);
      setErrorMsg(null);
      setAiReply('');
      setSources([]);
      setWikiHits([]);
      setSavedNotice(false);

      const wikiLang = language === 'te' ? 'te' : 'en';
      const wikiPromise = fetch(
        `https://${wikiLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
          q
        )}&utf8=&format=json&origin=*&srlimit=5`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const hits = Array.isArray(d?.query?.search) ? d.query.search : [];
          setWikiHits(hits);
        })
        .catch(() => {
          // Wikipedia fallback silent
        });

      const aiPromise = askUniversalAIStream(
        {
          prompt: q,
          language,
          grade: grade || 'Class 10',
          teacherName: 'StudyFlow AI Search',
          moduleContext: 'Browser Google Search Overview',
          enableWebSearch: true,
          includeSharedMemory: true,
          saveToSharedMemory: false,
        },
        {
          onChunk: (fullText) => setAiReply(fullText),
        }
      )
        .then((res) => {
          setAiReply(res.reply);
          setSources(res.sources || []);
        })
        .catch((err) => {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch web search overview.');
        });

      await Promise.allSettled([wikiPromise, aiPromise]);
      setLoading(false);
    },
    [grade, language, onUpdateQuery]
  );

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setQueryInput(initialQuery);
      void runSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const encoded = encodeURIComponent(activeQuery || queryInput || 'Study tips');

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-white">
              {language === 'te' ? 'గూగుల్ & AI స్మార్ట్ సెర్చ్' : 'Google & AI Web Search'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live grounded AI overview paired with real Google, Scholar, Wikipedia, and YouTube search links.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href={`https://www.google.com/search?q=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
            >
              <span>Open Google</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`https://scholar.google.com/scholar?q=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
            >
              <span>Scholar</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`https://www.google.com/search?tbm=isch&q=${encoded}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
            >
              <span>Images</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(queryInput);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'ఏదైనా ప్రశ్న, వెబ్‌సైట్ లేదా పాఠ్యాంశాన్ని శోధించండి...'
                  : 'Search Google for concepts, formulas, syllabus topics, or websites...'
              }
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </div>
          <button
            type="submit"
            disabled={!queryInput.trim() || loading}
            className="h-11 px-5 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
            style={{ backgroundColor: accentHex }}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Searching...' : 'Search Web'}</span>
          </button>
        </form>

        {!activeQuery && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">Try:</span>
            {[
              'AP SCERT Class 10 Physical Science',
              "Newton's Laws of Motion",
              'Indian Constitution Fundamental Rights',
              'Periodic Table Trends',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setQueryInput(sample);
                  void runSearch(sample);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          {errorMsg}
        </div>
      )}

      {(aiReply || loading) && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                AI Search Overview · {activeQuery}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              {aiReply && !loading && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onSaveAsNote({
                        title: `Web Research: ${activeQuery}`,
                        subject: 'Web Search',
                        cues: activeQuery,
                        body: aiReply,
                        summary: aiReply.slice(0, 220),
                      });
                      setSavedNotice(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>{savedNotice ? 'Saved to Notes' : 'Save Note'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTab('study-flow-ai', activeQuery)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                  >
                    <span>Ask AI Tutor</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
            {aiReply || 'Gathering live web results and generating a student-friendly summary...'}
          </div>
          {sources.length > 0 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Web Sources ({sources.length})
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {sources.map((src, i) => (
                  <a
                    key={`${src.uri}-${i}`}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-700 dark:text-sky-400 truncate">
                        {src.title || src.uri}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {src.uri}
                      </p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {wikiHits.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span>Wikipedia Encyclopaedia Matches</span>
            </h3>
            <button
              type="button"
              onClick={() => onOpenTab('wiki-reader', activeQuery)}
              className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
            >
              Open Wikipedia Tab
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {wikiHits.map((hit) => (
              <div key={hit.pageid} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onOpenTab('wiki-reader', hit.title)}
                    className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:underline text-left"
                  >
                    {hit.title}
                  </button>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {stripHtmlTags(hit.snippet)}...
                  </p>
                </div>
                <a
                  href={`https://${language === 'te' ? 'te' : 'en'}.wikipedia.org/wiki/${encodeURIComponent(
                    hit.title.replace(/ /g, '_')
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0 inline-flex items-center gap-1"
                >
                  <span>Wiki</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const YouTubeStudyTabView: React.FC<SharedSearchTabProps> = ({
  initialQuery = '',
  language,
  grade,
  accentHex,
  onUpdateQuery,
  onOpenTab,
  onSaveAsNote,
}) => {
  const [videoLang, setVideoLang] = useState<'en' | 'te' | 'hi'>(
    language === 'te' ? 'te' : language === 'hi' ? 'hi' : 'en'
  );
  const [selectedCategory, setSelectedCategory] = useState<YouTubeCourseCategoryId>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('c10-maths');
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoItem | null>(null);
  const [embedVideoId, setEmbedVideoId] = useState<string | null>(() =>
    extractYouTubeVideoId(initialQuery)
  );
  const [savedVideos, setSavedVideos] = useState<YouTubeVideoItem[]>(() => loadSavedYouTubeVideos());
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const visiblePresets =
    selectedCategory === 'all'
      ? YOUTUBE_COURSE_PRESETS
      : YOUTUBE_COURSE_PRESETS.filter((p) => p.category === selectedCategory);

  const visibleChannels =
    selectedCategory === 'all'
      ? YOUTUBE_MASTER_CHANNELS
      : YOUTUBE_MASTER_CHANNELS.filter((c) => c.category === selectedCategory);

  const fetchLiveVideos = useCallback(
    async (raw: string, updateRoute = true) => {
      const clean = raw.trim();
      if (!clean) return;
      setActiveQuery(clean);
      setShowSavedOnly(false);
      if (updateRoute) onUpdateQuery(clean);

      const vid = extractYouTubeVideoId(clean);
      if (vid) {
        setEmbedVideoId(vid);
        setActiveVideo({
          id: vid,
          title: 'Embedded YouTube Lesson',
          channel: 'YouTube',
          duration: 'Lesson',
          views: '',
          published: '',
          thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${vid}`,
        });
        return;
      }

      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/youtube/search?q=${encodeURIComponent(clean)}&limit=12`
        );
        if (!res.ok) throw new Error('Unable to load YouTube videos right now.');
        const data = (await res.json()) as { videos?: YouTubeVideoItem[] };
        const items = Array.isArray(data.videos) ? data.videos : [];
        setVideos(items);
        if (items.length === 0) {
          setErrorMsg('No inline videos returned for this search. Use Open on YouTube below.');
        }
      } catch {
        setVideos([]);
        setErrorMsg('Could not reach live video search. Click Open on YouTube to browse directly.');
      } finally {
        setLoading(false);
      }
    },
    [onUpdateQuery]
  );

  // Load initial query or default Class 10 course lessons automatically
  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setQueryInput(initialQuery);
      void fetchLiveVideos(initialQuery, false);
    } else {
      const defaultPreset =
        YOUTUBE_COURSE_PRESETS.find((p) => p.id === 'c10-maths') || YOUTUBE_COURSE_PRESETS[0];
      const q = getPresetQueryForLanguage(defaultPreset, videoLang);
      setQueryInput(q);
      void fetchLiveVideos(q, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSelectPreset = (preset: YouTubeCoursePreset) => {
    setSelectedPresetId(preset.id);
    const q = getPresetQueryForLanguage(preset, videoLang);
    setQueryInput(q);
    void fetchLiveVideos(q, true);
  };

  const handleMediumChange = (nextLang: 'en' | 'te' | 'hi') => {
    setVideoLang(nextLang);
    const currentPreset = YOUTUBE_COURSE_PRESETS.find((p) => p.id === selectedPresetId);
    if (currentPreset && !showSavedOnly) {
      const q = getPresetQueryForLanguage(currentPreset, nextLang);
      setQueryInput(q);
      void fetchLiveVideos(q, true);
    }
  };

  const toggleSaveVideo = (item: YouTubeVideoItem) => {
    setSavedVideos((prev) => {
      const exists = prev.some((v) => v.id === item.id);
      const next = exists ? prev.filter((v) => v.id !== item.id) : [item, ...prev];
      saveSavedYouTubeVideos(next);
      return next;
    });
  };

  const playVideoInline = (item: YouTubeVideoItem) => {
    setActiveVideo(item);
    setEmbedVideoId(item.id);
  };

  const ytSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    activeQuery || queryInput || `${grade || 'Class 10'} full lesson`
  )}`;

  const displayVideos = showSavedOnly ? savedVideos : videos;

  return (
    <div className="space-y-6">
      {/* Search + Medium + Category Controls */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Youtube className="w-5 h-5 text-red-600" />
              <span>
                {language === 'te'
                  ? 'అన్ని తరగతులు & కోర్సుల YouTube వీడియో హబ్'
                  : 'YouTube All-Classes & Courses Video Hub'}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Class 1–12, Intermediate, JEE, NEET, UPSC, B.Tech, Degree, Coding, Languages &amp; Skills — watch real lessons right inside StudyFlow.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {(
                [
                  { id: 'en' as const, label: 'EN' },
                  { id: 'te' as const, label: 'తెలుగు' },
                  { id: 'hi' as const, label: 'हिंदी' },
                ]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleMediumChange(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    videoLang === m.id
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                showSavedOnly
                  ? 'bg-amber-500 border-amber-500 text-slate-950'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${showSavedOnly ? 'fill-slate-950' : ''}`} />
              <span>Saved ({savedVideos.length})</span>
            </button>
            <a
              href={ytSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              <span>YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchLiveVideos(queryInput, true);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Search any class, chapter, or course (or paste a YouTube video link)..."
            className="flex-1 h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500/35"
          />
          <button
            type="submit"
            disabled={!queryInput.trim() || loading}
            className="h-11 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>{loading ? 'Loading...' : 'Find Videos'}</span>
          </button>
        </form>

        {/* All 10 Category Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {YOUTUBE_COURSE_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setShowSavedOnly(false);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                style={active ? { backgroundColor: accentHex || '#dc2626' } : undefined}
              >
                {videoLang === 'te' ? cat.teluguLabel : cat.label}
              </button>
            );
          })}
        </div>

        {/* Clickable Class & Course Preset Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
          {visiblePresets.map((preset) => {
            const isActive = preset.id === selectedPresetId && !showSavedOnly;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  isActive
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-red-300 dark:hover:border-red-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wide"
                    style={{ color: preset.accentHex }}
                  >
                    {preset.levelLabel}
                  </span>
                  <GraduationCap className="w-3 h-3 text-slate-400 shrink-0" />
                </div>
                <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1 mt-0.5">
                  {videoLang === 'te' ? preset.teluguTitle : preset.title}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {preset.channelHint}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Distraction-Free Video Player */}
      {embedVideoId && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden shadow-xl">
          <div className="aspect-video w-full">
            <iframe
              key={embedVideoId}
              src={`https://www.youtube-nocookie.com/embed/${embedVideoId}?rel=0`}
              title={activeVideo?.title || 'Embedded YouTube study video'}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
          <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <p className="font-semibold truncate max-w-xl">
                {activeVideo?.title || 'Playing YouTube lesson'}
              </p>
              <p className="text-[11px] text-slate-400">
                {activeVideo?.channel || 'YouTube Educator'}
                {activeVideo?.duration ? ` · ${activeVideo.duration}` : ''}
                {activeVideo?.views ? ` · ${activeVideo.views}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {activeVideo && (
                <button
                  type="button"
                  onClick={() => toggleSaveVideo(activeVideo)}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold inline-flex items-center gap-1"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      savedVideos.some((v) => v.id === activeVideo.id)
                        ? 'fill-amber-400 text-amber-400'
                        : ''
                    }`}
                  />
                  <span>
                    {savedVideos.some((v) => v.id === activeVideo.id) ? 'Saved' : 'Save'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onSaveAsNote({
                    title: `Video Lesson: ${activeVideo?.title || activeQuery}`,
                    subject: 'YouTube Classes',
                    cues: activeVideo?.channel || 'Lesson',
                    body: `Video: ${activeVideo?.title || activeQuery}\nWatch: https://www.youtube.com/watch?v=${embedVideoId}\n\nKey Takeaways:\n- `,
                    summary: `Saved from YouTube Learning Hub (${activeVideo?.channel || 'YouTube'}).`,
                  })
                }
                className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold"
              >
                Save to Notes
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenTab(
                    'study-flow-ai',
                    `Explain this lesson clearly with examples and quiz: ${activeVideo?.title || activeQuery}`
                  )
                }
                className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold"
              >
                Ask AI Tutor
              </button>
              <button
                type="button"
                aria-label="Close video player"
                onClick={() => {
                  setEmbedVideoId(null);
                  setActiveVideo(null);
                }}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMsg && !showSavedOnly && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <a
            href={ytSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1"
          >
            <span>Open on YouTube</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}

      {/* Live Playable Video Cards Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            {showSavedOnly
              ? `Saved Lesson Videos (${savedVideos.length})`
              : `Live YouTube Lessons · ${activeQuery || 'Class 10 Maths'}`}
          </h3>
          {loading && (
            <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Fetching real YouTube classes...
            </span>
          )}
        </div>

        {loading && displayVideos.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden animate-pulse"
              >
                <div className="aspect-video bg-slate-200 dark:bg-slate-800" />
                <div className="p-3.5 space-y-2">
                  <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-5/6" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : displayVideos.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {showSavedOnly
              ? 'No saved videos yet. Click the bookmark icon on any lesson video to build your playlist.'
              : 'Select any class or course above to load live YouTube lessons.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayVideos.map((vid) => {
              const isSaved = savedVideos.some((v) => v.id === vid.id);
              const isPlaying = embedVideoId === vid.id;
              return (
                <article
                  key={vid.id}
                  className={`rounded-2xl border overflow-hidden bg-white dark:bg-slate-900 transition-colors flex flex-col ${
                    isPlaying
                      ? 'border-red-500 ring-2 ring-red-500/25'
                      : 'border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => playVideoInline(vid)}
                    className="relative aspect-video w-full bg-slate-950 overflow-hidden group text-left"
                  >
                    <img
                      src={vid.thumbnail}
                      alt={vid.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/40 transition-colors flex items-center justify-center">
                      <span className="w-12 h-9 rounded-xl bg-red-600/95 text-white flex items-center justify-center shadow-lg">
                        <Play className="w-4 h-4 fill-white ml-0.5" />
                      </span>
                    </div>
                    {vid.duration && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-slate-950/85 text-white text-[10px] font-mono-tabular font-semibold">
                        {vid.duration}
                      </span>
                    )}
                  </button>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => playVideoInline(vid)}
                        className="text-xs sm:text-[13px] font-semibold text-slate-900 dark:text-white line-clamp-2 text-left hover:text-red-600 dark:hover:text-red-400"
                      >
                        {vid.title}
                      </button>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {vid.channel}
                        {vid.views ? ` · ${vid.views}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                      <button
                        type="button"
                        onClick={() => playVideoInline(vid)}
                        className="font-semibold text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Play className="w-3 h-3" />
                        <span>{isPlaying ? 'Playing' : 'Watch Here'}</span>
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          aria-label={isSaved ? 'Remove saved video' : 'Save video'}
                          onClick={() => toggleSaveVideo(vid)}
                          className={`p-1 rounded-md transition-colors ${
                            isSaved
                              ? 'text-amber-500'
                              : 'text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500' : ''}`} />
                        </button>
                        <a
                          href={vid.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open on YouTube"
                          className="p-1 text-slate-400 hover:text-red-500"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Verified Official Channels Directory */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          Verified Educational YouTube Channels ({visibleChannels.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {visibleChannels.map((ch) => (
            <a
              key={ch.name}
              href={ch.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 hover:border-red-300 dark:hover:border-red-800 transition-colors flex items-start justify-between gap-2.5"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {ch.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {videoLang === 'te' ? ch.teluguTopic : ch.topic}
                </p>
              </div>
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: ch.accentHex }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export const WikipediaTabView: React.FC<SharedSearchTabProps> = ({
  initialQuery = '',
  language,
  accentHex,
  onUpdateQuery,
  onOpenTab,
  onSaveAsNote,
}) => {
  const [wikiLang, setWikiLang] = useState<'en' | 'te'>(language === 'te' ? 'te' : 'en');
  const [queryInput, setQueryInput] = useState(initialQuery);
  const [results, setResults] = useState<WikiSummaryItem[]>([]);
  const [article, setArticle] = useState<{ title: string; extract: string; url: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadArticle = useCallback(
    async (title: string, langCode: 'en' | 'te') => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `https://${langCode}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
            title.replace(/ /g, '_')
          )}`
        );
        if (!res.ok) throw new Error('Article summary unavailable.');
        const data = await res.json();
        setArticle({
          title: data.title || title,
          extract: data.extract || 'No summary text available.',
          url:
            data?.content_urls?.desktop?.page ||
            `https://${langCode}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
        });
      } catch {
        setError('Could not load Wikipedia summary. Try opening the article directly.');
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const searchWiki = useCallback(
    async (raw: string, langCode: 'en' | 'te' = wikiLang) => {
      const q = raw.trim();
      if (!q) return;
      onUpdateQuery(q);
      setLoading(true);
      setError(null);
      setArticle(null);
      try {
        const res = await fetch(
          `https://${langCode}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
            q
          )}&utf8=&format=json&origin=*&srlimit=8`
        );
        if (!res.ok) throw new Error('Search failed.');
        const data = await res.json();
        const hits: WikiSummaryItem[] = Array.isArray(data?.query?.search) ? data.query.search : [];
        setResults(hits);
        if (hits.length > 0) {
          void loadArticle(hits[0].title, langCode);
        }
      } catch {
        setError('Unable to reach Wikipedia right now.');
      } finally {
        setLoading(false);
      }
    },
    [loadArticle, onUpdateQuery, wikiLang]
  );

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setQueryInput(initialQuery);
      void searchWiki(initialQuery, wikiLang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-slate-700 dark:text-slate-200" />
              <span>Wikipedia Reader</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live English and Telugu encyclopaedia search directly inside your browser tab.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['en', 'te'] as const).map((lc) => (
              <button
                key={lc}
                type="button"
                onClick={() => {
                  setWikiLang(lc);
                  if (queryInput.trim()) void searchWiki(queryInput, lc);
                }}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                  wikiLang === lc
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lc === 'en' ? 'English' : 'తెలుగు'}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void searchWiki(queryInput, wikiLang);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="search"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder={wikiLang === 'te' ? 'వికీపీడియాలో వెతకండి...' : 'Search Wikipedia articles...'}
            className="flex-1 h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/35"
          />
          <button
            type="submit"
            disabled={!queryInput.trim() || loading}
            className="h-11 px-5 rounded-xl text-white text-xs font-semibold shrink-0 disabled:opacity-50"
            style={{ backgroundColor: accentHex }}
          >
            {loading ? 'Loading...' : 'Search'}
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-2">
          {results.map((hit) => (
            <button
              key={hit.pageid}
              type="button"
              onClick={() => void loadArticle(hit.title, wikiLang)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                article?.title === hit.title
                  ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{hit.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                {stripHtmlTags(hit.snippet)}
              </p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-7">
          {article && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                  {article.title}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveAsNote({
                        title: `Wikipedia: ${article.title}`,
                        subject: 'Reference',
                        cues: article.title,
                        body: article.extract,
                        summary: article.extract.slice(0, 220),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Save to Notes
                  </button>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                    style={{ backgroundColor: accentHex }}
                  >
                    <span>Full Article</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {article.extract}
              </p>
              <button
                type="button"
                onClick={() => onOpenTab('study-flow-ai', `Explain ${article.title} simply`)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Explain this topic with AI Tutor</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface DictEntry {
  word: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings: Array<{
    partOfSpeech: string;
    definitions: Array<{ definition: string; example?: string }>;
    synonyms?: string[];
  }>;
}

export const DictionaryTabView: React.FC<SharedSearchTabProps> = ({
  initialQuery = '',
  language,
  grade,
  accentHex,
  onUpdateQuery,
  onOpenTab,
}) => {
  const [wordInput, setWordInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [entry, setEntry] = useState<DictEntry | null>(null);
  const [teluguHelp, setTeluguHelp] = useState('');
  const [error, setError] = useState<string | null>(null);

  const lookupWord = useCallback(
    async (raw: string) => {
      const clean = raw.trim();
      if (!clean) return;
      onUpdateQuery(clean);
      setLoading(true);
      setError(null);
      setEntry(null);
      setTeluguHelp('');

      try {
        const res = await fetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data[0]) {
            setEntry(data[0] as DictEntry);
          }
        } else {
          setError(`Exact dictionary entry not found for "${clean}". Showing AI explanation below.`);
        }
      } catch {
        setError('Offline dictionary lookup unavailable. Showing AI meaning below.');
      }

      try {
        const aiRes = await askUniversalAIStream(
          {
            prompt: `Give a crisp student meaning for "${clean}" including Telugu meaning (తెలుగు అర్థం), part of speech, and 2 simple academic example sentences.`,
            language,
            grade: grade || 'Class 10',
            teacherName: 'StudyFlow Dictionary',
            moduleContext: 'Smart Academic Dictionary',
            enableWebSearch: false,
            includeSharedMemory: false,
            saveToSharedMemory: false,
          },
          { onChunk: (t) => setTeluguHelp(t) }
        );
        setTeluguHelp(aiRes.reply);
      } catch {
        // silent fallback
      } finally {
        setLoading(false);
      }
    },
    [grade, language, onUpdateQuery]
  );

  useEffect(() => {
    if (initialQuery && initialQuery.trim()) {
      setWordInput(initialQuery);
      void lookupWord(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const audioUrl = entry?.phonetics?.find((p) => p.audio)?.audio;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div>
          <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-white">
            Smart Academic Dictionary
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live English definitions, audio pronunciation, synonyms, and Telugu meanings.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void lookupWord(wordInput);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="search"
            value={wordInput}
            onChange={(e) => setWordInput(e.target.value)}
            placeholder="Type any word or term (e.g., osmosis, velocity, democracy)..."
            className="flex-1 h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/35"
          />
          <button
            type="submit"
            disabled={!wordInput.trim() || loading}
            className="h-11 px-5 rounded-xl text-white text-xs font-semibold shrink-0 disabled:opacity-50"
            style={{ backgroundColor: accentHex }}
          >
            {loading ? 'Looking up...' : 'Define Word'}
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
          {error}
        </div>
      )}

      {entry && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-2xl font-display font-semibold text-slate-900 dark:text-white">
                {entry.word}
              </h3>
              {(entry.phonetic || entry.phonetics?.find((p) => p.text)?.text) && (
                <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
                  {entry.phonetic || entry.phonetics?.find((p) => p.text)?.text}
                </p>
              )}
            </div>
            {audioUrl && (
              <button
                type="button"
                onClick={() => {
                  const a = new Audio(audioUrl);
                  void a.play().catch(() => {});
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white"
                style={{ backgroundColor: accentHex }}
              >
                <Volume2 className="w-4 h-4" />
                <span>Listen</span>
              </button>
            )}
          </div>

          <div className="space-y-4 divide-y divide-slate-200 dark:divide-slate-800">
            {entry.meanings.slice(0, 3).map((m, idx) => (
              <div key={idx} className={idx > 0 ? 'pt-4 space-y-2' : 'space-y-2'}>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-sky-400">
                  {m.partOfSpeech}
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-800 dark:text-slate-100">
                  {m.definitions.slice(0, 3).map((d, dIdx) => (
                    <li key={dIdx} className="leading-relaxed">
                      <span>{d.definition}</span>
                      {d.example && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-0.5 pl-4">
                          “{d.example}”
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
                {m.synonyms && m.synonyms.length > 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Synonyms: {m.synonyms.slice(0, 6).join(' · ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {teluguHelp && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Bilingual English &amp; Telugu Explanation
            </h4>
            <button
              type="button"
              onClick={() => onOpenTab('study-flow-ai', `Define and teach "${wordInput}" with quiz`)}
              className="text-xs font-semibold text-blue-600 dark:text-sky-400 hover:underline"
            >
              Practice in AI Tutor
            </button>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
            {teluguHelp}
          </p>
        </div>
      )}
    </div>
  );
};

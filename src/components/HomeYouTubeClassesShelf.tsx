import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Loader2,
  Play,
  Sparkles,
  X,
  Youtube,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import {
  getPresetQueryForLanguage,
  YOUTUBE_COURSE_CATEGORIES,
  YOUTUBE_COURSE_PRESETS,
  YouTubeCourseCategoryId,
  YouTubeCoursePreset,
  YouTubeVideoItem,
} from '../data/youtubeCoursesData';

interface HomeYouTubeClassesShelfProps {
  language: LanguageCode;
  useLightInk: boolean;
  accentHex: string;
  glassPanelClass: string;
  onOpenTab: (tab: ActiveTab, opts?: { query?: string; newTab?: boolean }) => void;
}

export const HomeYouTubeClassesShelf: React.FC<HomeYouTubeClassesShelfProps> = ({
  language,
  useLightInk,
  accentHex,
  glassPanelClass,
  onOpenTab,
}) => {
  const [category, setCategory] = useState<YouTubeCourseCategoryId>('all');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('c10-maths');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoItem | null>(null);
  const [activeQuery, setActiveQuery] = useState('');

  const visiblePresets = useMemo(
    () =>
      category === 'all'
        ? YOUTUBE_COURSE_PRESETS
        : YOUTUBE_COURSE_PRESETS.filter((p) => p.category === category),
    [category]
  );

  const loadPresetVideos = useCallback(
    async (preset: YouTubeCoursePreset) => {
      const q = getPresetQueryForLanguage(preset, language);
      setSelectedPresetId(preset.id);
      setActiveQuery(q);
      setLoading(true);
      try {
        const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(q)}&limit=6`);
        if (!res.ok) throw new Error('failed');
        const data = (await res.json()) as { videos?: YouTubeVideoItem[] };
        setVideos(Array.isArray(data.videos) ? data.videos : []);
      } catch {
        setVideos([]);
      } finally {
        setLoading(false);
      }
    },
    [language]
  );

  useEffect(() => {
    const initial =
      YOUTUBE_COURSE_PRESETS.find((p) => p.id === selectedPresetId) || YOUTUBE_COURSE_PRESETS[0];
    void loadPresetVideos(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const handleCategoryPick = (nextCat: YouTubeCourseCategoryId) => {
    setCategory(nextCat);
    const list =
      nextCat === 'all'
        ? YOUTUBE_COURSE_PRESETS
        : YOUTUBE_COURSE_PRESETS.filter((p) => p.category === nextCat);
    if (list.length > 0 && !list.some((p) => p.id === selectedPresetId)) {
      void loadPresetVideos(list[0]);
    }
  };

  return (
    <section className={`rounded-3xl border p-4 sm:p-5 space-y-4 ${glassPanelClass}`}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
            <Youtube className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold tracking-tight truncate">
              {language === 'te'
                ? 'అన్ని తరగతులు & కోర్సుల YouTube వీడియోలు'
                : 'YouTube Classes & All Courses'}
            </h2>
            <p className={`text-xs truncate ${useLightInk ? 'text-white/70' : 'text-slate-500'}`}>
              {language === 'te'
                ? 'తరగతి 1–12, ఇంటర్, JEE, NEET, UPSC, B.Tech, కోడింగ్ & స్కిల్స్ వీడియోలు'
                : 'Class 1–12, Inter, JEE, NEET, UPSC, B.Tech, Degree, Coding, Languages & Skills'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenTab('youtube-search', { query: activeQuery || undefined, newTab: true })
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            useLightInk
              ? 'bg-white/12 hover:bg-white/20 text-white'
              : 'bg-slate-900 hover:bg-slate-800 text-white'
          }`}
        >
          <span>{language === 'te' ? 'అన్ని వీడియోలు చూడండి' : 'Open Full Video Hub'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Category Filter Row */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {YOUTUBE_COURSE_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryPick(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'text-white'
                  : useLightInk
                  ? 'text-white/75 hover:bg-white/10'
                  : 'text-slate-600 hover:bg-slate-200/80'
              }`}
              style={active ? { backgroundColor: '#dc2626' } : undefined}
            >
              {language === 'te' ? cat.teluguLabel : cat.label}
            </button>
          );
        })}
      </div>

      {/* Quick Class / Course Selector Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {visiblePresets.map((preset) => {
          const isActive = preset.id === selectedPresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => void loadPresetVideos(preset)}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-red-500 bg-red-600 text-white'
                  : useLightInk
                  ? 'border-white/15 bg-white/6 hover:bg-white/14 text-white'
                  : 'border-slate-200 bg-white/80 hover:bg-white text-slate-800'
              }`}
            >
              {language === 'te' ? preset.teluguTitle : preset.title}
            </button>
          );
        })}
      </div>

      {/* Live Video Grid */}
      {loading && videos.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`rounded-2xl overflow-hidden border animate-pulse ${
                useLightInk ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white/70'
              }`}
            >
              <div className="aspect-video bg-slate-500/20" />
              <div className="p-3 space-y-2">
                <div className="h-3 bg-slate-500/20 rounded w-5/6" />
                <div className="h-2.5 bg-slate-500/20 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 py-4 px-3 rounded-xl border border-current/10 text-xs">
          <span className="opacity-80">
            Live video previews are temporarily unavailable for this class.
          </span>
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(activeQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-red-400 hover:underline inline-flex items-center gap-1"
          >
            <span>Watch on YouTube</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {videos.map((vid) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => setActiveVideo(vid)}
              className={`group rounded-2xl border overflow-hidden text-left transition-transform hover:-translate-y-0.5 flex flex-col ${
                useLightInk
                  ? 'border-white/12 bg-white/6 hover:bg-white/12'
                  : 'border-slate-200/90 bg-white/85 hover:bg-white'
              }`}
            >
              <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
                <img
                  src={vid.thumbnail}
                  alt={vid.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/38 transition-colors flex items-center justify-center">
                  <span className="w-11 h-8 rounded-xl bg-red-600/95 text-white flex items-center justify-center shadow-lg">
                    <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                  </span>
                </div>
                {vid.duration && (
                  <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-slate-950/85 text-white text-[10px] font-mono-tabular font-semibold">
                    {vid.duration}
                  </span>
                )}
              </div>
              <div className="p-3 space-y-1 flex-1">
                <p className="text-xs font-semibold line-clamp-2 leading-snug">{vid.title}</p>
                <p
                  className={`text-[10.5px] truncate ${
                    useLightInk ? 'text-white/65' : 'text-slate-500'
                  }`}
                >
                  {vid.channel}
                  {vid.views ? ` · ${vid.views}` : ''}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {loading && videos.length > 0 && (
        <p className="text-[11px] opacity-75 inline-flex items-center gap-1.5">
          <Loader2 className="w-3 h-3 animate-spin" />
          Updating lessons...
        </p>
      )}

      {/* Inline Homepage Video Player Modal */}
      {activeVideo && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl rounded-2xl border border-slate-700 bg-slate-950 text-white overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold truncate">{activeVideo.title}</p>
                <p className="text-[11px] text-slate-400 truncate">
                  {activeVideo.channel}
                  {activeVideo.duration ? ` · ${activeVideo.duration}` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close video player"
                onClick={() => setActiveVideo(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.id}?autoplay=1&rel=0`}
                title={activeVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="px-4 py-3 bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const title = activeVideo.title;
                    setActiveVideo(null);
                    onOpenTab('study-flow-ai', {
                      query: `Explain this lesson clearly with key formulas & quiz: ${title}`,
                      newTab: true,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-white"
                  style={{ backgroundColor: accentHex }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI Tutor</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const url = activeVideo.url;
                    setActiveVideo(null);
                    onOpenTab('youtube-search', { query: url, newTab: true });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-semibold"
                >
                  Open in YouTube Tab
                </button>
              </div>
              <a
                href={activeVideo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-red-400 hover:underline font-semibold"
              >
                <span>Watch on YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

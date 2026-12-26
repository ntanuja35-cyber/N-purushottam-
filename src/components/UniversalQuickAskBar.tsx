import { useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Loader2,
  Mic,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { askUniversalAIStream, SharedAiSource } from '../services/universalAiService';

interface UniversalQuickAskBarProps {
  language: LanguageCode;
  grade: string;
  teacherName?: string;
  onOpenVoiceTalk: () => void;
}

export function UniversalQuickAskBar({
  language,
  grade,
  teacherName,
  onOpenVoiceTalk,
}: UniversalQuickAskBarProps) {
  const [query, setQuery] = useState('');
  const [webSearch, setWebSearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<{
    question: string;
    reply: string;
    sources: SharedAiSource[];
    streaming?: boolean;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean || loading) return;
    setLoading(true);
    setError(null);
    setQuery('');
    setAnswer({
      question: clean,
      reply: '',
      sources: [],
      streaming: true,
    });

    try {
      const res = await askUniversalAIStream(
        {
          prompt: clean,
          language,
          grade: grade || 'Class 10',
          teacherName: teacherName || 'StudyFlow AI',
          moduleContext: 'Dashboard Smart World Search',
          enableWebSearch: webSearch,
          includeSharedMemory: true,
          saveToSharedMemory: true,
        },
        {
          onChunk: (fullText) => {
            setAnswer({
              question: clean,
              reply: fullText,
              sources: [],
              streaming: true,
            });
          },
        }
      );
      setAnswer({
        question: clean,
        reply: res.reply,
        sources: res.sources || [],
        streaming: false,
      });
    } catch (err) {
      setAnswer(null);
      setQuery(clean);
      setError(err instanceof Error ? err.message : 'Could not fetch answer.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Universal AI Quick Ask"
      className="rounded-2xl border border-indigo-200/70 dark:border-indigo-500/25 bg-white/85 dark:bg-slate-900/75 backdrop-blur-md shadow-sm p-3.5 sm:p-4 space-y-3"
    >
      <form onSubmit={handleSubmit} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-indigo-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask StudyFlow AI anything — instant streaming answers in English or తెలుగు..."
            aria-label="Ask StudyFlow AI anything"
            className="w-full h-11 pl-10 pr-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/70 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setWebSearch((v) => !v)}
            title={webSearch ? 'Live Web Search enabled' : 'Auto Web Search (instant mode for facts)'}
            className={`h-11 px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              webSearch
                ? 'border-indigo-300 dark:border-indigo-500/50 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Web</span>
          </button>

          <button
            type="button"
            onClick={onOpenVoiceTalk}
            title="Open Live AI Voice Assistant"
            aria-label="Open Live AI Voice Assistant"
            className="h-11 px-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 inline-flex items-center gap-1.5 text-xs font-semibold"
          >
            <Mic className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden md:inline">Live AI</span>
          </button>

          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="h-11 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-45 transition-colors"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{loading ? 'Streaming...' : 'Ask AI'}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {answer && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {answer.question}
            </p>
            <button
              type="button"
              onClick={() => setAnswer(null)}
              aria-label="Close answer"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
            {answer.reply || (answer.streaming ? 'Thinking...' : '')}
            {answer.streaming && answer.reply && (
              <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-indigo-500 animate-pulse align-middle rounded-xs" />
            )}
          </p>
          {answer.sources.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {answer.sources.slice(0, 4).map((src, i) => (
                <a
                  key={i}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-medium text-indigo-700 dark:text-indigo-300 hover:underline max-w-[220px] truncate"
                >
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">{src.title || src.uri}</span>
                </a>
              ))}
            </div>
          )}
          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onOpenVoiceTalk}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:underline"
            >
              <span>Continue in Live AI</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

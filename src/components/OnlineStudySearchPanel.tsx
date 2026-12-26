import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  BookOpen,
  Check,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import { AP_CURRICULUM_TIERS, CURRICULUM_ORDER } from '../data/apSyllabus';
import { BOOK_BOARDS, BookBoard } from '../data/apBooksCatalog';
import { ONLINE_STUDY_PORTALS } from '../data/onlineResourcesCatalog';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { CurriculumTierId } from '../types/study';
import { downloadNotePdf } from '../utils/bookPdf';

export type OnlineResourceType =
  | 'all'
  | 'notebooks'
  | 'solutions'
  | 'pdfs'
  | 'textbooks';

interface OnlineSearchSource {
  title: string;
  uri: string;
}

interface OnlineSearchResult {
  query: string;
  summaryText: string;
  sources: OnlineSearchSource[];
  webSearchQueries?: string[];
}

interface OnlineStudySearchPanelProps {
  language: LanguageCode;
  onSaveToNotebook: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

const PRESET_SEARCHES: Array<{
  label: string;
  query: string;
  board: string;
  tierId: CurriculumTierId | 'all';
  resourceType: OnlineResourceType;
}> = [
  {
    label: 'Class 10 AP SCERT Solutions PDF',
    query: 'AP SCERT Class 10 Maths & Physical Science Chapter Solutions PDF',
    board: 'AP SCERT',
    tierId: 'class-10',
    resourceType: 'solutions',
  },
  {
    label: 'NCERT Class 12 Physics Notes & PDF',
    query: 'NCERT Class 12 Physics All Chapters Notes & Textbook PDF',
    board: 'NCERT',
    tierId: 'ncert',
    resourceType: 'pdfs',
  },
  {
    label: 'AP Teachers Class 1–10 Notebooks',
    query: 'AP Teachers Class 1 to 10 Lesson Plans Study Material & Bit Bank PDF',
    board: 'AP SCERT',
    tierId: 'class-8',
    resourceType: 'notebooks',
  },
  {
    label: 'IIT-JEE Complete Formula & Solutions',
    query: 'IIT JEE Main Advanced Physics Chemistry Maths Formula Book & Solutions PDF',
    board: 'IIT-JEE',
    tierId: 'intermediate',
    resourceType: 'solutions',
  },
  {
    label: 'NEET Biology NCERT Highlights PDF',
    query: 'NEET UG NCERT Class 11 & 12 Biology High Yield Notes & Solutions PDF',
    board: 'NEET',
    tierId: 'neet',
    resourceType: 'notebooks',
  },
  {
    label: 'Degree B.Tech / B.Sc / B.Com Notes',
    query: 'APSCHE Degree B.Sc B.Com B.Tech Semester Textbooks and Study Notes PDF',
    board: 'Degree',
    tierId: 'degree',
    resourceType: 'textbooks',
  },
];

export function buildGoogleSearchUrl(
  query: string,
  options?: { pdfOnly?: boolean }
): string {
  const cleaned = query.trim();
  const q = options?.pdfOnly ? `${cleaned} filetype:pdf` : cleaned;
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}

export function OnlineStudySearchPanel({
  language,
  onSaveToNotebook,
}: OnlineStudySearchPanelProps) {
  const st = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;

  const [query, setQuery] = useState<string>('');
  const [resourceType, setResourceType] = useState<OnlineResourceType>('all');
  const [selectedBoard, setSelectedBoard] = useState<'All' | BookBoard>('All');
  const [selectedTier, setSelectedTier] = useState<CurriculumTierId | 'all'>('all');
  const [outputLang, setOutputLang] = useState<LanguageCode>(language);
  const [portalBoardFilter, setPortalBoardFilter] = useState<'All' | BookBoard>('All');

  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [result, setResult] = useState<OnlineSearchResult | null>(null);
  const [savedFlag, setSavedFlag] = useState<boolean>(false);

  const runOnlineSearch = async (override?: {
    query?: string;
    board?: 'All' | BookBoard;
    tierId?: CurriculumTierId | 'all';
    resourceType?: OnlineResourceType;
  }) => {
    const activeQuery = (override?.query ?? query).trim();
    if (activeQuery.length < 2) {
      setSearchError(
        'Enter a textbook name, class, subject, chapter, or solutions topic to search Google.'
      );
      return;
    }

    const activeBoard = override?.board ?? selectedBoard;
    const activeTier = override?.tierId ?? selectedTier;
    const activeType = override?.resourceType ?? resourceType;

    setIsSearching(true);
    setSearchError(null);
    setSavedFlag(false);

    try {
      const resp = await fetch('/api/search-online-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: activeQuery,
          board: activeBoard === 'All' ? 'All Boards (NCERT / AP SCERT / Competitive)' : activeBoard,
          tierId: activeTier === 'all' ? undefined : activeTier,
          resourceType: activeType,
          targetLanguage: outputLang,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Online search failed (${resp.status}).`
        );
      }

      setResult({
        query: String(data.query || activeQuery),
        summaryText: String(data.summaryText || ''),
        sources: Array.isArray(data.sources) ? data.sources : [],
        webSearchQueries: Array.isArray(data.webSearchQueries)
          ? data.webSearchQueries
          : [],
      });
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : 'Unable to fetch online Google Search results.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runOnlineSearch();
  };

  const handleSaveResultToNotebook = () => {
    if (!result) return;
    const sourceLinksText =
      result.sources.length > 0
        ? [
            '',
            'Verified Online Links & PDFs (Google Search):',
            ...result.sources.map((s) => `• ${s.title}: ${s.uri}`),
          ].join('\n')
        : '';

    const subjectGuess =
      selectedTier !== 'all'
        ? AP_CURRICULUM_TIERS[selectedTier]?.subjects[0] || st.tierNames[selectedTier]
        : selectedBoard !== 'All'
        ? selectedBoard
        : 'Online Study Guide';

    onSaveToNotebook({
      title: `Online Search · ${result.query}`,
      subject: subjectGuess,
      cues: [
        `Query: ${result.query}`,
        `Board: ${selectedBoard}`,
        `Type: ${resourceType.toUpperCase()}`,
        `Google Search PDFs: ${buildGoogleSearchUrl(result.query, { pdfOnly: true })}`,
      ].join('\n'),
      body: `${result.summaryText}${sourceLinksText}`,
      summary: `Google Search-grounded textbook notes, solutions, and online links for "${result.query}".`,
    });
    setSavedFlag(true);
  };

  const filteredPortals = useMemo(() => {
    if (portalBoardFilter === 'All') return ONLINE_STUDY_PORTALS;
    return ONLINE_STUDY_PORTALS.filter(
      (p) => p.board === portalBoardFilter || p.board === 'All'
    );
  }, [portalBoardFilter]);

  const effectiveGoogleQuery =
    query.trim() ||
    `${selectedBoard === 'All' ? 'NCERT AP SCERT' : selectedBoard} ${
      selectedTier !== 'all' ? st.tierNames[selectedTier] : ''
    } textbooks solutions notes`;

  return (
    <div className="space-y-6">
      {/* Google Search Powered Live Finder Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-sky-400">
              <Globe className="w-3.5 h-3.5" />
              <span>Google Search Online Hub</span>
            </div>
            <h2 className="text-lg sm:text-xl font-display font-medium text-slate-900 dark:text-slate-100 mt-1">
              Search Google for Notebooks, Solutions, PDFs & Textbooks
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Uses live Google Search grounding to gather textbook chapters, step-by-step solutions, notes, and direct PDF/official web links — ready to save to your Study Notebooks or download as PDF.
            </p>
          </div>
        </div>

        {/* Resource Type Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All (Books, Notes & Solutions)' },
              { id: 'notebooks', label: 'Notebooks & Chapter Notes' },
              { id: 'solutions', label: 'Textbook Solutions & Answers' },
              { id: 'pdfs', label: 'Downloadable PDFs' },
              { id: 'textbooks', label: 'Textbooks & Syllabus' },
            ] as const
          ).map((item) => {
            const active = resourceType === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setResourceType(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Class 10 Maths Triangles Solutions PDF, NCERT Biology Notes..."
                aria-label="Search Google for textbooks, notebooks, solutions, and PDFs"
                className="w-full h-10 pl-9 pr-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
              />
            </div>

            <select
              value={selectedBoard}
              onChange={(e) => setSelectedBoard(e.target.value as 'All' | BookBoard)}
              aria-label="Filter Board"
              className="lg:col-span-2 h-10 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              {BOOK_BOARDS.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? 'All Boards' : b}
                </option>
              ))}
            </select>

            <select
              value={selectedTier}
              onChange={(e) =>
                setSelectedTier(e.target.value as CurriculumTierId | 'all')
              }
              aria-label="Filter Class or Course"
              className="lg:col-span-2 h-10 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              <option value="all">All Classes & Courses</option>
              {CURRICULUM_ORDER.map((id) => (
                <option key={id} value={id}>
                  {st.tierNames[id]}
                </option>
              ))}
            </select>

            <select
              value={outputLang}
              onChange={(e) => setOutputLang(e.target.value as LanguageCode)}
              aria-label="Result Language"
              className="lg:col-span-1 h-10 px-2 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isSearching}
              className="lg:col-span-2 h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              {isSearching ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Google Search</span>
                </>
              )}
            </button>
          </div>

          {/* Quick Preset Searches & Direct Google Web/PDF Links */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                Quick Search:
              </span>
              {PRESET_SEARCHES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setQuery(preset.query);
                    setSelectedBoard(preset.board as 'All' | BookBoard);
                    setSelectedTier(preset.tierId);
                    setResourceType(preset.resourceType);
                    runOnlineSearch({
                      query: preset.query,
                      board: preset.board as 'All' | BookBoard,
                      tierId: preset.tierId,
                      resourceType: preset.resourceType,
                    });
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-sky-950/50 hover:text-blue-700 dark:hover:text-sky-300 transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={buildGoogleSearchUrl(effectiveGoogleQuery)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <ExternalLink className="w-3 h-3 text-blue-700 dark:text-sky-400" />
                <span>Open on Google.com</span>
              </a>
              <a
                href={buildGoogleSearchUrl(effectiveGoogleQuery, { pdfOnly: true })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <FileText className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                <span>Google PDFs Only</span>
              </a>
            </div>
          </div>
        </form>

        {searchError && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}

        {/* Live Search Result Output */}
        {result && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  Live Google Search Result
                </p>
                <h3 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-100">
                  {result.query}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadNotePdf({
                      title: `Online Search - ${result.query}`,
                      subject:
                        selectedBoard === 'All' ? 'Study Notes & Solutions' : selectedBoard,
                      metaLabel: `Google Search Online · ${resourceType}`,
                      cues:
                        result.sources.length > 0
                          ? result.sources.map((s) => `${s.title} (${s.uri})`).join('\n')
                          : `Query: ${result.query}`,
                      body: result.summaryText,
                      summary: `Generated via live Google Search for ${result.query}.`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveResultToNotebook}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
                >
                  {savedFlag ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Saved to Notebook</span>
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      <span>Save to My Notebooks</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
              {result.summaryText}
            </div>

            {result.sources.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Verified Online Links, PDFs & Solutions Found on Google ({result.sources.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {result.sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-sky-500 transition-colors flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-blue-700 dark:text-sky-400 line-clamp-1">
                          {src.title}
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
      </section>

      {/* Official Online Portals Directory for All Textbooks, Solutions & Notes */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-100">
              Official Online Textbooks, Solutions & Notes Portals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Direct government & university repositories for NCERT, AP SCERT, AP Teachers (1–10), BIEAP Inter, IIT-JEE, NEET, Degree & UPSC.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {BOOK_BOARDS.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setPortalBoardFilter(b)}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  portalBoardFilter === b
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {b === 'All' ? 'All Portals' : b}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPortals.map((portal) => (
            <article
              key={portal.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-sky-400">
                  {portal.board} · {portal.resourceTypes.join(' · ')}
                </p>
                <h3 className="text-sm font-display font-medium text-slate-900 dark:text-slate-100">
                  {portal.name}
                </h3>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {portal.scope}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {portal.description}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Open Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>

                <a
                  href={buildGoogleSearchUrl(`${portal.name} PDF solutions notes`, {
                    pdfOnly: true,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Search className="w-3 h-3" />
                  <span>PDFs</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

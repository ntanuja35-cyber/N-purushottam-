import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkPlus,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Loader2,
  Play,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { APBookSpec } from '../data/apBooksCatalog';
import { LanguageCode } from '../i18n/types';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  AiChapterEnrichment,
  buildChapterStudyGuide,
  downloadBookPdf,
} from '../utils/bookPdf';

interface BookPdfModalProps {
  book: APBookSpec;
  tierLabel: string;
  language: LanguageCode;
  onWatchVideoLesson: (chapterIndex: number) => void;
  onSaveChapterAsNote?: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
  onClose: () => void;
}

export function BookPdfModal({
  book,
  tierLabel,
  language,
  onWatchVideoLesson,
  onSaveChapterAsNote,
  onClose,
}: BookPdfModalProps) {
  const { pageBookmarks, togglePageBookmark } = useFirebase();

  // page 0 = Cover & Table of Contents; pages 1..chapters.length = Chapter pages
  const [pageIdx, setPageIdx] = useState<number>(0);
  const [aiEnrichments, setAiEnrichments] = useState<Record<number, AiChapterEnrichment>>({});
  const [isEnriching, setIsEnriching] = useState<boolean>(false);
  const [enrichError, setEnrichError] = useState<string | null>(null);
  const [savedChapterIdx, setSavedChapterIdx] = useState<Record<number, boolean>>({});
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [bookmarkNote, setBookmarkNote] = useState<string>('');

  useEffect(() => {
    setPageIdx(0);
    setAiEnrichments({});
    setEnrichError(null);
    setSavedChapterIdx({});
    stopNaturalVoice();
    setIsSpeaking(false);
  }, [book.id]);

  useEffect(() => {
    stopNaturalVoice();
    setIsSpeaking(false);
  }, [pageIdx]);

  useEffect(() => {
    return () => {
      stopNaturalVoice();
    };
  }, []);

  const totalPages = 1 + book.chapters.length;
  const activeChapterIdx = pageIdx > 0 ? pageIdx - 1 : 0;
  const activeChapterTitle = book.chapters[activeChapterIdx] || book.title;
  const activeGuide = buildChapterStudyGuide(book, activeChapterTitle, activeChapterIdx);
  const activeEnrichment = aiEnrichments[activeChapterIdx];
  const currentPageNumber = pageIdx + 1;
  const bookBookmarks = pageBookmarks.filter((b) => b.bookId === book.id);
  const isCurrentBookmarked = bookBookmarks.some((b) => b.pageNumber === currentPageNumber);

  const handleToggleAudioLesson = () => {
    if (isSpeaking) {
      stopNaturalVoice();
      setIsSpeaking(false);
      return;
    }

    const spokenText =
      pageIdx === 0
        ? `${book.title}. ${book.board} ${tierLabel}. Chapters included: ${book.chapters.slice(0, 8).join(', ')}.`
        : [
            `Chapter ${activeGuide.chapterNumber}: ${activeGuide.chapterTitle}.`,
            `Learning Objectives: ${activeGuide.learningObjectives.join('. ')}.`,
            `Core Concepts: ${activeGuide.coreConcepts.join('. ')}.`,
            `Key Rules: ${activeGuide.keyFormulasOrRules.join('. ')}.`,
            activeEnrichment?.summary ? `Expanded explanation: ${activeEnrichment.summary}` : '',
          ]
            .filter(Boolean)
            .join(' ');

    const speed = speechRate <= 0.9 ? 'slow' : speechRate >= 1.12 ? 'fast' : 'normal';
    void speakClearVoice(spokenText, {
      language,
      speed,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleEnrichCurrentChapter = async () => {
    if (pageIdx === 0) {
      setPageIdx(1);
    }
    const targetChapIdx = pageIdx === 0 ? 0 : activeChapterIdx;
    const targetChapName = book.chapters[targetChapIdx] || book.title;

    setIsEnriching(true);
    setEnrichError(null);

    try {
      const resp = await fetch('/api/explain-book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: book.tierId,
          bookTitle: book.title,
          nativeTitle: book.nativeTitle,
          chapters: book.chapters,
          question: `Write complete textbook chapter notes, worked explanation, and exam tips for Chapter ${targetChapIdx + 1}: "${targetChapName}".`,
          targetLanguage: language,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Unable to enrich chapter notes (${resp.status}).`
        );
      }

      setAiEnrichments((prev) => ({
        ...prev,
        [targetChapIdx]: {
          headline: typeof data.headline === 'string' ? data.headline : targetChapName,
          summary: typeof data.summary === 'string' ? data.summary : '',
          keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints : [],
          examTip: typeof data.examTip === 'string' ? data.examTip : '',
        },
      }));
    } catch (err) {
      setEnrichError(
        err instanceof Error ? err.message : 'Failed to generate deep chapter notes.'
      );
    } finally {
      setIsEnriching(false);
    }
  };

  const handleSaveCurrentToNotes = () => {
    if (!onSaveChapterAsNote) return;
    const guide = activeGuide;
    const extra = activeEnrichment;
    const bodyLines = [
      `Textbook: ${book.title} (${book.board} · ${tierLabel})`,
      `Chapter ${guide.chapterNumber}: ${guide.chapterTitle}`,
      '',
      'Learning Objectives:',
      ...guide.learningObjectives.map((o) => `• ${o}`),
      '',
      'Core Concepts:',
      ...guide.coreConcepts.map((c) => `• ${c}`),
      '',
      'Key Rules & Formulas:',
      ...guide.keyFormulasOrRules.map((f) => `• ${f}`),
    ];

    if (extra?.summary) {
      bodyLines.push('', 'AI Tutor Chapter Deep-Dive:', extra.summary);
      if (extra.keyPoints?.length) {
        bodyLines.push(...extra.keyPoints.map((pt) => `• ${pt}`));
      }
    }

    onSaveChapterAsNote({
      title: `${book.board} · ${guide.chapterTitle}`,
      subject: book.subjectTag || book.bookLanguage || tierLabel,
      cues: guide.practiceQuestions.join('\n'),
      body: bodyLines.join('\n'),
      summary: extra?.examTip || `Complete chapter guide from ${book.title}.`,
    });
    setSavedChapterIdx((prev) => ({ ...prev, [activeChapterIdx]: true }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${book.title} PDF Reader`}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top PDF Reader Toolbar */}
        <header className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-700 dark:bg-sky-600 text-white flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-blue-700 dark:text-sky-400 truncate">
                {book.board} · {tierLabel} · Digital PDF Edition
              </p>
              <h2 className="text-sm sm:text-base font-display font-medium text-slate-900 dark:text-slate-100 truncate">
                {book.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                onClick={handleToggleAudioLesson}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSpeaking
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {isSpeaking ? <Square className="w-3.5 h-3.5 fill-current" /> : <Headphones className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />}
                <span>{isSpeaking ? 'Stop Audio' : 'Audio Lesson'}</span>
              </button>
              <select
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                aria-label="Audio lesson speed"
                className="h-7 px-1.5 text-[11px] font-mono-tabular bg-slate-50 dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <option value={0.85}>0.85x</option>
                <option value={1}>1.0x</option>
                <option value={1.25}>1.25x</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => onWatchVideoLesson(activeChapterIdx)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Animated Video Lesson</span>
            </button>

            <button
              type="button"
              disabled={isEnriching}
              onClick={handleEnrichCurrentChapter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              {isEnriching ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700 dark:text-sky-400" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
              )}
              <span>{isEnriching ? 'Generating Chapter...' : 'Expand Chapter with AI'}</span>
            </button>

            <a
              href={`https://www.google.com/search?q=${encodeURIComponent(
                `${book.title} textbook solutions filetype:pdf`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
              <span>Google PDFs</span>
            </a>

            <button
              type="button"
              onClick={() => downloadBookPdf(book, tierLabel, aiEnrichments)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close PDF Reader"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Split Layout: Left Chapter Outline + Right A4 Document View */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left 4 cols: Book Pages / Chapter Navigation + Page Bookmarks */}
          <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 overflow-y-auto p-3 sm:p-4 space-y-2 max-h-48 lg:max-h-none">
            {bookBookmarks.length > 0 && (
              <div className="mb-3 p-2.5 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <Bookmark className="w-3 h-3 fill-current" />
                  <span>Bookmarked Pages ({bookBookmarks.length})</span>
                </p>
                <div className="space-y-1">
                  {bookBookmarks.map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => setPageIdx(Math.max(0, Math.min(totalPages - 1, bm.pageNumber - 1)))}
                      className="w-full text-start px-2 py-1 rounded text-[11px] text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 flex items-center justify-between gap-2"
                    >
                      <span className="truncate">{bm.chapterTitle}</span>
                      <span className="font-mono-tabular shrink-0">P. {bm.pageNumber}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 px-2 pb-1">
              Textbook Pages ({totalPages})
            </p>

            <button
              type="button"
              onClick={() => setPageIdx(0)}
              className={`w-full text-start px-3 py-2.5 rounded-lg text-xs transition-colors flex items-center justify-between gap-2 ${
                pageIdx === 0
                  ? 'bg-blue-700 dark:bg-sky-600 text-white font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <span className="truncate">Cover & Syllabus Index</span>
              <span className="font-mono-tabular text-[11px] opacity-80 shrink-0">P. 1</span>
            </button>

            {book.chapters.map((chap, idx) => {
              const targetPage = idx + 1;
              const isActive = pageIdx === targetPage;
              const hasAi = Boolean(aiEnrichments[idx]);
              const hasBm = bookBookmarks.some((b) => b.pageNumber === targetPage + 1);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPageIdx(targetPage)}
                  className={`w-full text-start px-3 py-2.5 rounded-lg text-xs transition-colors flex items-start justify-between gap-2 ${
                    isActive
                      ? 'bg-blue-700 dark:bg-sky-600 text-white font-medium'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="line-clamp-2 leading-snug">
                    {String(idx + 1).padStart(2, '0')}. {chap}
                  </span>
                  <span className="font-mono-tabular text-[11px] opacity-80 shrink-0 mt-0.5 inline-flex items-center gap-1">
                    {hasBm && <Bookmark className="w-3 h-3 fill-current text-amber-400" />}
                    <span>{hasAi ? 'AI · ' : ''}P. {targetPage + 1}</span>
                  </span>
                </button>
              );
            })}
          </aside>

          {/* Right 8 cols: Simulated A4 PDF Page Stage */}
          <main className="lg:col-span-8 bg-slate-200/70 dark:bg-slate-950 overflow-y-auto p-4 sm:p-8 flex flex-col items-center">
            {enrichError && (
              <div
                role="alert"
                className="w-full max-w-2xl mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{enrichError}</span>
              </div>
            )}

            {/* Physical Book Page Paper */}
            <article className="w-full max-w-2xl bg-white text-slate-900 rounded-md shadow-lg border border-slate-300 overflow-hidden">
              {pageIdx === 0 ? (
                <div className="flex flex-col min-h-[620px] justify-between">
                  <div>
                    <div className="bg-blue-800 text-white px-7 py-8 sm:px-10 sm:py-10">
                      <p className="text-xs font-mono-tabular uppercase tracking-wider text-blue-200">
                        {book.board} · Official Digital Textbook PDF
                      </p>
                      <h3 className="text-2xl sm:text-3xl font-display font-medium mt-2 leading-tight text-balance">
                        {book.title}
                      </h3>
                      <p className="text-sm text-blue-100 mt-2">{book.nativeTitle}</p>
                    </div>

                    <div className="p-7 sm:p-10 space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 pb-5 border-b border-slate-200">
                        <div>
                          <span className="font-semibold text-slate-900 block">Course / Class Level</span>
                          <span>{tierLabel}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900 block">Subject & Mediums</span>
                          <span>
                            {book.subjectTag || book.bookLanguage} · {book.mediums.join(', ')}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-sm font-semibold uppercase tracking-wide text-blue-800">
                          Table of Contents ({book.chapters.length} Chapters)
                        </h4>
                        <ol className="divide-y divide-slate-100">
                          {book.chapters.map((chap, idx) => (
                            <li key={idx}>
                              <button
                                type="button"
                                onClick={() => setPageIdx(idx + 1)}
                                className="w-full py-2.5 flex items-center justify-between gap-4 text-start text-sm text-slate-800 hover:text-blue-700 transition-colors"
                              >
                                <span>
                                  <span className="font-mono-tabular text-slate-400 mr-2">
                                    {String(idx + 1).padStart(2, '0')}.
                                  </span>
                                  {chap}
                                </span>
                                <span className="font-mono-tabular text-xs text-slate-400 shrink-0">
                                  Page {idx + 2}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  </div>

                  <div className="px-7 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-mono-tabular">
                    <span>StudyFlow Digital Textbook Archive</span>
                    <span>Page 1 of {totalPages}</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col min-h-[620px] justify-between">
                  <div className="p-7 sm:p-10 space-y-6">
                    <div className="pb-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono-tabular font-semibold uppercase tracking-wide text-blue-700">
                          {book.board} · Chapter {activeGuide.chapterNumber} of {book.chapters.length}
                        </p>
                        <h3 className="text-xl sm:text-2xl font-display font-medium text-slate-900 mt-1">
                          {activeGuide.chapterTitle}
                        </h3>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <input
                          type="text"
                          value={bookmarkNote}
                          onChange={(e) => setBookmarkNote(e.target.value)}
                          placeholder="Bookmark note (opt)"
                          className="h-8 w-36 px-2 text-xs rounded-lg border border-slate-200 text-slate-700"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await togglePageBookmark({
                              bookId: book.id,
                              bookTitle: book.title,
                              pageNumber: currentPageNumber,
                              chapterTitle: activeGuide.chapterTitle,
                              note: bookmarkNote.trim() || undefined,
                            });
                            setBookmarkNote('');
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors shrink-0 whitespace-nowrap ${
                            isCurrentBookmarked
                              ? 'bg-amber-100 border-amber-300 text-amber-900'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isCurrentBookmarked ? 'fill-amber-600 text-amber-600' : 'text-slate-500'}`} />
                          <span>{isCurrentBookmarked ? 'Bookmarked' : 'Bookmark Page'}</span>
                        </button>

                        {onSaveChapterAsNote && (
                          <button
                            type="button"
                            onClick={handleSaveCurrentToNotes}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shrink-0 whitespace-nowrap"
                          >
                            {savedChapterIdx[activeChapterIdx] ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Saved to Notes</span>
                              </>
                            ) : (
                              <>
                                <BookmarkPlus className="w-3.5 h-3.5 text-blue-700" />
                                <span>Save to Notes</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <section className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        1. Learning Objectives
                      </h4>
                      <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                        {activeGuide.learningObjectives.map((obj, idx) => (
                          <li key={idx}>{obj}</li>
                        ))}
                      </ul>
                    </section>

                    <section className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        2. Core Chapter Concepts
                      </h4>
                      <div className="space-y-2">
                        {activeGuide.coreConcepts.map((c, idx) => (
                          <p key={idx} className="text-sm leading-relaxed text-slate-800">
                            {c}
                          </p>
                        ))}
                      </div>
                    </section>

                    <section className="space-y-2 p-4 rounded-lg bg-slate-50 border border-slate-200">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-blue-800">
                        3. Key Rules, Formulas & Exam Highlights
                      </h4>
                      <ul className="space-y-1.5 text-sm text-slate-800 list-disc pl-5">
                        {activeGuide.keyFormulasOrRules.map((rule, idx) => (
                          <li key={idx}>{rule}</li>
                        ))}
                      </ul>
                    </section>

                    {activeEnrichment && (
                      <section className="space-y-3 p-4 rounded-lg bg-blue-50/70 border border-blue-200">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-blue-800">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>4. Expanded AI Textbook Lesson</span>
                        </div>
                        {activeEnrichment.headline && (
                          <h5 className="text-sm font-semibold text-slate-900">
                            {activeEnrichment.headline}
                          </h5>
                        )}
                        {activeEnrichment.summary && (
                          <p className="text-sm text-slate-800 leading-relaxed">
                            {activeEnrichment.summary}
                          </p>
                        )}
                        {activeEnrichment.keyPoints && activeEnrichment.keyPoints.length > 0 && (
                          <ul className="space-y-1.5 text-sm text-slate-800 list-disc pl-5">
                            {activeEnrichment.keyPoints.map((pt, idx) => (
                              <li key={idx}>{pt}</li>
                            ))}
                          </ul>
                        )}
                        {activeEnrichment.examTip && (
                          <p className="text-xs font-medium text-emerald-800 pt-1">
                            Exam Tip: {activeEnrichment.examTip}
                          </p>
                        )}
                      </section>
                    )}

                    <section className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {activeEnrichment ? '5.' : '4.'} Textbook Exercises & Practice Questions
                      </h4>
                      <ol className="space-y-2 text-sm text-slate-800">
                        {activeGuide.practiceQuestions.map((q, idx) => (
                          <li key={idx} className="leading-relaxed">
                            {q}
                          </li>
                        ))}
                      </ol>
                    </section>
                  </div>

                  <div className="px-7 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 font-mono-tabular">
                    <span>{book.board} · {book.subjectTag || book.bookLanguage}</span>
                    <span>
                      Page {pageIdx + 1} of {totalPages}
                    </span>
                  </div>
                </div>
              )}
            </article>
          </main>
        </div>

        {/* Bottom Page Navigation Bar */}
        <footer className="px-4 sm:px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={pageIdx === 0}
            onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous Page</span>
          </button>

          <span className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
            Page {pageIdx + 1} of {totalPages}
          </span>

          <button
            type="button"
            disabled={pageIdx >= totalPages - 1}
            onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white disabled:opacity-40 transition-colors"
          >
            <span>Next Page</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </footer>
      </div>
    </div>
  );
}

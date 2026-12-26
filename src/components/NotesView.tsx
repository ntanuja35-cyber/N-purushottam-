import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookmarkPlus,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Library,
  Loader2,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AP_CURRICULUM_TIERS, CURRICULUM_ORDER } from '../data/apSyllabus';
import { formatLocalDate } from '../services/timeService';
import {
  AP_BOOK_LANGUAGES,
  APBookLanguage,
  APBookSpec,
  BOOK_BOARDS,
  BookBoard,
  getAllBooks,
} from '../data/apBooksCatalog';
import { getOfficialBoardUrl } from '../data/onlineResourcesCatalog';
import {
  CuratedSyllabusNote,
  getCuratedNotesForCollection,
  getCuratedNotesForTier,
  NoteCollectionFilter,
} from '../data/syllabusNotesCatalog';
import { interpolate } from '../i18n';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import {
  BOOKS_UI_TRANSLATIONS,
  NOTES_LIB_TRANSLATIONS,
  SYLLABUS_TRANSLATIONS,
} from '../i18n/syllabusLocales';
import { LanguageCode, TranslationStrings } from '../i18n/types';
import { CurriculumTierId, StudyNote } from '../types/study';
import { buildChapterStudyGuide, downloadBookPdf, downloadNotePdf } from '../utils/bookPdf';
import { BookPdfModal } from './BookPdfModal';
import { LessonAvatarTutor } from './LessonAvatarTutor';
import { buildGoogleSearchUrl, OnlineStudySearchPanel } from './OnlineStudySearchPanel';

interface NotesViewProps {
  t: TranslationStrings;
  locale: string;
  language: LanguageCode;
  notes: StudyNote[];
  subjects: string[];
  onCreateNote: (subject: string) => string;
  onUpdateNote: (noteId: string, patch: Partial<StudyNote>) => void;
  onDeleteNote: (noteId: string) => void;
  initialSelectedNoteId?: string | null;
  onSaveCourseNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => string;
}

const EXTRA_NOTES_LANGUAGES = [
  { code: 'ur', label: 'اردو · Urdu' },
  { code: 'sa', label: 'संस्कृतम् · Sanskrit' },
  { code: 'or', label: 'ଓଡ଼ିଆ · Odia' },
] as const;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function NotesView({
  t,
  locale,
  language,
  notes,
  subjects,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  initialSelectedNoteId,
  onSaveCourseNote,
}: NotesViewProps) {
  const nt = NOTES_LIB_TRANSLATIONS[language] || NOTES_LIB_TRANSLATIONS.en;
  const st = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;
  const bt = BOOKS_UI_TRANSLATIONS[language] || BOOKS_UI_TRANSLATIONS.en;

  const [viewMode, setViewMode] = useState<'personal' | 'textbooks' | 'library' | 'online'>('personal');
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(
    initialSelectedNoteId || notes[0]?.id || null
  );

  useEffect(() => {
    if (initialSelectedNoteId) {
      setSelectedNoteId(initialSelectedNoteId);
    }
  }, [initialSelectedNoteId]);

  const [subjectFilter, setSubjectFilter] = useState<string>('__ALL__');
  const [searchQuery, setSearchQuery] = useState('');

  // All Textbooks & PDFs Explorer inside Study Notebooks
  const [bookBoardFilter, setBookBoardFilter] = useState<'All' | BookBoard>('All');
  const [bookTierFilter, setBookTierFilter] = useState<CurriculumTierId | 'all'>('all');
  const [bookLangFilter, setBookLangFilter] = useState<APBookLanguage>('All');
  const [bookSearchQuery, setBookSearchQuery] = useState<string>('');
  const [pdfReaderBook, setPdfReaderBook] = useState<APBookSpec | null>(null);
  const [videoTutorBook, setVideoTutorBook] = useState<APBookSpec | null>(null);
  const [videoTutorChapterIdx, setVideoTutorChapterIdx] = useState<number>(0);

  // Course Notes Library filters
  const [noteCollection, setNoteCollection] = useState<NoteCollectionFilter>('all');
  const [courseTierFilter, setCourseTierFilter] = useState<CurriculumTierId | 'all'>('all');
  const [courseSubjectFilter, setCourseSubjectFilter] = useState<string>('__ALL__');
  const [courseSearchQuery, setCourseSearchQuery] = useState<string>('');
  const [selectedCourseNoteId, setSelectedCourseNoteId] = useState<string>(
    getCuratedNotesForTier('all')[0]?.id || ''
  );

  // Custom AI Chapter Notes generator state
  const [aiTierId, setAiTierId] = useState<CurriculumTierId>('class-10');
  const [aiSubject, setAiSubject] = useState<string>(
    AP_CURRICULUM_TIERS['class-10'].subjects[0] || 'Mathematics'
  );
  const [aiTopic, setAiTopic] = useState<string>('');
  const [aiOutputLang, setAiOutputLang] = useState<string>(language);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  useEffect(() => {
    setAiOutputLang(language);
  }, [language]);

  const allTextbooks = useMemo(() => getAllBooks(), []);

  const filteredTextbooks = useMemo(() => {
    const q = bookSearchQuery.trim().toLowerCase();
    return allTextbooks.filter((book) => {
      const matchesBoard = bookBoardFilter === 'All' || book.board === bookBoardFilter;
      const matchesTier = bookTierFilter === 'all' || book.tierId === bookTierFilter;
      const matchesLang =
        bookLangFilter === 'All' ||
        book.bookLanguage === bookLangFilter ||
        book.bookLanguage === 'Multi-Medium' ||
        book.mediums.some((m) => m.toLowerCase().includes(bookLangFilter.toLowerCase()));
      const matchesSearch =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.nativeTitle.toLowerCase().includes(q) ||
        book.board.toLowerCase().includes(q) ||
        (book.subjectTag || '').toLowerCase().includes(q) ||
        book.chapters.some((c) => c.toLowerCase().includes(q));
      return matchesBoard && matchesTier && matchesLang && matchesSearch;
    });
  }, [allTextbooks, bookBoardFilter, bookTierFilter, bookLangFilter, bookSearchQuery]);

  const handleSaveBookToNotebook = (book: APBookSpec) => {
    const firstGuide = buildChapterStudyGuide(book, book.chapters[0] || book.title, 0);
    const bodyLines = [
      `Board & Level: ${book.board} · ${st.tierNames[book.tierId]}`,
      `Native Title: ${book.nativeTitle}`,
      `Mediums: ${book.mediums.join(', ')}`,
      '',
      `Complete Chapter Syllabus (${book.chapters.length} Units):`,
      ...book.chapters.map((ch, idx) => `${String(idx + 1).padStart(2, '0')}. ${ch}`),
      '',
      `Chapter 1 Core Study Guide (${firstGuide.chapterTitle}):`,
      ...firstGuide.coreConcepts.map((c) => `• ${c}`),
      '',
      'Key Rules & Exam Focus:',
      ...firstGuide.keyFormulasOrRules.map((f) => `• ${f}`),
      '',
      `Online Portal: ${getOfficialBoardUrl(book.board).url}`,
      `Google PDFs & Solutions: ${buildGoogleSearchUrl(`${book.title} textbook solutions`, {
        pdfOnly: true,
      })}`,
    ];

    const newId = onSaveCourseNote({
      title: `${book.board} · ${book.title}`,
      subject: book.subjectTag || book.bookLanguage || st.tierNames[book.tierId],
      cues: [
        ...book.chapters.slice(0, 5).map((c, idx) => `${idx + 1}. ${c}`),
        ...firstGuide.practiceQuestions.slice(0, 2),
      ].join('\n'),
      body: bodyLines.join('\n'),
      summary: `Full textbook syllabus, Chapter 1 study guide, and online PDF/solution links for ${book.title}.`,
    });
    setSelectedNoteId(newId);
    setViewMode('personal');
  };

  const visibleTierPills = useMemo(() => {
    if (noteCollection === 'ap-teachers') {
      return CURRICULUM_ORDER.filter((id) => id.startsWith('class-'));
    }
    if (noteCollection === 'ncert') {
      return CURRICULUM_ORDER.filter((id) => id.startsWith('class-') || id === 'ncert');
    }
    if (noteCollection === 'competitive') {
      return CURRICULUM_ORDER.filter(
        (id) => id === 'intermediate' || id === 'neet' || id === 'degree' || id === 'upsc'
      );
    }
    return CURRICULUM_ORDER;
  }, [noteCollection]);

  const handleSelectCollection = (nextCol: NoteCollectionFilter) => {
    setNoteCollection(nextCol);
    setCourseSubjectFilter('__ALL__');
    if (
      nextCol === 'ap-teachers' &&
      courseTierFilter !== 'all' &&
      !courseTierFilter.startsWith('class-')
    ) {
      setCourseTierFilter('all');
    } else if (
      nextCol === 'ncert' &&
      courseTierFilter !== 'all' &&
      !courseTierFilter.startsWith('class-') &&
      courseTierFilter !== 'ncert'
    ) {
      setCourseTierFilter('all');
    } else if (
      nextCol === 'competitive' &&
      courseTierFilter !== 'all' &&
      !['intermediate', 'neet', 'degree', 'upsc'].includes(courseTierFilter)
    ) {
      setCourseTierFilter('all');
    }
  };

  const handleSelectCourseTier = (nextTier: CurriculumTierId | 'all') => {
    setCourseTierFilter(nextTier);
    setCourseSubjectFilter('__ALL__');
    if (nextTier !== 'all') {
      setAiTierId(nextTier);
      const firstSub = AP_CURRICULUM_TIERS[nextTier].subjects[0];
      if (firstSub) setAiSubject(firstSub);
    }
  };

  const handleAiTierChange = (nextTier: CurriculumTierId) => {
    setAiTierId(nextTier);
    const tierSubjects = AP_CURRICULUM_TIERS[nextTier].subjects;
    if (!tierSubjects.includes(aiSubject)) {
      setAiSubject(tierSubjects[0] || 'All Subjects');
    }
  };

  const formatEditedTime = (ts: number): string => {
    const diffMin = Math.floor((Date.now() - ts) / 60000);
    if (diffMin < 1) return t.notes.justNow;
    if (diffMin < 60) return interpolate(t.notes.minutesAgo, { m: diffMin });
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return interpolate(t.notes.hoursAgo, { h: diffHr });
    return formatLocalDate(ts, { locale, month: 'short', day: 'numeric' });
  };

  const filteredNotes = notes.filter((n) => {
    const matchesSub = subjectFilter === '__ALL__' || n.subject === subjectFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.body.toLowerCase().includes(q) ||
      n.cues.toLowerCase().includes(q);
    return matchesSub && matchesSearch;
  });

  const activeNote =
    notes.find((n) => n.id === selectedNoteId) || filteredNotes[0] || notes[0] || null;

  const personalSubjectOptions = useMemo(() => {
    const set = new Set(subjects);
    if (activeNote?.subject) {
      set.add(activeNote.subject);
    }
    return Array.from(set);
  }, [subjects, activeNote?.subject]);

  const tierCuratedNotes = useMemo(
    () => getCuratedNotesForCollection(noteCollection, courseTierFilter),
    [noteCollection, courseTierFilter]
  );

  const courseSubjectOptions = useMemo(() => {
    const set = new Set<string>();
    tierCuratedNotes.forEach((n) => set.add(n.subject));
    return Array.from(set);
  }, [tierCuratedNotes]);

  const filteredCourseNotes = useMemo(() => {
    const q = courseSearchQuery.trim().toLowerCase();
    return tierCuratedNotes.filter((n) => {
      const matchesSub =
        courseSubjectFilter === '__ALL__' || n.subject === courseSubjectFilter;
      const matchesSearch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        (n.noteSource || '').toLowerCase().includes(q) ||
        n.cues.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q);
      return matchesSub && matchesSearch;
    });
  }, [tierCuratedNotes, courseSubjectFilter, courseSearchQuery]);

  const activeCourseNote: CuratedSyllabusNote | null =
    filteredCourseNotes.find((n) => n.id === selectedCourseNoteId) ||
    filteredCourseNotes[0] ||
    null;

  const handleNewNote = () => {
    const targetSubject =
      subjectFilter !== '__ALL__' ? subjectFilter : subjects[0] || '';
    const newId = onCreateNote(targetSubject);
    setSelectedNoteId(newId);
    setViewMode('personal');
  };

  const handleExportMarkdown = (note: {
    title: string;
    subject: string;
    layout?: 'cornell' | 'freeform';
    cues: string;
    body: string;
    summary: string;
  }) => {
    const isCornell = (note.layout ?? 'cornell') === 'cornell';
    const sections = [
      `# ${note.title || t.notes.untitledNote}`,
      `${t.overview.subjectLabel}: ${note.subject}`,
      '',
      isCornell && note.cues.trim()
        ? `## ${t.notes.cuesHeading}\n${note.cues}\n`
        : '',
      `## ${t.notes.bodyHeading}\n${note.body}`,
      note.summary.trim() ? `\n## ${t.notes.summaryHeading}\n${note.summary}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([sections], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(note.title || 'study-note')
      .toLowerCase()
      .replace(/[^a-z0-9\u0080-\uffff]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCourseNote = (note: CuratedSyllabusNote) => {
    const newId = onSaveCourseNote({
      title: note.title,
      subject: note.subject,
      cues: note.cues,
      body: note.body,
      summary: note.summary,
    });
    setSelectedNoteId(newId);
    setViewMode('personal');
  };

  const handleGenerateChapterNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTopic = aiTopic.trim();
    if (trimmedTopic.length < 2) {
      setGenerateError('Please enter a chapter or topic name.');
      return;
    }

    setIsGenerating(true);
    setGenerateError(null);

    try {
      const response = await fetch('/api/generate-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: aiTierId,
          subject: aiSubject,
          chapterTopic: trimmedTopic,
          targetLanguage: aiOutputLang,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === 'string' && data.error
            ? data.error
            : `Failed to generate notes (${response.status}).`
        );
      }

      const newId = onSaveCourseNote({
        title: String(data.title || trimmedTopic),
        subject: String(data.subject || aiSubject),
        cues: String(data.cues || ''),
        body: String(data.body || ''),
        summary: String(data.summary || ''),
      });
      setAiTopic('');
      setSelectedNoteId(newId);
      setViewMode('personal');
    } catch (err) {
      setGenerateError(
        err instanceof Error ? err.message : 'Unable to generate chapter notes.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const wordTotal = activeNote
    ? countWords(activeNote.cues) +
      countWords(activeNote.body) +
      countWords(activeNote.summary)
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Study Notebooks Mode Switcher: My Notebooks | All Textbooks & PDFs | All Notes | Google Search Online */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Study Notebooks workspace mode"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'personal'}
            onClick={() => setViewMode('personal')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'personal'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {nt.myNotebooksTab}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'textbooks'}
            onClick={() => setViewMode('textbooks')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'textbooks'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Library className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Textbooks & PDFs ({allTextbooks.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'library'}
            onClick={() => setViewMode('library')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'library'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{nt.courseNotesTab}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'online'}
            onClick={() => setViewMode('online')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'online'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" aria-hidden="true" />
            <span>Google Search Online</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleNewNote}
          className="inline-flex items-center gap-1.5 px-3.5 h-9 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.notes.newNote}</span>
        </button>
      </div>

      {viewMode === 'personal' ? (
        <div className="space-y-5">
          {/* Quick Shelf Linking Study Notebooks Directly to All Textbooks, Notes & Google Search */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-display font-medium text-slate-900 dark:text-slate-100">
                Add Textbooks, NCERT / AP Teachers Notes & Google Search Results into Your Study Notebooks
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Browse all {allTextbooks.length} textbooks (Class 1–Degree), NCERT & AP Teachers (1–10) notes, or search Google for solutions and PDFs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('textbooks')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <Library className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                <span>All Textbooks & PDFs</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('library')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                <span>NCERT & AP Teachers Notes</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('online')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Google Search Online</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-100">
                    {interpolate(t.notes.notebooksTitle, { count: filteredNotes.length })}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setViewMode('library')}
                    className="text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    {nt.courseFilterLabel}
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.notes.searchPlaceholder}
                    aria-label={t.notes.searchPlaceholder}
                    className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
                  />
                </div>

                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  aria-label={t.notes.allSubjects}
                  className="w-full h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
                >
                  <option value="__ALL__">{t.notes.allSubjects}</option>
                  {Array.from(
                    new Set([...subjects, ...notes.map((n) => n.subject).filter(Boolean)])
                  ).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[540px] overflow-y-auto">
                {filteredNotes.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.notes.noMatchingNotes}
                  </div>
                ) : (
                  filteredNotes.map((note) => {
                    const isSelected = activeNote?.id === note.id;
                    return (
                      <button
                        key={note.id}
                        type="button"
                        onClick={() => setSelectedNoteId(note.id)}
                        className={`w-full text-start p-4 transition-colors ${
                          isSelected
                            ? 'bg-blue-50/70 dark:bg-sky-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                          {note.title || t.notes.untitledNote}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                          <span className="truncate">{note.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">
                            {note.layout === 'cornell'
                              ? t.notes.cornellTab
                              : t.notes.freeformTab}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">{formatEditedTime(note.updatedAt)}</span>
                        </p>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {!activeNote ? (
                <div className="p-14 text-center space-y-3">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                  <h3 className="text-lg font-display font-medium text-slate-900 dark:text-slate-100">
                    {t.notes.selectOrCreateTitle}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t.notes.selectOrCreateDesc}
                  </p>
                  <button
                    type="button"
                    onClick={handleNewNote}
                    className="mt-2 px-4 py-2 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors"
                  >
                    {t.notes.createFirstNote}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col">
                  <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <select
                          value={activeNote.subject}
                          onChange={(e) =>
                            onUpdateNote(activeNote.id, { subject: e.target.value })
                          }
                          aria-label={t.overview.subjectLabel}
                          className="h-8 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200"
                        >
                          {personalSubjectOptions.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>

                        <span className="text-xs text-slate-400 dark:text-slate-500 font-mono-tabular">
                          {interpolate(t.notes.wordsLabel, { count: wordTotal })} ·{' '}
                          {interpolate(t.notes.savedLabel, {
                            time: formatEditedTime(activeNote.updatedAt),
                          })}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          role="tablist"
                          aria-label="Note layout"
                          className="inline-flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg"
                        >
                          <button
                            role="tab"
                            type="button"
                            aria-selected={activeNote.layout === 'cornell'}
                            onClick={() => onUpdateNote(activeNote.id, { layout: 'cornell' })}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                              activeNote.layout === 'cornell'
                                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {t.notes.cornellTab}
                          </button>
                          <button
                            role="tab"
                            type="button"
                            aria-selected={activeNote.layout === 'freeform'}
                            onClick={() =>
                              onUpdateNote(activeNote.id, { layout: 'freeform' })
                            }
                            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                              activeNote.layout === 'freeform'
                                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {t.notes.freeformTab}
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            downloadNotePdf({
                              title: activeNote.title || t.notes.untitledNote,
                              subject: activeNote.subject,
                              cues: activeNote.cues,
                              body: activeNote.body,
                              summary: activeNote.summary,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span>PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportMarkdown(activeNote)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t.notes.exportBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const remaining = notes.filter((n) => n.id !== activeNote.id);
                            onDeleteNote(activeNote.id);
                            setSelectedNoteId(remaining[0]?.id || null);
                          }}
                          aria-label={activeNote.title}
                          className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={activeNote.title}
                      onChange={(e) =>
                        onUpdateNote(activeNote.id, { title: e.target.value })
                      }
                      placeholder={t.notes.noteTitlePlaceholder}
                      aria-label={t.notes.noteTitlePlaceholder}
                      className="w-full text-2xl font-display font-medium bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>

                  <div
                    className={`grid grid-cols-1 ${
                      activeNote.layout === 'cornell' ? 'md:grid-cols-12' : ''
                    } divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800`}
                  >
                    {activeNote.layout === 'cornell' && (
                      <div className="md:col-span-4 p-5 bg-slate-50/60 dark:bg-slate-950/40">
                        <label className="block h-full">
                          <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                            {t.notes.cuesHeading}
                          </span>
                          <textarea
                            rows={13}
                            value={activeNote.cues}
                            onChange={(e) =>
                              onUpdateNote(activeNote.id, { cues: e.target.value })
                            }
                            placeholder={t.notes.cuesPlaceholder}
                            className="w-full bg-transparent text-sm leading-relaxed text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none resize-none"
                          />
                        </label>
                      </div>
                    )}

                    <div
                      className={
                        activeNote.layout === 'cornell'
                          ? 'md:col-span-8 p-5 sm:p-6'
                          : 'p-5 sm:p-6'
                      }
                    >
                      <label className="block">
                        <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                          {t.notes.bodyHeading}
                        </span>
                        <textarea
                          rows={13}
                          value={activeNote.body}
                          onChange={(e) =>
                            onUpdateNote(activeNote.id, { body: e.target.value })
                          }
                          placeholder={t.notes.bodyPlaceholder}
                          className="w-full bg-transparent text-sm leading-relaxed text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none resize-y"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
                    <label className="block">
                      <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                        {t.notes.summaryHeading}
                      </span>
                      <textarea
                        rows={2}
                        value={activeNote.summary}
                        onChange={(e) =>
                          onUpdateNote(activeNote.id, { summary: e.target.value })
                        }
                        placeholder={t.notes.summaryPlaceholder}
                        className="w-full bg-transparent text-sm text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none resize-none"
                      />
                    </label>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : viewMode === 'textbooks' ? (
        /* ALL TEXTBOOKS & PDFs RIGHT INSIDE STUDY NOTEBOOKS (CLASS 1 TO DEGREE + NCERT/SCERT/IIT/EAMCET/NEET/UPSC) */
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-100">
                  All Textbooks & PDFs for Study Notebooks (Class 1 to Degree & Competitive)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Open any interactive book PDF, download multi-page PDFs, watch Professor Maya animated video lessons, save chapters straight into My Notebooks, or open Google Search PDFs & Solutions.
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                {interpolate(bt.booksCountLabel, { count: filteredTextbooks.length })}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              {BOOK_BOARDS.map((board) => {
                const active = bookBoardFilter === board;
                return (
                  <button
                    key={board}
                    type="button"
                    onClick={() => setBookBoardFilter(board)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {board === 'All' ? 'All Boards & Courses' : board}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-5 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={bookSearchQuery}
                  onChange={(e) => setBookSearchQuery(e.target.value)}
                  placeholder="Search textbook, chapter, NCERT, SCERT, IIT, NEET, EAMCET, Degree..."
                  aria-label="Search textbooks"
                  className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>

              <select
                value={bookTierFilter}
                onChange={(e) =>
                  setBookTierFilter(e.target.value as CurriculumTierId | 'all')
                }
                aria-label="Filter Class or Course"
                className="lg:col-span-4 h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Classes & Courses (Class 1 to Degree / UPSC)</option>
                {CURRICULUM_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {st.tierNames[id]}
                  </option>
                ))}
              </select>

              <select
                value={bookLangFilter}
                onChange={(e) => setBookLangFilter(e.target.value as APBookLanguage)}
                aria-label={bt.bookLanguageLabel}
                className="lg:col-span-3 h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              >
                {AP_BOOK_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === 'All' ? bt.allBookLanguages : lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredTextbooks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No textbooks match the selected board, class, language, or search filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBookBoardFilter('All');
                  setBookTierFilter('all');
                  setBookLangFilter('All');
                  setBookSearchQuery('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Reset Textbook Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredTextbooks.map((book) => {
                const officialPortal = getOfficialBoardUrl(book.board);
                return (
                  <article
                    key={book.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="pb-2.5 border-b border-slate-100 dark:border-slate-800">
                        <p className="text-xs font-medium text-blue-700 dark:text-sky-400">
                          {book.board} · {st.tierNames[book.tierId]} · {book.bookLanguage}
                        </p>
                        <h3 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-50 mt-0.5">
                          {book.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {book.nativeTitle}
                        </p>
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {bt.mediumsLabel}:
                        </span>{' '}
                        {book.mediums.join(' · ')}
                      </p>

                      <ol className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                        {book.chapters.slice(0, 5).map((ch, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono-tabular text-slate-400 shrink-0">
                              {String(idx + 1).padStart(2, '0')}.
                            </span>
                            <span className="line-clamp-1">{ch}</span>
                          </li>
                        ))}
                        {book.chapters.length > 5 && (
                          <li className="text-[11px] text-slate-400 pl-6">
                            +{book.chapters.length - 5} more chapters in PDF Reader
                          </li>
                        )}
                      </ol>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPdfReaderBook(book)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                        <span>Open PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadBookPdf(book, st.tierNames[book.tierId])}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                        <span>Download PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setVideoTutorBook(book);
                          setVideoTutorChapterIdx(0);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Video Lesson</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSaveBookToNotebook(book)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Save to Notebook</span>
                      </button>

                      <a
                        href={buildGoogleSearchUrl(`${book.title} solutions notes`, {
                          pdfOnly: true,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Search className="w-3 h-3 text-blue-700 dark:text-sky-400" />
                        <span>Google PDFs</span>
                      </a>

                      <a
                        href={officialPortal.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                        <span>{officialPortal.label}</span>
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : viewMode === 'online' ? (
        <OnlineStudySearchPanel
          language={language}
          onSaveToNotebook={(payload) => {
            const newId = onSaveCourseNote(payload);
            setSelectedNoteId(newId);
            setViewMode('personal');
          }}
        />
      ) : (
        <div className="space-y-6">
          {/* Course / Class Filter Bar + Collection Switcher */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {nt.courseFilterLabel}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {interpolate(nt.notesCountLabel, { count: filteredCourseNotes.length })}
              </span>
            </div>

            {/* Dedicated Collection Switcher: All | AP Teachers (Class 1-10 Only) | All NCERT Notes | Competitive/Higher */}
            <div
              role="tablist"
              aria-label="Notes Collection"
              className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800"
            >
              {(
                [
                  { id: 'all', label: 'All Course Notes' },
                  { id: 'ap-teachers', label: 'AP Teachers (Class 1–10 Only)' },
                  { id: 'ncert', label: 'All NCERT Notes (Class 1–12)' },
                  { id: 'competitive', label: 'IIT / NEET / EAMCET / Inter / Degree / UPSC' },
                ] as const
              ).map((col) => {
                const isActive = noteCollection === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectCollection(col.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {col.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectCourseTier('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  courseTierFilter === 'all'
                    ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {noteCollection === 'ap-teachers'
                  ? 'All Classes (1–10)'
                  : noteCollection === 'ncert'
                  ? 'All NCERT Classes (1–12)'
                  : nt.allSubjectsOption}
              </button>
              {visibleTierPills.map((id) => {
                const active = courseTierFilter === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectCourseTier(id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {st.tierNames[id]}
                  </button>
                );
              })}
            </div>

            {/* Quick Subject Chips across AP SCERT 1-10 / NCERT / NEET / Inter / Degree / UPSC */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCourseSubjectFilter('__ALL__')}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  courseSubjectFilter === '__ALL__'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {nt.allSubjectsOption}
              </button>
              {courseSubjectOptions.map((sub) => {
                const isSubActive = courseSubjectFilter === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setCourseSubjectFilter(sub)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      isSubActive
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom AI Chapter Notes Generator */}
          <form
            onSubmit={handleGenerateChapterNotes}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center gap-2 text-sm font-display font-medium text-slate-900 dark:text-slate-100">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
              <h3>{nt.aiNotesHeading}</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
              <select
                value={aiTierId}
                onChange={(e) => handleAiTierChange(e.target.value as CurriculumTierId)}
                aria-label={nt.courseFilterLabel}
                className="lg:col-span-2 h-10 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              >
                {CURRICULUM_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {st.tierNames[id]}
                  </option>
                ))}
              </select>

              <select
                value={aiSubject}
                onChange={(e) => setAiSubject(e.target.value)}
                aria-label={nt.subjectFilterLabel}
                className="lg:col-span-2 h-10 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200"
              >
                {AP_CURRICULUM_TIERS[aiTierId].subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder={nt.aiTopicPlaceholder}
                aria-label={nt.aiTopicPlaceholder}
                className="lg:col-span-4 h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
              />

              <label className="lg:col-span-2 inline-flex items-center gap-1.5 h-10 px-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200">
                <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <select
                  value={aiOutputLang}
                  onChange={(e) => setAiOutputLang(e.target.value)}
                  aria-label={t.toolbar.languageLabel}
                  className="w-full bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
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
                  {EXTRA_NOTES_LANGUAGES.map((extra) => (
                    <option
                      key={extra.code}
                      value={extra.code}
                      className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {extra.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="submit"
                disabled={isGenerating}
                className="lg:col-span-2 h-10 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{nt.generatingNotes}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{nt.generateAiNotesBtn}</span>
                  </>
                )}
              </button>
            </div>

            {generateError && (
              <div
                role="alert"
                className="flex items-start gap-2 p-3 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{generateError}</span>
              </div>
            )}
          </form>

          {/* Master-Detail Curated Course Notes Browser */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={courseSearchQuery}
                    onChange={(e) => setCourseSearchQuery(e.target.value)}
                    placeholder={t.notes.searchPlaceholder}
                    aria-label={t.notes.searchPlaceholder}
                    className="w-full h-9 pl-9 pr-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
                  />
                </div>

                <select
                  value={courseSubjectFilter}
                  onChange={(e) => setCourseSubjectFilter(e.target.value)}
                  aria-label={nt.subjectFilterLabel}
                  className="w-full h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
                >
                  <option value="__ALL__">{nt.allSubjectsOption}</option>
                  {courseSubjectOptions.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[580px] overflow-y-auto">
                {filteredCourseNotes.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t.notes.noMatchingNotes}
                  </div>
                ) : (
                  filteredCourseNotes.map((note) => {
                    const isSelected = activeCourseNote?.id === note.id;
                    return (
                      <div
                        key={note.id}
                        className={`w-full text-start p-4 transition-colors flex items-start justify-between gap-2 ${
                          isSelected
                            ? 'bg-blue-50/70 dark:bg-sky-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCourseNoteId(note.id)}
                          className="flex-1 text-start min-w-0"
                        >
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                            {note.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                            <span className="shrink-0 font-medium text-blue-700 dark:text-sky-400">
                              {note.noteSource || st.tierNames[note.tierId]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{note.subject}</span>
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleImportCourseNote(note)}
                          title="Import & Edit in My Notebooks"
                          className="p-1.5 text-blue-700 dark:text-sky-400 hover:bg-blue-100 dark:hover:bg-sky-900/50 rounded-lg transition-colors shrink-0"
                        >
                          <BookmarkPlus className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>

            <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {!activeCourseNote ? (
                <div className="p-14 text-center space-y-2">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t.notes.noMatchingNotes}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col">
                  <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="text-blue-700 dark:text-sky-400 font-semibold">
                          {activeCourseNote.noteSource || st.tierNames[activeCourseNote.tierId]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{st.tierNames[activeCourseNote.tierId]}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeCourseNote.subject}</span>
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={buildGoogleSearchUrl(
                            `${activeCourseNote.title} solutions notes`,
                            { pdfOnly: true }
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          <Search className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                          <span>Google PDFs</span>
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            downloadNotePdf({
                              title: activeCourseNote.title,
                              subject: activeCourseNote.subject,
                              metaLabel: `${activeCourseNote.noteSource || ''} · ${st.tierNames[activeCourseNote.tierId]}`,
                              cues: activeCourseNote.cues,
                              body: activeCourseNote.body,
                              summary: activeCourseNote.summary,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span>Download PDF</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleExportMarkdown(activeCourseNote)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{t.notes.exportBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleImportCourseNote(activeCourseNote)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>{nt.saveToMyNotesBtn}</span>
                        </button>
                      </div>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-display font-medium text-slate-900 dark:text-slate-100">
                      {activeCourseNote.title}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-100 dark:divide-slate-800">
                    <div className="md:col-span-4 p-5 bg-slate-50/60 dark:bg-slate-950/40">
                      <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                        {nt.cuesPreviewLabel}
                      </h4>
                      <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                        {activeCourseNote.cues}
                      </div>
                    </div>

                    <div className="md:col-span-8 p-5 sm:p-6">
                      <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                        {t.notes.bodyHeading}
                      </h4>
                      <div className="text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
                        {activeCourseNote.body}
                      </div>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
                    <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      {nt.summaryPreviewLabel}
                    </h4>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {activeCourseNote.summary}
                    </p>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Interactive Textbook PDF Reader Modal (Launched directly from Study Notebooks) */}
      {pdfReaderBook && (
        <BookPdfModal
          book={pdfReaderBook}
          tierLabel={st.tierNames[pdfReaderBook.tierId]}
          language={language}
          onWatchVideoLesson={(chapIdx) => {
            const targetBook = pdfReaderBook;
            setPdfReaderBook(null);
            setVideoTutorBook(targetBook);
            setVideoTutorChapterIdx(chapIdx);
          }}
          onSaveChapterAsNote={(payload) => {
            const newId = onSaveCourseNote(payload);
            setSelectedNoteId(newId);
            setViewMode('personal');
          }}
          onClose={() => setPdfReaderBook(null)}
        />
      )}

      {/* Animated Video Lesson Avatar Studio (Launched directly from Study Notebooks) */}
      {videoTutorBook && (
        <LessonAvatarTutor
          tierId={videoTutorBook.tierId}
          tierName={st.tierNames[videoTutorBook.tierId]}
          topicTitle={videoTutorBook.title}
          subject={videoTutorBook.subjectTag || videoTutorBook.bookLanguage}
          language={language}
          book={videoTutorBook}
          initialChapterIndex={videoTutorChapterIdx}
          onSaveAsNote={(payload) => {
            const newId = onSaveCourseNote(payload);
            setSelectedNoteId(newId);
            setViewMode('personal');
          }}
          onClose={() => setVideoTutorBook(null)}
        />
      )}
    </div>
  );
}

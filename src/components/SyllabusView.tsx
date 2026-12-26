import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Grid3X3,
  Languages,
  Layers,
  Library,
  Mic,
  Play,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import { BookPdfModal } from './BookPdfModal';
import { BookVoiceExplainer } from './BookVoiceExplainer';
import { ModelPapersPanel } from './ModelPapersPanel';
import { LessonAvatarTutor } from './LessonAvatarTutor';
import {
  AP_BOOK_LANGUAGES,
  APBookLanguage,
  APBookSpec,
  BOOK_BOARDS,
  BookBoard,
  getAllBooks,
  getBooksForTier,
} from '../data/apBooksCatalog';
import { getOfficialBoardUrl } from '../data/onlineResourcesCatalog';
import { downloadBookPdf } from '../utils/bookPdf';
import {
  AP_CURRICULUM_TIERS,
  CURRICULUM_ORDER,
  getCuratedBitsForLevel,
  getLevelTopicInfo,
} from '../data/apSyllabus';
import { interpolate } from '../i18n';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { BOOKS_UI_TRANSLATIONS, SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { getSocialScheduleStrings } from '../i18n/socialScheduleLocales';
import { LanguageCode } from '../i18n/types';
import {
  BitDifficulty,
  CurrentAffairsFilter,
  CurriculumTierId,
  GeneratedLevelCacheEntry,
  LevelCompletionRecord,
  QuizBit,
} from '../types/study';

interface SyllabusViewProps {
  language: LanguageCode;
  levelProgress: Record<string, LevelCompletionRecord>;
  generatedCache: Record<string, GeneratedLevelCacheEntry>;
  onSaveGeneratedCache: (cacheKey: string, entry: GeneratedLevelCacheEntry) => void;
  onCompleteLevel: (
    tierId: CurriculumTierId,
    level: number,
    difficulty: BitDifficulty,
    score: number,
    total: number
  ) => void;
  onSaveBitAsFlashcard: (payload: {
    subject: string;
    front: string;
    back: string;
    hint?: string;
  }) => void;
  onLogQuizSession: (subject: string, level: number, difficulty: BitDifficulty) => void;
  onSavePaperAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

const EXTRA_BOOK_OUTPUT_LANGUAGES = [
  { code: 'ur', label: 'اردو · Urdu' },
  { code: 'sa', label: 'संस्कृतम् · Sanskrit' },
  { code: 'or', label: 'ଓଡ଼ିଆ · Odia' },
] as const;

export function SyllabusView({
  language,
  levelProgress,
  generatedCache,
  onSaveGeneratedCache,
  onCompleteLevel,
  onSaveBitAsFlashcard,
  onLogQuizSession,
  onSavePaperAsNote,
}: SyllabusViewProps) {
  const st = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;
  const bt = BOOKS_UI_TRANSLATIONS[language] || BOOKS_UI_TRANSLATIONS.en;
  const socT = getSocialScheduleStrings(language);

  const [tierId, setTierId] = useState<CurriculumTierId>('class-10');
  const [workspaceMode, setWorkspaceMode] = useState<'bits' | 'books' | 'papers'>('bits');
  const [selectedSubject, setSelectedSubject] = useState<string>('All Subjects');
  const [selectedBookId, setSelectedBookId] = useState<string>('all');
  const [explainerBookId, setExplainerBookId] = useState<string>('');
  const [bookBoardFilter, setBookBoardFilter] = useState<'All' | BookBoard>('All');
  const [bookScopeAllCourses, setBookScopeAllCourses] = useState<boolean>(false);
  const [bookCategoryFilter, setBookCategoryFilter] = useState<'All' | 'Language' | 'Subject'>('All');
  const [bookLangFilter, setBookLangFilter] = useState<APBookLanguage>('All');
  const [bookSearchQuery, setBookSearchQuery] = useState<string>('');
  const [quizOutputLang, setQuizOutputLang] = useState<string>(language);
  const [difficulty, setDifficulty] = useState<BitDifficulty>('practice');
  const [caFilter, setCaFilter] = useState<CurrentAffairsFilter>('mixed');
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [gridViewMode, setGridViewMode] = useState<'band' | 'all100'>('band');

  // Quiz state
  const [activeSource, setActiveSource] = useState<'curated' | 'generated'>('curated');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [savedCardKeys, setSavedCardKeys] = useState<Record<string, boolean>>({});
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showAvatarTutor, setShowAvatarTutor] = useState<boolean>(false);
  const [videoTutorBook, setVideoTutorBook] = useState<APBookSpec | null>(null);
  const [videoTutorChapterIdx, setVideoTutorChapterIdx] = useState<number>(0);
  const [pdfReaderBook, setPdfReaderBook] = useState<APBookSpec | null>(null);

  const tierSpec = AP_CURRICULUM_TIERS[tierId];
  const tierBooks = useMemo(() => getBooksForTier(tierId), [tierId]);
  const allCatalogBooks = useMemo(() => getAllBooks(), []);
  const browsedBooksPool = bookScopeAllCourses ? allCatalogBooks : tierBooks;
  const levelInfo = useMemo(() => getLevelTopicInfo(tierId, selectedLevel), [tierId, selectedLevel]);
  const activeBandIdx = levelInfo.band.bandIndex;

  // Keep quiz output language synced when user changes app mother language
  useEffect(() => {
    setQuizOutputLang(language);
  }, [language]);

  // Reset subject/book when switching tiers if not in new tier
  useEffect(() => {
    if (selectedSubject !== 'All Subjects' && !tierSpec.subjects.includes(selectedSubject)) {
      setSelectedSubject('All Subjects');
    }
    if (selectedBookId !== 'all' && !tierBooks.some((b) => b.id === selectedBookId)) {
      setSelectedBookId('all');
    }
  }, [tierSpec, tierBooks, selectedSubject, selectedBookId]);

  const activeBook: APBookSpec | undefined = useMemo(
    () => tierBooks.find((b) => b.id === selectedBookId),
    [tierBooks, selectedBookId]
  );

  const filteredBooks = useMemo(() => {
    const query = bookSearchQuery.trim().toLowerCase();
    return browsedBooksPool.filter((book) => {
      if (bookBoardFilter !== 'All' && book.board !== bookBoardFilter) return false;
      if (bookCategoryFilter === 'Language' && book.category !== 'Language') return false;
      if (bookCategoryFilter === 'Subject' && book.category === 'Language') return false;
      if (bookLangFilter !== 'All') {
        const needle = bookLangFilter.toLowerCase();
        const matchesLang =
          book.bookLanguage.toLowerCase() === needle ||
          book.mediums.some((m) => m.toLowerCase().includes(needle)) ||
          book.title.toLowerCase().includes(needle);
        if (!matchesLang) return false;
      }
      if (query) {
        const hay = [
          book.board,
          st.tierNames[book.tierId],
          book.title,
          book.nativeTitle,
          book.bookLanguage,
          book.subjectTag || '',
          ...book.mediums,
          ...book.chapters,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [browsedBooksPool, bookBoardFilter, bookCategoryFilter, bookLangFilter, bookSearchQuery, st.tierNames]);

  const groupedBooks = useMemo(() => {
    const boardMeta: Array<{ board: BookBoard; title: string; subtitle: string }> = [
      {
        board: 'AP SCERT',
        title: 'AP SCERT Official Textbooks',
        subtitle: 'Andhra Pradesh State Council of Educational Research & Training (Classes 1–10 & BIEAP Inter)',
      },
      {
        board: 'NCERT',
        title: 'NCERT Official Textbooks & Exemplars',
        subtitle: 'National Council of Educational Research & Training (Classes 1–12)',
      },
      {
        board: 'IIT-JEE',
        title: 'IIT-JEE (Main & Advanced) Textbooks',
        subtitle: 'Physics, Chemistry & Mathematics Problem-Solving Volumes',
      },
      {
        board: 'AP EAMCET',
        title: 'AP EAPCET / EAMCET Ranker Textbooks',
        subtitle: 'Engineering (MPC) & Agriculture/Pharmacy (BiPC) Syllabus Books',
      },
      {
        board: 'NEET',
        title: 'NEET UG Medical Textbooks',
        subtitle: 'NTA Biology, Chemistry & Physics NCERT Mastery Editions',
      },
      {
        board: 'Degree',
        title: 'Undergraduate Degree Textbooks (APSCHE)',
        subtitle: 'B.Sc, B.Com, B.A, B.Tech & BCA Semester 1–6 Textbooks',
      },
      {
        board: 'Course',
        title: 'UPSC, Competitive & Current Affairs Books',
        subtitle: 'Reference Compendiums & State/National GK Digests',
      },
    ];

    const groups: Array<{ board: BookBoard; heading: string; subtitle: string; items: APBookSpec[] }> = [];
    for (const meta of boardMeta) {
      const items = filteredBooks.filter((b) => b.board === meta.board);
      if (items.length > 0) {
        groups.push({
          board: meta.board,
          heading: `${meta.title} (${items.length})`,
          subtitle: meta.subtitle,
          items,
        });
      }
    }
    return groups;
  }, [filteredBooks]);

  const explainerBook: APBookSpec | null = useMemo(() => {
    return (
      tierBooks.find((b) => b.id === explainerBookId) ||
      filteredBooks[0] ||
      tierBooks[0] ||
      null
    );
  }, [tierBooks, filteredBooks, explainerBookId]);

  const effectiveSubjectForCurated = useMemo(() => {
    if (selectedSubject !== 'All Subjects') {
      return selectedSubject;
    }
    if (activeBook) {
      if (activeBook.subjectTag) return activeBook.subjectTag;
      if (activeBook.bookLanguage !== 'Multi-Medium') {
        return activeBook.bookLanguage;
      }
      if (activeBook.category === 'Current Affairs') return 'Current Affairs';
    }
    return selectedSubject;
  }, [activeBook, selectedSubject]);

  const effectiveSubjectForApi = useMemo(() => {
    if (caFilter === 'current-affairs') {
      return `Current Affairs (${levelInfo.band.currentAffairsTheme})`;
    }
    if (activeBook) {
      const chapterIdx = Math.min(
        activeBook.chapters.length - 1,
        Math.floor(((selectedLevel - 1) / 100) * activeBook.chapters.length)
      );
      const chapter = activeBook.chapters[chapterIdx] || activeBook.chapters[0];
      return `${activeBook.bookLanguage !== 'Multi-Medium' ? activeBook.bookLanguage : selectedSubject} — ${chapter}`;
    }
    if (selectedSubject === 'All Subjects') {
      return `${tierSpec.subjects.slice(0, 3).join(', ')} — ${levelInfo.band.unitTitle}`;
    }
    return `${selectedSubject} — ${levelInfo.band.unitTitle}`;
  }, [caFilter, activeBook, selectedLevel, selectedSubject, tierSpec.subjects, levelInfo.band]);

  const cacheKey = `${tierId}:${selectedBookId}:${selectedLevel}:${difficulty}:${caFilter}:${selectedSubject}:${quizOutputLang}`;
  const cachedGenerated = generatedCache[cacheKey];

  const curatedPack = useMemo(
    () =>
      getCuratedBitsForLevel(
        tierId,
        effectiveSubjectForCurated,
        selectedLevel,
        difficulty,
        caFilter,
        activeBook?.title
      ),
    [tierId, effectiveSubjectForCurated, selectedLevel, difficulty, caFilter, activeBook?.title]
  );

  useEffect(() => {
    if (cachedGenerated && cachedGenerated.questions.length > 0) {
      setActiveSource('generated');
    } else {
      setActiveSource('curated');
    }
    setCurrentIndex(0);
    setSelectedAnswers({});
    setQuizFinished(false);
    setApiError(null);
  }, [cacheKey, cachedGenerated]);

  const activePack: { levelTitle: string; questions: QuizBit[]; isGenerated: boolean } =
    activeSource === 'generated' && cachedGenerated && cachedGenerated.questions.length > 0
      ? {
          levelTitle: cachedGenerated.levelTitle,
          questions: cachedGenerated.questions,
          isGenerated: true,
        }
      : {
          levelTitle: curatedPack.levelTitle,
          questions: curatedPack.questions,
          isGenerated: false,
        };

  const completedCountForTier = useMemo(() => {
    let count = 0;
    for (let lvl = 1; lvl <= 100; lvl++) {
      const rec = levelProgress[`${tierId}:${lvl}:${difficulty}`];
      if (rec && rec.attempts > 0) count++;
    }
    return count;
  }, [levelProgress, tierId, difficulty]);

  const getProgressForLevel = (tId: CurriculumTierId, lvl: number, diff: BitDifficulty) => {
    return levelProgress[`${tId}:${lvl}:${diff}`];
  };

  const handleSelectBand = (bandIdx: number) => {
    setSelectedLevel(bandIdx * 10 + 1);
  };

  const handlePracticeBook = (book: APBookSpec) => {
    setSelectedBookId(book.id);
    if (book.subjectTag && tierSpec.subjects.includes(book.subjectTag)) {
      setSelectedSubject(book.subjectTag);
    } else if (book.bookLanguage !== 'Multi-Medium') {
      const matchedSubject = tierSpec.subjects.find((s) =>
        s.toLowerCase().includes(book.bookLanguage.toLowerCase())
      );
      if (matchedSubject) setSelectedSubject(matchedSubject);
    } else if (book.category === 'Current Affairs') {
      setSelectedSubject('Current Affairs');
    } else {
      setSelectedSubject('All Subjects');
    }

    if (book.bookLanguage === 'Urdu') setQuizOutputLang('ur');
    else if (book.bookLanguage === 'Sanskrit') setQuizOutputLang('sa');
    else if (book.bookLanguage === 'Telugu') setQuizOutputLang('te');
    else if (book.bookLanguage === 'Hindi') setQuizOutputLang('hi');
    else if (book.bookLanguage === 'Tamil') setQuizOutputLang('ta');
    else if (book.bookLanguage === 'Kannada') setQuizOutputLang('kn');
    else if (book.bookLanguage === 'Odia') setQuizOutputLang('or');
    else if (book.bookLanguage === 'English') setQuizOutputLang('en');

    setWorkspaceMode('bits');
  };

  const handleGenerateAiBits = async () => {
    setIsGenerating(true);
    setApiError(null);

    try {
      const resp = await fetch('/api/generate-bits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId,
          subject: effectiveSubjectForApi,
          bookTitle: activeBook?.title,
          bookMedium: activeBook?.mediums.join(', '),
          level: selectedLevel,
          difficulty,
          includeCurrentAffairs: caFilter !== 'syllabus',
          targetLanguage: quizOutputLang,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Unable to generate bits right now.');
      }

      const rawQuestions = Array.isArray(data?.questions) ? data.questions : [];
      const cleaned: QuizBit[] = rawQuestions
        .filter(
          (q: unknown): q is QuizBit =>
            Boolean(q) &&
            typeof q === 'object' &&
            typeof (q as QuizBit).question === 'string' &&
            Array.isArray((q as QuizBit).options) &&
            (q as QuizBit).options.length >= 2
        )
        .map((q: QuizBit) => ({
          topic: q.topic || selectedSubject,
          question: q.question,
          options: q.options.slice(0, 4),
          correctIndex: Math.max(
            0,
            Math.min(q.options.slice(0, 4).length - 1, Number(q.correctIndex) || 0)
          ),
          explanation: q.explanation || '',
          isCurrentAffairs: Boolean(q.isCurrentAffairs) || caFilter === 'current-affairs',
        }));

      if (cleaned.length === 0) {
        throw new Error('Model returned an empty question set. Please try again.');
      }

      onSaveGeneratedCache(cacheKey, {
        levelTitle:
          typeof data?.levelTitle === 'string' && data.levelTitle.trim()
            ? data.levelTitle
            : `${st.tierNames[tierId]} · ${st.levelPrefix} ${selectedLevel}`,
        questions: cleaned,
        generatedAt: Date.now(),
      });
      setActiveSource('generated');
      setCurrentIndex(0);
      setSelectedAnswers({});
      setQuizFinished(false);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to generate level bits.');
    } finally {
      setIsGenerating(false);
    }
  };

  const currentQuestion = activePack.questions[currentIndex];
  const chosenOption = selectedAnswers[currentIndex];
  const hasAnsweredCurrent = chosenOption !== undefined;

  const totalScore = activePack.questions.reduce((sum, q, idx) => {
    return sum + (selectedAnswers[idx] === q.correctIndex ? 1 : 0);
  }, 0);

  const handleChooseOption = (optIdx: number) => {
    if (hasAnsweredCurrent) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: optIdx }));
  };

  const handleNextOrFinish = () => {
    if (currentIndex + 1 < activePack.questions.length) {
      setCurrentIndex((i) => i + 1);
    } else {
      setQuizFinished(true);
      onCompleteLevel(
        tierId,
        selectedLevel,
        difficulty,
        totalScore,
        activePack.questions.length
      );
      onLogQuizSession(
        activeBook
          ? activeBook.title
          : selectedSubject === 'All Subjects'
          ? st.tierNames[tierId]
          : selectedSubject,
        selectedLevel,
        difficulty
      );
    }
  };

  const handleRetryLevel = () => {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setQuizFinished(false);
  };

  const handleSaveCurrentFlashcard = () => {
    if (!currentQuestion) return;
    const key = `${cacheKey}:${currentIndex}`;
    const correctAnswerText = currentQuestion.options[currentQuestion.correctIndex] || '';
    onSaveBitAsFlashcard({
      subject: currentQuestion.isCurrentAffairs
        ? st.currentAffairsSubject
        : selectedSubject === 'All Subjects'
        ? st.tierNames[tierId]
        : selectedSubject,
      front: currentQuestion.question,
      back: `${correctAnswerText}\n\n${currentQuestion.explanation}`,
      hint: `${st.tierNames[tierId]} · ${st.levelPrefix} ${selectedLevel} · ${currentQuestion.topic}`,
    });
    setSavedCardKeys((prev) => ({ ...prev, [key]: true }));
  };

  const visibleLevels = useMemo(() => {
    if (gridViewMode === 'all100') {
      return Array.from({ length: 100 }, (_, i) => i + 1);
    }
    const start = activeBandIdx * 10 + 1;
    return Array.from({ length: 10 }, (_, i) => start + i);
  }, [gridViewMode, activeBandIdx]);

  return (
    <div className="space-y-6">
      {/* Tier Strip: Class 1..10, Intermediate, Degree, UPSC */}
      <section
        aria-label={st.boardLabel}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-700 dark:text-sky-400 shrink-0" />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {tierSpec.board}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              {interpolate(st.levelsMastered, { done: completedCountForTier })}
            </span>

            {/* Workspace Sub-Mode Toggle: 1-100 Level Bits vs Books vs Exam Model Papers */}
            <div
              role="tablist"
              aria-label="Syllabus workspace mode"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg max-w-full overflow-x-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'bits'}
                onClick={() => setWorkspaceMode('bits')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'bits'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{bt.bitsModeTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'books'}
                onClick={() => setWorkspaceMode('books')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'books'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Library className="w-3.5 h-3.5" />
                <span>{bt.booksModeTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={workspaceMode === 'papers'}
                onClick={() => setWorkspaceMode('papers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  workspaceMode === 'papers'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Model Papers</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CURRICULUM_ORDER.map((id) => {
            const isSelected = tierId === id;
            let doneCount = 0;
            for (let lvl = 1; lvl <= 100; lvl++) {
              if (levelProgress[`${id}:${lvl}:${difficulty}`]?.attempts) doneCount++;
            }
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTierId(id);
                  setSelectedLevel(1);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
                  isSelected
                    ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{st.tierNames[id]}</span>
                {doneCount > 0 && (
                  <span
                    className={`font-mono-tabular text-[11px] ${
                      isSelected ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {doneCount}/100
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Subject-Wise Learning Avatar Videos Quick Launcher */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {socT.subjectAvatarTitle}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {socT.subjectAvatarSubtitle}
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {tierSpec.subjects.map((subj) => {
              const matchedBook =
                tierBooks.find(
                  (b) =>
                    b.subjectTag?.toLowerCase() === subj.toLowerCase() ||
                    b.title.toLowerCase().includes(subj.toLowerCase()) ||
                    b.bookLanguage.toLowerCase() === subj.toLowerCase()
                ) || null;
              return (
                <button
                  key={`avatar-${subj}`}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(subj);
                    setVideoTutorBook(matchedBook);
                    setVideoTutorChapterIdx(0);
                    setShowAvatarTutor(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{subj}</span>
                </button>
              );
            })}
          </div>
        </div>

        {workspaceMode === 'bits' ? (
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            {/* Quick Subject Strip */}
            <div className="flex flex-wrap items-center gap-1.5" aria-label={st.subjectLabel}>
              <button
                type="button"
                onClick={() => {
                  setSelectedSubject('All Subjects');
                  setSelectedBookId('all');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  selectedSubject === 'All Subjects'
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {st.allSubjects}
              </button>
              {tierSpec.subjects.map((subj) => {
                const active = selectedSubject === subj;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => {
                      setSelectedSubject(subj);
                      setSelectedBookId('all');
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {subj}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <label className="lg:col-span-3 block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {bt.activeBookLabel}
                </span>
                <select
                  value={selectedBookId}
                  onChange={(e) => {
                    const nextBookId = e.target.value;
                    setSelectedBookId(nextBookId);
                    const pickedBook = tierBooks.find((b) => b.id === nextBookId);
                    if (pickedBook?.subjectTag && tierSpec.subjects.includes(pickedBook.subjectTag)) {
                      setSelectedSubject(pickedBook.subjectTag);
                    }
                  }}
                  className="w-full h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{bt.allBooksOption}</option>
                  {tierBooks.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="lg:col-span-2 block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {st.subjectLabel}
                </span>
                <select
                  value={selectedSubject}
                  onChange={(e) => {
                    setSelectedSubject(e.target.value);
                    setSelectedBookId('all');
                  }}
                  className="w-full h-9 px-3 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="All Subjects">{st.allSubjects}</option>
                  {tierSpec.subjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </label>

            <div className="lg:col-span-3">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {st.difficultyLabel}
              </span>
              <div
                role="tablist"
                aria-label={st.difficultyLabel}
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                {(
                  [
                    { id: 'easy', label: st.diffEasy },
                    { id: 'practice', label: st.diffPractice },
                    { id: 'hard', label: st.diffHard },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    role="tab"
                    type="button"
                    aria-selected={difficulty === item.id}
                    onClick={() => setDifficulty(item.id)}
                    className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      difficulty === item.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {st.caFilterLabel}
              </span>
              <div
                role="tablist"
                aria-label={st.caFilterLabel}
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                {(
                  [
                    { id: 'mixed', label: st.caMixed },
                    { id: 'current-affairs', label: st.caOnly },
                    { id: 'syllabus', label: st.caSyllabusOnly },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    role="tab"
                    type="button"
                    aria-selected={caFilter === item.id}
                    onClick={() => setCaFilter(item.id)}
                    className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-colors truncate ${
                      caFilter === item.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                    title={item.label}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="lg:col-span-2 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {bt.quizLanguageLabel}
              </span>
              <select
                value={quizOutputLang}
                onChange={(e) => setQuizOutputLang(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} · {l.englishName}
                  </option>
                ))}
                {EXTRA_BOOK_OUTPUT_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            </div>
          </div>
        ) : workspaceMode === 'books' ? (
          /* Books, PDFs & Animated Video Lessons Filter Toolbar */
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {BOOK_BOARDS.map((board) => {
                  const active = bookBoardFilter === board;
                  return (
                    <button
                      key={board}
                      type="button"
                      onClick={() => {
                        setBookBoardFilter(board);
                        if (
                          board === 'IIT-JEE' ||
                          board === 'AP EAMCET' ||
                          board === 'NEET' ||
                          board === 'Degree'
                        ) {
                          setBookScopeAllCourses(true);
                        }
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                          : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {board === 'All' ? 'All Courses & Boards' : board}
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setBookScopeAllCourses(false)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    !bookScopeAllCourses
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st.tierNames[tierId]} Only
                </button>
                <button
                  type="button"
                  onClick={() => setBookScopeAllCourses(true)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    bookScopeAllCourses
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  All Books (Class 1 to Degree)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {bt.booksModeTab}
                </span>
                <div
                  role="tablist"
                  aria-label="Book category filter"
                  className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
                >
                  {(
                    [
                      { id: 'All', label: bt.allBooksFilter },
                      { id: 'Language', label: bt.languageBooksFilter },
                      { id: 'Subject', label: bt.subjectBooksFilter },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={bookCategoryFilter === item.id}
                      onClick={() => setBookCategoryFilter(item.id)}
                      className={`py-1.5 px-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        bookCategoryFilter === item.id
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="md:col-span-3 block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {bt.bookLanguageLabel}
                </span>
                <select
                  value={bookLangFilter}
                  onChange={(e) => setBookLangFilter(e.target.value as APBookLanguage)}
                  className="w-full h-9 px-2.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {AP_BOOK_LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang === 'All' ? bt.allBookLanguages : lang}
                    </option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-4 block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Search Books, Courses & Chapters
                </span>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={bookSearchQuery}
                    onChange={(e) => setBookSearchQuery(e.target.value)}
                    placeholder="NCERT, SCERT, IIT, NEET, EAMCET, Degree..."
                    className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>
              </label>

              <div className="md:col-span-1 text-end text-xs font-mono-tabular text-slate-500 dark:text-slate-400 pb-2">
                {interpolate(bt.booksCountLabel, { count: filteredBooks.length })}
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* AP Exam Model Papers View */}
      {workspaceMode === 'papers' ? (
        <ModelPapersPanel
          language={language}
          tierId={tierId}
          selectedSubject={selectedSubject}
          onChangeSubject={(subj) => {
            setSelectedSubject(subj);
            setSelectedBookId('all');
          }}
          onSavePaperAsNote={onSavePaperAsNote}
        />
      ) : workspaceMode === 'books' ? (
        <div className="space-y-8">
          <BookVoiceExplainer
            tierId={tierId}
            books={tierBooks}
            selectedBook={explainerBook}
            onSelectBook={(id) => setExplainerBookId(id)}
            language={language}
            onSaveAsNote={onSavePaperAsNote}
          />

          {groupedBooks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                No textbooks match the selected board, language, or search filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBookBoardFilter('All');
                  setBookCategoryFilter('All');
                  setBookLangFilter('All');
                  setBookSearchQuery('');
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Reset Book Filters
              </button>
            </div>
          ) : (
            groupedBooks.map((group) => (
              <section key={group.board} aria-label={group.heading} className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <h2 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-50">
                      {group.heading}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {group.subtitle}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {group.items.map((book) => {
                    const isSelectedForMic = explainerBook?.id === book.id;
                    return (
                      <article
                        key={book.id}
                        className={`bg-white dark:bg-slate-900 border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                          isSelectedForMic
                            ? 'border-blue-600/70 dark:border-sky-500/70'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-blue-700 dark:text-sky-400">
                                {book.board} · {st.tierNames[book.tierId]} · {book.category} · {book.bookLanguage}
                              </p>
                              <h3 className="text-lg font-display font-medium text-slate-900 dark:text-slate-50 mt-0.5">
                                {book.title}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {book.nativeTitle}
                              </p>
                            </div>
                            <Languages className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                          </div>

                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {bt.mediumsLabel}:
                            </span>{' '}
                            {book.mediums.join(' · ')}
                          </p>

                          <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                              {bt.chaptersHeading}
                            </h4>
                            <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                              {book.chapters.map((chapter, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="font-mono-tabular text-slate-400 dark:text-slate-500 shrink-0">
                                    {String(idx + 1).padStart(2, '0')}.
                                  </span>
                                  <span className="leading-relaxed">{chapter}</span>
                                </li>
                              ))}
                            </ol>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPdfReaderBook(book)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                              <span>Open PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => downloadBookPdf(book, st.tierNames[book.tierId])}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Download className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                              <span>Download PDF</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setVideoTutorBook(book);
                                setVideoTutorChapterIdx(0);
                                setShowAvatarTutor(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Video Lesson</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setExplainerBookId(book.id);
                                document
                                  .getElementById('book-voice-explainer')
                                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                                isSelectedForMic
                                  ? 'bg-blue-50 dark:bg-sky-950/50 border-blue-600 dark:border-sky-500 text-blue-800 dark:text-sky-300'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Mic className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                              <span>Voice Mic</span>
                            </button>

                            <a
                              href={`https://www.google.com/search?q=${encodeURIComponent(
                                `${book.title} textbook solutions notes filetype:pdf`
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Search className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                              <span>Google PDF</span>
                            </a>

                            <a
                              href={getOfficialBoardUrl(book.board).url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                              <span>Online Portal</span>
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              if (book.tierId !== tierId) setTierId(book.tierId);
                              handlePracticeBook(book);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>{bt.practiceBookBtn}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      ) : (
        /* Main Two-Column Stage: Left = 1–100 Levels & Blueprint, Right = Active Level Bits Quiz */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 cols: Syllabus Blueprint & 1–100 Level Matrix */}
          <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-100">
                  {st.syllabusUnitsTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {st.tierNames[tierId]} · {st.bandLabel} 1–100
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setGridViewMode('band')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    gridViewMode === 'band'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>{st.viewBand10}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGridViewMode('all100')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    gridViewMode === 'all100'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Grid3X3 className="w-3 h-3" />
                  <span>{st.viewAll100}</span>
                </button>
              </div>
            </div>

            {/* 10 Level Band Tabs (1-10 .. 91-100) */}
            <div className="grid grid-cols-5 gap-1.5">
              {tierSpec.bands.map((band) => {
                const isBandActive = band.bandIndex === activeBandIdx;
                return (
                  <button
                    key={band.rangeLabel}
                    type="button"
                    onClick={() => handleSelectBand(band.bandIndex)}
                    className={`py-1.5 px-1 text-xs font-mono-tabular font-medium rounded-md border transition-colors ${
                      isBandActive
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {band.rangeLabel}
                  </button>
                );
              })}
            </div>

            {/* Active Band / Active Book Syllabus & Current Affairs Summary */}
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                  {st.bandLabel} {levelInfo.band.rangeLabel}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {st.levelPrefix} {selectedLevel} {st.of100}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeBook ? activeBook.title : levelInfo.band.unitTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeBook
                  ? activeBook.chapters[
                      Math.min(
                        activeBook.chapters.length - 1,
                        Math.floor(((selectedLevel - 1) / 100) * activeBook.chapters.length)
                      )
                    ]
                  : levelInfo.band.syllabusTopics}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-700 flex items-start gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="font-medium text-slate-700 dark:text-slate-200">
                    {st.currentAffairsFocus}:
                  </strong>{' '}
                  {levelInfo.band.currentAffairsTheme}
                </span>
              </p>
            </div>

            {/* Levels Grid (10 levels in Band mode, or all 100 levels in All 100 mode) */}
            <div
              className={
                gridViewMode === 'all100'
                  ? 'grid grid-cols-5 sm:grid-cols-10 gap-1.5 max-h-[340px] overflow-y-auto pr-1'
                  : 'grid grid-cols-2 sm:grid-cols-5 gap-2'
              }
            >
              {visibleLevels.map((lvl) => {
                const rec = getProgressForLevel(tierId, lvl, difficulty);
                const isSelected = selectedLevel === lvl;
                const isDone = Boolean(rec && rec.attempts > 0);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className={`rounded-lg border transition-colors flex flex-col items-center justify-center ${
                      gridViewMode === 'all100' ? 'py-2 px-1' : 'py-2.5 px-2'
                    } ${
                      isSelected
                        ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                        : isDone
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100/70'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-xs font-mono-tabular font-semibold">
                      {gridViewMode === 'all100' ? lvl : `${st.levelPrefix} ${lvl}`}
                    </span>
                    {isDone && rec && (
                      <span
                        className={`text-[10px] font-mono-tabular mt-0.5 flex items-center gap-0.5 ${
                          isSelected
                            ? 'text-blue-100'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5" />
                        {rec.bestScore}/{rec.total}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right 7 cols: Active Level Bits Runner */}
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            {/* Header & Generator Controls */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {st.tierNames[tierId]} · {st.levelPrefix} {selectedLevel} {st.of100} ·{' '}
                  {difficulty === 'easy'
                    ? st.diffEasy
                    : difficulty === 'practice'
                    ? st.diffPractice
                    : st.diffHard}
                </p>
                <h2 className="text-xl font-display font-medium text-slate-900 dark:text-slate-50 mt-1">
                  {activePack.levelTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {activePack.isGenerated ? st.sourceGenerated : st.sourceCurated}
                  {getProgressForLevel(tierId, selectedLevel, difficulty) && (
                    <>
                      {' · '}
                      <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400 font-medium">
                        {interpolate(st.bestScoreLabel, {
                          best: getProgressForLevel(tierId, selectedLevel, difficulty)!.bestScore,
                          total: getProgressForLevel(tierId, selectedLevel, difficulty)!.total,
                        })}
                      </span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSource('curated');
                    setCurrentIndex(0);
                    setSelectedAnswers({});
                    setQuizFinished(false);
                  }}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    !activePack.isGenerated
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {st.practiceCuratedBtn}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVideoTutorBook(activeBook || null);
                    setVideoTutorChapterIdx(0);
                    setShowAvatarTutor(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI Tutor (Maya)</span>
                </button>

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerateAiBits}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isGenerating ? st.generatingBits : st.generateAiBitsBtn}</span>
                </button>
              </div>
            </div>

            {apiError && (
              <div
                role="alert"
                className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{apiError}</span>
              </div>
            )}

            {/* Quiz Body or Summary */}
            {quizFinished ? (
              <div className="py-8 px-4 text-center space-y-5">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>

                <div>
                  <h3 className="text-2xl font-display font-medium text-slate-900 dark:text-slate-100">
                    {st.levelSummaryTitle}
                  </h3>
                  <p className="text-sm font-mono-tabular text-slate-600 dark:text-slate-300 mt-1.5">
                    {interpolate(st.scoreSummary, {
                      score: totalScore,
                      total: activePack.questions.length,
                    })}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleRetryLevel}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{st.retryLevelBtn}</span>
                  </button>

                  {selectedLevel < 100 && (
                    <button
                      type="button"
                      onClick={() => setSelectedLevel((l) => Math.min(100, l + 1))}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
                    >
                      <span>{interpolate(st.nextLevelBtn, { next: selectedLevel + 1 })}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ) : currentQuestion ? (
              <div className="space-y-5">
                {/* Question progress & topic metadata (zero-pill plain text with dots) */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono-tabular font-medium text-slate-500 dark:text-slate-400">
                    {interpolate(st.questionProgress, {
                      current: currentIndex + 1,
                      total: activePack.questions.length,
                    })}
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {currentQuestion.topic} ·{' '}
                    <span
                      className={
                        currentQuestion.isCurrentAffairs
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-blue-700 dark:text-sky-400'
                      }
                    >
                      {currentQuestion.isCurrentAffairs
                        ? st.currentAffairsTag
                        : st.coreSyllabusTag}
                    </span>
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-700 dark:bg-sky-500 transition-all duration-300"
                    style={{
                      width: `${((currentIndex + (hasAnsweredCurrent ? 1 : 0)) / activePack.questions.length) * 100}%`,
                    }}
                  />
                </div>

                {/* Question Stem */}
                <div className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-50 leading-relaxed whitespace-pre-line">
                  {currentQuestion.question}
                </div>

                {/* Options A-D */}
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isChosen = chosenOption === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;

                    let buttonStyle =
                      'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';

                    if (hasAnsweredCurrent) {
                      if (isCorrect) {
                        buttonStyle =
                          'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 dark:border-emerald-500 text-emerald-950 dark:text-emerald-100';
                      } else if (isChosen) {
                        buttonStyle =
                          'bg-red-50 dark:bg-red-950/40 border-red-400 dark:border-red-500 text-red-950 dark:text-red-100';
                      } else {
                        buttonStyle =
                          'bg-slate-50/50 dark:bg-slate-800/30 border-slate-200/60 dark:border-slate-800 text-slate-400 dark:text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={hasAnsweredCurrent}
                        onClick={() => handleChooseOption(idx)}
                        className={`w-full text-start p-3.5 rounded-lg border transition-colors flex items-start gap-3 ${buttonStyle}`}
                      >
                        <span className="w-6 h-6 rounded-md border border-current/25 flex items-center justify-center text-xs font-mono-tabular font-semibold shrink-0 mt-0.5">
                          {OPTION_LABELS[idx] || idx + 1}
                        </span>
                        <span className="text-sm leading-snug flex-1">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Explanation + Actions after answering */}
                {hasAnsweredCurrent && (
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {st.explanationLabel}
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {currentQuestion.explanation}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                      <button
                        type="button"
                        disabled={Boolean(savedCardKeys[`${cacheKey}:${currentIndex}`])}
                        onClick={handleSaveCurrentFlashcard}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 disabled:opacity-60 transition-colors"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>
                          {savedCardKeys[`${cacheKey}:${currentIndex}`]
                            ? st.savedFlashcardBtn
                            : st.saveFlashcardBtn}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleNextOrFinish}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
                      >
                        <span>
                          {currentIndex + 1 < activePack.questions.length
                            ? st.nextQuestionBtn
                            : st.finishLevelBtn}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
                {st.selectLevelHint}
              </p>
            )}
          </section>
        </div>
      )}

      {pdfReaderBook && (
        <BookPdfModal
          book={pdfReaderBook}
          tierLabel={st.tierNames[pdfReaderBook.tierId]}
          language={language}
          onSaveChapterAsNote={onSavePaperAsNote}
          onWatchVideoLesson={(chapIdx) => {
            const targetBook = pdfReaderBook;
            setPdfReaderBook(null);
            setVideoTutorBook(targetBook);
            setVideoTutorChapterIdx(chapIdx);
            setShowAvatarTutor(true);
          }}
          onClose={() => setPdfReaderBook(null)}
        />
      )}

      {showAvatarTutor && (
        <LessonAvatarTutor
          tierId={videoTutorBook?.tierId || tierId}
          tierName={st.tierNames[videoTutorBook?.tierId || tierId]}
          levelNumber={selectedLevel}
          topicTitle={videoTutorBook ? videoTutorBook.title : activePack.levelTitle}
          subject={videoTutorBook?.subjectTag || effectiveSubjectForCurated}
          language={language}
          book={videoTutorBook}
          initialChapterIndex={videoTutorChapterIdx}
          onSaveAsNote={onSavePaperAsNote}
          onStartQuiz={() => {
            const targetBook = videoTutorBook;
            setShowAvatarTutor(false);
            setVideoTutorBook(null);
            if (targetBook) {
              if (targetBook.tierId !== tierId) setTierId(targetBook.tierId);
              handlePracticeBook(targetBook);
            }
          }}
          onClose={() => {
            setShowAvatarTutor(false);
            setVideoTutorBook(null);
          }}
        />
      )}
    </div>
  );
}

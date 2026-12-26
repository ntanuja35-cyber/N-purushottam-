import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Bookmark,
  Brain,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudOff,
  Coins,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FileUp,
  Flame,
  Gamepad2,
  Gift,
  GraduationCap,
  Layers,
  Lightbulb,
  Loader2,
  Play,
  Plus,
  RotateCw,
  Search,
  Shuffle,
  Sparkles,
  Star,
  Target,
  Trash2,
  Trophy,
  Upload,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { LanguageCode, TranslationStrings } from '../i18n/types';
import {
  Deck,
  Flashcard,
  FlashcardDifficulty,
  ReviewRating,
  StudyNote,
} from '../types/study';
import { getCardStatus, previewIntervalLabel } from '../utils/sm2';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  computeFlashcardBadges,
  CORE_FLASHCARD_SUBJECTS,
  exportDeckToCsv,
  exportDeckToJson,
  FlashcardGamificationState,
  getSubjectTheme,
  getTodayISO,
  getYesterdayISO,
  loadFlashcardGamification,
  loadOfflineDecksMap,
  OfflineDeckBundle,
  parseImportedFlashcardsFile,
  removeDeckOffline,
  saveDeckOffline,
  saveFlashcardGamification,
} from '../services/flashcardRewardsService';

export interface FlashcardBatchItem {
  front: string;
  back: string;
  hint?: string;
  example?: string;
  chapter?: string;
  difficulty?: FlashcardDifficulty;
  language?: 'en' | 'te' | 'bilingual';
}

interface FlashcardsViewProps {
  t: TranslationStrings;
  language?: LanguageCode;
  grade?: string;
  studentName?: string;
  studentId?: string;
  notes?: StudyNote[];
  decks: Deck[];
  cards: Flashcard[];
  subjects: string[];
  activeDeckId: string | null;
  initialStudyMode: boolean;
  onSelectDeck: (deckId: string | null, startStudy?: boolean) => void;
  onCreateDeck: (
    title: string,
    subject: string,
    description: string,
    meta?: { chapter?: string; language?: 'en' | 'te' | 'bilingual' }
  ) => string;
  onDeleteDeck: (deckId: string) => void;
  onAddCard: (
    deckId: string,
    front: string,
    back: string,
    hint?: string,
    meta?: {
      example?: string;
      difficulty?: FlashcardDifficulty;
      chapter?: string;
      language?: 'en' | 'te' | 'bilingual';
    }
  ) => void;
  onAddCardsBatch?: (deckId: string, items: FlashcardBatchItem[]) => void;
  onUpdateCard?: (cardId: string, patch: Partial<Flashcard>) => void;
  onDeleteCard: (cardId: string) => void;
  onReviewCard: (cardId: string, rating: ReviewRating) => void;
  onLogReviewSession: (subject: string, cardsReviewed: number) => void;
  onAwardCoins?: (amount: number) => void;
}

type HubSection = 'library' | 'generator' | 'game';
type DeckMode = 'study' | 'exam' | 'manage';
type GenSourceMode = 'topic' | 'text' | 'notes' | 'file';

interface GeneratedPreviewDeck {
  deckTitle: string;
  chapter: string;
  description: string;
  subject: string;
  language: 'en' | 'te' | 'bilingual';
  cards: Array<{
    front: string;
    back: string;
    hint: string;
    example: string;
    difficulty: FlashcardDifficulty;
  }>;
}

interface TutorExplanation {
  simpleExplanation: string;
  stepByStep: string[];
  memoryTrick: string;
  realWorldExample: string;
  teluguSummary: string;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  grade: string;
  xp: number;
  bestBlitzScore: number;
  streak: number;
  masteredCount: number;
  updatedAt: number;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result || '');
      const idx = res.indexOf(',');
      resolve(idx >= 0 ? res.slice(idx + 1) : res);
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function FlashcardsView({
  t,
  language = 'en',
  grade = 'Class 10',
  studentName = 'Student',
  studentId = 'student-local',
  notes = [],
  decks,
  cards,
  subjects,
  activeDeckId,
  initialStudyMode,
  onSelectDeck,
  onCreateDeck,
  onDeleteDeck,
  onAddCard,
  onAddCardsBatch,
  onUpdateCard,
  onDeleteCard,
  onReviewCard,
  onLogReviewSession,
  onAwardCoins,
}: FlashcardsViewProps) {
  const allSubjects = useMemo(() => {
    const set = new Set<string>([...CORE_FLASHCARD_SUBJECTS, ...subjects]);
    return Array.from(set);
  }, [subjects]);

  // Online / Offline connectivity indicator
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [offlineMap, setOfflineMap] = useState<Record<string, OfflineDeckBundle>>(() =>
    loadOfflineDecksMap()
  );

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
      stopNaturalVoice();
    };
  }, []);

  // Merge live workspace decks with offline downloaded decks if offline
  const effectiveDecks = useMemo(() => {
    if (decks.length > 0) return decks;
    return Object.values(offlineMap).map((b) => b.deck);
  }, [decks, offlineMap]);

  const effectiveCards = useMemo(() => {
    if (cards.length > 0) return cards;
    return Object.values(offlineMap).flatMap((b) => b.cards);
  }, [cards, offlineMap]);

  // Persistent Gamification State
  const [stats, setStats] = useState<FlashcardGamificationState>(() =>
    loadFlashcardGamification()
  );
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const updateStats = useCallback(
    (updater: (prev: FlashcardGamificationState) => FlashcardGamificationState) => {
      setStats((prev) => {
        const next = updater(prev);
        saveFlashcardGamification(next);
        return next;
      });
    },
    []
  );

  const recordCardReward = useCallback(
    (isCorrect: boolean, isTelugu: boolean, xpBonus = 0, coinBonus = 0) => {
      const today = getTodayISO();
      const yesterday = getYesterdayISO();
      const gainedXp = (isCorrect ? 10 : 3) + xpBonus;
      const gainedCoins = (isCorrect ? 2 : 0) + coinBonus;

      updateStats((prev) => {
        const sameDay = prev.lastStudyDateISO === today;
        const continued = prev.lastStudyDateISO === yesterday;
        const nextStreak = sameDay ? Math.max(1, prev.streak) : continued ? prev.streak + 1 : 1;
        return {
          ...prev,
          xp: prev.xp + gainedXp,
          coinsEarned: prev.coinsEarned + gainedCoins,
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          lastStudyDateISO: today,
          todayReviewed: sameDay ? prev.todayReviewed + 1 : 1,
          totalReviewed: prev.totalReviewed + 1,
          totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
          teluguCardsStudied: prev.teluguCardsStudied + (isTelugu ? 1 : 0),
        };
      });
      if (gainedCoins > 0) onAwardCoins?.(gainedCoins);
    },
    [onAwardCoins, updateStats]
  );

  // Navigation & Filters
  const [hubSection, setHubSection] = useState<HubSection>('library');
  const [subjectFilter, setSubjectFilter] = useState<string>('__ALL__');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | FlashcardDifficulty>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [onlyDifficult, setOnlyDifficult] = useState(false);
  const [onlyOffline, setOnlyOffline] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Manual New Deck Form
  const [showNewDeckForm, setShowNewDeckForm] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [newDeckSubject, setNewDeckSubject] = useState<string>(allSubjects[0] || 'Mathematics');
  const [newDeckChapter, setNewDeckChapter] = useState('');
  const [newDeckDescription, setNewDeckDescription] = useState('');
  const [newDeckLang, setNewDeckLang] = useState<'en' | 'te' | 'bilingual'>(
    language === 'te' ? 'te' : 'en'
  );
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Active Deck Study / Exam / Manage State
  const [deckMode, setDeckMode] = useState<DeckMode>(initialStudyMode ? 'study' : 'study');
  const [studyQueueIds, setStudyQueueIds] = useState<string[]>([]);
  const [studyIndex, setStudyIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [studyFilterLabel, setStudyFilterLabel] = useState<string>('Smart Queue');
  const [isVirtualDeck, setIsVirtualDeck] = useState<boolean>(false);
  const [virtualDeckTitle, setVirtualDeckTitle] = useState<string>('');

  // Exam Revision Tracking
  const [examGotItIds, setExamGotItIds] = useState<Record<string, boolean>>({});
  const [examSeconds, setExamSeconds] = useState(0);

  // TTS state
  const [isSpeaking, setIsSpeaking] = useState(false);

  // AI Tutor Explanation state
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorExplain, setTutorExplain] = useState<TutorExplanation | null>(null);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [tutorLang, setTutorLang] = useState<'en' | 'te' | 'bilingual'>(
    language === 'te' ? 'te' : 'bilingual'
  );
  const [tutorFollowUp, setTutorFollowUp] = useState('');

  // Manual Add Card Form
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newHint, setNewHint] = useState('');
  const [newExample, setNewExample] = useState('');
  const [newDifficulty, setNewDifficulty] = useState<FlashcardDifficulty>('medium');

  // AI Generator State
  const [genSource, setGenSource] = useState<GenSourceMode>('topic');
  const [genSubject, setGenSubject] = useState<string>('Mathematics');
  const [genChapter, setGenChapter] = useState<string>('');
  const [genTopic, setGenTopic] = useState<string>('');
  const [genGrade, setGenGrade] = useState<string>(grade || 'Class 10');
  const [genDifficulty, setGenDifficulty] = useState<'mixed' | FlashcardDifficulty>('mixed');
  const [genCount, setGenCount] = useState<number>(8);
  const [genLang, setGenLang] = useState<'en' | 'te' | 'bilingual'>(
    language === 'te' ? 'te' : 'en'
  );
  const [genText, setGenText] = useState<string>('');
  const [selectedNoteId, setSelectedNoteId] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    base64?: string;
    textContent?: string;
  } | null>(null);
  const [targetSaveDeckId, setTargetSaveDeckId] = useState<string>('__NEW__');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [genPreview, setGenPreview] = useState<GeneratedPreviewDeck | null>(null);

  // Game Arena (Speed Blitz Competition & Leaderboard)
  const [blitzDeckId, setBlitzDeckId] = useState<string>('__ALL__');
  const [blitzDuration, setBlitzDuration] = useState<number>(60);
  const [blitzActive, setBlitzActive] = useState(false);
  const [blitzFinished, setBlitzFinished] = useState(false);
  const [blitzTimeLeft, setBlitzTimeLeft] = useState(60);
  const [blitzCards, setBlitzCards] = useState<Flashcard[]>([]);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzOptions, setBlitzOptions] = useState<string[]>([]);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzCombo, setBlitzCombo] = useState(0);
  const [blitzCorrect, setBlitzCorrect] = useState(0);
  const [blitzAttempted, setBlitzAttempted] = useState(0);
  const [blitzFeedback, setBlitzFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [lbLoading, setLbLoading] = useState(false);

  const now = Date.now();
  const activeDeck = effectiveDecks.find((d) => d.id === activeDeckId) || null;
  const deckCards = activeDeck ? effectiveCards.filter((c) => c.deckId === activeDeck.id) : [];

  const masteredCount = useMemo(
    () => effectiveCards.filter((c) => getCardStatus(c) === 'Mastered').length,
    [effectiveCards]
  );
  const dueTotalCount = useMemo(
    () => effectiveCards.filter((c) => c.nextReviewAt <= now).length,
    [effectiveCards, now]
  );
  const difficultTotalCount = useMemo(
    () =>
      effectiveCards.filter(
        (c) => (c.lapses ?? 0) > 0 || c.easeFactor < 2.2 || c.difficulty === 'hard'
      ).length,
    [effectiveCards]
  );
  const bookmarkedTotalCount = useMemo(
    () => effectiveCards.filter((c) => Boolean(c.bookmarked)).length,
    [effectiveCards]
  );

  const badges = useMemo(
    () => computeFlashcardBadges(stats, masteredCount, bookmarkedTotalCount),
    [bookmarkedTotalCount, masteredCount, stats]
  );

  const level = Math.floor(stats.xp / 150) + 1;
  const levelProgressPct = Math.round(((stats.xp % 150) / 150) * 100);
  const todayISO = getTodayISO();
  const dailyChallengeDone = stats.todayReviewed >= stats.dailyGoal;
  const dailyChallengeClaimed = stats.dailyClaimedDateISO === todayISO;

  // Fetch leaderboard when opening Game Arena
  const fetchLeaderboard = useCallback(async () => {
    setLbLoading(true);
    try {
      const resp = await fetch('/api/flashcards/leaderboard');
      if (resp.ok) {
        const data = (await resp.json()) as { entries?: LeaderboardEntry[] };
        if (Array.isArray(data.entries)) setLeaderboard(data.entries);
      }
    } catch {
      // ignore offline
    } finally {
      setLbLoading(false);
    }
  }, []);

  const syncScoreToLeaderboard = useCallback(
    async (xpVal: number, blitzVal: number, streakVal: number) => {
      try {
        const resp = await fetch('/api/flashcards/leaderboard', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: studentId || 'student-local',
            name: studentName || 'Student',
            grade: grade || 'Class 10',
            xp: xpVal,
            bestBlitzScore: blitzVal,
            streak: streakVal,
            masteredCount,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { entries?: LeaderboardEntry[] };
          if (Array.isArray(data.entries)) setLeaderboard(data.entries);
          showToast('Score synced to live Leaderboard!');
        }
      } catch {
        showToast('Offline — score saved locally.');
      }
    },
    [grade, masteredCount, showToast, studentId, studentName]
  );

  useEffect(() => {
    if (hubSection === 'game' && !activeDeck && !isVirtualDeck) {
      void fetchLeaderboard();
    }
  }, [activeDeck, fetchLeaderboard, hubSection, isVirtualDeck]);

  // Launch a study or exam queue
  const launchQueue = useCallback(
    (
      targetCards: Flashcard[],
      mode: DeckMode,
      label: string,
      options?: { shuffle?: boolean; virtualTitle?: string }
    ) => {
      stopNaturalVoice();
      setIsSpeaking(false);
      const ordered = options?.shuffle ? shuffleArray(targetCards) : targetCards;
      setStudyQueueIds(ordered.map((c) => c.id));
      setStudyIndex(0);
      setIsFlipped(false);
      setShowHint(false);
      setReviewedCount(0);
      setSessionDone(ordered.length === 0);
      setStudyFilterLabel(label);
      setTutorExplain(null);
      setTutorError(null);
      setTutorFollowUp('');
      setDeckMode(mode);
      if (mode === 'exam') {
        setExamGotItIds({});
        setExamSeconds(0);
      }
      if (options?.virtualTitle) {
        setIsVirtualDeck(true);
        setVirtualDeckTitle(options.virtualTitle);
      } else {
        setIsVirtualDeck(false);
        setVirtualDeckTitle('');
      }
    },
    []
  );

  const startDeckStudy = useCallback(
    (deckId: string, mode: DeckMode = 'study', filter: 'due' | 'all' | 'difficult' | 'bookmarked' = 'due') => {
      const list = effectiveCards.filter((c) => c.deckId === deckId);
      let selected = list;
      let label = 'All Cards';
      if (filter === 'due') {
        const due = list.filter((c) => c.nextReviewAt <= Date.now());
        selected = due.length > 0 ? due : list;
        label = due.length > 0 ? `Due Now (${due.length})` : 'Practice All';
      } else if (filter === 'difficult') {
        selected = list.filter(
          (c) => (c.lapses ?? 0) > 0 || c.easeFactor < 2.2 || c.difficulty === 'hard'
        );
        label = 'Difficult & Forgotten';
      } else if (filter === 'bookmarked') {
        selected = list.filter((c) => Boolean(c.bookmarked));
        label = 'Bookmarked';
      }
      onSelectDeck(deckId, mode !== 'manage');
      launchQueue(selected, mode, label);
    },
    [effectiveCards, launchQueue, onSelectDeck]
  );

  useEffect(() => {
    if (activeDeckId && !isVirtualDeck) {
      const list = effectiveCards.filter((c) => c.deckId === activeDeckId);
      const due = list.filter((c) => c.nextReviewAt <= Date.now());
      const selected = due.length > 0 ? due : list;
      setStudyQueueIds(selected.map((c) => c.id));
      setStudyIndex(0);
      setIsFlipped(false);
      setShowHint(false);
      setReviewedCount(0);
      setSessionDone(selected.length === 0);
      setDeckMode(initialStudyMode ? 'study' : 'study');
      setStudyFilterLabel(due.length > 0 ? `Due Now (${due.length})` : 'All Cards');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDeckId]);

  // Exam timer tick
  useEffect(() => {
    if ((!activeDeck && !isVirtualDeck) || deckMode !== 'exam' || sessionDone) return;
    const id = window.setInterval(() => setExamSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeDeck, deckMode, isVirtualDeck, sessionDone]);

  const currentCardId = studyQueueIds[studyIndex];
  const currentCard = effectiveCards.find((c) => c.id === currentCardId) || null;
  const currentCardDeck = currentCard
    ? effectiveDecks.find((d) => d.id === currentCard.deckId) || activeDeck
    : activeDeck;
  const activeTheme = getSubjectTheme(currentCardDeck?.subject || 'Mathematics');

  const handleSpeakCard = (text: string) => {
    if (isSpeaking) {
      stopNaturalVoice();
      setIsSpeaking(false);
      return;
    }
    const hasTe = /[\u0C00-\u0C7F]/.test(text);
    const langHint = hasTe ? 'te' : currentCard?.language === 'te' ? 'te' : 'en';
    void speakClearVoice(text, {
      language: langHint,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleToggleBookmark = (card: Flashcard) => {
    if (!onUpdateCard) return;
    const next = !card.bookmarked;
    onUpdateCard(card.id, { bookmarked: next });
    showToast(next ? 'Added to Bookmarked favourites ★' : 'Removed from bookmarks');
  };

  const handleChangeDifficulty = (card: Flashcard, diff: FlashcardDifficulty) => {
    onUpdateCard?.(card.id, { difficulty: diff });
  };

  const handlePrevCard = () => {
    if (studyIndex <= 0) return;
    stopNaturalVoice();
    setIsSpeaking(false);
    setStudyIndex((i) => i - 1);
    setIsFlipped(false);
    setShowHint(false);
    setTutorExplain(null);
    setTutorError(null);
  };

  const handleNextCard = () => {
    if (studyIndex + 1 >= studyQueueIds.length) return;
    stopNaturalVoice();
    setIsSpeaking(false);
    setStudyIndex((i) => i + 1);
    setIsFlipped(false);
    setShowHint(false);
    setTutorExplain(null);
    setTutorError(null);
  };

  const handleShuffleQueue = () => {
    setStudyQueueIds((prev) => shuffleArray(prev));
    setStudyIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setTutorExplain(null);
    showToast('Flashcards shuffled!');
  };

  const handleRateCard = (rating: ReviewRating) => {
    if (!currentCard) return;
    stopNaturalVoice();
    setIsSpeaking(false);
    onReviewCard(currentCard.id, rating);

    const isTelugu =
      currentCard.language === 'te' ||
      currentCard.language === 'bilingual' ||
      /[\u0C00-\u0C7F]/.test(currentCard.front + currentCard.back);
    recordCardReward(rating !== 'again', isTelugu);

    const nextCount = reviewedCount + 1;
    setReviewedCount(nextCount);

    // Automatically repeat forgotten cards inside the current study session!
    const updatedQueue =
      rating === 'again' ? [...studyQueueIds, currentCard.id] : studyQueueIds;
    if (rating === 'again') {
      setStudyQueueIds(updatedQueue);
      showToast('Card marked difficult — we will repeat it shortly!');
    }

    if (studyIndex + 1 >= updatedQueue.length) {
      setSessionDone(true);
      onLogReviewSession(currentCardDeck?.subject || 'General', nextCount);
    } else {
      setStudyIndex((i) => i + 1);
      setIsFlipped(false);
      setShowHint(false);
      setTutorExplain(null);
      setTutorError(null);
    }
  };

  const handleExamMark = (gotIt: boolean) => {
    if (!currentCard) return;
    stopNaturalVoice();
    setIsSpeaking(false);
    setExamGotItIds((prev) => ({ ...prev, [currentCard.id]: gotIt }));
    onReviewCard(currentCard.id, gotIt ? 'good' : 'again');
    const isTelugu = /[\u0C00-\u0C7F]/.test(currentCard.front + currentCard.back);
    recordCardReward(gotIt, isTelugu);
    setReviewedCount((c) => c + 1);

    if (studyIndex + 1 >= studyQueueIds.length) {
      setSessionDone(true);
      updateStats((prev) => ({ ...prev, examRevisionsDone: prev.examRevisionsDone + 1 }));
      onLogReviewSession(currentCardDeck?.subject || 'Exam Revision', reviewedCount + 1);
    } else {
      setStudyIndex((i) => i + 1);
      setIsFlipped(false);
      setShowHint(false);
      setTutorExplain(null);
    }
  };

  // Keyboard shortcuts for fast flipping & rating
  useEffect(() => {
    if ((!activeDeck && !isVirtualDeck) || deckMode === 'manage' || sessionDone || !currentCard) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === 'ArrowLeft') {
        handlePrevCard();
      } else if (e.key === 'ArrowRight') {
        handleNextCard();
      } else if (isFlipped && deckMode === 'study') {
        if (e.key === '1') handleRateCard('again');
        if (e.key === '2') handleRateCard('hard');
        if (e.key === '3') handleRateCard('good');
        if (e.key === '4') handleRateCard('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDeck, isVirtualDeck, deckMode, sessionDone, currentCard, isFlipped, studyIndex, studyQueueIds]);

  const handleExplainWithTutor = async (customFollowUp?: string) => {
    if (!currentCard) return;
    setTutorLoading(true);
    setTutorError(null);
    try {
      const resp = await fetch('/api/flashcards/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          front: currentCard.front,
          back: currentCard.back,
          subject: currentCardDeck?.subject || 'General',
          grade,
          language: tutorLang,
          followUpQuestion: customFollowUp || tutorFollowUp.trim(),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as TutorExplanation & { error?: string };
      if (!resp.ok || !data.simpleExplanation) {
        throw new Error(data.error || 'Could not load AI explanation.');
      }
      setTutorExplain(data);
      if (customFollowUp || tutorFollowUp.trim()) setTutorFollowUp('');
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
    } finally {
      setTutorLoading(false);
    }
  };

  // --- AI Flashcard Generator Handlers ---
  const handlePickGeneratorFile = async (file: File | undefined) => {
    if (!file) return;
    setGenError(null);
    const isText =
      file.type.startsWith('text/') || /\.(txt|md|csv)$/i.test(file.name);
    if (isText) {
      const textContent = await file.text();
      setUploadedFile({ name: file.name, mimeType: 'text/plain', textContent });
      return;
    }
    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setGenError('Please upload a PDF, PNG, JPEG, WEBP, or TXT/MD file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setGenError('File must be smaller than 10 MB.');
      return;
    }
    const base64 = await fileToBase64(file);
    setUploadedFile({ name: file.name, mimeType: file.type, base64 });
  };

  const handleGenerateFlashcards = async () => {
    setGenError(null);
    let sourceText = '';
    if (genSource === 'text') {
      sourceText = genText.trim();
      if (!sourceText) {
        setGenError('Paste your textbook paragraph or study notes first.');
        return;
      }
    } else if (genSource === 'notes') {
      const chosen = notes.find((n) => n.id === selectedNoteId);
      if (!chosen) {
        setGenError('Select one of your saved StudyFlow notes.');
        return;
      }
      sourceText = `Note Title: ${chosen.title}\nSubject: ${chosen.subject}\nCues: ${chosen.cues}\nBody:\n${chosen.body}\nSummary: ${chosen.summary}`;
    } else if (genSource === 'file') {
      if (!uploadedFile) {
        setGenError('Upload a PDF, textbook photo, or text file first.');
        return;
      }
      if (uploadedFile.textContent) sourceText = uploadedFile.textContent;
    } else if (!genTopic.trim() && !genChapter.trim()) {
      setGenError('Enter a topic or chapter name to generate flashcards.');
      return;
    }

    setIsGenerating(true);
    try {
      const resp = await fetch('/api/flashcards/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: genSubject,
          chapter: genChapter.trim(),
          topic: genTopic.trim(),
          grade: genGrade,
          difficulty: genDifficulty,
          count: genCount,
          language: genLang,
          sourceText,
          fileBase64: genSource === 'file' ? uploadedFile?.base64 || '' : '',
          fileMimeType: genSource === 'file' ? uploadedFile?.mimeType || '' : '',
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as GeneratedPreviewDeck & {
        error?: string;
      };
      if (!resp.ok || !Array.isArray(data.cards) || data.cards.length === 0) {
        throw new Error(data.error || 'Failed to generate flashcards.');
      }
      setGenPreview(data);
      updateStats((prev) => ({
        ...prev,
        xp: prev.xp + 25,
        coinsEarned: prev.coinsEarned + 10,
        aiDecksGenerated: prev.aiDecksGenerated + 1,
      }));
      onAwardCoins?.(10);
      showToast(`Generated ${data.cards.length} AI flashcards! (+25 XP, +10 coins)`);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate flashcards.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveGeneratedDeck = (startImmediately: boolean) => {
    if (!genPreview || genPreview.cards.length === 0) return;
    const deckId =
      targetSaveDeckId !== '__NEW__' && effectiveDecks.some((d) => d.id === targetSaveDeckId)
        ? targetSaveDeckId
        : onCreateDeck(genPreview.deckTitle, genPreview.subject, genPreview.description, {
            chapter: genPreview.chapter || genChapter.trim() || undefined,
            language: genPreview.language,
          });

    const batch: FlashcardBatchItem[] = genPreview.cards.map((c) => ({
      front: c.front,
      back: c.back,
      hint: c.hint || undefined,
      example: c.example || undefined,
      chapter: genPreview.chapter || genChapter.trim() || undefined,
      difficulty: c.difficulty,
      language: genPreview.language,
    }));

    if (onAddCardsBatch) {
      onAddCardsBatch(deckId, batch);
    } else {
      batch.forEach((item) =>
        onAddCard(deckId, item.front, item.back, item.hint, {
          example: item.example,
          difficulty: item.difficulty,
          chapter: item.chapter,
          language: item.language,
        })
      );
    }

    showToast(`Saved ${batch.length} flashcards permanently!`);
    setGenPreview(null);
    setHubSection('library');
    onSelectDeck(deckId, startImmediately);
  };

  // --- Import JSON / CSV Deck ---
  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const content = await file.text();
      const parsed = parseImportedFlashcardsFile(file.name, content);
      if (parsed.cards.length === 0) {
        showToast('No valid flashcards found in that file.');
        return;
      }
      const deckId = onCreateDeck(parsed.title, parsed.subject, parsed.description, {
        chapter: parsed.chapter,
      });
      if (onAddCardsBatch) {
        onAddCardsBatch(deckId, parsed.cards);
      } else {
        parsed.cards.forEach((c) =>
          onAddCard(deckId, c.front, c.back, c.hint, {
            example: c.example,
            difficulty: c.difficulty,
          })
        );
      }
      showToast(`Imported "${parsed.title}" (${parsed.cards.length} cards)!`);
    } catch {
      showToast('Could not parse file. Use JSON or CSV (Front,Back,Hint).');
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  // --- Offline Toggle ---
  const handleToggleOfflineDeck = (deck: Deck) => {
    if (offlineMap[deck.id]) {
      setOfflineMap(removeDeckOffline(deck.id));
      showToast(`Removed "${deck.title}" from offline storage.`);
    } else {
      const list = effectiveCards.filter((c) => c.deckId === deck.id);
      setOfflineMap(saveDeckOffline(deck, list));
      showToast(`Downloaded "${deck.title}" for offline access!`);
    }
  };

  // --- Daily Challenge Claim ---
  const handleClaimDailyBonus = () => {
    if (!dailyChallengeDone || dailyChallengeClaimed) return;
    updateStats((prev) => ({
      ...prev,
      xp: prev.xp + 50,
      coinsEarned: prev.coinsEarned + 25,
      dailyClaimedDateISO: todayISO,
    }));
    onAwardCoins?.(25);
    showToast('Daily Challenge Completed! +50 XP & +25 Coins claimed!');
  };

  // --- Speed Blitz Competition Logic ---
  const buildBlitzOptions = useCallback(
    (card: Flashcard, pool: Flashcard[]): string[] => {
      const distractors = shuffleArray(
        pool.filter((c) => c.id !== card.id && c.back.trim() !== card.back.trim())
      )
        .slice(0, 3)
        .map((c) => c.back.trim());
      return shuffleArray([card.back.trim(), ...distractors]);
    },
    []
  );

  const startSpeedBlitz = (deckIdOverride?: string) => {
    const targetId = deckIdOverride ?? blitzDeckId;
    const pool =
      targetId === '__ALL__'
        ? effectiveCards
        : effectiveCards.filter((c) => c.deckId === targetId);
    if (pool.length < 2) {
      showToast('Need at least 2 flashcards to launch Speed Blitz!');
      return;
    }
    const shuffled = shuffleArray(pool);
    setBlitzDeckId(targetId);
    setBlitzCards(shuffled);
    setBlitzIdx(0);
    setBlitzOptions(buildBlitzOptions(shuffled[0], effectiveCards.length >= 4 ? effectiveCards : pool));
    setBlitzScore(0);
    setBlitzCombo(0);
    setBlitzCorrect(0);
    setBlitzAttempted(0);
    setBlitzFeedback(null);
    setBlitzTimeLeft(blitzDuration);
    setBlitzFinished(false);
    setBlitzActive(true);
    setHubSection('game');
    onSelectDeck(null);
    setIsVirtualDeck(false);
  };

  useEffect(() => {
    if (!blitzActive) return;
    if (blitzTimeLeft <= 0) {
      setBlitzActive(false);
      setBlitzFinished(true);
      const earnedCoins = Math.max(5, Math.floor(blitzScore / 20));
      const earnedXp = Math.max(10, Math.floor(blitzScore / 2));
      let nextXp = stats.xp + earnedXp;
      let nextBest = Math.max(stats.bestBlitzScore, blitzScore);
      let nextStreak = Math.max(1, stats.streak);
      updateStats((prev) => {
        nextXp = prev.xp + earnedXp;
        nextBest = Math.max(prev.bestBlitzScore, blitzScore);
        nextStreak = Math.max(1, prev.streak);
        return {
          ...prev,
          xp: nextXp,
          coinsEarned: prev.coinsEarned + earnedCoins,
          bestBlitzScore: nextBest,
          blitzGamesPlayed: prev.blitzGamesPlayed + 1,
          lastStudyDateISO: getTodayISO(),
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      });
      onAwardCoins?.(earnedCoins);
      void syncScoreToLeaderboard(nextXp, nextBest, nextStreak);
      return;
    }
    const id = window.setInterval(() => setBlitzTimeLeft((tLeft) => tLeft - 1), 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blitzActive, blitzTimeLeft]);

  const handleBlitzAnswer = (chosenBack: string) => {
    if (!blitzActive || blitzFeedback) return;
    const card = blitzCards[blitzIdx];
    if (!card) return;
    const isCorrect = chosenBack.trim() === card.back.trim();
    setBlitzAttempted((a) => a + 1);
    if (isCorrect) {
      const nextCombo = blitzCombo + 1;
      const mult = Math.min(4, 1 + Math.floor(nextCombo / 3));
      setBlitzCombo(nextCombo);
      setBlitzCorrect((c) => c + 1);
      setBlitzScore((s) => s + 20 * mult);
      setBlitzFeedback('correct');
    } else {
      setBlitzCombo(0);
      setBlitzFeedback('wrong');
      onReviewCard(card.id, 'again');
    }
    window.setTimeout(() => {
      const nextIdx = (blitzIdx + 1) % blitzCards.length;
      const nextPool = nextIdx === 0 ? shuffleArray(blitzCards) : blitzCards;
      if (nextIdx === 0) setBlitzCards(nextPool);
      setBlitzIdx(nextIdx);
      setBlitzOptions(
        buildBlitzOptions(nextPool[nextIdx], effectiveCards.length >= 4 ? effectiveCards : nextPool)
      );
      setBlitzFeedback(null);
    }, 420);
  };

  // --- Filtered Library Decks ---
  const filteredDecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return effectiveDecks.filter((deck) => {
      if (subjectFilter !== '__ALL__' && deck.subject.toLowerCase() !== subjectFilter.toLowerCase()) {
        return false;
      }
      if (onlyOffline && !offlineMap[deck.id]) return false;
      const dCards = effectiveCards.filter((c) => c.deckId === deck.id);
      if (onlyBookmarked && !dCards.some((c) => c.bookmarked)) return false;
      if (
        onlyDifficult &&
        !dCards.some((c) => (c.lapses ?? 0) > 0 || c.easeFactor < 2.2 || c.difficulty === 'hard')
      ) {
        return false;
      }
      if (difficultyFilter !== 'all' && !dCards.some((c) => (c.difficulty || 'medium') === difficultyFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        deck.title.toLowerCase().includes(q) ||
        deck.subject.toLowerCase().includes(q) ||
        (deck.chapter || '').toLowerCase().includes(q) ||
        deck.description.toLowerCase().includes(q) ||
        dCards.some(
          (c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q)
        )
      );
    });
  }, [
    difficultyFilter,
    effectiveCards,
    effectiveDecks,
    offlineMap,
    onlyBookmarked,
    onlyDifficult,
    onlyOffline,
    searchQuery,
    subjectFilter,
  ]);

  const handleCreateManualDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTitle.trim()) return;
    const id = onCreateDeck(
      newDeckTitle.trim(),
      newDeckSubject || 'Mathematics',
      newDeckDescription.trim() || `${newDeckSubject} study flashcards`,
      {
        chapter: newDeckChapter.trim() || undefined,
        language: newDeckLang,
      }
    );
    setNewDeckTitle('');
    setNewDeckChapter('');
    setNewDeckDescription('');
    setShowNewDeckForm(false);
    onSelectDeck(id, false);
    setDeckMode('manage');
    showToast('Deck created! Add cards or use AI Generator.');
  };

  const handleAddManualCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeck || !newFront.trim() || !newBack.trim()) return;
    onAddCard(activeDeck.id, newFront.trim(), newBack.trim(), newHint.trim() || undefined, {
      example: newExample.trim() || undefined,
      difficulty: newDifficulty,
      chapter: activeDeck.chapter,
      language: activeDeck.language || 'en',
    });
    setNewFront('');
    setNewBack('');
    setNewHint('');
    setNewExample('');
    showToast('Flashcard saved!');
  };

  // =========================================================================
  // RENDER: ACTIVE DECK / VIRTUAL SMART QUEUE VIEW (3D FLIP / EXAM / MANAGE)
  // =========================================================================
  if (activeDeck || isVirtualDeck) {
    const headerTitle = isVirtualDeck ? virtualDeckTitle : activeDeck!.title;
    const headerSubject = isVirtualDeck ? 'Smart Mix' : activeDeck!.subject;
    const headerChapter = isVirtualDeck ? '' : activeDeck?.chapter || '';
    const progressPct =
      studyQueueIds.length > 0
        ? Math.min(100, Math.round(((studyIndex + (sessionDone ? 1 : 0)) / studyQueueIds.length) * 100))
        : 0;
    const examGotCount = Object.values(examGotItIds).filter(Boolean).length;
    const examPct =
      studyQueueIds.length > 0 ? Math.round((examGotCount / studyQueueIds.length) * 100) : 0;

    return (
      <div className="space-y-5">
        {toast && (
          <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Header */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                stopNaturalVoice();
                setIsSpeaking(false);
                setIsVirtualDeck(false);
                onSelectDeck(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.flashcards.allDecksBtn}</span>
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white truncate">
                  {headerTitle}
                </h2>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${activeTheme.badgeBg}`}>
                  {headerSubject}
                </span>
                {headerChapter && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    · {headerChapter}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {studyFilterLabel} · {studyQueueIds.length} cards in session
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isVirtualDeck && activeDeck && (
              <>
                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => startDeckStudy(activeDeck.id, 'study', 'due')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      deckMode === 'study'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    3D Study
                  </button>
                  <button
                    type="button"
                    onClick={() => startDeckStudy(activeDeck.id, 'exam', 'all')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      deckMode === 'exam'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Exam Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeckMode('manage')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      deckMode === 'manage'
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    Cards ({deckCards.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleOfflineDeck(activeDeck)}
                  title={offlineMap[activeDeck.id] ? 'Saved offline' : 'Download for offline access'}
                  className={`p-2 rounded-xl border text-xs transition-colors ${
                    offlineMap[activeDeck.id]
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {offlineMap[activeDeck.id] ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => exportDeckToJson(activeDeck, deckCards)}
                  title="Export JSON"
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <FileText className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => exportDeckToCsv(activeDeck, deckCards)}
                  title="Export CSV"
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => startSpeedBlitz(activeDeck.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 text-white text-xs font-semibold hover:brightness-110"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Blitz</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* STUDY OR EXAM REVISION MODE */}
        {(deckMode === 'study' || deckMode === 'exam') && (
          <div className="space-y-4">
            {/* Sub-filter & progress strip */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {!isVirtualDeck && activeDeck && (
                  <>
                    <button
                      type="button"
                      onClick={() => startDeckStudy(activeDeck.id, deckMode, 'all')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400"
                    >
                      All ({deckCards.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => startDeckStudy(activeDeck.id, deckMode, 'difficult')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300"
                    >
                      Difficult (
                      {
                        deckCards.filter(
                          (c) => (c.lapses ?? 0) > 0 || c.easeFactor < 2.2 || c.difficulty === 'hard'
                        ).length
                      }
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => startDeckStudy(activeDeck.id, deckMode, 'bookmarked')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                    >
                      ★ Bookmarked ({deckCards.filter((c) => c.bookmarked).length})
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleShuffleQueue}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>Shuffle</span>
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
                {deckMode === 'exam' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 font-semibold">
                    <Clock className="w-3 h-3" />
                    {String(Math.floor(examSeconds / 60)).padStart(2, '0')}:
                    {String(examSeconds % 60).padStart(2, '0')}
                  </span>
                )}
                <span>
                  {studyQueueIds.length > 0 ? Math.min(studyIndex + 1, studyQueueIds.length) : 0} /{' '}
                  {studyQueueIds.length}
                </span>
              </div>
            </div>

            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full bg-gradient-to-r ${activeTheme.gradient} transition-all duration-300`}
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {sessionDone || !currentCard ? (
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-4 shadow-sm max-w-xl mx-auto">
                <div className="w-16 h-16 rounded-2xl mx-auto bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg">
                  <Trophy className="w-8 h-8" />
                </div>
                <h3 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                  {studyQueueIds.length === 0
                    ? 'No cards match this filter'
                    : deckMode === 'exam'
                    ? `Exam Readiness: ${examPct}%`
                    : 'Session Complete!'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {studyQueueIds.length === 0
                    ? 'Try switching to All Cards or add new flashcards with the AI Generator.'
                    : deckMode === 'exam'
                    ? `You knew ${examGotCount} of ${studyQueueIds.length} cards in ${examSeconds}s. Keep revising missed cards for 100% confidence.`
                    : `Awesome work! You reviewed ${reviewedCount} cards and earned XP + Coins toward your daily streak.`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {!isVirtualDeck && activeDeck && (
                    <button
                      type="button"
                      onClick={() => startDeckStudy(activeDeck.id, deckMode, 'all')}
                      className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      Review All Cards Again
                    </button>
                  )}
                  {!isVirtualDeck && activeDeck && (
                    <button
                      type="button"
                      onClick={() => startSpeedBlitz(activeDeck.id)}
                      className="px-4 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-semibold"
                    >
                      Play Speed Blitz
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setIsVirtualDeck(false);
                      onSelectDeck(null);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                  >
                    Back to Decks
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-4">
                {/* 3D Flipping Interactive Flashcard */}
                <div className="perspective-1200">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setIsFlipped((f) => !f)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setIsFlipped((f) => !f);
                    }}
                    className={`relative w-full min-h-[340px] sm:min-h-[380px] transition-transform duration-500 preserve-3d cursor-pointer ${
                      isFlipped ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* FRONT FACE */}
                    <div
                      className={`absolute inset-0 backface-hidden rounded-3xl p-6 sm:p-8 flex flex-col justify-between text-white shadow-xl bg-gradient-to-br ${activeTheme.gradient} border border-white/20`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-white/20 backdrop-blur text-[11px] font-bold uppercase tracking-wider">
                            Question · {activeTheme.shortTag}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-black/25 text-[10px] font-semibold uppercase">
                            {currentCard.difficulty || 'medium'}
                          </span>
                          {(currentCard.lapses ?? 0) > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-500/80 text-[10px] font-bold">
                              Forgotten ×{currentCard.lapses}
                            </span>
                          )}
                        </div>
                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleSpeakCard(currentCard.front)}
                            title="Listen pronunciation"
                            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-4 h-4" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(currentCard)}
                            title="Bookmark favourite"
                            className={`p-2 rounded-xl transition-colors ${
                              currentCard.bookmarked
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-white/15 hover:bg-white/25 text-white'
                            }`}
                          >
                            <Star
                              className="w-4 h-4"
                              fill={currentCard.bookmarked ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="my-6 text-center space-y-4">
                        <p className="text-xl sm:text-2xl font-display font-bold leading-snug text-balance whitespace-pre-wrap">
                          {currentCard.front}
                        </p>
                        {showHint && currentCard.hint && (
                          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-black/25 backdrop-blur text-xs text-white/95 max-w-lg">
                            <Lightbulb className="w-4 h-4 text-amber-300 shrink-0" />
                            <span>{currentCard.hint}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-white/85">
                        <div onClick={(e) => e.stopPropagation()}>
                          {currentCard.hint ? (
                            <button
                              type="button"
                              onClick={() => setShowHint((h) => !h)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 font-semibold"
                            >
                              <Lightbulb className="w-3.5 h-3.5" />
                              <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
                            </button>
                          ) : (
                            <span />
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Tap or press Space to reveal answer</span>
                        </span>
                      </div>
                    </div>

                    {/* BACK FACE */}
                    <div
                      className={`absolute inset-0 backface-hidden rotate-y-180 rounded-3xl p-6 sm:p-8 flex flex-col justify-between text-white shadow-xl bg-gradient-to-br ${activeTheme.backGradient} border border-white/15`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold uppercase tracking-wider">
                          Answer
                        </span>
                        <div
                          className="flex items-center gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {(['easy', 'medium', 'hard'] as FlashcardDifficulty[]).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => handleChangeDifficulty(currentCard, lvl)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase transition-colors ${
                                (currentCard.difficulty || 'medium') === lvl
                                  ? 'bg-white text-slate-900'
                                  : 'bg-white/10 text-white/70 hover:bg-white/20'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => handleSpeakCard(currentCard.back)}
                            title="Pronounce answer"
                            className="p-2 rounded-xl bg-white/15 hover:bg-white/25"
                          >
                            {isSpeaking ? (
                              <VolumeX className="w-4 h-4" />
                            ) : (
                              <Volume2 className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBookmark(currentCard)}
                            className={`p-2 rounded-xl ${
                              currentCard.bookmarked
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-white/15 hover:bg-white/25 text-white'
                            }`}
                          >
                            <Star
                              className="w-4 h-4"
                              fill={currentCard.bookmarked ? 'currentColor' : 'none'}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="my-5 text-center space-y-3 overflow-y-auto max-h-[210px] px-1">
                        <p className="text-lg sm:text-xl font-semibold leading-relaxed whitespace-pre-wrap">
                          {currentCard.back}
                        </p>
                        {currentCard.example && (
                          <div className="inline-block text-left px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-slate-100 max-w-xl">
                            <span className="font-bold text-cyan-300">Example: </span>
                            {currentCard.example}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-white/75">
                        <span>Status: {getCardStatus(currentCard)}</span>
                        <span className="inline-flex items-center gap-1">
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>Tap to flip back</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Prev / Flip / Next + AI Tutor Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <button
                    type="button"
                    disabled={studyIndex === 0}
                    onClick={handlePrevCard}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsFlipped((f) => !f)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isFlipped ? 'Show Question' : 'Reveal Answer'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={tutorLoading}
                      onClick={() => void handleExplainWithTutor()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:brightness-110 disabled:opacity-50 text-white text-xs font-bold"
                    >
                      {tutorLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Brain className="w-3.5 h-3.5" />
                      )}
                      <span>Explain with AI Tutor</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={studyIndex + 1 >= studyQueueIds.length}
                    onClick={handleNextCard}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Rating Controls */}
                {isFlipped && deckMode === 'study' && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    {(
                      [
                        {
                          rating: 'again' as ReviewRating,
                          label: 'Again (Repeat)',
                          style:
                            'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 hover:bg-rose-100',
                          keyHint: '1',
                        },
                        {
                          rating: 'hard' as ReviewRating,
                          label: 'Hard',
                          style:
                            'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 hover:bg-amber-100',
                          keyHint: '2',
                        },
                        {
                          rating: 'good' as ReviewRating,
                          label: 'Good (+10 XP)',
                          style:
                            'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200 hover:bg-sky-100',
                          keyHint: '3',
                        },
                        {
                          rating: 'easy' as ReviewRating,
                          label: 'Easy (+10 XP)',
                          style:
                            'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100',
                          keyHint: '4',
                        },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        type="button"
                        onClick={() => handleRateCard(btn.rating)}
                        className={`p-3 rounded-2xl border text-center transition-colors ${btn.style}`}
                      >
                        <div className="text-xs font-bold">
                          [{btn.keyHint}] {btn.label}
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {previewIntervalLabel(currentCard, btn.rating, t.flashcards)}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {deckMode === 'exam' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleExamMark(false)}
                      className="py-3 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-200 text-xs font-bold hover:bg-rose-100"
                    >
                      Needs More Revision
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExamMark(true)}
                      className="py-3 rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Got It Confidently ✓
                    </button>
                  </div>
                )}

                {/* AI Tutor Explanation Card */}
                {(tutorExplain || tutorError) && (
                  <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-indigo-800 dark:text-indigo-200 text-xs font-bold">
                        <Brain className="w-4 h-4" />
                        <span>StudyFlow AI Tutor Explanation</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['en', 'te', 'bilingual'] as const).map((l) => (
                          <button
                            key={l}
                            type="button"
                            onClick={() => {
                              setTutorLang(l);
                              void handleExplainWithTutor();
                            }}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              tutorLang === l
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {l === 'en' ? 'EN' : l === 'te' ? 'తెలుగు' : 'EN+తె'}
                          </button>
                        ))}
                        {tutorExplain && (
                          <button
                            type="button"
                            onClick={() =>
                              handleSpeakCard(
                                tutorLang === 'te'
                                  ? tutorExplain.teluguSummary || tutorExplain.simpleExplanation
                                  : tutorExplain.simpleExplanation
                              )
                            }
                            className="p-1.5 rounded-lg bg-indigo-600 text-white"
                            title="Listen to explanation"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {tutorError ? (
                      <p className="text-xs text-rose-600 dark:text-rose-400">{tutorError}</p>
                    ) : (
                      tutorExplain && (
                        <div className="space-y-2.5 text-xs text-slate-800 dark:text-slate-100">
                          <p className="leading-relaxed font-medium">
                            {tutorExplain.simpleExplanation}
                          </p>
                          {tutorExplain.stepByStep?.length > 0 && (
                            <ol className="list-decimal pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                              {tutorExplain.stepByStep.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          )}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div className="rounded-xl bg-white dark:bg-slate-900 p-2.5 border border-indigo-100 dark:border-indigo-900">
                              <span className="font-bold text-amber-600 dark:text-amber-400">
                                Memory Trick:{' '}
                              </span>
                              {tutorExplain.memoryTrick}
                            </div>
                            <div className="rounded-xl bg-white dark:bg-slate-900 p-2.5 border border-indigo-100 dark:border-indigo-900">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                Real-World Example:{' '}
                              </span>
                              {tutorExplain.realWorldExample}
                            </div>
                          </div>
                          {tutorExplain.teluguSummary && (
                            <div className="rounded-xl bg-teal-50 dark:bg-teal-950/40 p-2.5 border border-teal-200 dark:border-teal-800 text-teal-900 dark:text-teal-100">
                              <span className="font-bold">తెలుగు సారాంశం: </span>
                              {tutorExplain.teluguSummary}
                            </div>
                          )}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (tutorFollowUp.trim()) void handleExplainWithTutor(tutorFollowUp);
                            }}
                            className="flex gap-2 pt-1"
                          >
                            <input
                              type="text"
                              value={tutorFollowUp}
                              onChange={(e) => setTutorFollowUp(e.target.value)}
                              placeholder="Ask a follow-up doubt about this card..."
                              className="flex-1 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 text-xs"
                            />
                            <button
                              type="submit"
                              disabled={tutorLoading || !tutorFollowUp.trim()}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold disabled:opacity-40"
                            >
                              Ask
                            </button>
                          </form>
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* MANAGE CARDS MODE */}
        {deckMode === 'manage' && activeDeck && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleAddManualCard}
              className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 h-fit"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Create Flashcard</span>
              </h3>
              <textarea
                rows={2}
                required
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                placeholder="Question / Front (English or తెలుగు)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <textarea
                rows={3}
                required
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                placeholder="Answer / Back"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <input
                type="text"
                value={newHint}
                onChange={(e) => setNewHint(e.target.value)}
                placeholder="Hint (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <input
                type="text"
                value={newExample}
                onChange={(e) => setNewExample(e.target.value)}
                placeholder="Example or mnemonic (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <div className="flex items-center gap-1.5">
                {(['easy', 'medium', 'hard'] as FlashcardDifficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setNewDifficulty(d)}
                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold uppercase border ${
                      newDifficulty === d
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Add Card to Deck
              </button>
              <button
                type="button"
                onClick={() => {
                  setTargetSaveDeckId(activeDeck.id);
                  setGenSubject(activeDeck.subject);
                  setGenChapter(activeDeck.chapter || '');
                  onSelectDeck(null);
                  setHubSection('generator');
                }}
                className="w-full py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Generate More with AI</span>
              </button>
            </form>

            <div className="lg:col-span-8 space-y-2.5">
              {deckCards.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-xs text-slate-500">
                  No cards in this deck yet. Create one manually or click “Generate More with AI”.
                </div>
              ) : (
                deckCards.map((c, idx) => (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-mono-tabular text-slate-400">
                          #{idx + 1}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {c.difficulty || 'medium'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                          {getCardStatus(c)}
                        </span>
                        {(c.lapses ?? 0) > 0 && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300">
                            Missed ×{c.lapses}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {c.front}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{c.back}</p>
                      {c.hint && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          Hint: {c.hint}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSpeakCard(`${c.front}. ${c.back}`)}
                        title="Listen"
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBookmark(c)}
                        title="Bookmark"
                        className={`p-1.5 rounded-lg ${
                          c.bookmarked ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'
                        }`}
                      >
                        <Star className="w-4 h-4" fill={c.bookmarked ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCard(c.id)}
                        title="Delete card"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER: MAIN ULTIMATE AI FLASHCARDS HUB (LIBRARY / GENERATOR / GAME ARENA)
  // =========================================================================
  return (
    <div className="space-y-6">
      {toast && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Futuristic Gamification & Daily Challenge Hero Strip */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 p-5 sm:p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-white/85">
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>Ultimate AI Flashcards Learning System</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15">
                {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3 text-amber-300" />}
                <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold">
              Level {level} Scholar · {stats.xp} XP
            </h2>
            <div className="w-56 h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-amber-300 transition-all duration-300"
                style={{ width: `${levelProgressPct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur border border-white/15">
              <div className="flex items-center justify-center gap-1 text-amber-300 font-bold text-base">
                <Coins className="w-4 h-4" />
                <span>{stats.coinsEarned}</span>
              </div>
              <div className="text-[10px] text-white/80">Coins</div>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur border border-white/15">
              <div className="flex items-center justify-center gap-1 text-orange-300 font-bold text-base">
                <Flame className="w-4 h-4" />
                <span>{stats.streak}d</span>
              </div>
              <div className="text-[10px] text-white/80">Streak</div>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur border border-white/15">
              <div className="font-bold text-base text-emerald-200">{masteredCount}</div>
              <div className="text-[10px] text-white/80">Mastered</div>
            </div>
            <div className="px-3.5 py-2 rounded-2xl bg-white/15 backdrop-blur border border-white/15">
              <div className="font-bold text-base text-cyan-200">
                {Object.keys(offlineMap).length}
              </div>
              <div className="text-[10px] text-white/80">Offline Decks</div>
            </div>
          </div>
        </div>

        {/* Daily Flashcard Challenge Bar */}
        <div className="rounded-2xl bg-black/20 backdrop-blur border border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Target className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-bold">
                Daily Challenge: {Math.min(stats.todayReviewed, stats.dailyGoal)} / {stats.dailyGoal}{' '}
                cards reviewed today
              </div>
              <div className="h-1.5 w-48 sm:w-64 rounded-full bg-white/20 mt-1 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{
                    width: `${Math.min(100, Math.round((stats.todayReviewed / stats.dailyGoal) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {dailyChallengeDone && !dailyChallengeClaimed ? (
              <button
                type="button"
                onClick={handleClaimDailyBonus}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shadow-sm"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Claim +50 XP &amp; +25 Coins</span>
              </button>
            ) : dailyChallengeClaimed ? (
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/30 text-emerald-100 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Daily Bonus Claimed</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={effectiveCards.length === 0}
                onClick={() => {
                  const due = effectiveCards.filter((c) => c.nextReviewAt <= now);
                  const pick = (due.length > 0 ? due : effectiveCards).slice(0, stats.dailyGoal);
                  launchQueue(pick, 'study', 'Daily Challenge', {
                    shuffle: true,
                    virtualTitle: 'Daily Flashcard Challenge',
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 text-indigo-600" />
                <span>Start Daily Challenge</span>
              </button>
            )}
            {difficultTotalCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const hard = effectiveCards.filter(
                    (c) => (c.lapses ?? 0) > 0 || c.easeFactor < 2.2 || c.difficulty === 'hard'
                  );
                  launchQueue(hard, 'study', 'Difficult & Forgotten', {
                    shuffle: true,
                    virtualTitle: 'Forgotten & Difficult Cards Review',
                  });
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-500/80 hover:bg-rose-500 text-white text-xs font-semibold"
              >
                Retry {difficultTotalCount} Hard
              </button>
            )}
            {bookmarkedTotalCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  const favs = effectiveCards.filter((c) => Boolean(c.bookmarked));
                  launchQueue(favs, 'study', 'Bookmarked Favourites', {
                    virtualTitle: '★ Bookmarked Favourites',
                  });
                }}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
              >
                ★ {bookmarkedTotalCount} Saved
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Mode Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setHubSection('library')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              hubSection === 'library'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>My Decks ({effectiveDecks.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setHubSection('generator')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              hubSection === 'generator'
                ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Generator</span>
          </button>
          <button
            type="button"
            onClick={() => setHubSection('game')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              hubSection === 'game'
                ? 'bg-gradient-to-r from-fuchsia-600 to-orange-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Game Arena &amp; Leaderboard</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={importInputRef}
            type="file"
            accept=".json,.csv,.txt"
            className="hidden"
            onChange={(e) => void handleImportFile(e.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON/CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setHubSection('library');
              setShowNewDeckForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Deck</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: DECKS LIBRARY                                              */}
      {/* ================================================================= */}
      {hubSection === 'library' && (
        <div className="space-y-4">
          {showNewDeckForm && (
            <form
              onSubmit={handleCreateManualDeck}
              className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 shadow-sm"
            >
              <input
                type="text"
                required
                value={newDeckTitle}
                onChange={(e) => setNewDeckTitle(e.target.value)}
                placeholder="Deck Title (e.g. Quadratic Equations)"
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <select
                value={newDeckSubject}
                onChange={(e) => setNewDeckSubject(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                {allSubjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newDeckChapter}
                onChange={(e) => setNewDeckChapter(e.target.value)}
                placeholder="Chapter (e.g. Ch 4)"
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <select
                value={newDeckLang}
                onChange={(e) => setNewDeckLang(e.target.value as 'en' | 'te' | 'bilingual')}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="en">English</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="bilingual">Bilingual (EN + తె)</option>
              </select>
              <input
                type="text"
                value={newDeckDescription}
                onChange={(e) => setNewDeckDescription(e.target.value)}
                placeholder="Short description (optional)"
                className="sm:col-span-2 lg:col-span-3 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <button
                type="submit"
                className="py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Create Deck
              </button>
            </form>
          )}

          {/* Search & Smart Filters */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search decks, chapters, or card questions..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="Filter by subject"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
            >
              <option value="__ALL__">All Subjects</option>
              {allSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as 'all' | FlashcardDifficulty)}
              aria-label="Filter by difficulty"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
            >
              <option value="all">All Levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <button
              type="button"
              onClick={() => setOnlyBookmarked((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border ${
                onlyBookmarked
                  ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-800 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>Favourites</span>
            </button>
            <button
              type="button"
              onClick={() => setOnlyDifficult((v) => !v)}
              className={`px-2.5 py-2 rounded-xl text-xs font-semibold border ${
                onlyDifficult
                  ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-400 text-rose-800 dark:text-rose-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Hard Only
            </button>
            <button
              type="button"
              onClick={() => setOnlyOffline((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border ${
                onlyOffline
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CloudOff className="w-3.5 h-3.5" />
              <span>Offline</span>
            </button>
          </div>

          {/* Deck Cards Grid */}
          {filteredDecks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
              <Sparkles className="w-8 h-8 mx-auto text-indigo-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No matching flashcard decks
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Generate unlimited flashcards from any chapter, PDF, photo, or saved note in English or Telugu using the AI Generator.
              </p>
              <button
                type="button"
                onClick={() => setHubSection('generator')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open AI Flashcard Generator</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredDecks.map((deck) => {
                const dCards = effectiveCards.filter((c) => c.deckId === deck.id);
                const due = dCards.filter((c) => c.nextReviewAt <= now).length;
                const mastered = dCards.filter((c) => getCardStatus(c) === 'Mastered').length;
                const favCount = dCards.filter((c) => Boolean(c.bookmarked)).length;
                const hardCount = dCards.filter(
                  (c) => (c.lapses ?? 0) > 0 || c.difficulty === 'hard'
                ).length;
                const pct = dCards.length > 0 ? Math.round((mastered / dCards.length) * 100) : 0;
                const theme = getSubjectTheme(deck.subject);
                const isSavedOffline = Boolean(offlineMap[deck.id]);

                return (
                  <div
                    key={deck.id}
                    className="group rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs card-hover-lift flex flex-col justify-between"
                  >
                    {/* Colourful 3D Gradient Header */}
                    <div className={`p-4 text-white bg-gradient-to-br ${theme.gradient} relative`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-white/20 backdrop-blur text-[10px] font-bold uppercase">
                            {deck.subject}
                          </span>
                          {deck.chapter && (
                            <span className="px-2 py-0.5 rounded-md bg-black/20 text-[10px] font-semibold">
                              {deck.chapter}
                            </span>
                          )}
                          {deck.language === 'te' && (
                            <span className="px-2 py-0.5 rounded-md bg-black/25 text-[10px] font-bold">
                              తెలుగు
                            </span>
                          )}
                          {deck.language === 'bilingual' && (
                            <span className="px-2 py-0.5 rounded-md bg-black/25 text-[10px] font-bold">
                              EN+తె
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleOfflineDeck(deck)}
                            title={isSavedOffline ? 'Offline ready' : 'Save for offline access'}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isSavedOffline
                                ? 'bg-emerald-400 text-slate-950'
                                : 'bg-white/15 hover:bg-white/25 text-white'
                            }`}
                          >
                            {isSavedOffline ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteDeck(deck.id)}
                            title="Delete deck"
                            className="p-1.5 rounded-lg bg-white/15 hover:bg-rose-500 text-white transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3 className="text-base font-display font-bold mt-2.5 leading-snug line-clamp-2">
                        {deck.title}
                      </h3>
                      <p className="text-[11px] text-white/85 mt-1 line-clamp-2">
                        {deck.description}
                      </p>
                    </div>

                    {/* Body Stats & Actions */}
                    <div className="p-4 space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="font-semibold">{dCards.length} cards</span>
                        <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                          {due} due
                        </span>
                        {favCount > 0 && <span className="text-amber-500">★ {favCount}</span>}
                        {hardCount > 0 && <span className="text-rose-500">{hardCount} hard</span>}
                        <span className="font-mono-tabular font-bold">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${theme.gradient}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => startDeckStudy(deck.id, 'study', 'due')}
                          className="py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Study 3D</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startDeckStudy(deck.id, 'exam', 'all')}
                          className="py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          <span>Exam Mode</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDeck(deck.id, false);
                            setDeckMode('manage');
                          }}
                          className="text-slate-600 dark:text-slate-300 hover:text-indigo-600 font-semibold"
                        >
                          Edit / Add Cards
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => exportDeckToJson(deck, dCards)}
                            className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-medium"
                          >
                            JSON
                          </button>
                          <button
                            type="button"
                            onClick={() => exportDeckToCsv(deck, dCards)}
                            className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-medium"
                          >
                            CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => startSpeedBlitz(deck.id)}
                            className="text-fuchsia-600 dark:text-fuchsia-400 font-bold"
                          >
                            Blitz →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {dueTotalCount > 0 && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  const due = effectiveCards.filter((c) => c.nextReviewAt <= now);
                  launchQueue(due, 'study', `All Due Cards (${due.length})`, {
                    shuffle: true,
                    virtualTitle: 'Spaced Repetition · All Due Cards',
                  });
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold shadow-sm hover:opacity-90"
              >
                <Brain className="w-4 h-4" />
                <span>Review All {dueTotalCount} Due Cards Across Subjects</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: AI FLASHCARD GENERATOR                                     */}
      {/* ================================================================= */}
      {hubSection === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  AI Flashcard Generator
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Topic, chapter, textbook text, saved notes, PDF, or photo
                </p>
              </div>
            </div>

            {/* Source Selector */}
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(
                [
                  { id: 'topic', label: 'Topic' },
                  { id: 'text', label: 'Paste Text' },
                  { id: 'notes', label: 'My Notes' },
                  { id: 'file', label: 'PDF / Img' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGenSource(tab.id)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    genSource === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Subject & Grade */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Subject
                </label>
                <select
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                >
                  {allSubjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Grade / Level
                </label>
                <input
                  type="text"
                  value={genGrade}
                  onChange={(e) => setGenGrade(e.target.value)}
                  placeholder="Class 10"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={genChapter}
                onChange={(e) => setGenChapter(e.target.value)}
                placeholder="Chapter (e.g. Ch 3 · Light)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
              <input
                type="text"
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
                placeholder="Topic (e.g. Reflection, తెలుగు సంధులు)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>

            {genSource === 'text' && (
              <textarea
                rows={5}
                value={genText}
                onChange={(e) => setGenText(e.target.value)}
                placeholder="Paste any textbook passage, definitions, formulas, or notes here..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            )}

            {genSource === 'notes' && (
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Choose from your saved StudyFlow Notes ({notes.length})
                </label>
                <select
                  value={selectedNoteId}
                  onChange={(e) => setSelectedNoteId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                >
                  <option value="">-- Select a saved note --</option>
                  {notes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.title} ({n.subject})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {genSource === 'file' && (
              <label className="block rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/30 p-5 text-center cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors">
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg,image/webp,.txt,.md"
                  className="hidden"
                  onChange={(e) => void handlePickGeneratorFile(e.target.files?.[0])}
                />
                <FileUp className="w-7 h-7 mx-auto text-indigo-600 dark:text-indigo-400 mb-1.5" />
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {uploadedFile ? uploadedFile.name : 'Click to upload PDF, Textbook Photo, or TXT'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  PDF, PNG, JPG, WEBP, TXT (max 10 MB)
                </p>
              </label>
            )}

            {/* Difficulty, Count, Language */}
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Difficulty
                </label>
                <select
                  value={genDifficulty}
                  onChange={(e) =>
                    setGenDifficulty(e.target.value as 'mixed' | FlashcardDifficulty)
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                >
                  <option value="mixed">Mixed</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Cards
                </label>
                <select
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                >
                  {[5, 8, 10, 12, 15, 20].map((n) => (
                    <option key={n} value={n}>
                      {n} cards
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Language
                </label>
                <select
                  value={genLang}
                  onChange={(e) => setGenLang(e.target.value as 'en' | 'te' | 'bilingual')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="bilingual">EN + తె</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Save Destination
              </label>
              <select
                value={targetSaveDeckId}
                onChange={(e) => setTargetSaveDeckId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              >
                <option value="__NEW__">+ Create New Deck Automatically</option>
                {effectiveDecks.map((d) => (
                  <option key={d.id} value={d.id}>
                    Add to: {d.title} ({d.subject})
                  </option>
                ))}
              </select>
            </div>

            {genError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => void handleGenerateFlashcards()}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-600 hover:brightness-110 disabled:opacity-50 text-white text-xs font-bold shadow-md flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating {genCount} Flashcards...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Flashcards with AI</span>
                </>
              )}
            </button>
          </div>

          {/* RIGHT: Preview & Save Generated Deck */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
            {!genPreview ? (
              <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center space-y-3 px-4">
                <BookOpen className="w-10 h-10 text-indigo-400" />
                <h4 className="text-base font-bold text-slate-900 dark:text-white">
                  Instant AI Flashcards Preview
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                  Try quick one-click topics below for Mathematics, Physics, Chemistry, Biology, English, Social Studies, or Telugu!
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                  {[
                    { s: 'Mathematics', t: 'Trigonometry Formulas', l: 'en' as const },
                    { s: 'Physics', t: 'Newton Laws of Motion', l: 'en' as const },
                    { s: 'Chemistry', t: 'Periodic Table & Valency', l: 'en' as const },
                    { s: 'Biology', t: 'Photosynthesis & Cell Organelles', l: 'en' as const },
                    { s: 'English', t: 'Tenses & Active-Passive Voice', l: 'en' as const },
                    { s: 'Social Studies', t: 'Indian Constitution Key Articles', l: 'en' as const },
                    { s: 'Telugu', t: 'తెలుగు సంధులు మరియు సమాసాలు', l: 'te' as const },
                  ].map((preset) => (
                    <button
                      key={preset.t}
                      type="button"
                      onClick={() => {
                        setGenSource('topic');
                        setGenSubject(preset.s);
                        setGenTopic(preset.t);
                        setGenLang(preset.l);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-indigo-400 text-slate-700 dark:text-slate-200"
                    >
                      {preset.s}: {preset.t}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {genPreview.subject} · {genPreview.cards.length} AI Cards Ready
                    </span>
                    <h4 className="text-base font-display font-bold text-slate-900 dark:text-white">
                      {genPreview.deckTitle}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {genPreview.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveGeneratedDeck(false)}
                      className="px-3.5 py-2 rounded-xl border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-200 text-xs font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                    >
                      Save Deck
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveGeneratedDeck(true)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      Save &amp; Study 3D →
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
                  {genPreview.cards.map((card, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1 text-xs flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular text-[10px] text-slate-400">
                            #{idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                            {card.difficulty}
                          </span>
                        </div>
                        <p className="font-bold text-slate-900 dark:text-white">{card.front}</p>
                        <p className="text-slate-700 dark:text-slate-200">{card.back}</p>
                        {card.hint && (
                          <p className="text-[11px] text-amber-600 dark:text-amber-400">
                            Hint: {card.hint}
                          </p>
                        )}
                        {card.example && (
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                            Example: {card.example}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setGenPreview((prev) =>
                            prev
                              ? { ...prev, cards: prev.cards.filter((_, i) => i !== idx) }
                              : null
                          )
                        }
                        title="Remove card"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GAME ARENA (COMPETITION, BADGES & LIVE LEADERBOARD)        */}
      {/* ================================================================= */}
      {hubSection === 'game' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Speed Blitz Competition */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-fuchsia-600 to-orange-500 text-white flex items-center justify-center">
                    <Gamepad2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                      Flashcard Speed Blitz Competition
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Match answers fast, build x4 combos, earn XP &amp; coins!
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-xs font-bold">
                  Best: {stats.bestBlitzScore} pts
                </span>
              </div>

              {!blitzActive && !blitzFinished && (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={blitzDeckId}
                      onChange={(e) => setBlitzDeckId(e.target.value)}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
                    >
                      <option value="__ALL__">All Decks Combined ({effectiveCards.length} cards)</option>
                      {effectiveDecks.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({effectiveCards.filter((c) => c.deckId === d.id).length} cards)
                        </option>
                      ))}
                    </select>
                    <select
                      value={blitzDuration}
                      onChange={(e) => setBlitzDuration(Number(e.target.value))}
                      className="px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium"
                    >
                      <option value={45}>45 Seconds Sprint</option>
                      <option value={60}>60 Seconds Classic</option>
                      <option value={90}>90 Seconds Marathon</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => startSpeedBlitz()}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-orange-500 hover:brightness-110 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    <span>Start Competition</span>
                  </button>
                </div>
              )}

              {blitzActive && blitzCards[blitzIdx] && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-fuchsia-600 dark:text-fuchsia-400">
                      Score: {blitzScore}
                    </span>
                    <span className="text-amber-600 dark:text-amber-400">
                      Combo: {blitzCombo} (×{Math.min(4, 1 + Math.floor(blitzCombo / 3))})
                    </span>
                    <span className="font-mono-tabular px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300">
                      {blitzTimeLeft}s
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-fuchsia-500 to-orange-500 transition-all duration-1000"
                      style={{ width: `${Math.round((blitzTimeLeft / blitzDuration) * 100)}%` }}
                    />
                  </div>

                  <div
                    className={`rounded-2xl p-6 text-center text-white bg-gradient-to-br from-indigo-600 to-violet-700 transition-all ${
                      blitzFeedback === 'correct'
                        ? 'ring-4 ring-emerald-400'
                        : blitzFeedback === 'wrong'
                        ? 'ring-4 ring-rose-400'
                        : ''
                    }`}
                  >
                    <p className="text-base sm:text-lg font-display font-bold">
                      {blitzCards[blitzIdx].front}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {blitzOptions.map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleBlitzAnswer(opt)}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-left text-xs font-medium text-slate-900 dark:text-slate-100 transition-colors"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {blitzFinished && (
                <div className="text-center py-6 space-y-3">
                  <Trophy className="w-12 h-12 mx-auto text-amber-500" />
                  <h4 className="text-2xl font-display font-bold text-slate-900 dark:text-white">
                    {blitzScore} Points!
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Accuracy: {blitzCorrect} / {blitzAttempted} (
                    {blitzAttempted > 0 ? Math.round((blitzCorrect / blitzAttempted) * 100) : 0}%) ·
                    XP &amp; Coins awarded automatically!
                  </p>
                  <button
                    type="button"
                    onClick={() => startSpeedBlitz()}
                    className="px-5 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-bold"
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>

            {/* Achievements & Badges Grid */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Badges &amp; Achievements</span>
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {badges.filter((b) => b.unlocked).length} / {badges.length} unlocked
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-2xl p-3 border text-center space-y-1 transition-all ${
                      b.unlocked
                        ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 opacity-65'
                    }`}
                  >
                    <div className="text-2xl">{b.emoji}</div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {b.title}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                      {b.description}
                    </div>
                    <div className="text-[10px] font-mono-tabular font-semibold text-indigo-600 dark:text-indigo-400">
                      {b.progress}/{b.target}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Live Server-Backed Leaderboard */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs h-fit">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Flashcards Leaderboard</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  void syncScoreToLeaderboard(stats.xp, stats.bestBlitzScore, stats.streak)
                }
                className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold"
              >
                Sync My Score
              </button>
            </div>

            {lbLoading ? (
              <div className="py-10 flex items-center justify-center text-xs text-slate-500 gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading leaderboard...</span>
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-xs text-slate-500 dark:text-slate-400">
                <p>No scores posted yet. Click “Sync My Score” or finish a Speed Blitz round to claim #1!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.id === studentId;
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-2xl p-3 border flex items-center justify-between gap-3 ${
                        isMe
                          ? 'border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/50'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                            idx === 0
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 1
                              ? 'bg-slate-300 text-slate-900'
                              : idx === 2
                              ? 'bg-orange-400 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {entry.name} {isMe && '(You)'}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {entry.grade} · Blitz {entry.bestBlitzScore} · 🔥 {entry.streak}d
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold text-indigo-600 dark:text-indigo-400 shrink-0">
                        {entry.xp} XP
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  Calendar,
  Check,
  Copy,
  Gauge,
  Keyboard,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Swords,
  Target,
  Timer,
  TrendingUp,
  Trophy,
  Type as TypeIcon,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { formatLocalDate, getCurrentDateISO, getUserTimezone } from '../services/timeService';
import {
  buildLongSpeedText,
  buildWordSprintText,
  getDailyChallengePassage,
  getFingerForChar,
  KEYBOARD_ROWS,
  PASSAGES_BY_DIFFICULTY,
  TYPING_LESSONS,
  TypingDifficulty,
  TypingLesson,
  TypingModeId,
} from '../data/typingMasterData';

interface TypingMasterViewProps {
  language: LanguageCode;
  userId: string;
  displayName: string;
  isSignedIn: boolean;
  onSignIn: () => void;
  onAwardPoints: (points: number) => void;
  onUpdateDisplayName: (nextName: string) => void;
}

interface TypingScoreRecord {
  id: string;
  userId: string;
  displayName: string;
  mode: string;
  difficulty: TypingDifficulty;
  durationSec: number;
  wpm: number;
  cpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalWords: number;
  createdAt: number;
}

interface BattlePlayer {
  userId: string;
  displayName: string;
  progress: number;
  wpm: number;
  accuracy: number;
  mistakes: number;
  finished: boolean;
  finishedAt: number | null;
  isHost: boolean;
}

interface BattleRoom {
  code: string;
  difficulty: TypingDifficulty;
  text: string;
  status: 'waiting' | 'racing' | 'finished';
  hostUserId: string;
  invitedUserId?: string;
  startedAt: number | null;
  createdAt: number;
  players: BattlePlayer[];
}

interface OpenRoomSummary {
  code: string;
  hostName: string;
  hostUserId: string;
  difficulty: TypingDifficulty;
  playerCount: number;
  invitedUserId?: string;
}

const LOCAL_SCORES_KEY = 'studyflow_typing_scores_v1';
const SPEED_DURATIONS = [15, 30, 60, 120, 180, 300];

function loadLocalScores(): TypingScoreRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_SCORES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as TypingScoreRecord[];
    }
  } catch {
    // ignore
  }
  return [];
}

function saveLocalScores(scores: TypingScoreRecord[]): void {
  try {
    localStorage.setItem(LOCAL_SCORES_KEY, JSON.stringify(scores.slice(0, 100)));
  } catch {
    // ignore
  }
}

function playKeyClick(isError: boolean, ctxRef: React.MutableRefObject<AudioContext | null>): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isError ? 'sawtooth' : 'triangle';
    osc.frequency.value = isError ? 190 : 520;
    gain.gain.setValueAtTime(isError ? 0.045 : 0.025, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.05);
  } catch {
    // ignore audio restrictions
  }
}

export function TypingMasterView({
  language,
  userId,
  displayName,
  isSignedIn,
  onSignIn,
  onAwardPoints,
  onUpdateDisplayName,
}: TypingMasterViewProps) {
  const [mode, setMode] = useState<TypingModeId>('home');
  const [difficulty, setDifficulty] = useState<TypingDifficulty>('intermediate');
  const [speedDuration, setSpeedDuration] = useState<number>(60);
  const [wordCount, setWordCount] = useState<number>(50);
  const [soundOn, setSoundOn] = useState<boolean>(true);
  const [showKeyboard, setShowKeyboard] = useState<boolean>(true);
  const [copiedId, setCopiedId] = useState<boolean>(false);
  const [editingName, setEditingName] = useState<boolean>(false);
  const [nameDraft, setNameDraft] = useState<string>(displayName);

  // Active typing session state
  const [targetText, setTargetText] = useState<string>(() => PASSAGES_BY_DIFFICULTY.intermediate[0]);
  const [typedText, setTypedText] = useState<string>('');
  const [customTitle, setCustomTitle] = useState<string>('');
  const [activeLesson, setActiveLesson] = useState<TypingLesson | null>(null);
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [timeLeftSec, setTimeLeftSec] = useState<number>(60);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [mistakeMap, setMistakeMap] = useState<Record<string, number>>({});
  const [lastResult, setLastResult] = useState<TypingScoreRecord | null>(null);
  const [bonusAwardedWords, setBonusAwardedWords] = useState<number>(0);

  // Scores & leaderboard
  const [localScores, setLocalScores] = useState<TypingScoreRecord[]>(loadLocalScores);
  const [leaderboard, setLeaderboard] = useState<TypingScoreRecord[]>([]);
  const [lbFilter, setLbFilter] = useState<string>('all');
  const [lbLoading, setLbLoading] = useState<boolean>(false);

  // AI Typing Coach
  const [coachPrompt, setCoachPrompt] = useState<string>('');
  const [coachReply, setCoachReply] = useState<string>('');
  const [coachLoading, setCoachLoading] = useState<boolean>(false);

  // Multiplayer Battle Room
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);
  const [battleRoom, setBattleRoom] = useState<BattleRoom | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [inviteIdInput, setInviteIdInput] = useState<string>('');
  const [battleTyped, setBattleTyped] = useState<string>('');
  const [battleError, setBattleError] = useState<string>('');
  const [battleBusy, setBattleBusy] = useState<boolean>(false);
  const [countdownSec, setCountdownSec] = useState<number>(0);
  const [copiedRoomCode, setCopiedRoomCode] = useState<boolean>(false);

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const battleInputRef = useRef<HTMLTextAreaElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastProgressPushRef = useRef<number>(0);

  useEffect(() => {
    setNameDraft(displayName);
  }, [displayName]);

  const isTimedMode = mode === 'speed-test' || mode === 'time-challenge';

  const setupPracticeSession = useCallback(
    (
      nextMode: TypingModeId,
      opts?: {
        difficulty?: TypingDifficulty;
        duration?: number;
        words?: number;
        lesson?: TypingLesson;
        customText?: string;
        title?: string;
      }
    ) => {
      const diff = opts?.difficulty ?? difficulty;
      const dur = opts?.duration ?? speedDuration;
      const words = opts?.words ?? wordCount;

      let nextText = PASSAGES_BY_DIFFICULTY[diff][0];
      if (opts?.customText) {
        nextText = opts.customText;
      } else if (opts?.lesson) {
        nextText = opts.lesson.text;
      } else if (nextMode === 'speed-test') {
        nextText = buildLongSpeedText(diff, dur);
      } else if (nextMode === 'time-challenge') {
        nextText = buildWordSprintText(diff, 120);
      } else if (nextMode === 'word-challenge') {
        nextText = buildWordSprintText(diff, words);
      } else if (nextMode === 'daily-challenge') {
        nextText = getDailyChallengePassage(getCurrentDateISO());
      } else {
        const pool = PASSAGES_BY_DIFFICULTY[diff];
        nextText = pool[Math.floor(Math.random() * pool.length)];
      }

      setMode(nextMode);
      setActiveLesson(opts?.lesson ?? null);
      setCustomTitle(opts?.title ?? (opts?.lesson ? `Lesson ${opts.lesson.level}: ${opts.lesson.title}` : ''));
      setTargetText(nextText);
      setTypedText('');
      setStartedAtMs(null);
      setElapsedSec(0);
      setTimeLeftSec(nextMode === 'time-challenge' ? 30 : dur);
      setIsPaused(false);
      setIsFinished(false);
      setLastResult(null);
      setBonusAwardedWords(0);
      window.setTimeout(() => inputRef.current?.focus(), 60);
    },
    [difficulty, speedDuration, wordCount]
  );

  const computeStats = useCallback(
    (typed: string, target: string, seconds: number) => {
      let correct = 0;
      let incorrect = 0;
      const len = typed.length;
      for (let i = 0; i < len; i++) {
        if (typed[i] === target[i]) correct++;
        else incorrect++;
      }
      const mins = Math.max(seconds, 1) / 60;
      const wpm = Math.max(0, Math.round(correct / 5 / mins));
      const cpm = Math.max(0, Math.round(correct / mins));
      const accuracy = len > 0 ? Math.round((correct / len) * 100) : 100;
      const totalWords = typed.trim() ? typed.trim().split(/\s+/).length : 0;
      return { correct, incorrect, wpm, cpm, accuracy, totalWords };
    },
    []
  );

  const finalizeSession = useCallback(
    async (finalTyped: string, finalElapsedSec: number) => {
      if (isFinished) return;
      setIsFinished(true);
      const cleanSec = Math.max(1, Math.round(finalElapsedSec));
      const stats = computeStats(finalTyped, targetText, cleanSec);
      const modeTag =
        mode === 'speed-test'
          ? `speed-${speedDuration}s`
          : mode === 'word-challenge'
          ? `words-${wordCount}`
          : activeLesson
          ? `lesson-${activeLesson.level}`
          : mode;

      const record: TypingScoreRecord = {
        id: `local_${Date.now()}`,
        userId: userId || 'SF-GUEST1',
        displayName: displayName || 'Scholar',
        mode: modeTag,
        difficulty,
        durationSec: cleanSec,
        wpm: stats.wpm,
        cpm: stats.cpm,
        accuracy: stats.accuracy,
        correctChars: stats.correct,
        incorrectChars: stats.incorrect,
        totalWords: stats.totalWords,
        createdAt: Date.now(),
      };

      setLastResult(record);
      setLocalScores((prev) => {
        const next = [record, ...prev].slice(0, 100);
        saveLocalScores(next);
        return next;
      });

      const pts = Math.max(5, Math.min(40, Math.round(stats.wpm * 0.3 + (stats.accuracy >= 95 ? 10 : 0))));
      onAwardPoints(pts);

      try {
        await fetch('/api/typing/score', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        });
      } catch {
        // local score already stored
      }
    },
    [
      activeLesson,
      computeStats,
      difficulty,
      displayName,
      isFinished,
      mode,
      onAwardPoints,
      speedDuration,
      targetText,
      userId,
      wordCount,
    ]
  );

  // Practice / Speed Timer Loop
  useEffect(() => {
    if (!startedAtMs || isPaused || isFinished) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (isTimedMode) {
        setTimeLeftSec((prev) => {
          if (prev <= 1) {
            void finalizeSession(typedText, elapsedSec + 1);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [elapsedSec, finalizeSession, isFinished, isPaused, isTimedMode, startedAtMs, typedText]);

  const handleTypingChange = (nextVal: string) => {
    if (isFinished || isPaused) return;
    if (nextVal.length > targetText.length) return;

    if (!startedAtMs && nextVal.length > 0) {
      setStartedAtMs(Date.now());
    }

    if (nextVal.length > typedText.length) {
      const idx = nextVal.length - 1;
      const expected = targetText[idx];
      const typedChar = nextVal[idx];
      const isErr = typedChar !== expected;
      if (soundOn) playKeyClick(isErr, audioCtxRef);
      if (isErr && expected) {
        const keyLabel = expected === ' ' ? 'SPACE' : expected.toLowerCase();
        setMistakeMap((prev) => ({ ...prev, [keyLabel]: (prev[keyLabel] || 0) + 1 }));
      }

      // Time challenge: +3s per clean completed word
      if (mode === 'time-challenge' && typedChar === ' ' && expected === ' ') {
        const wordsNow = nextVal.trim().split(/\s+/).length;
        if (wordsNow > bonusAwardedWords) {
          const targetWords = targetText.split(/\s+/);
          const lastWord = nextVal.trim().split(/\s+/).pop();
          if (lastWord && lastWord === targetWords[wordsNow - 1]) {
            setTimeLeftSec((prev) => prev + 3);
            setBonusAwardedWords(wordsNow);
          }
        }
      }
    }

    setTypedText(nextVal);

    if (nextVal.length === targetText.length) {
      const secNow = startedAtMs ? Math.max(1, (Date.now() - startedAtMs) / 1000) : 1;
      void finalizeSession(nextVal, secNow);
    }
  };

  // Leaderboard fetcher
  const fetchLeaderboard = useCallback(async (filterMode: string) => {
    setLbLoading(true);
    try {
      const resp = await fetch(
        `/api/typing/leaderboard?mode=${encodeURIComponent(filterMode)}&limit=50`
      );
      if (resp.ok) {
        const data = (await resp.json()) as { items?: TypingScoreRecord[] };
        setLeaderboard(Array.isArray(data.items) ? data.items : []);
      }
    } catch {
      // ignore
    } finally {
      setLbLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode === 'leaderboard') {
      void fetchLeaderboard(lbFilter);
    }
  }, [fetchLeaderboard, lbFilter, mode]);

  // Multiplayer room polling
  const fetchOpenRooms = useCallback(async () => {
    try {
      const resp = await fetch('/api/typing/battle/rooms');
      if (resp.ok) {
        const data = (await resp.json()) as { rooms?: OpenRoomSummary[] };
        setOpenRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (mode !== 'multiplayer') return;
    void fetchOpenRooms();
    const id = window.setInterval(() => {
      if (!battleRoom) {
        void fetchOpenRooms();
      } else {
        void (async () => {
          try {
            const resp = await fetch(`/api/typing/battle/${encodeURIComponent(battleRoom.code)}`);
            if (resp.ok) {
              const data = (await resp.json()) as { room?: BattleRoom };
              if (data.room) setBattleRoom(data.room);
            }
          } catch {
            // ignore
          }
        })();
      }
    }, 1500);
    return () => window.clearInterval(id);
  }, [battleRoom, fetchOpenRooms, mode]);

  useEffect(() => {
    if (!battleRoom || battleRoom.status !== 'racing' || !battleRoom.startedAt) {
      setCountdownSec(0);
      return;
    }
    const tick = () => {
      const rem = Math.ceil((battleRoom.startedAt! - Date.now()) / 1000);
      setCountdownSec(Math.max(0, rem));
      if (rem <= 0) battleInputRef.current?.focus();
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [battleRoom]);

  const pushBattleProgress = useCallback(
    async (room: BattleRoom, typed: string, finished: boolean) => {
      const now = Date.now();
      if (!finished && now - lastProgressPushRef.current < 450) return;
      lastProgressPushRef.current = now;

      const sec = room.startedAt ? Math.max(1, (now - room.startedAt) / 1000) : 1;
      const stats = computeStats(typed, room.text, sec);
      const progress = Math.min(100, Math.round((typed.length / Math.max(1, room.text.length)) * 100));

      try {
        const resp = await fetch(`/api/typing/battle/${encodeURIComponent(room.code)}/progress`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId,
            progress,
            wpm: stats.wpm,
            accuracy: stats.accuracy,
            mistakes: stats.incorrect,
            finished,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { room?: BattleRoom };
          if (data.room) setBattleRoom(data.room);
        }
      } catch {
        // ignore
      }
    },
    [computeStats, userId]
  );

  const handleCreateBattle = async () => {
    setBattleBusy(true);
    setBattleError('');
    try {
      const pool = PASSAGES_BY_DIFFICULTY[difficulty];
      const text = pool[Math.floor(Math.random() * pool.length)];
      const resp = await fetch('/api/typing/battle/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          displayName,
          difficulty,
          text,
          invitedUserId: inviteIdInput.trim() || undefined,
        }),
      });
      const data = (await resp.json()) as { room?: BattleRoom; error?: string };
      if (!resp.ok || !data.room) {
        setBattleError(data.error || 'Could not create battle room.');
      } else {
        setBattleRoom(data.room);
        setBattleTyped('');
      }
    } catch {
      setBattleError('Network error while creating room.');
    } finally {
      setBattleBusy(false);
    }
  };

  const handleJoinBattle = async (codeOverride?: string) => {
    setBattleBusy(true);
    setBattleError('');
    try {
      const resp = await fetch('/api/typing/battle/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: (codeOverride ?? joinCodeInput).trim().toUpperCase(),
          userId,
          displayName,
        }),
      });
      const data = (await resp.json()) as { room?: BattleRoom; error?: string };
      if (!resp.ok || !data.room) {
        setBattleError(data.error || 'Room not found.');
      } else {
        setBattleRoom(data.room);
        setBattleTyped('');
      }
    } catch {
      setBattleError('Network error while joining room.');
    } finally {
      setBattleBusy(false);
    }
  };

  const handleStartBattle = async () => {
    if (!battleRoom) return;
    setBattleBusy(true);
    try {
      const resp = await fetch(`/api/typing/battle/${encodeURIComponent(battleRoom.code)}/start`, {
        method: 'POST',
      });
      const data = (await resp.json()) as { room?: BattleRoom };
      if (data.room) {
        setBattleRoom(data.room);
        setBattleTyped('');
      }
    } catch {
      // ignore
    } finally {
      setBattleBusy(false);
    }
  };

  const handleAskCoach = async (customAsk?: string) => {
    const weakKeys = Object.entries(mistakeMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k, v]) => `${k} (${v}x)`)
      .join(', ');
    const recentAvg =
      localScores.length > 0
        ? Math.round(localScores.slice(0, 5).reduce((a, b) => a + b.wpm, 0) / Math.min(5, localScores.length))
        : 0;
    const recentAcc =
      localScores.length > 0
        ? Math.round(localScores.slice(0, 5).reduce((a, b) => a + b.accuracy, 0) / Math.min(5, localScores.length))
        : 100;

    const q = (customAsk ?? coachPrompt).trim() || 'Give me a personalized 7-day typing improvement plan and a custom 40-word drill.';
    setCoachLoading(true);
    setCoachReply('');
    try {
      const resp = await fetch('/api/universal-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `You are an expert Touch-Typing Coach. Student stats: Recent Avg WPM=${recentAvg}, Avg Accuracy=${recentAcc}%, Tests Completed=${localScores.length}, Weakest Keys=${weakKeys || 'None recorded yet'}. Request: ${q}`,
          language,
          timezone: getUserTimezone(),
          enableWebSearch: false,
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      setCoachReply(data.reply || data.error || 'Could not reach AI Typing Coach.');
    } catch {
      setCoachReply('Network error contacting AI Typing Coach. Please try again.');
    } finally {
      setCoachLoading(false);
    }
  };

  const liveStats = useMemo(
    () => computeStats(typedText, targetText, Math.max(1, elapsedSec)),
    [computeStats, elapsedSec, targetText, typedText]
  );

  const nextExpectedChar = targetText[typedText.length] ?? '';
  const fingerInfo = nextExpectedChar ? getFingerForChar(nextExpectedChar) : null;

  const summaryStats = useMemo(() => {
    if (localScores.length === 0) return { bestWpm: 0, avgWpm: 0, avgAcc: 100, count: 0 };
    const bestWpm = Math.max(...localScores.map((s) => s.wpm));
    const avgWpm = Math.round(localScores.reduce((a, b) => a + b.wpm, 0) / localScores.length);
    const avgAcc = Math.round(localScores.reduce((a, b) => a + b.accuracy, 0) / localScores.length);
    return { bestWpm, avgWpm, avgAcc, count: localScores.length };
  }, [localScores]);

  const weakKeyList = useMemo(
    () => Object.entries(mistakeMap).sort((a, b) => b[1] - a[1]).slice(0, 8),
    [mistakeMap]
  );

  const MODE_CARDS: Array<{
    id: TypingModeId;
    title: string;
    desc: string;
    icon: typeof Keyboard;
    gradient: string;
    action?: () => void;
  }> = [
    {
      id: 'start-typing',
      title: 'Start Typing Practice',
      desc: 'Warm up with calm passages and live keyboard finger guide.',
      icon: Play,
      gradient: 'from-indigo-500 to-blue-600',
      action: () => setupPracticeSession('start-typing'),
    },
    {
      id: 'lessons',
      title: 'Touch-Typing Lessons',
      desc: '8 structured levels from Home Row to STEM symbols.',
      icon: BookOpen,
      gradient: 'from-emerald-500 to-teal-600',
      action: () => setMode('lessons'),
    },
    {
      id: 'speed-test',
      title: 'Speed Test (15s–5m)',
      desc: 'Measure WPM & CPM across 15s, 30s, 1m, 2m, 3m, or 5m.',
      icon: Gauge,
      gradient: 'from-amber-400 to-orange-600',
      action: () => setupPracticeSession('speed-test'),
    },
    {
      id: 'accuracy-test',
      title: 'Accuracy Precision Test',
      desc: 'Aim for 98%+ error-free typing with real-time mistake tracking.',
      icon: Target,
      gradient: 'from-rose-500 to-pink-600',
      action: () => setupPracticeSession('accuracy-test'),
    },
    {
      id: 'time-challenge',
      title: 'Time Challenge (+3s)',
      desc: 'Start with 30s — earn +3 bonus seconds per clean word!',
      icon: Timer,
      gradient: 'from-violet-500 to-purple-600',
      action: () => setupPracticeSession('time-challenge'),
    },
    {
      id: 'word-challenge',
      title: 'Word Sprint (25–100)',
      desc: 'Race through 25, 50, or 100 curated vocabulary words.',
      icon: TypeIcon,
      gradient: 'from-cyan-500 to-sky-600',
      action: () => setupPracticeSession('word-challenge'),
    },
    {
      id: 'paragraph-practice',
      title: 'Paragraph Practice',
      desc: 'Academic science, AI, ISRO & literature passages.',
      icon: AlignLeft,
      gradient: 'from-blue-600 to-indigo-700',
      action: () => setupPracticeSession('paragraph-practice'),
    },
    {
      id: 'daily-challenge',
      title: 'Daily Typing Challenge',
      desc: `Global synced passage for ${getCurrentDateISO()}.`,
      icon: Calendar,
      gradient: 'from-fuchsia-500 to-rose-600',
      action: () => setupPracticeSession('daily-challenge'),
    },
    {
      id: 'multiplayer',
      title: 'Multiplayer Battle Rooms',
      desc: 'Race friends live using your StudyFlow User ID & room code.',
      icon: Swords,
      gradient: 'from-orange-500 to-red-600',
      action: () => setMode('multiplayer'),
    },
    {
      id: 'ai-coach',
      title: 'AI Typing Coach',
      desc: 'Personalized feedback based on your weakest keys & speed.',
      icon: Bot,
      gradient: 'from-teal-500 to-emerald-600',
      action: () => setMode('ai-coach'),
    },
    {
      id: 'progress',
      title: 'Progress & Analytics',
      desc: 'WPM trend chart, accuracy averages, and full local history.',
      icon: TrendingUp,
      gradient: 'from-sky-500 to-indigo-600',
      action: () => setMode('progress'),
    },
    {
      id: 'leaderboard',
      title: 'Global Leaderboard',
      desc: 'Compare your WPM & User ID against online scholars.',
      icon: Trophy,
      gradient: 'from-yellow-400 to-amber-600',
      action: () => setMode('leaderboard'),
    },
  ];

  const isTypingCanvasMode =
    mode === 'start-typing' ||
    mode === 'speed-test' ||
    mode === 'accuracy-test' ||
    mode === 'time-challenge' ||
    mode === 'word-challenge' ||
    mode === 'paragraph-practice' ||
    mode === 'daily-challenge';

  return (
    <div className="space-y-6 pb-8">
      {/* Top Hero / Identity Bar */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 border border-indigo-500/30 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {mode !== 'home' && (
              <button
                type="button"
                onClick={() => setMode('home')}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
                title="Back to Typing Master Home"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
              <Keyboard className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-display font-bold tracking-tight">
                Ultimate Typing Master
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(userId).catch(() => {});
                    setCopiedId(true);
                    window.setTimeout(() => setCopiedId(false), 1600);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-400/20 text-amber-300 font-mono font-semibold hover:bg-amber-400/30 transition-colors"
                >
                  <span>ID: {userId}</span>
                  {copiedId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                </button>
                {editingName ? (
                  <form
                    className="inline-flex items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = nameDraft.trim();
                      if (trimmed) onUpdateDisplayName(trimmed);
                      setEditingName(false);
                    }}
                  >
                    <input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      maxLength={40}
                      className="px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-white text-xs w-32"
                    />
                    <button
                      type="submit"
                      className="px-2 py-0.5 rounded bg-emerald-500 text-slate-950 font-semibold text-xs"
                    >
                      Save
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    className="hover:underline text-slate-200"
                    title="Click to update player name"
                  >
                    {displayName}
                  </button>
                )}
                {!isSignedIn && (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-2 py-0.5 rounded-lg bg-indigo-500/30 hover:bg-indigo-500/45 text-indigo-100 text-[11px] font-semibold"
                  >
                    Sign in to Sync
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-white/10 text-center">
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Best WPM</div>
              <div className="text-sm font-mono font-bold text-amber-300">{summaryStats.bestWpm}</div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-white/10 text-center">
              <div className="text-[10px] uppercase tracking-wider text-slate-300">Avg Acc</div>
              <div className="text-sm font-mono font-bold text-emerald-300">{summaryStats.avgAcc}%</div>
            </div>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
              title={soundOn ? 'Mute key sound' : 'Enable key sound'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* 1. HOME MODE GRID */}
      {mode === 'home' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              Choose Difficulty &amp; Mode (12 Modes)
            </h2>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              {(['beginner', 'intermediate', 'advanced'] as TypingDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                    difficulty === d
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {MODE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.action}
                  className="group text-left p-5 rounded-2xl bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 shadow-sm hover:shadow-lg transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shadow-md`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                        {card.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {card.desc}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. LESSONS LIST */}
      {mode === 'lessons' && (
        <div className="space-y-4">
          <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
            Structured Touch-Typing Lessons (Home Row → STEM)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TYPING_LESSONS.map((lesson) => (
              <div
                key={lesson.id}
                className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      LEVEL {lesson.level}
                    </span>
                    <span className="capitalize px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                      {lesson.difficulty}
                    </span>
                  </div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                    {lesson.title}
                  </h3>
                  <p className="text-xs font-mono text-amber-600 dark:text-amber-400">
                    Focus Keys: {lesson.focusKeys}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{lesson.tip}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setupPracticeSession('start-typing', { lesson, difficulty: lesson.difficulty })}
                  className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Start Lesson</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ACTIVE TYPING CANVAS MODES */}
      {isTypingCanvasMode && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {customTitle ||
                  (mode === 'start-typing'
                    ? 'Start Typing Practice'
                    : mode === 'speed-test'
                    ? `Speed Test · ${speedDuration >= 60 ? `${speedDuration / 60}m` : `${speedDuration}s`}`
                    : mode === 'accuracy-test'
                    ? 'Accuracy Precision Test (Aim for 98%+)'
                    : mode === 'time-challenge'
                    ? 'Time Challenge (+3s Bonus Per Clean Word)'
                    : mode === 'word-challenge'
                    ? `Word Challenge · ${wordCount} Words`
                    : mode === 'paragraph-practice'
                    ? 'Paragraph Practice'
                    : `Daily Typing Challenge · ${getCurrentDateISO()}`)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeLesson
                  ? activeLesson.tip
                  : mode === 'daily-challenge'
                  ? 'Same global passage for every StudyFlow player today.'
                  : 'Scores automatically post to your Progress & Online Leaderboard.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {mode === 'speed-test' && (
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
                  {SPEED_DURATIONS.map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        setSpeedDuration(sec);
                        setupPracticeSession('speed-test', { duration: sec });
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        speedDuration === sec
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
                    </button>
                  ))}
                </div>
              )}

              {mode === 'word-challenge' && (
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/85 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
                  {[25, 50, 100].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => {
                        setWordCount(cnt);
                        setupPracticeSession('word-challenge', { words: cnt });
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        wordCount === cnt
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cnt}w
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                disabled={!startedAtMs || isFinished}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold disabled:opacity-40"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setupPracticeSession(mode, { lesson: activeLesson ?? undefined })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </div>
          </div>

          {/* Live Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">WPM</div>
              <div className="text-2xl font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {liveStats.wpm}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Accuracy</div>
              <div className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {liveStats.accuracy}%
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">{isTimedMode ? 'Time Left' : 'Elapsed'}</div>
              <div className="text-2xl font-mono font-bold text-amber-600 dark:text-amber-400">
                {isTimedMode ? `${timeLeftSec}s` : `${elapsedSec}s`}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">CPM / Errors</div>
              <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white">
                {liveStats.cpm}{' '}
                <span className="text-xs text-rose-500 font-semibold">/ {liveStats.incorrect}</span>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-amber-400 transition-all duration-150"
              style={{
                width: `${Math.min(100, Math.round((typedText.length / Math.max(1, targetText.length)) * 100))}%`,
              }}
            />
          </div>

          {/* Typing Passage Display */}
          <div
            onClick={() => inputRef.current?.focus()}
            className="p-6 rounded-2xl bg-white/95 dark:bg-slate-950/90 border-2 border-indigo-200 dark:border-indigo-900/70 font-mono text-base sm:text-lg leading-relaxed tracking-wide select-none cursor-text min-h-[140px]"
          >
            {targetText.split('').map((ch, idx) => {
              let cls = 'text-slate-400 dark:text-slate-500';
              if (idx < typedText.length) {
                cls =
                  typedText[idx] === ch
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'bg-rose-500/25 text-rose-700 dark:text-rose-300 rounded-sm underline decoration-rose-500';
              } else if (idx === typedText.length) {
                cls = 'bg-indigo-600 text-white rounded-sm px-[1px]';
              }
              return (
                <span key={idx} className={cls}>
                  {ch}
                </span>
              );
            })}
          </div>

          {/* Input Box */}
          <textarea
            ref={inputRef}
            value={typedText}
            onChange={(e) => handleTypingChange(e.target.value)}
            disabled={isFinished || isPaused}
            placeholder="Click here and start typing the passage above..."
            rows={2}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          {/* Finished Summary Banner */}
          {isFinished && lastResult && (
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-display font-bold text-emerald-900 dark:text-emerald-200">
                  Session Complete! Score Posted Online
                </h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {lastResult.wpm} WPM · {lastResult.cpm} CPM · {lastResult.accuracy}% accuracy ·{' '}
                  {lastResult.correctChars} correct / {lastResult.incorrectChars} errors
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setupPracticeSession(mode, { lesson: activeLesson ?? undefined })}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Try Again
                </button>
                <button
                  type="button"
                  onClick={() => setMode('leaderboard')}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
                >
                  View Leaderboard
                </button>
              </div>
            </div>
          )}

          {/* Visual Keyboard Finger Guide */}
          <div className="p-4 rounded-2xl bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Interactive Finger Guide
                </span>
                {fingerInfo && (
                  <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${fingerInfo.colorClass}`}>
                    Next: {nextExpectedChar === ' ' ? 'SPACE' : nextExpectedChar.toUpperCase()} · {fingerInfo.finger}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowKeyboard((v) => !v)}
                className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold"
              >
                {showKeyboard ? 'Hide Keyboard' : 'Show Keyboard'}
              </button>
            </div>
            {showKeyboard && (
              <div className="space-y-1.5 overflow-x-auto pb-1">
                {KEYBOARD_ROWS.map((row, rIdx) => (
                  <div key={rIdx} className="flex justify-center gap-1 min-w-[460px]">
                    {row.map((key) => {
                      const isTarget = nextExpectedChar.toLowerCase() === key;
                      const info = getFingerForChar(key);
                      return (
                        <div
                          key={key}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono text-xs font-bold uppercase border transition-transform ${
                            isTarget
                              ? `${info.colorClass} scale-110 shadow-md border-white`
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {key}
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div className="flex justify-center">
                  <div
                    className={`w-56 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold border ${
                      nextExpectedChar === ' '
                        ? 'bg-indigo-600 text-white scale-105 shadow-md border-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    SPACEBAR
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. AI TYPING COACH */}
      {mode === 'ai-coach' && (
        <div className="p-6 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
              AI Typing Coach
            </h2>
          </div>

          {weakKeyList.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">Most missed keys:</span>
              {weakKeyList.map(([k, count]) => (
                <span
                  key={k}
                  className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-mono font-bold uppercase"
                >
                  {k} ({count})
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {[
              'Analyze my typing stats and build a 7-day plan',
              'Generate a 45-word drill for my weakest keys',
              'How do I go from 40 WPM to 70 WPM without mistakes?',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void handleAskCoach(q)}
                className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200 text-xs font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void handleAskCoach();
            }}
          >
            <input
              value={coachPrompt}
              onChange={(e) => setCoachPrompt(e.target.value)}
              placeholder="Ask your AI Typing Coach anything..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm"
            />
            <button
              type="submit"
              disabled={coachLoading}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {coachLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              <span>Ask Coach</span>
            </button>
          </form>

          {coachReply && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-sm whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-100">
              {coachReply}
            </div>
          )}
        </div>
      )}

      {/* 5. MULTIPLAYER BATTLE ROOMS */}
      {mode === 'multiplayer' && (
        <div className="space-y-4">
          {!battleRoom ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Swords className="w-4 h-4 text-orange-500" />
                  Create Live Battle Room
                </h3>
                <input
                  value={inviteIdInput}
                  onChange={(e) => setInviteIdInput(e.target.value)}
                  placeholder="Optional Friend User ID (e.g. SF-8A2C91)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={battleBusy}
                  onClick={() => void handleCreateBattle()}
                  className="w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-bold"
                >
                  Create Room ({difficulty})
                </button>
              </div>

              <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-500" />
                  Join Room by Code
                </h3>
                <div className="flex gap-2">
                  <input
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter 6-char code"
                    maxLength={8}
                    className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono uppercase"
                  />
                  <button
                    type="button"
                    disabled={battleBusy}
                    onClick={() => void handleJoinBattle()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                  >
                    Join
                  </button>
                </div>
                {battleError && <p className="text-xs text-rose-500">{battleError}</p>}
              </div>

              <div className="md:col-span-2 p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Open Waiting Rooms ({openRooms.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => void fetchOpenRooms()}
                    className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                </div>
                {openRooms.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No open rooms right now. Create one above and share your room code!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {openRooms.map((r) => (
                      <div
                        key={r.code}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-mono font-bold text-sm text-indigo-600 dark:text-indigo-400">
                            {r.code}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Host: {r.hostName} · {r.playerCount}/8 · {r.difficulty}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleJoinBattle(r.code)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                        >
                          Join
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold text-indigo-600 dark:text-indigo-400">
                    Room {battleRoom.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(battleRoom.code).catch(() => {});
                      setCopiedRoomCode(true);
                      window.setTimeout(() => setCopiedRoomCode(false), 1500);
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
                  >
                    {copiedRoomCode ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-semibold uppercase">
                    {battleRoom.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {battleRoom.status === 'waiting' && battleRoom.hostUserId === userId && (
                    <button
                      type="button"
                      onClick={() => void handleStartBattle()}
                      className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Start Race
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setBattleRoom(null);
                      setBattleTyped('');
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
                  >
                    Leave
                  </button>
                </div>
              </div>

              {/* Player Tracks */}
              <div className="space-y-2.5">
                {battleRoom.players.map((p) => (
                  <div key={p.userId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {p.displayName}{' '}
                        <span className="font-mono text-[10px] text-slate-500">({p.userId})</span>
                        {p.finished && ' 🏁'}
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {p.wpm} WPM · {p.accuracy}% · {p.progress}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          p.userId === userId ? 'bg-indigo-600' : 'bg-amber-500'
                        }`}
                        style={{ width: `${p.progress}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {battleRoom.status === 'racing' && (
                <div className="space-y-3">
                  {countdownSec > 0 && (
                    <div className="text-center py-3 text-2xl font-display font-bold text-amber-500">
                      Starting in {countdownSec}...
                    </div>
                  )}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 font-mono text-sm leading-relaxed">
                    {battleRoom.text.split('').map((ch, idx) => {
                      let cls = 'text-slate-400';
                      if (idx < battleTyped.length) {
                        cls =
                          battleTyped[idx] === ch
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/25 text-rose-600';
                      } else if (idx === battleTyped.length) {
                        cls = 'bg-indigo-600 text-white';
                      }
                      return (
                        <span key={idx} className={cls}>
                          {ch}
                        </span>
                      );
                    })}
                  </div>
                  <textarea
                    ref={battleInputRef}
                    value={battleTyped}
                    disabled={countdownSec > 0 || battleTyped.length >= battleRoom.text.length}
                    onChange={(e) => {
                      const val = e.target.value.slice(0, battleRoom.text.length);
                      setBattleTyped(val);
                      const done = val.length === battleRoom.text.length;
                      void pushBattleProgress(battleRoom, val, done);
                    }}
                    placeholder="Type here when countdown hits 0..."
                    rows={2}
                    className="w-full p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono text-sm"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. PROGRESS & HISTORY */}
      {mode === 'progress' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Tests Completed</div>
              <div className="text-2xl font-mono font-bold text-slate-900 dark:text-white">
                {summaryStats.count}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Best WPM</div>
              <div className="text-2xl font-mono font-bold text-indigo-600 dark:text-indigo-400">
                {summaryStats.bestWpm}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Average WPM</div>
              <div className="text-2xl font-mono font-bold text-amber-600 dark:text-amber-400">
                {summaryStats.avgWpm}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Average Accuracy</div>
              <div className="text-2xl font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {summaryStats.avgAcc}%
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Sessions</h3>
            {localScores.length === 0 ? (
              <p className="text-xs text-slate-500">
                No completed sessions yet. Finish any typing test to see your history!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2 pr-3">Difficulty</th>
                      <th className="py-2 pr-3">WPM</th>
                      <th className="py-2 pr-3">CPM</th>
                      <th className="py-2 pr-3">Accuracy</th>
                      <th className="py-2">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {localScores.slice(0, 20).map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                          {s.mode}
                        </td>
                        <td className="py-2.5 pr-3 capitalize text-slate-500">{s.difficulty}</td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {s.wpm}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-300">
                          {s.cpm}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-emerald-600 dark:text-emerald-400">
                          {s.accuracy}%
                        </td>
                        <td className="py-2.5 text-slate-500">{formatLocalDate(s.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. GLOBAL ONLINE LEADERBOARD */}
      {mode === 'leaderboard' && (
        <div className="p-5 rounded-2xl bg-white/90 dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Global Online Leaderboard
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={lbFilter}
                onChange={(e) => setLbFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs"
              >
                <option value="all">All Modes</option>
                <option value="speed-60s">Speed 60s</option>
                <option value="speed-30s">Speed 30s</option>
                <option value="daily-challenge">Daily Challenge</option>
                <option value="accuracy-test">Accuracy Test</option>
              </select>
              <button
                type="button"
                onClick={() => void fetchLeaderboard(lbFilter)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${lbLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {lbLoading ? (
            <div className="py-8 flex items-center justify-center text-xs text-slate-500 gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading rankings...
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No online scores recorded for this mode yet. Complete a test to claim #1!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">User ID</th>
                    <th className="py-2 pr-3">Mode</th>
                    <th className="py-2 pr-3">WPM</th>
                    <th className="py-2 pr-3">Accuracy</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {leaderboard.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={row.userId === userId ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''}
                    >
                      <td className="py-2.5 pr-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                        {row.displayName}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-500">{row.userId}</td>
                      <td className="py-2.5 pr-3 text-slate-500">{row.mode}</td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {row.wpm}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-emerald-600 dark:text-emerald-400">
                        {row.accuracy}%
                      </td>
                      <td className="py-2.5 text-slate-500">{formatLocalDate(row.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

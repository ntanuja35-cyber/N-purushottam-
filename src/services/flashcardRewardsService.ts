import { Deck, Flashcard, FlashcardDifficulty } from '../types/study';

export const CORE_FLASHCARD_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Social Studies',
  'Telugu',
] as const;

export interface SubjectVisualTheme {
  gradient: string;
  backGradient: string;
  badgeBg: string;
  accentText: string;
  ringColor: string;
  shortTag: string;
}

export function getSubjectTheme(subject: string): SubjectVisualTheme {
  const s = (subject || '').toLowerCase();
  if (s.includes('math')) {
    return {
      gradient: 'from-indigo-600 via-blue-600 to-cyan-500',
      backGradient: 'from-slate-900 via-indigo-950 to-blue-950',
      badgeBg: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200',
      accentText: 'text-indigo-600 dark:text-indigo-400',
      ringColor: '#4f46e5',
      shortTag: 'MATH',
    };
  }
  if (s.includes('phys')) {
    return {
      gradient: 'from-violet-600 via-purple-600 to-fuchsia-500',
      backGradient: 'from-slate-900 via-violet-950 to-purple-950',
      badgeBg: 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-200',
      accentText: 'text-violet-600 dark:text-violet-400',
      ringColor: '#7c3aed',
      shortTag: 'PHYS',
    };
  }
  if (s.includes('chem')) {
    return {
      gradient: 'from-emerald-600 via-teal-600 to-cyan-500',
      backGradient: 'from-slate-900 via-emerald-950 to-teal-950',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      ringColor: '#059669',
      shortTag: 'CHEM',
    };
  }
  if (s.includes('bio') || s.includes('sci')) {
    return {
      gradient: 'from-green-600 via-emerald-500 to-lime-500',
      backGradient: 'from-slate-900 via-green-950 to-emerald-950',
      badgeBg: 'bg-green-100 text-green-800 dark:bg-green-950/70 dark:text-green-200',
      accentText: 'text-green-600 dark:text-green-400',
      ringColor: '#16a34a',
      shortTag: 'BIO',
    };
  }
  if (s.includes('eng')) {
    return {
      gradient: 'from-sky-600 via-blue-500 to-indigo-500',
      backGradient: 'from-slate-900 via-sky-950 to-indigo-950',
      badgeBg: 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-200',
      accentText: 'text-sky-600 dark:text-sky-400',
      ringColor: '#0284c7',
      shortTag: 'ENG',
    };
  }
  if (s.includes('soc') || s.includes('hist') || s.includes('geo')) {
    return {
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
      backGradient: 'from-slate-900 via-amber-950 to-orange-950',
      badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200',
      accentText: 'text-amber-600 dark:text-amber-400',
      ringColor: '#d97706',
      shortTag: 'SOC',
    };
  }
  if (s.includes('tel') || /[\u0C00-\u0C7F]/.test(subject)) {
    return {
      gradient: 'from-teal-600 via-cyan-600 to-emerald-500',
      backGradient: 'from-slate-900 via-teal-950 to-cyan-950',
      badgeBg: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-200',
      accentText: 'text-teal-600 dark:text-teal-400',
      ringColor: '#0d9488',
      shortTag: 'తెలుగు',
    };
  }
  return {
    gradient: 'from-rose-500 via-pink-600 to-indigo-600',
    backGradient: 'from-slate-900 via-slate-900 to-indigo-950',
    badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-200',
    accentText: 'text-rose-600 dark:text-rose-400',
    ringColor: '#e11d48',
    shortTag: 'STUDY',
  };
}

export interface FlashcardGamificationState {
  xp: number;
  coinsEarned: number;
  streak: number;
  bestStreak: number;
  lastStudyDateISO: string;
  todayReviewed: number;
  dailyGoal: number;
  dailyClaimedDateISO: string;
  totalReviewed: number;
  totalCorrect: number;
  aiDecksGenerated: number;
  teluguCardsStudied: number;
  bestBlitzScore: number;
  blitzGamesPlayed: number;
  examRevisionsDone: number;
}

const GAMIFICATION_KEY = 'studyflow_flashcards_gamification_v1';
const OFFLINE_DECKS_KEY = 'studyflow_flashcards_offline_v1';

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayISO(): string {
  const d = new Date(Date.now() - 86_400_000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_GAMIFICATION: FlashcardGamificationState = {
  xp: 0,
  coinsEarned: 0,
  streak: 0,
  bestStreak: 0,
  lastStudyDateISO: '',
  todayReviewed: 0,
  dailyGoal: 15,
  dailyClaimedDateISO: '',
  totalReviewed: 0,
  totalCorrect: 0,
  aiDecksGenerated: 0,
  teluguCardsStudied: 0,
  bestBlitzScore: 0,
  blitzGamesPlayed: 0,
  examRevisionsDone: 0,
};

export function loadFlashcardGamification(): FlashcardGamificationState {
  try {
    const raw = localStorage.getItem(GAMIFICATION_KEY);
    if (!raw) return { ...DEFAULT_GAMIFICATION };
    const parsed = JSON.parse(raw) as Partial<FlashcardGamificationState>;
    const today = getTodayISO();
    const yesterday = getYesterdayISO();
    const last = typeof parsed.lastStudyDateISO === 'string' ? parsed.lastStudyDateISO : '';
    const streakAlive = last === today || last === yesterday;
    return {
      ...DEFAULT_GAMIFICATION,
      ...parsed,
      todayReviewed: last === today ? Number(parsed.todayReviewed) || 0 : 0,
      streak: streakAlive ? Number(parsed.streak) || 0 : 0,
    };
  } catch {
    return { ...DEFAULT_GAMIFICATION };
  }
}

export function saveFlashcardGamification(state: FlashcardGamificationState): void {
  try {
    localStorage.setItem(GAMIFICATION_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  emoji: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export function computeFlashcardBadges(
  stats: FlashcardGamificationState,
  masteredCount: number,
  bookmarkedCount: number
): AchievementBadge[] {
  return [
    {
      id: 'first-flip',
      title: 'First Flip',
      description: 'Review your very first flashcard',
      emoji: '⚡',
      progress: Math.min(1, stats.totalReviewed),
      target: 1,
      unlocked: stats.totalReviewed >= 1,
    },
    {
      id: 'daily-challenger',
      title: 'Daily Challenger',
      description: 'Complete a 15-card daily challenge',
      emoji: '🎯',
      progress: Math.min(stats.dailyGoal, stats.todayReviewed),
      target: stats.dailyGoal,
      unlocked: Boolean(stats.dailyClaimedDateISO) || stats.todayReviewed >= stats.dailyGoal,
    },
    {
      id: 'streak-starter',
      title: 'Streak Fire',
      description: 'Reach a 3-day learning streak',
      emoji: '🔥',
      progress: Math.min(3, stats.bestStreak),
      target: 3,
      unlocked: stats.bestStreak >= 3,
    },
    {
      id: 'ai-architect',
      title: 'AI Deck Architect',
      description: 'Generate 3 decks with AI Generator',
      emoji: '🤖',
      progress: Math.min(3, stats.aiDecksGenerated),
      target: 3,
      unlocked: stats.aiDecksGenerated >= 3,
    },
    {
      id: 'memory-master',
      title: 'Memory Master',
      description: 'Master 10 cards via spaced repetition',
      emoji: '🧠',
      progress: Math.min(10, masteredCount),
      target: 10,
      unlocked: masteredCount >= 10,
    },
    {
      id: 'telugu-scholar',
      title: 'Telugu Scholar',
      description: 'Study 5 Telugu or bilingual cards',
      emoji: '📜',
      progress: Math.min(5, stats.teluguCardsStudied),
      target: 5,
      unlocked: stats.teluguCardsStudied >= 5,
    },
    {
      id: 'blitz-champ',
      title: 'Blitz Champion',
      description: 'Score 100+ in a Speed Blitz competition',
      emoji: '🏆',
      progress: Math.min(100, stats.bestBlitzScore),
      target: 100,
      unlocked: stats.bestBlitzScore >= 100,
    },
    {
      id: 'bookmark-collector',
      title: 'Curator',
      description: 'Bookmark 5 favourite flashcards',
      emoji: '⭐',
      progress: Math.min(5, bookmarkedCount),
      target: 5,
      unlocked: bookmarkedCount >= 5,
    },
  ];
}

// --- Offline Downloaded Decks Cache ---
export interface OfflineDeckBundle {
  deck: Deck;
  cards: Flashcard[];
  savedAt: number;
}

export function loadOfflineDecksMap(): Record<string, OfflineDeckBundle> {
  try {
    const raw = localStorage.getItem(OFFLINE_DECKS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, OfflineDeckBundle>;
  } catch {
    return {};
  }
}

export function saveDeckOffline(deck: Deck, deckCards: Flashcard[]): Record<string, OfflineDeckBundle> {
  const current = loadOfflineDecksMap();
  current[deck.id] = { deck, cards: deckCards, savedAt: Date.now() };
  try {
    localStorage.setItem(OFFLINE_DECKS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
  return { ...current };
}

export function removeDeckOffline(deckId: string): Record<string, OfflineDeckBundle> {
  const current = loadOfflineDecksMap();
  delete current[deckId];
  try {
    localStorage.setItem(OFFLINE_DECKS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
  return { ...current };
}

// --- JSON / CSV Import & Export ---
export function exportDeckToJson(deck: Deck, deckCards: Flashcard[]): void {
  const payload = {
    format: 'studyflow-flashcards-v1',
    exportedAt: new Date().toISOString(),
    deck: {
      title: deck.title,
      subject: deck.subject,
      chapter: deck.chapter || '',
      description: deck.description,
      language: deck.language || 'en',
    },
    cards: deckCards.map((c) => ({
      front: c.front,
      back: c.back,
      hint: c.hint || '',
      example: c.example || '',
      difficulty: c.difficulty || 'medium',
      bookmarked: Boolean(c.bookmarked),
    })),
  };
  triggerFileDownload(
    JSON.stringify(payload, null, 2),
    `${slugifyFilename(deck.title)}.json`,
    'application/json'
  );
}

export function exportDeckToCsv(deck: Deck, deckCards: Flashcard[]): void {
  const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;
  const rows = [
    ['Front', 'Back', 'Hint', 'Example', 'Difficulty'].join(','),
    ...deckCards.map((c) =>
      [
        escapeCsv(c.front),
        escapeCsv(c.back),
        escapeCsv(c.hint || ''),
        escapeCsv(c.example || ''),
        escapeCsv(c.difficulty || 'medium'),
      ].join(',')
    ),
  ];
  triggerFileDownload(
    '\uFEFF' + rows.join('\n'),
    `${slugifyFilename(deck.title)}.csv`,
    'text/csv;charset=utf-8'
  );
}

export interface ParsedImportedDeck {
  title: string;
  subject: string;
  chapter?: string;
  description: string;
  cards: Array<{
    front: string;
    back: string;
    hint?: string;
    example?: string;
    difficulty?: FlashcardDifficulty;
  }>;
}

export function parseImportedFlashcardsFile(
  filename: string,
  content: string
): ParsedImportedDeck {
  const trimmed = content.replace(/^\uFEFF/, '').trim();
  const baseName = filename.replace(/\.(json|csv|txt)$/i, '').trim() || 'Imported Deck';

  if (filename.toLowerCase().endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed) as
      | Array<Record<string, unknown>>
      | { deck?: Record<string, unknown>; cards?: Array<Record<string, unknown>> };
    const rawCards = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.cards)
      ? parsed.cards
      : [];
    const deckMeta = !Array.isArray(parsed) && parsed.deck ? parsed.deck : {};
    const cards = rawCards
      .map((c) => {
        const d = String(c.difficulty || 'medium').toLowerCase();
        const difficulty: FlashcardDifficulty = d === 'easy' || d === 'hard' ? d : 'medium';
        return {
          front: String(c.front || c.question || '').trim(),
          back: String(c.back || c.answer || '').trim(),
          hint: String(c.hint || '').trim() || undefined,
          example: String(c.example || '').trim() || undefined,
          difficulty,
        };
      })
      .filter((c) => c.front && c.back);
    return {
      title: String(deckMeta.title || baseName),
      subject: String(deckMeta.subject || 'English'),
      chapter: String(deckMeta.chapter || '').trim() || undefined,
      description: String(deckMeta.description || `Imported ${cards.length} flashcards.`),
      cards,
    };
  }

  // CSV / TSV parsing (supports quoted fields)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const parseCsvLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if ((ch === ',' || ch === '\t') && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const rows = lines.map(parseCsvLine);
  const hasHeader =
    rows.length > 1 &&
    /^(front|question|term)$/i.test(rows[0][0] || '') &&
    /^(back|answer|definition)$/i.test(rows[0][1] || '');
  const dataRows = hasHeader ? rows.slice(1) : rows;
  const cards = dataRows
    .map((cols) => {
      const d = String(cols[4] || 'medium').toLowerCase();
      const difficulty: FlashcardDifficulty = d === 'easy' || d === 'hard' ? d : 'medium';
      return {
        front: (cols[0] || '').trim(),
        back: (cols[1] || '').trim(),
        hint: (cols[2] || '').trim() || undefined,
        example: (cols[3] || '').trim() || undefined,
        difficulty,
      };
    })
    .filter((c) => c.front && c.back);

  return {
    title: baseName,
    subject: 'English',
    description: `Imported ${cards.length} flashcards from ${filename}.`,
    cards,
  };
}

function slugifyFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9\u0C00-\u0C7F]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50) || 'flashcards'
  );
}

function triggerFileDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

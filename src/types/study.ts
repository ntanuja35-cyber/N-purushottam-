import { LanguageCode } from '../i18n/types';

export type ActiveTab =
  | 'overview'
  | 'syllabus'
  | 'papers'
  | 'flashcards'
  | 'notes'
  | 'scanner'
  | 'resume'
  | 'yoga'
  | 'schedule'
  | 'board'
  | 'friends'
  | 'study-flow-ai'
  | 'live-ai'
  | 'collab'
  | 'exams'
  | 'universe'
  | 'portals'
  | 'knowledge-world'
  | 'avatar-classroom'
  | 'chess-arena'
  | 'brain-power'
  | 'video-studio'
  | 'multiplayer-lobby'
  | 'world-explorer'
  | 'security-privacy'
  | 'media-permissions'
  | 'admin-dashboard'
  | 'typing-master'
  | 'india-govt'
  | 'browser-home'
  | 'google-search'
  | 'youtube-search'
  | 'wiki-reader'
  | 'dictionary'
  | 'physics-lab'
  | 'biology-lab'
  | '3d-learning'
  | 'business-pitch';

export type CurriculumTierId =
  | 'class-1'
  | 'class-2'
  | 'class-3'
  | 'class-4'
  | 'class-5'
  | 'class-6'
  | 'class-7'
  | 'class-8'
  | 'class-9'
  | 'class-10'
  | 'ncert'
  | 'neet'
  | 'intermediate'
  | 'degree'
  | 'upsc';

export type BitDifficulty = 'easy' | 'practice' | 'hard';

export type CurrentAffairsFilter = 'mixed' | 'current-affairs' | 'syllabus';

export interface QuizBit {
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  isCurrentAffairs: boolean;
}

export interface GeneratedLevelCacheEntry {
  levelTitle: string;
  questions: QuizBit[];
  generatedAt: number;
}

export interface ModelPaperQuestion {
  number: number;
  marks: number;
  questionType:
    | 'MCQ'
    | 'Very Short Answer'
    | 'Short Answer'
    | 'Essay / Long Answer'
    | 'Case Study';
  question: string;
  options?: string[];
  modelAnswer: string;
  markingTip?: string;
}

export interface ModelPaperSection {
  title: string;
  instructions: string;
  totalMarks: number;
  questions: ModelPaperQuestion[];
}

export interface ModelQuestionPaper {
  id: string;
  tierId: CurriculumTierId;
  subject: string;
  examPattern: string;
  title: string;
  board: string;
  duration: string;
  maxMarks: number;
  medium: string;
  generalInstructions: string[];
  sections: ModelPaperSection[];
  isGenerated?: boolean;
}

export interface LevelCompletionRecord {
  tierId: CurriculumTierId;
  level: number;
  difficulty: BitDifficulty;
  bestScore: number;
  total: number;
  attempts: number;
  updatedAt: number;
}

export type ScanMode = 'translate' | 'notes' | 'flashcards' | 'solve';

export interface ScanKeyTerm {
  term: string;
  meaning: string;
}

export interface ScanGeneratedCard {
  front: string;
  back: string;
  hint?: string;
}

export interface ScanResult {
  detectedLanguage: string;
  title: string;
  subject: string;
  extractedText: string;
  translatedText: string;
  summary: string;
  explanation: string;
  cornellCues: string;
  keyTerms: ScanKeyTerm[];
  flashcards: ScanGeneratedCard[];
}

export type FocusMode = 'focus' | 'shortBreak' | 'longBreak';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type FlashcardDifficulty = 'easy' | 'medium' | 'hard';

export interface Flashcard {
  id: string;
  deckId: string;
  front: string;
  back: string;
  hint?: string;
  example?: string;
  chapter?: string;
  difficulty?: FlashcardDifficulty;
  bookmarked?: boolean;
  language?: 'en' | 'te' | 'bilingual';
  lapses?: number;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number; // epoch ms
  lastReviewedAt?: number;
}

export interface Deck {
  id: string;
  title: string;
  subject: string;
  chapter?: string;
  description: string;
  language?: 'en' | 'te' | 'bilingual';
  coverImage?: string;
  createdAt: number;
}

export interface StudyNote {
  id: string;
  title: string;
  subject: string;
  layout: 'cornell' | 'freeform';
  cues: string;
  body: string;
  summary: string;
  updatedAt: number;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  dueLabel: string;
  estimatedMinutes: number;
  completed: boolean;
  createdAt: number;
}

export interface ExamGoal {
  id: string;
  title: string;
  subject: string;
  examDate: string; // YYYY-MM-DD
  targetHours: number;
  topicsCompleted: number;
  topicsTotal: number;
}

export type StudySessionModeKey =
  | 'Focus Timer'
  | 'Flashcard Review'
  | 'Reading & Notes'
  | 'Practice Problems';

export interface StudySessionLog {
  id: string;
  subject: string;
  activity: string;
  minutes: number;
  dateISO: string; // YYYY-MM-DD
  mode: StudySessionModeKey;
}

export interface StudyWorkspaceState {
  decks: Deck[];
  cards: Flashcard[];
  notes: StudyNote[];
  tasks: StudyTask[];
  exams: ExamGoal[];
  sessions: StudySessionLog[];
  weeklyGoalHours: number;
  seedLanguage?: LanguageCode;
  hasUserEdits?: boolean;
  coins?: number;
}

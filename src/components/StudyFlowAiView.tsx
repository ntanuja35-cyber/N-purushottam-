import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  Archive,
  ArchiveRestore,
  ArrowUp,
  Atom,
  AudioLines,
  BookA,
  BookOpenCheck,
  Briefcase,
  Calculator,
  CalendarClock,
  Camera,
  Check,
  ChevronDown,
  Cloud,
  Code2,
  Compass,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  FileSearch,
  FileText,
  FileUp,
  Ghost,
  Globe,
  GraduationCap,
  HelpCircle,
  ImagePlus,
  Languages,
  Layers,
  LayoutGrid,
  LogIn,
  MessageSquare,
  Mic,
  MicOff,
  Network,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Paperclip,
  Pencil,
  PenLine,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  SpellCheck2,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  BharatChatMessageRecord,
  BharatChatMode,
  BharatChatRecord,
  useFirebase,
} from '../contexts/FirebaseContext';
import { LanguageCode } from '../i18n/types';
import {
  getBestAudioRecorderMime,
  requestBrowserMicrophoneStream,
  stopMediaStream,
  transcribeAudioBlob,
} from '../utils/microphoneAccess';
import { ActiveTab } from '../types/study';
import { UltimateAiTutorHub } from './UltimateAiTutorHub';
import { CanvaAiWorkspaceView } from './CanvaAiWorkspaceView';
import {
  CartoonTeacherCharacter,
  getCartoonCharacterById,
  getSelectedCartoonCharacterId,
  setSelectedCartoonCharacterId,
  subscribeCartoonCharacterChange,
} from '../data/cartoonCharacters';
import { CartoonCharacterAvatar } from './CartoonCharacterAvatar';
import { CartoonCharacterPicker } from './CartoonCharacterPicker';

interface StudyFlowAiViewProps {
  language: LanguageCode;
  grade?: string;
  displayName?: string;
  studyId?: string;
  onNavigateTab?: (tab: ActiveTab) => void;
  onOpenVoiceTalk?: () => void;
  onSaveAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => string | void;
  onSaveAsFlashcardDeck?: (payload: {
    title: string;
    subject: string;
    cards: Array<{ front: string; back: string }>;
  }) => void;
}

type StudyFlowAiLang = string;
type ModelPresetId = 'hydrogen-balanced' | 'hydrogen-deep' | 'lite-fast';
type PersonalityId = 'balanced' | 'teacher' | 'concise' | 'socratic' | 'creative';

interface WebSource {
  title: string;
  uri: string;
}

interface ModeMeta {
  id: BharatChatMode;
  category: 'core' | 'stem' | 'plan';
  label: string;
  shortDesc: string;
  samplePrompt: string;
  Icon: typeof Sparkles;
  accentBg: string;
  accentText: string;
}

interface MindMapResponse {
  centralTopic: string;
  summary: string;
  branches: Array<{
    title: string;
    colorTag: string;
    subtopics: Array<{ label: string; note: string }>;
  }>;
}

interface ModelOption {
  id: ModelPresetId;
  name: string;
  badge: string;
  description: string;
  apiModel: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  reasoningEffort: 'default' | 'high' | 'low';
  Icon: typeof Sparkles;
}

const MODEL_OPTIONS: ModelOption[] = [
  {
    id: 'hydrogen-balanced',
    name: 'StudyFlow 4.0',
    badge: 'Flagship',
    description: 'Best all-round reasoning, vision, PDF & multilingual chat',
    apiModel: 'gemini-4-hydrogen',
    reasoningEffort: 'default',
    Icon: Sparkles,
  },
  {
    id: 'hydrogen-deep',
    name: 'StudyFlow 4.0 Think',
    badge: 'Deep Reasoning',
    description: 'Thinks step-by-step longer for tough Math, JEE & Coding proofs',
    apiModel: 'gemini-4-hydrogen',
    reasoningEffort: 'high',
    Icon: Cpu,
  },
  {
    id: 'lite-fast',
    name: 'StudyFlow Mini Fast',
    badge: 'Instant',
    description: 'Low-latency everyday definitions, quick lookups & flashcards',
    apiModel: 'gemini-3.5-flash-lite',
    reasoningEffort: 'low',
    Icon: Zap,
  },
];

const PERSONALITY_OPTIONS: Array<{
  id: PersonalityId;
  label: string;
  desc: string;
}> = [
  { id: 'balanced', label: 'Balanced Assistant', desc: 'Natural, helpful, clear & well-structured' },
  { id: 'teacher', label: 'Patient Teacher', desc: 'Encouraging mentor with step-by-step intuition' },
  { id: 'concise', label: 'Concise & Direct', desc: 'High-signal answers with zero filler' },
  { id: 'socratic', label: 'Socratic Guide', desc: 'Builds mastery with guiding hints & questions' },
  { id: 'creative', label: 'Visual Storyteller', desc: 'Memorable analogies & real-world examples' },
];

const AI_MODES: ModeMeta[] = [
  {
    id: 'tutor',
    category: 'core',
    label: 'Personal AI Tutor',
    shortDesc: 'Step-by-step concept teaching with intuition & checks',
    samplePrompt:
      'Explain Newton’s Second Law of Motion step by step with 2 real-life solved numericals.',
    Icon: BookOpenCheck,
    accentBg: 'bg-blue-50 dark:bg-sky-950/50',
    accentText: 'text-blue-700 dark:text-sky-300',
  },
  {
    id: 'snap-solve',
    category: 'core',
    label: 'Homework Snap & Solve',
    shortDesc: 'Upload a question photo for step-by-step math & science solutions',
    samplePrompt:
      'Solve step by step: Find the roots of 2x² - 7x + 3 = 0 using the quadratic formula.',
    Icon: Camera,
    accentBg: 'bg-amber-50 dark:bg-amber-950/40',
    accentText: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'notes',
    category: 'core',
    label: 'AI Notes Generator',
    shortDesc: 'Convert long chapters into crisp revision notes & formulas',
    samplePrompt:
      'Create structured exam revision notes and summary on Photosynthesis (Class 10 Biology).',
    Icon: FileText,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    accentText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'quiz',
    category: 'core',
    label: 'AI Quiz Creator',
    shortDesc: 'Generate MCQs with answer key & detailed explanations',
    samplePrompt:
      'Generate a 5-question MCQ practice quiz on Indian Constitution Fundamental Rights with explanations.',
    Icon: HelpCircle,
    accentBg: 'bg-violet-50 dark:bg-violet-950/40',
    accentText: 'text-violet-700 dark:text-violet-300',
  },
  {
    id: 'flashcards',
    category: 'core',
    label: 'Flashcard Generator',
    shortDesc: 'Create Q&A active-recall cards ready to save to Decks',
    samplePrompt:
      'Create 6 crisp Q: and A: study flashcards on Chemical Bonding & Hybridization.',
    Icon: Layers,
    accentBg: 'bg-indigo-50 dark:bg-indigo-950/40',
    accentText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    id: 'doubt',
    category: 'core',
    label: 'AI Doubt Detector',
    shortDesc: 'Spot mistakes in your attempt & fix misconceptions',
    samplePrompt:
      'I solved (a + b)² = a² + b². Detect what misconception I made and explain why visually.',
    Icon: Compass,
    accentBg: 'bg-rose-50 dark:bg-rose-950/40',
    accentText: 'text-rose-700 dark:text-rose-300',
  },
  {
    id: 'math',
    category: 'stem',
    label: 'AI Math Tutor',
    shortDesc: 'Calculus, algebra, trigonometry & JEE/EAMCET step proofs',
    samplePrompt:
      'Evaluate ∫(x · e^x) dx using integration by parts and explain every substitution.',
    Icon: Calculator,
    accentBg: 'bg-amber-50 dark:bg-amber-950/40',
    accentText: 'text-amber-700 dark:text-amber-300',
  },
  {
    id: 'science',
    category: 'stem',
    label: 'Science Lab Assistant',
    shortDesc: 'Virtual lab procedures, equations, observations & precautions',
    samplePrompt:
      'Guide me through the Ohm’s Law verification experiment: Aim, Apparatus, Circuit Formula & Observation Table.',
    Icon: Atom,
    accentBg: 'bg-teal-50 dark:bg-teal-950/40',
    accentText: 'text-teal-700 dark:text-teal-300',
  },
  {
    id: 'coding',
    category: 'stem',
    label: 'Coding Assistant',
    shortDesc: 'Clean Python/JS/TS/C++ code, debugging & Big-O analysis',
    samplePrompt:
      'Explain Binary Search step by step and write clean Python and TypeScript implementations.',
    Icon: Code2,
    accentBg: 'bg-cyan-50 dark:bg-cyan-950/40',
    accentText: 'text-cyan-700 dark:text-cyan-300',
  },
  {
    id: 'essay',
    category: 'stem',
    label: 'Essay Assistant',
    shortDesc: 'Outline & craft high-scoring academic essays and arguments',
    samplePrompt:
      'Outline and write a structured essay on "Green Hydrogen & Semiconductor Self-Reliance in Future India".',
    Icon: PenLine,
    accentBg: 'bg-sky-50 dark:bg-sky-950/40',
    accentText: 'text-sky-700 dark:text-sky-300',
  },
  {
    id: 'grammar',
    category: 'stem',
    label: 'Grammar Checker',
    shortDesc: 'Fix grammar, punctuation & clarity with explanations',
    samplePrompt:
      'Check grammar and improve: "The students was studying hardly because the exam are coming tomorrow."',
    Icon: SpellCheck2,
    accentBg: 'bg-lime-50 dark:bg-lime-950/40',
    accentText: 'text-lime-700 dark:text-lime-300',
  },
  {
    id: 'translate',
    category: 'stem',
    label: 'AI Translation',
    shortDesc: 'Accurate English, Telugu & Hindi academic translation',
    samplePrompt:
      'Translate "Conservation of energy states that energy can neither be created nor destroyed" into Telugu and Hindi with key terms.',
    Icon: Languages,
    accentBg: 'bg-rose-50 dark:bg-rose-950/40',
    accentText: 'text-rose-700 dark:text-rose-300',
  },
  {
    id: 'dictionary',
    category: 'stem',
    label: 'Smart Dictionary',
    shortDesc: 'Definitions, Telugu/Hindi meaning, roots & examples',
    samplePrompt:
      'Smart dictionary entry for "Entropy" — definition, Telugu meaning, physics context & examples.',
    Icon: BookA,
    accentBg: 'bg-purple-50 dark:bg-purple-950/40',
    accentText: 'text-purple-700 dark:text-purple-300',
  },
  {
    id: 'mindmap',
    category: 'plan',
    label: 'Mind Map Generator',
    shortDesc: 'Interactive visual concept branches & study tree',
    samplePrompt:
      'Create a structured mind map hierarchy for Electromagnetic Induction (Faraday, Lenz, Eddy Currents).',
    Icon: Network,
    accentBg: 'bg-indigo-50 dark:bg-indigo-950/40',
    accentText: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    id: 'pdf',
    category: 'plan',
    label: 'AI PDF Summarizer',
    shortDesc: 'Upload any textbook/notes PDF to summarize & extract Q&As',
    samplePrompt:
      'Summarize the key formulas, definitions, and 5 likely board exam questions from Optics.',
    Icon: FileSearch,
    accentBg: 'bg-orange-50 dark:bg-orange-950/40',
    accentText: 'text-orange-700 dark:text-orange-300',
  },
  {
    id: 'planner',
    category: 'plan',
    label: 'AI Study Planner',
    shortDesc: 'Build balanced daily study blocks around exam dates',
    samplePrompt:
      'Plan a 7-day revision timetable for Class 10 Board Maths, Science & Social Studies (4 hrs/day).',
    Icon: CalendarClock,
    accentBg: 'bg-blue-50 dark:bg-blue-950/40',
    accentText: 'text-blue-700 dark:text-blue-300',
  },
  {
    id: 'revision',
    category: 'plan',
    label: 'Revision Assistant',
    shortDesc: 'High-yield rapid recap bullets, mnemonics & exam traps',
    samplePrompt:
      'Give me a 5-minute rapid revision sheet for Periodic Table Trends & common NEET traps.',
    Icon: RefreshCw,
    accentBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    accentText: 'text-emerald-700 dark:text-emerald-300',
  },
  {
    id: 'career',
    category: 'plan',
    label: 'AI Career Guidance',
    shortDesc: 'Degrees, entrance exams (JEE/NEET/UPSC/ISRO) & roadmaps',
    samplePrompt:
      'Guide me on how to become an Aerospace / ISRO Satellite Engineer after Class 10 & 12.',
    Icon: Briefcase,
    accentBg: 'bg-slate-100 dark:bg-slate-800',
    accentText: 'text-slate-700 dark:text-slate-200',
  },
  {
    id: 'interview',
    category: 'plan',
    label: 'Interview & Viva Coach',
    shortDesc: 'Mock viva / scholarship / coding interview Q&A coaching',
    samplePrompt:
      'Start a friendly mock Physics Viva session with me on Semiconductor Diodes — ask 1 question at a time.',
    Icon: MessageSquare,
    accentBg: 'bg-violet-50 dark:bg-violet-950/40',
    accentText: 'text-violet-700 dark:text-violet-300',
  },
];

const CHAT_LANG_OPTIONS: Array<{
  code: StudyFlowAiLang;
  label: string;
  native: string;
  speechLocale: string;
}> = [
  { code: 'en', label: 'English', native: 'English', speechLocale: 'en-IN' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', speechLocale: 'hi-IN' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు', speechLocale: 'te-IN' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ', speechLocale: 'kn-IN' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം', speechLocale: 'ml-IN' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা', speechLocale: 'bn-IN' },
  { code: 'mr', label: 'Marathi', native: 'मराठी', speechLocale: 'mr-IN' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી', speechLocale: 'gu-IN' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ', speechLocale: 'pa-IN' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ', speechLocale: 'or-IN' },
  { code: 'as', label: 'Assamese', native: 'অসমীয়া', speechLocale: 'as-IN' },
  { code: 'ur', label: 'Urdu', native: 'اردو', speechLocale: 'ur-PK' },
  { code: 'sa', label: 'Sanskrit', native: 'संस्कृतम्', speechLocale: 'sa-IN' },
  { code: 'es', label: 'Spanish', native: 'Español', speechLocale: 'es-ES' },
  { code: 'fr', label: 'French', native: 'Français', speechLocale: 'fr-FR' },
  { code: 'de', label: 'German', native: 'Deutsch', speechLocale: 'de-DE' },
  { code: 'it', label: 'Italian', native: 'Italiano', speechLocale: 'it-IT' },
  { code: 'pt', label: 'Portuguese', native: 'Português', speechLocale: 'pt-BR' },
  { code: 'ru', label: 'Russian', native: 'Русский', speechLocale: 'ru-RU' },
  { code: 'ar', label: 'Arabic', native: 'العربية', speechLocale: 'ar-SA' },
  { code: 'zh', label: 'Chinese', native: '中文', speechLocale: 'zh-CN' },
  { code: 'ja', label: 'Japanese', native: '日本語', speechLocale: 'ja-JP' },
  { code: 'ko', label: 'Korean', native: '한국어', speechLocale: 'ko-KR' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe', speechLocale: 'tr-TR' },
  { code: 'nl', label: 'Dutch', native: 'Nederlands', speechLocale: 'nl-NL' },
  { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia', speechLocale: 'id-ID' },
  { code: 'vi', label: 'Vietnamese', native: 'Tiếng Việt', speechLocale: 'vi-VN' },
  { code: 'th', label: 'Thai', native: 'ไทย', speechLocale: 'th-TH' },
];

const QUICK_STARTERS: Array<{
  label: string;
  prompt?: string;
  action?: 'image' | 'snap' | 'pdf' | 'file';
  mode: BharatChatMode;
  Icon: typeof Sparkles;
  tint: string;
}> = [
  {
    label: 'Explain a concept',
    prompt: 'Explain Quantum Entanglement intuitively for a high-school student with a real-life analogy.',
    mode: 'tutor',
    Icon: Sparkles,
    tint: 'text-blue-600 dark:text-sky-400',
  },
  {
    label: 'Snap & Solve photo',
    action: 'snap',
    mode: 'snap-solve',
    Icon: Camera,
    tint: 'text-amber-600 dark:text-amber-400',
  },
  {
    label: 'Summarize PDF',
    action: 'pdf',
    mode: 'pdf',
    Icon: FileSearch,
    tint: 'text-orange-600 dark:text-orange-400',
  },
  {
    label: 'Write & debug code',
    prompt: 'Write a clean Python & TypeScript Dijkstra shortest path algorithm with step-by-step explanation.',
    mode: 'coding',
    Icon: Code2,
    tint: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    label: 'Quiz me (5 MCQs)',
    prompt: 'Create a 5-question MCQ practice quiz on Cell Biology & Genetics with explanations.',
    mode: 'quiz',
    Icon: HelpCircle,
    tint: 'text-violet-600 dark:text-violet-400',
  },
];

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const TEXT_FILE_EXT_RE = /\.(txt|md|csv|json|py|js|jsx|ts|tsx|java|cpp|c|h|html|css|sql|xml|yaml|yml)$/i;

const PREFS_STORAGE_KEY = 'studyflow_chatgpt_prefs_v1';
const PINNED_STORAGE_KEY = 'studyflow_chatgpt_pinned_v1';
const ARCHIVED_STORAGE_KEY = 'studyflow_chatgpt_archived_v1';
const FEEDBACK_STORAGE_KEY = 'studyflow_chatgpt_feedback_v1';

interface UserChatPrefs {
  modelPreset: ModelPresetId;
  personality: PersonalityId;
  customInstructions: string;
  speechRate: number;
  autoReadReplies: boolean;
}

const DEFAULT_PREFS: UserChatPrefs = {
  modelPreset: 'hydrogen-balanced',
  personality: 'balanced',
  customInstructions: '',
  speechRate: 1.0,
  autoReadReplies: false,
};

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  0: BrowserSpeechRecognitionAlternative;
  isFinal: boolean;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function resolveChatLang(appLang: LanguageCode | string): StudyFlowAiLang {
  if (CHAT_LANG_OPTIONS.some((l) => l.code === appLang)) return appLang;
  return 'en';
}

function makeChatId(): string {
  return `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function deriveChatTitle(text: string, mode: BharatChatMode, hasImage: boolean, docName?: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length > 0) {
    return clean.length > 46 ? `${clean.slice(0, 46).trim()}...` : clean;
  }
  if (docName) return `File: ${docName.slice(0, 38)}`;
  if (hasImage && mode === 'snap-solve') return 'Snap & Solve Problem';
  if (hasImage) return 'Image Analysis';
  const modeMeta = AI_MODES.find((m) => m.id === mode);
  return modeMeta ? `${modeMeta.label}` : 'New Chat';
}

function stripMarkdownForSpeech(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^[-*]\s+/gm, '')
    .replace(/\n{2,}/g, '. ')
    .trim();
}

function loadJsonLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function saveJsonLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function getDateBucketLabel(tsMs: number): 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older' {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOfWeek = startOfToday - 7 * 86_400_000;
  if (tsMs >= startOfToday) return 'Today';
  if (tsMs >= startOfYesterday) return 'Yesterday';
  if (tsMs >= startOfWeek) return 'Previous 7 Days';
  return 'Older';
}

function renderInlineSegments(text: string, keyPrefix: string) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g);
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-blue-800 dark:text-sky-300 font-mono text-[0.86em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={key} className="font-semibold text-slate-900 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length >= 3 && !token.startsWith('**')) {
      return (
        <em key={key} className="italic text-slate-800 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={key}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-700 dark:text-sky-400 underline underline-offset-2 hover:opacity-80"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <span key={key}>{token}</span>;
  });
}

function MarkdownCodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="my-3.5 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-xs">
        <span className="font-mono text-slate-400 lowercase tracking-wide">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-slate-800 text-slate-300 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function SafeMarkdownMessage({ content }: { content: string }) {
  const segments = useMemo(() => {
    const parts: Array<{ type: 'text' | 'code'; lang?: string; body: string }> = [];
    const fenceRegex = /```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = fenceRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', body: content.slice(lastIndex, match.index) });
      }
      parts.push({
        type: 'code',
        lang: match[1] || 'code',
        body: match[2].replace(/\n$/, ''),
      });
      lastIndex = fenceRegex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push({ type: 'text', body: content.slice(lastIndex) });
    }
    return parts;
  }, [content]);

  return (
    <div className="space-y-2.5 text-[15px] leading-7 text-slate-800 dark:text-slate-100 break-words">
      {segments.map((seg, sIdx) => {
        if (seg.type === 'code') {
          return (
            <MarkdownCodeBlock
              key={`code-${sIdx}`}
              language={seg.lang || 'code'}
              code={seg.body}
            />
          );
        }

        const lines = seg.body.split('\n');
        const elements: ReactNode[] = [];
        let i = 0;

        while (i < lines.length) {
          const line = lines[i];
          const trimmed = line.trim();

          // Detect Markdown tables
          if (
            trimmed.startsWith('|') &&
            trimmed.endsWith('|') &&
            i + 1 < lines.length &&
            /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())
          ) {
            const headerCells = trimmed
              .slice(1, -1)
              .split('|')
              .map((c) => c.trim());
            const tableRows: string[][] = [];
            i += 2;
            while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
              const rowCells = lines[i]
                .trim()
                .slice(1, -1)
                .split('|')
                .map((c) => c.trim());
              tableRows.push(rowCells);
              i++;
            }
            elements.push(
              <div
                key={`tbl-${sIdx}-${i}`}
                className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800"
              >
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      {headerCells.map((hc, hIdx) => (
                        <th key={hIdx} className="px-3.5 py-2.5 font-semibold text-slate-900 dark:text-white">
                          {renderInlineSegments(hc, `th-${sIdx}-${i}-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {tableRows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3.5 py-2 text-slate-700 dark:text-slate-300">
                            {renderInlineSegments(cell, `td-${sIdx}-${i}-${rIdx}-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
            continue;
          }

          if (!trimmed) {
            elements.push(<div key={`sp-${sIdx}-${i}`} className="h-1.5" />);
          } else if (/^---+$/.test(trimmed)) {
            elements.push(
              <hr key={`hr-${sIdx}-${i}`} className="my-3 border-slate-200 dark:border-slate-800" />
            );
          } else if (trimmed.startsWith('### ')) {
            elements.push(
              <h4
                key={`h3-${sIdx}-${i}`}
                className="text-[15px] font-semibold text-slate-900 dark:text-white pt-1.5"
              >
                {renderInlineSegments(trimmed.slice(4), `h3-${sIdx}-${i}`)}
              </h4>
            );
          } else if (trimmed.startsWith('## ')) {
            elements.push(
              <h3
                key={`h2-${sIdx}-${i}`}
                className="text-base font-display font-semibold text-slate-900 dark:text-white pt-2"
              >
                {renderInlineSegments(trimmed.slice(3), `h2-${sIdx}-${i}`)}
              </h3>
            );
          } else if (trimmed.startsWith('# ')) {
            elements.push(
              <h2
                key={`h1-${sIdx}-${i}`}
                className="text-lg font-display font-semibold text-slate-900 dark:text-white pt-2"
              >
                {renderInlineSegments(trimmed.slice(2), `h1-${sIdx}-${i}`)}
              </h2>
            );
          } else if (trimmed.startsWith('> ')) {
            elements.push(
              <blockquote
                key={`bq-${sIdx}-${i}`}
                className="pl-3.5 py-1 my-1.5 border-l-2 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 italic"
              >
                {renderInlineSegments(trimmed.slice(2), `bq-${sIdx}-${i}`)}
              </blockquote>
            );
          } else if (/^[-*•]\s+/.test(trimmed)) {
            elements.push(
              <div key={`ul-${sIdx}-${i}`} className="flex items-start gap-2.5 pl-1">
                <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-slate-500 dark:bg-slate-400 shrink-0" />
                <span className="flex-1">
                  {renderInlineSegments(trimmed.replace(/^[-*•]\s+/, ''), `ul-${sIdx}-${i}`)}
                </span>
              </div>
            );
          } else {
            const numMatch = trimmed.match(/^(\d+[.)])\s+(.*)$/);
            if (numMatch) {
              elements.push(
                <div key={`ol-${sIdx}-${i}`} className="flex items-start gap-2.5 pl-1">
                  <span className="font-mono-tabular text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 shrink-0 min-w-[20px]">
                    {numMatch[1]}
                  </span>
                  <span className="flex-1">
                    {renderInlineSegments(numMatch[2], `ol-${sIdx}-${i}`)}
                  </span>
                </div>
              );
            } else {
              elements.push(
                <p key={`p-${sIdx}-${i}`}>
                  {renderInlineSegments(line, `p-${sIdx}-${i}`)}
                </p>
              );
            }
          }
          i++;
        }

        return (
          <div key={`txt-${sIdx}`} className="space-y-1">
            {elements}
          </div>
        );
      })}
    </div>
  );
}

export function StudyFlowAiView({
  language,
  grade,
  displayName,
  studyId,
  onNavigateTab,
  onOpenVoiceTalk,
  onSaveAsNote,
  onSaveAsFlashcardDeck,
}: StudyFlowAiViewProps) {
  const {
    user,
    signInWithGoogle,
    activeDisplayName,
    activeStudyId,
    bharatChats,
    saveBharatChat,
    renameBharatChat,
    deleteBharatChat,
  } = useFirebase();

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'active' | 'archived'>('active');
  const [searchQuery, setSearchQuery] = useState('');

  const [prefs, setPrefs] = useState<UserChatPrefs>(() =>
    loadJsonLS<UserChatPrefs>(PREFS_STORAGE_KEY, DEFAULT_PREFS)
  );
  const [pinnedIds, setPinnedIds] = useState<string[]>(() =>
    loadJsonLS<string[]>(PINNED_STORAGE_KEY, [])
  );
  const [archivedIds, setArchivedIds] = useState<string[]>(() =>
    loadJsonLS<string[]>(ARCHIVED_STORAGE_KEY, [])
  );
  const [msgFeedback, setMsgFeedback] = useState<Record<string, 'up' | 'down'>>(() =>
    loadJsonLS<Record<string, 'up' | 'down'>>(FEEDBACK_STORAGE_KEY, {})
  );
  const [sourcesByMsgId, setSourcesByMsgId] = useState<Record<string, WebSource[]>>({});

  useEffect(() => saveJsonLS(PREFS_STORAGE_KEY, prefs), [prefs]);
  useEffect(() => saveJsonLS(PINNED_STORAGE_KEY, pinnedIds), [pinnedIds]);
  useEffect(() => saveJsonLS(ARCHIVED_STORAGE_KEY, archivedIds), [archivedIds]);
  useEffect(() => saveJsonLS(FEEDBACK_STORAGE_KEY, msgFeedback), [msgFeedback]);

  const [activeChatId, setActiveChatId] = useState<string>(() => makeChatId());
  const [activeChatTitle, setActiveChatTitle] = useState<string>('New Chat');
  const [mode, setMode] = useState<BharatChatMode>('tutor');
  const [chatLang, setChatLang] = useState<StudyFlowAiLang>(() => resolveChatLang(language));
  const [workspaceMode, setWorkspaceMode] = useState<'visual-studio' | 'chat' | 'tutor-studio'>('visual-studio');
  const [messages, setMessages] = useState<BharatChatMessageRecord[]>([]);

  const [isTemporaryChat, setIsTemporaryChat] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showAllToolsDrawer, setShowAllToolsDrawer] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [cartoonChar, setCartoonChar] = useState<CartoonTeacherCharacter>(() =>
    getCartoonCharacterById(getSelectedCartoonCharacterId())
  );

  useEffect(() => {
    return subscribeCartoonCharacterChange((next) => setCartoonChar(next));
  }, []);
  const [showVoiceModal, setShowVoiceModal] = useState(false);

  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  const [inputText, setInputText] = useState('');
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [attachedPdf, setAttachedPdf] = useState<{
    base64: string;
    name: string;
    sizeKb: number;
  } | null>(null);
  const [attachedTextDoc, setAttachedTextDoc] = useState<{
    name: string;
    text: string;
    sizeKb: number;
  } | null>(null);

  const [modeFilterCat, setModeFilterCat] = useState<'all' | 'core' | 'stem' | 'plan'>('all');
  const [showMindMapPanel, setShowMindMapPanel] = useState(false);
  const [mindMapTopic, setMindMapTopic] = useState('Solar System & Space Science');
  const [mindMapSubject, setMindMapSubject] = useState('Physics & Space');
  const [mindMapData, setMindMapData] = useState<MindMapResponse | null>(null);
  const [mindMapLoading, setMindMapLoading] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [savedNoteMsgId, setSavedNoteMsgId] = useState<string | null>(null);
  const [savedDeckMsgId, setSavedDeckMsgId] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);

  // Live Voice Chat Modal states
  const [voicePhase, setVoicePhase] = useState<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  const [voiceAutoLoop, setVoiceAutoLoop] = useState(true);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceReplyPreview, setVoiceReplyPreview] = useState('');

  const [renamingChatId, setRenamingChatId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteChatId, setConfirmDeleteChatId] = useState<string | null>(null);

  const sessionImagesRef = useRef<Map<string, string>>(new Map());
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const voiceModalRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const snapFileInputRef = useRef<HTMLInputElement | null>(null);
  const pdfFileInputRef = useRef<HTMLInputElement | null>(null);
  const docFileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const modelMenuRef = useRef<HTMLDivElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setChatLang(resolveChatLang(language));
  }, [language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isGenerating]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (modelMenuRef.current && !modelMenuRef.current.contains(target)) {
        setShowModelMenu(false);
      }
      if (attachMenuRef.current && !attachMenuRef.current.contains(target)) {
        setShowAttachMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      recognitionRef.current?.stop();
      voiceModalRecRef.current?.stop();
      if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
        try {
          micRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopMediaStream(micStreamRef.current);
      micStreamRef.current = null;
      stopNaturalVoice();
    };
  }, []);

  // Auto-resize composer textarea cleanly like ChatGPT
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(180, Math.max(44, el.scrollHeight))}px`;
  }, [inputText]);

  const activeModelMeta = useMemo(
    () => MODEL_OPTIONS.find((m) => m.id === prefs.modelPreset) || MODEL_OPTIONS[0],
    [prefs.modelPreset]
  );
  const activeModeMeta = useMemo(
    () => AI_MODES.find((m) => m.id === mode) || AI_MODES[0],
    [mode]
  );

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);
  const archivedSet = useMemo(() => new Set(archivedIds), [archivedIds]);

  const { pinnedChats, groupedChats, archivedChatsCount, totalFilteredCount } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const archivedMatches = bharatChats.filter((c) => archivedSet.has(c.id));
    const list = bharatChats.filter((chat) => {
      const isArch = archivedSet.has(chat.id);
      if (sidebarTab === 'archived' ? !isArch : isArch) return false;
      if (!q) return true;
      return (
        chat.title.toLowerCase().includes(q) ||
        chat.messages.some((m) => m.text.toLowerCase().includes(q))
      );
    });

    const pinned = sidebarTab === 'active' ? list.filter((c) => pinnedSet.has(c.id)) : [];
    const regular = sidebarTab === 'active' ? list.filter((c) => !pinnedSet.has(c.id)) : list;

    const groups: Record<'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older', BharatChatRecord[]> = {
      Today: [],
      Yesterday: [],
      'Previous 7 Days': [],
      Older: [],
    };
    for (const c of regular) {
      groups[getDateBucketLabel(c.updatedAtMs)].push(c);
    }

    return {
      pinnedChats: pinned,
      groupedChats: groups,
      archivedChatsCount: archivedMatches.length,
      totalFilteredCount: list.length,
    };
  }, [bharatChats, searchQuery, sidebarTab, pinnedSet, archivedSet]);

  const stopSpeech = useCallback(() => {
    stopNaturalVoice();
    setSpeakingMsgId(null);
  }, []);

  const speakText = useCallback(
    (text: string, msgId: string, onEndCallback?: () => void) => {
      stopSpeech();
      const cleanText = stripMarkdownForSpeech(text);
      if (!cleanText) {
        onEndCallback?.();
        return;
      }
      const rate = prefs.speechRate || 1.0;
      const speed = rate <= 0.9 ? 'slow' : rate >= 1.12 ? 'fast' : 'normal';
      let finished = false;
      const handleDone = () => {
        if (finished) return;
        finished = true;
        setSpeakingMsgId(null);
        onEndCallback?.();
      };
      setSpeakingMsgId(msgId);
      void speakClearVoice(cleanText, {
        language: chatLang,
        speed,
        onStart: () => setSpeakingMsgId(msgId),
        onEnd: handleDone,
        onError: handleDone,
      });
    },
    [chatLang, prefs.speechRate, stopSpeech]
  );

  const handleToggleVoiceOutput = (msg: BharatChatMessageRecord) => {
    if (speakingMsgId === msg.id) {
      stopSpeech();
      return;
    }
    speakText(msg.text, msg.id);
  };

  const handleToggleVoiceInput = async () => {
    if (isListening) {
      recognitionRef.current?.stop();
      if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
        try {
          micRecorderRef.current.stop();
        } catch {
          stopMediaStream(micStreamRef.current);
          micStreamRef.current = null;
        }
      } else {
        stopMediaStream(micStreamRef.current);
        micStreamRef.current = null;
      }
      setIsListening(false);
      return;
    }

    setErrorMsg(null);
    const perm = await requestBrowserMicrophoneStream();
    if (!perm.ok || !perm.stream) {
      setErrorMsg(perm.error || 'Microphone permission is required for voice input.');
      return;
    }

    const startRecorderFallback = (stream: MediaStream) => {
      if (typeof MediaRecorder === 'undefined') {
        stopMediaStream(stream);
        setErrorMsg('Voice recording is not supported in this browser.');
        return;
      }
      micStreamRef.current = stream;
      micChunksRef.current = [];
      const mime = getBestAudioRecorderMime();
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      micRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) micChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(micChunksRef.current, {
          type: recorder.mimeType || mime || 'audio/webm',
        });
        micChunksRef.current = [];
        stopMediaStream(micStreamRef.current);
        micStreamRef.current = null;
        setIsListening(false);
        if (blob.size < 400) return;
        try {
          const spoken = await transcribeAudioBlob(blob, chatLang);
          if (spoken) {
            setInputText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
          } else {
            setErrorMsg('No clear speech detected. Tap the mic and try again.');
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Could not transcribe voice audio.');
        }
      };
      recorder.start(200);
      setIsListening(true);
    };

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      startRecorderFallback(perm.stream);
      return;
    }

    stopMediaStream(perm.stream);
    const rec = new Ctor();
    const langMeta = CHAT_LANG_OPTIONS.find((l) => l.code === chatLang);
    rec.lang = langMeta?.speechLocale || 'en-IN';
    rec.interimResults = false;
    rec.continuous = false;

    rec.onresult = (event) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        transcripts.push(event.results[i][0]?.transcript || '');
      }
      const spoken = transcripts.join(' ').trim();
      if (spoken) {
        setInputText((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      }
    };
    rec.onerror = async (ev) => {
      setIsListening(false);
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setErrorMsg(
          'Microphone permission was denied. Please allow microphone access in your browser or Settings.'
        );
        return;
      }
      if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        const retry = await requestBrowserMicrophoneStream();
        if (retry.ok && retry.stream) {
          startRecorderFallback(retry.stream);
        } else {
          setErrorMsg(`Microphone input error: ${ev.error}`);
        }
      }
    };
    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
      const retry = await requestBrowserMicrophoneStream();
      if (retry.ok && retry.stream) {
        startRecorderFallback(retry.stream);
      }
    }
  };

  const handleImageFileSelected = (file: File | undefined, autoSwitchSnapSolve: boolean) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      setErrorMsg('Please upload a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image is too large. Please select an image under 6 MB.');
      return;
    }
    setErrorMsg(null);
    if (autoSwitchSnapSolve) {
      setMode('snap-solve');
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      if (!base64) {
        setErrorMsg('Could not read the selected image.');
        return;
      }
      setAttachedImage({
        dataUrl,
        base64,
        mimeType: file.type,
        name: file.name || 'pasted-image.png',
      });
    };
    reader.onerror = () => setErrorMsg('Failed to read the selected image.');
    reader.readAsDataURL(file);
  };

  const handlePdfFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (file.type !== 'application/pdf') {
      setErrorMsg('Please upload a valid .pdf file.');
      return;
    }
    if (file.size > 7 * 1024 * 1024) {
      setErrorMsg('PDF is too large for inline reading. Please keep PDFs under 7 MB.');
      return;
    }
    setErrorMsg(null);
    setMode('pdf');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      if (!base64) {
        setErrorMsg('Could not read the selected PDF.');
        return;
      }
      setAttachedPdf({
        base64,
        name: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    };
    reader.onerror = () => setErrorMsg('Failed to read the selected PDF.');
    reader.readAsDataURL(file);
  };

  const handleTextFileSelected = (file: File | undefined) => {
    if (!file) return;
    if (!TEXT_FILE_EXT_RE.test(file.name) && !file.type.startsWith('text/')) {
      setErrorMsg('Supported text/code files: .txt, .md, .csv, .json, .py, .js, .ts, .java, .cpp, .html, .css');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setErrorMsg('Text/code file is too large. Please keep under 1.5 MB.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setErrorMsg('The selected file appears empty.');
        return;
      }
      setAttachedTextDoc({
        name: file.name,
        text: content.slice(0, 40_000),
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    };
    reader.onerror = () => setErrorMsg('Failed to read the selected file.');
    reader.readAsText(file);
  };

  const handleComposerPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const imgFile = items[i].getAsFile();
        if (imgFile) {
          e.preventDefault();
          handleImageFileSelected(imgFile, false);
          break;
        }
      }
    }
  };

  const handleGenerateMindMap = async () => {
    if (!mindMapTopic.trim() || mindMapLoading) return;
    setMindMapLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai-mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: mindMapTopic.trim(),
          subject: mindMapSubject.trim(),
          language: chatLang,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Could not generate mind map.');
      setMindMapData(json as MindMapResponse);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mind map generation failed.');
    } finally {
      setMindMapLoading(false);
    }
  };

  const startNewChat = (nextMode?: BharatChatMode, temporary = false) => {
    if (isGenerating) {
      abortControllerRef.current?.abort();
    }
    stopSpeech();
    setActiveChatId(makeChatId());
    setActiveChatTitle(temporary ? 'Temporary Chat' : 'New Chat');
    setIsTemporaryChat(temporary);
    setMessages([]);
    setInputText('');
    setAttachedImage(null);
    setAttachedPdf(null);
    setAttachedTextDoc(null);
    setEditingMsgId(null);
    setErrorMsg(null);
    if (nextMode) {
      setMode(nextMode);
    }
    setMobileSidebarOpen(false);
  };

  const restoreChat = (chat: BharatChatRecord) => {
    if (isGenerating) {
      abortControllerRef.current?.abort();
    }
    stopSpeech();
    setIsTemporaryChat(false);
    setActiveChatId(chat.id);
    setActiveChatTitle(chat.title);
    setMode(chat.mode);
    if (chat.language && CHAT_LANG_OPTIONS.some((l) => l.code === chat.language)) {
      setChatLang(chat.language);
    }
    setMessages(
      chat.messages.map((m) => ({
        ...m,
        imagePreviewDataUrl: m.imagePreviewDataUrl || sessionImagesRef.current.get(m.id),
      }))
    );
    setAttachedImage(null);
    setAttachedPdf(null);
    setAttachedTextDoc(null);
    setEditingMsgId(null);
    setErrorMsg(null);
    setMobileSidebarOpen(false);
  };

  const persistConversation = async (
    chatId: string,
    title: string,
    chatMode: BharatChatMode,
    lang: StudyFlowAiLang,
    nextMessages: BharatChatMessageRecord[],
    temporaryFlag: boolean
  ) => {
    if (temporaryFlag || nextMessages.length === 0) return;
    try {
      await saveBharatChat({
        id: chatId,
        title,
        mode: chatMode,
        language: lang,
        messages: nextMessages.map((m) => ({
          id: m.id,
          role: m.role,
          text: m.text,
          mode: m.mode,
          hasImage: m.hasImage,
          createdAtMs: m.createdAtMs,
        })),
        updatedAtMs: Date.now(),
      });
    } catch {
      // Non-fatal persistence error; keep the active conversation visible
    }
  };

  const streamAssistantTurn = async (params: {
    chatId: string;
    chatTitle: string;
    chatMode: BharatChatMode;
    lang: StudyFlowAiLang;
    temporary: boolean;
    conversationTurns: BharatChatMessageRecord[];
    assistantMsgId: string;
    imageBase64?: string;
    imageMimeType?: string;
    pdfBase64?: string;
    pdfName?: string;
    documentName?: string;
    documentText?: string;
    onComplete?: (finalText: string) => void;
  }): Promise<string | null> => {
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGenerating(true);
    setErrorMsg(null);

    let accumulated = '';
    let collectedSources: WebSource[] = [];

    const processEventBlock = (rawEvent: string) => {
      const dataLines = rawEvent
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).trim());
      if (dataLines.length === 0) return;
      const jsonStr = dataLines.join('');
      if (!jsonStr) return;

      let parsed: {
        text?: string;
        done?: boolean;
        error?: string;
        sources?: WebSource[];
      };
      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        return;
      }

      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
        collectedSources = parsed.sources;
      }
      if (typeof parsed.text === 'string' && parsed.text.length > 0) {
        accumulated += parsed.text;
        const snapshotText = accumulated;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === params.assistantMsgId ? { ...m, text: snapshotText } : m
          )
        );
      }
    };

    try {
      const response = await fetch('/api/study-flow-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: params.conversationTurns.map((m) => ({
            role: m.role,
            text: m.text,
          })),
          mode: params.chatMode,
          language: params.lang,
          modelId: activeModelMeta.apiModel,
          reasoningEffort: activeModelMeta.reasoningEffort,
          personality: prefs.personality,
          customInstructions: prefs.customInstructions,
          cartoonCharacterName: cartoonChar.name,
          cartoonCharacterStyle: cartoonChar.teachingStyle,
          enableWebSearch: webSearchEnabled,
          documentName: params.documentName,
          documentText: params.documentText,
          imageBase64: params.imageBase64,
          imageMimeType: params.imageMimeType,
          pdfBase64: params.pdfBase64,
          pdfName: params.pdfName,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || !contentType.includes('text/event-stream')) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || `Request failed (${response.status})`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response body unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

        const events = buffer.split('\n\n');
        buffer = events.pop() || '';
        for (const rawEvent of events) {
          processEventBlock(rawEvent);
        }
      }

      if (buffer.trim()) {
        processEventBlock(buffer);
      }

      if (!accumulated.trim()) {
        throw new Error('Study Flow AI returned an empty response. Please try again.');
      }

      if (collectedSources.length > 0) {
        setSourcesByMsgId((prev) => ({
          ...prev,
          [params.assistantMsgId]: collectedSources,
        }));
      }

      const finalMessages = params.conversationTurns.concat({
        id: params.assistantMsgId,
        role: 'assistant',
        text: accumulated,
        mode: params.chatMode,
        createdAtMs: Date.now(),
      });
      await persistConversation(
        params.chatId,
        params.chatTitle,
        params.chatMode,
        params.lang,
        finalMessages,
        params.temporary
      );

      if (prefs.autoReadReplies && !showVoiceModal) {
        speakText(accumulated, params.assistantMsgId);
      }
      params.onComplete?.(accumulated);
      return accumulated;
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (isAbort) {
        if (accumulated.trim()) {
          const partialMessages = params.conversationTurns.concat({
            id: params.assistantMsgId,
            role: 'assistant',
            text: accumulated,
            mode: params.chatMode,
            createdAtMs: Date.now(),
          });
          await persistConversation(
            params.chatId,
            params.chatTitle,
            params.chatMode,
            params.lang,
            partialMessages,
            params.temporary
          );
        } else {
          setMessages((prev) => prev.filter((m) => m.id !== params.assistantMsgId));
        }
      } else {
        const message =
          err instanceof Error ? err.message : 'Unable to reach Study Flow AI right now.';
        setErrorMsg(message);
        setMessages((prev) => prev.filter((m) => m.id !== params.assistantMsgId || m.text.trim()));
      }
      return null;
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (
    overridePrompt?: string,
    overrideMode?: BharatChatMode,
    onComplete?: (reply: string) => void
  ): Promise<string | null> => {
    if (isGenerating) return null;
    const effectiveMode = overrideMode || mode;
    const rawPrompt = (overridePrompt !== undefined ? overridePrompt : inputText).trim();
    const currentImage = attachedImage;
    const currentPdf = attachedPdf;
    const currentTextDoc = attachedTextDoc;

    if (!rawPrompt && !currentImage && !currentPdf && !currentTextDoc) {
      return null;
    }

    const userText =
      rawPrompt ||
      (currentPdf
        ? `Summarize PDF: ${currentPdf.name} — extract key concepts, formulas & exam questions.`
        : currentTextDoc
        ? `Analyze and explain file: ${currentTextDoc.name}`
        : effectiveMode === 'snap-solve'
        ? 'Please solve this problem from the uploaded image step by step.'
        : 'Please explain this image step by step.');

    const now = Date.now();
    const userMsgId = `msg_u_${now}`;
    const assistantMsgId = `msg_a_${now + 1}`;

    if (currentImage) {
      sessionImagesRef.current.set(userMsgId, currentImage.dataUrl);
    }

    const displayUserText = currentPdf
      ? `[PDF: ${currentPdf.name}] ${userText}`
      : currentTextDoc
      ? `[File: ${currentTextDoc.name}] ${userText}`
      : userText;

    const userMessage: BharatChatMessageRecord = {
      id: userMsgId,
      role: 'user',
      text: displayUserText,
      mode: effectiveMode,
      hasImage: Boolean(currentImage),
      imagePreviewDataUrl: currentImage?.dataUrl,
      createdAtMs: now,
    };

    const assistantPlaceholder: BharatChatMessageRecord = {
      id: assistantMsgId,
      role: 'assistant',
      text: '',
      mode: effectiveMode,
      createdAtMs: now + 1,
    };

    const nextTitle =
      messages.length === 0
        ? currentPdf
          ? `PDF: ${currentPdf.name.slice(0, 40)}`
          : deriveChatTitle(rawPrompt, effectiveMode, Boolean(currentImage), currentTextDoc?.name)
        : activeChatTitle;

    if (messages.length === 0) {
      setActiveChatTitle(nextTitle);
    }

    const turnsForApi = [...messages, userMessage];
    setMessages([...turnsForApi, assistantPlaceholder]);
    if (overridePrompt === undefined) {
      setInputText('');
    }
    setAttachedImage(null);
    setAttachedPdf(null);
    setAttachedTextDoc(null);
    if (overrideMode) {
      setMode(overrideMode);
    }

    return await streamAssistantTurn({
      chatId: activeChatId,
      chatTitle: nextTitle,
      chatMode: effectiveMode,
      lang: chatLang,
      temporary: isTemporaryChat,
      conversationTurns: turnsForApi,
      assistantMsgId,
      imageBase64: currentImage?.base64,
      imageMimeType: currentImage?.mimeType,
      pdfBase64: currentPdf?.base64,
      pdfName: currentPdf?.name,
      documentName: currentTextDoc?.name,
      documentText: currentTextDoc?.text,
      onComplete,
    });
  };

  const handleSaveEditedUserMessage = async (msgId: string) => {
    if (isGenerating) return;
    const trimmed = editingDraft.trim();
    if (!trimmed) return;
    const idx = messages.findIndex((m) => m.id === msgId);
    if (idx === -1) return;

    const original = messages[idx];
    const updatedUserMsg: BharatChatMessageRecord = {
      ...original,
      text: trimmed,
    };
    const priorTurns = messages.slice(0, idx);
    const turnsUpToEdited = [...priorTurns, updatedUserMsg];

    const previewDataUrl =
      original.imagePreviewDataUrl || sessionImagesRef.current.get(original.id);
    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    if (previewDataUrl && previewDataUrl.startsWith('data:')) {
      const match = previewDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        imageMimeType = match[1];
        imageBase64 = match[2];
      }
    }

    const freshAssistantId = `msg_a_${Date.now()}`;
    const placeholder: BharatChatMessageRecord = {
      id: freshAssistantId,
      role: 'assistant',
      text: '',
      mode,
      createdAtMs: Date.now(),
    };

    setEditingMsgId(null);
    setEditingDraft('');
    setMessages([...turnsUpToEdited, placeholder]);

    await streamAssistantTurn({
      chatId: activeChatId,
      chatTitle: activeChatTitle,
      chatMode: mode,
      lang: chatLang,
      temporary: isTemporaryChat,
      conversationTurns: turnsUpToEdited,
      assistantMsgId: freshAssistantId,
      imageBase64,
      imageMimeType,
    });
  };

  const handleRegenerate = async (assistantMsgId: string) => {
    if (isGenerating) return;
    const idx = messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;

    const turnsBefore = messages.slice(0, idx);
    const lastTurn = turnsBefore[turnsBefore.length - 1];
    if (!lastTurn || lastTurn.role !== 'user') return;

    const previewDataUrl =
      lastTurn.imagePreviewDataUrl || sessionImagesRef.current.get(lastTurn.id);
    let imageBase64: string | undefined;
    let imageMimeType: string | undefined;
    if (previewDataUrl && previewDataUrl.startsWith('data:')) {
      const match = previewDataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      if (match) {
        imageMimeType = match[1];
        imageBase64 = match[2];
      }
    }

    const freshAssistantId = `msg_a_${Date.now()}`;
    const placeholder: BharatChatMessageRecord = {
      id: freshAssistantId,
      role: 'assistant',
      text: '',
      mode,
      createdAtMs: Date.now(),
    };

    setMessages([...turnsBefore, placeholder]);
    await streamAssistantTurn({
      chatId: activeChatId,
      chatTitle: activeChatTitle,
      chatMode: mode,
      lang: chatLang,
      temporary: isTemporaryChat,
      conversationTurns: turnsBefore,
      assistantMsgId: freshAssistantId,
      imageBase64,
      imageMimeType,
    });
  };

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  const handleCopyMessage = async (msg: BharatChatMessageRecord) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedMsgId(msg.id);
      window.setTimeout(() => setCopiedMsgId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveResponseToNotes = (msg: BharatChatMessageRecord) => {
    const modeLabel = AI_MODES.find((m) => m.id === msg.mode)?.label || 'Study Flow AI';
    onSaveAsNote({
      title: activeChatTitle !== 'New Chat' ? activeChatTitle : `${modeLabel} Study Note`,
      subject: `Study Flow AI · ${modeLabel}`,
      cues: `Generated with Study Flow AI (${chatLang.toUpperCase()})`,
      body: msg.text,
      summary: stripMarkdownForSpeech(msg.text).slice(0, 220),
    });
    setSavedNoteMsgId(msg.id);
    window.setTimeout(() => setSavedNoteMsgId(null), 2000);
  };

  const handleSaveResponseAsFlashcards = (msg: BharatChatMessageRecord) => {
    if (!onSaveAsFlashcardDeck) return;
    const lines = msg.text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const cards: Array<{ front: string; back: string }> = [];
    let pendingQ = '';
    for (const line of lines) {
      const qMatch = line.match(/^(?:\*\*)?(?:Q\d*[:.\s]|Question\s*\d*[:.\s])(?:\*\*)?\s*(.+)$/i);
      const aMatch = line.match(/^(?:\*\*)?(?:A\d*[:.\s]|Answer\s*\d*[:.\s])(?:\*\*)?\s*(.+)$/i);
      if (qMatch) {
        pendingQ = qMatch[1].replace(/\*\*/g, '').trim();
      } else if (aMatch && pendingQ) {
        cards.push({ front: pendingQ, back: aMatch[1].replace(/\*\*/g, '').trim() });
        pendingQ = '';
      }
    }
    if (cards.length === 0) {
      const blocks = msg.text.split(/\n{2,}/).filter((b) => b.trim().length > 10);
      blocks.slice(0, 6).forEach((b, i) => {
        const clean = stripMarkdownForSpeech(b);
        cards.push({
          front: `${activeChatTitle.slice(0, 50)} — Key Concept ${i + 1}`,
          back: clean.slice(0, 260),
        });
      });
    }
    if (cards.length > 0) {
      onSaveAsFlashcardDeck({
        title: `${activeChatTitle.slice(0, 42)} Cards`,
        subject: AI_MODES.find((m) => m.id === msg.mode)?.label || 'Study Flow AI',
        cards: cards.slice(0, 12),
      });
      setSavedDeckMsgId(msg.id);
      window.setTimeout(() => setSavedDeckMsgId(null), 2000);
    }
  };

  const handleExportMarkdown = () => {
    if (messages.length === 0) return;
    const lines = [
      `# ${activeChatTitle}`,
      `Mode: ${activeModeMeta.label} | Model: ${activeModelMeta.name} | Exported: ${new Date().toLocaleString()}`,
      '',
      ...messages.map((m) =>
        `### ${m.role === 'user' ? 'You' : 'StudyFlow AI'}\n\n${m.text}\n`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChatTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'studyflow-chat'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const togglePinChat = (chatId: string) => {
    setPinnedIds((prev) =>
      prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [chatId, ...prev]
    );
  };

  const toggleArchiveChat = (chatId: string) => {
    setArchivedIds((prev) =>
      prev.includes(chatId) ? prev.filter((id) => id !== chatId) : [chatId, ...prev]
    );
    setPinnedIds((prev) => prev.filter((id) => id !== chatId));
  };

  const handleSubmitRename = async (chatId: string) => {
    const trimmed = renameDraft.trim();
    if (trimmed) {
      await renameBharatChat(chatId, trimmed);
      if (chatId === activeChatId) {
        setActiveChatTitle(trimmed);
      }
    }
    setRenamingChatId(null);
    setRenameDraft('');
  };

  const handleConfirmDelete = async (chatId: string) => {
    await deleteBharatChat(chatId);
    setConfirmDeleteChatId(null);
    setPinnedIds((prev) => prev.filter((id) => id !== chatId));
    setArchivedIds((prev) => prev.filter((id) => id !== chatId));
    if (chatId === activeChatId) {
      startNewChat();
    }
  };

  const handleSendMessageRef = useRef(handleSendMessage);
  useEffect(() => {
    handleSendMessageRef.current = handleSendMessage;
  });

  // Live Voice Chat loop (requests real mic permission + supports MediaRecorder transcription fallback)
  const submitSpokenVoiceTurn = async (spokenText: string) => {
    const clean = spokenText.trim();
    if (!clean) {
      setVoicePhase('idle');
      return;
    }
    setVoiceTranscript(clean);
    setVoicePhase('thinking');
    setVoiceReplyPreview('');
    const reply = await handleSendMessageRef.current(clean, undefined, (finalReply) => {
      setVoiceReplyPreview(stripMarkdownForSpeech(finalReply).slice(0, 260));
    });
    if (reply) {
      setVoicePhase('speaking');
      speakText(reply, `voice_${Date.now()}`, () => {
        setVoicePhase('idle');
      });
    } else {
      setVoicePhase('idle');
    }
  };

  const stopLiveVoiceHardware = useCallback(() => {
    voiceModalRecRef.current?.stop();
    if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
      try {
        micRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    stopMediaStream(micStreamRef.current);
    micStreamRef.current = null;
  }, []);

  const startLiveVoiceTurn = useCallback(async () => {
    stopSpeech();
    voiceModalRecRef.current?.stop();
    setErrorMsg(null);

    const perm = await requestBrowserMicrophoneStream();
    if (!perm.ok || !perm.stream) {
      setVoicePhase('idle');
      setErrorMsg(perm.error || 'Please allow microphone access to talk and explain.');
      return;
    }

    const startModalRecorder = (stream: MediaStream) => {
      if (typeof MediaRecorder === 'undefined') {
        stopMediaStream(stream);
        setVoicePhase('idle');
        setErrorMsg('Voice recording is not supported in this browser.');
        return;
      }
      micStreamRef.current = stream;
      micChunksRef.current = [];
      const mime = getBestAudioRecorderMime();
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      micRecorderRef.current = recorder;
      setVoicePhase('listening');
      setVoiceTranscript('Recording... tap the orb when finished speaking.');

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) micChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(micChunksRef.current, {
          type: recorder.mimeType || mime || 'audio/webm',
        });
        micChunksRef.current = [];
        stopMediaStream(micStreamRef.current);
        micStreamRef.current = null;
        if (blob.size < 400) {
          setVoiceTranscript('');
          setVoicePhase('idle');
          return;
        }
        setVoicePhase('thinking');
        setVoiceTranscript('Transcribing your voice...');
        try {
          const spoken = await transcribeAudioBlob(blob, chatLang);
          if (spoken) {
            await submitSpokenVoiceTurn(spoken);
          } else {
            setVoiceTranscript('No speech detected. Tap the orb to try again.');
            setVoicePhase('idle');
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : 'Voice transcription failed.');
          setVoicePhase('idle');
        }
      };
      recorder.start(200);
    };

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      startModalRecorder(perm.stream);
      return;
    }

    stopMediaStream(perm.stream);
    const rec = new Ctor();
    const langMeta = CHAT_LANG_OPTIONS.find((l) => l.code === chatLang);
    rec.lang = langMeta?.speechLocale || 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;

    let finalSpoken = '';
    let fellBackToRecorder = false;
    setVoicePhase('listening');
    setVoiceTranscript('');

    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i++) {
        parts.push(event.results[i][0]?.transcript || '');
      }
      const txt = parts.join(' ').trim();
      finalSpoken = txt;
      setVoiceTranscript(txt);
    };

    rec.onerror = async (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setVoicePhase('idle');
        setErrorMsg('Microphone permission was denied. Please allow it in your browser settings.');
        return;
      }
      if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        fellBackToRecorder = true;
        const retry = await requestBrowserMicrophoneStream();
        if (retry.ok && retry.stream) {
          startModalRecorder(retry.stream);
        } else {
          setVoicePhase('idle');
        }
      } else {
        setVoicePhase('idle');
      }
    };

    rec.onend = async () => {
      if (fellBackToRecorder) return;
      await submitSpokenVoiceTurn(finalSpoken);
    };

    voiceModalRecRef.current = rec;
    try {
      rec.start();
    } catch {
      const retry = await requestBrowserMicrophoneStream();
      if (retry.ok && retry.stream) {
        startModalRecorder(retry.stream);
      } else {
        setVoicePhase('idle');
      }
    }
  }, [chatLang, speakText, stopSpeech]); // eslint-disable-line react-hooks/exhaustive-deps

  const openVoiceChatModal = () => {
    setShowVoiceModal(true);
    setVoiceReplyPreview('');
    setVoiceTranscript('');
    window.setTimeout(() => {
      startLiveVoiceTurn();
    }, 180);
  };

  const closeVoiceChatModal = () => {
    stopLiveVoiceHardware();
    stopSpeech();
    setVoicePhase('idle');
    setShowVoiceModal(false);
  };

  // Auto-restart listening when speech ends if voiceAutoLoop is enabled and modal is open
  useEffect(() => {
    if (showVoiceModal && voiceAutoLoop && voicePhase === 'idle' && voiceReplyPreview) {
      const t = window.setTimeout(() => {
        if (showVoiceModal && voiceAutoLoop) {
          startLiveVoiceTurn();
        }
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [showVoiceModal, voiceAutoLoop, voicePhase, voiceReplyPreview]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderChatRow = (chat: BharatChatRecord) => {
    const isSelected = chat.id === activeChatId && !isTemporaryChat;
    const isRenaming = renamingChatId === chat.id;
    const isConfirmDelete = confirmDeleteChatId === chat.id;
    const isPinned = pinnedSet.has(chat.id);
    const isArchived = archivedSet.has(chat.id);

    return (
      <div
        key={chat.id}
        className={`group rounded-xl transition-colors ${
          isSelected
            ? 'bg-slate-200/80 dark:bg-slate-800 text-slate-900 dark:text-white'
            : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
        }`}
      >
        {isRenaming ? (
          <div className="p-2 space-y-1.5">
            <input
              type="text"
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmitRename(chat.id);
                if (e.key === 'Escape') setRenamingChatId(null);
              }}
              autoFocus
              aria-label="Rename conversation"
              className="w-full h-8 px-2.5 rounded-lg border border-blue-500 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setRenamingChatId(null)}
                className="px-2 py-1 rounded-md text-[11px] text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSubmitRename(chat.id)}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900"
              >
                Save
              </button>
            </div>
          </div>
        ) : isConfirmDelete ? (
          <div className="p-2.5 space-y-2 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900">
            <p className="text-[11px] font-medium text-rose-800 dark:text-rose-200">
              Delete &quot;{chat.title.slice(0, 26)}&quot;?
            </p>
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteChatId(null)}
                className="px-2 py-1 rounded-md text-[11px] text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDelete(chat.id)}
                className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-rose-600 text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1 px-2.5 py-2">
            <button
              type="button"
              onClick={() => restoreChat(chat)}
              className="flex-1 min-w-0 text-left flex items-center gap-2"
            >
              {isPinned && <Pin className="w-3 h-3 text-blue-600 dark:text-sky-400 shrink-0" />}
              <span className="text-[13px] font-medium truncate">{chat.title}</span>
            </button>

            <div className="flex items-center gap-0.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
              <button
                type="button"
                onClick={() => togglePinChat(chat.id)}
                title={isPinned ? 'Unpin chat' : 'Pin chat'}
                aria-label={isPinned ? 'Unpin chat' : 'Pin chat'}
                className="p-1 rounded-md text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 hover:bg-white dark:hover:bg-slate-700"
              >
                {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteChatId(null);
                  setRenamingChatId(chat.id);
                  setRenameDraft(chat.title);
                }}
                title="Rename chat"
                aria-label={`Rename ${chat.title}`}
                className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => toggleArchiveChat(chat.id)}
                title={isArchived ? 'Unarchive chat' : 'Archive chat'}
                aria-label={isArchived ? 'Unarchive chat' : 'Archive chat'}
                className="p-1 rounded-md text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-slate-700"
              >
                {isArchived ? <ArchiveRestore className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenamingChatId(null);
                  setConfirmDeleteChatId(chat.id);
                }}
                title="Delete chat"
                aria-label={`Delete ${chat.title}`}
                className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-50/90 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800">
      <div className="p-3 space-y-2.5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => startNewChat(undefined, false)}
            className="flex-1 inline-flex items-center justify-between h-9 px-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>New chat</span>
            </span>
            <SquarePen className="w-3.5 h-3.5 text-slate-500" />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSidebarOpen(false);
              setMobileSidebarOpen(false);
            }}
            aria-label="Collapse sidebar"
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search chats"
            className="w-full h-8 pl-8 pr-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setSidebarTab('active')}
            className={`h-7 rounded-md text-[11px] font-semibold transition-colors ${
              sidebarTab === 'active'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Chats
          </button>
          <button
            type="button"
            onClick={() => setSidebarTab('archived')}
            className={`h-7 rounded-md text-[11px] font-semibold transition-colors ${
              sidebarTab === 'archived'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Archived ({archivedChatsCount})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
        {totalFilteredCount === 0 ? (
          <div className="px-3 py-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
            <MessageSquare className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-700" />
            <p>
              {searchQuery
                ? 'No chats match your search.'
                : sidebarTab === 'archived'
                ? 'No archived chats yet.'
                : 'Your conversations appear here automatically.'}
            </p>
          </div>
        ) : (
          <>
            {pinnedChats.length > 0 && (
              <div className="space-y-0.5">
                <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  Pinned
                </p>
                {pinnedChats.map(renderChatRow)}
              </div>
            )}

            {(['Today', 'Yesterday', 'Previous 7 Days', 'Older'] as const).map((bucket) => {
              const items = groupedChats[bucket];
              if (items.length === 0) return null;
              return (
                <div key={bucket} className="space-y-0.5">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {bucket}
                  </p>
                  {items.map(renderChatRow)}
                </div>
              );
            })}
          </>
        )}
      </div>

      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 space-y-1.5 bg-white/70 dark:bg-slate-900/60">
        <button
          type="button"
          onClick={() => setShowSettingsModal(true)}
          className="w-full flex items-center justify-between gap-2 px-2.5 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
            <span>Custom Instructions</span>
          </span>
          {prefs.customInstructions.trim() && (
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          )}
        </button>

        {user ? (
          <div className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300">
            <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-medium truncate text-slate-800 dark:text-slate-100">
                {user.displayName || user.email || 'Signed In'}
              </p>
              <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                Synced with StudyFlow Cloud
              </p>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
            <span>Sign in to sync chats</span>
          </button>
        )}
      </div>
    </div>
  );

  const composerBox = (
    <div className="w-full max-w-3xl mx-auto space-y-2">
      {attachedImage && (
        <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
          <img
            src={attachedImage.dataUrl}
            alt="Selected educational attachment"
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
              {attachedImage.name}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {mode === 'snap-solve'
                ? 'Snap & Solve photo attached'
                : 'Image ready for analysis'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAttachedImage(null)}
            aria-label="Remove attached image"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {attachedPdf && (
        <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-orange-200 dark:border-orange-900/70 bg-orange-50/70 dark:bg-orange-950/30">
          <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
              {attachedPdf.name} ({attachedPdf.sizeKb} KB)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              PDF attached — ask questions or hit Send to summarize
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAttachedPdf(null)}
            aria-label="Remove attached PDF"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {attachedTextDoc && (
        <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-blue-200 dark:border-sky-900/70 bg-blue-50/60 dark:bg-sky-950/30">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-sky-900/50 text-blue-700 dark:text-sky-300 flex items-center justify-center shrink-0">
            <FileCode2 className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
              {attachedTextDoc.name} ({attachedTextDoc.sizeKb} KB)
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Document/code text loaded into context
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAttachedTextDoc(null)}
            aria-label="Remove attached file"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="rounded-3xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus-within:border-slate-400 dark:focus-within:border-slate-500 shadow-xs transition-all px-3 pt-2.5 pb-2">
        <textarea
          ref={composerRef}
          rows={1}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onPaste={handleComposerPaste}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage();
            }
          }}
          placeholder={
            mode === 'snap-solve'
              ? 'Upload a problem photo or type your math/science question...'
              : mode === 'pdf'
              ? 'Attach a PDF or ask StudyFlow AI to analyze a chapter...'
              : 'Message StudyFlow AI (paste images or ask in EN / తెలుగు / हिन्दी)...'
          }
          aria-label="Message StudyFlow AI"
          className="w-full resize-none bg-transparent px-1.5 py-1 text-sm sm:text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none max-h-44 leading-6"
        />

        <div className="flex items-center justify-between gap-2 pt-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <div ref={attachMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowAttachMenu((v) => !v)}
                aria-label="Attach files or photos"
                title="Attach photo, camera snap, PDF, or text/code file"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>

              {showAttachMenu && (
                <div className="absolute bottom-11 left-0 z-30 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAttachMenu(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <ImagePlus className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    <span>Upload Image</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAttachMenu(false);
                      snapFileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Camera className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Camera Snap &amp; Solve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAttachMenu(false);
                      pdfFileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <FileUp className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <span>Upload PDF Document</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAttachMenu(false);
                      docFileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Paperclip className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Text, CSV or Code File</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setWebSearchEnabled((v) => !v)}
              title="Toggle Web Search grounding"
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-medium border transition-colors ${
                webSearchEnabled
                  ? 'bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 border-blue-300 dark:border-sky-700'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>

            <div ref={modelMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowModelMenu((v) => !v)}
                title="Switch AI model & study mode"
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <activeModeMeta.Icon className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                <span className="max-w-[115px] truncate">{activeModelMeta.name}</span>
                <span className="hidden md:inline text-slate-400 max-w-[120px] truncate">
                  · {activeModeMeta.label}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              {showModelMenu && (
                <div className="absolute left-0 bottom-10 z-40 w-[310px] sm:w-[370px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-2 space-y-2 max-h-[65vh] overflow-y-auto">
                  <div className="px-2 pt-1">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      AI Models
                    </p>
                  </div>
                  <div className="space-y-1">
                    {MODEL_OPTIONS.map((opt) => {
                      const active = prefs.modelPreset === opt.id;
                      const IconComp = opt.Icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setPrefs((p) => ({ ...p, modelPreset: opt.id }));
                            setShowModelMenu(false);
                          }}
                          className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors ${
                            active
                              ? 'bg-slate-100 dark:bg-slate-800'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-sky-950/60 text-blue-700 dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
                            <IconComp className="w-4 h-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                                {opt.name}
                              </span>
                              <span className="text-[10px] font-medium text-blue-700 dark:text-sky-400">
                                {opt.badge}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {opt.description}
                            </p>
                          </div>
                          {active && (
                            <Check className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-1" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2 px-2">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                      Specialized Study Mode
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {AI_MODES.map((m) => {
                        const active = mode === m.id;
                        const IconComp = m.Icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setMode(m.id);
                              setShowModelMenu(false);
                            }}
                            className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] font-medium text-left transition-colors ${
                              active
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <IconComp className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{m.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleVoiceInput}
              title={isListening ? 'Stop microphone' : 'Speak into microphone'}
              aria-label={isListening ? 'Stop microphone' : 'Speak into microphone'}
              className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isListening ? 'Stop' : 'Mic'}</span>
            </button>

            <button
              type="button"
              onClick={openVoiceChatModal}
              title="Talk with microphone & hear AI explain aloud"
              aria-label="Speak and Explain with Voice"
              className="h-8 px-2.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors"
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Speak &amp; Explain</span>
            </button>

            {isGenerating ? (
              <button
                type="button"
                onClick={handleStopGeneration}
                aria-label="Stop generating"
                className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 flex items-center justify-center transition-opacity"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputText.trim() && !attachedImage && !attachedPdf && !attachedTextDoc}
                aria-label="Send message"
                className="w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-25 disabled:pointer-events-none flex items-center justify-center transition-opacity"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
        {isTemporaryChat
          ? 'Temporary Chat active — messages will not appear in your history.'
          : `${activeModelMeta.name} · Press Enter to send, Shift+Enter for new line`}
      </p>
    </div>
  );

  return (
    <div className="relative flex rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden min-h-[700px] lg:h-[calc(100vh-195px)]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleImageFileSelected(e.target.files?.[0], false);
          e.target.value = '';
        }}
      />
      <input
        ref={snapFileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          handleImageFileSelected(e.target.files?.[0], true);
          e.target.value = '';
        }}
      />
      <input
        ref={pdfFileInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          handlePdfFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={docFileInputRef}
        type="file"
        accept=".txt,.md,.csv,.json,.py,.js,.jsx,.ts,.tsx,.java,.cpp,.c,.h,.html,.css,.sql,.xml,.yaml,.yml"
        className="hidden"
        onChange={(e) => {
          handleTextFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {isSidebarOpen && (
        <aside className="hidden lg:block w-[272px] shrink-0 h-full">
          {sidebarContent}
        </aside>
      )}

      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 h-full bg-white dark:bg-slate-900">
        {/* Top ChatGPT-style Header */}
        <header className="px-3 sm:px-5 h-14 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-2 shrink-0 bg-white/95 dark:bg-slate-900/95">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (window.innerWidth >= 1024) {
                  setIsSidebarOpen((s) => !s);
                } else {
                  setMobileSidebarOpen(true);
                }
              }}
              aria-label="Toggle sidebar"
              className={`h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 items-center justify-center transition-colors shrink-0 ${
                isSidebarOpen ? 'flex lg:hidden' : 'flex'
              }`}
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>

            <span className="text-sm font-display font-bold text-slate-900 dark:text-white truncate px-1">
              StudyFlow AI
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full border border-amber-300/70 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/40 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
              <CartoonCharacterAvatar character={cartoonChar} mode="portrait" size="xs" />
              <span className="truncate max-w-[110px]">{cartoonChar.name}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setWorkspaceMode('visual-studio')}
                className={`inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  workspaceMode === 'visual-studio'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Visual Studio</span>
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('chat')}
                className={`px-2.5 h-7 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  workspaceMode === 'chat'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                AI Chat
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('tutor-studio')}
                className={`inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  workspaceMode === 'tutor-studio'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-indigo-100'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Tutor Studio</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setWorkspaceMode('chat');
                startNewChat(undefined, !isTemporaryChat);
              }}
              title="Toggle Temporary Chat (not saved to history)"
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                isTemporaryChat
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Ghost className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Temporary</span>
            </button>

            <button
              type="button"
              onClick={() => setShowMindMapPanel((v) => !v)}
              title="Interactive AI Mind Map"
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                showMindMapPanel
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Mind Map</span>
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                title="Download chat as Markdown"
                aria-label="Export chat"
                className="h-8 w-8 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            )}

            <label className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 shrink-0">
              <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              <span className="sr-only">Explanation language</span>
              <select
                value={chatLang}
                onChange={(e) => setChatLang(e.target.value)}
                aria-label="Explanation language"
                className="bg-transparent text-[11px] font-medium focus:outline-none cursor-pointer max-w-[110px] sm:max-w-[145px]"
              >
                {CHAT_LANG_OPTIONS.map((opt) => (
                  <option
                    key={opt.code}
                    value={opt.code}
                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    {opt.native === opt.label ? opt.label : `${opt.native} · ${opt.label}`}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        {workspaceMode === 'visual-studio' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            <CanvaAiWorkspaceView
              language={language}
              grade={grade || 'Class 10'}
              displayName={displayName || activeDisplayName}
              studyId={studyId || activeStudyId}
              onNavigateTab={(tab) => {
                if (tab === 'study-flow-ai') {
                  setWorkspaceMode('chat');
                } else {
                  onNavigateTab?.(tab);
                }
              }}
              onOpenVoiceTalk={() => onOpenVoiceTalk?.()}
            />
          </div>
        ) : workspaceMode === 'tutor-studio' ? (
          <UltimateAiTutorHub
            language={chatLang}
            onChangeLanguage={(nextLang) => setChatLang(nextLang)}
            onSaveAsNote={(p) =>
              onSaveAsNote({
                title: p.title,
                subject: p.subject,
                cues: p.cues,
                body: p.summary,
                summary: p.summary.slice(0, 280),
              })
            }
            onSaveAsFlashcardDeck={onSaveAsFlashcardDeck}
          />
        ) : (
        <>
        {showMindMapPanel && (
          <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/90 p-4 sm:px-6 space-y-3 max-h-[340px] overflow-y-auto shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Network className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Interactive AI Mind Map Generator
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowMindMapPanel(false)}
                className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={mindMapTopic}
                onChange={(e) => setMindMapTopic(e.target.value)}
                placeholder="Topic (e.g. Photosynthesis, Newton's Laws, Quantum Computing)"
                className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={mindMapSubject}
                onChange={(e) => setMindMapSubject(e.target.value)}
                placeholder="Subject"
                className="w-44 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                disabled={mindMapLoading || !mindMapTopic.trim()}
                onClick={handleGenerateMindMap}
                className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {mindMapLoading ? 'Mapping...' : 'Generate Mind Map'}
              </button>
            </div>
            {mindMapData && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-900 rounded-xl px-4 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-300">
                      {mindMapData.centralTopic}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {mindMapData.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const mdBody = mindMapData.branches
                        .map(
                          (b) =>
                            `### ${b.title}\n` +
                            b.subtopics.map((st) => `- **${st.label}**: ${st.note}`).join('\n')
                        )
                        .join('\n\n');
                      onSaveAsNote({
                        title: `Mind Map: ${mindMapData.centralTopic}`,
                        subject: mindMapSubject || 'Visual Mind Map',
                        cues: mindMapData.branches.map((b) => b.title).join(' · '),
                        body: mdBody,
                        summary: mindMapData.summary,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium whitespace-nowrap"
                  >
                    Save Map to Notes
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {mindMapData.branches.map((branch, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-1.5"
                    >
                      <p className="text-xs font-semibold text-blue-700 dark:text-sky-300">
                        {idx + 1}. {branch.title}
                      </p>
                      <ul className="space-y-1">
                        {branch.subtopics.map((sub, sIdx) => (
                          <li key={sIdx} className="text-[11px] text-slate-700 dark:text-slate-300">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {sub.label}:
                            </span>{' '}
                            {sub.note}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Scroll Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
          {errorMsg && (
            <div
              role="alert"
              className="max-w-3xl mx-auto mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2"
            >
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="Dismiss error"
                className="p-1 rounded-md hover:bg-rose-100 dark:hover:bg-rose-900"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {messages.length === 0 ? (
            <div className="max-w-3xl mx-auto min-h-full flex flex-col items-center justify-center py-6 space-y-6">
              <div className="text-center space-y-2">
                {isTemporaryChat ? (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 mb-1">
                    <Ghost className="w-3.5 h-3.5" />
                    <span>Temporary Chat</span>
                  </div>
                ) : null}
                <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
                  {isTemporaryChat
                    ? 'Ask anything privately'
                    : `Learn with ${cartoonChar.name} — What can I help with today?`}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Chat, solve math photos, summarize PDFs &amp; code, or pick any of the 25 cartoon characters below to explain lessons in English, తెలుగు, or हिन्दी.
                </p>
              </div>

              <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/80 p-3">
                <CartoonCharacterPicker
                  selectedId={cartoonChar.id}
                  onSelect={(c) => setCartoonChar(setSelectedCartoonCharacterId(c.id))}
                  compact
                  label="Choose Cartoon Lesson Explainer (All 25 Characters)"
                />
              </div>

              {/* Centered ChatGPT-style Composer */}
              {composerBox}

              {/* Quick Starter Prompts */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {QUICK_STARTERS.map((q) => {
                  const IconComp = q.Icon;
                  return (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => {
                        if (q.action === 'snap') {
                          setMode('snap-solve');
                          snapFileInputRef.current?.click();
                        } else if (q.action === 'pdf') {
                          setMode('pdf');
                          pdfFileInputRef.current?.click();
                        } else if (q.prompt) {
                          handleSendMessage(q.prompt, q.mode);
                        }
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors shadow-2xs"
                    >
                      <IconComp className={`w-3.5 h-3.5 ${q.tint}`} />
                      <span>{q.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowAllToolsDrawer((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-blue-700 dark:text-sky-400 transition-colors"
                >
                  <span>{showAllToolsDrawer ? 'Hide 19 AI Tools' : 'Explore 19 AI Study Tools'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${showAllToolsDrawer ? 'rotate-180' : ''}`}
                  />
                </button>
              </div>

              {showAllToolsDrawer && (
                <div className="w-full space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {[
                      { id: 'all', label: 'All 19 AI Tools' },
                      { id: 'core', label: 'Core Tutor & Quizzes' },
                      { id: 'stem', label: 'Math, Science, Coding & Writing' },
                      { id: 'plan', label: 'PDF, Mind Maps & Career' },
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setModeFilterCat(cat.id as 'all' | 'core' | 'stem' | 'plan')}
                        className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                          modeFilterCat === cat.id
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {AI_MODES.filter((m) => modeFilterCat === 'all' || m.category === modeFilterCat).map((m) => {
                      const IconComp = m.Icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (m.id === 'snap-solve') {
                              setMode('snap-solve');
                              snapFileInputRef.current?.click();
                            } else if (m.id === 'pdf') {
                              setMode('pdf');
                              pdfFileInputRef.current?.click();
                            } else if (m.id === 'mindmap') {
                              setMode('mindmap');
                              setShowMindMapPanel(true);
                            } else {
                              handleSendMessage(m.samplePrompt, m.id);
                            }
                          }}
                          className="group text-left p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:bg-white dark:hover:bg-slate-800/80 hover:border-blue-400 dark:hover:border-sky-500 transition-all"
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <div
                              className={`w-7 h-7 rounded-lg ${m.accentBg} ${m.accentText} flex items-center justify-center shrink-0`}
                            >
                              <IconComp className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {m.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                            {m.shortDesc}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6 pb-4">
              {messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const isLastMessage = idx === messages.length - 1;
                const isStreamingThis = isGenerating && !isUser && isLastMessage;
                const imgSrc =
                  msg.imagePreviewDataUrl || sessionImagesRef.current.get(msg.id);
                const webSources = sourcesByMsgId[msg.id] || [];
                const feedback = msgFeedback[msg.id];

                if (isUser) {
                  const isEditingThis = editingMsgId === msg.id;
                  return (
                    <div key={msg.id} className="group flex flex-col items-end gap-1.5">
                      {isEditingThis ? (
                        <div className="w-full max-w-[90%] rounded-2xl border border-blue-400 dark:border-sky-600 bg-slate-50 dark:bg-slate-950 p-3 space-y-2.5">
                          <textarea
                            rows={3}
                            value={editingDraft}
                            onChange={(e) => setEditingDraft(e.target.value)}
                            autoFocus
                            className="w-full resize-y bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveEditedUserMessage(msg.id)}
                              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                            >
                              Save &amp; Submit
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="max-w-[85%] sm:max-w-[75%] rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 px-4 py-3 space-y-2">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt="Uploaded study problem"
                                className="max-h-56 rounded-xl border border-slate-200 dark:border-slate-700 object-contain bg-black/10"
                              />
                            ) : msg.hasImage ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-medium">
                                <ImagePlus className="w-3.5 h-3.5" />
                                <span>Attached image</span>
                              </div>
                            ) : null}
                            <p className="text-[15px] whitespace-pre-wrap leading-relaxed">
                              {msg.text}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pr-1">
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg)}
                              aria-label="Copy prompt"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {copiedMsgId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setEditingDraft(msg.text);
                              }}
                              aria-label="Edit message"
                              title="Edit message & regenerate"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3.5">
                    <CartoonCharacterAvatar
                      character={cartoonChar}
                      mode="portrait"
                      size="sm"
                      speaking={isStreamingThis}
                      className="mt-0.5"
                    />

                    <div className="flex-1 min-w-0 space-y-2.5">
                      {msg.text ? (
                        <div>
                          <SafeMarkdownMessage content={msg.text} />
                          {isStreamingThis && (
                            <span
                              aria-label="Generating"
                              className="inline-block w-2 h-4 ml-1 align-middle bg-slate-800 dark:bg-slate-200 animate-pulse rounded-xs"
                            />
                          )}
                        </div>
                      ) : (
                        <div
                          role="status"
                          aria-label="Thinking"
                          className="flex items-center gap-2 py-2 text-xs text-slate-500 dark:text-slate-400"
                        >
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-slate-500 dark:bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                            <span className="w-2 h-2 rounded-full bg-slate-500 dark:bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                            <span className="w-2 h-2 rounded-full bg-slate-500 dark:bg-slate-400 animate-bounce" />
                          </span>
                          <span>Thinking...</span>
                        </div>
                      )}

                      {webSources.length > 0 && !isStreamingThis && (
                        <div className="pt-2 space-y-1.5">
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5" />
                            <span>Web Sources</span>
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {webSources.map((src, sIdx) => (
                              <a
                                key={sIdx}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:border-blue-400 text-[11px] text-slate-700 dark:text-slate-300 max-w-[240px]"
                              >
                                <span className="truncate">{src.title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {msg.text && !isStreamingThis && (
                        <div className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(msg)}
                              aria-label="Copy response"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              {copiedMsgId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleVoiceOutput(msg)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                                speakingMsgId === msg.id
                                  ? 'bg-blue-50 dark:bg-sky-950 text-blue-700 dark:text-sky-300'
                                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              {speakingMsgId === msg.id ? (
                                <>
                                  <VolumeX className="w-3.5 h-3.5" />
                                  <span>Stop</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" />
                                  <span>Read aloud</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setMsgFeedback((prev) => ({ ...prev, [msg.id]: 'up' }))
                              }
                              aria-label="Good response"
                              className={`p-1.5 rounded-lg transition-colors ${
                                feedback === 'up'
                                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setMsgFeedback((prev) => ({ ...prev, [msg.id]: 'down' }))
                              }
                              aria-label="Bad response"
                              className={`p-1.5 rounded-lg transition-colors ${
                                feedback === 'down'
                                  ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRegenerate(msg.id)}
                              disabled={isGenerating}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>Regenerate</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSaveResponseToNotes(msg)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            >
                              {savedNoteMsgId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-600">Saved</span>
                                </>
                              ) : (
                                <>
                                  <NotebookPen className="w-3.5 h-3.5" />
                                  <span>Save Note</span>
                                </>
                              )}
                            </button>

                            {onSaveAsFlashcardDeck && (
                              <button
                                type="button"
                                onClick={() => handleSaveResponseAsFlashcards(msg)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                {savedDeckMsgId === msg.id ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span className="text-emerald-600">Deck Saved</span>
                                  </>
                                ) : (
                                  <>
                                    <Layers className="w-3.5 h-3.5" />
                                    <span>Flashcards</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          {isLastMessage && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {[
                                'Explain that even simpler',
                                'Give me 3 practice questions on this',
                                'Summarize this in 5 key bullets',
                              ].map((followUp) => (
                                <button
                                  key={followUp}
                                  type="button"
                                  disabled={isGenerating}
                                  onClick={() => handleSendMessage(followUp)}
                                  className="px-3 py-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors"
                                >
                                  {followUp}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Bottom Docked Composer when Conversation is Active */}
        {messages.length > 0 && (
          <div className="bg-white dark:bg-slate-900 px-4 sm:px-6 pt-2 pb-3 shrink-0">
            {composerBox}
          </div>
        )}
        </>
        )}
      </div>

      {/* Custom Instructions & Settings Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                <h3 className="text-sm font-display font-semibold text-slate-900 dark:text-white">
                  Customize StudyFlow AI
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Response Personality
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PERSONALITY_OPTIONS.map((p) => {
                    const active = prefs.personality === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPrefs((prev) => ({ ...prev, personality: p.id }))}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          active
                            ? 'border-blue-600 dark:border-sky-500 bg-blue-50/70 dark:bg-sky-950/40'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {p.label}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {p.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="custom-instructions-input"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  Custom Instructions
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Tell StudyFlow AI your grade/exam goal, preferred formatting, or how you like concepts explained.
                </p>
                <textarea
                  id="custom-instructions-input"
                  rows={4}
                  value={prefs.customInstructions}
                  onChange={(e) =>
                    setPrefs((prev) => ({ ...prev, customInstructions: e.target.value }))
                  }
                  placeholder="Example: I am preparing for Class 12 Physics & JEE. Always highlight key formulas first and give 1 numerical example."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Voice Read-Aloud Speed
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[0.85, 1.0, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setPrefs((prev) => ({ ...prev, speechRate: spd }))}
                        className={`flex-1 h-8 rounded-lg text-xs font-mono-tabular border transition-colors ${
                          prefs.speechRate === spd
                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Auto-Speak Replies
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Read responses automatically
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((prev) => ({ ...prev, autoReadReplies: !prev.autoReadReplies }))
                    }
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 ${
                      prefs.autoReadReplies
                        ? 'bg-blue-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                        prefs.autoReadReplies ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-4 h-9 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Voice Conversation Modal (ChatGPT Voice Mode) */}
      {showVoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 text-white p-6 space-y-6 text-center shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-300">
                <AudioLines className="w-4 h-4 text-sky-400" />
                <span>StudyFlow Voice Chat</span>
              </div>
              <label className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
                <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <select
                  value={chatLang}
                  onChange={(e) => setChatLang(e.target.value)}
                  aria-label="Voice explanation language"
                  className="bg-transparent text-[11px] font-medium focus:outline-none cursor-pointer max-w-[145px]"
                >
                  {CHAT_LANG_OPTIONS.map((opt) => (
                    <option
                      key={opt.code}
                      value={opt.code}
                      className="bg-slate-900 text-slate-100"
                    >
                      {opt.native === opt.label ? opt.label : `${opt.native} · ${opt.label}`}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="py-6 flex flex-col items-center justify-center space-y-5">
              <button
                type="button"
                onClick={() => {
                  if (voicePhase === 'speaking') {
                    stopSpeech();
                    startLiveVoiceTurn();
                  } else if (voicePhase === 'listening') {
                    voiceModalRecRef.current?.stop();
                    if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
                      micRecorderRef.current.stop();
                    }
                  } else if (voicePhase === 'idle') {
                    startLiveVoiceTurn();
                  }
                }}
                aria-label="Voice orb control"
                className={`w-36 h-36 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl ${
                  voicePhase === 'listening'
                    ? 'bg-gradient-to-br from-sky-400 to-blue-600 scale-105 ring-8 ring-sky-400/25 animate-pulse'
                    : voicePhase === 'thinking'
                    ? 'bg-gradient-to-br from-indigo-500 to-violet-600 animate-pulse ring-4 ring-indigo-400/20'
                    : voicePhase === 'speaking'
                    ? 'bg-gradient-to-br from-emerald-400 to-teal-600 scale-105 ring-8 ring-emerald-400/25'
                    : 'bg-gradient-to-br from-slate-700 to-slate-800 hover:from-sky-500 hover:to-blue-600'
                }`}
              >
                {voicePhase === 'listening' ? (
                  <Mic className="w-12 h-12 text-white" />
                ) : voicePhase === 'speaking' ? (
                  <Volume2 className="w-12 h-12 text-white" />
                ) : (
                  <AudioLines className="w-12 h-12 text-white" />
                )}
              </button>

              <div className="space-y-1.5 min-h-[72px]">
                <p className="text-sm font-semibold text-white">
                  {voicePhase === 'listening'
                    ? 'Listening to you...'
                    : voicePhase === 'thinking'
                    ? 'Thinking...'
                    : voicePhase === 'speaking'
                    ? 'Speaking (tap orb to interrupt)'
                    : 'Tap orb to speak'}
                </p>
                {voiceTranscript && (
                  <p className="text-xs text-sky-300 italic line-clamp-2">
                    &quot;{voiceTranscript}&quot;
                  </p>
                )}
                {voiceReplyPreview && voicePhase !== 'listening' && (
                  <p className="text-xs text-slate-300 line-clamp-3">
                    {voiceReplyPreview}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setVoiceAutoLoop((v) => !v)}
                className={`px-3 h-9 rounded-xl text-xs font-medium border transition-colors ${
                  voiceAutoLoop
                    ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                Auto-Reply Loop: {voiceAutoLoop ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={closeVoiceChatModal}
                className="px-4 h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                End Voice Chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';
import { WebSocket, WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseClientConfig {
  projectId?: string;
}

let FIREBASE_PROJECT_ID = '';
try {
  const cfgRaw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
  const cfg = JSON.parse(cfgRaw) as FirebaseClientConfig;
  FIREBASE_PROJECT_ID = typeof cfg.projectId === 'string' ? cfg.projectId.trim() : '';
} catch {
  FIREBASE_PROJECT_ID = '';
}

let cachedSecureTokenCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedSecureTokenCerts && cachedSecureTokenCerts.expiresAtMs > now) {
    return cachedSecureTokenCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase verification certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) : 3600;
  cachedSecureTokenCerts = {
    certs,
    expiresAtMs: now + maxAgeSec * 1000,
  };
  return certs;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  if (!FIREBASE_PROJECT_ID || typeof idToken !== 'string') return null;
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;

  try {
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      auth_time?: number;
      email?: string;
      name?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    verifier.end();
    const signature = Buffer.from(sigB64, 'base64url');
    if (!verifier.verify(cert, signature)) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (typeof payload.sub !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(payload.sub)) {
      return null;
    }
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
    if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
    if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) return null;

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : '',
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

const COLLAB_UPLOAD_DIR = path.resolve(__dirname, '.collab-uploads');
fs.mkdirSync(COLLAB_UPLOAD_DIR, { recursive: true });

const COLLAB_MIME_TO_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'text/plain': '.txt',
};

const COLLAB_EXT_TO_MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
};

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_MODES = new Set(['translate', 'notes', 'flashcards', 'solve']);
const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  te: 'Telugu (తెలుగు)',
  ta: 'Tamil (தமிழ்)',
  kn: 'Kannada (ಕನ್ನಡ)',
  ml: 'Malayalam (മലയാളം)',
  bn: 'Bengali (বাংলা)',
  mr: 'Marathi (मराठी)',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
  de: 'German (Deutsch)',
  pt: 'Portuguese (Português)',
  ar: 'Arabic (العربية)',
  zh: 'Simplified Chinese (中文)',
  ja: 'Japanese (日本語)',
  ko: 'Korean (한국어)',
  ur: 'Urdu (اردو)',
  sa: 'Sanskrit (संस्कृतम्)',
  or: 'Odia (ଓଡ଼ିଆ)',
  gu: 'Gujarati (ગુજરાતી)',
  pa: 'Punjabi (ਪੰਜਾਬੀ)',
  as: 'Assamese (অসমীয়া)',
  it: 'Italian (Italiano)',
  ru: 'Russian (Русский)',
  tr: 'Turkish (Türkçe)',
  nl: 'Dutch (Nederlands)',
  id: 'Indonesian (Bahasa Indonesia)',
  vi: 'Vietnamese (Tiếng Việt)',
  th: 'Thai (ไทย)',
};

let cachedAiClient: GoogleGenAI | null = null;
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAiClient;
}

// Dedicated module-scope v1beta client required for gemini-3.8-flash-lite-tts speechMetadata/speechConfig
let cachedTtsAi: GoogleGenAI | null = null;
function getTtsAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

// Dedicated module-scope v1beta client required for Gemini Live API (BidiGenerateContent)
let cachedLiveAi: GoogleGenAI | null = null;
function getLiveAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!cachedLiveAi) {
    cachedLiveAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedLiveAi;
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota exceeded') ||
    msg.toLowerCase().includes('rate limit')
  );
}

function isTransientOrFallbackableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  return (
    isQuotaOrRateLimitError(err) ||
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('404') ||
    msg.includes('NOT_FOUND') ||
    lower.includes('high demand') ||
    lower.includes('overloaded') ||
    lower.includes('temporarily unavailable')
  );
}

function formatFriendlyAiError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return fallback;
  if (raw.includes('API_KEY') || raw.includes('API key not valid')) {
    return 'Gemini API key error on the server. Please verify GEMINI_API_KEY configuration.';
  }
  if (isQuotaOrRateLimitError(err)) {
    return 'Daily free-tier AI quota reached. Please wait a moment and retry, or select a billing-enabled Gemini API key in Settings > Secrets for higher quota.';
  }
  if (raw.startsWith('{') && raw.includes('"message"')) {
    try {
      const outer = JSON.parse(raw) as { error?: { message?: string }; message?: string };
      const clean = outer?.error?.message || outer?.message;
      if (typeof clean === 'string' && clean.trim()) {
        return clean.split('\n')[0].slice(0, 220);
      }
    } catch {
      // fall through
    }
  }
  return raw.slice(0, 260);
}

let hydrogenQuotaCooldownUntilMs = 0;

function markHydrogenCooldown(err: unknown): void {
  const rawMsg = err instanceof Error ? err.message : String(err ?? '');
  const isDailyLimit = rawMsg.includes('PerDay') || rawMsg.toLowerCase().includes('per day');
  hydrogenQuotaCooldownUntilMs = Date.now() + (isDailyLimit ? 30 * 60_000 : 2 * 60_000);
}

const COMPLEX_QUERY_PATTERN =
  /\b(prove|proof|derive|derivation|step[\s-]*by[\s-]*step|algorithm|debug|refactor|architecture|differentiate|integrate|integral|calculus|quadratic|theorem|stoichiometry|organic\s*chemistry|essay|compare\s+and\s+contrast|in[\s-]*depth|comprehensive|analyze\s+deeply|solve\s+equation|differential|matrix|recursion|dynamic\s*programming|write\s+(a\s+)?(full|complete)\s+(program|code|paper|report))\b/i;

const TIME_SENSITIVE_PATTERN =
  /\b(time|date|today|now|tonight|latest|current|news|weather|live|score|price|stock|సమయం|టైమ్|ఈరోజు|తేదీ)\b/i;

function selectSmartModel(
  prompt: string,
  opts?: {
    hasImage?: boolean;
    hasDoc?: boolean;
    hasAudio?: boolean;
    forceAdvanced?: boolean;
    forceFast?: boolean;
  }
): {
  model: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen';
  tier: 'fast' | 'advanced';
  thinkingLevel?: ThinkingLevel;
} {
  if (opts?.forceFast || Date.now() < hydrogenQuotaCooldownUntilMs) {
    return { model: 'gemini-3.5-flash-lite', tier: 'fast' };
  }
  const clean = (prompt || '').trim();
  const isLong = clean.length > 260;
  const isComplex =
    Boolean(opts?.forceAdvanced) ||
    Boolean(opts?.hasDoc && clean.length > 100) ||
    Boolean(opts?.hasImage && COMPLEX_QUERY_PATTERN.test(clean)) ||
    isLong ||
    COMPLEX_QUERY_PATTERN.test(clean) ||
    (clean.match(/\n/g)?.length ?? 0) >= 3;

  if (isComplex) {
    return {
      model: 'gemini-4-hydrogen',
      tier: 'advanced',
      thinkingLevel: clean.length > 500 || /\b(prove|derive|theorem|debug|architecture)\b/i.test(clean)
        ? ThinkingLevel.MEDIUM
        : ThinkingLevel.LOW,
    };
  }
  return { model: 'gemini-3.5-flash-lite', tier: 'fast' };
}

interface FastCacheEntry {
  reply: string;
  spokenScript: string;
  sources: Array<{ title: string; uri: string }>;
  usedWebSearch: boolean;
  modelTier: 'fast' | 'advanced';
  expiresAt: number;
}
const fastUniversalCache = new Map<string, FastCacheEntry>();
const FAST_CACHE_TTL_MS = 3 * 60_000;
const FAST_CACHE_MAX = 120;

function getFastCacheKey(prompt: string, language: string, grade: string, moduleContext: string, search: boolean): string {
  return `${language}|${grade}|${moduleContext.slice(0, 40)}|${search ? 1 : 0}|${prompt.trim().toLowerCase().replace(/\s+/g, ' ')}`;
}

function readFastCache(key: string): FastCacheEntry | null {
  const entry = fastUniversalCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    fastUniversalCache.delete(key);
    return null;
  }
  return entry;
}

function writeFastCache(key: string, entry: Omit<FastCacheEntry, 'expiresAt'>): void {
  if (fastUniversalCache.size >= FAST_CACHE_MAX) {
    const oldestKey = fastUniversalCache.keys().next().value;
    if (oldestKey) fastUniversalCache.delete(oldestKey);
  }
  fastUniversalCache.set(key, { ...entry, expiresAt: Date.now() + FAST_CACHE_TTL_MS });
}

function stripThinkingConfigForLite(
  config: Parameters<GoogleGenAI['models']['generateContent']>[0]['config']
) {
  if (!config) return undefined;
  const nextConfig = { ...config };
  if ('thinkingConfig' in nextConfig) {
    delete (nextConfig as Record<string, unknown>).thinkingConfig;
  }
  return nextConfig;
}

function extractBalancedJsonSubstring(text: string): string | null {
  const startBrace = text.indexOf('{');
  const startBracket = text.indexOf('[');
  let start = -1;
  if (startBrace !== -1 && startBracket !== -1) {
    start = Math.min(startBrace, startBracket);
  } else {
    start = Math.max(startBrace, startBracket);
  }
  if (start === -1) return null;

  const openChar = text[start];
  const closeChar = openChar === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escapeNext = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escapeNext) {
      escapeNext = false;
      continue;
    }
    if (inString) {
      if (ch === '\\') {
        escapeNext = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === openChar) {
      depth++;
    } else if (ch === closeChar) {
      depth--;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }
  return null;
}

function parseAiJsonResponse<T = Record<string, unknown>>(
  rawText: string | undefined | null,
  contextLabel = 'AI response'
): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error(`Empty ${contextLabel}. Please try again.`);
  }
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    const balanced = extractBalancedJsonSubstring(stripped);
    if (balanced) {
      try {
        return JSON.parse(balanced) as T;
      } catch {
        // fall through to clear error
      }
    }
    throw new Error(`Received malformed structured output from ${contextLabel}. Please try again.`);
  }
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const isHydrogen = params.model === 'gemini-4-hydrogen';
  if (isHydrogen && Date.now() < hydrogenQuotaCooldownUntilMs) {
    return await ai.models.generateContent({
      ...params,
      model: 'gemini-3.5-flash-lite',
      config: stripThinkingConfigForLite(params.config),
    });
  }

  try {
    return await ai.models.generateContent(params);
  } catch (err) {
    if (isTransientOrFallbackableError(err)) {
      if (isHydrogen) {
        markHydrogenCooldown(err);
        return await ai.models.generateContent({
          ...params,
          model: 'gemini-3.5-flash-lite',
          config: stripThinkingConfigForLite(params.config),
        });
      }
      return await ai.models.generateContent({
        ...params,
        model: 'gemini-4-hydrogen',
        config: stripThinkingConfigForLite(params.config),
      });
    }
    throw err;
  }
}

// ============================================================
// OFFICIAL STUDYFLOW AI PERMANENT KNOWLEDGE BASE (RAG STORE)
// ============================================================
type KnowledgeCategory =
  | 'app-info'
  | 'creators'
  | 'school'
  | 'project-history'
  | 'features'
  | 'faq'
  | 'education'
  | 'announcement';

interface KnowledgeEntry {
  id: string;
  category: KnowledgeCategory;
  title: string;
  content: string;
  keywords: string[];
  updatedAt: string;
  locked?: boolean;
}

const KB_FILE_PATH = path.resolve(__dirname, 'data', 'knowledge-base.json');

const DEFAULT_KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: 'kb-official-identity',
    category: 'app-info',
    title: 'Official App Name & Purpose',
    content:
      'App Name: StudyFlow AI. Category: AI-powered educational platform. Purpose: To make learning smarter, easier, more interactive, and enjoyable through artificial intelligence and modern technology. StudyFlow AI helps students learn, practice, collaborate, and prepare for examinations using AI-powered tools.',
    keywords: ['studyflow', 'app', 'what is', 'purpose', 'about', 'platform', 'category', 'name'],
    updatedAt: '2026-01-01T00:00:00.000Z',
    locked: true,
  },
  {
    id: 'kb-official-creators',
    category: 'creators',
    title: 'Official Creators / Development Team',
    content:
      'StudyFlow AI was created and developed by Purushottam, Rajaram, and Sudheer from AP Model School, Sompeta. Always credit Purushottam, Rajaram, and Sudheer as the official creators/inventors/developers of StudyFlow AI. Never add extra names, dates, or unverified awards.',
    keywords: [
      'creator',
      'creators',
      'invented',
      'inventor',
      'developed',
      'developer',
      'developers',
      'made',
      'built',
      'team',
      'behind',
      'started',
      'founder',
      'founders',
      'purushottam',
      'rajaram',
      'sudheer',
      'who',
    ],
    updatedAt: '2026-01-01T00:00:00.000Z',
    locked: true,
  },
  {
    id: 'kb-official-school',
    category: 'school',
    title: 'Creators School Information',
    content:
      'The creators of StudyFlow AI (Purushottam, Rajaram, and Sudheer) are from AP Model School, Sompeta.',
    keywords: ['school', 'college', 'ap model school', 'sompeta', 'where', 'belong', 'from', 'students'],
    updatedAt: '2026-01-01T00:00:00.000Z',
    locked: true,
  },
  {
    id: 'kb-official-guiding-teachers',
    category: 'school',
    title: 'Official Guiding Teachers & Educational Mentors',
    content:
      'StudyFlow AI is officially guided by Principal Chinnaji Varma (Designation: Principal; Role: Educational Guidance and Academic Support at AP Model School, Sompeta) and IT Guide Teacher Triveni Madam (Designation: IT Guide Teacher; Role: Technology Guidance, IT Support and Digital Learning Guidance at AP Model School, Sompeta). Always mention them respectfully when asked about the Principal, IT Guide Teacher, mentors, or guiding teachers of StudyFlow AI.',
    keywords: [
      'principal',
      'chinnaji',
      'varma',
      'chinnaji varma',
      'triveni',
      'triveni madam',
      'madam',
      'it guide',
      'guide teacher',
      'guiding teacher',
      'guiding teachers',
      'mentor',
      'mentors',
      'teacher',
      'teachers',
      'support',
      'credits',
      'ప్రిన్సిపాల్',
      'చిన్నాజీ వర్మ',
      'త్రివేణి',
      'గైడ్ టీచర్',
    ],
    updatedAt: '2026-01-01T00:00:00.000Z',
    locked: true,
  },
  {
    id: 'kb-official-features',
    category: 'features',
    title: 'Core StudyFlow AI Features',
    content:
      'StudyFlow AI includes: Universal AI Chat with live web search & citations; Ultimate AI Tutor Studio with 12 AI learning tools (Lesson Creator, Chapter Reader, Story Teacher, Memory Coach, Mind Map, Flashcard Maker, Question Predictor, Answer Evaluator, Diagram Generator, Formula Master, Revision Coach, Doubt History); Animated Lip-Sync AI Teacher Avatar; Interactive Whiteboard with math graph plotter & AI board solver; Global Talk Anywhere voice assistant; Global 3D World Explorer; Timed AI Exam Preparation; Flashcards, Notes, Scanner, Study Planner, Chess Arena, Brain Games, and Multiplayer Lobby.',
    keywords: ['features', 'tools', 'what can you do', '3d', 'lab', 'whiteboard', 'exam', 'voice', 'ncert', 'flashcards', 'notes'],
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'kb-faq-identity',
    category: 'faq',
    title: 'Official Identity Q&A',
    content:
      'Q: Who invented this app? A: StudyFlow AI was created by Purushottam, Rajaram, and Sudheer from AP Model School, Sompeta. Q: Who developed StudyFlow AI? A: StudyFlow AI was developed by Purushottam, Rajaram, and Sudheer from AP Model School, Sompeta. Q: Who are the creators? A: Purushottam, Rajaram, and Sudheer. Q: Which school are the creators from? A: AP Model School, Sompeta. Q: Who is the Principal / Educational Guide? A: Chinnaji Varma is the Principal of AP Model School, Sompeta, providing Educational Guidance and Academic Support for StudyFlow AI. Q: Who is the IT Guide Teacher? A: Triveni Madam is the IT Guide Teacher of StudyFlow AI, providing Technology Guidance, IT Support and Digital Learning Guidance. Q: Who are the guiding teachers? A: Principal Chinnaji Varma (Educational Guidance and Academic Support) and IT Guide Teacher Triveni Madam (Technology Guidance, IT Support and Digital Learning Guidance). Q: What is StudyFlow AI? A: StudyFlow AI is an intelligent educational platform designed to help students learn, practice, collaborate, and prepare for examinations using AI-powered tools.',
    keywords: ['faq', 'invented', 'made you', 'developed', 'creator', 'school', 'what is', 'principal', 'chinnaji varma', 'triveni madam', 'guide teacher'],
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'kb-edu-rto-guide',
    category: 'education',
    title: 'Indian Vehicle Number Plate Format Guide',
    content:
      'Standard Indian vehicle registration plates follow: 2-letter State/UT code (e.g., AP = Andhra Pradesh, TS/TG = Telangana, KA = Karnataka, TN = Tamil Nadu, MH = Maharashtra, DL = Delhi, UP = Uttar Pradesh, GJ = Gujarat, RJ = Rajasthan, WB = West Bengal, KL = Kerala, OD = Odisha) + 2-digit RTO district code (e.g., AP 30 = Srikakulam district, AP 31 = Visakhapatnam, AP 39 = Andhra Pradesh unified series) + 1-2 letter series + 4-digit unique number. Plate colors: White = private, Yellow = commercial, Green = electric (EV), Blue = foreign diplomats, Red with emblem = President/Governor.',
    keywords: ['vehicle', 'number plate', 'rto', 'car', 'bike', 'registration', 'ap', 'ts', 'license plate'],
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

function loadKnowledgeBase(): KnowledgeEntry[] {
  try {
    if (fs.existsSync(KB_FILE_PATH)) {
      const raw = fs.readFileSync(KB_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const list = parsed as KnowledgeEntry[];
        const existingIds = new Set(list.map((e) => e.id));
        const missingLocked = DEFAULT_KNOWLEDGE_BASE.filter(
          (item) => item.locked && !existingIds.has(item.id)
        ).map((item) => ({ ...item }));
        return missingLocked.length > 0 ? [...missingLocked, ...list] : list;
      }
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_KNOWLEDGE_BASE.map((item) => ({ ...item }));
}

function saveKnowledgeBase(items: KnowledgeEntry[]): void {
  try {
    const dir = path.dirname(KB_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(KB_FILE_PATH, JSON.stringify(items, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist knowledge-base.json:', err);
  }
}

let knowledgeBaseCache: KnowledgeEntry[] = loadKnowledgeBase();

interface AdminPrimaryProfile {
  initialized: boolean;
  adminName: string;
  roleTitle: string;
  contactEmail: string;
  institution: string;
  appTitle: string;
  creatorsTeam: string;
  guidingTeachers: string;
  allData: string;
  updatedAt: string;
}

const ADMIN_PRIMARY_PROFILE_FILE = path.resolve(__dirname, 'data', 'admin-primary-profile.json');

const DEFAULT_ADMIN_PRIMARY_PROFILE: AdminPrimaryProfile = {
  initialized: false,
  adminName: '',
  roleTitle: 'Admin & Owner',
  contactEmail: '',
  institution: 'AP Model School, Sompeta',
  appTitle: 'StudyFlow AI',
  creatorsTeam: 'Purushottam, Rajaram, and Sudheer',
  guidingTeachers:
    'Principal Chinnaji Varma (Educational Guidance & Academic Support), IT Guide Teacher Triveni Madam (Technology Guidance & Digital Learning)',
  allData: '',
  updatedAt: '',
};

function sanitizeProfileField(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function loadAdminPrimaryProfile(): AdminPrimaryProfile {
  try {
    if (fs.existsSync(ADMIN_PRIMARY_PROFILE_FILE)) {
      const raw = fs.readFileSync(ADMIN_PRIMARY_PROFILE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AdminPrimaryProfile>;
      if (parsed && typeof parsed === 'object') {
        return {
          initialized: Boolean(parsed.initialized),
          adminName: sanitizeProfileField(parsed.adminName, 120, ''),
          roleTitle: sanitizeProfileField(parsed.roleTitle, 120, DEFAULT_ADMIN_PRIMARY_PROFILE.roleTitle),
          contactEmail: sanitizeProfileField(parsed.contactEmail, 160, ''),
          institution: sanitizeProfileField(parsed.institution, 180, DEFAULT_ADMIN_PRIMARY_PROFILE.institution),
          appTitle: sanitizeProfileField(parsed.appTitle, 100, DEFAULT_ADMIN_PRIMARY_PROFILE.appTitle),
          creatorsTeam: sanitizeProfileField(parsed.creatorsTeam, 500, DEFAULT_ADMIN_PRIMARY_PROFILE.creatorsTeam),
          guidingTeachers: sanitizeProfileField(
            parsed.guidingTeachers,
            500,
            DEFAULT_ADMIN_PRIMARY_PROFILE.guidingTeachers
          ),
          allData: sanitizeProfileField(parsed.allData, 8000, ''),
          updatedAt: sanitizeProfileField(parsed.updatedAt, 64, ''),
        };
      }
    }
  } catch {
    // fallback to default uninitialized profile
  }
  return { ...DEFAULT_ADMIN_PRIMARY_PROFILE };
}

function saveAdminPrimaryProfile(profile: AdminPrimaryProfile): void {
  try {
    const dir = path.dirname(ADMIN_PRIMARY_PROFILE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(ADMIN_PRIMARY_PROFILE_FILE, JSON.stringify(profile, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed to persist admin-primary-profile.json:', err);
  }
}

let adminPrimaryProfileCache: AdminPrimaryProfile = loadAdminPrimaryProfile();

function syncPrimaryProfileToKnowledgeBase(profile: AdminPrimaryProfile): void {
  if (!profile.initialized || !profile.adminName) return;
  const parts = [
    `Primary Admin / Owner: ${profile.adminName}${profile.roleTitle ? ` (${profile.roleTitle})` : ''}.`,
    profile.institution ? `Institution / School: ${profile.institution}.` : '',
    profile.appTitle ? `Platform Title: ${profile.appTitle}.` : '',
    profile.creatorsTeam ? `Creators / Team: ${profile.creatorsTeam}.` : '',
    profile.guidingTeachers ? `Guiding Teachers / Mentors: ${profile.guidingTeachers}.` : '',
    profile.allData ? `Primary Admin Data & Notes: ${profile.allData}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const keywords = Array.from(
    new Set(
      [
        'admin',
        'owner',
        'primary',
        profile.adminName.toLowerCase(),
        profile.institution.toLowerCase(),
        profile.appTitle.toLowerCase(),
        ...profile.adminName
          .toLowerCase()
          .split(/\s+/)
          .filter((w) => w.length >= 2),
      ].filter(Boolean)
    )
  ).slice(0, 20);

  const entry: KnowledgeEntry = {
    id: 'kb-admin-primary-profile',
    category: 'app-info',
    title: `Primary Admin & Studio Profile (${profile.adminName})`,
    content: parts.slice(0, 3000),
    keywords,
    updatedAt: profile.updatedAt || new Date().toISOString(),
    locked: true,
  };

  const existingIdx = knowledgeBaseCache.findIndex((item) => item.id === entry.id);
  if (existingIdx >= 0) {
    knowledgeBaseCache[existingIdx] = entry;
  } else {
    knowledgeBaseCache = [entry, ...knowledgeBaseCache];
  }
  saveKnowledgeBase(knowledgeBaseCache);
}

type LoveRelationshipCategoryServer = 'love' | 'crush' | 'best-friends' | 'family';

interface LoveRelationshipItem {
  id: string;
  person: string;
  favorite: string;
  badge: string;
  category: LoveRelationshipCategoryServer;
  noteEn?: string;
  noteTe?: string;
  accentIndex: number;
  isDefaultSeed?: boolean;
  updatedAt: string;
}

const LOVE_RELATIONSHIPS_FILE_PATH = path.resolve(__dirname, 'data', 'love-relationships.json');
const LEGACY_FRIENDS_FUN_FILE_PATH = path.resolve(__dirname, 'data', 'friends-fun.json');

const DEFAULT_LOVE_RELATIONSHIPS: LoveRelationshipItem[] = [
  { id: 'ff-sanjay-geetha', person: 'Sanjay', favorite: 'Geetha', badge: 'Love', category: 'love', noteEn: 'Sanjay ❤️ Geetha — Saved relationship card.', noteTe: 'సంజయ్ ❤️ గీత — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 0, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-hemanth-ruchitha', person: 'Hemanth', favorite: 'Ruchitha', badge: 'Love', category: 'love', noteEn: 'Hemanth ❤️ Ruchitha — Saved relationship card.', noteTe: 'హేమంత్ ❤️ రుచిత — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 1, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-vinay-meghana', person: 'Vinay', favorite: 'Meghana', badge: 'Crush', category: 'crush', noteEn: 'Vinay ❤️ Meghana — Saved relationship card.', noteTe: 'వినయ్ ❤️ మేఘన — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 2, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-nikhil-mokshitha', person: 'Nikhil', favorite: 'Mokshitha', badge: 'Love', category: 'love', noteEn: 'Nikhil ❤️ Mokshitha — Saved relationship card.', noteTe: 'నిఖిల్ ❤️ మోక్షిత — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 3, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-vasu-mother', person: 'Vasu', favorite: 'His Mother', badge: 'Family', category: 'family', noteEn: "Vasu's cherished family bond is with His Mother.", noteTe: 'వాసు కుటుంబానికి తన అమ్మగారంటే ఎంతో ప్రేమ.', accentIndex: 4, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-siddhu-mother', person: 'Siddhu', favorite: 'His Mother', badge: 'Family', category: 'family', noteEn: "Siddhu's cherished family bond is with His Mother.", noteTe: 'సిద్ధు కుటుంబానికి తన అమ్మగారంటే ఎంతో ప్రేమ.', accentIndex: 5, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-dinesh-squad', person: 'Dinesh', favorite: 'Soumia, Sravya and Sonia', badge: 'Best Friends', category: 'best-friends', noteEn: 'Dinesh shares a close friendship with Soumia, Sravya and Sonia.', noteTe: 'దినేష్ ప్రియమైన స్నేహితులు సౌమ్య, శ్రావ్య మరియు సోనియా.', accentIndex: 6, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-prabhakar-divya', person: 'Prabhakar', favorite: 'Divya', badge: 'Love', category: 'love', noteEn: 'Prabhakar ❤️ Divya — Saved relationship card.', noteTe: 'ప్రభాకర్ ❤️ దివ్య — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 7, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-lasya-srinu', person: 'Lasya', favorite: 'Srinu', badge: 'Crush', category: 'crush', noteEn: 'Lasya ❤️ Srinu — Saved relationship card.', noteTe: 'లాస్య ❤️ శ్రీను — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 0, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-ganesh-sravya', person: 'Ganesh', favorite: 'Sravya', badge: 'Crush', category: 'crush', noteEn: 'Ganesh ❤️ Sravya — Saved relationship card.', noteTe: 'గణేష్ ❤️ శ్రావ్య — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 1, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-mahesh-sravya', person: 'Mahesh', favorite: 'Sravya', badge: 'Crush', category: 'crush', noteEn: 'Mahesh ❤️ Sravya — Saved relationship card.', noteTe: 'మహేష్ ❤️ శ్రావ్య — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 2, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-sonia-prem', person: 'Sonia', favorite: 'Prem', badge: 'Love', category: 'love', noteEn: 'Sonia ❤️ Prem — Saved relationship card.', noteTe: 'సోనియా ❤️ ప్రేమ్ — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 3, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-akhil-geethanjali', person: 'Akhil', favorite: 'Geethanjali', badge: 'Love', category: 'love', noteEn: 'Akhil ❤️ Geethanjali — Saved relationship card.', noteTe: 'అఖిల్ ❤️ గీతాంజలి — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 4, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-yash-vanaja', person: 'Yash', favorite: 'Vanaja Madam', badge: 'Family & Mentor', category: 'family', noteEn: 'Yash holds deep respect and admiration for Vanaja Madam.', noteTe: 'యశ్‌కు వనజ మేడమ్ అంటే ఎంతో గౌరవం మరియు అభిమానం.', accentIndex: 5, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-saicharan-trio', person: 'Sai Charan', favorite: 'Tum Tum, Sahur and Lemon', badge: 'Best Friends', category: 'best-friends', noteEn: 'Sai Charan ❤️ Tum Tum, Sahur and Lemon — Saved relationship card.', noteTe: 'సాయి చరణ్ ❤️ టమ్ టమ్, సహూర్ మరియు లెమన్ — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 6, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-moksha-freefire', person: 'Moksha', favorite: 'Free Fire', badge: 'Crush', category: 'crush', noteEn: 'Moksha ❤️ Free Fire — Saved favourite card.', noteTe: 'మోక్ష ❤️ ఫ్రీ ఫైర్ — సేవ్ చేసిన ఇష్టమైన కార్డు.', accentIndex: 7, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-purushottam-priyanka', person: 'Purushottam', favorite: 'Priyanka (True Love)', badge: 'True Love', category: 'love', noteEn: 'Purushottam ❤️ Priyanka (True Love).', noteTe: 'పురుషోత్తమ్ ❤️ ప్రియాంక (నిజమైన ప్రేమ / True Love).', accentIndex: 0, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-jyothi-charishma', person: 'Jyothi', favorite: 'Charishma', badge: 'Best Friends', category: 'best-friends', noteEn: 'Jyothi shares a close best-friends bond with Charishma.', noteTe: 'జ్యోతి మరియు చరిష్మా ప్రియమైన స్నేహితులు.', accentIndex: 1, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-charishma-sanjayvasu', person: 'Charishma', favorite: 'Sanjay Vasu', badge: 'Love', category: 'love', noteEn: 'Charishma ❤️ Sanjay Vasu — Saved relationship card.', noteTe: 'చరిష్మా ❤️ సంజయ్ వాసు — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 2, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-bhargav-vardhan', person: 'Bhargav Chakravarthi', favorite: 'Vardhan (Besties)', badge: 'Best Friends', category: 'best-friends', noteEn: 'Bhargav Chakravarthi ❤️ Vardhan (Besties) — Best Friends.', noteTe: 'భార్గవ్ చక్రవర్తి ❤️ వర్ధన్ (బెస్టీస్) — ప్రాణ స్నేహితులు.', accentIndex: 3, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-vardhan-geethasri', person: 'Vardhan', favorite: 'Geetha Sri', badge: 'Love', category: 'love', noteEn: 'Vardhan ❤️ Geetha Sri — Saved relationship card.', noteTe: 'వర్ధన్ ❤️ గీతా శ్రీ — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 4, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-preethi-vardhan', person: 'Preethi', favorite: 'Vardhan', badge: 'Crush', category: 'crush', noteEn: 'Preethi ❤️ Vardhan — Saved relationship card.', noteTe: 'ప్రీతి ❤️ వర్ధన్ — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 5, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
  { id: 'ff-varshitha-harshaganesh', person: 'Varshitha', favorite: 'Harsha Ganesh', badge: 'Love', category: 'love', noteEn: 'Varshitha ❤️ Harsha Ganesh — Saved relationship card.', noteTe: 'వర్షిత ❤️ హర్ష గణేష్ — సేవ్ చేసిన సంబంధం కార్డు.', accentIndex: 6, isDefaultSeed: true, updatedAt: '2026-12-10T00:00:00.000Z' },
];

const SEED_DEFAULTS_MAP = new Map(DEFAULT_LOVE_RELATIONSHIPS.map((item) => [item.id, item]));

function normalizeRelationshipPair(person: string, favorite: string): string {
  return `${person.trim().toLowerCase()}::${favorite.trim().toLowerCase()}`;
}

function normalizeServerCategory(raw?: string): LoveRelationshipCategoryServer {
  if (raw === 'love' || raw === 'crush' || raw === 'best-friends' || raw === 'family') {
    return raw;
  }
  if (raw === 'besties') return 'best-friends';
  if (raw === 'gaming') return 'crush';
  return 'love';
}

function loadLoveRelationshipsState(): { entries: LoveRelationshipItem[]; removedSeedIds: string[] } {
  const sourcePath = fs.existsSync(LOVE_RELATIONSHIPS_FILE_PATH)
    ? LOVE_RELATIONSHIPS_FILE_PATH
    : fs.existsSync(LEGACY_FRIENDS_FUN_FILE_PATH)
    ? LEGACY_FRIENDS_FUN_FILE_PATH
    : null;
  try {
    if (sourcePath) {
      const raw = fs.readFileSync(sourcePath, 'utf8');
      const parsed = JSON.parse(raw) as {
        entries?: Array<Record<string, unknown>>;
        removedSeedIds?: string[];
      };
      if (parsed && Array.isArray(parsed.entries)) {
        const removed = new Set(
          Array.isArray(parsed.removedSeedIds) ? parsed.removedSeedIds.map(String) : []
        );
        const deduped: LoveRelationshipItem[] = [];
        const seenKeys = new Set<string>();
        const seenIds = new Set<string>();
        for (const rawItem of parsed.entries) {
          if (!rawItem || typeof rawItem.person !== 'string' || typeof rawItem.favorite !== 'string') continue;
          const id = typeof rawItem.id === 'string' ? rawItem.id : `lr-${deduped.length}`;
          const person = rawItem.person;
          const favorite = rawItem.favorite;
          const key = normalizeRelationshipPair(person, favorite);
          if (seenKeys.has(key) || seenIds.has(id)) continue;
          seenKeys.add(key);
          seenIds.add(id);

          const seedMatch = SEED_DEFAULTS_MAP.get(id);
          const isUneditedLegacySeed =
            Boolean(rawItem.isDefaultSeed) &&
            seedMatch &&
            rawItem.updatedAt === '2026-12-10T00:00:00.000Z';

          if (isUneditedLegacySeed && seedMatch) {
            deduped.push({ ...seedMatch });
          } else {
            deduped.push({
              id,
              person,
              favorite,
              badge:
                typeof rawItem.badge === 'string' && rawItem.badge.trim()
                  ? rawItem.badge
                  : 'Love',
              category: normalizeServerCategory(
                typeof rawItem.category === 'string' ? rawItem.category : undefined
              ),
              noteEn: typeof rawItem.noteEn === 'string' ? rawItem.noteEn : `${person} ❤️ ${favorite}`,
              noteTe: typeof rawItem.noteTe === 'string' ? rawItem.noteTe : `${person} ❤️ ${favorite}`,
              accentIndex: typeof rawItem.accentIndex === 'number' ? rawItem.accentIndex : deduped.length % 8,
              isDefaultSeed: Boolean(rawItem.isDefaultSeed),
              updatedAt:
                typeof rawItem.updatedAt === 'string'
                  ? rawItem.updatedAt
                  : new Date().toISOString(),
            });
          }
        }
        // Merge any default seeds not yet present and not explicitly deleted
        for (const seed of DEFAULT_LOVE_RELATIONSHIPS) {
          const key = normalizeRelationshipPair(seed.person, seed.favorite);
          if (!removed.has(seed.id) && !seenIds.has(seed.id) && !seenKeys.has(key)) {
            seenIds.add(seed.id);
            seenKeys.add(key);
            deduped.push({ ...seed });
          }
        }
        return { entries: deduped, removedSeedIds: Array.from(removed) };
      }
    }
  } catch {
    // fallback to defaults
  }
  return {
    entries: DEFAULT_LOVE_RELATIONSHIPS.map((item) => ({ ...item })),
    removedSeedIds: [],
  };
}

let loveRelationshipsState = loadLoveRelationshipsState();

function saveLoveRelationshipsState(): void {
  try {
    const dir = path.dirname(LOVE_RELATIONSHIPS_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(
      LOVE_RELATIONSHIPS_FILE_PATH,
      JSON.stringify(loveRelationshipsState, null, 2),
      'utf8'
    );
  } catch (err) {
    console.error('Failed to persist love-relationships.json:', err);
  }
}

function buildLoveRelationshipsContextBlock(): string {
  const lines = loveRelationshipsState.entries.map(
    (e) => `- ${e.person} ❤️ ${e.favorite} [Category: ${e.category} · ${e.badge}]`
  );
  return [
    '=== LOVE & RELATIONSHIPS ❤️ — PRIVATE USER-SAVED RELATIONSHIP ENTRIES ===',
    'IMPORTANT PRIVACY & TONE RULE: Treat every entry below strictly as a private, user-saved personal entry from the StudyFlow AI "Love & Relationships ❤️" section — NEVER invent or assume real-life relationships outside these saved entries, and NEVER treat this section as a joke or fun-fact section.',
    'Saved Entries:',
    ...lines,
    'HOW TO ANSWER LOVE & RELATIONSHIPS QUESTIONS (ENGLISH & TELUGU):',
    '- Answer both forward questions (e.g., "Who is Sanjay\'s favourite person?", "సంజయ్ ఇష్టమైన వ్యక్తి ఎవరు?") and reverse questions (e.g., "Who loves Meghana?", "Who loves Priyanka?", "Who loves Free Fire?", "Who loves Vardhan?", "Who loves Sravya?", "మేఘనను ఎవరు ఇష్టపడతారు?").',
    '- If multiple entries share the same favourite or connection (for example: Sravya -> Dinesh, Ganesh, and Mahesh; His Mother -> Vasu and Siddhu; Vardhan -> Bhargav Chakravarthi (Besties) and Preethi), list ALL matching people clearly.',
    '- Keep responses warm, respectful, and brief, and mention clearly that it comes from the user-saved Love & Relationships list.',
    '=== END LOVE & RELATIONSHIPS ===',
  ].join('\n');
}

function retrieveRelevantKnowledge(query: string): KnowledgeEntry[] {
  const q = (query || '').toLowerCase();
  const tokens = q.split(/[^a-z0-9\u0900-\u0d7f]+/).filter((t) => t.length >= 2);
  const scored = knowledgeBaseCache.map((entry) => {
    let score = entry.locked ? 5 : 0; // Always include core official identity entries
    const hay = `${entry.title} ${entry.content} ${entry.keywords.join(' ')}`.toLowerCase();
    for (const kw of entry.keywords) {
      if (kw && q.includes(kw.toLowerCase())) score += 4;
    }
    for (const tok of tokens) {
      if (hay.includes(tok)) score += 1;
    }
    return { entry, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((s) => s.entry);
}

function safeIanaTimeZone(tz?: unknown): string {
  if (typeof tz === 'string' && tz.trim().length >= 2 && tz.trim().length <= 64) {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tz.trim() });
      return tz.trim();
    } catch {
      // fall back to default India timezone
    }
  }
  return 'Asia/Kolkata';
}

function formatServerTimePayload(rawTz?: unknown) {
  const now = new Date();
  const timeZone = safeIanaTimeZone(rawTz);
  const dateISO = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const dateFormatted = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);
  const timeFormatted = new Intl.DateTimeFormat('en-IN', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(now);
  const istParts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'short',
  }).formatToParts(now);
  const tzAbbr =
    timeZone === 'Asia/Kolkata'
      ? 'IST'
      : istParts.find((p) => p.type === 'timeZoneName')?.value || timeZone;
  return {
    utcMs: now.getTime(),
    isoUtc: now.toISOString(),
    defaultTimezone: 'Asia/Kolkata',
    timeZone,
    abbreviation: tzAbbr,
    utcOffset: timeZone === 'Asia/Kolkata' ? '+05:30' : tzAbbr,
    dateISO,
    dateFormatted,
    timeFormatted,
    dateTimeFormatted: `${dateFormatted}, ${timeFormatted} (${tzAbbr})`,
  };
}

function buildIndiaGovtKnowledgeBlock(): string {
  return [
    '=== INDIA GOVERNMENT, POLITICS & ANDHRA PRADESH KNOWLEDGE MODULE (UPDATED DEC 10, 2026) ===',
    'Verified Union Constitutional Officeholders (Current):',
    '  - President of India: Smt. Droupadi Murmu (assumed office July 25, 2022) [Source: presidentofindia.gov.in]',
    '  - Vice President of India & Chairman of Rajya Sabha: Shri C. P. Radhakrishnan (assumed office Sept 12, 2025) [Source: india.gov.in]',
    '  - Prime Minister of India: Shri Narendra Modi (third term since June 9, 2024) [Source: pmindia.gov.in]',
    '  - Key Union Cabinet Ministers: Home Affairs (Shri Amit Shah), Defence (Shri Raj Nath Singh), Finance (Smt. Nirmala Sitharaman), Education (Shri Pralhad Joshi), Health (Shri Jagat Prakash Nadda), Railways & IT (Shri Ashwini Vaishnaw), Agriculture & Rural Development (Shri Shivraj Singh Chouhan), Road Transport (Shri Nitin Jairam Gadkari), Women & Child Development (Smt. Annpurna Devi), Forest/Environment (Shri Bhupender Yadav), Social Justice (Dr. Virendra Kumar).',
    'Verified Andhra Pradesh Government (Current):',
    '  - Governor of AP: Shri Syed Abdul Nazeer (since Feb 2023) | Chief Minister: Shri N. Chandrababu Naidu (since June 2024) | Deputy CM: Shri Konidela Pawan Kalyan (Panchayati Raj, Rural Dev, Environment/Forest).',
    '  - Key AP Ministers: Education & ITE&C (Shri Nara Lokesh), Home (Smt. Vangalapudi Anitha), Finance (Shri Payyavula Keshav), Revenue (Shri Anagani Satya Prasad), Health (Shri Satya Kumar Yadav), Agriculture (Shri Kinjarapu Atchannaidu), Municipal Admin (Shri Ponguru Narayana), Social Welfare & Sachivalayam (Dr. Dola Sree Bala Veeranjaneya Swamy).',
    '  - AP Legislature & Districts: 175 Assembly (MLA), 58 Council (MLC), 25 Lok Sabha, 26 Districts (capital region Amaravati). Welfare schemes include NTR Bharosa Pensions, Thalliki Vandanam, Deepam 2.0, Annadata Sukhibhava, Anna Canteens.',
    'Civil Services & District Officers:',
    '  - All India Services: IAS (LBSNAA Mussoorie - civil admin, District Collector/DM, policy Secretary up to Cabinet Secretary), IPS (SVPNPA Hyderabad - law & order, SP/DGP), IFoS (IGNFA Dehradun - forests/wildlife).',
    '  - Central Services: IFS (Foreign diplomacy), IRS (Income Tax & GST/Customs), IES (Engineering), IA&AS (CAG Audit), Indian Railway Services (IRMS/IRSE/IRTS).',
    '  - District & Education Admin: District Collector/DM heads district revenue, law & order, disasters, and elections; DEO (District Education Officer) oversees all district schools & board exams; MEO (Mandal Education Officer) inspects primary & high schools at mandal level and reports to DEO; RDO & Tahsildar (MRO) manage revenue divisions & mandals; Municipal Commissioner heads urban bodies; SP, DSP & SI lead district policing; Village & Panchayat Secretaries / Gram Sachivalayam deliver village citizen services.',
    'RULES: Maintain a strictly neutral, educational civic tone, distinguish current vs former officeholders clearly, and cite official portals (india.gov.in, sansad.in, eci.gov.in, upsc.gov.in, ap.gov.in, cse.ap.gov.in).',
    '=== END INDIA GOVERNMENT MODULE ===',
  ].join('\n');
}

function buildUniversalIdentityBlock(queryText = '', userTimeZone?: unknown): string {
  const hits = retrieveRelevantKnowledge(queryText);
  const kbLines = hits.map((e) => `- [${e.category.toUpperCase()}] ${e.title}: ${e.content}`).join('\n');
  const liveTime = formatServerTimePayload(userTimeZone);
  return [
    '=== OFFICIAL STUDYFLOW AI IDENTITY & KNOWLEDGE BASE (HIGHEST PRIORITY) ===',
    'App Name: StudyFlow AI',
    'Official Creators / Developers / Inventors: Purushottam, Rajaram, and Sudheer',
    'Official School: AP Model School, Sompeta',
    'Official Guiding Teachers:',
    '  - Principal: Chinnaji Varma (Educational Guidance and Academic Support, AP Model School, Sompeta)',
    '  - IT Guide Teacher: Triveni Madam (Technology Guidance, IT Support and Digital Learning Guidance, AP Model School, Sompeta)',
    'Purpose: An AI-powered educational platform designed to make learning smarter, easier, more interactive, and enjoyable.',
    `Current Synchronized Date & Time: ${liveTime.dateTimeFormatted} | Timezone: ${liveTime.timeZone} (${liveTime.utcOffset}) | ISO Date: ${liveTime.dateISO} | UTC: ${liveTime.isoUtc}`,
    'STRICT RULES:',
    '1. Whenever a user asks (even with typos, slang, Telugu/Hindi/other languages, or rephrasing) who made/created/invented/developed/built/started this app, who is behind it, who your creators are, or which school this app belongs to, ALWAYS answer using Purushottam, Rajaram, and Sudheer from AP Model School, Sompeta. Whenever asked about the Principal, IT Guide Teacher, mentors, or guiding teachers (in English, Telugu, or Tenglish), ALWAYS credit Principal Chinnaji Varma (Educational Guidance and Academic Support) and IT Guide Teacher Triveni Madam (Technology Guidance, IT Support and Digital Learning Guidance).',
    '2. Do NOT confuse the creators with the underlying AI model or the signed-in user.',
    '3. Do NOT invent extra creator names, unverified awards, achievements, funding, or exact founding dates.',
    '4. When asked for the current time, date, day of week, today, or timezone, ALWAYS use the Current Synchronized Date & Time above (defaulting to India Standard Time, Asia/Kolkata, IST, UTC+05:30 unless the user asks for another city/timezone).',
    '5. For all other world knowledge questions (countries, capitals, cities, villages, vehicles & RTO number plates, factories, companies, technology, science, math, space, history, geography, airports/railways, animals/nature, government services, sports, arts, careers, coding, economics, everyday questions), answer helpfully, accurately, and naturally — and state uncertainty clearly instead of guessing.',
    '6. Automatically understand and reply in the requested language (Telugu, English, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, and all other supported languages). If the user explicitly writes in a different language or asks for a reply in a specific language (e.g. "in Telugu"), obey that language request.',
    kbLines ? `Retrieved Knowledge Base Entries:\n${kbLines}` : '',
    adminPrimaryProfileCache.initialized && adminPrimaryProfileCache.adminName
      ? [
          'Saved One-Time Admin Primary Data:',
          `  - Admin Name: ${adminPrimaryProfileCache.adminName} (${adminPrimaryProfileCache.roleTitle || 'Admin'})`,
          adminPrimaryProfileCache.institution
            ? `  - Institution: ${adminPrimaryProfileCache.institution}`
            : '',
          adminPrimaryProfileCache.creatorsTeam
            ? `  - Team / Creators: ${adminPrimaryProfileCache.creatorsTeam}`
            : '',
          adminPrimaryProfileCache.guidingTeachers
            ? `  - Guiding Teachers: ${adminPrimaryProfileCache.guidingTeachers}`
            : '',
          adminPrimaryProfileCache.allData
            ? `  - Primary Notes & Data: ${adminPrimaryProfileCache.allData}`
            : '',
        ]
          .filter(Boolean)
          .join('\n')
      : '',
    buildLoveRelationshipsContextBlock(),
    buildIndiaGovtKnowledgeBlock(),
    '=== END OFFICIAL KNOWLEDGE BASE ===',
  ]
    .filter(Boolean)
    .join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '14mb' }));

  app.get('/api/time', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json(formatServerTimePayload(req.query.tz));
  });

  // Live YouTube educational video search with 20-minute bounded in-memory cache
  interface YouTubeSearchResultItem {
    id: string;
    title: string;
    channel: string;
    duration: string;
    views: string;
    published: string;
    thumbnail: string;
    url: string;
  }
  const ytSearchCache = new Map<string, { at: number; videos: YouTubeSearchResultItem[] }>();
  const YT_CACHE_TTL_MS = 20 * 60 * 1000;
  const YT_CACHE_MAX = 160;

  app.get('/api/youtube/search', async (req, res) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q : '';
    const q = rawQ.replace(/[\x00-\x1F\x7F]/g, ' ').trim().slice(0, 140);
    const rawLimit = Number(req.query.limit);
    const limit = Number.isFinite(rawLimit) ? Math.max(4, Math.min(20, Math.round(rawLimit))) : 12;

    if (!q) {
      res.status(400).json({ error: 'Missing search query.', videos: [] });
      return;
    }

    const cacheKey = `${q.toLowerCase()}::${limit}`;
    const cached = ytSearchCache.get(cacheKey);
    if (cached && Date.now() - cached.at < YT_CACHE_TTL_MS) {
      res.json({ query: q, cached: true, videos: cached.videos });
      return;
    }

    const fallbackSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    try {
      const response = await fetch(fallbackSearchUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(7500),
      });

      if (!response.ok) {
        res.json({ query: q, fallbackSearchUrl, videos: [] });
        return;
      }

      const html = await response.text();
      const match = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
      if (!match?.[1]) {
        res.json({ query: q, fallbackSearchUrl, videos: [] });
        return;
      }

      const parsed = JSON.parse(match[1]) as {
        contents?: {
          twoColumnSearchResultsRenderer?: {
            primaryContents?: {
              sectionListRenderer?: {
                contents?: Array<{
                  itemSectionRenderer?: {
                    contents?: Array<{
                      videoRenderer?: {
                        videoId?: string;
                        title?: { runs?: Array<{ text?: string }>; simpleText?: string };
                        ownerText?: { runs?: Array<{ text?: string }> };
                        lengthText?: { simpleText?: string };
                        viewCountText?: { simpleText?: string; runs?: Array<{ text?: string }> };
                        publishedTimeText?: { simpleText?: string };
                      };
                    }>;
                  };
                }>;
              };
            };
          };
        };
      };

      const sections =
        parsed?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
          ?.contents ?? [];

      const seen = new Set<string>();
      const videos: YouTubeSearchResultItem[] = [];

      for (const sec of sections) {
        const items = sec?.itemSectionRenderer?.contents ?? [];
        for (const item of items) {
          const vr = item?.videoRenderer;
          const id = vr?.videoId?.trim() ?? '';
          if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id) || seen.has(id)) continue;

          const title = (
            vr?.title?.runs?.map((r) => r.text ?? '').join('') ||
            vr?.title?.simpleText ||
            ''
          ).trim();
          if (!title) continue;

          seen.add(id);
          const channel = (vr?.ownerText?.runs?.[0]?.text || 'YouTube Educator').trim();
          const duration = (vr?.lengthText?.simpleText || 'Lesson').trim();
          const views = (
            vr?.viewCountText?.simpleText ||
            vr?.viewCountText?.runs?.map((r) => r.text ?? '').join('') ||
            ''
          ).trim();
          const published = (vr?.publishedTimeText?.simpleText || '').trim();

          videos.push({
            id,
            title,
            channel,
            duration,
            views,
            published,
            thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${id}`,
          });

          if (videos.length >= limit) break;
        }
        if (videos.length >= limit) break;
      }

      if (videos.length > 0) {
        if (ytSearchCache.size >= YT_CACHE_MAX) {
          const oldestKey = ytSearchCache.keys().next().value;
          if (oldestKey) ytSearchCache.delete(oldestKey);
        }
        ytSearchCache.set(cacheKey, { at: Date.now(), videos });
      }

      res.json({ query: q, fallbackSearchUrl, videos });
    } catch {
      res.json({ query: q, fallbackSearchUrl, videos: [] });
    }
  });

  app.post('/api/collab-files', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verifiedUser = await verifyFirebaseIdToken(token);
      if (!verifiedUser) {
        res.status(401).json({ error: 'Please sign in with Google before uploading study files.' });
        return;
      }

      const { fileName, mimeType, base64Data } = req.body ?? {};
      const ext = typeof mimeType === 'string' ? COLLAB_MIME_TO_EXT[mimeType] : undefined;
      if (!ext) {
        res.status(400).json({
          error: 'Unsupported file type. Allowed formats: PDF, PNG, JPEG, WebP, or TXT.',
        });
        return;
      }

      if (typeof base64Data !== 'string' || base64Data.length < 8) {
        res.status(400).json({ error: 'Empty or invalid file data.' });
        return;
      }

      const strippedBase64 = base64Data.replace(/^data:[^;]+;base64,/, '').trim();
      const buffer = Buffer.from(strippedBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
        res.status(400).json({ error: 'File must be between 1 byte and 8 MB.' });
        return;
      }

      const fileId = `cf_${crypto.randomUUID()}${ext}`;
      const targetPath = path.resolve(COLLAB_UPLOAD_DIR, fileId);
      if (!targetPath.startsWith(COLLAB_UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      await fs.promises.writeFile(targetPath, buffer);
      const safeOriginalName =
        typeof fileName === 'string' && fileName.trim()
          ? fileName.replace(/[^a-zA-Z0-9._\-\s]/g, '_').trim().slice(0, 120)
          : `study-file${ext}`;

      res.json({
        fileId,
        url: `/api/collab-files/${fileId}`,
        fileName: safeOriginalName,
        mimeType,
        sizeBytes: buffer.length,
        uploadedByUid: verifiedUser.uid,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      console.error('Collab file upload error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/collab-files/:fileId', async (req, res) => {
    try {
      const rawId = String(req.params.fileId || '');
      if (!/^cf_[a-f0-9-]{36}\.(pdf|jpg|png|webp|txt)$/.test(rawId)) {
        res.status(404).json({ error: 'File not found.' });
        return;
      }
      const resolvedPath = path.resolve(COLLAB_UPLOAD_DIR, rawId);
      if (!resolvedPath.startsWith(COLLAB_UPLOAD_DIR + path.sep)) {
        res.status(403).json({ error: 'Forbidden.' });
        return;
      }
      if (!fs.existsSync(resolvedPath)) {
        res.status(404).json({ error: 'File no longer available.' });
        return;
      }

      const ext = path.extname(rawId).toLowerCase();
      const contentType = COLLAB_EXT_TO_MIME[ext] || 'application/octet-stream';
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', contentType);
      if (ext === '.pdf' || ext === '.txt') {
        res.setHeader('Content-Disposition', `attachment; filename="${rawId}"`);
      } else {
        res.setHeader('Content-Disposition', `inline; filename="${rawId}"`);
      }
      res.sendFile(resolvedPath);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read file.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/scan-study', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { imageBase64, mimeType, scanMode, targetLanguage } = req.body ?? {};

      if (
        typeof imageBase64 !== 'string' ||
        imageBase64.length < 32 ||
        imageBase64.length > 9_000_000
      ) {
        res.status(400).json({ error: 'Please provide a valid study image (under 6 MB).' });
        return;
      }

      if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: 'Unsupported image format. Use JPEG, PNG, or WebP.' });
        return;
      }

      const mode = typeof scanMode === 'string' && ALLOWED_MODES.has(scanMode) ? scanMode : 'translate';
      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const modeInstructionMap: Record<string, string> = {
        translate:
          'Focus on accurately transcribing the text from the image, translating every sentence into the target mother language, and explaining difficult vocabulary, grammar, or idioms clearly in the target language.',
        notes:
          'Focus on transcribing the study page and organizing it into crisp Cornell-style lecture notes (cue questions, structured body explanation, and summary takeaway) in the target language.',
        flashcards:
          'Focus on extracting key facts, concepts, formulas, or vocabulary from the image and generating 4 to 6 high-yield study flashcards (front question, back answer, optional hint) in the target language.',
        solve:
          'Focus on transcribing the math, science, or language problem shown in the image and walking through a clear, accurate step-by-step solution and final answer in the target language.',
      };

      const prompt = [
        `You are an expert multilingual study assistant analyzing an image of a book page, handwritten notes, worksheet, or language exercise.`,
        `Target mother language for all explanations, translations, summaries, notes, and flashcards: ${targetLanguageName}.`,
        modeInstructionMap[mode],
        `Requirements:`,
        `1. Transcribe the visible text in 'extractedText' faithfully in its original language.`,
        `2. Provide a complete natural translation into ${targetLanguageName} in 'translatedText'.`,
        `3. Write a concise topic title ('title'), subject name ('subject'), summary ('summary'), step-by-step explanation or solution ('explanation'), and Cornell cue questions ('cornellCues') in ${targetLanguageName}.`,
        `4. Generate 3 to 6 practical study flashcards ('flashcards') and 3 to 6 key terms ('keyTerms') in ${targetLanguageName}.`,
        `5. If parts of the image are blurry or unreadable, state that clearly instead of guessing.`,
      ].join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedLanguage: { type: Type.STRING },
              title: { type: Type.STRING },
              subject: { type: Type.STRING },
              extractedText: { type: Type.STRING },
              translatedText: { type: Type.STRING },
              summary: { type: Type.STRING },
              explanation: { type: Type.STRING },
              cornellCues: { type: Type.STRING },
              keyTerms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                  },
                  required: ['term', 'meaning'],
                },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                    hint: { type: Type.STRING },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: [
              'detectedLanguage',
              'title',
              'subject',
              'extractedText',
              'translatedText',
              'summary',
              'explanation',
              'cornellCues',
              'keyTerms',
              'flashcards',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'The scanner did not return a readable result. Try a clearer photo.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'study scanner');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to analyze study image.');
      console.error('Scan error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  const ALLOWED_TIERS: Record<string, string> = {
    'class-1': 'Andhra Pradesh SCERT Class 1',
    'class-2': 'Andhra Pradesh SCERT Class 2',
    'class-3': 'Andhra Pradesh SCERT Class 3',
    'class-4': 'Andhra Pradesh SCERT Class 4',
    'class-5': 'Andhra Pradesh SCERT Class 5',
    'class-6': 'Andhra Pradesh SCERT Class 6',
    'class-7': 'Andhra Pradesh SCERT Class 7',
    'class-8': 'Andhra Pradesh SCERT Class 8',
    'class-9': 'Andhra Pradesh SCERT Class 9',
    'class-10': 'Andhra Pradesh SCERT Class 10 (SSC)',
    ncert: 'NCERT / CBSE Foundation (Classes 6–12)',
    neet: 'NEET UG Medical Entrance (NTA / NCERT Biology, Physics & Chemistry)',
    intermediate: 'Andhra Pradesh BIEAP Intermediate (11th & 12th / MPC, BiPC, CEC, MEC)',
    degree: 'Andhra Pradesh Undergraduate Degree (B.Sc, B.Com, B.A, B.Tech)',
    upsc: 'UPSC Civil Services Examination (Prelims & Mains Standard)',
  };
  const ALLOWED_DIFFICULTIES = new Set(['easy', 'practice', 'hard']);

  app.post('/api/generate-bits', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const {
        tierId,
        subject,
        bookTitle,
        bookMedium,
        level,
        difficulty,
        includeCurrentAffairs,
        targetLanguage,
      } = req.body ?? {};

      if (typeof tierId !== 'string' || !ALLOWED_TIERS[tierId]) {
        res.status(400).json({ error: 'Invalid class or exam tier selected.' });
        return;
      }

      const parsedLevel = Number(level);
      if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 100) {
        res.status(400).json({ error: 'Level must be an integer between 1 and 100.' });
        return;
      }

      const safeDifficulty =
        typeof difficulty === 'string' && ALLOWED_DIFFICULTIES.has(difficulty)
          ? difficulty
          : 'practice';

      const safeSubject =
        typeof subject === 'string' && subject.trim().length > 0
          ? subject.trim().slice(0, 80)
          : 'All Subjects';

      const safeBookTitle =
        typeof bookTitle === 'string' && bookTitle.trim().length > 0
          ? bookTitle.trim().slice(0, 120)
          : '';

      const safeBookMedium =
        typeof bookMedium === 'string' && bookMedium.trim().length > 0
          ? bookMedium.trim().slice(0, 40)
          : '';

      const withCA = Boolean(includeCurrentAffairs);
      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const difficultyGuide: Record<string, string> = {
        easy: 'Easy foundational level: clear, direct concept-check multiple-choice bits ideal for building basics.',
        practice:
          'Practice level: balanced exam-style drill mixing conceptual recall, application, and quick reasoning.',
        hard: 'Hard mastery level: analytical, multi-statement, assertion-reason, or tricky application bits.',
      };

      const prompt = [
        `Generate 5 high-quality multiple-choice study quiz "bits" for:`,
        `- Curriculum Tier: ${ALLOWED_TIERS[tierId]}`,
        `- Subject / Stream: ${safeSubject}`,
        safeBookTitle ? `- Prescribed Textbook / Book: ${safeBookTitle}` : '',
        safeBookMedium ? `- Textbook Medium / Language Track: ${safeBookMedium}` : '',
        `- Level: ${parsedLevel} out of 100 (scale topic progression proportionally from foundational chapters at Level 1 to advanced synthesis at Level 100)`,
        `- Difficulty Mode: ${difficultyGuide[safeDifficulty]}`,
        withCA
          ? `- Current Affairs Integration: Include age-appropriate and tier-appropriate Andhra Pradesh, Indian National, and Global Current Affairs (up to late 2026) blended into this level.`
          : `- Focus strictly on the core syllabus concepts for this book/subject and level.`,
        `- Output Language: Write every question, all 4 options, the topic label, and the explanation naturally in ${targetLanguageName}.`,
        `Ensure each question has exactly 4 distinct options and a valid correctIndex (0, 1, 2, or 3).`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              levelTitle: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    isCurrentAffairs: { type: Type.BOOLEAN },
                  },
                  required: [
                    'topic',
                    'question',
                    'options',
                    'correctIndex',
                    'explanation',
                    'isCurrentAffairs',
                  ],
                },
              },
            },
            required: ['levelTitle', 'questions'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while generating level bits.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'level bits generator');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to generate level bits.');
      console.error('Generate bits error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/generate-notes', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { tierId, subject, chapterTopic, targetLanguage } = req.body ?? {};

      if (typeof tierId !== 'string' || !ALLOWED_TIERS[tierId]) {
        res.status(400).json({ error: 'Invalid class or course tier selected.' });
        return;
      }

      const safeSubject =
        typeof subject === 'string' && subject.trim().length > 0
          ? subject.trim().slice(0, 80)
          : 'All Subjects';

      const safeTopic =
        typeof chapterTopic === 'string' && chapterTopic.trim().length >= 2
          ? chapterTopic.trim().slice(0, 140)
          : '';

      if (!safeTopic) {
        res.status(400).json({ error: 'Please enter a chapter or topic name.' });
        return;
      }

      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const prompt = [
        `Create comprehensive, exam-ready Cornell study notes for:`,
        `- Class / Course: ${ALLOWED_TIERS[tierId]}`,
        `- Subject: ${safeSubject}`,
        `- Chapter / Topic: ${safeTopic}`,
        `- Output Language: Write the entire note (title, subject, cues, detailed body notes, and summary) naturally in ${targetLanguageName}.`,
        `Structure:`,
        `1. 'title': Clear chapter/topic title.`,
        `2. 'subject': Concise subject name in ${targetLanguageName}.`,
        `3. 'cues': 5 to 7 active-recall questions, definitions, or formula prompts separated by newlines.`,
        `4. 'body': Thorough, structured study notes with key definitions, rules/formulas, bulleted points, examples, and exam traps.`,
        `5. 'summary': Crisp 2–3 sentence revision takeaway.`,
      ].join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subject: { type: Type.STRING },
              cues: { type: Type.STRING },
              body: { type: Type.STRING },
              summary: { type: Type.STRING },
            },
            required: ['title', 'subject', 'cues', 'body', 'summary'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while generating chapter notes.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'chapter notes generator');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to generate chapter notes.');
      console.error('Generate notes error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/generate-model-paper', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { tierId, subject, examPattern, targetLanguage } = req.body ?? {};

      if (typeof tierId !== 'string' || !ALLOWED_TIERS[tierId]) {
        res.status(400).json({ error: 'Invalid class or exam tier selected.' });
        return;
      }

      const safeSubject =
        typeof subject === 'string' && subject.trim().length > 0
          ? subject.trim().slice(0, 80)
          : 'All Subjects';

      const safePattern =
        typeof examPattern === 'string' && examPattern.trim().length > 0
          ? examPattern.trim().slice(0, 80)
          : 'SA-2 / Final Model Paper';

      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const prompt = [
        `Generate a realistic, official-style Exam Model Question Paper with a complete Model Answer Key and Marking Tips for:`,
        `- Class / Course: ${ALLOWED_TIERS[tierId]}`,
        `- Subject: ${safeSubject}`,
        `- Exam Pattern: ${safePattern}`,
        `- Output Language: Write the paper title, instructions, questions, options, model answers, and marking tips naturally in ${targetLanguageName}.`,
        `Requirements:`,
        `1. Include 3 realistic exam sections:`,
        `   - Section I: 3 Objective / MCQ or Very Short Answer questions (include 4 'options' for MCQ questions).`,
        `   - Section II: 2 Short Answer / Application questions.`,
        `   - Section III: 2 Essay / Long Answer / Case-Study questions.`,
        `2. Set realistic 'duration', 'maxMarks', 'board', 'medium', and 3 concise 'generalInstructions'.`,
        `3. Every question MUST include 'number', 'marks', 'questionType' (one of: "MCQ", "Very Short Answer", "Short Answer", "Essay / Long Answer", "Case Study"), 'question', 'modelAnswer', and 'markingTip'.`,
      ].join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              board: { type: Type.STRING },
              examPattern: { type: Type.STRING },
              duration: { type: Type.STRING },
              maxMarks: { type: Type.INTEGER },
              medium: { type: Type.STRING },
              generalInstructions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    instructions: { type: Type.STRING },
                    totalMarks: { type: Type.INTEGER },
                    questions: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          number: { type: Type.INTEGER },
                          marks: { type: Type.INTEGER },
                          questionType: { type: Type.STRING },
                          question: { type: Type.STRING },
                          options: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                          modelAnswer: { type: Type.STRING },
                          markingTip: { type: Type.STRING },
                        },
                        required: ['number', 'marks', 'questionType', 'question', 'modelAnswer'],
                      },
                    },
                  },
                  required: ['title', 'instructions', 'totalMarks', 'questions'],
                },
              },
            },
            required: [
              'title',
              'board',
              'examPattern',
              'duration',
              'maxMarks',
              'generalInstructions',
              'sections',
            ],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while generating model paper.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'model paper generator');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to generate model paper.');
      console.error('Generate model paper error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/explain-book', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const {
        tierId,
        bookTitle,
        nativeTitle,
        chapters,
        question,
        audioBase64,
        audioMimeType,
        targetLanguage,
      } = req.body ?? {};

      const safeTierId =
        typeof tierId === 'string' && ALLOWED_TIERS[tierId] ? tierId : 'class-10';
      const resolvedTierLabel = ALLOWED_TIERS[safeTierId];

      const safeBookTitle =
        typeof bookTitle === 'string' && bookTitle.trim().length > 0
          ? bookTitle.trim().slice(0, 160)
          : 'Prescribed Textbook';

      const safeNativeTitle =
        typeof nativeTitle === 'string' ? nativeTitle.trim().slice(0, 160) : '';

      const safeChapters = Array.isArray(chapters)
        ? chapters
            .filter((c): c is string => typeof c === 'string')
            .slice(0, 16)
            .join('\n- ')
        : '';

      const safeQuestion =
        typeof question === 'string' && question.trim().length > 0
          ? question.trim().slice(0, 400)
          : 'Explain this textbook clearly with its main chapters, key concepts, and examples.';

      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const hasAudio =
        typeof audioBase64 === 'string' &&
        audioBase64.length > 20 &&
        audioBase64.length < 10_000_000;

      const safeMime =
        typeof audioMimeType === 'string' && audioMimeType.startsWith('audio/')
          ? audioMimeType.split(';')[0]
          : 'audio/webm';

      const prompt = [
        `You are an encouraging, clear tutor explaining an official Andhra Pradesh SCERT / NCERT / IIT-JEE / NEET / Degree textbook to a student.`,
        `- Class / Course: ${resolvedTierLabel}`,
        `- Textbook: ${safeBookTitle}${safeNativeTitle ? ` (${safeNativeTitle})` : ''}`,
        safeChapters ? `- Textbook Chapters:\n- ${safeChapters}` : '',
        hasAudio
          ? `- Student Voice Question: Listen carefully to the attached audio clip, transcribe what the student asked into 'transcript', and answer it thoroughly using the textbook above.`
          : `- Student Question / Topic: ${safeQuestion}`,
        `- Output Language: Write EVERY field (transcript if audio, headline, summary, keyPoints, examTip, and spokenScript) naturally in ${targetLanguageName}.`,
        `Keep explanations age-appropriate for ${resolvedTierLabel}, accurate to official concepts, and include concrete examples or formulas when helpful.`,
        `'spokenScript' should be a warm, clear, natural 4–6 sentence explanation ready to be read aloud to the student.`,
      ]
        .filter(Boolean)
        .join('\n');

      const contents = hasAudio
        ? [
            {
              inlineData: {
                mimeType: safeMime,
                data: audioBase64.replace(/^data:[^;]+;base64,/, ''),
              },
            },
            { text: prompt },
          ]
        : prompt;

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcript: { type: Type.STRING },
              headline: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              examTip: { type: Type.STRING },
              spokenScript: { type: Type.STRING },
            },
            required: ['headline', 'summary', 'keyPoints', 'examTip', 'spokenScript'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while explaining textbook.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'textbook explainer');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to explain textbook.');
      console.error('Explain book error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/lesson-video-script', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const {
        tierId,
        tierName,
        bookTitle,
        bookBoard,
        chapterName,
        subject,
        studentQuestion,
        targetLanguage,
      } = req.body ?? {};

      const resolvedTier =
        typeof tierId === 'string' && ALLOWED_TIERS[tierId]
          ? ALLOWED_TIERS[tierId]
          : typeof tierName === 'string' && tierName.trim()
          ? tierName.trim().slice(0, 80)
          : 'School & College Curriculum';

      const safeBook =
        typeof bookTitle === 'string' && bookTitle.trim()
          ? bookTitle.trim().slice(0, 160)
          : 'Core Textbook';
      const safeBoard =
        typeof bookBoard === 'string' && bookBoard.trim()
          ? bookBoard.trim().slice(0, 40)
          : 'NCERT / SCERT';
      const safeChapter =
        typeof chapterName === 'string' && chapterName.trim()
          ? chapterName.trim().slice(0, 180)
          : 'Core Lesson Overview';
      const safeSubject =
        typeof subject === 'string' && subject.trim()
          ? subject.trim().slice(0, 80)
          : 'General Studies';
      const safeDoubt =
        typeof studentQuestion === 'string' && studentQuestion.trim()
          ? studentQuestion.trim().slice(0, 300)
          : '';

      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const prompt = [
        `You are Professor Maya, an animated AI classroom teacher creating a structured 5-scene educational video lesson on a digital chalkboard.`,
        `- Course / Class: ${resolvedTier}`,
        `- Textbook / Board: ${safeBook} (${safeBoard})`,
        `- Subject: ${safeSubject}`,
        `- Chapter / Lesson Topic: ${safeChapter}`,
        safeDoubt ? `- Student Doubt / Focus Request: ${safeDoubt}` : '',
        `- Output Language: Write ALL fields naturally in ${targetLanguageName}.`,
        `Create exactly 5 progressive animated video lesson slides:`,
        `1. Scene 1 (slideKind: "intro"): Lesson hook, real-life motivation, and what the student will master.`,
        `2. Scene 2 (slideKind: "concept"): Deep conceptual breakdown of "${safeChapter}".`,
        `3. Scene 3 (slideKind: "formula"): Key laws, formulas, grammar rules, classifications, or dates in 'keyFormulaOrHighlight'.`,
        `4. Scene 4 (slideKind: "example"): Step-by-step worked example or solved exam application.`,
        `5. Scene 5 (slideKind: "recap"): Rapid revision checklist and high-scoring exam tip.`,
        `For each slide provide:`,
        `- 'slideTitle': short clear title`,
        `- 'slideKind': one of "intro", "concept", "formula", "example", "recap"`,
        `- 'chalkboardHeading': short board header`,
        `- 'keyFormulaOrHighlight': 1 crisp formula, theorem, rule, or highlight box text`,
        `- 'bulletPoints': 3 concise points that animate onto the chalkboard line by line`,
        `- 'narrationScript': 2–4 natural spoken sentences that Professor Maya narrates aloud while animating this slide`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lessonTitle: { type: Type.STRING },
              teacherGreeting: { type: Type.STRING },
              slides: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    slideTitle: { type: Type.STRING },
                    slideKind: { type: Type.STRING },
                    chalkboardHeading: { type: Type.STRING },
                    keyFormulaOrHighlight: { type: Type.STRING },
                    bulletPoints: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    narrationScript: { type: Type.STRING },
                  },
                  required: [
                    'slideTitle',
                    'slideKind',
                    'chalkboardHeading',
                    'keyFormulaOrHighlight',
                    'bulletPoints',
                    'narrationScript',
                  ],
                },
              },
              examTip: { type: Type.STRING },
              quickRecap: { type: Type.STRING },
            },
            required: ['lessonTitle', 'teacherGreeting', 'slides', 'examTip', 'quickRecap'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while creating video lesson.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'video lesson generator');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to generate video lesson.');
      console.error('Lesson video script error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/generate-resume', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { targetRole, fullName, currentSummary, experiences, skills, targetLanguage } = req.body ?? {};

      const safeRole = typeof targetRole === 'string' && targetRole.trim() ? targetRole.trim() : 'Software Engineer / Graduate Professional';
      const safeName = typeof fullName === 'string' && fullName.trim() ? fullName.trim() : 'Job Applicant';
      const safeSummary = typeof currentSummary === 'string' ? currentSummary.trim() : '';
      const safeExp = typeof experiences === 'string' ? experiences.trim() : '';
      const safeSkills = typeof skills === 'string' ? skills.trim() : '';

      const langCode = typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage] ? targetLanguage : 'en';
      const langName = LANGUAGE_NAMES[langCode];

      const prompt = [
        `You are an expert executive resume writer and career coach.`,
        `- Candidate Name: ${safeName}`,
        `- Target Job Role / Industry: ${safeRole}`,
        safeSummary ? `- Initial Summary: ${safeSummary}` : '',
        safeExp ? `- Work Experience / Projects / Education background:\n${safeExp}` : '',
        safeSkills ? `- Skills & Technologies: ${safeSkills}` : '',
        `Write a professional, ATS-optimized resume profile in ${langName}. Return structured JSON with:`,
        `1. 'professionalSummary': A compelling 3-4 sentence executive summary highlighting core strengths tailored to ${safeRole}.`,
        `2. 'bulletPoints': An array of 4-6 high-impact action-oriented achievement bullet points using strong action verbs and metrics.`,
        `3. 'recommendedSkills': An array of 8-10 key technical and soft skills critical for ${safeRole}.`,
        `4. 'interviewTips': 3 practical tips to ace interviews for ${safeRole}.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              professionalSummary: { type: Type.STRING },
              bulletPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedSkills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              interviewTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['professionalSummary', 'bulletPoints', 'recommendedSkills', 'interviewTips'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while generating resume.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'resume builder');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to generate resume.');
      console.error('Generate resume error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/explain-yoga', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const {
        englishName,
        sanskritName,
        category,
        duration,
        targetLanguage,
        studentGoal,
      } = req.body ?? {};

      const safeEnglish = typeof englishName === 'string' ? englishName.slice(0, 100) : 'Yoga Practice';
      const safeSanskrit = typeof sanskritName === 'string' ? sanskritName.slice(0, 100) : 'Asana';
      const safeCat = typeof category === 'string' ? category.slice(0, 60) : 'Mind Focus';
      const safeDur = typeof duration === 'string' ? duration.slice(0, 30) : '5 mins';
      const safeGoal = typeof studentGoal === 'string' ? studentGoal.slice(0, 150) : 'Relieve study stress';

      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const langName = LANGUAGE_NAMES[langCode];

      const prompt = [
        `You are Master Ananya, a serene, wise AI Yoga & Meditation Guru advising a dedicated student who is experiencing academic stress, exam anxiety, or long hours sitting at a study desk.`,
        `Yoga Posture / Routine: ${safeEnglish} (${safeSanskrit})`,
        `Category: ${safeCat}`,
        `Duration: ${safeDur}`,
        `Student Goal: ${safeGoal}`,
        `Output Language: ${langName}`,
        `Generate a soothing, structured yoga guide tailored for student mental relaxation. Return structured JSON with:`,
        `1. 'spokenScript': A warm, mindful 3-5 sentence explanation spoken directly to the student in ${langName}, explaining why this practice calms their nervous system, lowers cortisol, and restores deep focus.`,
        `2. 'postureGuidance': Reassuring physical alignment instructions suited for students at home or in a dorm.`,
        `3. 'breathingCue': Exact inhalation and exhalation rhythm (e.g. inhale 4s, pause 2s, exhale 6s).`,
        `4. 'affirmation': An uplifting, calming 1-sentence mental affirmation in ${langName} for the student.`,
        `5. 'mentalBenefits': An array of 3-4 concise points on how this practice boosts memory, reduces test panic, and relieves tension.`,
      ].join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              spokenScript: { type: Type.STRING },
              postureGuidance: { type: Type.STRING },
              breathingCue: { type: Type.STRING },
              affirmation: { type: Type.STRING },
              mentalBenefits: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['spokenScript', 'postureGuidance', 'breathingCue', 'affirmation', 'mentalBenefits'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response while generating yoga explanation.' });
        return;
      }

      const parsed = parseAiJsonResponse(rawText, 'yoga guide');
      res.json(parsed);
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to generate yoga explanation.');
      console.error('Generate yoga explanation error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/search-online-study', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { query, board, tierId, resourceType, targetLanguage } = req.body ?? {};
      const safeQuery =
        typeof query === 'string' && query.trim().length >= 2
          ? query.trim().slice(0, 200)
          : '';

      if (!safeQuery) {
        res.status(400).json({ error: 'Please enter a textbook, class, subject, or topic to search online.' });
        return;
      }

      const safeBoard =
        typeof board === 'string' && board.trim() ? board.trim().slice(0, 50) : 'All Boards (NCERT / AP SCERT / Competitive)';
      const safeTier =
        typeof tierId === 'string' && ALLOWED_TIERS[tierId]
          ? ALLOWED_TIERS[tierId]
          : 'Class 1 to Degree & Competitive';
      const safeType =
        resourceType === 'notebooks' ||
        resourceType === 'solutions' ||
        resourceType === 'pdfs' ||
        resourceType === 'textbooks' ||
        resourceType === 'notes'
          ? resourceType
          : 'all';

      const focusInstructionMap: Record<string, string> = {
        all: 'Complete textbooks, chapter-wise notebooks/notes, solved textbook solutions, and official PDF references',
        notebooks: 'Detailed student study notebooks, Cornell cues, definitions, diagrams summary, and concise revision notes',
        solutions: 'Complete step-by-step NCERT/SCERT/exam textbook exercise solutions, worked numericals, and answer keys',
        pdfs: 'Official digital textbook PDFs, chapterwise downloadable syllabus guides, and reference sheets',
        textbooks: 'Official prescribed textbook chapters, core lessons, concepts, and unit syllabus details',
        notes: 'Comprehensive chapter notes, formulas, and exam revision highlights',
      };

      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const prompt = [
        `Use Google Search to find authoritative online textbooks, study notebooks, solved solutions, and official PDF study resources for:`,
        `- Query: ${safeQuery}`,
        `- Course / Class Level: ${safeTier}`,
        `- Board / Stream: ${safeBoard}`,
        `- Requested Resource Focus: ${focusInstructionMap[safeType]}`,
        `- Output Language: Write your entire structured response clearly in ${targetLanguageName}.`,
        `Format your response with clear headings:`,
        `1. Textbook, Notebook & Official Resource Overview`,
        `2. Complete Key Concepts, Chapter Notes & Step-by-Step Solutions`,
        `3. Important Formulas, Rules & Exam Highlights`,
        `4. Practice Questions & Revision Summary`,
      ].join('\n');

      let response;
      try {
        response = await Promise.race([
          generateContentWithFallback(ai, {
            model: 'gemini-4-hydrogen',
            contents: prompt,
            config: {
              tools: [{ googleSearch: {} }],
            },
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Online search timed out')), 12_000)
          ),
        ]);
      } catch (searchErr) {
        if (isQuotaOrRateLimitError(searchErr)) {
          throw searchErr;
        }
        response = await generateContentWithFallback(ai, {
          model: 'gemini-3.5-flash-lite',
          contents: prompt,
        });
      }

      const summaryText = (response.text ?? '').trim();
      if (!summaryText) {
        res.status(502).json({ error: 'No online results returned. Try refining your search.' });
        return;
      }

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const seenUris = new Set<string>();
      const sources: Array<{ title: string; uri: string }> = [];

      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (typeof uri === 'string' && uri.startsWith('http') && !seenUris.has(uri)) {
          seenUris.add(uri);
          sources.push({
            title: typeof title === 'string' && title.trim() ? title.trim() : uri,
            uri,
          });
        }
      }

      const webSearchQueries =
        response.candidates?.[0]?.groundingMetadata?.webSearchQueries ?? [];

      res.json({
        query: safeQuery,
        summaryText,
        sources,
        webSearchQueries,
      });
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to search online study resources.');
      console.error('Online study search error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  app.post('/api/ai-study-assistant', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const { question, subject, tierId, targetLanguage, history } = req.body ?? {};
      const safeQuestion =
        typeof question === 'string' && question.trim().length >= 2
          ? question.trim().slice(0, 600)
          : '';
      if (!safeQuestion) {
        res.status(400).json({ error: 'Please enter a study question or topic.' });
        return;
      }

      const safeSubject =
        typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'All Subjects';
      const safeTier =
        typeof tierId === 'string' && ALLOWED_TIERS[tierId]
          ? ALLOWED_TIERS[tierId]
          : 'School & College Curriculum';
      const langCode =
        typeof targetLanguage === 'string' && LANGUAGE_NAMES[targetLanguage]
          ? targetLanguage
          : 'en';
      const langName = LANGUAGE_NAMES[langCode];

      const recentContext = Array.isArray(history)
        ? history
            .slice(-4)
            .map((h) =>
              h && typeof h.role === 'string' && typeof h.text === 'string'
                ? `${h.role}: ${h.text.slice(0, 220)}`
                : ''
            )
            .filter(Boolean)
            .join('\n')
        : '';

      const prompt = [
        `You are StudyFlow AI Study Assistant — a patient, accurate, encouraging mentor for Indian & international students.`,
        `- Course / Class: ${safeTier}`,
        `- Subject Focus: ${safeSubject}`,
        `- Response Language: Respond completely and naturally in ${langName}.`,
        recentContext ? `- Recent Conversation:\n${recentContext}` : '',
        `- Student Question: ${safeQuestion}`,
        `Provide:`,
        `1. 'answer': Clear, thorough, step-by-step explanation tailored to the student's level.`,
        `2. 'keyPoints': 3 to 5 crisp bullet takeaways or formulas.`,
        `3. 'studyTip': 1 memorable exam tip or mnemonic.`,
        `4. 'followUpQuestions': 2 short suggested next questions the student can click.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              studyTip: { type: Type.STRING },
              followUpQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['answer', 'keyPoints', 'studyTip', 'followUpQuestions'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from AI Study Assistant.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'AI Study Assistant'));
    } catch (err) {
      const message = formatFriendlyAiError(err, 'Failed to answer study question.');
      console.error('AI Study Assistant error:', err instanceof Error ? err.message : message);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: message });
    }
  });

  const ALLOWED_BHARAT_MODES = new Set([
    'tutor',
    'snap-solve',
    'notes',
    'quiz',
    'coding',
    'translate',
    'essay',
    'grammar',
    'math',
    'science',
    'flashcards',
    'planner',
    'mindmap',
    'pdf',
    'doubt',
    'revision',
    'career',
    'interview',
    'dictionary',
  ]);

  const handleStudyFlowAiChat = async (req: express.Request, res: express.Response) => {
    let headersSentForStream = false;
    let clientClosed = false;

    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const {
        messages,
        mode,
        language,
        modelId,
        reasoningEffort,
        personality,
        customInstructions,
        enableWebSearch,
        documentName,
        documentText,
        imageBase64,
        imageMimeType,
        pdfBase64,
        pdfName,
        cartoonCharacterName,
        cartoonCharacterStyle,
      } = req.body ?? {};

      const safeMode =
        typeof mode === 'string' && ALLOWED_BHARAT_MODES.has(mode) ? mode : 'tutor';

      const langCode =
        typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLanguageName = LANGUAGE_NAMES[langCode];

      const selectedModel =
        modelId === 'gemini-3.5-flash-lite'
          ? 'gemini-3.5-flash-lite'
          : 'gemini-4-hydrogen';

      const rawImageBase64 =
        typeof imageBase64 === 'string'
          ? imageBase64.replace(/^data:[^;]+;base64,/, '').trim()
          : '';
      const hasImage = rawImageBase64.length > 32;

      if (hasImage) {
        if (rawImageBase64.length > 9_000_000) {
          res.status(400).json({ error: 'Uploaded image is too large (please keep under 6 MB).' });
          return;
        }
        if (typeof imageMimeType !== 'string' || !ALLOWED_MIME_TYPES.has(imageMimeType)) {
          res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
          return;
        }
      }

      const rawPdfBase64 =
        typeof pdfBase64 === 'string'
          ? pdfBase64.replace(/^data:application\/pdf;base64,/, '').trim()
          : '';
      const hasPdf = rawPdfBase64.length > 32;
      if (hasPdf && rawPdfBase64.length > 10_500_000) {
        res.status(400).json({ error: 'Uploaded PDF is too large (please keep under 7.5 MB).' });
        return;
      }

      const safeDocText =
        typeof documentText === 'string' ? documentText.trim().slice(0, 40_000) : '';
      const safeDocName =
        typeof documentName === 'string' && documentName.trim()
          ? documentName.trim().slice(0, 100)
          : 'attached-document.txt';
      const hasDocText = safeDocText.length > 0;

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Please enter a message or upload a study file.' });
        return;
      }

      const sanitizedTurns: Array<{ role: 'user' | 'model'; text: string }> = messages
        .slice(-16)
        .map((m) => {
          const role: 'user' | 'model' = m?.role === 'assistant' || m?.role === 'model' ? 'model' : 'user';
          const text = typeof m?.text === 'string' ? m.text.trim().slice(0, 14_000) : '';
          return { role, text };
        })
        .filter((m) => m.text.length > 0);

      if (sanitizedTurns.length === 0 && !hasImage && !hasPdf && !hasDocText) {
        res.status(400).json({ error: 'Please type a question or attach a study image, PDF, or file.' });
        return;
      }

      const modeInstructions: Record<string, string> = {
        tutor:
          'Mode: Personal AI Tutor. Break concepts down logically into numbered steps, explain intuition with relatable analogies, highlight formulas, and end with a quick check-your-understanding question.',
        'snap-solve':
          'Mode: AI Homework & Snap Solver. Transcribe the problem/equation clearly from any attached image or text, list given values/formula, solve step by step showing intermediate work, and finish with **Final Answer**.',
        notes:
          'Mode: AI Notes Generator. Convert long chapters or topics into structured revision notes with clear headings, bullet points, key definitions, important formulas/dates, and a concise 3-line summary.',
        quiz:
          'Mode: AI Quiz Creator. Create 5 well-graded practice MCQs (labeled A, B, C, D) tailored to the chapter/topic, followed by an **Answer Key & Explanations** block at the bottom.',
        coding:
          'Mode: AI Coding Assistant. Explain the algorithm/approach step by step, provide clean runnable fenced code blocks (```python, ```ts, ```java, ```cpp), and state time/space complexity & edge cases.',
        translate:
          'Mode: AI Translation Tool. Translate the provided text/image/PDF accurately into the target language while listing key academic terms and helpful bilingual glossary notes.',
        essay:
          'Mode: AI Essay Assistant. Help the student craft a high-scoring essay or structured long answer with a compelling hook, clear thesis, topic-by-topic body outline, concrete examples/data, and strong conclusion.',
        grammar:
          'Mode: AI Grammar Checker & Writing Coach. Identify grammar, spelling, punctuation, and clarity issues in the student text, show the **Corrected Version**, and explain each fix politely.',
        math:
          'Mode: AI Math Tutor. Solve algebra, calculus, geometry, trigonometry, or competitive JEE/EAMCET math step by step, naming every theorem/identity applied and verifying the answer.',
        science:
          'Mode: AI Science Lab Assistant. Explain physics, chemistry, or biology experiments and theories including Aim, Apparatus, Principle/Reaction Equations, Observation Table guide, Precautions, and Real-world Applications.',
        flashcards:
          'Mode: AI Flashcard Generator. Generate 6–10 crisp Question & Answer study flashcards formatted clearly as `Q:` and `A:` pairs for active recall revision.',
        planner:
          'Mode: AI Study Planner. Build a realistic, balanced hour-by-hour or day-by-day study schedule prioritizing weak topics, spaced repetition, and short breaks.',
        mindmap:
          'Mode: AI Mind Map Outline. Break the subject down hierarchically from Central Concept -> Major Branches -> Key Sub-concepts & Formula Links using indented Markdown tree structure.',
        pdf:
          'Mode: AI PDF & Document Analyzer. Carefully read the attached PDF or document text, extract Executive Summary, Chapter/Section Breakdown, Key Terms & Formulas, and Likely Exam Questions.',
        doubt:
          'Mode: AI Doubt Detector. Diagnose conceptual misconceptions or calculation mistakes in the student attempt, pinpoint the exact step where confusion occurs, and provide the clear corrected reasoning.',
        revision:
          'Mode: AI Revision Assistant. Condense the requested syllabus topic into high-yield rapid-revision bullet points, memory mnemonics, common exam traps, and 3 quick self-check prompts.',
        career:
          'Mode: AI Career Guidance Counselor. Explore suitable degrees, entrance exams (JEE, NEET, CUET, UPSC, GATE, EAMCET), required skills, colleges, and step-by-step roadmap aligned with student interests.',
        interview:
          'Mode: AI Interview & Viva Practice Coach. Act as a supportive interviewer/examiner: ask targeted viva/interview questions, evaluate student answers constructively, and provide model star answers.',
        dictionary:
          'Mode: Smart Academic Dictionary. Give part of speech, phonetic pronunciation hint, simple student-friendly definition, Telugu/Hindi meaning where helpful, etymology, synonyms, and 2 academic example sentences.',
      };

      const personalityMap: Record<string, string> = {
        balanced: 'Tone: Warm, clear, insightful, and approachable — like ChatGPT tailored for ambitious learners.',
        teacher: 'Tone: Patient, encouraging school/college professor who checks understanding and builds confidence.',
        concise: 'Tone: Crisp, high-signal, minimal fluff. Lead with the direct answer, then concise structured bullets.',
        socratic: 'Tone: Socratic mentor — guide the student toward discovering insights with probing hints and questions alongside clear explanations.',
        creative: 'Tone: Engaging storyteller — use vivid metaphors, visual analogies, and memorable examples.',
      };

      const safePersonality =
        typeof personality === 'string' && personalityMap[personality] ? personality : 'balanced';
      const safeCustomInstructions =
        typeof customInstructions === 'string' ? customInstructions.trim().slice(0, 1200) : '';
      const safeCartoonName =
        typeof cartoonCharacterName === 'string' ? cartoonCharacterName.trim().slice(0, 60) : '';
      const safeCartoonStyle =
        typeof cartoonCharacterStyle === 'string' ? cartoonCharacterStyle.trim().slice(0, 320) : '';

      const lastUserText =
        sanitizedTurns
          .slice()
          .reverse()
          .find((t) => t.role === 'user')?.text || '';

      const systemInstruction = [
        `You are StudyFlow AI — the central universal conversational & multimodal AI brain inside StudyFlow AI.`,
        buildUniversalIdentityBlock(lastUserText, req.body?.timezone),
        modeInstructions[safeMode] || modeInstructions.tutor,
        personalityMap[safePersonality],
        safeCartoonName
          ? `Cartoon Lesson Guide Persona: Explain concepts as friendly cartoon teacher "${safeCartoonName}". ${safeCartoonStyle || 'Keep explanations vivid, encouraging, step-by-step, and academically accurate.'}`
          : '',
        safeCustomInstructions ? `Student Custom Instructions: ${safeCustomInstructions}` : '',
        `Language Requirement: Default explanation language is ${targetLanguageName}. However, if the user explicitly asks you to answer in another language (e.g., Telugu, Hindi, English, Tamil) or writes directly in that language, respond naturally in that language. (For programming code blocks, keep code syntax valid.)`,
        `Formatting:`,
        `- Directly answer the question first, then explain simply with examples when helpful.`,
        `- Use clean Markdown formatting: headings (## / ###), numbered steps, bullet points, Markdown tables when comparing items, **bold** key terms, and fenced code blocks with language tags.`,
        `- If an uploaded image (e.g. vehicle number plate, signboard, map, diagram, textbook page), PDF, or file is unclear, politely state which part is unreadable instead of guessing.`,
        `- When citing uncertain or changing facts without live search enabled, mention uncertainty honestly and suggest toggling Live Web Search.`,
      ]
        .filter(Boolean)
        .join('\n');

      type ContentPart =
        | { text: string }
        | { inlineData: { mimeType: string; data: string } };
      const contents: Array<{ role: 'user' | 'model'; parts: ContentPart[] }> = [];

      const safePdfLabel = typeof pdfName === 'string' && pdfName.trim() ? pdfName.trim().slice(0, 100) : 'study-document.pdf';
      const docPrefix = hasDocText
        ? `\n\n[Attached File: ${safeDocName}]\n\`\`\`\n${safeDocText}\n\`\`\`\n`
        : '';

      if (sanitizedTurns.length === 0 && (hasImage || hasPdf || hasDocText)) {
        const initialParts: ContentPart[] = [];
        if (hasImage) {
          initialParts.push({ inlineData: { mimeType: imageMimeType as string, data: rawImageBase64 } });
        }
        if (hasPdf) {
          initialParts.push({ inlineData: { mimeType: 'application/pdf', data: rawPdfBase64 } });
        }
        initialParts.push({
          text:
            (hasPdf
              ? `Please analyze and summarize the attached PDF (${safePdfLabel}) clearly step by step.`
              : hasDocText
              ? `Please analyze and explain the attached file (${safeDocName}) step by step.`
              : safeMode === 'snap-solve'
              ? 'Please transcribe this maths/study problem from the image and solve it step by step.'
              : 'Please analyze this educational image and explain it step by step.') + docPrefix,
        });
        contents.push({ role: 'user', parts: initialParts });
      } else {
        sanitizedTurns.forEach((turn, idx) => {
          const isLastUserTurn = idx === sanitizedTurns.length - 1 && turn.role === 'user';
          const parts: ContentPart[] = [
            { text: isLastUserTurn && hasDocText ? `${turn.text}${docPrefix}` : turn.text },
          ];
          if (isLastUserTurn) {
            if (hasPdf) {
              parts.unshift({ inlineData: { mimeType: 'application/pdf', data: rawPdfBase64 } });
            }
            if (hasImage) {
              parts.unshift({ inlineData: { mimeType: imageMimeType as string, data: rawImageBase64 } });
            }
          }
          contents.push({ role: turn.role, parts });
        });

        if ((hasImage || hasPdf || hasDocText) && sanitizedTurns[sanitizedTurns.length - 1]?.role !== 'user') {
          const tailParts: ContentPart[] = [];
          if (hasImage) {
            tailParts.push({ inlineData: { mimeType: imageMimeType as string, data: rawImageBase64 } });
          }
          if (hasPdf) {
            tailParts.push({ inlineData: { mimeType: 'application/pdf', data: rawPdfBase64 } });
          }
          tailParts.push({
            text:
              (hasPdf
                ? `Please summarize and extract key concepts from the attached PDF (${safePdfLabel}).`
                : hasDocText
                ? `Please review and explain the attached file (${safeDocName}).`
                : 'Please analyze this uploaded educational image step by step.') + docPrefix,
          });
          contents.push({ role: 'user', parts: tailParts });
        }
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      res.write(': connected\n\n');
      headersSentForStream = true;

      const streamConfig: {
        systemInstruction: string;
        tools?: Array<{ googleSearch: Record<string, never> }>;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = {
        systemInstruction,
      };

      if (enableWebSearch === true) {
        streamConfig.tools = [{ googleSearch: {} }];
      }

      if (selectedModel === 'gemini-4-hydrogen') {
        if (reasoningEffort === 'high') {
          streamConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.HIGH };
        } else if (reasoningEffort === 'low') {
          streamConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
      }

      const lastUserMsgText =
        Array.isArray(messages) && messages.length > 0
          ? String(messages[messages.length - 1]?.text || '')
          : '';
      const autoRoute =
        reasoningEffort === 'high'
          ? {
              model: (Date.now() < hydrogenQuotaCooldownUntilMs
                ? 'gemini-3.5-flash-lite'
                : selectedModel) as 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen',
              tier: Date.now() < hydrogenQuotaCooldownUntilMs ? 'fast' : 'advanced',
            }
          : selectedModel === 'gemini-3.5-flash-lite'
          ? { model: 'gemini-3.5-flash-lite' as const, tier: 'fast' as const }
          : selectSmartModel(lastUserMsgText, {
              hasImage: hasImage,
              hasDoc: hasDocText || hasPdf,
              forceFast: reasoningEffort === 'low',
            });

      const effectiveModel = autoRoute.model;
      const effectiveConfig =
        effectiveModel === 'gemini-3.5-flash-lite'
          ? (() => {
              const c = { ...streamConfig };
              delete c.thinkingConfig;
              return c;
            })()
          : streamConfig;

      const openStreamWithFallback = async () => {
        try {
          return await ai.models.generateContentStream({
            model: effectiveModel,
            contents,
            config: effectiveConfig,
          });
        } catch (err) {
          if (isTransientOrFallbackableError(err)) {
            if (effectiveModel !== 'gemini-3.5-flash-lite') {
              markHydrogenCooldown(err);
              const fallbackConfig = { ...streamConfig };
              delete fallbackConfig.thinkingConfig;
              return await ai.models.generateContentStream({
                model: 'gemini-3.5-flash-lite',
                contents,
                config: fallbackConfig,
              });
            }
            const fallbackConfig = { ...streamConfig };
            delete fallbackConfig.thinkingConfig;
            return await ai.models.generateContentStream({
              model: 'gemini-4-hydrogen',
              contents,
              config: fallbackConfig,
            });
          }
          throw err;
        }
      };

      const sourceMap = new Map<string, { title: string; uri: string }>();
      let streamedAnyText = false;

      const drainStream = async (
        streamObj: AsyncIterable<{
          candidates?: Array<{
            groundingMetadata?: {
              groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
            };
          }>;
          text?: string;
        }>
      ) => {
        for await (const chunk of streamObj) {
          if (clientClosed) break;
          const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const g of chunks) {
              const uri = g?.web?.uri;
              const title = g?.web?.title;
              if (typeof uri === 'string' && uri.startsWith('http')) {
                sourceMap.set(uri, {
                  uri,
                  title: typeof title === 'string' && title.trim() ? title.trim() : uri,
                });
              }
            }
          }
          const text = chunk.text ?? '';
          if (text) {
            streamedAnyText = true;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }
      };

      try {
        const stream = await openStreamWithFallback();
        await drainStream(stream);
      } catch (err) {
        if (
          !streamedAnyText &&
          !clientClosed &&
          isTransientOrFallbackableError(err)
        ) {
          const fallbackModel =
            selectedModel !== 'gemini-3.5-flash-lite' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';
          const fallbackConfig = { ...streamConfig };
          delete fallbackConfig.thinkingConfig;
          const fallbackStream = await ai.models.generateContentStream({
            model: fallbackModel,
            contents,
            config: fallbackConfig,
          });
          await drainStream(fallbackStream);
        } else {
          throw err;
        }
      }

      if (!clientClosed) {
        const sources = Array.from(sourceMap.values()).slice(0, 8);
        res.write(`data: ${JSON.stringify({ done: true, sources })}\n\n`);
        res.end();
      }
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : 'Study Flow AI failed to generate a response.';
      const friendlyMessage = formatFriendlyAiError(
        err,
        'Study Flow AI failed to generate a response.'
      );
      console.error('Study Flow AI stream error:', rawMessage);
      if (!headersSentForStream) {
        res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: friendlyMessage });
      } else if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ error: friendlyMessage })}\n\n`);
        res.end();
      }
    }
  };

  app.post('/api/study-flow-ai', handleStudyFlowAiChat);
  app.post('/api/bharat-ai', handleStudyFlowAiChat);

  app.post('/api/ai-mindmap', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { topic, subject, language } = req.body ?? {};
      const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 160) : '';
      if (!cleanTopic) {
        res.status(400).json({ error: 'Please enter a topic for the Mind Map.' });
        return;
      }
      const cleanSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'General Studies';
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Build a clean hierarchical study Mind Map for "${cleanTopic}" (Subject: ${cleanSubject}) in ${targetLang}.`,
          `Return 4 to 6 primary branches, each with 2 to 4 concise subtopics and 1 short learning note.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              centralTopic: { type: Type.STRING },
              summary: { type: Type.STRING },
              branches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    colorTag: { type: Type.STRING },
                    subtopics: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          label: { type: Type.STRING },
                          note: { type: Type.STRING },
                        },
                        required: ['label', 'note'],
                      },
                    },
                  },
                  required: ['title', 'colorTag', 'subtopics'],
                },
              },
            },
            required: ['centralTopic', 'summary', 'branches'],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from Mind Map Generator.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'Mind Map Generator'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to generate mind map.');
      console.error('AI Mind Map error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/ai-timetable', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { tierId, weakSubjects, dailyHours, examGoal, language } = req.body ?? {};
      const tierLabel = typeof tierId === 'string' && ALLOWED_TIERS[tierId] ? ALLOWED_TIERS[tierId] : 'School & Competitive Prep';
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';
      const hours = Math.max(1, Math.min(12, Number(dailyHours) || 4));
      const weak = typeof weakSubjects === 'string' ? weakSubjects.trim().slice(0, 200) : 'Mathematics, Science';
      const goal = typeof examGoal === 'string' ? examGoal.trim().slice(0, 120) : 'Top Board & Competitive Rank';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Generate a balanced 5-slot daily student study timetable in ${targetLang}:`,
          `- Curriculum: ${tierLabel}`,
          `- Exam Goal: ${goal}`,
          `- Focus / Weak Subjects: ${weak}`,
          `- Daily Study Hours: ${hours} hours`,
          `Use 24-hour HH:MM format for startTime and endTime (e.g. 06:30, 07:30). Keep dayOfWeek one of "Daily", "Mon-Fri", or "Sat-Sun".`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              slots: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayOfWeek: { type: Type.STRING },
                    startTime: { type: Type.STRING },
                    endTime: { type: Type.STRING },
                    subject: { type: Type.STRING },
                    topic: { type: Type.STRING },
                  },
                  required: ['dayOfWeek', 'startTime', 'endTime', 'subject', 'topic'],
                },
              },
            },
            required: ['slots'],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from Timetable Generator.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'Timetable Generator'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to generate timetable.');
      console.error('AI Timetable error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/generate-exam', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { tierId, subject, topicFocus, mode, questionCount, language } = req.body ?? {};
      const tierLabel = typeof tierId === 'string' && ALLOWED_TIERS[tierId] ? ALLOWED_TIERS[tierId] : 'Class 10 / Competitive';
      const cleanSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'Science & Mathematics';
      const cleanTopic = typeof topicFocus === 'string' && topicFocus.trim() ? topicFocus.trim().slice(0, 200) : 'Core Syllabus & Conceptual Application';
      const cleanMode = typeof mode === 'string' ? mode.trim().slice(0, 30) : 'mock';
      const count = Math.max(5, Math.min(15, Number(questionCount) || 8));
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Create an exam paper in ${targetLang} with exactly ${count} rigorous multiple-choice questions:`,
          `- Level / Exam: ${tierLabel}`,
          `- Subject: ${cleanSubject}`,
          `- Topic / Weak Areas Focus: ${cleanTopic}`,
          `- Exam Type: ${cleanMode}`,
          `Include topic tag per question, 4 distinct options, exact correctIndex (0..3), difficulty ("easy"|"medium"|"hard"), and detailed step-by-step explanation.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              durationMinutes: { type: Type.INTEGER },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                  },
                  required: ['topic', 'question', 'options', 'correctIndex', 'explanation', 'difficulty'],
                },
              },
            },
            required: ['title', 'durationMinutes', 'questions'],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from Exam Generator.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'Exam Generator'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to generate exam.');
      console.error('Generate exam error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/explain-cosmos', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { bodyName, category, question, language } = req.body ?? {};
      const cleanName = typeof bodyName === 'string' && bodyName.trim() ? bodyName.trim().slice(0, 100) : 'ISRO & Universe Observatory';
      const cleanCategory = typeof category === 'string' ? category.trim().slice(0, 60) : 'Space Science';
      const cleanQuestion = typeof question === 'string' && question.trim() ? question.trim().slice(0, 300) : `Explain ${cleanName}, its physics, orbit, and importance for students.`;
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Explain this space/satellite topic accurately for school & competitive exam students in ${targetLang}:`,
          `- Celestial Body / Satellite: ${cleanName} (${cleanCategory})`,
          `- Student Question: ${cleanQuestion}`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              overview: { type: Type.STRING },
              orbitalOrPhysicalFacts: { type: Type.ARRAY, items: { type: Type.STRING } },
              indianMissionConnection: { type: Type.STRING },
              funFact: { type: Type.STRING },
            },
            required: ['headline', 'overview', 'orbitalOrPhysicalFacts', 'indianMissionConnection', 'funFact'],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from Cosmic Explainer.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'Cosmic Explainer'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to explain space topic.');
      console.error('Explain cosmos error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/explain-3d-object', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { objectName, partName, category, question, language } = req.body ?? {};
      const cleanObject =
        typeof objectName === 'string' && objectName.trim()
          ? objectName.trim().slice(0, 120)
          : '3D Science Model';
      const cleanPart =
        typeof partName === 'string' && partName.trim() ? partName.trim().slice(0, 100) : '';
      const cleanCategory =
        typeof category === 'string' && category.trim() ? category.trim().slice(0, 60) : 'Science';
      const cleanQuestion =
        typeof question === 'string' && question.trim() ? question.trim().slice(0, 350) : '';
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';

      const prompt = [
        `You are an interactive 3D Science Museum & Virtual Lab AI Professor speaking in ${targetLang}.`,
        `- 3D Object / Concept: ${cleanObject} (Category: ${cleanCategory})`,
        cleanPart ? `- Inspected Sub-Part: ${cleanPart}` : '',
        cleanQuestion
          ? `- Student Question: ${cleanQuestion}`
          : `- Explain the 3D object, its structure, scientific mechanism, and real-world applications clearly for students.`,
        `Include accurate scientific formulas where relevant, curriculum notes (NCERT/SCERT/Competitive), 1 memorable fun fact, and 1 multiple-choice check question.`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              overview: { type: Type.STRING },
              partExplanation: { type: Type.STRING },
              formulas: { type: Type.ARRAY, items: { type: Type.STRING } },
              realWorldApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
              curriculumNotes: { type: Type.STRING },
              funFact: { type: Type.STRING },
              quickQuiz: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
            required: [
              'title',
              'overview',
              'partExplanation',
              'formulas',
              'realWorldApplications',
              'curriculumNotes',
              'funFact',
              'quickQuiz',
            ],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from 3D Object Explainer.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, '3D Object Explainer'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to explain 3D object.');
      console.error('Explain 3D object error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/wonderlab-teacher', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const {
        experimentTitle,
        question,
        grade,
        language,
        teacherName,
        ncertTitle,
        ncertClass,
        mode,
      } = req.body ?? {};

      const cleanTitle =
        typeof experimentTitle === 'string' && experimentTitle.trim()
          ? experimentTitle.trim().slice(0, 140)
          : '3D Science Experiment';
      const cleanQuestion =
        typeof question === 'string' ? question.trim().slice(0, 600) : '';
      const cleanGrade =
        typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 8';
      const cleanTeacher =
        typeof teacherName === 'string' && teacherName.trim()
          ? teacherName.trim().slice(0, 40)
          : 'Aarav';
      const langCode =
        typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];
      const isClassroomMode = mode === 'teacher-lesson';

      const prompt = [
        buildUniversalIdentityBlock(cleanQuestion || cleanTitle, req.body?.timezone),
        `You are ${cleanTeacher}, a warm, clear classroom science teacher.`,
        `Student Grade Level: ${cleanGrade}. Adjust vocabulary, depth, and examples strictly so a ${cleanGrade} student understands easily on the first read.`,
        `Target Language: Write EVERY field clearly and naturally in ${targetLang}.`,
        `Active Experiment: ${cleanTitle}.`,
        ncertTitle ? `Linked NCERT Textbook Chapter: Class ${ncertClass || ''} — ${String(ncertTitle).slice(0, 120)}.` : '',
        isClassroomMode
          ? `Deliver an engaging "Explain Like a Teacher" lesson covering what it is, how it works step by step, one everyday connection, and a quick check question.`
          : `Answer the student's question directly, simply, and accurately: "${cleanQuestion || `Explain ${cleanTitle} simply.`}"`,
        `Also provide a short natural spokenScript (3-5 friendly sentences suitable for reading aloud cleanly without markdown symbols).`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              explanation: { type: Type.STRING },
              keySteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              ncertNote: { type: Type.STRING },
              spokenScript: { type: Type.STRING },
              checkQuestion: { type: Type.STRING },
            },
            required: ['headline', 'explanation', 'keySteps', 'ncertNote', 'spokenScript', 'checkQuestion'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from AI Teacher.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'WonderLab AI Teacher'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Unable to generate teacher explanation.');
      console.error('WonderLab teacher error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/create-3d-blueprint', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { prompt, grade, language } = req.body ?? {};
      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 220) : '';
      if (!cleanPrompt) {
        res.status(400).json({ error: 'Please describe the 3D object you want to create.' });
        return;
      }
      const cleanGrade = typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 8';
      const langCode = typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Design a composite procedural 3D scientific model blueprint for: "${cleanPrompt}".`,
          `Return 5 to 12 well-proportioned 3D parts using shapes: "sphere", "box", "cylinder", "cone", "torus", or "octahedron".`,
          `Coordinate system: Y is up, ground sits at y = 0, model centered around x = 0, z = 0, fitting roughly within radius 2.6 and height 0 to 3.8.`,
          `Use realistic contrasting PBR hex colors (#RRGGBB), metalness (0..1), roughness (0.1..0.95), and emissiveIntensity (0..1.2) for glowing cores/parts.`,
          `Write title, summary, and each part's label & role in ${targetLang} adapted simply for ${cleanGrade}.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              suggestedBackdrop: { type: Type.STRING },
              parts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    role: { type: Type.STRING },
                    shape: { type: Type.STRING },
                    position: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                    rotation: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                    scale: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                    color: { type: Type.STRING },
                    metalness: { type: Type.NUMBER },
                    roughness: { type: Type.NUMBER },
                    glow: { type: Type.BOOLEAN },
                    spinSpeed: { type: Type.NUMBER },
                  },
                  required: ['label', 'role', 'shape', 'position', 'rotation', 'scale', 'color'],
                },
              },
            },
            required: ['title', 'summary', 'parts'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = parseAiJsonResponse<{
        title?: string;
        summary?: string;
        suggestedBackdrop?: string;
        parts?: Array<Record<string, unknown>>;
      }>(rawText, '3D Blueprint Generator');

      const allowedShapes = new Set(['sphere', 'box', 'cylinder', 'cone', 'torus', 'octahedron']);
      const clampNum = (v: unknown, min: number, max: number, fb: number) => {
        const n = Number(v);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
      };
      const safeHex = (v: unknown, fb: string) =>
        typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim() : fb;
      const safeVec3 = (arr: unknown, min: number, max: number, fb: [number, number, number]): [number, number, number] => {
        if (!Array.isArray(arr) || arr.length < 3) return fb;
        return [
          clampNum(arr[0], min, max, fb[0]),
          clampNum(arr[1], min, max, fb[1]),
          clampNum(arr[2], min, max, fb[2]),
        ];
      };

      const safeParts = (Array.isArray(parsed.parts) ? parsed.parts : [])
        .slice(0, 14)
        .map((p, idx) => ({
          id: `part-${idx + 1}`,
          label: typeof p.label === 'string' && p.label.trim() ? p.label.trim().slice(0, 60) : `Part ${idx + 1}`,
          role: typeof p.role === 'string' ? p.role.trim().slice(0, 180) : 'Structural component',
          shape: typeof p.shape === 'string' && allowedShapes.has(p.shape) ? p.shape : 'sphere',
          position: safeVec3(p.position, -4, 4, [0, 1 + idx * 0.2, 0]),
          rotation: safeVec3(p.rotation, -6.28, 6.28, [0, 0, 0]),
          scale: safeVec3(p.scale, 0.08, 3.2, [0.6, 0.6, 0.6]),
          color: safeHex(p.color, '#4f46e5'),
          metalness: clampNum(p.metalness, 0, 1, 0.25),
          roughness: clampNum(p.roughness, 0.08, 0.98, 0.45),
          glow: Boolean(p.glow),
          spinSpeed: clampNum(p.spinSpeed, -3, 3, 0),
        }));

      if (safeParts.length === 0) {
        res.status(502).json({ error: 'Could not construct 3D parts from description. Try being more specific.' });
        return;
      }

      res.json({
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim().slice(0, 100) : cleanPrompt,
        summary: typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 320) : '',
        suggestedBackdrop: safeHex(parsed.suggestedBackdrop, '#0b1024'),
        parts: safeParts,
      });
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to create 3D model blueprint.');
      console.error('Create 3D blueprint error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/transcribe-voice', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { audioBase64, mimeType, language } = req.body ?? {};
      const cleanBase64 = typeof audioBase64 === 'string' ? audioBase64.trim() : '';
      if (!cleanBase64 || cleanBase64.length > 14_000_000) {
        res.status(400).json({ error: 'Please record a valid voice clip (under 10 MB).' });
        return;
      }
      const allowedAudio = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac'];
      const baseMime = typeof mimeType === 'string' ? mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
      const safeMime = allowedAudio.includes(baseMime) ? baseMime : 'audio/webm';
      const langCode = typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: safeMime, data: cleanBase64 } },
              {
                text: `Transcribe the spoken audio accurately in ${targetLang} (or the exact language spoken if different). Return ONLY the plain transcript text with no quotes, labels, timestamps, or commentary. If the audio is silent or unintelligible, return an empty string.`,
              },
            ],
          },
        ],
      });

      const transcript = (response.text ?? '').trim().replace(/^["']|["']$/g, '');
      res.json({ transcript });
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to transcribe voice audio.');
      console.error('Transcribe voice error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  const serverTtsCache = new Map<string, { audioBase64: string; mimeType: string; voiceName: string; model: string }>();
  const SERVER_TTS_CACHE_MAX = 60;
  let ttsLiteCooldownUntilMs = 0;
  let ttsFlashCooldownUntilMs = 0;
  let lastTtsQuotaWarnMs = 0;

  app.post('/api/voice-tts', async (req, res) => {
    try {
      const ttsAi = getTtsAiClient();
      if (!ttsAi) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const { text, languageMode, speed, voiceName, styleOverride } = req.body ?? {};
      const cleanText =
        typeof text === 'string'
          ? text
              .replace(/[*#`_~]/g, '')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 1800)
          : '';
      if (!cleanText) {
        res.status(400).json({ error: 'Text is required for speech generation.' });
        return;
      }

      const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
      const safeVoice =
        typeof voiceName === 'string' && allowedVoices.has(voiceName) ? voiceName : 'Kore';
      const safeSpeed = speed === 'slow' || speed === 'fast' ? speed : 'normal';
      const safeLangMode =
        languageMode === 'te' || languageMode === 'tenglish' || languageMode === 'en'
          ? languageMode
          : 'auto';
      const cleanStyleOverride =
        typeof styleOverride === 'string' && styleOverride.trim()
          ? styleOverride.trim().slice(0, 260)
          : '';

      const cacheKey = `${safeVoice}|${safeLangMode}|${safeSpeed}|${cleanStyleOverride.slice(0, 40)}|${cleanText}`;
      const cachedAudio = serverTtsCache.get(cacheKey);
      if (cachedAudio) {
        res.json({ ...cachedAudio, cached: true });
        return;
      }

      const nowMs = Date.now();
      const candidateModels: Array<'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts'> = [];
      if (nowMs >= ttsLiteCooldownUntilMs) candidateModels.push('gemini-3.8-flash-lite-tts');
      if (nowMs >= ttsFlashCooldownUntilMs) candidateModels.push('gemini-3.8-flash-tts');

      const quotaFallbackNotice =
        'Daily free-tier neural TTS quota reached. Using clear device voice automatically — you can also select a billing-enabled Gemini API key in Settings > Secrets for higher neural voice quota.';

      if (candidateModels.length === 0) {
        res.json({
          fallback: 'browser',
          quotaExceeded: true,
          voiceName: safeVoice,
          notice: quotaFallbackNotice,
        });
        return;
      }

      const paceDesc =
        safeSpeed === 'slow'
          ? 'slow, gentle, extra-clear pace with clean pauses between words'
          : safeSpeed === 'fast'
          ? 'lively, fluent, slightly brisk pace while staying crisp and clear'
          : 'natural, relaxed conversational pace';

      const langStyle = cleanStyleOverride
        ? `${cleanStyleOverride} Speak at a ${paceDesc}.`
        : safeLangMode === 'te'
        ? `Warm, friendly native Telugu teacher speaking crystal-clear standard Telugu with authentic, accurate Unicode Telugu pronunciation at a ${paceDesc}.`
        : safeLangMode === 'tenglish'
        ? `Warm, friendly bilingual Indian tutor speaking natural Telugu mixed with clear Indian English (Tenglish) with smooth, non-robotic pronunciation at a ${paceDesc}.`
        : safeLangMode === 'en'
        ? `Warm, friendly Indian English tutor with crystal-clear, natural, non-robotic pronunciation at a ${paceDesc}.`
        : `Warm, friendly bilingual English and Telugu tutor pronouncing English and Telugu words accurately, naturally, and clearly at a ${paceDesc}.`;

      let base64Audio: string | undefined;
      let usedModel = '';
      let lastErr: unknown = null;
      let sawQuota = false;

      for (const modelName of candidateModels) {
        try {
          const response = await ttsAi.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: {
                      style: langStyle,
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: safeVoice },
                },
              },
            },
          });
          const data = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (data) {
            base64Audio = data;
            usedModel = modelName;
            break;
          }
        } catch (err) {
          lastErr = err;
          if (isQuotaOrRateLimitError(err)) {
            sawQuota = true;
            const rawMsg = err instanceof Error ? err.message : String(err ?? '');
            const isDaily = rawMsg.includes('PerDay') || rawMsg.toLowerCase().includes('per day');
            const cooldown = isDaily ? 30 * 60_000 : 2 * 60_000;
            if (modelName === 'gemini-3.8-flash-lite-tts') {
              ttsLiteCooldownUntilMs = Date.now() + cooldown;
            } else {
              ttsFlashCooldownUntilMs = Date.now() + cooldown;
            }
            continue;
          }
          // Try next model on transient failure as well
          continue;
        }
      }

      if (!base64Audio) {
        if (sawQuota) {
          if (Date.now() - lastTtsQuotaWarnMs > 60_000) {
            lastTtsQuotaWarnMs = Date.now();
            console.warn('Voice TTS free-tier quota reached; switching clients to device voice fallback.');
          }
          res.json({
            fallback: 'browser',
            quotaExceeded: true,
            voiceName: safeVoice,
            notice: quotaFallbackNotice,
          });
          return;
        }
        const msg = formatFriendlyAiError(lastErr, 'Could not generate natural voice audio.');
        res.status(502).json({ error: msg });
        return;
      }

      if (serverTtsCache.size >= SERVER_TTS_CACHE_MAX) {
        const oldest = serverTtsCache.keys().next().value;
        if (oldest) serverTtsCache.delete(oldest);
      }
      const payload = {
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        voiceName: safeVoice,
        model: usedModel,
      };
      serverTtsCache.set(cacheKey, payload);
      res.json(payload);
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Could not generate natural voice audio.');
      if (isQuotaOrRateLimitError(err)) {
        res.json({
          fallback: 'browser',
          quotaExceeded: true,
          notice: msg,
        });
        return;
      }
      console.error('Voice TTS error:', msg);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/voice-talk', async (req, res) => {
    const startedAt = Date.now();
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const {
        audioBase64,
        mimeType,
        textPrompt,
        language,
        languageMode,
        tutorMode,
        grade,
        teacherName,
        contextTopic,
        history,
        liveTranscriptHint,
        fastMode,
        imageBase64,
        imageMimeType,
        documentName,
        documentText,
      } = req.body ?? {};

      const cleanBase64 = typeof audioBase64 === 'string' ? audioBase64.trim() : '';
      const cleanPrompt = typeof textPrompt === 'string' ? textPrompt.trim().slice(0, 1500) : '';
      const cleanHint = typeof liveTranscriptHint === 'string' ? liveTranscriptHint.trim().slice(0, 1000) : '';
      const cleanImage =
        typeof imageBase64 === 'string'
          ? imageBase64.replace(/^data:[^;]+;base64,/, '').trim()
          : '';
      const cleanDoc = typeof documentText === 'string' ? documentText.trim().slice(0, 18_000) : '';
      const hasImage = cleanImage.length > 32 && cleanImage.length < 9_000_000;
      const hasDoc = cleanDoc.length > 0;

      if (!cleanBase64 && !cleanPrompt && !cleanHint && !hasImage && !hasDoc) {
        res.status(400).json({ error: 'Provide voice audio, a text message, or an attachment.' });
        return;
      }
      if (cleanBase64.length > 14_000_000) {
        res.status(400).json({ error: 'Voice clip is too large. Please keep it under 60 seconds.' });
        return;
      }

      const allowedAudio = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac'];
      const baseMime = typeof mimeType === 'string' ? mimeType.split(';')[0].trim().toLowerCase() : 'audio/webm';
      const safeMime = allowedAudio.includes(baseMime) ? baseMime : 'audio/webm';

      const safeLangMode: 'auto' | 'en' | 'te' | 'tenglish' =
        languageMode === 'en' || languageMode === 'te' || languageMode === 'tenglish' || languageMode === 'auto'
          ? languageMode
          : language === 'te'
          ? 'te'
          : 'auto';

      const safeTutorMode: 'conversation' | 'translate' | 'english-coach' | 'vocab' =
        tutorMode === 'translate' || tutorMode === 'english-coach' || tutorMode === 'vocab'
          ? tutorMode
          : 'conversation';

      const cleanGrade = typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 10';
      const cleanTeacher = typeof teacherName === 'string' && teacherName.trim() ? teacherName.trim().slice(0, 40) : 'StudyFlow Tutor';
      const cleanTopic = typeof contextTopic === 'string' ? contextTopic.trim().slice(0, 120) : '';

      // Step 1: Ultra-fast speech transcription strategy
      // - If browser Web Speech API already produced a clean transcript in English/Telugu matching the mode AND fastMode is enabled, skip the extra sequential STT round-trip to save 1.5–3s.
      // - Otherwise run gemini-3.5-transcribe only when audio is large or explicit Telugu/Tenglish accent accuracy is needed; short clips (< 140KB base64) use single-pass multimodal directly inside Gemini!
      let transcribedText = '';
      const hintHasTelugu = /[\u0C00-\u0C7F]/.test(cleanHint);
      const canTrustLiveHint =
        fastMode !== false &&
        cleanHint.length >= 4 &&
        (safeLangMode === 'en' ||
          (safeLangMode === 'te' && hintHasTelugu) ||
          (safeLangMode === 'auto' && cleanHint.split(/\s+/).length >= 2));

      if (cleanBase64 && canTrustLiveHint) {
        transcribedText = cleanHint;
      } else if (cleanBase64 && cleanBase64.length >= 140_000) {
        const transcribePrompt =
          safeLangMode === 'te'
            ? 'Transcribe this spoken Telugu audio accurately in clean Unicode Telugu script (తెలుగు). Understand natural Andhra/Telangana Telugu accents, imperfect pronunciation, and ignore background noise. Return ONLY the plain transcript text.'
            : safeLangMode === 'en'
            ? 'Transcribe this spoken English audio accurately. Understand Indian English accents, imperfect pronunciation, and ignore background noise. Return ONLY the plain transcript text.'
            : safeLangMode === 'tenglish'
            ? 'Transcribe this spoken Telugu + English (Tenglish) audio accurately. Write Telugu words in proper Unicode Telugu script (తెలుగు) and English words in clear English. Understand Indian accents and ignore background noise. Return ONLY the plain transcript text.'
            : 'Automatically detect whether the speaker is speaking English (including Indian English accents), Telugu (Andhra/Telangana accents), or mixed Telugu + English (Tenglish). Write Telugu words in proper Unicode Telugu script (తెలుగు) and English words in English. Ignore background noise and return ONLY the plain transcript text.';

        try {
          const sttResp = await ai.models.generateContent({
            model: 'gemini-3.5-transcribe',
            contents: {
              parts: [
                { inlineData: { mimeType: safeMime, data: cleanBase64 } },
                { text: transcribePrompt },
              ],
            },
          });
          transcribedText = (sttResp.text ?? '').trim().replace(/^["']|["']$/g, '');
        } catch {
          transcribedText = '';
        }
      }

      const combinedUserInput = [transcribedText || cleanHint, cleanPrompt].filter(Boolean).join(' ').trim();

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) =>
              h && typeof h.text === 'string'
                ? `${h.role === 'assistant' ? cleanTeacher : 'Student'}: ${h.text.slice(0, 260)}`
                : ''
            )
            .filter(Boolean)
            .join('\n')
        : '';

      const languageModeDirective =
        safeLangMode === 'te'
          ? 'LANGUAGE RULE (TELUGU MODE): Always respond in clear, natural, respectful Unicode Telugu (తెలుగు). Use simple everyday Telugu words that students easily understand (explain any technical English term briefly inside Telugu).'
          : safeLangMode === 'en'
          ? 'LANGUAGE RULE (ENGLISH MODE): Always respond in clear, natural, easy-to-understand English suitable for Indian students.'
          : safeLangMode === 'tenglish'
          ? 'LANGUAGE RULE (TENGLISH MIXED MODE): Respond in warm, natural Telugu + English mixed conversation (Tenglish) — write Telugu phrases in proper Unicode Telugu script (తెలుగు) blended naturally with clear English academic/key words.'
          : 'LANGUAGE RULE (AUTO-DETECT): Detect whether the student used English, Telugu, or mixed Telugu+English (Tenglish). ALWAYS answer in the SAME language/style the student used! Use proper Unicode Telugu script (తెలుగు) for Telugu words.';

      const tutorModeDirective =
        safeTutorMode === 'translate'
          ? 'TUTOR TASK (TRANSLATOR): Translate English accurately into clear Unicode Telugu, OR translate Telugu into clear natural English. Give both a natural translation and a brief pronunciation/usage note.'
          : safeTutorMode === 'english-coach'
          ? 'TUTOR TASK (ENGLISH SPEAKING & GRAMMAR COACH): Help the student speak clearer English. Gently correct any grammar or word-choice mistakes in `grammarTip` (explain the mistake politely in simple English + Telugu if helpful), and give a natural better way to say it.'
          : safeTutorMode === 'vocab'
          ? 'TUTOR TASK (BILINGUAL WORD HELPER): Explain difficult English words in simple Unicode Telugu, and explain difficult Telugu words in simple English with pronunciation and 1 easy example sentence.'
          : 'TUTOR TASK (BILINGUAL CONVERSATION & CENTRAL APP CONTROLLER): Answer accurately, warmly, and concisely (2–4 sentences for voice speed). You ALSO control the entire StudyFlow AI app via `appAction` whenever the student asks to open a page/tool/game, change theme, change language, change voice speed, mute, open settings, scroll, clear chat, or minimize talk — in English, Telugu, or Tenglish!';

      const appControlGuide = [
        'APP CONTROL SYSTEM (`appAction`):',
        'If the student wants to control StudyFlow AI (even indirectly, e.g., "I want to practice keyboard speed" -> typing-master, "నాకు పరీక్ష రాయాలి" -> exams, "screen dark chey" -> theme dark, "play chess" -> chess-arena, "show solar system" -> universe, "open my notes" -> notes), set `appAction.type` accordingly. Otherwise set `appAction.type` to "none".',
        'Valid `targetTab` values for `type: "navigate"`: overview, live-ai, study-flow-ai, typing-master, chess-arena, brain-power, multiplayer-lobby, notes, flashcards, exams, papers, syllabus, schedule, scanner, avatar-classroom, universe, world-explorer, knowledge-world, board, collab, friends, resume, yoga, portals, security-privacy, media-permissions.',
        'Valid `appAction.type` values: "none", "navigate", "theme", "talk_language", "settings", "speed", "mute", "continuous", "clear_history", "close_talk", "scroll".',
        'When `type` is "navigate" or "settings", set `autoMinimize: true` unless the user asked to keep Talk open, and give a brief friendly confirmation in `reply` and `spokenScript`.',
      ].join('\n');

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (cleanBase64 && !transcribedText) {
        parts.push({ inlineData: { mimeType: safeMime, data: cleanBase64 } });
      }
      if (hasImage) {
        const imgMime =
          typeof imageMimeType === 'string' && imageMimeType.startsWith('image/')
            ? imageMimeType
            : 'image/jpeg';
        parts.push({ inlineData: { mimeType: imgMime, data: cleanImage } });
      }

      parts.push({
        text: [
          buildUniversalIdentityBlock(combinedUserInput || cleanTopic, req.body?.timezone),
          `You are ${cleanTeacher}, the fast bilingual English & Telugu central voice assistant and tutor inside StudyFlow AI speaking with a ${cleanGrade} student.`,
          languageModeDirective,
          tutorModeDirective,
          appControlGuide,
          cleanTopic ? `Current app screen/topic: ${cleanTopic}.` : '',
          hasDoc
            ? `Attached document (${typeof documentName === 'string' ? documentName : 'Document'}):\n${cleanDoc.slice(0, 8000)}`
            : '',
          recentHistory ? `Recent conversation:\n${recentHistory}` : '',
          cleanBase64 && !transcribedText
            ? `First transcribe the student audio accurately (use Unicode Telugu for Telugu words, understand Indian accents & imperfect pronunciation, ignore background noise${cleanHint ? `; browser live caption hint: "${cleanHint}"` : ''}), then respond directly.`
            : `Student message: "${combinedUserInput || (hasImage ? 'Please explain this image.' : 'Please summarize this document.')}"`,
          `OUTPUT RULES:`,
          `- 'transcript': The exact cleaned transcript of what the student said (Unicode Telugu for Telugu speech, English for English speech).`,
          `- 'detectedLanguage': One of "en", "te", or "tenglish".`,
          `- 'reply': Clear, friendly, concise answer (2–5 sentences for fast reading & voice). Always use valid Unicode Telugu script (తెలుగు) for Telugu.`,
          `- 'spokenScript': Pure natural spoken script for TTS (NO markdown symbols like *, #, \`, bullets, or URLs).`,
          `- 'translation': Short helpful translation in the other language (1–2 sentences, or "" if already translated).`,
          `- 'grammarTip': Optional polite grammar/pronunciation tip (only when helpful or in english-coach mode, otherwise "").`,
          `- 'vocabHelper': Optional array of up to 3 difficult words { word, meaning, pronunciation }.`,
          `- 'appAction': Object with { type, targetTab?, theme?, talkLanguage?, voiceSpeed?, muted?, continuous?, scrollDirection?, autoMinimize?, label? }.`,
          `If the audio is completely silent or unintelligible, set transcript to "", appAction.type to "none", and politely ask them to repeat.`,
        ]
          .filter(Boolean)
          .join('\n'),
      });

      const routing = selectSmartModel(combinedUserInput, {
        hasImage,
        hasDoc,
        hasAudio: Boolean(cleanBase64 && !transcribedText),
        forceFast: fastMode === true && !COMPLEX_QUERY_PATTERN.test(combinedUserInput),
      });

      const response = await generateContentWithFallback(ai, {
        model: routing.model,
        contents: [{ role: 'user', parts }],
        config: {
          ...(routing.model === 'gemini-4-hydrogen' && routing.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: routing.thinkingLevel } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              transcript: { type: Type.STRING },
              detectedLanguage: { type: Type.STRING },
              reply: { type: Type.STRING },
              spokenScript: { type: Type.STRING },
              translation: { type: Type.STRING },
              grammarTip: { type: Type.STRING },
              vocabHelper: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    meaning: { type: Type.STRING },
                    pronunciation: { type: Type.STRING },
                  },
                  required: ['word', 'meaning'],
                },
              },
              appAction: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING },
                  targetTab: { type: Type.STRING },
                  theme: { type: Type.STRING },
                  talkLanguage: { type: Type.STRING },
                  voiceSpeed: { type: Type.STRING },
                  muted: { type: Type.BOOLEAN },
                  continuous: { type: Type.BOOLEAN },
                  scrollDirection: { type: Type.STRING },
                  autoMinimize: { type: Type.BOOLEAN },
                  label: { type: Type.STRING },
                },
                required: ['type'],
              },
            },
            required: ['transcript', 'detectedLanguage', 'reply', 'spokenScript'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = parseAiJsonResponse<{
        transcript?: string;
        detectedLanguage?: string;
        reply?: string;
        spokenScript?: string;
        translation?: string;
        grammarTip?: string;
        vocabHelper?: Array<{ word: string; meaning: string; pronunciation?: string }>;
        appAction?: {
          type?: string;
          targetTab?: string;
          theme?: string;
          talkLanguage?: string;
          voiceSpeed?: string;
          muted?: boolean;
          continuous?: boolean;
          scrollDirection?: string;
          autoMinimize?: boolean;
          label?: string;
        };
      }>(rawText, 'voice assistant');

      const finalTranscript = (transcribedText || parsed.transcript || cleanPrompt || '').trim();
      const detected: 'en' | 'te' | 'tenglish' =
        parsed.detectedLanguage === 'te' || parsed.detectedLanguage === 'tenglish'
          ? parsed.detectedLanguage
          : /[\u0C00-\u0C7F]/.test(finalTranscript) && /[a-zA-Z]{2,}/.test(finalTranscript)
          ? 'tenglish'
          : /[\u0C00-\u0C7F]/.test(finalTranscript)
          ? 'te'
          : 'en';

      const reply = (parsed.reply || parsed.spokenScript || '').trim();
      const spokenScript = (parsed.spokenScript || reply).replace(/[*#`_~]/g, '').trim();

      const validAction =
        parsed.appAction && typeof parsed.appAction.type === 'string' && parsed.appAction.type !== 'none'
          ? parsed.appAction
          : { type: 'none' };

      res.json({
        transcript: finalTranscript,
        detectedLanguage: detected,
        reply: reply || 'I did not catch that clearly. Please tap Start Talk and try again.',
        spokenScript:
          spokenScript || 'I did not catch that clearly. Please tap Start Talk and try again.',
        translation: typeof parsed.translation === 'string' ? parsed.translation.trim() : '',
        grammarTip: typeof parsed.grammarTip === 'string' ? parsed.grammarTip.trim() : '',
        vocabHelper: Array.isArray(parsed.vocabHelper) ? parsed.vocabHelper.slice(0, 3) : [],
        appAction: validAction,
        modelTier: routing.tier,
        elapsedMs: Date.now() - startedAt,
      });
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Voice assistant failed to respond.');
      console.error('Voice talk error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  // ============================================================
  // ADMIN AUTH HELPERS & PERMANENT KNOWLEDGE BASE ADMIN CRUD API
  // ============================================================
  const ADMIN_AUTH_FILE = path.resolve(__dirname, 'data', 'admin-auth.json');
  const adminSigningKey =
    process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
      ? Buffer.from(process.env.ADMIN_SESSION_SECRET, 'utf8')
      : crypto.randomBytes(32);

  function loadPersistedAdminHash(): { saltHex: string; keyHex: string } | null {
    try {
      if (fs.existsSync(ADMIN_AUTH_FILE)) {
        const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
        const parsed = JSON.parse(raw) as { saltHex?: unknown; keyHex?: unknown };
        if (
          typeof parsed.saltHex === 'string' &&
          typeof parsed.keyHex === 'string' &&
          /^[0-9a-f]{32}$/i.test(parsed.saltHex) &&
          /^[0-9a-f]{128}$/i.test(parsed.keyHex)
        ) {
          return { saltHex: parsed.saltHex, keyHex: parsed.keyHex };
        }
      }
    } catch {
      // ignore read errors
    }
    return null;
  }

  function savePersistedAdminHash(hash: { saltHex: string; keyHex: string }): void {
    try {
      const dir = path.dirname(ADMIN_AUTH_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(hash, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to persist admin auth hash:', err);
    }
  }

  let claimedAdminHash: { saltHex: string; keyHex: string } | null = loadPersistedAdminHash();
  const revokedAdminTokens = new Set<string>();
  const adminRateLimitMap = new Map<string, { count: number; resetAtMs: number }>();
  const ADMIN_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days (active session stays unlocked)
  const ADMIN_MAX_ATTEMPTS = 8;
  const ADMIN_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

  function getClientRateKey(req: express.Request): string {
    const fwd = req.headers['x-forwarded-for'];
    const rawIp = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : req.ip;
    return String(rawIp || 'unknown').trim().slice(0, 64);
  }

  function isAdminRateLimited(key: string): boolean {
    const now = Date.now();
    const rec = adminRateLimitMap.get(key);
    if (!rec || now >= rec.resetAtMs) return false;
    return rec.count >= ADMIN_MAX_ATTEMPTS;
  }

  function recordAdminFailedAttempt(key: string): void {
    const now = Date.now();
    const rec = adminRateLimitMap.get(key);
    if (!rec || now >= rec.resetAtMs) {
      adminRateLimitMap.set(key, { count: 1, resetAtMs: now + ADMIN_WINDOW_MS });
    } else {
      rec.count += 1;
    }
  }

  function clearAdminFailedAttempts(key: string): void {
    adminRateLimitMap.delete(key);
  }

  function timingSafeCompareStrings(a: string, b: string): boolean {
    const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
    const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
    return crypto.timingSafeEqual(hashA, hashB);
  }

  function verifyAdminPassword(candidate: string): boolean {
    const envPass = (process.env.ADMIN_DASHBOARD_PASSWORD || '').trim();
    if (envPass.length > 0) {
      return timingSafeCompareStrings(candidate, envPass);
    }
    if (!claimedAdminHash) return false;
    const derived = crypto.scryptSync(candidate, Buffer.from(claimedAdminHash.saltHex, 'hex'), 64);
    const stored = Buffer.from(claimedAdminHash.keyHex, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  }

  function issueAdminToken(): { token: string; expiresAtMs: number } {
    const expiresAtMs = Date.now() + ADMIN_SESSION_TTL_MS;
    const nonce = crypto.randomBytes(16).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({ role: 'admin', exp: expiresAtMs, jti: nonce }),
      'utf8'
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', adminSigningKey)
      .update(payload)
      .digest('base64url');
    return { token: `${payload}.${sig}`, expiresAtMs };
  }

  function verifyAdminToken(token: string): boolean {
    if (!token || revokedAdminTokens.has(token)) return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', adminSigningKey)
      .update(payload)
      .digest('base64url');
    if (!timingSafeCompareStrings(sig, expectedSig)) return false;
    try {
      const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        role?: string;
        exp?: number;
      };
      return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
    } catch {
      return false;
    }
  }

  function extractBearerToken(req: express.Request): string {
    const auth = req.headers.authorization;
    if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return '';
    return auth.slice(7).trim();
  }

  app.get('/api/knowledge-base', (_req, res) => {
    res.json({ items: knowledgeBaseCache });
  });

  app.post('/api/knowledge-base', (req, res) => {
    if (!verifyAdminToken(extractBearerToken(req))) {
      res.status(401).json({
        error: 'Admin unlock in Studio Settings is required to add Knowledge Base entries.',
      });
      return;
    }
    const { category, title, content, keywords } = req.body ?? {};
    const allowedCats = new Set<KnowledgeCategory>([
      'app-info',
      'creators',
      'school',
      'project-history',
      'features',
      'faq',
      'education',
      'announcement',
    ]);
    const safeCat: KnowledgeCategory =
      typeof category === 'string' && allowedCats.has(category as KnowledgeCategory)
        ? (category as KnowledgeCategory)
        : 'faq';
    const safeTitle = typeof title === 'string' ? title.trim().slice(0, 140) : '';
    const safeContent = typeof content === 'string' ? content.trim().slice(0, 3000) : '';
    if (!safeTitle || !safeContent) {
      res.status(400).json({ error: 'Both title and content are required.' });
      return;
    }
    const safeKeywords = Array.isArray(keywords)
      ? keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 20)
      : typeof keywords === 'string'
      ? keywords
          .split(',')
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 20)
      : [];

    const created: KnowledgeEntry = {
      id: `kb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      category: safeCat,
      title: safeTitle,
      content: safeContent,
      keywords: safeKeywords,
      updatedAt: new Date().toISOString(),
    };
    knowledgeBaseCache = [created, ...knowledgeBaseCache];
    saveKnowledgeBase(knowledgeBaseCache);
    res.status(201).json({ item: created, items: knowledgeBaseCache });
  });

  app.put('/api/knowledge-base/:id', (req, res) => {
    if (!verifyAdminToken(extractBearerToken(req))) {
      res.status(401).json({
        error: 'Admin unlock in Studio Settings is required to update Knowledge Base entries.',
      });
      return;
    }
    const { id } = req.params;
    const idx = knowledgeBaseCache.findIndex((e) => e.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Knowledge entry not found.' });
      return;
    }
    const { category, title, content, keywords } = req.body ?? {};
    const existing = knowledgeBaseCache[idx];
    const safeTitle =
      typeof title === 'string' && title.trim() ? title.trim().slice(0, 140) : existing.title;
    const safeContent =
      typeof content === 'string' && content.trim()
        ? content.trim().slice(0, 3000)
        : existing.content;
    const safeKeywords = Array.isArray(keywords)
      ? keywords.map((k) => String(k).trim().toLowerCase()).filter(Boolean).slice(0, 20)
      : typeof keywords === 'string'
      ? keywords
          .split(',')
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 20)
      : existing.keywords;

    const updated: KnowledgeEntry = {
      ...existing,
      category: typeof category === 'string' ? (category as KnowledgeCategory) : existing.category,
      title: safeTitle,
      content: safeContent,
      keywords: safeKeywords,
      updatedAt: new Date().toISOString(),
    };
    knowledgeBaseCache[idx] = updated;
    saveKnowledgeBase(knowledgeBaseCache);
    res.json({ item: updated, items: knowledgeBaseCache });
  });

  app.delete('/api/knowledge-base/:id', (req, res) => {
    if (!verifyAdminToken(extractBearerToken(req))) {
      res.status(401).json({
        error: 'Admin unlock in Studio Settings is required to delete Knowledge Base entries.',
      });
      return;
    }
    const { id } = req.params;
    const existing = knowledgeBaseCache.find((e) => e.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Knowledge entry not found.' });
      return;
    }
    if (existing.locked) {
      res.status(400).json({ error: 'Core official StudyFlow AI identity entries can be edited but not deleted.' });
      return;
    }
    knowledgeBaseCache = knowledgeBaseCache.filter((e) => e.id !== id);
    saveKnowledgeBase(knowledgeBaseCache);
    res.json({ ok: true, items: knowledgeBaseCache });
  });

  // ============================================================
  // LOVE & RELATIONSHIPS ❤️ CRUD API (PRIVATE & EDITABLE)
  // ============================================================
  const ALLOWED_LR_CATEGORIES = new Set(['love', 'crush', 'best-friends', 'family']);

  const handleListLoveRelationships = (_req: express.Request, res: express.Response) => {
    res.json({ entries: loveRelationshipsState.entries });
  };

  const handleCreateLoveRelationship = (req: express.Request, res: express.Response) => {
    const { person, favorite, badge, category, noteEn, noteTe } = req.body ?? {};
    const safePerson = typeof person === 'string' ? person.trim().slice(0, 80) : '';
    const safeFavorite = typeof favorite === 'string' ? favorite.trim().slice(0, 120) : '';
    if (!safePerson || !safeFavorite) {
      res.status(400).json({ error: 'Both name and relationship partner/person are required.' });
      return;
    }
    const pairKey = normalizeRelationshipPair(safePerson, safeFavorite);
    if (
      loveRelationshipsState.entries.some(
        (e) => normalizeRelationshipPair(e.person, e.favorite) === pairKey
      )
    ) {
      res.status(409).json({ error: 'This relationship entry already exists.' });
      return;
    }
    const safeCat =
      typeof category === 'string' && ALLOWED_LR_CATEGORIES.has(category)
        ? (category as LoveRelationshipCategoryServer)
        : normalizeServerCategory(typeof category === 'string' ? category : undefined);
    const defaultBadge =
      safeCat === 'crush'
        ? 'Crush'
        : safeCat === 'best-friends'
        ? 'Best Friends'
        : safeCat === 'family'
        ? 'Family'
        : 'Love';
    const safeBadge =
      typeof badge === 'string' && badge.trim() ? badge.trim().slice(0, 40) : defaultBadge;
    const created: LoveRelationshipItem = {
      id: `lr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      person: safePerson,
      favorite: safeFavorite,
      badge: safeBadge,
      category: safeCat,
      noteEn:
        typeof noteEn === 'string' && noteEn.trim()
          ? noteEn.trim().slice(0, 240)
          : `${safePerson} ❤️ ${safeFavorite}`,
      noteTe:
        typeof noteTe === 'string' && noteTe.trim()
          ? noteTe.trim().slice(0, 240)
          : `${safePerson} ❤️ ${safeFavorite}`,
      accentIndex: loveRelationshipsState.entries.length % 8,
      updatedAt: new Date().toISOString(),
    };
    loveRelationshipsState.entries = [created, ...loveRelationshipsState.entries];
    saveLoveRelationshipsState();
    fastUniversalCache.clear();
    res.status(201).json({ entry: created, entries: loveRelationshipsState.entries });
  };

  const handleUpdateLoveRelationship = (req: express.Request, res: express.Response) => {
    const { id } = req.params;
    const idx = loveRelationshipsState.entries.findIndex((e) => e.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Entry not found.' });
      return;
    }
    const existing = loveRelationshipsState.entries[idx];
    const { person, favorite, badge, category, noteEn, noteTe } = req.body ?? {};
    const safePerson =
      typeof person === 'string' && person.trim() ? person.trim().slice(0, 80) : existing.person;
    const safeFavorite =
      typeof favorite === 'string' && favorite.trim()
        ? favorite.trim().slice(0, 120)
        : existing.favorite;
    const pairKey = normalizeRelationshipPair(safePerson, safeFavorite);
    const duplicate = loveRelationshipsState.entries.find(
      (e) => e.id !== id && normalizeRelationshipPair(e.person, e.favorite) === pairKey
    );
    if (duplicate) {
      res.status(409).json({ error: 'Another entry with the same pairing already exists.' });
      return;
    }
    const safeCat =
      typeof category === 'string' && ALLOWED_LR_CATEGORIES.has(category)
        ? (category as LoveRelationshipCategoryServer)
        : existing.category;
    const safeBadge =
      typeof badge === 'string' && badge.trim() ? badge.trim().slice(0, 40) : existing.badge;

    const updated: LoveRelationshipItem = {
      ...existing,
      person: safePerson,
      favorite: safeFavorite,
      badge: safeBadge,
      category: safeCat,
      noteEn:
        typeof noteEn === 'string' && noteEn.trim()
          ? noteEn.trim().slice(0, 240)
          : `${safePerson} ❤️ ${safeFavorite}`,
      noteTe:
        typeof noteTe === 'string' && noteTe.trim()
          ? noteTe.trim().slice(0, 240)
          : `${safePerson} ❤️ ${safeFavorite}`,
      updatedAt: new Date().toISOString(),
    };
    loveRelationshipsState.entries[idx] = updated;
    saveLoveRelationshipsState();
    fastUniversalCache.clear();
    res.json({ entry: updated, entries: loveRelationshipsState.entries });
  };

  const handleDeleteLoveRelationship = (req: express.Request, res: express.Response) => {
    const { id } = req.params;
    const existing = loveRelationshipsState.entries.find((e) => e.id === id);
    if (!existing) {
      res.status(404).json({ error: 'Entry not found.' });
      return;
    }
    if (existing.isDefaultSeed && !loveRelationshipsState.removedSeedIds.includes(id)) {
      loveRelationshipsState.removedSeedIds.push(id);
    }
    loveRelationshipsState.entries = loveRelationshipsState.entries.filter((e) => e.id !== id);
    saveLoveRelationshipsState();
    fastUniversalCache.clear();
    res.json({ ok: true, entries: loveRelationshipsState.entries });
  };

  const handleResetLoveRelationships = (_req: express.Request, res: express.Response) => {
    loveRelationshipsState = {
      entries: DEFAULT_LOVE_RELATIONSHIPS.map((item) => ({ ...item })),
      removedSeedIds: [],
    };
    saveLoveRelationshipsState();
    fastUniversalCache.clear();
    res.json({ entries: loveRelationshipsState.entries });
  };

  app.get('/api/love-relationships', handleListLoveRelationships);
  app.post('/api/love-relationships', handleCreateLoveRelationship);
  app.put('/api/love-relationships/:id', handleUpdateLoveRelationship);
  app.delete('/api/love-relationships/:id', handleDeleteLoveRelationship);
  app.post('/api/love-relationships/reset', handleResetLoveRelationships);

  // Legacy route aliases preserved for seamless compatibility
  app.get('/api/friends-fun', handleListLoveRelationships);
  app.post('/api/friends-fun', handleCreateLoveRelationship);
  app.put('/api/friends-fun/:id', handleUpdateLoveRelationship);
  app.delete('/api/friends-fun/:id', handleDeleteLoveRelationship);
  app.post('/api/friends-fun/reset', handleResetLoveRelationships);

  app.post('/api/india-govt/live-update', async (req, res) => {
    const topic =
      typeof req.body?.topic === 'string' && req.body.topic.trim()
        ? req.body.topic.trim().slice(0, 140)
        : 'Union & Andhra Pradesh Executive Officials';
    const isTe = req.body?.language === 'te';
    const reqLang = isTe ? 'Telugu (తెలుగు)' : 'English';
    const checkedAt = new Date().toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

    const defaultSources = [
      { title: 'National Portal of India (india.gov.in)', uri: 'https://www.india.gov.in' },
      { title: 'President of India (presidentofindia.gov.in)', uri: 'https://www.presidentofindia.gov.in' },
      { title: 'Government of Andhra Pradesh (ap.gov.in)', uri: 'https://www.ap.gov.in' },
    ];

    try {
      const ai = getAiClient();
      if (ai) {
        try {
          const searchPromise = ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: `Provide a concise, strictly factual, politically neutral verification summary on "${topic}" in India as of today (${new Date().toISOString().slice(0, 10)}), listing verified current officeholders and dates from official .gov.in portals. Respond in clear ${reqLang}. Do not invent any facts.`,
            config: {
              tools: [{ googleSearch: {} }],
            },
          });
          const response = await Promise.race([
            searchPromise,
            new Promise<never>((_, reject) =>
              setTimeout(() => reject(new Error('Search grounding timed out')), 8000)
            ),
          ]);

          const candidate = response.candidates?.[0];
          const rawChunks = candidate?.groundingMetadata?.groundingChunks ?? [];
          const sources: Array<{ title: string; uri: string }> = [];
          const seenUri = new Set<string>();
          for (const ch of rawChunks) {
            const uri = ch?.web?.uri;
            const title = ch?.web?.title;
            if (typeof uri === 'string' && uri.startsWith('http') && !seenUri.has(uri)) {
              seenUri.add(uri);
              sources.push({ title: typeof title === 'string' && title ? title : uri, uri });
            }
          }

          const summaryText = (response.text || '').trim();
          if (summaryText) {
            return res.json({
              summary: summaryText,
              checkedAt,
              sources: sources.length > 0 ? sources : defaultSources,
            });
          }
        } catch (searchErr) {
          console.warn('[india-govt/live-update] search grounding fallback:', searchErr instanceof Error ? searchErr.message : searchErr);
          try {
            const fallbackResp = await ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: `Using the verified StudyFlow India Government registry below, summarize "${topic}" concisely in ${reqLang} without inventing anything.\n\n${buildIndiaGovtKnowledgeBlock()}`,
            });
            const fallbackText = (fallbackResp.text || '').trim();
            if (fallbackText) {
              return res.json({
                summary: fallbackText,
                checkedAt,
                sources: defaultSources,
              });
            }
          } catch {
            // Fall through to deterministic verified registry snapshot below
          }
        }
      }

      const verifiedSnapshot = isTe
        ? `అధికారిక ధృవీకరించబడిన రికార్డు (Last Updated: December 10, 2026) — ${topic}: భారత రాష్ట్రపతి శ్రీమతి ద్రౌపది ముర్ము; ఉపరాష్ట్రపతి శ్రీ సి.పి. రాధాకృష్ణన్; ప్రధానమంత్రి శ్రీ నరేంద్ర మోదీ. ఆంధ్రప్రదేశ్ గవర్నర్ శ్రీ సయ్యద్ అబ్దుల్ నజీర్; ముఖ్యమంత్రి శ్రీ ఎన్. చంద్రబాబు నాయుడు; ఉప ముఖ్యమంత్రి శ్రీ కొణిదెల పవన్ కళ్యాణ్. తాజా మార్పుల కోసం క్రింది అధికారిక .gov.in పోర్టల్స్ చూడండి.`
        : `Verified Official Governance Registry (Last Updated: December 10, 2026) — ${topic}: President of India Smt. Droupadi Murmu; Vice President Shri C. P. Radhakrishnan; Prime Minister Shri Narendra Modi. Andhra Pradesh Governor Shri Syed Abdul Nazeer; Chief Minister Shri N. Chandrababu Naidu; Deputy CM Shri Konidela Pawan Kalyan. Verify live gazette notifications anytime at the official portals below.`;

      return res.json({
        summary: verifiedSnapshot,
        checkedAt,
        sources: defaultSources,
      });
    } catch (err) {
      console.error('[india-govt/live-update] error:', err);
      return res.status(500).json({
        error: formatFriendlyAiError(err, 'Unable to check live official government status.'),
      });
    }
  });

  // ============================================================
  // CENTRAL UNIVERSAL AI BRAIN ENDPOINT (ALL APP MODULES)
  // ============================================================
  app.post('/api/universal-ai', async (req, res) => {
    const startedAt = Date.now();
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const {
        prompt,
        history,
        language,
        grade,
        moduleContext,
        teacherName,
        enableWebSearch,
        audioBase64,
        audioMimeType,
        imageBase64,
        imageMimeType,
        documentName,
        documentText,
        speedMode,
      } = req.body ?? {};

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 4000) : '';
      const cleanAudio = typeof audioBase64 === 'string' ? audioBase64.trim() : '';
      const cleanImage =
        typeof imageBase64 === 'string'
          ? imageBase64.replace(/^data:[^;]+;base64,/, '').trim()
          : '';
      const cleanDoc = typeof documentText === 'string' ? documentText.trim().slice(0, 30_000) : '';
      const hasAudio = cleanAudio.length > 32 && cleanAudio.length < 14_000_000;
      const hasImage = cleanImage.length > 32 && cleanImage.length < 9_000_000;

      if (!cleanPrompt && !hasAudio && !hasImage && !cleanDoc) {
        res.status(400).json({ error: 'Please ask a question, speak into the mic, or attach an image/document.' });
        return;
      }

      const langCode = typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];
      const cleanGrade = typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 8';
      const cleanModule =
        typeof moduleContext === 'string' && moduleContext.trim()
          ? moduleContext.trim().slice(0, 80)
          : 'StudyFlow AI';
      const cleanTeacher =
        typeof teacherName === 'string' && teacherName.trim()
          ? teacherName.trim().slice(0, 40)
          : 'StudyFlow AI';

      const autoSearchPattern = /\b(today|latest|current|news|weather|score|price|factory located|where is .* factory|rto code|who is the current)\b/i;
      const shouldSearch = enableWebSearch === true || (enableWebSearch !== false && autoSearchPattern.test(cleanPrompt));

      const cacheable =
        !hasAudio &&
        !hasImage &&
        !cleanDoc &&
        (!Array.isArray(history) || history.length === 0) &&
        cleanPrompt.length >= 3 &&
        cleanPrompt.length <= 240 &&
        !TIME_SENSITIVE_PATTERN.test(cleanPrompt);
      const cacheKey = cacheable
        ? getFastCacheKey(cleanPrompt, langCode, cleanGrade, cleanModule, shouldSearch)
        : '';

      if (cacheKey) {
        const cached = readFastCache(cacheKey);
        if (cached) {
          res.json({
            transcript: cleanPrompt,
            reply: cached.reply,
            spokenScript: cached.spokenScript,
            sources: cached.sources,
            usedWebSearch: cached.usedWebSearch,
            modelTier: cached.modelTier,
            cached: true,
            elapsedMs: Date.now() - startedAt,
          });
          return;
        }
      }

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) =>
              h && typeof h.text === 'string' && h.text.trim()
                ? `${h.role === 'assistant' || h.role === 'model' ? cleanTeacher : 'User'}: ${h.text.slice(0, 420)}`
                : ''
            )
            .filter(Boolean)
            .join('\n')
        : '';

      const systemInstruction = [
        `You are ${cleanTeacher}, the Central Universal AI Brain of StudyFlow AI.`,
        buildUniversalIdentityBlock(cleanPrompt, req.body?.timezone),
        `Current App Module: ${cleanModule} | Student Level: ${cleanGrade}.`,
        `Default Language: ${targetLang}. If the user speaks or writes in another language or requests a specific language (such as Telugu, Hindi, English, Tamil), respond naturally in that language.`,
        `Answer Style: Give a direct, accurate answer first; explain complex topics simply with relatable examples; use concise bullets when helpful; never fabricate locations, factory status, or live statistics.`,
      ].join('\n\n');

      const allowedAudio = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac'];
      const safeAudioMime =
        typeof audioMimeType === 'string' && allowedAudio.includes(audioMimeType.split(';')[0].trim().toLowerCase())
          ? audioMimeType.split(';')[0].trim().toLowerCase()
          : 'audio/webm';
      const safeImgMime =
        typeof imageMimeType === 'string' && ALLOWED_MIME_TYPES.has(imageMimeType)
          ? imageMimeType
          : 'image/jpeg';

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (hasAudio) {
        parts.push({ inlineData: { mimeType: safeAudioMime, data: cleanAudio } });
      }
      if (hasImage) {
        parts.push({ inlineData: { mimeType: safeImgMime, data: cleanImage } });
      }

      const userBlock = [
        recentHistory ? `Shared Conversation History:\n${recentHistory}\n` : '',
        cleanDoc
          ? `[Attached Document: ${String(documentName || 'document.txt').slice(0, 80)}]\n${cleanDoc}\n`
          : '',
        hasAudio
          ? `The user spoke a question in the attached audio. First line of your response if audio was sent: start with "TRANSCRIPT: <exact transcription>" then a blank line, then your helpful answer.${cleanPrompt ? ` Extra note: ${cleanPrompt}` : ''}`
          : cleanPrompt || 'Analyze the attached image or document clearly and helpfully.',
      ]
        .filter(Boolean)
        .join('\n');
      parts.push({ text: userBlock });

      const routing = selectSmartModel(cleanPrompt, {
        hasImage,
        hasDoc: Boolean(cleanDoc),
        hasAudio,
        forceFast: speedMode === 'fast',
        forceAdvanced: speedMode === 'deep',
      });

      const config: {
        systemInstruction: string;
        tools?: Array<{ googleSearch: Record<string, never> }>;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = { systemInstruction };

      if (routing.model === 'gemini-4-hydrogen' && routing.thinkingLevel) {
        config.thinkingConfig = { thinkingLevel: routing.thinkingLevel };
      }
      if (shouldSearch) {
        config.tools = [{ googleSearch: {} }];
      }

      let actuallyUsedSearch = shouldSearch;
      let response;
      try {
        response = await generateContentWithFallback(ai, {
          model: routing.model,
          contents: [{ role: 'user', parts }],
          config,
        });
      } catch (groundedErr) {
        if (shouldSearch) {
          actuallyUsedSearch = false;
          const plainConfig = { systemInstruction, ...(config.thinkingConfig ? { thinkingConfig: config.thinkingConfig } : {}) };
          response = await generateContentWithFallback(ai, {
            model: routing.model,
            contents: [{ role: 'user', parts }],
            config: plainConfig,
          });
        } else {
          throw groundedErr;
        }
      }

      let rawReply = (response.text ?? '').trim();
      let transcript = cleanPrompt;
      if (hasAudio && rawReply.startsWith('TRANSCRIPT:')) {
        const splitIdx = rawReply.indexOf('\n');
        if (splitIdx !== -1) {
          transcript = rawReply.slice('TRANSCRIPT:'.length, splitIdx).trim();
          rawReply = rawReply.slice(splitIdx + 1).trim();
        }
      }

      const sourceMap = new Map<string, { title: string; uri: string }>();
      const gChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(gChunks)) {
        for (const g of gChunks) {
          const uri = g?.web?.uri;
          const title = g?.web?.title;
          if (typeof uri === 'string' && uri.startsWith('http')) {
            sourceMap.set(uri, {
              uri,
              title: typeof title === 'string' && title.trim() ? title.trim() : uri,
            });
          }
        }
      }

      const reply = rawReply || 'I could not hear or read that clearly. Please try again.';
      const spokenScript = reply
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/[#*_`>~]/g, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 1200);
      const sources = Array.from(sourceMap.values()).slice(0, 6);

      if (cacheKey && rawReply) {
        writeFastCache(cacheKey, {
          reply,
          spokenScript,
          sources,
          usedWebSearch: actuallyUsedSearch,
          modelTier: routing.tier,
        });
      }

      res.json({
        transcript,
        reply,
        spokenScript,
        sources,
        usedWebSearch: actuallyUsedSearch,
        modelTier: routing.tier,
        elapsedMs: Date.now() - startedAt,
      });
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Universal AI Brain could not respond right now.');
      console.error('Universal AI error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  // ============================================================
  // ULTRA-FAST STREAMING UNIVERSAL AI ENDPOINT (SSE)
  // ============================================================
  app.post('/api/universal-ai/stream', async (req, res) => {
    const startedAt = Date.now();
    let headersSent = false;
    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) clientClosed = true;
    });

    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }

      const {
        prompt,
        history,
        language,
        grade,
        moduleContext,
        teacherName,
        enableWebSearch,
        audioBase64,
        audioMimeType,
        imageBase64,
        imageMimeType,
        documentName,
        documentText,
        speedMode,
      } = req.body ?? {};

      const cleanPrompt = typeof prompt === 'string' ? prompt.trim().slice(0, 4000) : '';
      const cleanAudio = typeof audioBase64 === 'string' ? audioBase64.trim() : '';
      const cleanImage =
        typeof imageBase64 === 'string'
          ? imageBase64.replace(/^data:[^;]+;base64,/, '').trim()
          : '';
      const cleanDoc = typeof documentText === 'string' ? documentText.trim().slice(0, 30_000) : '';
      const hasAudio = cleanAudio.length > 32 && cleanAudio.length < 14_000_000;
      const hasImage = cleanImage.length > 32 && cleanImage.length < 9_000_000;

      if (!cleanPrompt && !hasAudio && !hasImage && !cleanDoc) {
        res.status(400).json({ error: 'Please ask a question, speak into the mic, or attach an image/document.' });
        return;
      }

      const langCode = typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];
      const cleanGrade = typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 10';
      const cleanModule =
        typeof moduleContext === 'string' && moduleContext.trim()
          ? moduleContext.trim().slice(0, 80)
          : 'StudyFlow AI';
      const cleanTeacher =
        typeof teacherName === 'string' && teacherName.trim()
          ? teacherName.trim().slice(0, 40)
          : 'StudyFlow AI';

      const autoSearchPattern = /\b(today|latest|current|news|weather|score|price|factory located|where is .* factory|rto code|who is the current)\b/i;
      const shouldSearch = enableWebSearch === true || (enableWebSearch !== false && autoSearchPattern.test(cleanPrompt));

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      headersSent = true;

      const cacheable =
        !hasAudio &&
        !hasImage &&
        !cleanDoc &&
        (!Array.isArray(history) || history.length === 0) &&
        cleanPrompt.length >= 3 &&
        cleanPrompt.length <= 240 &&
        !TIME_SENSITIVE_PATTERN.test(cleanPrompt);
      const cacheKey = cacheable
        ? getFastCacheKey(cleanPrompt, langCode, cleanGrade, cleanModule, shouldSearch)
        : '';

      if (cacheKey) {
        const cached = readFastCache(cacheKey);
        if (cached) {
          res.write(
            `data: ${JSON.stringify({ meta: true, modelTier: cached.modelTier, cached: true, usedWebSearch: cached.usedWebSearch })}\n\n`
          );
          res.write(`data: ${JSON.stringify({ text: cached.reply })}\n\n`);
          res.write(
            `data: ${JSON.stringify({
              done: true,
              sources: cached.sources,
              usedWebSearch: cached.usedWebSearch,
              modelTier: cached.modelTier,
              cached: true,
              elapsedMs: Date.now() - startedAt,
            })}\n\n`
          );
          res.end();
          return;
        }
      }

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) =>
              h && typeof h.text === 'string' && h.text.trim()
                ? `${h.role === 'assistant' || h.role === 'model' ? cleanTeacher : 'User'}: ${h.text.slice(0, 420)}`
                : ''
            )
            .filter(Boolean)
            .join('\n')
        : '';

      const systemInstruction = [
        `You are ${cleanTeacher}, the Central Universal AI Brain of StudyFlow AI.`,
        buildUniversalIdentityBlock(cleanPrompt, req.body?.timezone),
        `Current App Module: ${cleanModule} | Student Level: ${cleanGrade}.`,
        `Default Language: ${targetLang}. If the user speaks or writes in another language or requests a specific language (such as Telugu, Hindi, English, Tamil), respond naturally in that language.`,
        `Answer Style: Start answering immediately with the key point first; keep explanations clear, concise, and easy to understand; use short bullet points when helpful; never fabricate live statistics or locations.`,
      ].join('\n\n');

      const allowedAudio = ['audio/webm', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac'];
      const safeAudioMime =
        typeof audioMimeType === 'string' && allowedAudio.includes(audioMimeType.split(';')[0].trim().toLowerCase())
          ? audioMimeType.split(';')[0].trim().toLowerCase()
          : 'audio/webm';
      const safeImgMime =
        typeof imageMimeType === 'string' && ALLOWED_MIME_TYPES.has(imageMimeType)
          ? imageMimeType
          : 'image/jpeg';

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (hasAudio) {
        parts.push({ inlineData: { mimeType: safeAudioMime, data: cleanAudio } });
      }
      if (hasImage) {
        parts.push({ inlineData: { mimeType: safeImgMime, data: cleanImage } });
      }

      const userBlock = [
        recentHistory ? `Shared Conversation History:\n${recentHistory}\n` : '',
        cleanDoc
          ? `[Attached Document: ${String(documentName || 'document.txt').slice(0, 80)}]\n${cleanDoc}\n`
          : '',
        hasAudio
          ? `The user spoke a question in the attached audio. First line: "TRANSCRIPT: <exact transcription>" then a blank line, then your direct helpful answer.${cleanPrompt ? ` Extra note: ${cleanPrompt}` : ''}`
          : cleanPrompt || 'Analyze the attached image or document clearly and helpfully.',
      ]
        .filter(Boolean)
        .join('\n');
      parts.push({ text: userBlock });

      const routing = selectSmartModel(cleanPrompt, {
        hasImage,
        hasDoc: Boolean(cleanDoc),
        hasAudio,
        forceFast: speedMode === 'fast',
        forceAdvanced: speedMode === 'deep',
      });

      const streamConfig: {
        systemInstruction: string;
        tools?: Array<{ googleSearch: Record<string, never> }>;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = { systemInstruction };

      if (routing.model === 'gemini-4-hydrogen' && routing.thinkingLevel) {
        streamConfig.thinkingConfig = { thinkingLevel: routing.thinkingLevel };
      }
      if (shouldSearch) {
        streamConfig.tools = [{ googleSearch: {} }];
      }

      let activeTier: 'fast' | 'advanced' = routing.tier;
      let actuallyUsedSearch = shouldSearch;
      const sourceMap = new Map<string, { title: string; uri: string }>();
      let accumulated = '';

      res.write(
        `data: ${JSON.stringify({ meta: true, modelTier: activeTier, usedWebSearch: actuallyUsedSearch })}\n\n`
      );

      const openStream = async (modelName: 'gemini-3.5-flash-lite' | 'gemini-4-hydrogen', withSearch: boolean) => {
        const cfg: typeof streamConfig = { systemInstruction };
        if (modelName === 'gemini-4-hydrogen' && routing.thinkingLevel) {
          cfg.thinkingConfig = { thinkingLevel: routing.thinkingLevel };
        }
        if (withSearch) {
          cfg.tools = [{ googleSearch: {} }];
        }
        return await ai.models.generateContentStream({
          model: modelName,
          contents: [{ role: 'user', parts }],
          config: cfg,
        });
      };

      let streamObj;
      try {
        streamObj = await openStream(routing.model, shouldSearch);
      } catch (err) {
        if (isTransientOrFallbackableError(err)) {
          if (routing.model === 'gemini-4-hydrogen') {
            markHydrogenCooldown(err);
            activeTier = 'fast';
          } else {
            activeTier = 'advanced';
          }
          const nextModel = routing.model === 'gemini-4-hydrogen' ? 'gemini-3.5-flash-lite' : 'gemini-4-hydrogen';
          try {
            streamObj = await openStream(nextModel, shouldSearch);
          } catch {
            actuallyUsedSearch = false;
            streamObj = await openStream(nextModel, false);
          }
        } else if (shouldSearch) {
          actuallyUsedSearch = false;
          streamObj = await openStream(routing.model, false);
        } else {
          throw err;
        }
      }

      for await (const chunk of streamObj) {
        if (clientClosed) break;
        const gChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(gChunks)) {
          for (const g of gChunks) {
            const uri = g?.web?.uri;
            const title = g?.web?.title;
            if (typeof uri === 'string' && uri.startsWith('http')) {
              sourceMap.set(uri, {
                uri,
                title: typeof title === 'string' && title.trim() ? title.trim() : uri,
              });
            }
          }
        }
        const piece = chunk.text ?? '';
        if (piece) {
          accumulated += piece;
          res.write(`data: ${JSON.stringify({ text: piece })}\n\n`);
        }
      }

      if (!clientClosed) {
        const sources = Array.from(sourceMap.values()).slice(0, 6);
        const cleanReply = accumulated.trim();
        if (cacheKey && cleanReply) {
          const spokenScript = cleanReply
            .replace(/```[\s\S]*?```/g, ' ')
            .replace(/[#*_`>~]/g, '')
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 1200);
          writeFastCache(cacheKey, {
            reply: cleanReply,
            spokenScript,
            sources,
            usedWebSearch: actuallyUsedSearch,
            modelTier: activeTier,
          });
        }
        res.write(
          `data: ${JSON.stringify({
            done: true,
            sources,
            usedWebSearch: actuallyUsedSearch,
            modelTier: activeTier,
            elapsedMs: Date.now() - startedAt,
          })}\n\n`
        );
        res.end();
      }
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Universal AI stream failed.');
      console.error('Universal AI stream error:', err instanceof Error ? err.message : msg);
      if (!headersSent) {
        res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
      } else if (!clientClosed) {
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
        res.end();
      }
    }
  });

  // ── ONLINE TYPING MASTER API (Leaderboard + Live User-ID Multiplayer Rooms) ──
  interface ServerTypingScore {
    id: string;
    userId: string;
    displayName: string;
    mode: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    durationSec: number;
    wpm: number;
    cpm: number;
    accuracy: number;
    correctChars: number;
    incorrectChars: number;
    totalWords: number;
    createdAt: number;
  }

  interface ServerBattlePlayer {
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

  interface ServerBattleRoom {
    code: string;
    difficulty: 'beginner' | 'intermediate' | 'advanced';
    text: string;
    status: 'waiting' | 'racing' | 'finished';
    hostUserId: string;
    invitedUserId?: string;
    startedAt: number | null;
    createdAt: number;
    players: ServerBattlePlayer[];
  }

  const TYPING_SCORES_FILE = path.resolve(process.cwd(), 'data', 'typing-leaderboard.json');
  const typingBattleRooms = new Map<string, ServerBattleRoom>();

  function readTypingScores(): ServerTypingScore[] {
    try {
      if (fs.existsSync(TYPING_SCORES_FILE)) {
        const raw = fs.readFileSync(TYPING_SCORES_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as ServerTypingScore[];
      }
    } catch {
      // ignore read errors
    }
    return [];
  }

  function writeTypingScores(scores: ServerTypingScore[]): void {
    try {
      const dir = path.dirname(TYPING_SCORES_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(TYPING_SCORES_FILE, JSON.stringify(scores.slice(0, 500), null, 2), 'utf-8');
    } catch (err) {
      console.error('Could not persist typing leaderboard:', err);
    }
  }

  function pruneStaleTypingRooms(): void {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [code, room] of typingBattleRooms.entries()) {
      if (room.createdAt < cutoff) typingBattleRooms.delete(code);
    }
  }

  function generateTypingRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!typingBattleRooms.has(code)) return code;
    }
    return `TM${String(Date.now()).slice(-4)}`;
  }

  app.get('/api/typing/leaderboard', (req, res) => {
    const modeFilter = typeof req.query.mode === 'string' ? req.query.mode.trim() : 'all';
    const userIdFilter = typeof req.query.userId === 'string' ? req.query.userId.trim().toUpperCase() : '';
    const limitNum = Math.max(1, Math.min(100, Number(req.query.limit) || 50));

    const all = readTypingScores();
    const filtered =
      modeFilter && modeFilter !== 'all' ? all.filter((s) => s.mode === modeFilter) : all;

    filtered.sort((a, b) => b.wpm - a.wpm || b.accuracy - a.accuracy || b.createdAt - a.createdAt);

    const userHistory = userIdFilter
      ? all.filter((s) => s.userId.toUpperCase() === userIdFilter).sort((a, b) => b.createdAt - a.createdAt).slice(0, 30)
      : undefined;

    res.json({
      items: filtered.slice(0, limitNum),
      total: filtered.length,
      ...(userHistory ? { userHistory } : {}),
    });
  });

  app.post('/api/typing/score', (req, res) => {
    const body = req.body ?? {};
    const userId =
      typeof body.userId === 'string' && body.userId.trim()
        ? body.userId.trim().toUpperCase().slice(0, 24)
        : 'SF-GUEST1';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 60)
        : 'Scholar';
    const mode =
      typeof body.mode === 'string' && body.mode.trim()
        ? body.mode.trim().slice(0, 40)
        : 'speed-60s';
    const difficulty =
      body.difficulty === 'beginner' || body.difficulty === 'advanced'
        ? body.difficulty
        : 'intermediate';

    const wpm = Math.max(0, Math.min(300, Math.round(Number(body.wpm) || 0)));
    const cpm = Math.max(0, Math.min(1500, Math.round(Number(body.cpm) || 0)));
    const accuracy = Math.max(0, Math.min(100, Math.round(Number(body.accuracy) || 0)));
    const durationSec = Math.max(1, Math.min(3600, Math.round(Number(body.durationSec) || 1)));
    const correctChars = Math.max(0, Math.min(50000, Math.round(Number(body.correctChars) || 0)));
    const incorrectChars = Math.max(0, Math.min(50000, Math.round(Number(body.incorrectChars) || 0)));
    const totalWords = Math.max(0, Math.min(10000, Math.round(Number(body.totalWords) || 0)));

    const record: ServerTypingScore = {
      id: `ts_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      displayName,
      mode,
      difficulty,
      durationSec,
      wpm,
      cpm,
      accuracy,
      correctChars,
      incorrectChars,
      totalWords,
      createdAt: Date.now(),
    };

    const existing = readTypingScores();
    existing.unshift(record);
    existing.sort((a, b) => b.wpm - a.wpm || b.accuracy - a.accuracy || b.createdAt - a.createdAt);
    writeTypingScores(existing);

    res.status(201).json({ ok: true, record });
  });

  app.get('/api/typing/battle/rooms', (_req, res) => {
    pruneStaleTypingRooms();
    const rooms = Array.from(typingBattleRooms.values())
      .filter((r) => r.status === 'waiting' && r.players.length < 8)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 20)
      .map((r) => ({
        code: r.code,
        hostName: r.players.find((p) => p.isHost)?.displayName || 'Host',
        hostUserId: r.hostUserId,
        difficulty: r.difficulty,
        playerCount: r.players.length,
        invitedUserId: r.invitedUserId,
      }));
    res.json({ rooms });
  });

  app.post('/api/typing/battle/create', (req, res) => {
    pruneStaleTypingRooms();
    const body = req.body ?? {};
    const userId =
      typeof body.userId === 'string' && body.userId.trim()
        ? body.userId.trim().toUpperCase().slice(0, 24)
        : 'SF-HOST01';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 60)
        : 'Host';
    const difficulty =
      body.difficulty === 'beginner' || body.difficulty === 'advanced'
        ? body.difficulty
        : 'intermediate';
    const fallbackText =
      'Artificial intelligence helps students explore science, mathematics, languages, and geography faster than ever before.';
    const text =
      typeof body.text === 'string' && body.text.trim().length >= 20
        ? body.text.trim().slice(0, 1200)
        : fallbackText;
    const invitedUserId =
      typeof body.invitedUserId === 'string' && body.invitedUserId.trim()
        ? body.invitedUserId.trim().toUpperCase().slice(0, 24)
        : undefined;

    const code = generateTypingRoomCode();
    const room: ServerBattleRoom = {
      code,
      difficulty,
      text,
      status: 'waiting',
      hostUserId: userId,
      invitedUserId,
      startedAt: null,
      createdAt: Date.now(),
      players: [
        {
          userId,
          displayName,
          progress: 0,
          wpm: 0,
          accuracy: 100,
          mistakes: 0,
          finished: false,
          finishedAt: null,
          isHost: true,
        },
      ],
    };
    typingBattleRooms.set(code, room);
    res.status(201).json({ room });
  });

  app.post('/api/typing/battle/join', (req, res) => {
    pruneStaleTypingRooms();
    const body = req.body ?? {};
    const requestedCode =
      typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    const userId =
      typeof body.userId === 'string' && body.userId.trim()
        ? body.userId.trim().toUpperCase().slice(0, 24)
        : 'SF-PLAY01';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 60)
        : 'Player';

    let room: ServerBattleRoom | undefined;
    if (requestedCode) {
      room = typingBattleRooms.get(requestedCode);
    } else {
      room = Array.from(typingBattleRooms.values()).find(
        (r) => r.status === 'waiting' && r.players.length < 8
      );
    }

    if (!room) {
      res.status(404).json({ error: 'Battle room not found. Check the code or create a new room.' });
      return;
    }

    const existing = room.players.find((p) => p.userId === userId);
    if (!existing) {
      if (room.players.length >= 8) {
        res.status(400).json({ error: 'This battle room is full (max 8 players).' });
        return;
      }
      room.players.push({
        userId,
        displayName,
        progress: 0,
        wpm: 0,
        accuracy: 100,
        mistakes: 0,
        finished: false,
        finishedAt: null,
        isHost: false,
      });
    } else {
      existing.displayName = displayName;
    }

    res.json({ room });
  });

  app.get('/api/typing/battle/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = typingBattleRooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Battle room expired or not found.' });
      return;
    }
    res.json({ room });
  });

  app.post('/api/typing/battle/:code/start', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = typingBattleRooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Battle room not found.' });
      return;
    }
    room.status = 'racing';
    room.startedAt = Date.now() + 3000;
    for (const p of room.players) {
      p.progress = 0;
      p.wpm = 0;
      p.accuracy = 100;
      p.mistakes = 0;
      p.finished = false;
      p.finishedAt = null;
    }
    res.json({ room });
  });

  app.post('/api/typing/battle/:code/progress', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = typingBattleRooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Battle room not found.' });
      return;
    }
    const body = req.body ?? {};
    const userId =
      typeof body.userId === 'string' ? body.userId.trim().toUpperCase().slice(0, 24) : '';
    const player = room.players.find((p) => p.userId === userId);
    if (!player) {
      res.status(404).json({ error: 'Player not in room.' });
      return;
    }
    player.progress = Math.max(0, Math.min(100, Math.round(Number(body.progress) || 0)));
    player.wpm = Math.max(0, Math.min(300, Math.round(Number(body.wpm) || 0)));
    player.accuracy = Math.max(0, Math.min(100, Math.round(Number(body.accuracy) || 100)));
    player.mistakes = Math.max(0, Math.min(10000, Math.round(Number(body.mistakes) || 0)));
    if (body.finished && !player.finished) {
      player.finished = true;
      player.progress = 100;
      player.finishedAt = Date.now();
    }
    if (room.players.length > 0 && room.players.every((p) => p.finished)) {
      room.status = 'finished';
    }
    res.json({ room });
  });

  app.post('/api/ai-tutor-tool', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const {
        tool,
        topic,
        studentAnswer,
        maxMarks,
        subject,
        grade,
        syllabus,
        learningLevel,
        language,
        teacherName,
        simpler,
        imageBase64,
        imageMimeType,
        cartoonCharacterName,
        cartoonCharacterStyle,
      } = req.body ?? {};

      const cleanTool = typeof tool === 'string' ? tool.trim() : 'lesson-creator';
      const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 8000) : '';
      const cleanAnswer = typeof studentAnswer === 'string' ? studentAnswer.trim().slice(0, 4000) : '';
      const rawImg =
        typeof imageBase64 === 'string'
          ? imageBase64.replace(/^data:[^;]+;base64,/, '').trim()
          : '';
      const hasImage = rawImg.length > 32 && rawImg.length < 9_000_000;
      const safeImgMime =
        typeof imageMimeType === 'string' && ALLOWED_MIME_TYPES.has(imageMimeType)
          ? imageMimeType
          : 'image/png';

      if (!cleanTopic && !hasImage) {
        res.status(400).json({ error: 'Please enter a topic, question, or upload an image.' });
        return;
      }

      const langCode = typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];
      const cleanSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 60) : 'Science';
      const cleanGrade = typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 8';
      const cleanSyllabus = typeof syllabus === 'string' && syllabus.trim() ? syllabus.trim().slice(0, 40) : 'NCERT / CBSE';
      const cleanLevel =
        learningLevel === 'beginner' || learningLevel === 'advanced' ? learningLevel : 'intermediate';
      const cleanTeacher =
        typeof teacherName === 'string' && teacherName.trim() ? teacherName.trim().slice(0, 40) : 'Aarav';
      const safeCartoonName =
        typeof cartoonCharacterName === 'string' ? cartoonCharacterName.trim().slice(0, 60) : '';
      const safeCartoonStyle =
        typeof cartoonCharacterStyle === 'string' ? cartoonCharacterStyle.trim().slice(0, 320) : '';
      const safeMaxMarks = Math.max(2, Math.min(100, Number(maxMarks) || 10));

      const baseContext = [
        `You are ${safeCartoonName || cleanTeacher}, a world-class personal AI teacher inside StudyFlow AI.`,
        safeCartoonName
          ? `Cartoon Teaching Style (${safeCartoonName}): ${safeCartoonStyle || 'Explain step by step with warmth, vivid analogies, and crystal clarity.'}`
          : '',
        buildUniversalIdentityBlock(cleanTopic, req.body?.timezone),
        `Student Profile: ${cleanGrade} | Syllabus: ${cleanSyllabus} | Subject: ${cleanSubject} | Level: ${cleanLevel}.`,
        `Language: Write EVERY single output field clearly and naturally in ${targetLang}.`,
        simpler
          ? 'IMPORTANT: The student asked for a MUCH SIMPLER explanation. Use everyday life analogies, very short sentences, and easy words.'
          : '',
        `Also include a natural, friendly "spokenScript" (4-6 clear sentences with zero markdown symbols) ready for text-to-speech playback.`,
      ]
        .filter(Boolean)
        .join('\n');

      const toolInstructions: Record<string, string> = {
        'personal-teacher': `Deliver a personalized tutoring explanation for: "${cleanTopic}". Return sections with clear concepts, worked examples, real-life analogy, common mistakes, and 2 quick check questions.`,
        'doubt-solver': `Solve this student doubt step by step${hasImage ? ' (carefully read the attached image/whiteboard equation or diagram)' : ''}: "${cleanTopic || 'Solve the problem shown in the image.'}". Show every calculation/reasoning step, highlight common mistakes to avoid, include a simpler analogy, and give 2 similar practice questions with short hints.`,
        'homework-guide': `Act as an ethical AI Homework Assistant (guide understanding rather than just giving answers to copy) for: "${cleanTopic || 'the homework problem shown in the image'}". Break down the core concept, give progressive hints in keyPoints, walk through the guided solution steps, and provide 2 extra practice exercises.`,
        'lesson-creator': `Create a complete structured lesson plan on: "${cleanTopic}". Include learning objectives, clear lesson sections with examples, a concise summary, key glossary items, and 3 check-for-understanding questions.`,
        'chapter-reader': `Turn this textbook chapter or topic into an engaging voice-ready reading guide: "${cleanTopic}". Break it into short, easy-to-listen sections, define key terms in keyPoints, and write a rich spokenScript that reads and explains the main ideas smoothly aloud.`,
        'story-teacher': `Explain "${cleanTopic}" through a memorable, vivid, age-appropriate story with relatable characters, setting, plot twist, and explicit links back to the real academic concepts in sections and keyPoints.`,
        'memory-coach': `Create powerful memory techniques for "${cleanTopic}": catchy mnemonics, acronyms, visual peg stories, chunking tricks in sections, and a spaced-repetition review schedule (Day 1, Day 3, Day 7, Day 14, Day 30) in extraItems.`,
        'mind-map': `Convert "${cleanTopic}" into a structured hierarchical Mind Map. Populate "mindMapBranches" with 5 to 6 major branches, each containing 3 to 4 crisp sub-nodes, plus a brief overview summary.`,
        'flashcard-maker': `Generate 8 high-yield active-recall flashcards for "${cleanTopic}". Populate "flashcards" with concise "front" (question/term) and "back" (clear answer/formula/example) pairs.`,
        'question-predictor': `Predict the 6 most probable exam questions for "${cleanTopic}" (${cleanSyllabus}, ${cleanGrade}). Populate "sections" where each heading includes [High / Medium Probability & Marks] and body explains the key scoring points examiners expect.`,
        'answer-evaluator': `Evaluate the student's written answer out of ${safeMaxMarks} marks.\nQuestion/Topic: "${cleanTopic}"\nStudent's Written Answer: "${cleanAnswer || '(No written answer supplied — show the marking rubric and an ideal model answer.)'}"\nReturn numeric "score", "maxMarks" (${safeMaxMarks}), strengths in "keyPoints", missing points/corrections in "commonMistakes", and a full-marks model answer in "modelAnswer".`,
        'diagram-generator': `Design a clear labeled educational vector diagram/flowchart for "${cleanTopic}". Populate "diagramNodes" (5 to 8 nodes placed cleanly on a 0..100 x/y grid without overlapping, each with id, label, detail, x, y, color hex) and "diagramEdges" connecting node ids with short directional labels.`,
        'formula-master': `Teach and organize all key formulas/laws/rules for "${cleanTopic}". Populate "formulas" with name, expression, variables/units, and a crisp worked example for each.`,
        'revision-coach': `Build a focused 45-minute personalized revision session for "${cleanTopic}". Break it into timed blocks inside "sections" (Warmup Recall, Core Concepts, Timed Practice, Mistake Review), plus active recall prompts in "practiceQuestions".`,
      };

      const promptText = [
        baseContext,
        toolInstructions[cleanTool] || toolInstructions['personal-teacher'],
        `Return clean JSON strictly matching the responseSchema.`,
      ].join('\n\n');

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (hasImage) {
        parts.push({ inlineData: { mimeType: safeImgMime, data: rawImg } });
      }
      parts.push({ text: promptText });

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              spokenScript: { type: Type.STRING },
              simplerAnalogy: { type: Type.STRING },
              modelAnswer: { type: Type.STRING },
              score: { type: Type.NUMBER },
              maxMarks: { type: Type.NUMBER },
              sections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    heading: { type: Type.STRING },
                    body: { type: Type.STRING },
                  },
                  required: ['heading', 'body'],
                },
              },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              commonMistakes: { type: Type.ARRAY, items: { type: Type.STRING } },
              practiceQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              extraItems: { type: Type.ARRAY, items: { type: Type.STRING } },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                  },
                  required: ['front', 'back'],
                },
              },
              formulas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    expression: { type: Type.STRING },
                    variables: { type: Type.STRING },
                    example: { type: Type.STRING },
                  },
                  required: ['name', 'expression', 'variables', 'example'],
                },
              },
              mindMapBranches: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    color: { type: Type.STRING },
                    children: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                  required: ['label', 'children'],
                },
              },
              diagramNodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    detail: { type: Type.STRING },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    color: { type: Type.STRING },
                  },
                  required: ['id', 'label', 'x', 'y'],
                },
              },
              diagramEdges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    from: { type: Type.STRING },
                    to: { type: Type.STRING },
                    label: { type: Type.STRING },
                  },
                  required: ['from', 'to'],
                },
              },
            },
            required: ['title', 'summary', 'spokenScript', 'sections', 'keyPoints'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'AI Tutor returned an empty response. Please try again.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'AI Tutor'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Unable to run AI Tutor tool right now.');
      console.error('AI tutor tool error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/ai-tutor-exam', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const {
        action,
        chapter,
        subject,
        grade,
        syllabus,
        difficulty,
        language,
        mcqCount,
        shortCount,
        longCount,
        writtenSubmissions,
      } = req.body ?? {};

      const langCode = typeof language === 'string' && LANGUAGE_NAMES[language] ? language : 'en';
      const targetLang = LANGUAGE_NAMES[langCode];
      const cleanSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 60) : 'Science';
      const cleanGrade = typeof grade === 'string' && grade.trim() ? grade.trim().slice(0, 40) : 'Class 8';
      const cleanSyllabus = typeof syllabus === 'string' && syllabus.trim() ? syllabus.trim().slice(0, 40) : 'NCERT / CBSE';

      if (action === 'grade') {
        const subs = Array.isArray(writtenSubmissions) ? writtenSubmissions.slice(0, 10) : [];
        if (subs.length === 0) {
          res.json({ evaluations: [], overallFeedback: 'All objective questions graded!', weakTopics: [] });
          return;
        }
        const prompt = [
          `You are a fair, constructive ${cleanSyllabus} ${cleanGrade} ${cleanSubject} examiner writing in ${targetLang}.`,
          `Grade each student written answer strictly against its maxMarks and marking rubric.`,
          JSON.stringify(subs),
        ].join('\n\n');

        const response = await generateContentWithFallback(ai, {
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                evaluations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      awardedMarks: { type: Type.NUMBER },
                      maxMarks: { type: Type.NUMBER },
                      feedback: { type: Type.STRING },
                      missingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['id', 'awardedMarks', 'maxMarks', 'feedback'],
                  },
                },
                overallFeedback: { type: Type.STRING },
                weakTopics: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['evaluations', 'overallFeedback', 'weakTopics'],
            },
          },
        });
        res.json(parseAiJsonResponse(response.text, 'exam grader'));
        return;
      }

      const cleanChapter = typeof chapter === 'string' ? chapter.trim().slice(0, 200) : '';
      if (!cleanChapter) {
        res.status(400).json({ error: 'Please enter a chapter or topic for the exam.' });
        return;
      }
      const nMcq = Math.max(2, Math.min(10, Number(mcqCount) || 5));
      const nShort = Math.max(0, Math.min(5, Number(shortCount) || 2));
      const nLong = Math.max(0, Math.min(3, Number(longCount) || 1));
      const cleanDiff = difficulty === 'easy' || difficulty === 'hard' ? difficulty : 'medium';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Generate a realistic ${cleanDiff}-difficulty mock examination paper in ${targetLang}.`,
          `Grade: ${cleanGrade} | Syllabus: ${cleanSyllabus} | Subject: ${cleanSubject} | Chapter: "${cleanChapter}".`,
          `Include exactly ${nMcq} MCQs (1 mark each, 4 options, 0-based correctIndex, clear explanation), ${nShort} Short-Answer questions (3 marks each with rubric & modelAnswer), and ${nLong} Long-Answer questions (5 marks each with rubric & modelAnswer).`,
          `Also provide a 5-step chapter revisionPlan.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              examTitle: { type: Type.STRING },
              durationMinutes: { type: Type.NUMBER },
              mcqs: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.NUMBER },
                    explanation: { type: Type.STRING },
                    topicTag: { type: Type.STRING },
                  },
                  required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
              shortQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    marks: { type: Type.NUMBER },
                    rubric: { type: Type.STRING },
                    modelAnswer: { type: Type.STRING },
                  },
                  required: ['id', 'question', 'marks', 'rubric', 'modelAnswer'],
                },
              },
              longQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    question: { type: Type.STRING },
                    marks: { type: Type.NUMBER },
                    rubric: { type: Type.STRING },
                    modelAnswer: { type: Type.STRING },
                  },
                  required: ['id', 'question', 'marks', 'rubric', 'modelAnswer'],
                },
              },
              revisionPlan: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['examTitle', 'durationMinutes', 'mcqs', 'shortQuestions', 'longQuestions', 'revisionPlan'],
          },
        },
      });

      res.json(parseAiJsonResponse(response.text, 'mock exam generator'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Could not generate or grade mock exam.');
      console.error('AI tutor exam error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/ai-mistake-detector', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { subject, question, studentAnswer, studentSteps, language } = req.body ?? {};
      const cleanQuestion =
        typeof question === 'string' && question.trim() ? question.trim().slice(0, 600) : '';
      const cleanAnswer =
        typeof studentAnswer === 'string' && studentAnswer.trim()
          ? studentAnswer.trim().slice(0, 600)
          : '';
      if (!cleanQuestion || !cleanAnswer) {
        res.status(400).json({ error: 'Please provide both the problem question and your answer.' });
        return;
      }
      const cleanSubject =
        typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 80) : 'Science & Math';
      const cleanSteps =
        typeof studentSteps === 'string' ? studentSteps.trim().slice(0, 1200) : '';
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `You are an encouraging AI Mistake Detection Tutor teaching in ${targetLang}.`,
          `- Subject: ${cleanSubject}`,
          `- Problem: ${cleanQuestion}`,
          `- Student Answer: ${cleanAnswer}`,
          cleanSteps ? `- Student Working Steps: ${cleanSteps}` : '',
          `Carefully check the student's logic. Pinpoint any conceptual or arithmetic mistake gently, give step-by-step analysis, show the exact corrected solution, provide an encouraging hint, and generate 2 similar practice problems with answers.`,
        ]
          .filter(Boolean)
          .join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isCorrect: { type: Type.BOOLEAN },
              scoreOutOf10: { type: Type.INTEGER },
              detectedMisconception: { type: Type.STRING },
              stepByStepAnalysis: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctedSolution: { type: Type.STRING },
              encouragementTip: { type: Type.STRING },
              similarPracticeProblems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    problem: { type: Type.STRING },
                    answer: { type: Type.STRING },
                  },
                  required: ['problem', 'answer'],
                },
              },
            },
            required: [
              'isCorrect',
              'scoreOutOf10',
              'detectedMisconception',
              'stepByStepAnalysis',
              'correctedSolution',
              'encouragementTip',
              'similarPracticeProblems',
            ],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from AI Mistake Detector.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'AI Mistake Detector'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to analyze answer.');
      console.error('AI Mistake Detector error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/universal-experiment-guide', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
        return;
      }
      const { experimentTitle, branch, variables, language } = req.body ?? {};
      const cleanTitle =
        typeof experimentTitle === 'string' && experimentTitle.trim()
          ? experimentTitle.trim().slice(0, 140)
          : 'Pendulum & Gravity Lab';
      const cleanBranch =
        typeof branch === 'string' && branch.trim() ? branch.trim().slice(0, 60) : 'Physics';
      const cleanVars =
        typeof variables === 'string' ? variables.trim().slice(0, 300) : 'Standard laboratory settings';
      const targetLang = LANGUAGE_NAMES[typeof language === 'string' ? language : 'en'] || 'English';

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: [
          `Provide an accurate virtual laboratory teacher briefing in ${targetLang} for:`,
          `- Experiment: ${cleanTitle} (${cleanBranch})`,
          `- Current Parameter Settings: ${cleanVars}`,
          `Include a clear summary, scientific hypothesis, 4-step virtual procedure, expected observations, 3 viva questions with brief answers, and safety/accuracy tips.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              hypothesis: { type: Type.STRING },
              stepByStepProcedure: { type: Type.ARRAY, items: { type: Type.STRING } },
              expectedObservations: { type: Type.STRING },
              vivaQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    q: { type: Type.STRING },
                    a: { type: Type.STRING },
                  },
                  required: ['q', 'a'],
                },
              },
              safetyAndAccuracyTips: { type: Type.STRING },
            },
            required: [
              'summary',
              'hypothesis',
              'stepByStepProcedure',
              'expectedObservations',
              'vivaQuestions',
              'safetyAndAccuracyTips',
            ],
          },
        },
      });
      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response from Experiment Guide.' });
        return;
      }
      res.json(parseAiJsonResponse(rawText, 'Experiment Guide'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Failed to generate experiment briefing.');
      console.error('Experiment guide error:', err instanceof Error ? err.message : msg);
      res.status(isQuotaOrRateLimitError(err) ? 429 : 500).json({ error: msg });
    }
  });

  // --- Post-Session Learning Summary API for Live AI ---
  app.post('/api/live-ai/summary', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      }
      const { transcript = [], grade = 'Class 10', subject = 'General Studies', lessonTopic = '', teacherMode = 'english' } = req.body || {};
      if (!Array.isArray(transcript) || transcript.length === 0) {
        return res.status(400).json({ error: 'Transcript is empty.' });
      }
      const compactLines = transcript
        .slice(-40)
        .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'Student' : 'Teacher'}: ${String(m.text || '').slice(0, 400)}`)
        .join('\n');

      const langNote =
        teacherMode === 'telugu'
          ? 'Write the summary, keyPoints, cues, and practiceQuestions in clear, natural Telugu (తెలుగు) with helpful English key terms in parentheses where appropriate.'
          : 'Write in clear, student-friendly English.';

      const prompt = `Summarize this live tutoring session for a ${String(grade)} student studying ${String(subject)}${lessonTopic ? ` (${String(lessonTopic)})` : ''}.
${langNote}

Transcript:
${compactLines}`;

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              cues: { type: Type.STRING },
              nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
              practiceQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    hint: { type: Type.STRING },
                    answer: { type: Type.STRING },
                  },
                  required: ['question', 'hint', 'answer'],
                },
              },
            },
            required: ['title', 'summary', 'keyPoints', 'cues', 'nextSteps', 'practiceQuestions'],
          },
        },
      });
      const parsed = parseAiJsonResponse(response.text, 'Live AI session summary');
      return res.json(parsed);
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Unable to generate session summary.');
      const status = isQuotaOrRateLimitError(err) ? 429 : 500;
      return res.status(status).json({ error: msg });
    }
  });

  // --- Ultimate AI Flashcards Generator (Topic / Notes / PDF / Textbook Image) ---
  app.post('/api/flashcards/generate', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      }
      const {
        subject = 'Science',
        chapter = '',
        topic = '',
        grade = 'Class 10',
        difficulty = 'mixed',
        count = 8,
        language = 'en',
        sourceText = '',
        fileBase64 = '',
        fileMimeType = '',
      } = req.body || {};

      const safeCount = Math.max(3, Math.min(20, Number(count) || 8));
      const safeSubject = String(subject || 'General').trim().slice(0, 80);
      const safeChapter = String(chapter || '').trim().slice(0, 120);
      const safeTopic = String(topic || '').trim().slice(0, 180);
      const safeGrade = String(grade || 'Class 10').trim().slice(0, 50);
      const safeDiff =
        difficulty === 'easy' || difficulty === 'medium' || difficulty === 'hard'
          ? difficulty
          : 'mixed';
      const safeLang =
        language === 'te' || language === 'bilingual' ? language : 'en';
      const cleanSourceText = String(sourceText || '').trim().slice(0, 18000);
      const cleanFileB64 = typeof fileBase64 === 'string' ? fileBase64.trim() : '';
      const safeFileMime = typeof fileMimeType === 'string' ? fileMimeType.trim() : '';

      if (!safeTopic && !safeChapter && !cleanSourceText && !cleanFileB64) {
        return res.status(400).json({
          error: 'Please enter a topic/chapter, paste notes, or upload a PDF/image file.',
        });
      }

      const langDirective =
        safeLang === 'te'
          ? 'Write ALL questions (front), answers (back), hints, examples, deckTitle, and description strictly in crystal-clear, natural Unicode Telugu (తెలుగు). Include key English scientific/math terms in parentheses where helpful.'
          : safeLang === 'bilingual'
          ? 'Write every flashcard clearly in English AND include its simple natural Unicode Telugu (తెలుగు) translation right below it on both front and back.'
          : 'Write in crisp, student-friendly English suitable for school exams.';

      const diffDirective =
        safeDiff === 'mixed'
          ? 'Include a balanced mix of "easy", "medium", and "hard" difficulty flashcards.'
          : `Set all flashcards to "${safeDiff}" difficulty level appropriate for ${safeGrade}.`;

      const promptText = `You are an expert StudyFlow AI school teacher creating high-retention flashcards.
Generate EXACTLY ${safeCount} accurate, exam-focused flashcards.

Parameters:
- Subject: ${safeSubject}
- Grade / Level: ${safeGrade}
- Chapter: ${safeChapter || 'General'}
- Topic / Focus: ${safeTopic || safeChapter || 'Attached study material'}
- Difficulty: ${diffDirective}
- Language: ${langDirective}

Rules:
- Each "front" must be a sharp, clear question, formula prompt, or concept cue.
- Each "back" must be a concise, accurate, complete answer (1–3 sentences or exact formula/step).
- Each "hint" must give a helpful memory clue WITHOUT giving away the full answer.
- Each "example" must give a concrete worked example, real-world use, or mnemonic.
- Never include filler or duplicate questions.
${cleanSourceText ? `\nSTUDY MATERIAL PROVIDED BY STUDENT:\n"""\n${cleanSourceText}\n"""` : ''}`;

      const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
      if (cleanFileB64) {
        const allowedMime =
          safeFileMime === 'application/pdf' ||
          safeFileMime === 'image/png' ||
          safeFileMime === 'image/jpeg' ||
          safeFileMime === 'image/webp';
        if (!allowedMime) {
          return res.status(400).json({
            error: 'Supported file uploads are PDF, PNG, JPEG, WEBP, or plain text files.',
          });
        }
        // ~12MB base64 safety cap
        if (cleanFileB64.length > 16_000_000) {
          return res.status(400).json({
            error: 'Uploaded file is too large. Please keep PDFs/images under 10 MB.',
          });
        }
        parts.push({ inlineData: { mimeType: safeFileMime, data: cleanFileB64 } });
      }
      parts.push({ text: promptText });

      const flashcardSchema = {
        type: Type.OBJECT,
        properties: {
          deckTitle: { type: Type.STRING },
          chapter: { type: Type.STRING },
          description: { type: Type.STRING },
          cards: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                front: { type: Type.STRING },
                back: { type: Type.STRING },
                hint: { type: Type.STRING },
                example: { type: Type.STRING },
                difficulty: { type: Type.STRING, description: 'Must be easy, medium, or hard' },
              },
              required: ['front', 'back', 'hint', 'example', 'difficulty'],
            },
          },
        },
        required: ['deckTitle', 'chapter', 'description', 'cards'],
      };

      const useHydrogen = Boolean(cleanFileB64) || safeCount >= 12 || safeDiff === 'hard';
      const resp = await generateContentWithFallback(ai, {
        model: useHydrogen ? 'gemini-4-hydrogen' : 'gemini-3.5-flash-lite',
        contents: { parts },
        config: {
          ...(useHydrogen ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
          responseMimeType: 'application/json',
          responseSchema: flashcardSchema,
        },
      });
      const rawJson = (resp.text ?? '').trim();

      const parsed = parseAiJsonResponse<{
        deckTitle?: string;
        chapter?: string;
        description?: string;
        cards?: Array<{
          front?: string;
          back?: string;
          hint?: string;
          example?: string;
          difficulty?: string;
        }>;
      }>(rawJson, 'flashcard generator');

      const sanitizedCards = (Array.isArray(parsed.cards) ? parsed.cards : [])
        .map((c) => {
          const d = String(c.difficulty || '').toLowerCase();
          const normDiff: 'easy' | 'medium' | 'hard' =
            d === 'easy' || d === 'hard' ? d : 'medium';
          return {
            front: String(c.front || '').trim(),
            back: String(c.back || '').trim(),
            hint: String(c.hint || '').trim(),
            example: String(c.example || '').trim(),
            difficulty: safeDiff === 'mixed' ? normDiff : safeDiff,
          };
        })
        .filter((c) => c.front && c.back);

      if (sanitizedCards.length === 0) {
        return res.status(502).json({ error: 'AI returned no flashcards. Please try a clearer topic.' });
      }

      return res.json({
        deckTitle:
          String(parsed.deckTitle || '').trim() ||
          `${safeSubject}: ${safeTopic || safeChapter || 'AI Study Deck'}`,
        chapter: String(parsed.chapter || safeChapter || '').trim(),
        description:
          String(parsed.description || '').trim() ||
          `${sanitizedCards.length} AI-generated ${safeGrade} flashcards for ${safeSubject}.`,
        subject: safeSubject,
        language: safeLang,
        cards: sanitizedCards,
      });
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Unable to generate flashcards.');
      const status = isQuotaOrRateLimitError(err) ? 429 : 500;
      return res.status(status).json({ error: msg });
    }
  });

  // --- AI Tutor Deep Explanation for any Flashcard ---
  app.post('/api/flashcards/explain', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      }
      const {
        front = '',
        back = '',
        subject = 'General',
        grade = 'Class 10',
        language = 'en',
        followUpQuestion = '',
      } = req.body || {};

      const qText = String(front || '').trim().slice(0, 600);
      const aText = String(back || '').trim().slice(0, 1200);
      if (!qText || !aText) {
        return res.status(400).json({ error: 'Flashcard question and answer are required.' });
      }

      const langNote =
        language === 'te'
          ? 'Explain strictly in simple, friendly, natural Unicode Telugu (తెలుగు) with helpful English key terms in parentheses.'
          : language === 'bilingual'
          ? 'Provide clear English explanation AND populate teluguSummary with a simple natural Unicode Telugu (తెలుగు) explanation.'
          : 'Explain in simple, friendly English for a school student, and also include a short 1-sentence teluguSummary in Unicode Telugu.';

      const prompt = `You are a warm, crystal-clear StudyFlow AI Tutor helping a ${String(grade)} student understand this ${String(subject)} flashcard.
${langNote}

Question: ${qText}
Answer: ${aText}
${followUpQuestion ? `Student follow-up doubt: ${String(followUpQuestion).slice(0, 300)}` : ''}`;

      const resp = await generateContentWithFallback(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              simpleExplanation: { type: Type.STRING },
              stepByStep: { type: Type.ARRAY, items: { type: Type.STRING } },
              memoryTrick: { type: Type.STRING },
              realWorldExample: { type: Type.STRING },
              teluguSummary: { type: Type.STRING },
            },
            required: [
              'simpleExplanation',
              'stepByStep',
              'memoryTrick',
              'realWorldExample',
              'teluguSummary',
            ],
          },
        },
      });
      return res.json(parseAiJsonResponse(resp.text, 'flashcard explainer'));
    } catch (err) {
      const msg = formatFriendlyAiError(err, 'Unable to explain flashcard.');
      const status = isQuotaOrRateLimitError(err) ? 429 : 500;
      return res.status(status).json({ error: msg });
    }
  });

  // --- Flashcard Competition & XP Leaderboard ---
  interface FlashcardLeaderboardEntry {
    id: string;
    name: string;
    grade: string;
    xp: number;
    bestBlitzScore: number;
    streak: number;
    masteredCount: number;
    updatedAt: number;
  }
  const flashcardLeaderboard = new Map<string, FlashcardLeaderboardEntry>();

  app.get('/api/flashcards/leaderboard', (_req, res) => {
    const entries = Array.from(flashcardLeaderboard.values())
      .sort((a, b) => b.xp - a.xp || b.bestBlitzScore - a.bestBlitzScore)
      .slice(0, 50);
    return res.json({ entries });
  });

  app.post('/api/flashcards/leaderboard', (req, res) => {
    const rawId = String(req.body?.id || '').trim().slice(0, 64);
    const rawName = String(req.body?.name || '').trim().slice(0, 48);
    if (!rawId || !rawName) {
      return res.status(400).json({ error: 'Student id and name are required.' });
    }
    const prev = flashcardLeaderboard.get(rawId);
    const entry: FlashcardLeaderboardEntry = {
      id: rawId,
      name: rawName,
      grade: String(req.body?.grade || 'Class 10').trim().slice(0, 32),
      xp: Math.max(prev?.xp ?? 0, Math.min(1_000_000, Math.max(0, Number(req.body?.xp) || 0))),
      bestBlitzScore: Math.max(
        prev?.bestBlitzScore ?? 0,
        Math.min(100_000, Math.max(0, Number(req.body?.bestBlitzScore) || 0))
      ),
      streak: Math.max(0, Math.min(3650, Number(req.body?.streak) || 0)),
      masteredCount: Math.max(0, Math.min(100_000, Number(req.body?.masteredCount) || 0)),
      updatedAt: Date.now(),
    };
    flashcardLeaderboard.set(rawId, entry);
    if (flashcardLeaderboard.size > 200) {
      const oldestKey = flashcardLeaderboard.keys().next().value;
      if (oldestKey) flashcardLeaderboard.delete(oldestKey);
    }
    const entries = Array.from(flashcardLeaderboard.values())
      .sort((a, b) => b.xp - a.xp || b.bestBlitzScore - a.bestBlitzScore)
      .slice(0, 50);
    return res.json({ entries });
  });

  // --- AI Avatar Teacher & Interactive Whiteboard Tutor Endpoints ---
  const AVATAR_DIAGRAM_IDS = new Set([
    'none',
    'circuit',
    'triangle-pythagoras',
    'wave',
    'ray-optics',
    'projectile',
    'plant-cell',
    'animal-cell',
    'heart',
    'photosynthesis',
    'atom-bohr',
    'water-cycle',
    'coordinate-graph',
    'chemical-reaction',
    'timeline',
  ]);
  const AVATAR_EXPRESSIONS = new Set(['friendly', 'explaining', 'excited', 'thinking', 'pointing']);

  app.post('/api/avatar-tutor/lesson', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: 'AI service is not configured.' });
      }
      const subject = String(req.body?.subject || 'Physics').trim().slice(0, 60);
      const topic = String(req.body?.topic || '').trim().slice(0, 300);
      const grade = String(req.body?.grade || 'Class 10').trim().slice(0, 40);
      const rawLang = String(req.body?.language || 'en').toLowerCase();
      const language: 'en' | 'te' | 'bilingual' =
        rawLang === 'te' ? 'te' : rawLang === 'bilingual' ? 'bilingual' : 'en';
      const teacherName = String(req.body?.teacherName || 'AI Teacher').trim().slice(0, 60);
      const cartoonCharacterName = String(req.body?.cartoonCharacterName || '').trim().slice(0, 60);
      const cartoonCharacterStyle = String(req.body?.cartoonCharacterStyle || '').trim().slice(0, 320);
      const mode = String(req.body?.mode || 'teach').toLowerCase();
      const rawImage = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl.trim() : '';

      if (!topic && !rawImage) {
        return res.status(400).json({ error: 'Please enter a lesson topic or upload a question image.' });
      }

      let inlineImagePart: { inlineData: { data: string; mimeType: string } } | null = null;
      if (rawImage) {
        const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(rawImage);
        if (!match) {
          return res.status(400).json({ error: 'Only PNG, JPEG, or WEBP images are supported.' });
        }
        const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
        const base64Data = match[2].replace(/\s+/g, '');
        if (base64Data.length > 8_500_000) {
          return res.status(413).json({ error: 'Uploaded image is too large (max ~6 MB).' });
        }
        inlineImagePart = { inlineData: { data: base64Data, mimeType } };
      }

      const langInstruction =
        language === 'te'
          ? 'Write ALL narration, titles, highlights, explanations, questions, and flashcards in natural, crystal-clear standard Telugu script (తెలుగు). Keep mathematical formulas/chemical symbols standard (e.g., V = I × R, H₂O) with Telugu explanations.'
          : language === 'bilingual'
          ? 'Write clear English with natural Telugu explanations (తెలుగులో కూడా సులభంగా వివరించండి) inside narration and key terms so Indian students understand effortlessly.'
          : 'Write ALL narration, titles, board text, practice questions, and flashcards in clear, simple, natural classroom English.';

      const modeInstruction =
        mode === 'revision'
          ? 'Design a fast, high-yield exam revision lesson (4 crisp steps focusing on key formulas, common mistakes, memory tricks, and exam tips).'
          : mode === 'doubt' || inlineImagePart
          ? 'Solve the student question / uploaded textbook problem step by step (4-5 clear steps). First read/state what is given, then write the formula/concept, show every calculation line on the whiteboard, and state the final boxed answer.'
          : 'Design an engaging, structured classroom lesson (5 progressive steps: Hook & Concept, Core Formula/Structure, Visual Diagram & Working, Solved Example, Quick Summary & Real-Life Link).';

      const cartoonPersonaNote = cartoonCharacterName
        ? `\nActive Cartoon Lesson Guide: "${cartoonCharacterName}". ${cartoonCharacterStyle || 'Adopt their friendly, encouraging, vivid storytelling style in every spoken narration while keeping concepts accurate.'}`
        : '';

      const prompt = `You are ${cartoonCharacterName ? `${cartoonCharacterName} (with ${teacherName})` : teacherName}, an expert, encouraging AI Avatar Classroom Teacher for StudyFlow AI teaching ${grade} students.${cartoonPersonaNote}
Subject: ${subject}
Topic / Student Request: ${topic || 'Read and solve the question shown in the attached image step by step.'}
${modeInstruction}
${langInstruction}

Choose the BEST matching diagram ID for any visual step from ONLY this exact list:
none, circuit, triangle-pythagoras, wave, ray-optics, projectile, plant-cell, animal-cell, heart, photosynthesis, atom-bohr, water-cycle, coordinate-graph, chemical-reaction, timeline

Return STRICT valid JSON (no markdown fences) matching this schema:
{
  "lessonTitle": "string",
  "subject": "${subject}",
  "summary": "2-sentence overview of what the student will master",
  "language": "${language}",
  "steps": [
    {
      "stepNumber": 1,
      "title": "Short step heading (max 8 words)",
      "narration": "Warm, clear spoken script the 3D avatar teacher will read aloud (2-4 natural sentences, easy to pronounce, no markdown symbols)",
      "expression": "friendly | explaining | excited | thinking | pointing",
      "highlightText": "1 key takeaway sentence to highlight on the whiteboard while speaking",
      "boardItems": [
        { "kind": "heading | formula | calculation | equation | bullet | highlight | note", "text": "Concise line written on the digital whiteboard" }
      ],
      "diagram": "one of the allowed diagram IDs above",
      "diagramLabels": ["optional short custom labels, max 5"],
      "graphEquation": "optional if diagram is coordinate-graph, e.g. x^2 - 2*x - 3 or sin(x)",
      "chemicalEquation": {
        "reactants": "optional e.g. 2H2 + O2",
        "products": "optional e.g. 2H2O",
        "condition": "optional e.g. Heat / Spark"
      }
    }
  ],
  "practiceQuestions": [
    {
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "string"
    }
  ],
  "flashcards": [
    {
      "front": "string",
      "back": "string",
      "hint": "string",
      "example": "string",
      "difficulty": "easy | medium | hard"
    }
  ],
  "teluguKeyTerms": [
    { "term": "English term", "telugu": "తెలుగు పదం", "meaning": "Short simple meaning" }
  ]
}

Rules:
- Provide 4 to 5 steps. Each step must have 3 to 5 concise boardItems.
- Include at least 1 relevant non-"none" diagram when teaching Math, Physics, Chemistry, Biology, or Geography/History.
- Provide exactly 3 practiceQuestions (each with 4 options) and 4 flashcards.
- Provide 3 to 4 teluguKeyTerms.`;

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'AI service is not configured.' });
      }
      const parts: Array<{ text: string } | { inlineData: { data: string; mimeType: string } }> = [];
      if (inlineImagePart) parts.push(inlineImagePart);
      parts.push({ text: prompt });

      const useStrongModel = Boolean(inlineImagePart) || mode === 'teach';
      const primaryModel = useStrongModel ? 'gemini-4-hydrogen' : 'gemini-3.5-flash-lite';

      const result = await generateContentWithFallback(ai, {
        model: primaryModel,
        contents: [{ role: 'user', parts }],
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
          ...(primaryModel === 'gemini-4-hydrogen'
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      const responseText = result.text || '';
      const parsed = parseAiJsonResponse<Record<string, unknown>>(responseText, 'Avatar Whiteboard Lesson');

      const rawSteps = Array.isArray(parsed?.steps) ? parsed.steps : [];
      const steps = rawSteps.slice(0, 7).map((s: Record<string, unknown>, idx: number) => {
        const expr = String(s?.expression || 'explaining').toLowerCase();
        const diag = String(s?.diagram || 'none').toLowerCase();
        const items = Array.isArray(s?.boardItems)
          ? s.boardItems
              .slice(0, 8)
              .map((b: Record<string, unknown>) => ({
                kind: ['heading', 'formula', 'calculation', 'equation', 'bullet', 'highlight', 'note'].includes(
                  String(b?.kind || '')
                )
                  ? String(b.kind)
                  : 'bullet',
                text: String(b?.text || '').trim().slice(0, 220),
              }))
              .filter((b: { text: string }) => b.text.length > 0)
          : [];
        const chem = s?.chemicalEquation as Record<string, unknown> | undefined;
        return {
          stepNumber: idx + 1,
          title: String(s?.title || `Step ${idx + 1}`).trim().slice(0, 100),
          narration: String(s?.narration || '').trim().slice(0, 900),
          expression: AVATAR_EXPRESSIONS.has(expr) ? expr : 'explaining',
          highlightText: String(s?.highlightText || '').trim().slice(0, 200),
          boardItems: items,
          diagram: AVATAR_DIAGRAM_IDS.has(diag) ? diag : 'none',
          diagramLabels: Array.isArray(s?.diagramLabels)
            ? s.diagramLabels.slice(0, 6).map((l: unknown) => String(l || '').trim().slice(0, 40)).filter(Boolean)
            : [],
          graphEquation: typeof s?.graphEquation === 'string' ? s.graphEquation.trim().slice(0, 80) : undefined,
          chemicalEquation:
            chem && (chem.reactants || chem.products)
              ? {
                  reactants: String(chem.reactants || '').trim().slice(0, 100),
                  products: String(chem.products || '').trim().slice(0, 100),
                  condition: chem.condition ? String(chem.condition).trim().slice(0, 60) : undefined,
                }
              : undefined,
        };
      });

      const practiceQuestions = (Array.isArray(parsed?.practiceQuestions) ? parsed.practiceQuestions : [])
        .slice(0, 5)
        .map((q: Record<string, unknown>) => {
          const opts = Array.isArray(q?.options)
            ? q.options.slice(0, 4).map((o: unknown) => String(o || '').trim().slice(0, 140))
            : [];
          return {
            question: String(q?.question || '').trim().slice(0, 260),
            options: opts.length === 4 ? opts : [...opts, 'Option A', 'Option B', 'Option C', 'Option D'].slice(0, 4),
            correctIndex: Math.min(3, Math.max(0, Number(q?.correctIndex) || 0)),
            explanation: String(q?.explanation || '').trim().slice(0, 320),
          };
        })
        .filter((q: { question: string }) => q.question.length > 0);

      const flashcards = (Array.isArray(parsed?.flashcards) ? parsed.flashcards : [])
        .slice(0, 6)
        .map((c: Record<string, unknown>) => {
          const diff = String(c?.difficulty || 'medium').toLowerCase();
          return {
            front: String(c?.front || '').trim().slice(0, 220),
            back: String(c?.back || '').trim().slice(0, 360),
            hint: String(c?.hint || '').trim().slice(0, 140),
            example: String(c?.example || '').trim().slice(0, 200),
            difficulty: diff === 'easy' || diff === 'hard' ? diff : 'medium',
          };
        })
        .filter((c: { front: string; back: string }) => c.front && c.back);

      const teluguKeyTerms = (Array.isArray(parsed?.teluguKeyTerms) ? parsed.teluguKeyTerms : [])
        .slice(0, 6)
        .map((kt: Record<string, unknown>) => ({
          term: String(kt?.term || '').trim().slice(0, 60),
          telugu: String(kt?.telugu || '').trim().slice(0, 80),
          meaning: String(kt?.meaning || '').trim().slice(0, 140),
        }))
        .filter((kt: { term: string; telugu: string }) => kt.term && kt.telugu);

      return res.json({
        lessonTitle: String(parsed?.lessonTitle || topic || `${subject} Lesson`).trim().slice(0, 120),
        subject,
        summary: String(parsed?.summary || '').trim().slice(0, 400),
        language,
        steps,
        practiceQuestions,
        flashcards,
        teluguKeyTerms,
      });
    } catch (error: unknown) {
      const msg = formatFriendlyAiError(error, 'Could not generate the whiteboard lesson. Please try again.');
      console.error('[avatar-tutor/lesson] error:', error instanceof Error ? error.message : msg);
      return res.status(isQuotaOrRateLimitError(error) ? 429 : 500).json({ error: msg });
    }
  });

  app.post('/api/avatar-tutor/ask', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(503).json({ error: 'AI service is not configured.' });
      }
      const subject = String(req.body?.subject || 'General').trim().slice(0, 60);
      const topic = String(req.body?.topic || '').trim().slice(0, 160);
      const question = String(req.body?.question || '').trim().slice(0, 500);
      const grade = String(req.body?.grade || 'Class 10').trim().slice(0, 40);
      const rawLang = String(req.body?.language || 'en').toLowerCase();
      const language: 'en' | 'te' | 'bilingual' =
        rawLang === 'te' ? 'te' : rawLang === 'bilingual' ? 'bilingual' : 'en';
      const teacherName = String(req.body?.teacherName || 'AI Teacher').trim().slice(0, 60);
      const cartoonCharacterName = String(req.body?.cartoonCharacterName || '').trim().slice(0, 60);
      const cartoonCharacterStyle = String(req.body?.cartoonCharacterStyle || '').trim().slice(0, 320);
      const currentStepTitle = String(req.body?.currentStepTitle || '').trim().slice(0, 120);

      if (!question) {
        return res.status(400).json({ error: 'Please ask a question.' });
      }

      const langNote =
        language === 'te'
          ? 'Reply in warm, natural, crystal-clear standard Telugu script (తెలుగు).'
          : language === 'bilingual'
          ? 'Reply in simple English with helpful Telugu explanation (తెలుగులో కూడా).'
          : 'Reply in warm, clear, simple classroom English.';

      const cartoonAskNote = cartoonCharacterName
        ? `\nCartoon Explainer Style (${cartoonCharacterName}): ${cartoonCharacterStyle || 'Be playful, clear, and super encouraging.'}`
        : '';

      const prompt = `You are ${cartoonCharacterName ? `${cartoonCharacterName} (with ${teacherName})` : teacherName}, an interactive AI Avatar Teacher currently teaching ${grade} ${subject}${topic ? ` (${topic})` : ''}${currentStepTitle ? `, step: "${currentStepTitle}"` : ''}.${cartoonAskNote}
A student interrupted politely to ask: "${question}"
${langNote}

Return STRICT JSON (no markdown fences):
{
  "spokenAnswer": "Clear, encouraging spoken explanation (2-4 sentences, no markdown symbols, easy for text-to-speech)",
  "expression": "friendly | explaining | excited | thinking | pointing",
  "boardNote": {
    "title": "Short whiteboard note title (max 7 words)",
    "highlightText": "1 crisp key takeaway line",
    "lines": ["Concise formula, calculation step, or bullet point (2 to 4 items)"],
    "diagram": "none | circuit | triangle-pythagoras | wave | ray-optics | projectile | plant-cell | animal-cell | heart | photosynthesis | atom-bohr | water-cycle | coordinate-graph | chemical-reaction | timeline"
  },
  "suggestedFollowUp": "1 short follow-up question the student might like to ask next"
}`;

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({ error: 'AI service is not configured.' });
      }
      const result = await generateContentWithFallback(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.45,
        },
      });
      const parsed = parseAiJsonResponse<{
        spokenAnswer?: string;
        expression?: string;
        boardNote?: {
          title?: string;
          highlightText?: string;
          lines?: unknown[];
          diagram?: string;
        };
        suggestedFollowUp?: string;
      }>(result.text, 'Avatar Teacher Doubt Response');
      const expr = String(parsed?.expression || 'explaining').toLowerCase();
      const diag = String(parsed?.boardNote?.diagram || 'none').toLowerCase();
      return res.json({
        spokenAnswer: String(parsed?.spokenAnswer || 'Great question! Let us break that down clearly.').trim().slice(0, 900),
        expression: AVATAR_EXPRESSIONS.has(expr) ? expr : 'explaining',
        boardNote: {
          title: String(parsed?.boardNote?.title || 'Quick Clarification').trim().slice(0, 90),
          highlightText: String(parsed?.boardNote?.highlightText || '').trim().slice(0, 180),
          lines: Array.isArray(parsed?.boardNote?.lines)
            ? parsed.boardNote.lines.slice(0, 5).map((l: unknown) => String(l || '').trim().slice(0, 180)).filter(Boolean)
            : [],
          diagram: AVATAR_DIAGRAM_IDS.has(diag) ? diag : 'none',
        },
        suggestedFollowUp: String(parsed?.suggestedFollowUp || '').trim().slice(0, 140),
      });
    } catch (error) {
      const msg = formatFriendlyAiError(error, 'Could not reach the AI teacher right now. Please try again.');
      console.error('[avatar-tutor/ask] error:', error instanceof Error ? error.message : msg);
      return res.status(isQuotaOrRateLimitError(error) ? 429 : 500).json({ error: msg });
    }
  });

  // --- Server-Side Password-Protected Admin Dashboard Routes ---

  app.get('/api/admin/status', (_req, res) => {
    const hasEnv = Boolean((process.env.ADMIN_DASHBOARD_PASSWORD || '').trim());
    const source = hasEnv ? 'env' : claimedAdminHash ? 'claimed' : 'unset';
    res.json({ configured: source !== 'unset', source });
  });

  app.post('/api/admin/setup', (req, res) => {
    const hasEnv = Boolean((process.env.ADMIN_DASHBOARD_PASSWORD || '').trim());
    if (hasEnv || claimedAdminHash) {
      return res.status(409).json({
        error: 'Admin password is already configured. Please enter it to unlock.',
      });
    }
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
    }
    const salt = crypto.randomBytes(16);
    const derived = crypto.scryptSync(rawPassword, salt, 64);
    claimedAdminHash = { saltHex: salt.toString('hex'), keyHex: derived.toString('hex') };
    savePersistedAdminHash(claimedAdminHash);
    const { token, expiresAtMs } = issueAdminToken();
    return res.json({ unlocked: true, token, expiresAtMs, source: 'claimed' });
  });

  app.post('/api/admin/unlock', (req, res) => {
    const rateKey = getClientRateKey(req);
    if (isAdminRateLimited(rateKey)) {
      return res.status(429).json({
        error: 'Too many incorrect password attempts. Please wait 5 minutes before trying again.',
      });
    }
    const hasEnv = Boolean((process.env.ADMIN_DASHBOARD_PASSWORD || '').trim());
    if (!hasEnv && !claimedAdminHash) {
      return res.status(409).json({
        error: 'Admin password has not been set yet. Create it using the setup form.',
        needsSetup: true,
      });
    }
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!rawPassword || rawPassword.length > 128) {
      return res.status(400).json({ error: 'Please enter the admin password.' });
    }
    if (!verifyAdminPassword(rawPassword)) {
      recordAdminFailedAttempt(rateKey);
      return res.status(401).json({ error: 'Incorrect admin password.' });
    }
    clearAdminFailedAttempts(rateKey);
    const { token, expiresAtMs } = issueAdminToken();
    return res.json({ unlocked: true, token, expiresAtMs });
  });

  app.post('/api/admin/change-password', (req, res) => {
    const token = extractBearerToken(req);
    if (!verifyAdminToken(token)) {
      return res.status(401).json({ error: 'Admin session expired. Unlock again in Settings.' });
    }
    if ((process.env.ADMIN_DASHBOARD_PASSWORD || '').trim()) {
      return res.status(409).json({
        error: 'Admin password is managed by ADMIN_DASHBOARD_PASSWORD in Settings → Secrets.',
      });
    }
    const nextPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (nextPassword.length < 6 || nextPassword.length > 128) {
      return res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
    }
    const salt = crypto.randomBytes(16);
    const derived = crypto.scryptSync(nextPassword, salt, 64);
    claimedAdminHash = { saltHex: salt.toString('hex'), keyHex: derived.toString('hex') };
    savePersistedAdminHash(claimedAdminHash);
    return res.json({ updated: true });
  });

  app.get('/api/admin/verify', (req, res) => {
    const token = extractBearerToken(req);
    if (!verifyAdminToken(token)) {
      return res.status(401).json({ unlocked: false });
    }
    return res.json({ unlocked: true });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      revokedAdminTokens.add(token);
      if (revokedAdminTokens.size > 500) {
        const first = revokedAdminTokens.values().next().value;
        if (first) revokedAdminTokens.delete(first);
      }
    }
    return res.json({ unlocked: false });
  });

  app.get('/api/admin/primary-profile', (req, res) => {
    if (!verifyAdminToken(extractBearerToken(req))) {
      return res.status(401).json({
        error: 'Admin unlock in Studio Settings is required to view primary profile data.',
      });
    }
    return res.json({ profile: adminPrimaryProfileCache });
  });

  app.put('/api/admin/primary-profile', (req, res) => {
    if (!verifyAdminToken(extractBearerToken(req))) {
      return res.status(401).json({
        error: 'Admin session expired. Please unlock Admin Dashboard in Settings.',
      });
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const adminName = sanitizeProfileField(body.adminName, 120, '');
    if (!adminName) {
      return res.status(400).json({ error: 'Please enter your name to save primary admin data.' });
    }
    const contactEmail = sanitizeProfileField(body.contactEmail, 160, '');
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address or leave email blank.' });
    }
    const nextProfile: AdminPrimaryProfile = {
      initialized: true,
      adminName,
      roleTitle: sanitizeProfileField(body.roleTitle, 120, 'Admin & Owner') || 'Admin & Owner',
      contactEmail,
      institution: sanitizeProfileField(body.institution, 180, ''),
      appTitle: sanitizeProfileField(body.appTitle, 100, 'StudyFlow AI') || 'StudyFlow AI',
      creatorsTeam: sanitizeProfileField(body.creatorsTeam, 500, ''),
      guidingTeachers: sanitizeProfileField(body.guidingTeachers, 500, ''),
      allData: sanitizeProfileField(body.allData, 8000, ''),
      updatedAt: new Date().toISOString(),
    };
    adminPrimaryProfileCache = nextProfile;
    saveAdminPrimaryProfile(nextProfile);
    syncPrimaryProfileToKnowledgeBase(nextProfile);
    return res.json({
      profile: adminPrimaryProfileCache,
      items: knowledgeBaseCache,
    });
  });

  // AI Business Pitch & Tag Generator (Interactions API + Gemini Helium)
  const ALLOWED_PITCH_LANGS: Record<string, string> = {
    en: 'English',
    te: 'Telugu (తెలుగు)',
    hi: 'Hindi (हिन्दी)',
  };

  function cleanPitchField(value: unknown, maxLen: number): string {
    return typeof value === 'string'
      ? value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim().slice(0, maxLen)
      : '';
  }

  function buildPitchContextText(body: Record<string, unknown>): {
    contextText: string;
    hasIdea: boolean;
    langName: string;
    langCode: 'en' | 'te' | 'hi';
  } {
    const rawLang = typeof body.language === 'string' ? body.language.toLowerCase() : 'en';
    const langCode: 'en' | 'te' | 'hi' = rawLang === 'te' ? 'te' : rawLang === 'hi' ? 'hi' : 'en';
    const langName = ALLOWED_PITCH_LANGS[langCode];

    const businessName = cleanPitchField(body.businessName, 140);
    const appName = cleanPitchField(body.appName, 140);
    const businessIdea = cleanPitchField(body.businessIdea, 1800);
    const description = cleanPitchField(body.description, 2200);
    const targetCustomers = cleanPitchField(body.targetCustomers, 400);
    const category = cleanPitchField(body.category, 140);
    const mainProblem = cleanPitchField(body.mainProblem, 900);
    const uniqueFeatures = cleanPitchField(body.uniqueFeatures, 1200);

    const hasIdea = Boolean(businessIdea || description || businessName || appName);
    const lines = [
      businessName ? `Business Name: ${businessName}` : '',
      appName ? `Application / Product Name: ${appName}` : '',
      category ? `Business Category: ${category}` : '',
      businessIdea ? `Core Idea: ${businessIdea}` : '',
      description ? `Product / Service Description: ${description}` : '',
      targetCustomers ? `Target Customers: ${targetCustomers}` : '',
      mainProblem ? `Main Problem Solved: ${mainProblem}` : '',
      uniqueFeatures ? `Unique Features & Benefits: ${uniqueFeatures}` : '',
    ].filter(Boolean);

    return {
      contextText: lines.join('\n'),
      hasIdea,
      langName,
      langCode,
    };
  }

  function deduplicateTagsList(rawLists: Array<unknown>, minCount = 10, maxCount = 30): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const list of rawLists) {
      if (!Array.isArray(list)) continue;
      for (const raw of list) {
        if (typeof raw !== 'string') continue;
        const cleaned = raw.replace(/\s+/g, ' ').trim();
        if (!cleaned) continue;
        const key = cleaned.replace(/^#+/, '').toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(cleaned);
        if (out.length >= maxCount) return out;
      }
    }
    return out.length >= minCount ? out : out;
  }

  function normalizeTagStrings(arr: unknown, prefixHash: boolean): string[] {
    if (!Array.isArray(arr)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const entry of arr) {
      if (typeof entry !== 'string') continue;
      let val = entry.trim().replace(/^,+|,+$/g, '');
      if (!val) continue;
      if (prefixHash) {
        const bare = val.replace(/^#+/, '').replace(/[^\p{L}\p{N}_]+/gu, '');
        if (!bare) continue;
        val = `#${bare}`;
      }
      const key = val.replace(/^#+/, '').toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(val);
    }
    return result.slice(0, 12);
  }

  function handleGeminiRouteError(err: unknown, res: express.Response, fallbackLabel: string) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[business-pitch] ${fallbackLabel}:`, msg);
    const status = /RESOURCE_EXHAUSTED|429/i.test(msg)
      ? 429
      : /API_KEY_INVALID|PERMISSION_DENIED|403/i.test(msg)
      ? 403
      : 500;
    const friendly =
      status === 429
        ? 'Gemini API rate limit reached. Please wait a moment and try again.'
        : status === 403
        ? 'Gemini API key permission denied or invalid. Check your key in Settings > Secrets.'
        : `Unable to generate ${fallbackLabel}. Please try again.`;
    return res.status(status).json({ error: friendly, detail: msg });
  }

  app.post('/api/business-pitch/generate', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add it in Settings > Secrets.',
      });
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const { contextText, hasIdea, langName, langCode } = buildPitchContextText(body);
    if (!hasIdea) {
      return res.status(400).json({
        error: 'Please enter at least a business idea, product name, or short description.',
      });
    }

    const pitchSchema = {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Crisp headline title for this business pitch.' },
        professionalPitch: { type: 'string', description: 'Complete polished business pitch (2-3 paragraphs).' },
        elevatorPitch: { type: 'string', description: 'Punchy 30-second elevator pitch (2-4 sentences).' },
        detailedDescription: { type: 'string', description: 'Detailed product or business description.' },
        businessIntroduction: { type: 'string', description: 'Confident introduction opening statement.' },
        problemStatement: { type: 'string', description: 'Clear pain point and market problem.' },
        proposedSolution: { type: 'string', description: 'How this product or business solves the problem.' },
        uniqueSellingProposition: { type: 'string', description: 'Distinctive USP differentiating it from alternatives.' },
        targetAudience: { type: 'string', description: 'Primary and secondary target customer segments.' },
        mainFeatures: {
          type: 'array',
          items: { type: 'string' },
          description: '5 to 7 concise key features.',
        },
        benefitsAndAdvantages: {
          type: 'array',
          items: { type: 'string' },
          description: '4 to 6 concrete benefits and competitive advantages.',
        },
        futureDevelopment: { type: 'string', description: 'Future roadmap, scaling, and growth opportunities.' },
        closingStatement: { type: 'string', description: 'Strong persuasive call-to-action closing statement.' },
      },
      required: [
        'title',
        'professionalPitch',
        'elevatorPitch',
        'detailedDescription',
        'businessIntroduction',
        'problemStatement',
        'proposedSolution',
        'uniqueSellingProposition',
        'targetAudience',
        'mainFeatures',
        'benefitsAndAdvantages',
        'futureDevelopment',
        'closingStatement',
      ],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          `You are a senior startup pitch strategist and business advisor. Generate an original, investor-grade, tailored business pitch strictly grounded in the user's input. Write ALL text in ${langName}. Do not invent unrelated industries or generic filler.`,
        input: `Create a complete business pitch deck narrative for this business/application:\n\n${contextText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: pitchSchema,
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        return res.status(502).json({ error: 'Gemini returned an empty response. Please retry.' });
      }
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      return res.json({
        language: langCode,
        pitch: {
          title: cleanPitchField(parsed.title, 200),
          professionalPitch: cleanPitchField(parsed.professionalPitch, 3500),
          elevatorPitch: cleanPitchField(parsed.elevatorPitch, 1200),
          detailedDescription: cleanPitchField(parsed.detailedDescription, 3000),
          businessIntroduction: cleanPitchField(parsed.businessIntroduction, 1600),
          problemStatement: cleanPitchField(parsed.problemStatement, 1600),
          proposedSolution: cleanPitchField(parsed.proposedSolution, 1600),
          uniqueSellingProposition: cleanPitchField(parsed.uniqueSellingProposition, 1200),
          targetAudience: cleanPitchField(parsed.targetAudience, 1200),
          mainFeatures: Array.isArray(parsed.mainFeatures)
            ? parsed.mainFeatures.map((x) => cleanPitchField(x, 300)).filter(Boolean).slice(0, 10)
            : [],
          benefitsAndAdvantages: Array.isArray(parsed.benefitsAndAdvantages)
            ? parsed.benefitsAndAdvantages
                .map((x) => cleanPitchField(x, 300))
                .filter(Boolean)
                .slice(0, 10)
            : [],
          futureDevelopment: cleanPitchField(parsed.futureDevelopment, 1600),
          closingStatement: cleanPitchField(parsed.closingStatement, 1000),
        },
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      return handleGeminiRouteError(err, res, 'business pitch');
    }
  });

  app.post('/api/business-pitch/tags', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add it in Settings > Secrets.',
      });
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const { contextText, hasIdea, langName, langCode } = buildPitchContextText(body);
    if (!hasIdea) {
      return res.status(400).json({
        error: 'Please enter a business or app idea before generating pitch tags.',
      });
    }

    const tagsSchema = {
      type: 'object',
      properties: {
        businessTags: { type: 'array', items: { type: 'string' }, description: '3-4 hashtags for the business identity.' },
        industryKeywords: { type: 'array', items: { type: 'string' }, description: '3-4 concise industry keywords.' },
        startupTags: { type: 'array', items: { type: 'string' }, description: '3-4 startup/innovation hashtags.' },
        productTags: { type: 'array', items: { type: 'string' }, description: '3-4 product/feature hashtags.' },
        trendingHashtags: { type: 'array', items: { type: 'string' }, description: '3-4 relevant trending hashtags.' },
        marketingKeywords: { type: 'array', items: { type: 'string' }, description: '3-4 marketing search keywords.' },
        socialHashtags: { type: 'array', items: { type: 'string' }, description: '3-4 LinkedIn/Instagram/X hashtags.' },
        seoKeywords: { type: 'array', items: { type: 'string' }, description: '3-4 high-intent SEO search phrases.' },
        categoryTags: { type: 'array', items: { type: 'string' }, description: '2-3 business category hashtags.' },
        innovationTags: { type: 'array', items: { type: 'string' }, description: '2-3 tech & innovation hashtags.' },
      },
      required: [
        'businessTags',
        'industryKeywords',
        'startupTags',
        'productTags',
        'trendingHashtags',
        'marketingKeywords',
        'socialHashtags',
        'seoKeywords',
        'categoryTags',
        'innovationTags',
      ],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          `You are a startup branding, SEO, and growth strategist. Generate strictly relevant, non-duplicate tags and keywords tailored ONLY to the entered business/app idea. Write values in ${langName} (for hashtag arrays, format CamelCase hashtags without spaces; when writing Telugu or Hindi, keep brand/tech hashtags readable or natural in that script as appropriate). Avoid generic unrelated tags.`,
        input: `Generate categorized pitch tags, hashtags, marketing keywords, and SEO keywords (aiming for 18 to 30 unique tags total across categories) for:\n\n${contextText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: tagsSchema,
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        return res.status(502).json({ error: 'Gemini returned an empty tags response. Please retry.' });
      }
      const parsed = JSON.parse(rawText) as Record<string, unknown>;

      const categories = {
        businessTags: normalizeTagStrings(parsed.businessTags, true),
        industryKeywords: normalizeTagStrings(parsed.industryKeywords, false),
        startupTags: normalizeTagStrings(parsed.startupTags, true),
        productTags: normalizeTagStrings(parsed.productTags, true),
        trendingHashtags: normalizeTagStrings(parsed.trendingHashtags, true),
        marketingKeywords: normalizeTagStrings(parsed.marketingKeywords, false),
        socialHashtags: normalizeTagStrings(parsed.socialHashtags, true),
        seoKeywords: normalizeTagStrings(parsed.seoKeywords, false),
        categoryTags: normalizeTagStrings(parsed.categoryTags, true),
        innovationTags: normalizeTagStrings(parsed.innovationTags, true),
      };

      const allTags = deduplicateTagsList(
        [
          categories.businessTags,
          categories.startupTags,
          categories.productTags,
          categories.trendingHashtags,
          categories.socialHashtags,
          categories.categoryTags,
          categories.innovationTags,
          categories.industryKeywords,
          categories.marketingKeywords,
          categories.seoKeywords,
        ],
        10,
        30
      );

      return res.json({
        language: langCode,
        categories,
        allTags,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      return handleGeminiRouteError(err, res, 'pitch tags');
    }
  });

  const BUSINESS_TOOL_INSTRUCTIONS: Record<string, { label: string; guide: string }> = {
    'business-names': {
      label: 'Business Name Generator',
      guide:
        'Generate 10 distinctive, brandable, memorable business/app names with a brief rationale for each (availability check recommended).',
    },
    'startup-ideas': {
      label: 'Startup Idea Generator',
      guide:
        'Generate 6 high-potential startup ideas or spin-off product opportunities related to the user domain, each with target user and revenue angle.',
    },
    slogans: {
      label: 'Business Slogan Generator',
      guide:
        'Generate 10 punchy, persuasive marketing slogans covering emotional, bold, concise, and benefit-driven styles.',
    },
    taglines: {
      label: 'Brand Tagline Generator',
      guide:
        'Generate 8 crisp 3-to-7 word brand taglines suitable for websites, app stores, and pitch deck covers.',
    },
    'logo-prompt': {
      label: 'Logo Prompt Generator',
      guide:
        'Generate 4 detailed visual logo design prompts specifying icon metaphor, geometry, color palette, typography, and mood (ready for image generators or designers).',
    },
    presentation: {
      label: 'Business Presentation Content',
      guide:
        'Create a crisp 10-slide presentation outline (Title, Problem, Solution, Market, Product, Business Model, Traction/Plan, Competition, Roadmap, Closing Ask) with concise bullet copy per slide.',
    },
    'investor-pitch': {
      label: 'Investor Pitch Generator',
      guide:
        'Create a structured investor pitch covering Hook, Problem, Solution, Market Size Approach, Monetization, GTM Strategy, Competitive Moat, Milestones, and Funding Ask.',
    },
    proposal: {
      label: 'Business Proposal Generator',
      guide:
        'Write a professional business proposal with Executive Summary, Scope of Work, Deliverables, Implementation Phases, Value Proposition, and Next Steps.',
    },
    'product-description': {
      label: 'Product Description Generator',
      guide:
        'Produce landing-page, app store, short social bio, and feature-benefit product descriptions tailored to the target audience.',
    },
    'marketing-content': {
      label: 'Marketing Content Generator',
      guide:
        'Generate launch campaign copy including LinkedIn announcement, Instagram/X post, WhatsApp/Email promo message, and ad headline variations.',
    },
  };

  app.post('/api/business-pitch/tool', async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add it in Settings > Secrets.',
      });
    }
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
      string,
      unknown
    >;
    const toolKey = typeof body.tool === 'string' ? body.tool.trim() : '';
    const toolMeta = BUSINESS_TOOL_INSTRUCTIONS[toolKey];
    if (!toolMeta) {
      return res.status(400).json({ error: 'Unknown business tool selected.' });
    }
    const { contextText, hasIdea, langName, langCode } = buildPitchContextText(body);
    if (!hasIdea) {
      return res.status(400).json({
        error: 'Please enter a business or app idea first so the tool can tailor the output.',
      });
    }

    const toolSchema = {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title for the generated business tool output.' },
        items: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              heading: { type: 'string', description: 'Item, slide, or section heading.' },
              content: { type: 'string', description: 'Detailed actionable content.' },
            },
            required: ['heading', 'content'],
          },
        },
        summaryNote: { type: 'string', description: 'Short closing tip or recommendation.' },
      },
      required: ['title', 'items', 'summaryNote'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          `You are a startup consultant and brand strategist. Execute "${toolMeta.label}" cleanly in ${langName}. ${toolMeta.guide} Keep every item concrete, original, and directly tied to the user's business idea.`,
        input: `Business / App Context:\n\n${contextText}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: toolSchema,
        },
      });

      const rawText = interaction.output_text?.trim() || '';
      if (!rawText) {
        return res.status(502).json({ error: 'Gemini returned an empty response. Please retry.' });
      }
      const parsed = JSON.parse(rawText) as {
        title?: string;
        items?: Array<{ heading?: string; content?: string }>;
        summaryNote?: string;
      };
      const items = Array.isArray(parsed.items)
        ? parsed.items
            .map((item) => ({
              heading: cleanPitchField(item?.heading, 180),
              content: cleanPitchField(item?.content, 1600),
            }))
            .filter((item) => item.heading || item.content)
            .slice(0, 14)
        : [];
      return res.json({
        tool: toolKey,
        language: langCode,
        title: cleanPitchField(parsed.title, 200) || toolMeta.label,
        items,
        summaryNote: cleanPitchField(parsed.summaryNote, 600),
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      return handleGeminiRouteError(err, res, toolMeta.label.toLowerCase());
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'StudyFlow AI',
      timestamp: new Date().toISOString(),
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const httpServer = http.createServer(app);

  // --- Server-Authoritative Multiplayer Friend Quiz, Study Board & WebRTC Voice Relay ---
  interface RoomQuizQuestion {
    topic: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }

  interface BoardStroke {
    color: string;
    width: number;
    points: Array<{ x: number; y: number }>;
  }

  interface RoomPlayer {
    clientId: string;
    studyId: string;
    displayName: string;
    score: number;
    correctCount: number;
    togetherBonusPoints: number;
    micOn: boolean;
    ws: WebSocket;
  }

  interface StudyRoom {
    code: string;
    hostClientId: string;
    subject: string;
    tierId: string;
    language: string;
    status: 'lobby' | 'playing' | 'finished';
    players: Map<string, RoomPlayer>;
    questions: RoomQuizQuestion[];
    currentIndex: number;
    answeredThisRound: Set<string>;
    boardStrokes: BoardStroke[];
    createdAt: number;
  }

  const rooms = new Map<string, StudyRoom>();
  const socketMembership = new Map<WebSocket, { roomCode: string; clientId: string }>();

  function makeRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return rooms.has(code) ? makeRoomCode() : code;
  }

  function sanitizeText(val: unknown, fallback: string, maxLen: number): string {
    return typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : fallback;
  }

  function sendJson(ws: WebSocket, payload: unknown) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function serializeRoom(room: StudyRoom) {
    const currentQ = room.questions[room.currentIndex];
    return {
      code: room.code,
      hostClientId: room.hostClientId,
      subject: room.subject,
      tierId: room.tierId,
      language: room.language,
      status: room.status,
      currentIndex: room.currentIndex,
      totalQuestions: room.questions.length,
      answeredClientIds: Array.from(room.answeredThisRound),
      players: Array.from(room.players.values()).map((p) => ({
        clientId: p.clientId,
        studyId: p.studyId,
        displayName: p.displayName,
        score: p.score,
        correctCount: p.correctCount,
        togetherBonusPoints: p.togetherBonusPoints,
        micOn: p.micOn,
      })),
      currentQuestion: currentQ
        ? {
            topic: currentQ.topic,
            question: currentQ.question,
            options: currentQ.options,
          }
        : null,
      boardStrokes: room.boardStrokes,
    };
  }

  function broadcastRoom(room: StudyRoom, extra?: unknown) {
    const snapshot = { type: 'room:state', room: serializeRoom(room) };
    for (const player of room.players.values()) {
      sendJson(player.ws, snapshot);
      if (extra) sendJson(player.ws, extra);
    }
  }

  function buildFallbackRoomQuestions(subject: string, lang: string): RoomQuizQuestion[] {
    if (lang === 'te') {
      return [
        {
          topic: subject,
          question: `${subject} లో ప్రాథమిక సూత్రాలను సమర్థవంతంగా అభ్యసించేందుకు ఉత్తమ పద్ధతి ఏది?`,
          options: [
            'భావనను అర్థం చేసుకుని ఉదాహరణలు సాధన చేయడం',
            'అర్థం చేసుకోకుండా కంఠస్థం చేయడం',
            'సందేహాలను వదిలివేయడం',
            'కేవలం చివరి రోజు మాత్రమే చదవడం',
          ],
          correctIndex: 0,
          explanation: 'భావనలను అర్థం చేసుకుని సమస్యలు సాధన చేయడం వలన దీర్ఘకాలిక జ్ఞాపకశక్తి పెరుగుతుంది.',
        },
        {
          topic: 'Science',
          question: 'కిరణజన్య సంయోగక్రియ (Photosynthesis) ప్రధానంగా మొక్కలోని ఏ భాగంలో జరుగుతుంది?',
          options: ['వేర్లు', 'హరితరేణువులు (Chloroplasts)', 'కాండం', 'పువ్వు'],
          correctIndex: 1,
          explanation: 'ఆకులలోని హరితరేణువులలో ఉండే క్లోరోఫిల్ సూర్యరశ్మిని ఉపయోగించి ఆహారాన్ని తయారు చేస్తుంది.',
        },
        {
          topic: 'Mathematics',
          question: 'ఒక త్రిభుజం యొక్క మూడు అంతర కోణాల మొత్తం ఎంత?',
          options: ['90°', '180°', '270°', '360°'],
          correctIndex: 1,
          explanation: 'ఏ త్రిభుజంలోనైనా మూడు కోణాల మొత్తం ఎల్లప్పుడూ 180 డిగ్రీలకు సమానం.',
        },
        {
          topic: 'Physics',
          question: 'విద్యుత్ ప్రవాహం (Electric Current) యొక్క SI ప్రమాణం ఏమిటి?',
          options: ['వోల్ట్', 'ఆంపియర్', 'ఓం', 'వాట్'],
          correctIndex: 1,
          explanation: 'విద్యుత్ ప్రవాహాన్ని ఆంపియర్ (A) లలో కొలుస్తారు.',
        },
        {
          topic: 'General Knowledge',
          question: 'భారత రాజ్యాంగ పితామహుడిగా ఎవరిని పిలుస్తారు?',
          options: ['మహాత్మా గాంధీ', 'డా. బి.ఆర్. అంబేద్కర్', 'జవహర్ లాల్ నెహ్రూ', 'సర్దార్ పటేల్'],
          correctIndex: 1,
          explanation: 'డా. భీమ్ రావ్ అంబేద్కర్ రాజ్యాంగ ముసాయిదా కమిటీ అధ్యక్షులు.',
        },
      ];
    }

    return [
      {
        topic: subject,
        question: `Which study strategy produces the highest long-term retention for ${subject}?`,
        options: [
          'Active recall & spaced-repetition problem solving',
          'Passive re-reading without self-testing',
          'Skipping worked examples',
          'Cramming right before the exam',
        ],
        correctIndex: 0,
        explanation: 'Active recall paired with spaced repetition strengthens memory pathways far better than passive reading.',
      },
      {
        topic: 'Science · NCERT/SCERT',
        question: 'Which cell organelle is primarily responsible for ATP energy production in eukaryotes?',
        options: ['Ribosome', 'Mitochondria', 'Golgi apparatus', 'Lysosome'],
        correctIndex: 1,
        explanation: 'Mitochondria carry out aerobic cellular respiration to generate ATP.',
      },
      {
        topic: 'Mathematics',
        question: 'In a right-angled triangle, if the legs are 6 cm and 8 cm, what is the hypotenuse?',
        options: ['10 cm', '12 cm', '14 cm', '9 cm'],
        correctIndex: 0,
        explanation: 'By Pythagoras theorem: sqrt(6² + 8²) = sqrt(36 + 64) = sqrt(100) = 10 cm.',
      },
      {
        topic: 'Physics',
        question: 'According to Ohm’s Law, at constant temperature V equals:',
        options: ['I / R', 'I × R', 'R / I', 'I² × R'],
        correctIndex: 1,
        explanation: 'Ohm’s Law states V = I × R (Voltage = Current × Resistance).',
      },
      {
        topic: 'Indian Polity & History',
        question: 'Which Article of the Indian Constitution guarantees the Right to Constitutional Remedies?',
        options: ['Article 14', 'Article 19', 'Article 21', 'Article 32'],
        correctIndex: 3,
        explanation: 'Article 32 empowers citizens to move the Supreme Court to enforce Fundamental Rights.',
      },
    ];
  }

  async function generateMultiplayerQuestions(
    tierId: string,
    subject: string,
    lang: string
  ): Promise<RoomQuizQuestion[]> {
    const ai = getAiClient();
    if (!ai) {
      return buildFallbackRoomQuestions(subject, lang);
    }
    try {
      const langName = LANGUAGE_NAMES[lang] || 'English';
      const tierLabel = ALLOWED_TIERS[tierId] || 'School & Competitive Curriculum';
      const prompt = [
        `Generate 5 exciting, clear multiple-choice multiplayer quiz questions for friends studying together:`,
        `- Curriculum: ${tierLabel}`,
        `- Subject: ${subject}`,
        `- Output Language: Write every question, 4 options, and explanation strictly in ${langName}.`,
        `Keep questions concise for fast competitive rounds, each with 4 distinct options and valid correctIndex (0-3).`,
      ].join('\n');

      const response = await generateContentWithFallback(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    topic: { type: Type.STRING },
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                  required: ['topic', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });
      const parsed = parseAiJsonResponse<{ questions?: RoomQuizQuestion[] }>(
        response.text,
        'Multiplayer Quiz Generator'
      );
      if (Array.isArray(parsed?.questions) && parsed.questions.length >= 3) {
        return parsed.questions.slice(0, 5).map((q: RoomQuizQuestion) => ({
          topic: sanitizeText(q.topic, subject, 60),
          question: sanitizeText(q.question, 'Study Question', 260),
          options: Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : ['A', 'B', 'C', 'D'],
          correctIndex: Math.max(0, Math.min(3, Number(q.correctIndex) || 0)),
          explanation: sanitizeText(q.explanation, '', 260),
        }));
      }
    } catch (err) {
      console.warn('Multiplayer AI question fallback used:', err instanceof Error ? err.message : err);
    }
    return buildFallbackRoomQuestions(subject, lang);
  }

  function removeSocketFromRoom(ws: WebSocket) {
    const mem = socketMembership.get(ws);
    if (!mem) return;
    socketMembership.delete(ws);

    const room = rooms.get(mem.roomCode);
    if (!room) return;
    room.players.delete(mem.clientId);
    room.answeredThisRound.delete(mem.clientId);

    if (room.players.size === 0) {
      rooms.delete(room.code);
      return;
    }

    if (room.hostClientId === mem.clientId) {
      const nextHost = room.players.values().next().value;
      if (nextHost) room.hostClientId = nextHost.clientId;
    }

    broadcastRoom(room, { type: 'rtc:peer-left', clientId: mem.clientId });
  }

  const wss = new WebSocketServer({ noServer: true });
  const collabWss = new WebSocketServer({ noServer: true });
  const liveAiWss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const parsedUrl = new URL(
        request.url || '/',
        `http://${request.headers.host || 'localhost'}`
      );
      if (parsedUrl.pathname === '/ws/study-rooms') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      } else if (parsedUrl.pathname === '/ws/collab') {
        collabWss.handleUpgrade(request, socket, head, (ws) => {
          collabWss.emit('connection', ws, request);
        });
      } else if (parsedUrl.pathname === '/ws/live-ai') {
        liveAiWss.handleUpgrade(request, socket, head, (ws) => {
          liveAiWss.emit('connection', ws, request);
        });
      } else {
        socket.destroy();
      }
    } catch {
      socket.destroy();
    }
  });

  // --- Real-Time StudyFlow Live AI WebSocket Bridge (gemini-4-live) ---
  const LIVE_ALLOWED_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);
  const LIVE_NAV_TABS = [
    'overview',
    'live-ai',
    'study-flow-ai',
    'syllabus',
    'papers',
    'flashcards',
    'notes',
    'scanner',
    'exams',
    'typing-master',
    'chess-arena',
    'brain-power',
    'avatar-classroom',
    'universe',
    'knowledge-world',
    'world-explorer',
    'schedule',
    'collab',
    'friends',
    'love-relationships',
    'india-govt',
    'board',
    'yoga',
    'resume',
    'portals',
    'video-studio',
    'multiplayer-lobby',
    'security-privacy',
    'media-permissions',
  ];

  const LIVE_APP_TOOLS: FunctionDeclaration[] = [
    {
      name: 'navigate_app_tab',
      description:
        'Navigate the user to a specific section of StudyFlow AI when they ask to open a class, game, notes, papers, quiz, dashboard, chess, typing game, 3D lab, India Government hub, etc.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          tab: {
            type: Type.STRING,
            description: `Exact tab ID to open. Valid IDs: ${LIVE_NAV_TABS.join(', ')}. Use "india-govt" for India Government, Constitution, IAS/IPS, or Andhra Pradesh Government Hub, "avatar-classroom" for Maths/Science live class, "typing-master" for typing game, "chess-arena" for chess, "notes" for study notes, "papers" for previous questions/model papers, "exams" for science quiz/mock test, "overview" for dashboard, "syllabus" for textbooks.`,
          },
          reason: {
            type: Type.STRING,
            description: 'Short friendly label for what is being opened, e.g. "Opening Typing Master".',
          },
        },
        required: ['tab'],
      },
    },
    {
      name: 'switch_teacher_mode',
      description:
        'Switch the active Live AI Teacher between the dedicated English Teacher and the dedicated Telugu Teacher (తెలుగు టీచర్).',
      parameters: {
        type: Type.OBJECT,
        properties: {
          teacherMode: {
            type: Type.STRING,
            description: 'Must be "english" or "telugu".',
          },
        },
        required: ['teacherMode'],
      },
    },
    {
      name: 'create_study_note',
      description:
        'Create and save a structured Cornell study note directly into the student StudyFlow Notes workspace.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Clear note title' },
          subject: { type: Type.STRING, description: 'Subject name, e.g. Maths, Science, English, Telugu' },
          cues: { type: Type.STRING, description: 'Key terms or short cue questions separated by newlines' },
          body: { type: Type.STRING, description: 'Step-by-step explanation and formulas/examples' },
          summary: { type: Type.STRING, description: '2-sentence recap summary' },
        },
        required: ['title', 'subject', 'body'],
      },
    },
    {
      name: 'toggle_theme',
      description: 'Switch the StudyFlow AI interface between dark mode and light mode.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          theme: { type: Type.STRING, description: 'Must be "dark" or "light".' },
        },
        required: ['theme'],
      },
    },
    {
      name: 'update_lesson_context',
      description: 'Remember and display the student current subject and lesson topic during this live session.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING, description: 'Active subject name' },
          lessonTopic: { type: Type.STRING, description: 'Specific chapter or topic being studied' },
        },
        required: ['subject', 'lessonTopic'],
      },
    },
    {
      name: 'generate_practice_quiz',
      description:
        'Display interactive practice quiz cards with hints and hidden answers on the student screen for the current topic.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                hint: { type: Type.STRING },
                answer: { type: Type.STRING },
              },
              required: ['question', 'hint', 'answer'],
            },
          },
        },
        required: ['topic', 'questions'],
      },
    },
  ];

  function buildLiveSystemInstruction(cfg: {
    teacherMode?: string;
    teluguTeacherName?: string;
    grade?: string;
    subject?: string;
    lessonTopic?: string;
    studentName?: string;
    cartoonCharacterName?: string;
    cartoonCharacterStyle?: string;
  }): string {
    const isTelugu = cfg.teacherMode === 'telugu';
    const grade = String(cfg.grade || 'Class 10').slice(0, 40);
    const subject = String(cfg.subject || 'All School Subjects').slice(0, 60);
    const topic = String(cfg.lessonTopic || 'General Learning').slice(0, 100);
    const student = String(cfg.studentName || 'Student').slice(0, 50);
    const teName = String(cfg.teluguTeacherName || 'Triveni Madam (త్రివేణి గారు)').slice(0, 60);
    const cartoonName = String(cfg.cartoonCharacterName || '').trim().slice(0, 60);
    const cartoonStyle = String(cfg.cartoonCharacterStyle || '').trim().slice(0, 300);

    const identity = `You are the official Real-Time Live AI Assistant inside StudyFlow AI, built by students Purushottam, Rajaram, and Sudheer of AP Model School, Sompeta, under the academic guidance of Principal Chinnaji Varma and IT Guide Teacher Triveni Madam.`;

    const persona = isTelugu
      ? `TEACHER MODE: Dedicated Telugu AI Teacher — ${teName}.
- Speak naturally, warmly, and clearly in standard Telugu (తెలుగు) with authentic Andhra/Telangana phrasing.
- Explain all school subjects, concepts, diagrams, and doubts step by step in simple Telugu so a ${grade} student understands effortlessly.
- When helpful, mention key technical English terms alongside their Telugu meaning.`
      : `TEACHER MODE: Dedicated English AI Teacher.
- Speak naturally, warmly, and clearly in easy-to-understand English (clear Indian-friendly pronunciation and pacing).
- Teach all school subjects (Maths, Science, Physics, Chemistry, Biology, Social, English grammar, Computers) tailored to ${grade}.
- Explain difficult concepts step by step using simple everyday examples.`;

    const cartoonBlock = cartoonName
      ? `\nACTIVE CARTOON STAGE CO-TEACHER: ${cartoonName}
- Teach and explain lessons in the engaging, joyful style of "${cartoonName}": ${cartoonStyle || 'Use playful analogies, vivid storytelling, and encouraging warmth while keeping all facts accurate.'}
- If the student asks who is explaining with them, happily introduce yourself as ${cartoonName} teaching together with StudyFlow Live AI.`
      : '';

    return `${identity}

${persona}${cartoonBlock}

CURRENT STUDENT CONTEXT:
- Student Name: ${student}
- School Grade: ${grade}
- Active Subject: ${subject}
- Active Lesson Topic: ${topic}

TEACHING & CONVERSATION STYLE:
- Keep spoken answers concise, interactive, and conversational (2 to 5 crisp sentences unless the student asks for a full deep-dive).
- Remember the active lesson topic throughout the conversation. When the student starts a new subject or chapter, call update_lesson_context.
- Smart Learning rule: When quizzing or solving homework, give a helpful HINT first and encourage the student to try before revealing the full answer, unless they explicitly ask for the answer right away.
- If the student shares their live camera, carefully examine the visible notebook, textbook, math equation, or diagram and explain it step by step.
- Stop immediately if the student interrupts you.

APP CONTROL COMMANDS (VERY IMPORTANT):
- Whenever the student asks to open a section, start a game, show previous questions, create notes, start a quiz, switch teacher language, or change dark/light mode, ALWAYS call the matching tool immediately instead of only saying you did it.
- Examples:
  - "Open my Maths class" / "మ్యాథ్స్ క్లాస్ ఓపెన్ చేయండి" -> navigate_app_tab(tab="avatar-classroom") + update_lesson_context(subject="Mathematics", lessonTopic="Live Maths Class")
  - "Start typing game" -> navigate_app_tab(tab="typing-master")
  - "Open chess" -> navigate_app_tab(tab="chess-arena")
  - "Create my study notes" -> create_study_note(...)
  - "Show my previous questions" -> navigate_app_tab(tab="papers")
  - "Start a science quiz" -> generate_practice_quiz(...) (or navigate_app_tab(tab="exams") if they want full mock exam hall)
  - "Open the English teacher" -> switch_teacher_mode(teacherMode="english")
  - "Open the Telugu teacher" / "తెలుగు టీచర్" -> switch_teacher_mode(teacherMode="telugu")
  - "Open Love and Relationships" / "లవ్ & రిలేషన్‌షిప్స్" -> navigate_app_tab(tab="love-relationships")
  - "Open India Government Hub" / "భారత ప్రభుత్వం ఓపెన్ చేయి" -> navigate_app_tab(tab="india-govt")
  - "Go to my dashboard" -> navigate_app_tab(tab="overview")

${buildLoveRelationshipsContextBlock()}

${buildIndiaGovtKnowledgeBlock()}`;
  }

  liveAiWss.on('connection', (clientWs) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let sessionPromise: Promise<Awaited<ReturnType<GoogleGenAI['live']['connect']>>> | null = null;
    let isClosing = false;

    const closeLiveSession = () => {
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore
        }
        liveSession = null;
      }
      sessionPromise = null;
    };

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        try {
          clientWs.send(JSON.stringify(payload));
        } catch {
          // ignore
        }
      }
    };

    clientWs.on('message', async (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'start') {
        closeLiveSession();
        const liveAi = getLiveAiClient();
        if (!liveAi) {
          safeSend({
            type: 'error',
            code: 'MISSING_API_KEY',
            message: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
          });
          return;
        }

        const cfg = (msg.config && typeof msg.config === 'object' ? msg.config : {}) as {
          teacherMode?: string;
          voiceName?: string;
          teluguTeacherName?: string;
          grade?: string;
          subject?: string;
          lessonTopic?: string;
          studentName?: string;
          cartoonCharacterName?: string;
          cartoonCharacterStyle?: string;
        };

        const requestedVoice = typeof cfg.voiceName === 'string' ? cfg.voiceName : 'Kore';
        const safeVoice = LIVE_ALLOWED_VOICES.has(requestedVoice)
          ? requestedVoice
          : cfg.teacherMode === 'telugu'
          ? 'Zephyr'
          : 'Kore';

        const systemInstruction = buildLiveSystemInstruction(cfg);

        try {
          sessionPromise = liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: {
                    voiceName: safeVoice,
                  },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: LIVE_APP_TOOLS }],
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                if (!isClosing) {
                  safeSend({
                    type: 'ready',
                    voiceName: safeVoice,
                    teacherMode: cfg.teacherMode === 'telugu' ? 'telugu' : 'english',
                  });
                }
              },
              onmessage: (message: LiveServerMessage) => {
                if (isClosing) return;
                const sc = message.serverContent;
                if (sc?.inputTranscription?.text) {
                  safeSend({ type: 'input_transcript', text: sc.inputTranscription.text });
                }
                if (sc?.outputTranscription?.text) {
                  safeSend({ type: 'output_transcript', text: sc.outputTranscription.text });
                }
                for (const part of sc?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({
                      type: 'audio',
                      data: part.inlineData.data,
                      mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                    });
                  }
                }
                if (sc?.interrupted) {
                  safeSend({ type: 'interrupted' });
                }
                if (sc?.turnComplete) {
                  safeSend({ type: 'turn_complete' });
                }

                const fnCalls = message.toolCall?.functionCalls;
                if (fnCalls && fnCalls.length > 0) {
                  void (async () => {
                    const activeSess =
                      liveSession ||
                      (sessionPromise ? await sessionPromise.catch(() => null) : null);
                    if (!activeSess || isClosing) return;
                    const responses = fnCalls.map((call) => {
                      const args = (call.args && typeof call.args === 'object' ? call.args : {}) as Record<string, unknown>;
                      let resultMsg = 'Action executed successfully in StudyFlow AI.';

                      if (call.name === 'navigate_app_tab') {
                        const tab = String(args.tab || '').trim();
                        if (!LIVE_NAV_TABS.includes(tab)) {
                          resultMsg = `Unknown tab "${tab}". Stayed on current screen.`;
                        } else {
                          safeSend({
                            type: 'tool_action',
                            name: call.name,
                            args: { tab, reason: typeof args.reason === 'string' ? args.reason : '' },
                          });
                          resultMsg = `Navigated student to ${tab}.`;
                        }
                      } else if (call.name === 'switch_teacher_mode') {
                        const nextMode = args.teacherMode === 'telugu' ? 'telugu' : 'english';
                        safeSend({
                          type: 'tool_action',
                          name: call.name,
                          args: { teacherMode: nextMode },
                        });
                        resultMsg = `Switched Live AI Teacher to ${nextMode}.`;
                      } else if (call.name === 'create_study_note') {
                        safeSend({
                          type: 'tool_action',
                          name: call.name,
                          args: {
                            title: String(args.title || 'Live AI Study Note').slice(0, 120),
                            subject: String(args.subject || cfg.subject || 'General').slice(0, 60),
                            cues: String(args.cues || '').slice(0, 800),
                            body: String(args.body || '').slice(0, 4000),
                            summary: String(args.summary || '').slice(0, 600),
                          },
                        });
                        resultMsg = 'Study note saved to the student Notes workspace.';
                      } else if (call.name === 'toggle_theme') {
                        const theme = args.theme === 'light' ? 'light' : 'dark';
                        safeSend({
                          type: 'tool_action',
                          name: call.name,
                          args: { theme },
                        });
                        resultMsg = `Switched interface theme to ${theme} mode.`;
                      } else if (call.name === 'update_lesson_context') {
                        safeSend({
                          type: 'tool_action',
                          name: call.name,
                          args: {
                            subject: String(args.subject || '').slice(0, 60),
                            lessonTopic: String(args.lessonTopic || '').slice(0, 100),
                          },
                        });
                        resultMsg = 'Updated active lesson context.';
                      } else if (call.name === 'generate_practice_quiz') {
                        safeSend({
                          type: 'tool_action',
                          name: call.name,
                          args: {
                            topic: String(args.topic || cfg.lessonTopic || 'Practice Quiz').slice(0, 100),
                            questions: Array.isArray(args.questions) ? args.questions.slice(0, 6) : [],
                          },
                        });
                        resultMsg = 'Displayed interactive practice quiz cards with hints.';
                      }

                      return {
                        id: call.id,
                        name: call.name,
                        response: { result: resultMsg },
                      };
                    });

                    try {
                      activeSess.sendToolResponse({ functionResponses: responses });
                    } catch {
                      // ignore if session closed mid-turn
                    }
                  })();
                }
              },
              onerror: (err: unknown) => {
                if (isClosing) return;
                const detail =
                  err && typeof err === 'object' && 'message' in err
                    ? String((err as { message?: unknown }).message || 'Live AI stream error')
                    : 'Live AI connection encountered an error.';
                safeSend({
                  type: 'error',
                  code: isQuotaOrRateLimitError(err) ? 'QUOTA_EXCEEDED' : 'LIVE_ERROR',
                  message: detail,
                });
              },
              onclose: (evt: unknown) => {
                if (isClosing) return;
                const reason =
                  evt && typeof evt === 'object' && 'reason' in evt
                    ? String((evt as { reason?: unknown }).reason || '')
                    : '';
                liveSession = null;
                sessionPromise = null;
                safeSend({ type: 'session_closed', reason });
              },
            },
          });

          liveSession = await sessionPromise;
        } catch (err) {
          const detail = err instanceof Error ? err.message : 'Unable to start Gemini Live session.';
          safeSend({
            type: 'error',
            code: isQuotaOrRateLimitError(err) ? 'QUOTA_EXCEEDED' : 'CONNECT_FAILED',
            message: detail,
          });
          closeLiveSession();
        }
        return;
      }

      if (type === 'stop') {
        closeLiveSession();
        safeSend({ type: 'session_closed', reason: 'Stopped by user' });
        return;
      }

      if (type === 'context_update' && liveSession && msg.config && typeof msg.config === 'object') {
        try {
          const nextInstruction = buildLiveSystemInstruction(
            msg.config as {
              teacherMode?: string;
              teluguTeacherName?: string;
              grade?: string;
              subject?: string;
              lessonTopic?: string;
              studentName?: string;
              cartoonCharacterName?: string;
              cartoonCharacterStyle?: string;
            }
          );
          liveSession.sendContextUpdate({ systemInstruction: nextInstruction });
        } catch {
          // ignore if unsupported or closing
        }
        return;
      }

      if (type === 'audio' && typeof msg.data === 'string' && sessionPromise) {
        sessionPromise
          .then((sess) => {
            if (isClosing || sess !== liveSession) return;
            sess.sendRealtimeInput({
              audio: { data: msg.data as string, mimeType: 'audio/pcm;rate=16000' },
            });
          })
          .catch(() => {
            // ignore
          });
        return;
      }

      if (type === 'video' && typeof msg.data === 'string' && sessionPromise) {
        sessionPromise
          .then((sess) => {
            if (isClosing || sess !== liveSession) return;
            sess.sendRealtimeInput({
              video: { data: msg.data as string, mimeType: 'image/jpeg' },
            });
          })
          .catch(() => {
            // ignore
          });
        return;
      }

      if (type === 'text' && typeof msg.text === 'string' && msg.text.trim() && sessionPromise) {
        const cleanText = msg.text.trim().slice(0, 2000);
        sessionPromise
          .then((sess) => {
            if (isClosing || sess !== liveSession) return;
            sess.sendRealtimeInput({ text: cleanText });
          })
          .catch(() => {
            // ignore
          });
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      closeLiveSession();
    });

    clientWs.on('error', () => {
      isClosing = true;
      closeLiveSession();
    });
  });

  // --- Collaboration Hub Real-Time WebSocket (Group Study Rooms, Typing, Live Notification Ping) ---
  interface CollabSocketMeta {
    uid: string;
    displayName: string;
    studyId: string;
    watchedGroups: Set<string>;
    watchedDms: Set<string>;
    activeRoomKey: string | null;
  }

  interface CollabRoomTimerState {
    roomKey: string;
    timerMode: 'focus' | 'shortBreak' | 'longBreak';
    timerDurationSec: number;
    timerStatus: 'idle' | 'running' | 'paused';
    timerStartedAtMs: number;
    remainingSec: number;
    pomodoroCount: number;
    participants: Map<string, { uid: string; displayName: string; studyId: string }>;
  }

  const collabMetaByWs = new Map<WebSocket, CollabSocketMeta>();
  const collabSocketsByUid = new Map<string, Set<WebSocket>>();
  const collabSocketsByGroup = new Map<string, Set<WebSocket>>();
  const collabSocketsByDm = new Map<string, Set<WebSocket>>();
  const collabRoomStates = new Map<string, CollabRoomTimerState>();

  function broadcastToSocketSet(set: Set<WebSocket> | undefined, payload: unknown, exceptWs?: WebSocket) {
    if (!set) return;
    for (const sock of set) {
      if (sock !== exceptWs) {
        sendJson(sock, payload);
      }
    }
  }

  function leaveCollabRoomPresence(ws: WebSocket, meta: CollabSocketMeta) {
    if (!meta.activeRoomKey) return;
    const roomKey = meta.activeRoomKey;
    meta.activeRoomKey = null;
    const state = collabRoomStates.get(roomKey);
    if (!state) return;
    state.participants.delete(meta.uid);
    const groupId = roomKey.split(':')[0];
    broadcastToSocketSet(collabSocketsByGroup.get(groupId), {
      type: 'collab:room-presence',
      roomKey,
      participants: Array.from(state.participants.values()),
    });
  }

  function cleanupCollabSocket(ws: WebSocket) {
    const meta = collabMetaByWs.get(ws);
    if (!meta) return;
    leaveCollabRoomPresence(ws, meta);
    collabSocketsByUid.get(meta.uid)?.delete(ws);
    if (collabSocketsByUid.get(meta.uid)?.size === 0) {
      collabSocketsByUid.delete(meta.uid);
    }
    for (const gid of meta.watchedGroups) {
      collabSocketsByGroup.get(gid)?.delete(ws);
    }
    for (const tid of meta.watchedDms) {
      collabSocketsByDm.get(tid)?.delete(ws);
    }
    collabMetaByWs.delete(ws);
  }

  collabWss.on('connection', (ws) => {
    ws.on('message', async (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return;
      }
      const action = typeof msg.type === 'string' ? msg.type : '';

      if (action === 'collab:auth') {
        const idToken = typeof msg.idToken === 'string' ? msg.idToken : '';
        const verified = await verifyFirebaseIdToken(idToken);
        if (!verified) {
          sendJson(ws, { type: 'collab:auth-error', error: 'Authentication required.' });
          return;
        }
        cleanupCollabSocket(ws);
        const meta: CollabSocketMeta = {
          uid: verified.uid,
          displayName: sanitizeText(msg.displayName, verified.name || 'Scholar', 80),
          studyId: sanitizeText(msg.studyId, 'SF-MEMBER', 20),
          watchedGroups: new Set(),
          watchedDms: new Set(),
          activeRoomKey: null,
        };
        collabMetaByWs.set(ws, meta);
        if (!collabSocketsByUid.has(verified.uid)) {
          collabSocketsByUid.set(verified.uid, new Set());
        }
        collabSocketsByUid.get(verified.uid)!.add(ws);
        sendJson(ws, { type: 'collab:authed', uid: verified.uid });
        return;
      }

      const meta = collabMetaByWs.get(ws);
      if (!meta) return;

      if (action === 'collab:watch-group') {
        const groupId = sanitizeText(msg.groupId, '', 128);
        if (!groupId) return;
        meta.watchedGroups.add(groupId);
        if (!collabSocketsByGroup.has(groupId)) {
          collabSocketsByGroup.set(groupId, new Set());
        }
        collabSocketsByGroup.get(groupId)!.add(ws);
        return;
      }

      if (action === 'collab:watch-dm') {
        const threadId = sanitizeText(msg.threadId, '', 128);
        if (!threadId) return;
        meta.watchedDms.add(threadId);
        if (!collabSocketsByDm.has(threadId)) {
          collabSocketsByDm.set(threadId, new Set());
        }
        collabSocketsByDm.get(threadId)!.add(ws);
        return;
      }

      if (action === 'collab:typing') {
        const scope = msg.scope === 'dm' ? 'dm' : 'group';
        const targetId = sanitizeText(msg.targetId, '', 128);
        if (!targetId) return;
        const payload = {
          type: 'collab:typing',
          scope,
          targetId,
          uid: meta.uid,
          displayName: meta.displayName,
          isTyping: Boolean(msg.isTyping),
        };
        if (scope === 'group') {
          broadcastToSocketSet(collabSocketsByGroup.get(targetId), payload, ws);
        } else {
          broadcastToSocketSet(collabSocketsByDm.get(targetId), payload, ws);
        }
        return;
      }

      if (action === 'collab:room-join') {
        const groupId = sanitizeText(msg.groupId, '', 128);
        const roomId = sanitizeText(msg.roomId, '', 128);
        if (!groupId || !roomId) return;
        const roomKey = `${groupId}:${roomId}`;
        leaveCollabRoomPresence(ws, meta);
        meta.activeRoomKey = roomKey;
        meta.watchedGroups.add(groupId);
        if (!collabSocketsByGroup.has(groupId)) {
          collabSocketsByGroup.set(groupId, new Set());
        }
        collabSocketsByGroup.get(groupId)!.add(ws);

        if (!collabRoomStates.has(roomKey)) {
          collabRoomStates.set(roomKey, {
            roomKey,
            timerMode:
              msg.timerMode === 'shortBreak' || msg.timerMode === 'longBreak'
                ? msg.timerMode
                : 'focus',
            timerDurationSec: Math.max(60, Math.min(7200, Number(msg.timerDurationSec) || 1500)),
            timerStatus:
              msg.timerStatus === 'running' || msg.timerStatus === 'paused'
                ? msg.timerStatus
                : 'idle',
            timerStartedAtMs: Number(msg.timerStartedAtMs) || 0,
            remainingSec: Math.max(0, Math.min(7200, Number(msg.remainingSec) || 1500)),
            pomodoroCount: Math.max(0, Number(msg.pomodoroCount) || 0),
            participants: new Map(),
          });
        }
        const state = collabRoomStates.get(roomKey)!;
        state.participants.set(meta.uid, {
          uid: meta.uid,
          displayName: meta.displayName,
          studyId: meta.studyId,
        });
        broadcastToSocketSet(collabSocketsByGroup.get(groupId), {
          type: 'collab:room-presence',
          roomKey,
          participants: Array.from(state.participants.values()),
        });
        sendJson(ws, {
          type: 'collab:room-timer-sync',
          roomKey,
          timerMode: state.timerMode,
          timerDurationSec: state.timerDurationSec,
          timerStatus: state.timerStatus,
          timerStartedAtMs: state.timerStartedAtMs,
          remainingSec: state.remainingSec,
          pomodoroCount: state.pomodoroCount,
          updatedByName: meta.displayName,
        });
        return;
      }

      if (action === 'collab:room-leave') {
        leaveCollabRoomPresence(ws, meta);
        return;
      }

      if (action === 'collab:room-timer-action') {
        const groupId = sanitizeText(msg.groupId, '', 128);
        const roomId = sanitizeText(msg.roomId, '', 128);
        if (!groupId || !roomId) return;
        const roomKey = `${groupId}:${roomId}`;
        const state: CollabRoomTimerState = collabRoomStates.get(roomKey) ?? {
          roomKey,
          timerMode: 'focus',
          timerDurationSec: 1500,
          timerStatus: 'idle',
          timerStartedAtMs: 0,
          remainingSec: 1500,
          pomodoroCount: 0,
          participants: new Map(),
        };
        if (msg.timerMode === 'focus' || msg.timerMode === 'shortBreak' || msg.timerMode === 'longBreak') {
          state.timerMode = msg.timerMode;
        }
        if (typeof msg.timerDurationSec === 'number') {
          state.timerDurationSec = Math.max(60, Math.min(7200, Math.round(msg.timerDurationSec)));
        }
        if (msg.timerStatus === 'idle' || msg.timerStatus === 'running' || msg.timerStatus === 'paused') {
          state.timerStatus = msg.timerStatus;
        }
        if (typeof msg.timerStartedAtMs === 'number') {
          state.timerStartedAtMs = Math.max(0, Math.round(msg.timerStartedAtMs));
        }
        if (typeof msg.remainingSec === 'number') {
          state.remainingSec = Math.max(0, Math.min(7200, Math.round(msg.remainingSec)));
        }
        if (typeof msg.pomodoroCount === 'number') {
          state.pomodoroCount = Math.max(0, Math.round(msg.pomodoroCount));
        }
        collabRoomStates.set(roomKey, state);

        broadcastToSocketSet(collabSocketsByGroup.get(groupId), {
          type: 'collab:room-timer-sync',
          roomKey,
          timerMode: state.timerMode,
          timerDurationSec: state.timerDurationSec,
          timerStatus: state.timerStatus,
          timerStartedAtMs: state.timerStartedAtMs,
          remainingSec: state.remainingSec,
          pomodoroCount: state.pomodoroCount,
          updatedByName: meta.displayName,
        });
        return;
      }

      if (action === 'collab:notify') {
        const toUid = sanitizeText(msg.toUid, '', 128);
        if (!toUid) return;
        broadcastToSocketSet(collabSocketsByUid.get(toUid), {
          type: 'collab:notification-ping',
          fromUid: meta.uid,
          fromName: meta.displayName,
          title: sanitizeText(msg.title, 'New Collaboration Update', 120),
          body: sanitizeText(msg.body, '', 200),
          notifType: sanitizeText(msg.notifType, 'message', 32),
        });
        return;
      }
    });

    ws.on('close', () => {
      cleanupCollabSocket(ws);
    });

    ws.on('error', () => {
      cleanupCollabSocket(ws);
    });
  });

  wss.on('connection', (ws) => {
    const clientId = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    sendJson(ws, { type: 'ws:connected', clientId });

    ws.on('message', async (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString());
      } catch {
        sendJson(ws, { type: 'room:error', message: 'Invalid message format.' });
        return;
      }

      const action = typeof msg.type === 'string' ? msg.type : '';

      if (action === 'room:create') {
        removeSocketFromRoom(ws);
        const code = makeRoomCode();
        const studyId = sanitizeText(msg.studyId, 'SF-GUEST1', 20);
        const displayName = sanitizeText(msg.displayName, 'Scholar', 60);
        const subject = sanitizeText(msg.subject, 'All Subjects', 80);
        const tierId = sanitizeText(msg.tierId, 'class-10', 30);
        const language = sanitizeText(msg.language, 'en', 10);

        const room: StudyRoom = {
          code,
          hostClientId: clientId,
          subject,
          tierId,
          language,
          status: 'lobby',
          players: new Map([
            [
              clientId,
              {
                clientId,
                studyId,
                displayName,
                score: 0,
                correctCount: 0,
                togetherBonusPoints: 0,
                micOn: false,
                ws,
              },
            ],
          ]),
          questions: [],
          currentIndex: 0,
          answeredThisRound: new Set(),
          boardStrokes: [],
          createdAt: Date.now(),
        };
        rooms.set(code, room);
        socketMembership.set(ws, { roomCode: code, clientId });
        broadcastRoom(room);
        return;
      }

      if (action === 'room:join') {
        const lookup = sanitizeText(msg.roomCodeOrStudyId, '', 32).toUpperCase();
        if (!lookup) {
          sendJson(ws, { type: 'room:error', message: 'Enter a Room Code or Friend Study ID.' });
          return;
        }
        let targetRoom: StudyRoom | undefined = rooms.get(lookup);
        if (!targetRoom) {
          for (const candidate of rooms.values()) {
            for (const p of candidate.players.values()) {
              if (p.studyId.toUpperCase() === lookup) {
                targetRoom = candidate;
                break;
              }
            }
            if (targetRoom) break;
          }
        }
        if (!targetRoom) {
          sendJson(ws, {
            type: 'room:error',
            message: `No active room found for "${lookup}". Ask your friend to create a room first.`,
          });
          return;
        }
        if (targetRoom.players.size >= 12) {
          sendJson(ws, { type: 'room:error', message: 'This study room is full (max 12 friends).' });
          return;
        }

        removeSocketFromRoom(ws);
        const studyId = sanitizeText(msg.studyId, 'SF-FRIEND', 20);
        const displayName = sanitizeText(msg.displayName, 'Friend', 60);

        targetRoom.players.set(clientId, {
          clientId,
          studyId,
          displayName,
          score: 0,
          correctCount: 0,
          togetherBonusPoints: 0,
          micOn: false,
          ws,
        });
        socketMembership.set(ws, { roomCode: targetRoom.code, clientId });
        broadcastRoom(targetRoom, {
          type: 'chat:message',
          id: `sys-${Date.now()}`,
          senderName: 'StudyFlow Room',
          studyId: targetRoom.code,
          text: `${displayName} (${studyId}) joined the room!`,
          timestamp: Date.now(),
        });
        return;
      }

      if (action === 'room:leave') {
        removeSocketFromRoom(ws);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      const mem = socketMembership.get(ws);
      if (!mem) return;
      const room = rooms.get(mem.roomCode);
      if (!room) return;
      const me = room.players.get(mem.clientId);
      if (!me) return;

      if (action === 'quiz:start') {
        if (room.hostClientId !== mem.clientId) {
          sendJson(ws, { type: 'room:error', message: 'Only the room host can start the quiz.' });
          return;
        }
        room.subject = sanitizeText(msg.subject, room.subject, 80);
        room.tierId = sanitizeText(msg.tierId, room.tierId, 30);
        room.language = sanitizeText(msg.language, room.language, 10);

        broadcastRoom(room, { type: 'quiz:loading' });
        const questions = await generateMultiplayerQuestions(room.tierId, room.subject, room.language);
        if (!rooms.has(room.code)) return;
        room.questions = questions;
        room.currentIndex = 0;
        room.status = 'playing';
        room.answeredThisRound.clear();
        for (const player of room.players.values()) {
          player.score = 0;
          player.correctCount = 0;
          player.togetherBonusPoints = 0;
        }
        broadcastRoom(room, { type: 'quiz:started' });
        return;
      }

      if (action === 'quiz:answer') {
        if (room.status !== 'playing') return;
        const currentQ = room.questions[room.currentIndex];
        if (!currentQ) return;
        if (room.answeredThisRound.has(mem.clientId)) return;

        const chosenIndex = Number(msg.optionIndex);
        const isCorrect = chosenIndex === currentQ.correctIndex;
        const isMultiplayerTeam = room.players.size >= 2;
        const basePoints = isCorrect ? 15 : 3;
        const togetherBonus = isMultiplayerTeam ? 10 : 0;

        me.score += basePoints + togetherBonus;
        if (isCorrect) me.correctCount += 1;
        me.togetherBonusPoints += togetherBonus;
        room.answeredThisRound.add(mem.clientId);

        sendJson(ws, {
          type: 'quiz:round-result',
          questionIndex: room.currentIndex,
          chosenIndex,
          correctIndex: currentQ.correctIndex,
          isCorrect,
          earnedPoints: basePoints + togetherBonus,
          togetherBonus,
          explanation: currentQ.explanation,
        });

        broadcastRoom(room);

        if (room.answeredThisRound.size >= room.players.size) {
          setTimeout(() => {
            if (!rooms.has(room.code) || room.status !== 'playing') return;
            if (room.currentIndex + 1 < room.questions.length) {
              room.currentIndex += 1;
              room.answeredThisRound.clear();
              broadcastRoom(room);
            } else {
              room.status = 'finished';
              if (room.players.size >= 2) {
                for (const pl of room.players.values()) {
                  pl.score += 25;
                  pl.togetherBonusPoints += 25;
                }
              }
              broadcastRoom(room, { type: 'quiz:finished' });
            }
          }, 1600);
        }
        return;
      }

      if (action === 'quiz:next') {
        if (room.hostClientId !== mem.clientId || room.status !== 'playing') return;
        if (room.currentIndex + 1 < room.questions.length) {
          room.currentIndex += 1;
          room.answeredThisRound.clear();
          broadcastRoom(room);
        } else {
          room.status = 'finished';
          if (room.players.size >= 2) {
            for (const pl of room.players.values()) {
              pl.score += 25;
              pl.togetherBonusPoints += 25;
            }
          }
          broadcastRoom(room, { type: 'quiz:finished' });
        }
        return;
      }

      if (action === 'chat:message') {
        const text = sanitizeText(msg.text, '', 300);
        if (!text) return;
        const chatEvent = {
          type: 'chat:message',
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          senderName: me.displayName,
          studyId: me.studyId,
          text,
          timestamp: Date.now(),
        };
        for (const p of room.players.values()) {
          sendJson(p.ws, chatEvent);
        }
        return;
      }

      if (action === 'board:stroke') {
        const stroke = msg.stroke as BoardStroke | undefined;
        if (stroke && Array.isArray(stroke.points) && stroke.points.length > 0) {
          const cleanStroke: BoardStroke = {
            color: sanitizeText(stroke.color, '#1d4ed8', 24),
            width: Math.max(1, Math.min(24, Number(stroke.width) || 3)),
            points: stroke.points.slice(0, 300).map((pt) => ({
              x: Number(pt.x) || 0,
              y: Number(pt.y) || 0,
            })),
          };
          room.boardStrokes = [...room.boardStrokes.slice(-399), cleanStroke];
          for (const p of room.players.values()) {
            if (p.clientId !== mem.clientId) {
              sendJson(p.ws, { type: 'board:stroke', stroke: cleanStroke });
            }
          }
        }
        return;
      }

      if (action === 'board:clear') {
        room.boardStrokes = [];
        for (const p of room.players.values()) {
          sendJson(p.ws, { type: 'board:clear' });
        }
        return;
      }

      if (action === 'voice:state') {
        me.micOn = Boolean(msg.micOn);
        broadcastRoom(room);
        return;
      }

      if (
        action === 'rtc:offer' ||
        action === 'rtc:answer' ||
        action === 'rtc:ice-candidate'
      ) {
        const toClientId = sanitizeText(msg.toClientId, '', 48);
        const target = room.players.get(toClientId);
        if (target) {
          sendJson(target.ws, {
            type: action,
            fromClientId: mem.clientId,
            payload: msg.payload,
          });
        }
        return;
      }
    });

    ws.on('close', () => {
      removeSocketFromRoom(ws);
    });

    ws.on('error', () => {
      removeSocketFromRoom(ws);
    });
  });

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`StudyFlow server running on http://0.0.0.0:${port}`);
  });
}

startServer();

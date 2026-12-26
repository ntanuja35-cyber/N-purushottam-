import { getUserTimezone } from './timeService';

export interface SharedAiSource {
  title: string;
  uri: string;
}

export interface SharedAiTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  spokenScript?: string;
  sources?: SharedAiSource[];
  imagePreview?: string;
  moduleContext?: string;
  createdAt: number;
}

export interface KnowledgeBaseItem {
  id: string;
  category:
    | 'app-info'
    | 'creators'
    | 'school'
    | 'project-history'
    | 'features'
    | 'faq'
    | 'education'
    | 'announcement';
  title: string;
  content: string;
  keywords: string[];
  updatedAt: string;
  locked?: boolean;
}

export interface UniversalAiRequest {
  prompt?: string;
  language?: string;
  grade?: string;
  moduleContext?: string;
  teacherName?: string;
  enableWebSearch?: boolean;
  speedMode?: 'auto' | 'fast' | 'deep';
  audioBase64?: string;
  audioMimeType?: string;
  imageBase64?: string;
  imageMimeType?: string;
  documentName?: string;
  documentText?: string;
  includeSharedMemory?: boolean;
  saveToSharedMemory?: boolean;
  imagePreview?: string;
}

export interface UniversalAiResponse {
  transcript: string;
  reply: string;
  spokenScript: string;
  sources: SharedAiSource[];
  usedWebSearch: boolean;
  modelTier?: 'fast' | 'advanced';
  cached?: boolean;
  elapsedMs?: number;
}

const SHARED_MEMORY_KEY = 'studyflow_shared_ai_memory_v1';
const MEMORY_ENABLED_KEY = 'studyflow_shared_ai_memory_enabled_v1';

export function isSharedMemoryEnabled(): boolean {
  try {
    return localStorage.getItem(MEMORY_ENABLED_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setSharedMemoryEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(MEMORY_ENABLED_KEY, enabled ? 'true' : 'false');
    window.dispatchEvent(new CustomEvent('studyflow-ai-memory-updated'));
  } catch {
    // ignore
  }
}

export function getConversationContext(limit = 20): SharedAiTurn[] {
  try {
    const raw = localStorage.getItem(SHARED_MEMORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.slice(-limit) as SharedAiTurn[];
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveConversationContext(turns: SharedAiTurn[]): void {
  if (!isSharedMemoryEnabled()) return;
  try {
    // Strip large image data URLs before persisting to localStorage
    const light = turns.slice(-30).map((t) => ({
      ...t,
      imagePreview: t.imagePreview && t.imagePreview.length < 40_000 ? t.imagePreview : undefined,
    }));
    localStorage.setItem(SHARED_MEMORY_KEY, JSON.stringify(light));
    window.dispatchEvent(new CustomEvent('studyflow-ai-memory-updated'));
  } catch {
    // ignore quota errors
  }
}

export function clearConversationContext(): void {
  try {
    localStorage.removeItem(SHARED_MEMORY_KEY);
    window.dispatchEvent(new CustomEvent('studyflow-ai-memory-updated'));
  } catch {
    // ignore
  }
}

function toSpokenScript(reply: string): string {
  return reply
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_`>~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1200);
}

function persistSharedTurn(req: UniversalAiRequest, typed: UniversalAiResponse): void {
  if (req.saveToSharedMemory === false || !isSharedMemoryEnabled()) return;
  const now = Date.now();
  const userLabel =
    typed.transcript.trim() ||
    (req.documentName ? `[Document: ${req.documentName}]` : '') ||
    (req.imageBase64 ? '[Uploaded image question]' : 'Voice question');
  const nextTurns: SharedAiTurn[] = [
    ...getConversationContext(28),
    {
      id: `u_${now}`,
      role: 'user',
      text: userLabel,
      imagePreview: req.imagePreview,
      moduleContext: req.moduleContext,
      createdAt: now,
    },
    {
      id: `a_${now + 1}`,
      role: 'assistant',
      text: typed.reply,
      spokenScript: typed.spokenScript,
      sources: typed.sources,
      moduleContext: req.moduleContext,
      createdAt: now + 1,
    },
  ];
  saveConversationContext(nextTurns);
}

export async function askUniversalAI(req: UniversalAiRequest): Promise<UniversalAiResponse> {
  const useMemory = req.includeSharedMemory !== false && isSharedMemoryEnabled();
  const existing = useMemory ? getConversationContext(6) : [];

  const resp = await fetch('/api/universal-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: req.prompt,
      history: existing.map((t) => ({ role: t.role, text: t.text })),
      language: req.language || 'en',
      grade: req.grade || 'Class 10',
      moduleContext: req.moduleContext || 'StudyFlow AI',
      teacherName: req.teacherName || 'StudyFlow AI',
      enableWebSearch: req.enableWebSearch,
      speedMode: req.speedMode || 'auto',
      audioBase64: req.audioBase64,
      audioMimeType: req.audioMimeType,
      imageBase64: req.imageBase64,
      imageMimeType: req.imageMimeType,
      documentName: req.documentName,
      documentText: req.documentText,
      timezone: getUserTimezone(),
    }),
  });

  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.reply) {
    throw new Error(data?.error || 'Could not reach the StudyFlow AI Brain.');
  }

  const typed: UniversalAiResponse = {
    transcript: typeof data.transcript === 'string' ? data.transcript : req.prompt || '',
    reply: String(data.reply),
    spokenScript: String(data.spokenScript || data.reply),
    sources: Array.isArray(data.sources) ? data.sources : [],
    usedWebSearch: Boolean(data.usedWebSearch),
    modelTier: data.modelTier === 'advanced' ? 'advanced' : 'fast',
    cached: Boolean(data.cached),
    elapsedMs: typeof data.elapsedMs === 'number' ? data.elapsedMs : undefined,
  };

  persistSharedTurn(req, typed);
  return typed;
}

export async function askUniversalAIStream(
  req: UniversalAiRequest,
  callbacks: {
    onChunk: (fullTextSoFar: string, delta: string) => void;
    onMeta?: (meta: { modelTier: 'fast' | 'advanced'; usedWebSearch: boolean; cached?: boolean }) => void;
    signal?: AbortSignal;
  }
): Promise<UniversalAiResponse> {
  const useMemory = req.includeSharedMemory !== false && isSharedMemoryEnabled();
  const existing = useMemory ? getConversationContext(6) : [];

  const resp = await fetch('/api/universal-ai/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: callbacks.signal,
    body: JSON.stringify({
      prompt: req.prompt,
      history: existing.map((t) => ({ role: t.role, text: t.text })),
      language: req.language || 'en',
      grade: req.grade || 'Class 10',
      moduleContext: req.moduleContext || 'StudyFlow AI',
      teacherName: req.teacherName || 'StudyFlow AI',
      enableWebSearch: req.enableWebSearch,
      speedMode: req.speedMode || 'auto',
      audioBase64: req.audioBase64,
      audioMimeType: req.audioMimeType,
      imageBase64: req.imageBase64,
      imageMimeType: req.imageMimeType,
      documentName: req.documentName,
      documentText: req.documentText,
      timezone: getUserTimezone(),
    }),
  });

  const contentType = resp.headers.get('content-type') || '';
  if (!resp.ok || !contentType.includes('text/event-stream')) {
    const errPayload = await resp.json().catch(() => ({}));
    throw new Error(errPayload?.error || 'Could not stream from StudyFlow AI.');
  }

  const reader = resp.body?.getReader();
  if (!reader) {
    throw new Error('Streaming response body unavailable.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';
  let sources: SharedAiSource[] = [];
  let usedWebSearch = Boolean(req.enableWebSearch);
  let modelTier: 'fast' | 'advanced' = 'fast';
  let cached = false;
  let elapsedMs: number | undefined;
  let streamError: string | null = null;

  const processEvent = (rawBlock: string) => {
    const lines = rawBlock.split('\n');
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      try {
        const payload = JSON.parse(jsonStr) as {
          meta?: boolean;
          text?: string;
          done?: boolean;
          error?: string;
          sources?: SharedAiSource[];
          usedWebSearch?: boolean;
          modelTier?: 'fast' | 'advanced';
          cached?: boolean;
          elapsedMs?: number;
        };
        if (payload.error) {
          streamError = payload.error;
          return;
        }
        if (payload.meta) {
          if (payload.modelTier) modelTier = payload.modelTier;
          if (typeof payload.usedWebSearch === 'boolean') usedWebSearch = payload.usedWebSearch;
          if (payload.cached) cached = true;
          callbacks.onMeta?.({ modelTier, usedWebSearch, cached });
        }
        if (typeof payload.text === 'string' && payload.text.length > 0) {
          accumulated += payload.text;
          const display =
            req.audioBase64 && accumulated.startsWith('TRANSCRIPT:')
              ? (() => {
                  const idx = accumulated.indexOf('\n');
                  return idx !== -1 ? accumulated.slice(idx + 1).trimStart() : '';
                })()
              : accumulated;
          if (display) {
            callbacks.onChunk(display, payload.text);
          }
        }
        if (payload.done) {
          if (Array.isArray(payload.sources)) sources = payload.sources;
          if (typeof payload.usedWebSearch === 'boolean') usedWebSearch = payload.usedWebSearch;
          if (payload.modelTier) modelTier = payload.modelTier;
          if (payload.cached) cached = true;
          if (typeof payload.elapsedMs === 'number') elapsedMs = payload.elapsedMs;
        }
      } catch {
        // ignore partial chunk parse errors
      }
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    const blocks = buffer.split('\n\n');
    buffer = blocks.pop() || '';
    for (const block of blocks) {
      processEvent(block);
      if (streamError) break;
    }
    if (streamError) break;
  }

  if (buffer.trim() && !streamError) {
    processEvent(buffer);
  }
  if (streamError) {
    throw new Error(streamError);
  }

  let rawReply = accumulated.trim();
  let transcript = req.prompt || '';
  if (req.audioBase64 && rawReply.startsWith('TRANSCRIPT:')) {
    const idx = rawReply.indexOf('\n');
    if (idx !== -1) {
      transcript = rawReply.slice('TRANSCRIPT:'.length, idx).trim();
      rawReply = rawReply.slice(idx + 1).trim();
    }
  }

  const finalReply = rawReply || 'I could not generate a response right now. Please try again.';
  const typed: UniversalAiResponse = {
    transcript,
    reply: finalReply,
    spokenScript: toSpokenScript(finalReply),
    sources,
    usedWebSearch,
    modelTier,
    cached,
    elapsedMs,
  };

  persistSharedTurn(req, typed);
  return typed;
}

export async function askStudyTutor(params: {
  topic: string;
  subject?: string;
  grade?: string;
  language?: string;
  tool?: string;
}) {
  return askUniversalAI({
    prompt: params.subject ? `[${params.subject}] ${params.topic}` : params.topic,
    grade: params.grade,
    language: params.language,
    moduleContext: `AI Tutor (${params.tool || 'personal-teacher'})`,
  });
}

export async function startVoiceConversation(params: {
  audioBase64: string;
  audioMimeType: string;
  language?: string;
  grade?: string;
  moduleContext?: string;
  teacherName?: string;
  enableWebSearch?: boolean;
}) {
  return askUniversalAI({
    ...params,
    saveToSharedMemory: true,
    includeSharedMemory: true,
  });
}

export async function searchWorldKnowledge(
  query: string,
  opts?: { language?: string; grade?: string; moduleContext?: string }
) {
  return askUniversalAI({
    prompt: query,
    enableWebSearch: true,
    language: opts?.language,
    grade: opts?.grade,
    moduleContext: opts?.moduleContext || 'Smart World Search',
  });
}

export async function analyzeUploadedImage(params: {
  imageBase64: string;
  imageMimeType: string;
  prompt?: string;
  language?: string;
  grade?: string;
  moduleContext?: string;
  enableWebSearch?: boolean;
}) {
  return askUniversalAI({
    imageBase64: params.imageBase64,
    imageMimeType: params.imageMimeType,
    prompt:
      params.prompt ||
      'Identify and explain this image clearly (including any vehicle registration code, signboard, map location, diagram, or equation).',
    language: params.language,
    grade: params.grade,
    moduleContext: params.moduleContext || 'Visual Knowledge Scanner',
    enableWebSearch: params.enableWebSearch,
  });
}

export async function explainDocument(params: {
  documentName: string;
  documentText: string;
  question?: string;
  language?: string;
  grade?: string;
}) {
  return askUniversalAI({
    documentName: params.documentName,
    documentText: params.documentText,
    prompt: params.question || `Summarize and explain ${params.documentName} in simple terms.`,
    language: params.language,
    grade: params.grade,
    moduleContext: 'Document Analyzer',
  });
}

export async function fetchKnowledgeBase(): Promise<KnowledgeBaseItem[]> {
  const resp = await fetch('/api/knowledge-base');
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !Array.isArray(data?.items)) {
    throw new Error(data?.error || 'Could not load knowledge base.');
  }
  return data.items as KnowledgeBaseItem[];
}

export async function upsertKnowledgeItem(
  item: Partial<KnowledgeBaseItem> & { title: string; content: string; category: KnowledgeBaseItem['category'] },
  adminToken?: string | null
): Promise<KnowledgeBaseItem[]> {
  const isEdit = Boolean(item.id);
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const resp = await fetch(
    isEdit ? `/api/knowledge-base/${encodeURIComponent(item.id!)}` : '/api/knowledge-base',
    {
      method: isEdit ? 'PUT' : 'POST',
      headers,
      body: JSON.stringify(item),
    }
  );
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !Array.isArray(data?.items)) {
    throw new Error(data?.error || 'Could not save knowledge entry.');
  }
  return data.items as KnowledgeBaseItem[];
}

export async function deleteKnowledgeItem(
  id: string,
  adminToken?: string | null
): Promise<KnowledgeBaseItem[]> {
  const headers: Record<string, string> = {};
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const resp = await fetch(`/api/knowledge-base/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers,
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !Array.isArray(data?.items)) {
    throw new Error(data?.error || 'Could not delete knowledge entry.');
  }
  return data.items as KnowledgeBaseItem[];
}

export interface AdminPrimaryProfile {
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

export async function fetchAdminPrimaryProfile(
  adminToken?: string | null
): Promise<AdminPrimaryProfile> {
  const headers: Record<string, string> = {};
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const resp = await fetch('/api/admin/primary-profile', { headers });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.profile) {
    throw new Error(data?.error || 'Could not load primary admin profile.');
  }
  return data.profile as AdminPrimaryProfile;
}

export async function saveAdminPrimaryProfile(
  payload: Omit<AdminPrimaryProfile, 'initialized' | 'updatedAt'>,
  adminToken?: string | null
): Promise<{ profile: AdminPrimaryProfile; items?: KnowledgeBaseItem[] }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (adminToken) headers.Authorization = `Bearer ${adminToken}`;
  const resp = await fetch('/api/admin/primary-profile', {
    method: 'PUT',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.profile) {
    throw new Error(data?.error || 'Could not save primary admin profile.');
  }
  return {
    profile: data.profile as AdminPrimaryProfile,
    items: Array.isArray(data.items) ? (data.items as KnowledgeBaseItem[]) : undefined,
  };
}


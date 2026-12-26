import { FormEvent, PointerEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Bot,
  Download,
  Eraser,
  Highlighter,
  Loader2,
  PenTool,
  Pin,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CURRICULUM_ORDER } from '../data/apSyllabus';
import { getSocialScheduleStrings } from '../i18n/socialScheduleLocales';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { CurriculumTierId } from '../types/study';

interface StudyBoardAssistantViewProps {
  language: LanguageCode;
  subjects: string[];
  onSaveAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  keyPoints?: string[];
  studyTip?: string;
  followUpQuestions?: string[];
}

interface StickyPinCard {
  id: string;
  title: string;
  content: string;
  colorClass: string;
}

const PIN_COLORS = [
  'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800',
  'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800',
  'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800',
];

const PEN_COLORS = ['#1d4ed8', '#0f172a', '#dc2626', '#059669', '#d97706', '#7c3aed'];

export function StudyBoardAssistantView({
  language,
  subjects,
  onSaveAsNote,
}: StudyBoardAssistantViewProps) {
  const s = getSocialScheduleStrings(language);
  const sylT = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;

  const [tierId, setTierId] = useState<CurriculumTierId>('class-10');
  const [selectedSubject, setSelectedSubject] = useState<string>(subjects[0] || 'Mathematics');
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-ai',
      role: 'assistant',
      text:
        language === 'te'
          ? 'నమస్కారం! నేను మీ StudyFlow AI స్టడీ అసిస్టెంట్. మీరు తెలుగు లేదా ఇంగ్లీష్‌లో ఏ పాఠ్యాంశ సందేహమైనా అడగవచ్చు మరియు ముఖ్య అంశాలను స్టడీ బోర్డ్‌కు పిన్ చేయవచ్చు.'
          : 'Hello! I am your StudyFlow AI Study Assistant. Ask any textbook doubt, formula derivation, or revision question in your selected language, and pin answers directly to your Study Board.',
      keyPoints: [
        language === 'te'
          ? 'NCERT, SCERT, IIT-JEE, NEET, ఇంటర్ & డిగ్రీ పాఠాలు'
          : 'Supports Class 1–10 SCERT/NCERT, Inter, NEET, EAMCET, Degree & UPSC',
        language === 'te'
          ? 'స్టడీ బోర్డ్‌పై గీయండి మరియు నోట్స్‌లో సేవ్ చేయండి'
          : 'Pin AI explanations onto the digital whiteboard or save as Cornell Notes',
      ],
      followUpQuestions: [
        language === 'te'
          ? 'పైథాగరస్ సిద్ధాంతాన్ని ఉదాహరణతో వివరించండి'
          : 'Explain Ohm’s Law with a solved numerical',
        language === 'te'
          ? 'కిరణజన్య సంయోగక్రియ ముఖ్య సూత్రం ఏమిటి?'
          : 'Summarize Quadratic Formula and discriminant cases',
      ],
    },
  ]);
  const [isAsking, setIsAsking] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Study Board Canvas + Sticky Cards
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [tool, setTool] = useState<'pen' | 'highlighter' | 'eraser'>('pen');
  const [penColor, setPenColor] = useState('#1d4ed8');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [pins, setPins] = useState<StickyPinCard[]>([
    {
      id: 'pin-starter',
      title: 'Quick Formula Reminder',
      content: 'a² - b² = (a - b)(a + b) · Active Recall boosts exam memory 3x.',
      colorClass: PIN_COLORS[0],
    },
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 20;
    } else if (tool === 'highlighter') {
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 16;
    } else {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = penColor;
      ctx.lineWidth = strokeWidth;
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const handleDownloadBoard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyflow-board-${Date.now()}.png`;
    a.click();
  };

  const askAssistant = async (promptText: string) => {
    const clean = promptText.trim();
    if (clean.length < 2 || isAsking) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setIsAsking(true);
    setAiError(null);

    try {
      const resp = await fetch('/api/ai-study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          subject: selectedSubject,
          tierId,
          targetLanguage: language,
          history: messages.slice(-4).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Unable to reach AI Study Assistant.');
      }
      const reply: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: String(data.answer || ''),
        keyPoints: Array.isArray(data.keyPoints) ? data.keyPoints.map(String) : [],
        studyTip: typeof data.studyTip === 'string' ? data.studyTip : '',
        followUpQuestions: Array.isArray(data.followUpQuestions)
          ? data.followUpQuestions.map(String)
          : [],
      };
      setMessages((prev) => [...prev, reply]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to get AI response.');
    } finally {
      setIsAsking(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    askAssistant(question);
  };

  const pinMessageToBoard = (msg: AssistantMessage) => {
    const nextPin: StickyPinCard = {
      id: `pin-${Date.now()}`,
      title: `${selectedSubject} · AI Note`,
      content: `${msg.text.slice(0, 190)}${msg.text.length > 190 ? '...' : ''}`,
      colorClass: PIN_COLORS[pins.length % PIN_COLORS.length],
    };
    setPins((prev) => [nextPin, ...prev]);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT 5 COLS: AI STUDY ASSISTANT */}
      <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col overflow-hidden h-[660px]">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-700 dark:bg-sky-500 text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {s.aiAssistantTitle}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Class 1–Degree · Bilingual EN/TE Ready
                </p>
              </div>
            </div>
            <Sparkles className="w-4 h-4 text-blue-700 dark:text-sky-400" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={tierId}
              onChange={(e) => setTierId(e.target.value as CurriculumTierId)}
              aria-label="Course tier"
              className="h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            >
              {CURRICULUM_ORDER.map((id) => (
                <option key={id} value={id}>
                  {sylT.tierNames[id]}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              placeholder="Subject..."
              className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        {/* Chat Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/30">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl p-3.5 text-xs leading-relaxed space-y-2 ${
                m.role === 'user'
                  ? 'bg-blue-700 dark:bg-sky-600 text-white ml-8'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 mr-4'
              }`}
            >
              <p className="whitespace-pre-line">{m.text}</p>

              {m.keyPoints && m.keyPoints.length > 0 && (
                <ul className="space-y-1 pl-3 border-l-2 border-blue-600/40 dark:border-sky-400/40">
                  {m.keyPoints.map((kp, i) => (
                    <li key={i} className="text-[11px] text-slate-600 dark:text-slate-300">
                      • {kp}
                    </li>
                  ))}
                </ul>
              )}

              {m.studyTip && (
                <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  Tip: {m.studyTip}
                </p>
              )}

              {m.role === 'assistant' && m.id !== 'welcome-ai' && (
                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => pinMessageToBoard(m)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Pin className="w-3 h-3 text-blue-700 dark:text-sky-400" />
                    <span>{s.pinToBoard}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveAsNote({
                        title: `${selectedSubject} · AI Study Answer`,
                        subject: selectedSubject,
                        cues: (m.keyPoints || []).join('\n'),
                        body: m.text,
                        summary: m.studyTip || '',
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <BookmarkPlus className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>{s.saveToNotes}</span>
                  </button>
                </div>
              )}

              {m.followUpQuestions && m.followUpQuestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.followUpQuestions.map((fq, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => askAssistant(fq)}
                      className="text-left px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-[11px] text-blue-700 dark:text-sky-300 font-medium"
                    >
                      {fq}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isAsking && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-700 dark:text-sky-400" />
              <span>Preparing explanation...</span>
            </div>
          )}

          {aiError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={s.askAssistantPlaceholder}
            className="flex-1 h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={isAsking || question.trim().length < 2}
            className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{s.sendBtn}</span>
          </button>
        </form>
      </section>

      {/* RIGHT 7 COLS: INTERACTIVE DIGITAL STUDY BOARD & PINNED NOTES */}
      <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <PenTool className="w-4 h-4 text-blue-700 dark:text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {s.studyBoardTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTool('pen')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                tool === 'pen'
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Pen</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('highlighter')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                tool === 'highlighter'
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span>Highlight</span>
            </button>
            <button
              type="button"
              onClick={() => setTool('eraser')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                tool === 'eraser'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Eraser</span>
            </button>

            <div className="flex items-center gap-1 px-1">
              {PEN_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setPenColor(c);
                    setTool('pen');
                  }}
                  aria-label={`Color ${c}`}
                  className={`w-5 h-5 rounded-full border-2 ${
                    penColor === c && tool === 'pen'
                      ? 'border-slate-900 dark:border-white scale-110'
                      : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <select
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              aria-label="Pen thickness"
              className="h-8 px-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            >
              <option value={2}>Thin</option>
              <option value={4}>Medium</option>
              <option value={7}>Bold</option>
            </select>

            <button
              type="button"
              onClick={handleClearCanvas}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{s.clearBoard}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadBoard}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{s.downloadBoardPng}</span>
            </button>
          </div>
        </div>

        {/* Drawing Canvas */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white shadow-inner">
          <canvas
            ref={canvasRef}
            width={880}
            height={380}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className="w-full h-[320px] sm:h-[360px] touch-none cursor-crosshair block"
          />
        </div>

        {/* Pinned Study Cards */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Pinned Concepts & Formulas ({pins.length})
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[190px] overflow-y-auto pr-1">
            {pins.map((pin) => (
              <div
                key={pin.id}
                className={`p-3 rounded-xl border text-xs relative ${pin.colorClass}`}
              >
                <button
                  type="button"
                  onClick={() => setPins((prev) => prev.filter((p) => p.id !== pin.id))}
                  aria-label="Remove pin"
                  className="absolute top-2 right-2 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <p className="font-semibold text-slate-900 dark:text-slate-100 pr-5">
                  {pin.title}
                </p>
                <p className="text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                  {pin.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  Bot,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';

interface GlobalAvatarTeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  topic: string;
  subject: string;
  curriculumContext?: string;
  language: LanguageCode;
}

export function GlobalAvatarTeacherModal({
  isOpen,
  onClose,
  topic,
  subject,
  curriculumContext,
  language,
}: GlobalAvatarTeacherModalProps) {
  const [teacher, setTeacher] = useState<'arya' | 'vikram' | 'ananya'>('arya');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scriptData, setScriptData] = useState<{
    teacherName: string;
    greeting: string;
    explanation: string;
    keyPoints: string[];
    chalkboardSummary: string;
    practiceQuestion: { question: string; answer: string };
  } | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen || !topic) return;
    fetchAvatarScript();
  }, [isOpen, topic, subject, language, teacher]);

  const fetchAvatarScript = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/ai-study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: `Act as expert teacher ${teacher === 'arya' ? 'Prof. Arya (Science & Tech)' : teacher === 'vikram' ? 'Dr. Vikram (Math & Physics)' : 'Master Ananya (Mind & Strategy)'}. Teach a structured 4-part masterclass lesson on: "${topic}" (Subject: ${subject}, Context: ${curriculumContext || 'General'}).`,
          subject,
          targetLanguage: language,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.answer) {
        throw new Error(data?.error || 'Could not generate avatar teacher lesson.');
      }
      const fullText = String(data.answer);
      const pts = Array.isArray(data.keyPoints) ? (data.keyPoints as string[]) : ['Core principle defined', 'Step-by-step application', 'Exam tips and tricks'];

      setScriptData({
        teacherName: teacher === 'arya' ? 'Prof. Arya' : teacher === 'vikram' ? 'Dr. Vikram' : 'Master Ananya',
        greeting: `Hello students! I am ${teacher === 'arya' ? 'Prof. Arya' : teacher === 'vikram' ? 'Dr. Vikram' : 'Master Ananya'}. Today we are mastering ${topic}.`,
        explanation: fullText,
        keyPoints: pts,
        chalkboardSummary: `${subject} · ${topic}`,
        practiceQuestion: {
          question: `What is the most crucial principle to remember when applying ${topic}?`,
          answer: pts[0] || 'Understand the fundamental underlying law and units.',
        },
      });
      setSlideIdx(0);
      setIsPlaying(true);
      speakNarration(fullText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teacher script.');
    } finally {
      setLoading(false);
    }
  };

  const speakNarration = (text: string) => {
    void speakClearVoice(text, {
      language,
      speed: 'normal',
      voiceName: 'Kore',
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const stopVoice = () => {
    stopNaturalVoice();
    setSpeaking(false);
    setIsPlaying(false);
  };

  // Canvas Avatar Head & Chalkboard Animation Loop
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const render = (now: number) => {
      t = now * 0.002;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#060b18';
      ctx.fillRect(0, 0, w, h);

      // Chalkboard background
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(30, 20, w - 60, h - 80);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.strokeRect(30, 20, w - 60, h - 80);

      // Chalkboard text
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 16px ui-sans-serif, system-ui, sans-serif';
      ctx.fillText(`Subject: ${subject}`, 50, 52);
      ctx.font = '14px ui-sans-serif, system-ui, sans-serif';
      ctx.fillStyle = '#a7f3d0';
      ctx.fillText(topic.slice(0, 55), 50, 78);

      if (scriptData) {
        ctx.fillStyle = '#ffffff';
        ctx.font = '13px ui-sans-serif, system-ui, sans-serif';
        const lines = scriptData.explanation.match(/.{1,55}(\s|$)/g) || [scriptData.explanation];
        lines.slice(0, 5).forEach((ln, idx) => {
          ctx.fillText(ln.trim(), 50, 114 + idx * 22);
        });
      }

      // Animated Teacher Avatar head avatar circle at bottom-right
      const cx = w - 80;
      const cy = h - 65;
      const bob = Math.sin(t * 3) * 3;

      ctx.beginPath();
      ctx.arc(cx, cy + bob, 38, 0, Math.PI * 2);
      ctx.fillStyle = teacher === 'arya' ? '#7c3aed' : teacher === 'vikram' ? '#0284c7' : '#059669';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#38bdf8';
      ctx.stroke();

      // Face
      ctx.beginPath();
      ctx.arc(cx, cy + bob - 4, 26, 0, Math.PI * 2);
      ctx.fillStyle = '#f1c27d';
      ctx.fill();

      // Eyes & Mouth (moving mouth if speaking)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 10, cy + bob - 10, 5, 5);
      ctx.fillRect(cx + 5, cy + bob - 10, 5, 5);

      const mouthH = speaking ? 6 + Math.abs(Math.sin(t * 18)) * 10 : 4;
      ctx.fillRect(cx - 7, cy + bob + 8, 14, mouthH);

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [isOpen, scriptData, speaking, teacher, subject, topic]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Universal AI Avatar Lesson"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl text-slate-100 flex flex-col">
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-sky-400">
                Universal AI Avatar Masterclass · {subject}
              </p>
              <h3 className="text-base font-semibold text-white">{topic}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={teacher}
              onChange={(e) => setTeacher(e.target.value as 'arya' | 'vikram' | 'ananya')}
              aria-label="Choose AI Teacher"
              className="h-9 px-3 rounded-xl border border-slate-700 bg-slate-900 text-xs font-medium"
            >
              <option value="arya">Prof. Arya (Science & Tech)</option>
              <option value="vikram">Dr. Vikram (Math & Physics)</option>
              <option value="ananya">Master Ananya (Mind & Strategy)</option>
            </select>
            <button
              type="button"
              onClick={() => {
                stopVoice();
                onClose();
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5">
          {loading ? (
            <div className="h-80 flex flex-col items-center justify-center gap-3 text-sky-400">
              <Loader2 className="w-8 h-8 animate-spin" />
              <p className="text-xs font-medium">Generating AI Avatar masterclass presentation...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-700 text-xs text-rose-200">
              {error}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner">
                <canvas ref={canvasRef} width={700} height={340} className="w-full h-auto block" />
              </div>

              {scriptData && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                    <p className="font-semibold text-sky-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      <span>Key Takeaways</span>
                    </p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300">
                      {scriptData.keyPoints.map((kp, i) => (
                        <li key={i}>{kp}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                    <p className="font-semibold text-amber-300">Quick Practice Check</p>
                    <p className="text-slate-200">{scriptData.practiceQuestion.question}</p>
                    <p className="text-emerald-400 font-mono text-[11px]">
                      Ans: {scriptData.practiceQuestion.answer}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Control Bar */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (scriptData) speakNarration(scriptData.explanation);
              }}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
            >
              <Volume2 className="w-4 h-4" />
              <span>{speaking ? 'Replay Voice' : 'Play Narration'}</span>
            </button>
            <button
              type="button"
              onClick={stopVoice}
              className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 text-xs font-semibold"
            >
              <VolumeX className="w-4 h-4" />
              <span>Stop</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              stopVoice();
              onClose();
            }}
            className="px-5 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

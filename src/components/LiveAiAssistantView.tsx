import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookmarkPlus,
  Camera,
  CameraOff,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Hand,
  HelpCircle,
  Lightbulb,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Radio,
  RefreshCw,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import {
  getActiveTeluguTeacher,
  getLockedVoiceSettings,
  PermanentVoiceLockSettings,
  subscribeVoiceLockChanges,
  TELUGU_TEACHER_PERSONAS,
  TeluguTeacherPersonaId,
  updateLockedVoiceSettings,
} from '../services/voiceLockService';
import { matchInstantVoiceCommand } from '../services/voiceCommandEngine';
import { stopNaturalVoice } from '../services/naturalVoiceService';
import {
  CartoonTeacherCharacter,
  getCartoonCharacterById,
  getSelectedCartoonCharacterId,
  setSelectedCartoonCharacterId,
  subscribeCartoonCharacterChange,
} from '../data/cartoonCharacters';
import { CartoonCharacterAvatar } from './CartoonCharacterAvatar';
import { CartoonCharacterPicker } from './CartoonCharacterPicker';

interface LiveAiAssistantViewProps {
  language: LanguageCode;
  grade: string;
  studentName: string;
  isDark: boolean;
  onNavigateTab: (tab: ActiveTab) => void;
  onToggleDark: (nextDark: boolean) => void;
  onSaveAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
  onOpenSettings: () => void;
}

type TeacherMode = 'english' | 'telugu';
type LiveState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'paused'
  | 'error';

interface TranscriptEntry {
  id: string;
  role: 'user' | 'assistant' | 'action';
  text: string;
  timestamp: string;
  teacherLabel?: string;
}

interface PracticeQuizQuestion {
  question: string;
  hint: string;
  answer: string;
}

interface PracticeQuizCard {
  topic: string;
  questions: PracticeQuizQuestion[];
}

interface SessionSummaryData {
  title: string;
  summary: string;
  keyPoints: string[];
  cues: string;
  nextSteps: string[];
  practiceQuestions: PracticeQuizQuestion[];
}

const GRADE_OPTIONS = [
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Intermediate',
  'Degree / College',
  'NCERT / NEET / UPSC',
];

const SUBJECT_OPTIONS = [
  'All Subjects',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Science',
  'English',
  'Telugu (తెలుగు)',
  'Social Studies',
  'Computer Science',
];

const QUICK_VOICE_COMMANDS: Array<{
  label: string;
  teLabel: string;
  prompt: string;
  directTab?: ActiveTab;
}> = [
  { label: 'Hint before answer', teLabel: 'ముందు హింట్ ఇవ్వండి', prompt: 'Give me a simple hint first before telling the answer.' },
  { label: 'Step-by-step explain', teLabel: 'స్టెప్ బై స్టెప్ చెప్పండి', prompt: 'Explain this topic step by step with one easy daily-life example.' },
  { label: '3-Question Quiz', teLabel: '3 ప్రశ్నల క్విజ్', prompt: 'Start a 3-question interactive practice quiz on our current topic with hints.' },
  { label: 'Save study note', teLabel: 'నోట్స్ సేవ్ చేయండి', prompt: 'Create and save structured study notes summarizing what we just discussed.' },
  { label: 'Open Maths class', teLabel: 'మ్యాథ్స్ క్లాస్', prompt: 'Open my Maths class.', directTab: 'avatar-classroom' },
  { label: 'Start typing game', teLabel: 'టైపింగ్ గేమ్', prompt: 'Start typing game.', directTab: 'typing-master' },
  { label: 'Open chess', teLabel: 'చెస్ ఓపెన్', prompt: 'Open chess.', directTab: 'chess-arena' },
  { label: 'Previous questions', teLabel: 'పాత ప్రశ్నపత్రాలు', prompt: 'Show my previous questions.', directTab: 'papers' },
];

// --- Raw PCM 16-bit Little-Endian Helpers (16kHz input, 24kHz output) ---
function resampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const outLen = Math.max(1, Math.round(input.length / ratio));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = input[idx] ?? 0;
    const b = input[idx + 1] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

function float32ToBase64Pcm16(samples: Float32Array): string {
  const buf = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(bin);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const bin = atob(base64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const sampleCount = Math.floor(bytes.length / 2);
  const out = new Float32Array(sampleCount);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < sampleCount; i++) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function LiveAiAssistantView({
  language,
  grade: initialGrade,
  studentName,
  isDark,
  onNavigateTab,
  onToggleDark,
  onSaveAsNote,
  onOpenSettings,
}: LiveAiAssistantViewProps) {
  const [voiceSettings, setVoiceSettings] = useState<PermanentVoiceLockSettings>(() =>
    getLockedVoiceSettings()
  );
  const [teacherMode, setTeacherMode] = useState<TeacherMode>(() => {
    const s = getLockedVoiceSettings();
    if (s.activeTeacherTrack === 'telugu') return 'telugu';
    if (s.activeTeacherTrack === 'english') return 'english';
    return language === 'te' ? 'telugu' : 'english';
  });

  const [selectedGrade, setSelectedGrade] = useState<string>(initialGrade || 'Class 10');
  const [selectedSubject, setSelectedSubject] = useState<string>('All Subjects');
  const [lessonTopic, setLessonTopic] = useState<string>('');
  const [showLessonBar, setShowLessonBar] = useState<boolean>(false);
  const [cartoonChar, setCartoonChar] = useState<CartoonTeacherCharacter>(() =>
    getCartoonCharacterById(getSelectedCartoonCharacterId())
  );

  const [liveState, setLiveState] = useState<LiveState>('idle');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [cameraOn, setCameraOn] = useState<boolean>(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [liveInputText, setLiveInputText] = useState<string>('');
  const [liveOutputText, setLiveOutputText] = useState<string>('');
  const [typedMessage, setTypedMessage] = useState<string>('');
  const [callSeconds, setCallSeconds] = useState<number>(0);

  const [activeQuiz, setActiveQuiz] = useState<PracticeQuizCard | null>(null);
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});

  const [sessionSummary, setSessionSummary] = useState<SessionSummaryData | null>(null);
  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);
  const [noteSavedFlag, setNoteSavedFlag] = useState<boolean>(false);

  // Refs to prevent stale closures inside WebSocket / ScriptProcessor / RAF callbacks
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const camCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const camIntervalRef = useRef<number | null>(null);

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const isMutedRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const liveStateRef = useRef<LiveState>('idle');
  const teacherModeRef = useRef<TeacherMode>(teacherMode);
  const cartoonCharRef = useRef<CartoonTeacherCharacter>(cartoonChar);
  const liveInputAccumRef = useRef<string>('');
  const liveOutputAccumRef = useRef<string>('');
  const voiceLevelRef = useRef<number>(0);
  const lastLocalCmdRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    liveStateRef.current = liveState;
  }, [liveState]);

  useEffect(() => {
    teacherModeRef.current = teacherMode;
  }, [teacherMode]);

  useEffect(() => {
    cartoonCharRef.current = cartoonChar;
  }, [cartoonChar]);

  useEffect(() => {
    return subscribeVoiceLockChanges((next) => setVoiceSettings(next));
  }, []);

  useEffect(() => {
    return subscribeCartoonCharacterChange((next) => {
      setCartoonChar(next);
      cartoonCharRef.current = next;
    });
  }, []);

  const activeTeluguTeacher = useMemo(
    () => getActiveTeluguTeacher(voiceSettings),
    [voiceSettings]
  );

  const activeLockedVoice =
    teacherMode === 'telugu' ? voiceSettings.teluguVoiceName : voiceSettings.englishVoiceName;

  const activeTeacherTitle =
    teacherMode === 'telugu'
      ? `${activeTeluguTeacher.name} · ${activeTeluguTeacher.teluguName}`
      : 'English AI Teacher';

  const triggerToast = useCallback((msg: string) => {
    setActionToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, liveInputText, liveOutputText]);

  // Call duration timer
  useEffect(() => {
    const active =
      liveState === 'listening' ||
      liveState === 'thinking' ||
      liveState === 'speaking' ||
      liveState === 'paused';
    if (!active) return;
    const id = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [liveState]);

  const flushOutputAudioQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const createSafeAudioContext = useCallback((preferredRate: number): AudioContext => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    try {
      return new AudioCtx({ sampleRate: preferredRate });
    } catch {
      return new AudioCtx();
    }
  }, []);

  const schedulePcm24kChunk = useCallback((base64Data: string) => {
    if (isPausedRef.current) return;
    let ctx = outputCtxRef.current;
    if (!ctx) {
      ctx = createSafeAudioContext(24000);
      outputCtxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.connect(ctx.destination);
      outputAnalyserRef.current = analyser;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const samples = base64Pcm16ToFloat32(base64Data);
    if (samples.length === 0) return;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(new Float32Array(samples), 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    if (outputAnalyserRef.current) {
      source.connect(outputAnalyserRef.current);
    } else {
      source.connect(ctx.destination);
    }

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    if (liveStateRef.current !== 'paused') {
      setLiveState('speaking');
    }

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0 && liveStateRef.current === 'speaking') {
        setLiveState(isPausedRef.current ? 'paused' : 'listening');
      }
    };
  }, [createSafeAudioContext]);

  const stopCamera = useCallback(() => {
    if (camIntervalRef.current !== null) {
      window.clearInterval(camIntervalRef.current);
      camIntervalRef.current = null;
    }
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  }, []);

  const captureAndSendCameraFrame = useCallback((): boolean => {
    const video = videoRef.current;
    const ws = wsRef.current;
    if (!video || !ws || ws.readyState !== WebSocket.OPEN) return false;
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return false;

    let canvas = camCanvasRef.current;
    if (!canvas) {
      canvas = document.createElement('canvas');
      camCanvasRef.current = canvas;
    }
    const maxW = 640;
    const scale = Math.min(1, maxW / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    const base64 = dataUrl.split(',')[1];
    if (!base64) return false;
    ws.send(JSON.stringify({ type: 'video', data: base64 }));
    return true;
  }, []);

  const startCamera = useCallback(
    async (facing: 'environment' | 'user' = cameraFacing) => {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not supported on this browser.');
        return;
      }
      try {
        stopCamera();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 960 }, height: { ideal: 540 } },
          audio: false,
        });
        camStreamRef.current = stream;
        setCameraOn(true);
        // Attach stream after video element renders
        window.setTimeout(() => {
          if (videoRef.current && camStreamRef.current === stream) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => {});
          }
        }, 60);

        // Stream at 1 FPS (max recommended rate for Gemini Live API)
        camIntervalRef.current = window.setInterval(() => {
          if (!isPausedRef.current) {
            captureAndSendCameraFrame();
          }
        }, 1000);
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access in your browser to share books or diagrams.'
            : 'Unable to start camera. Check that no other app is using it.';
        setCameraError(msg);
        stopCamera();
      }
    },
    [cameraFacing, captureAndSendCameraFrame, stopCamera]
  );

  const appendTranscript = useCallback(
    (role: TranscriptEntry['role'], text: string, teacherLabel?: string) => {
      const clean = text.trim();
      if (!clean) return;
      setTranscript((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          text: clean,
          timestamp: formatNowTime(),
          teacherLabel,
        },
      ]);
    },
    []
  );

  const teardownAudioAndSocket = useCallback(() => {
    flushOutputAudioQueue();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      try {
        void inputCtxRef.current.close();
      } catch {
        // ignore
      }
      inputCtxRef.current = null;
    }
    inputAnalyserRef.current = null;

    if (outputCtxRef.current) {
      try {
        void outputCtxRef.current.close();
      } catch {
        // ignore
      }
      outputCtxRef.current = null;
    }
    outputAnalyserRef.current = null;

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, [flushOutputAudioQueue]);

  useEffect(() => {
    return () => {
      teardownAudioAndSocket();
      stopCamera();
    };
  }, [teardownAudioAndSocket, stopCamera]);

  // Execute real StudyFlow AI tool actions triggered by Gemini Live
  const handleToolAction = useCallback(
    (name: string, args: Record<string, unknown>, reconnectWithMode: (mode: TeacherMode) => void) => {
      if (name === 'navigate_app_tab') {
        const tab = String(args.tab || '') as ActiveTab;
        const label = String(args.reason || `Opening ${tab}`);
        if (tab && tab !== 'live-ai') {
          triggerToast(label);
          appendTranscript('action', `${label} →`);
          window.setTimeout(() => {
            teardownAudioAndSocket();
            stopCamera();
            setLiveState('idle');
            onNavigateTab(tab);
          }, 950);
        }
        return;
      }

      if (name === 'switch_teacher_mode') {
        const nextMode: TeacherMode = args.teacherMode === 'telugu' ? 'telugu' : 'english';
        if (nextMode !== teacherModeRef.current) {
          triggerToast(
            nextMode === 'telugu'
              ? `Switched to Telugu Teacher (${activeTeluguTeacher.teluguName})`
              : 'Switched to English AI Teacher'
          );
          appendTranscript(
            'action',
            nextMode === 'telugu'
              ? `Switched to Telugu Teacher · ${activeTeluguTeacher.name}`
              : 'Switched to English AI Teacher'
          );
          reconnectWithMode(nextMode);
        }
        return;
      }

      if (name === 'create_study_note') {
        const title = String(args.title || 'Live AI Study Note');
        const subject = String(args.subject || selectedSubject || 'General');
        const cues = String(args.cues || 'Key ideas from Live AI session');
        const body = String(args.body || '');
        const summary = String(args.summary || `Created live with ${activeTeacherTitle}`);
        onSaveAsNote({ title, subject, cues, body, summary });
        setNoteSavedFlag(true);
        window.setTimeout(() => setNoteSavedFlag(false), 3200);
        triggerToast(`Saved study note: "${title}"`);
        appendTranscript('action', `Saved Study Note: "${title}" (${subject})`);
        return;
      }

      if (name === 'toggle_theme') {
        const nextDark = args.theme !== 'light';
        onToggleDark(nextDark);
        triggerToast(nextDark ? 'Switched to Dark Theme' : 'Switched to Light Theme');
        appendTranscript('action', nextDark ? 'Theme → Dark Mode' : 'Theme → Light Mode');
        return;
      }

      if (name === 'update_lesson_context') {
        const subj = String(args.subject || '').trim();
        const topic = String(args.lessonTopic || '').trim();
        if (subj) setSelectedSubject(subj);
        if (topic) setLessonTopic(topic);
        triggerToast(`Lesson remembered: ${subj || selectedSubject}${topic ? ` · ${topic}` : ''}`);
        return;
      }

      if (name === 'generate_practice_quiz') {
        const topic = String(args.topic || lessonTopic || selectedSubject || 'Practice Quiz');
        const rawQs = Array.isArray(args.questions) ? args.questions : [];
        const qs: PracticeQuizQuestion[] = rawQs
          .map((q) => {
            const item = q as Partial<PracticeQuizQuestion>;
            return {
              question: String(item.question || '').trim(),
              hint: String(item.hint || 'Think about the core definition step by step.').trim(),
              answer: String(item.answer || '').trim(),
            };
          })
          .filter((q) => q.question.length > 0);
        if (qs.length > 0) {
          setActiveQuiz({ topic, questions: qs });
          setRevealedHints({});
          setRevealedAnswers({});
          triggerToast(`Practice quiz ready: ${topic} (${qs.length} questions)`);
          appendTranscript('action', `Generated ${qs.length}-question practice quiz: ${topic}`);
        }
      }
    },
    [
      activeTeacherTitle,
      activeTeluguTeacher.name,
      activeTeluguTeacher.teluguName,
      appendTranscript,
      lessonTopic,
      onNavigateTab,
      onSaveAsNote,
      onToggleDark,
      selectedSubject,
      stopCamera,
      teardownAudioAndSocket,
      triggerToast,
    ]
  );

  const startLiveSession = useCallback(
    async (overrideMode?: TeacherMode) => {
      stopNaturalVoice();
      teardownAudioAndSocket();
      setErrorBanner(null);
      setSessionSummary(null);
      setIsPaused(false);
      isPausedRef.current = false;
      setLiveState('connecting');

      const modeToUse: TeacherMode = overrideMode || teacherModeRef.current;
      if (overrideMode) {
        setTeacherMode(overrideMode);
        teacherModeRef.current = overrideMode;
      }

      const currentLock = getLockedVoiceSettings();
      const tePersona = getActiveTeluguTeacher(currentLock);
      const lockedVoice =
        modeToUse === 'telugu' ? currentLock.teluguVoiceName : currentLock.englishVoiceName;

      // 1. Request microphone permission
      let stream: MediaStream;
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('UNSUPPORTED');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: 1,
          },
          video: false,
        });
        micStreamRef.current = stream;
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Microphone permission denied. Please allow microphone access to start Live AI voice conversation.'
            : 'Unable to access microphone. Check your audio input device and browser permissions.';
        setErrorBanner(msg);
        setLiveState('error');
        return;
      }

      // 2. Open WebSocket to server-side Gemini Live bridge
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/live-ai`);
      wsRef.current = ws;

      // 3. Prepare 24kHz playback AudioContext (must be created/resumed during user gesture)
      try {
        const outCtx = createSafeAudioContext(24000);
        outputCtxRef.current = outCtx;
        const outAnalyser = outCtx.createAnalyser();
        outAnalyser.fftSize = 256;
        outAnalyser.connect(outCtx.destination);
        outputAnalyserRef.current = outAnalyser;
        nextStartTimeRef.current = outCtx.currentTime;
      } catch {
        // will be lazily created on first audio chunk
      }

      ws.onopen = () => {
        if (wsRef.current !== ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(
          JSON.stringify({
            type: 'start',
            config: {
              teacherMode: modeToUse,
              voiceName: lockedVoice,
              teluguTeacherName: `${tePersona.name} (${tePersona.teluguName})`,
              grade: selectedGrade,
              subject: selectedSubject,
              lessonTopic,
              studentName: studentName || 'Student',
              cartoonCharacterName: cartoonCharRef.current.name,
              cartoonCharacterStyle: cartoonCharRef.current.teachingStyle,
            },
          })
        );
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        const type = String(msg.type || '');

        if (type === 'ready') {
          setLiveState('listening');
          setCallSeconds((prev) => (overrideMode ? prev : 0));

          // Start 16kHz PCM mic capture
          try {
            const inCtx = createSafeAudioContext(16000);
            inputCtxRef.current = inCtx;
            const source = inCtx.createMediaStreamSource(stream);
            const inAnalyser = inCtx.createAnalyser();
            inAnalyser.fftSize = 256;
            const processor = inCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            source.connect(inAnalyser);
            inAnalyser.connect(processor);
            // Connect through silent gain to prevent local mic echo while keeping onaudioprocess active
            const silentGain = inCtx.createGain();
            silentGain.gain.value = 0;
            processor.connect(silentGain);
            silentGain.connect(inCtx.destination);
            inputAnalyserRef.current = inAnalyser;

            processor.onaudioprocess = (ev) => {
              if (isMutedRef.current || isPausedRef.current) return;
              if (ws.readyState !== WebSocket.OPEN) return;
              const rawChannel = ev.inputBuffer.getChannelData(0);
              const pcm16k = resampleTo16k(rawChannel, inCtx.sampleRate);
              const base64 = float32ToBase64Pcm16(pcm16k);
              ws.send(JSON.stringify({ type: 'audio', data: base64 }));
            };
          } catch {
            setErrorBanner('Microphone audio capture failed to initialize. Try refreshing the page.');
            setLiveState('error');
          }
          return;
        }

        if (type === 'audio' && typeof msg.data === 'string') {
          // Finalize any pending user transcript once AI starts responding
          if (liveInputAccumRef.current.trim()) {
            const userFinal = liveInputAccumRef.current.trim();
            liveInputAccumRef.current = '';
            setLiveInputText('');
            appendTranscript('user', userFinal);
          }
          schedulePcm24kChunk(msg.data);
          return;
        }

        if (type === 'input_transcript' && typeof msg.text === 'string') {
          liveInputAccumRef.current = `${liveInputAccumRef.current}${msg.text}`;
          setLiveInputText(liveInputAccumRef.current.trim());
          if (liveStateRef.current === 'listening') {
            setLiveState('thinking');
          }
          return;
        }

        if (type === 'output_transcript' && typeof msg.text === 'string') {
          liveOutputAccumRef.current = `${liveOutputAccumRef.current}${msg.text}`;
          setLiveOutputText(liveOutputAccumRef.current.trim());
          return;
        }

        if (type === 'interrupted') {
          flushOutputAudioQueue();
          if (liveOutputAccumRef.current.trim()) {
            appendTranscript(
              'assistant',
              `${liveOutputAccumRef.current.trim()} …`,
              modeToUse === 'telugu' ? tePersona.name : 'English Teacher'
            );
            liveOutputAccumRef.current = '';
            setLiveOutputText('');
          }
          setLiveState(isPausedRef.current ? 'paused' : 'listening');
          return;
        }

        if (type === 'turn_complete') {
          if (liveInputAccumRef.current.trim()) {
            const userFinal = liveInputAccumRef.current.trim();
            liveInputAccumRef.current = '';
            setLiveInputText('');
            appendTranscript('user', userFinal);

            // Instant safety-net local parser for direct theme commands
            if (userFinal !== lastLocalCmdRef.current) {
              const local = matchInstantVoiceCommand(userFinal);
              if (local?.action.type === 'theme' && local.action.theme) {
                lastLocalCmdRef.current = userFinal;
                onToggleDark(local.action.theme === 'toggle' ? !isDark : local.action.theme === 'dark');
              }
            }
          }
          if (liveOutputAccumRef.current.trim()) {
            appendTranscript(
              'assistant',
              liveOutputAccumRef.current.trim(),
              modeToUse === 'telugu' ? tePersona.name : 'English Teacher'
            );
            liveOutputAccumRef.current = '';
            setLiveOutputText('');
          }
          if (activeSourcesRef.current.size === 0 && !isPausedRef.current) {
            setLiveState('listening');
          }
          return;
        }

        if (type === 'tool_action' && typeof msg.name === 'string') {
          handleToolAction(
            msg.name,
            (msg.args && typeof msg.args === 'object' ? msg.args : {}) as Record<string, unknown>,
            (nextMode) => {
              void startLiveSession(nextMode);
            }
          );
          return;
        }

        if (type === 'error') {
          const code = String(msg.code || '');
          const message = String(msg.message || 'Live AI session failed.');
          setErrorBanner(
            code === 'QUOTA_EXCEEDED'
              ? 'Live AI voice quota reached for the current API key. Please check your plan/billing or try again shortly.'
              : message
          );
          teardownAudioAndSocket();
          setLiveState('error');
          return;
        }

        if (type === 'session_closed') {
          if (liveStateRef.current !== 'idle' && liveStateRef.current !== 'error') {
            teardownAudioAndSocket();
            setLiveState('idle');
          }
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;
        setErrorBanner('Live AI WebSocket connection error. Check your network and try again.');
        teardownAudioAndSocket();
        setLiveState('error');
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          wsRef.current = null;
          if (liveStateRef.current !== 'idle' && liveStateRef.current !== 'error') {
            setLiveState('idle');
          }
        }
      };
    },
    [
      appendTranscript,
      createSafeAudioContext,
      flushOutputAudioQueue,
      handleToolAction,
      lessonTopic,
      onToggleDark,
      schedulePcm24kChunk,
      selectedGrade,
      selectedSubject,
      studentName,
      teardownAudioAndSocket,
    ]
  );

  const handleGenerateSummary = useCallback(
    async (itemsOverride?: TranscriptEntry[]) => {
      const source = (itemsOverride || transcript).filter(
        (m) => m.role === 'user' || m.role === 'assistant'
      );
      if (source.length === 0) {
        triggerToast('Have a short conversation first to generate a session summary.');
        return;
      }
      setIsSummarizing(true);
      try {
        const resp = await fetch('/api/live-ai/summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            transcript: source,
            grade: selectedGrade,
            subject: selectedSubject,
            lessonTopic,
            teacherMode,
          }),
        });
        if (!resp.ok) {
          const err = (await resp.json().catch(() => ({}))) as { error?: string };
          throw new Error(err.error || 'Could not generate summary.');
        }
        const data = (await resp.json()) as SessionSummaryData;
        setSessionSummary(data);
        if (data.practiceQuestions?.length) {
          setActiveQuiz({
            topic: data.title || lessonTopic || selectedSubject,
            questions: data.practiceQuestions,
          });
          setRevealedHints({});
          setRevealedAnswers({});
        }
      } catch (err) {
        triggerToast(err instanceof Error ? err.message : 'Summary failed.');
      } finally {
        setIsSummarizing(false);
      }
    },
    [lessonTopic, selectedGrade, selectedSubject, teacherMode, transcript, triggerToast]
  );

  const handleEndCall = useCallback(() => {
    const finalTranscript = [...transcript];
    if (liveInputAccumRef.current.trim()) {
      finalTranscript.push({
        id: `${Date.now()}-u`,
        role: 'user',
        text: liveInputAccumRef.current.trim(),
        timestamp: formatNowTime(),
      });
      liveInputAccumRef.current = '';
      setLiveInputText('');
    }
    if (liveOutputAccumRef.current.trim()) {
      finalTranscript.push({
        id: `${Date.now()}-a`,
        role: 'assistant',
        text: liveOutputAccumRef.current.trim(),
        timestamp: formatNowTime(),
      });
      liveOutputAccumRef.current = '';
      setLiveOutputText('');
    }
    setTranscript(finalTranscript);

    teardownAudioAndSocket();
    stopCamera();
    setIsPaused(false);
    setIsMuted(false);
    setLiveState('idle');

    // Automatically generate post-session learning summary if real turns occurred
    const meaningfulTurns = finalTranscript.filter(
      (m) => m.role === 'user' || m.role === 'assistant'
    );
    if (meaningfulTurns.length >= 2) {
      void handleGenerateSummary(finalTranscript);
    }
  }, [handleGenerateSummary, stopCamera, teardownAudioAndSocket, transcript]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      teardownAudioAndSocket();
      stopCamera();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [stopCamera, teardownAudioAndSocket]);

  const handleSwitchTeacher = (nextMode: TeacherMode) => {
    if (nextMode === teacherMode) return;
    setTeacherMode(nextMode);
    teacherModeRef.current = nextMode;
    updateLockedVoiceSettings({ activeTeacherTrack: nextMode });
    if (liveState !== 'idle' && liveState !== 'error') {
      void startLiveSession(nextMode);
    }
  };

  const handleSelectTeluguPersona = (id: TeluguTeacherPersonaId) => {
    const persona = TELUGU_TEACHER_PERSONAS.find((p) => p.id === id);
    if (!persona) return;
    updateLockedVoiceSettings(
      {
        teluguTeacherId: id,
        teluguVoiceName: voiceSettings.voiceLocked ? voiceSettings.teluguVoiceName : persona.defaultVoice,
      },
      { userExplicitChange: !voiceSettings.voiceLocked }
    );
    if (teacherMode === 'telugu' && liveState !== 'idle' && liveState !== 'error') {
      void startLiveSession('telugu');
    }
  };

  const handlePushContextUpdate = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: 'context_update',
        config: {
          teacherMode: teacherModeRef.current,
          teluguTeacherName: `${activeTeluguTeacher.name} (${activeTeluguTeacher.teluguName})`,
          grade: selectedGrade,
          subject: selectedSubject,
          lessonTopic,
          studentName: studentName || 'Student',
          cartoonCharacterName: cartoonCharRef.current.name,
          cartoonCharacterStyle: cartoonCharRef.current.teachingStyle,
        },
      })
    );
    triggerToast(`Updated lesson memory: ${cartoonCharRef.current.name} · ${selectedGrade} · ${selectedSubject}`);
  }, [activeTeluguTeacher, lessonTopic, selectedGrade, selectedSubject, studentName, triggerToast]);

  const handleSelectCartoonCharacter = useCallback(
    (char: CartoonTeacherCharacter) => {
      const updated = setSelectedCartoonCharacterId(char.id);
      setCartoonChar(updated);
      cartoonCharRef.current = updated;
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'context_update',
            config: {
              teacherMode: teacherModeRef.current,
              teluguTeacherName: `${activeTeluguTeacher.name} (${activeTeluguTeacher.teluguName})`,
              grade: selectedGrade,
              subject: selectedSubject,
              lessonTopic,
              studentName: studentName || 'Student',
              cartoonCharacterName: updated.name,
              cartoonCharacterStyle: updated.teachingStyle,
            },
          })
        );
        triggerToast(`Live AI Cartoon Guide switched to ${updated.name}`);
      } else {
        triggerToast(`${updated.name} ready to explain your Live AI lessons!`);
      }
    },
    [activeTeluguTeacher, lessonTopic, selectedGrade, selectedSubject, studentName, triggerToast]
  );

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      const next = !prev;
      isPausedRef.current = next;
      if (next) {
        flushOutputAudioQueue();
        if (outputCtxRef.current?.state === 'running') {
          void outputCtxRef.current.suspend();
        }
        setLiveState('paused');
      } else {
        if (outputCtxRef.current?.state === 'suspended') {
          void outputCtxRef.current.resume();
        }
        setLiveState('listening');
      }
      return next;
    });
  };

  const handleInterruptAi = () => {
    flushOutputAudioQueue();
    setLiveState(isPausedRef.current ? 'paused' : 'listening');
    triggerToast('Interrupted AI — listening to you now.');
  };

  const handleSendText = (customText?: string) => {
    const text = (customText ?? typedMessage).trim();
    if (!text) return;
    if (!customText) setTypedMessage('');

    // If not live yet, check local instant navigation first
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      const local = matchInstantVoiceCommand(text);
      if (local?.action.type === 'navigate' && local.action.targetTab) {
        triggerToast(local.reply);
        onNavigateTab(local.action.targetTab);
        return;
      }
      if (local?.action.type === 'theme' && local.action.theme) {
        onToggleDark(local.action.theme === 'toggle' ? !isDark : local.action.theme === 'dark');
        triggerToast(local.reply);
        return;
      }
      if (local?.action.type === 'settings') {
        onOpenSettings();
        return;
      }
      triggerToast('Start the Live AI call first to send voice or text prompts.');
      return;
    }

    flushOutputAudioQueue();
    appendTranscript('user', text);
    setLiveState('thinking');
    ws.send(JSON.stringify({ type: 'text', text }));
  };

  const handleExplainCameraNow = () => {
    if (!cameraOn) {
      void startCamera();
      return;
    }
    const sent = captureAndSendCameraFrame();
    if (!sent) {
      triggerToast('Start the Live AI call first so your teacher can view the camera.');
      return;
    }
    handleSendText(
      teacherMode === 'telugu'
        ? 'నా కెమెరాలో కనిపిస్తున్న ప్రశ్న లేదా చిత్రాన్ని తెలుగులో దశలవారీగా వివరించండి.'
        : 'Please look at my camera and explain the visible question, diagram, or page step by step.'
    );
  };

  const handleSaveSummaryToNotes = () => {
    if (!sessionSummary) return;
    onSaveAsNote({
      title: sessionSummary.title || `${selectedSubject} Live AI Recap`,
      subject: selectedSubject,
      cues: sessionSummary.cues || sessionSummary.keyPoints.slice(0, 4).join('\n'),
      body: [
        sessionSummary.summary,
        '',
        'Key Points:',
        ...sessionSummary.keyPoints.map((p) => `• ${p}`),
        '',
        'Next Steps:',
        ...sessionSummary.nextSteps.map((s) => `• ${s}`),
      ].join('\n'),
      summary: sessionSummary.summary.slice(0, 320),
    });
    setNoteSavedFlag(true);
    window.setTimeout(() => setNoteSavedFlag(false), 3200);
    triggerToast('Session summary saved to Notes!');
  };

  // --- 60fps Animated AI Orb + Real-Time Audio Waveform Canvas Loop ---
  useEffect(() => {
    let rafId = 0;
    const freqBuf = new Uint8Array(64);
    const waveBuf = new Uint8Array(128);

    const draw = (time: number) => {
      const state = liveStateRef.current;
      const isTe = teacherModeRef.current === 'telugu';

      // Sample real audio amplitude from active AnalyserNode
      let targetLevel = 0.04;
      const activeAnalyser =
        state === 'speaking'
          ? outputAnalyserRef.current
          : state === 'listening' && !isMutedRef.current
          ? inputAnalyserRef.current
          : null;

      if (activeAnalyser) {
        activeAnalyser.getByteFrequencyData(freqBuf);
        let sum = 0;
        for (let i = 0; i < freqBuf.length; i++) sum += freqBuf[i];
        targetLevel = Math.min(1, sum / (freqBuf.length * 110));
      } else if (state === 'thinking' || state === 'connecting') {
        targetLevel = 0.25 + Math.sin(time * 0.006) * 0.12;
      } else if (state === 'idle') {
        targetLevel = 0.08 + Math.sin(time * 0.002) * 0.03;
      }

      voiceLevelRef.current += (targetLevel - voiceLevelRef.current) * 0.18;
      const lvl = voiceLevelRef.current;

      // 1. Draw Animated AI Orb
      const orbCanvas = orbCanvasRef.current;
      if (orbCanvas) {
        const ctx = orbCanvas.getContext('2d');
        if (ctx) {
          const w = orbCanvas.width;
          const h = orbCanvas.height;
          const cx = w / 2;
          const cy = h / 2;
          ctx.clearRect(0, 0, w, h);

          const baseR = Math.min(w, h) * 0.28 + lvl * 28;
          const primary =
            state === 'error'
              ? 'rgba(239,68,68,'
              : state === 'paused'
              ? 'rgba(100,116,139,'
              : state === 'thinking'
              ? 'rgba(245,158,11,'
              : isTe
              ? 'rgba(13,148,136,'
              : 'rgba(79,70,229,';
          const secondary =
            state === 'error'
              ? 'rgba(244,63,94,'
              : state === 'thinking'
              ? 'rgba(251,191,36,'
              : isTe
              ? 'rgba(16,185,129,'
              : 'rgba(6,182,212,';

          // Outer ambient halo
          const halo = ctx.createRadialGradient(cx, cy, baseR * 0.35, cx, cy, baseR * 1.65);
          halo.addColorStop(0, `${primary}${0.32 + lvl * 0.28})`);
          halo.addColorStop(0.55, `${secondary}${0.14 + lvl * 0.16})`);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR * 1.65, 0, Math.PI * 2);
          ctx.fill();

          // Orbiting harmonic rings
          for (let ring = 0; ring < 2; ring++) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(time * (ring === 0 ? 0.0007 : -0.0005) + ring);
            ctx.strokeStyle = `${ring === 0 ? secondary : primary}${0.25 + lvl * 0.35})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            const steps = 64;
            for (let i = 0; i <= steps; i++) {
              const a = (i / steps) * Math.PI * 2;
              const wobble =
                Math.sin(a * (3 + ring) + time * 0.003 * (ring === 0 ? 1 : -1)) *
                (4 + lvl * 16);
              const r = baseR + 14 + ring * 12 + wobble;
              const x = Math.cos(a) * r;
              const y = Math.sin(a) * r;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
          }

          // Core fluid sphere
          const lx = cx - baseR * 0.28 + Math.cos(time * 0.0014) * 10;
          const ly = cy - baseR * 0.28 + Math.sin(time * 0.0017) * 10;
          const core = ctx.createRadialGradient(lx, ly, baseR * 0.08, cx, cy, baseR);
          core.addColorStop(0, 'rgba(255,255,255,0.92)');
          core.addColorStop(0.28, `${secondary}0.95)`);
          core.addColorStop(0.75, `${primary}0.96)`);
          core.addColorStop(1, isDark ? 'rgba(15,23,42,0.9)' : 'rgba(30,41,59,0.85)');

          ctx.fillStyle = core;
          ctx.beginPath();
          const pts = 72;
          for (let i = 0; i <= pts; i++) {
            const a = (i / pts) * Math.PI * 2;
            const morph =
              Math.sin(a * 3 + time * 0.0035) * (2.5 + lvl * 11) +
              Math.cos(a * 5 - time * 0.0028) * (1.5 + lvl * 6);
            const r = baseR + morph;
            const x = cx + Math.cos(a) * r;
            const y = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      // 2. Draw Real-Time Audio Waveform Bars
      const waveCanvas = waveCanvasRef.current;
      if (waveCanvas) {
        const ctx = waveCanvas.getContext('2d');
        if (ctx) {
          const w = waveCanvas.width;
          const h = waveCanvas.height;
          ctx.clearRect(0, 0, w, h);

          const barCount = 36;
          const gap = 4;
          const barW = (w - gap * (barCount - 1)) / barCount;

          if (activeAnalyser) {
            activeAnalyser.getByteTimeDomainData(waveBuf);
          }

          for (let i = 0; i < barCount; i++) {
            const centerWeight = 1 - Math.abs((i / (barCount - 1)) * 2 - 1) * 0.65;
            let amp = 0.08;
            if (activeAnalyser) {
              const sampleIdx = Math.floor((i / barCount) * waveBuf.length);
              const deviation = Math.abs(waveBuf[sampleIdx] - 128) / 128;
              amp = Math.max(0.09, Math.min(1, deviation * 2.8 * centerWeight + lvl * 0.45));
            } else if (state === 'thinking' || state === 'connecting') {
              amp = (0.2 + 0.35 * Math.abs(Math.sin(time * 0.007 + i * 0.35))) * centerWeight;
            } else if (state === 'idle') {
              amp = (0.1 + 0.07 * Math.sin(time * 0.003 + i * 0.3)) * centerWeight;
            } else {
              amp = 0.07;
            }

            const barH = Math.max(4, amp * (h - 8));
            const x = i * (barW + gap);
            const y = (h - barH) / 2;

            const grad = ctx.createLinearGradient(0, y, 0, y + barH);
            if (state === 'thinking') {
              grad.addColorStop(0, '#fbbf24');
              grad.addColorStop(1, '#f59e0b');
            } else if (isTe) {
              grad.addColorStop(0, '#2dd4bf');
              grad.addColorStop(1, '#0d9488');
            } else {
              grad.addColorStop(0, '#38bdf8');
              grad.addColorStop(1, '#6366f1');
            }
            ctx.fillStyle = state === 'paused' ? (isDark ? '#475569' : '#94a3b8') : grad;
            ctx.beginPath();
            ctx.roundRect(x, y, barW, barH, barW / 2);
            ctx.fill();
          }
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [isDark]);

  const isCallActive =
    liveState === 'connecting' ||
    liveState === 'listening' ||
    liveState === 'thinking' ||
    liveState === 'speaking' ||
    liveState === 'paused';

  const statusMeta = useMemo(() => {
    switch (liveState) {
      case 'connecting':
        return { label: 'Connecting...', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-600 dark:text-amber-300' };
      case 'listening':
        return {
          label: isMuted ? 'Mic Muted' : teacherMode === 'telugu' ? 'వింటున్నాను · Listening' : 'Listening live',
          dot: isMuted ? 'bg-slate-400' : 'bg-emerald-500 animate-pulse',
          text: isMuted ? 'text-slate-500 dark:text-slate-400' : 'text-emerald-600 dark:text-emerald-300',
        };
      case 'thinking':
        return {
          label: teacherMode === 'telugu' ? 'ఆలోచిస్తున్నాను · Thinking' : 'Thinking...',
          dot: 'bg-amber-500 animate-ping',
          text: 'text-amber-600 dark:text-amber-300',
        };
      case 'speaking':
        return {
          label: teacherMode === 'telugu' ? 'మాట్లాడుతున్నాను · Speaking' : 'Speaking · Interrupt anytime',
          dot: teacherMode === 'telugu' ? 'bg-teal-500 animate-pulse' : 'bg-indigo-500 animate-pulse',
          text: teacherMode === 'telugu' ? 'text-teal-600 dark:text-teal-300' : 'text-indigo-600 dark:text-indigo-300',
        };
      case 'paused':
        return { label: 'Paused', dot: 'bg-slate-400', text: 'text-slate-600 dark:text-slate-300' };
      case 'error':
        return { label: 'Disconnected', dot: 'bg-rose-500', text: 'text-rose-600 dark:text-rose-400' };
      default:
        return {
          label: teacherMode === 'telugu' ? 'సిద్ధంగా ఉంది · Ready' : 'Ready to start',
          dot: 'bg-slate-400',
          text: 'text-slate-600 dark:text-slate-400',
        };
    }
  }, [isMuted, liveState, teacherMode]);

  const formattedDuration = `${String(Math.floor(callSeconds / 60)).padStart(2, '0')}:${String(
    callSeconds % 60
  ).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      {/* Top Control & Teacher Selector Bar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Teacher Mode Switcher (Separate Locked English & Telugu Voices) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => handleSwitchTeacher('english')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  teacherMode === 'english'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                <span>EN · English Teacher</span>
                <span className="text-[10px] opacity-80">({voiceSettings.englishVoiceName})</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTeacher('telugu')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  teacherMode === 'telugu'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
                }`}
              >
                <span>తె · తెలుగు టీచర్</span>
                <span className="text-[10px] opacity-80">({voiceSettings.teluguVoiceName})</span>
              </button>
            </div>

            {teacherMode === 'telugu' && (
              <div className="inline-flex p-1 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/70">
                {TELUGU_TEACHER_PERSONAS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectTeluguPersona(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      voiceSettings.teluguTeacherId === p.id
                        ? 'bg-teal-600 text-white'
                        : 'text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50'
                    }`}
                  >
                    {p.teluguName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Voice Lock Indicator + Lesson Context Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              title="Voice permanently locked across the app. Click to manage in Studio Settings."
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <Lock className="w-3 h-3 text-emerald-500" />
              <span>
                {activeLockedVoice} {voiceSettings.voiceLocked ? 'Locked' : 'Unlocked'}
              </span>
              <Settings className="w-3 h-3 opacity-60" />
            </button>

            <button
              type="button"
              onClick={() => setShowLessonBar((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
              <span>
                {selectedGrade} · {selectedSubject}
              </span>
              {showLessonBar ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-slate-800/80">
          <CartoonCharacterPicker
            selectedId={cartoonChar.id}
            onSelect={handleSelectCartoonCharacter}
            compact
            label="Cartoon Lesson Explainers in Live AI (All 25 Characters)"
          />
        </div>

        {/* Collapsible Grade / Subject / Lesson Topic Memory Bar */}
        {showLessonBar && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <select
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
              aria-label="School Grade"
              className="px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {GRADE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Subject"
              className="px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={lessonTopic}
              onChange={(e) => setLessonTopic(e.target.value)}
              placeholder="Current chapter or topic (e.g. Quadratic Equations)"
              className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={handlePushContextUpdate}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              {isCallActive ? 'Update Live Memory' : 'Save Lesson Context'}
            </button>
          </div>
        )}
      </div>

      {/* Action Toast & Error Banner */}
      {actionToast && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {errorBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs">
          <div className="flex items-start gap-2 min-w-0">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void startLiveSession()}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold"
            >
              Retry Live AI
            </button>
          </div>
        </div>
      )}

      {/* Main Split Workspace: Futuristic Live Orb Stage + Smart Transcript/Quiz Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: Live Voice Orb, Waveform, Camera AI & Call Controls */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-b from-slate-50 via-white to-indigo-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30 p-5 sm:p-6 flex flex-col justify-between min-h-[540px] relative overflow-hidden shadow-sm">
          {/* Status Header */}
          <div className="flex items-center justify-between gap-2 z-10">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${statusMeta.dot}`} />
              <span className={`text-xs font-semibold ${statusMeta.text}`}>{statusMeta.label}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {lessonTopic && (
                <span className="hidden sm:inline px-2.5 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium truncate max-w-[200px]">
                  {lessonTopic}
                </span>
              )}
              {isCallActive && (
                <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                  {formattedDuration}
                </span>
              )}
            </div>
          </div>

          {/* Center Orb + Optional Live Camera Preview */}
          <div className="my-4 flex flex-col items-center justify-center gap-3 z-10">
            {cameraOn ? (
              <div className="w-full max-w-md rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-black relative shadow-lg">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-56 sm:h-64 object-cover"
                />
                <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur text-white text-[11px] font-semibold flex items-center gap-1.5">
                  <Radio className="w-3 h-3 text-rose-400 animate-pulse" />
                  <span>{isCallActive ? 'Streaming to AI · 1 FPS' : 'Camera Preview Ready'}</span>
                </div>
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = cameraFacing === 'environment' ? 'user' : 'environment';
                      setCameraFacing(next);
                      void startCamera(next);
                    }}
                    title="Flip camera"
                    className="p-1.5 rounded-lg bg-black/65 hover:bg-black/80 text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    title="Turn camera off"
                    className="p-1.5 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white"
                  >
                    <CameraOff className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="absolute bottom-2.5 inset-x-2.5 flex justify-center">
                  <button
                    type="button"
                    onClick={handleExplainCameraNow}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600/95 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md flex items-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>
                      {teacherMode === 'telugu' ? 'దీన్ని వివరించండి' : 'Explain What You See'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative flex flex-col sm:flex-row items-center justify-center gap-4">
                <div className="flex flex-col items-center gap-1.5">
                  <CartoonCharacterAvatar
                    character={cartoonChar}
                    mode="full"
                    size="xl"
                    speaking={liveState === 'speaking' && !isPaused}
                  />
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 border border-amber-300/70 dark:border-amber-700/60 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                    {teacherMode === 'telugu' ? cartoonChar.teluguName : cartoonChar.name}
                  </span>
                </div>
                <div className="relative flex items-center justify-center">
                  <canvas
                    ref={orbCanvasRef}
                    width={280}
                    height={280}
                    className="w-48 h-48 sm:w-56 sm:h-56"
                  />
                  {!isCallActive && (
                    <button
                      type="button"
                      onClick={() => void startLiveSession()}
                      className="absolute px-5 py-2.5 rounded-2xl bg-slate-900/85 dark:bg-white/90 text-white dark:text-slate-900 text-xs font-bold shadow-xl hover:scale-105 active:scale-95 transition-transform flex items-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{teacherMode === 'telugu' ? 'లైవ్ AI ప్రారంభించండి' : 'Start Live AI'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {cameraError && (
              <p className="text-xs text-rose-600 dark:text-rose-400 text-center max-w-sm">
                {cameraError}
              </p>
            )}

            <div className="text-center space-y-1">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                {activeTeacherTitle} · with {cartoonChar.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                {teacherMode === 'telugu'
                  ? `${cartoonChar.teluguName}తో సహజంగా తెలుగులో మాట్లాడండి, సందేహాలు అడగండి లేదా పుస్తకాన్ని కెమెరాలో చూపించండి.`
                  : `${cartoonChar.role} — ${cartoonChar.specialty}. Speak naturally or show your textbook on camera.`}
              </p>
            </div>

            {/* Real-Time Animated Audio Waveform */}
            <canvas
              ref={waveCanvasRef}
              width={420}
              height={54}
              className="w-full max-w-md h-12"
            />
          </div>

          {/* Live Call Controls Dock */}
          <div className="space-y-3 z-10">
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {!isCallActive ? (
                <button
                  type="button"
                  onClick={() => void startLiveSession()}
                  className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-95 ${
                    teacherMode === 'telugu'
                      ? 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:brightness-110'
                      : 'bg-gradient-to-r from-indigo-600 to-cyan-600 hover:brightness-110'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                  <span>
                    {teacherMode === 'telugu' ? 'లైవ్ కాల్ ప్రారంభించండి' : 'Start Live Conversation'}
                  </span>
                </button>
              ) : (
                <>
                  {/* Mute / Unmute */}
                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-colors ${
                      isMuted
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>

                  {/* Pause / Resume */}
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    title={isPaused ? 'Resume Session' : 'Pause Session'}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center border transition-colors ${
                      isPaused
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                  </button>

                  {/* Interrupt AI Button (while speaking) */}
                  {liveState === 'speaking' && (
                    <button
                      type="button"
                      onClick={handleInterruptAi}
                      title="Interrupt AI immediately"
                      className="px-4 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-200 dark:hover:bg-amber-900/80 transition-colors"
                    >
                      <Hand className="w-4 h-4" />
                      <span>Interrupt</span>
                    </button>
                  )}

                  {/* End Call */}
                  <button
                    type="button"
                    onClick={handleEndCall}
                    title="End Live Conversation"
                    className="px-5 h-12 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-colors"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>End Call</span>
                  </button>
                </>
              )}

              {/* Camera On / Off (permission requested ONLY on click) */}
              <button
                type="button"
                onClick={() => (cameraOn ? stopCamera() : void startCamera())}
                title={cameraOn ? 'Turn Camera Off' : 'Share Camera with AI'}
                className={`px-3.5 h-12 rounded-2xl flex items-center gap-2 border text-xs font-semibold transition-colors ${
                  cameraOn
                    ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {cameraOn ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
                <span className="hidden sm:inline">{cameraOn ? 'Camera Off' : 'Live Camera'}</span>
              </button>
            </div>

            {/* Quick Voice Command & Smart Learning Chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {QUICK_VOICE_COMMANDS.map((cmd) => (
                <button
                  key={cmd.label}
                  type="button"
                  onClick={() => {
                    if (cmd.directTab && !isCallActive) {
                      onNavigateTab(cmd.directTab);
                    } else {
                      handleSendText(cmd.prompt);
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors"
                >
                  {teacherMode === 'telugu' ? cmd.teLabel : cmd.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Live Transcript, Interactive Quiz (with Hints!) & Session Summary */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-[540px] max-h-[680px] shadow-sm overflow-hidden">
          {/* Panel Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-indigo-500" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Live Transcript & Smart Notes
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isSummarizing || transcript.length === 0}
                onClick={() => void handleGenerateSummary()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 disabled:opacity-40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
              >
                {isSummarizing ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <FileText className="w-3 h-3" />
                )}
                <span>Summary</span>
              </button>
              {transcript.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setTranscript([]);
                    setSessionSummary(null);
                    setActiveQuiz(null);
                  }}
                  title="Clear transcript"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {/* Post-Session Learning Summary Card */}
            {sessionSummary && (
              <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                      Session Summary
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {sessionSummary.title}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveSummaryToNotes}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold shrink-0"
                  >
                    {noteSavedFlag ? <Check className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
                    <span>{noteSavedFlag ? 'Saved' : 'Save Note'}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {sessionSummary.summary}
                </p>
                {sessionSummary.keyPoints.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                    {sessionSummary.keyPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Interactive Practice Quiz Card (Hints before Answers!) */}
            {activeQuiz && (
              <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Quiz · {activeQuiz.topic}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveQuiz(null)}
                    className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Dismiss
                  </button>
                </div>
                {activeQuiz.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900 p-2.5 space-y-1.5"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Q{idx + 1}. {q.question}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200"
                      >
                        <Lightbulb className="w-3 h-3" />
                        <span>{revealedHints[idx] ? 'Hide Hint' : 'Show Hint'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200"
                      >
                        <Eye className="w-3 h-3" />
                        <span>{revealedAnswers[idx] ? 'Hide Answer' : 'Reveal Answer'}</span>
                      </button>
                    </div>
                    {revealedHints[idx] && (
                      <p className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-2.5 py-1.5">
                        Hint: {q.hint}
                      </p>
                    )}
                    {revealedAnswers[idx] && (
                      <p className="text-[11px] text-emerald-900 dark:text-emerald-100 bg-emerald-50 dark:bg-emerald-950/50 rounded-lg px-2.5 py-1.5 font-medium">
                        Answer: {q.answer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Empty State */}
            {transcript.length === 0 && !liveInputText && !liveOutputText && !sessionSummary && (
              <div className="py-10 text-center space-y-2.5 px-3">
                <div className="w-11 h-11 rounded-2xl mx-auto bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
                  <Sparkles className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {teacherMode === 'telugu'
                    ? 'మీ లైవ్ తెలుగు AI టీచర్ సిద్ధంగా ఉన్నారు'
                    : 'Your Live AI Teacher is Ready'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Try saying: <span className="font-medium text-slate-700 dark:text-slate-200">“Explain Newton’s laws step by step”</span>,{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-200">“Open chess”</span>,{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-200">“Start typing game”</span>, or{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-200">“Create my study notes”</span>.
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 pt-1">
                  Guided by Principal Chinnaji Varma &amp; IT Guide Triveni Madam · AP Model School, Sompeta
                </p>
              </div>
            )}

            {/* Conversation Messages */}
            {transcript.map((entry) => {
              if (entry.role === 'action') {
                return (
                  <div key={entry.id} className="flex justify-center">
                    <span className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold border border-slate-200 dark:border-slate-700">
                      ⚡ {entry.text}
                    </span>
                  </div>
                );
              }
              const isUser = entry.role === 'user';
              return (
                <div key={entry.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-br-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {!isUser && entry.teacherLabel && (
                      <div className="text-[10px] font-bold opacity-70 mb-0.5">
                        {entry.teacherLabel}
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{entry.text}</p>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 px-1">{entry.timestamp}</span>
                </div>
              );
            })}

            {/* Live Streaming User Caption */}
            {liveInputText && (
              <div className="flex justify-end">
                <div className="max-w-[88%] rounded-2xl rounded-br-sm px-3.5 py-2 text-xs bg-indigo-500/80 text-white italic">
                  {liveInputText}
                </div>
              </div>
            )}

            {/* Live Streaming AI Caption */}
            {liveOutputText && (
              <div className="flex justify-start">
                <div className="max-w-[88%] rounded-2xl rounded-bl-sm px-3.5 py-2 text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-indigo-200 dark:border-indigo-800/60">
                  {liveOutputText}
                  <span className="inline-block w-1.5 h-3 ml-1 bg-indigo-500 animate-pulse align-middle" />
                </div>
              </div>
            )}

            <div ref={transcriptEndRef} />
          </div>

          {/* Typed Prompt Bar (inside Live Session or direct command) */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendText();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-slate-50/70 dark:bg-slate-950/40"
          >
            <input
              type="text"
              value={typedMessage}
              onChange={(e) => setTypedMessage(e.target.value)}
              placeholder={
                isCallActive
                  ? teacherMode === 'telugu'
                    ? 'ప్రశ్న లేదా కమాండ్ టైప్ చేయండి...'
                    : 'Type a question or app command...'
                  : 'Start Live AI call, or type a command (e.g. "open chess")'
              }
              className="flex-1 px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={!typedMessage.trim()}
              aria-label="Send message"
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

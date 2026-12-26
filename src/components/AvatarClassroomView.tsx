import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  GraduationCap,
  History,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';
import {
  pauseNaturalVoice,
  resumeNaturalVoice,
  speakClearVoice,
  stopNaturalVoice,
} from '../services/naturalVoiceService';
import { getLockedVoiceSettings, LockedVoiceSpeed } from '../services/voiceLockService';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  AVATAR_TEACHER_PROFILES,
  AvatarExpression,
  AvatarFlashcardSeed,
  AvatarLessonPlan,
  AvatarStudentStats,
  AvatarTeacherId,
  CLASSROOM_SUBJECTS,
  computeAvatarBadges,
  createStarterLesson,
  deleteLessonFromHistory,
  loadAvatarStats,
  loadLessonHistory,
  QUICK_TOPIC_PRESETS,
  saveLessonToHistory,
  updateAvatarStats,
} from '../services/avatarLessonService';
import { AvatarCameraPreset, Teacher3DStage } from './Teacher3DStage';
import {
  ClarificationBoardNote,
  InteractiveWhiteboardCanvas,
} from './InteractiveWhiteboardCanvas';
import {
  CartoonTeacherCharacter,
  getCartoonCharacterById,
  getSelectedCartoonCharacterId,
  setSelectedCartoonCharacterId,
  subscribeCartoonCharacterChange,
} from '../data/cartoonCharacters';
import { CartoonCharacterAvatar } from './CartoonCharacterAvatar';
import { CartoonCharacterPicker } from './CartoonCharacterPicker';

interface AvatarClassroomViewProps {
  language: LanguageCode;
  grade?: string;
  initialSubject?: string;
  onNavigateTab?: (tab: ActiveTab) => void;
  onSaveAsNote?: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
  onSaveFlashcards?: (payload: {
    deckTitle: string;
    subject: string;
    description: string;
    language: 'en' | 'te' | 'bilingual';
    cards: AvatarFlashcardSeed[];
  }) => void;
  onAwardCoins?: (amount: number) => void;
}

interface MistakeAnalysis {
  isCorrect: boolean;
  scoreOutOf10: number;
  detectedMisconception: string;
  stepByStepAnalysis: string[];
  correctedSolution: string;
  encouragementTip: string;
  similarPracticeProblems: Array<string | { problem: string; answer: string }>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type ClassroomSubTab = 'classroom' | 'quiz' | 'history' | 'mistake-detector';

export function AvatarClassroomView({
  language,
  grade = 'Class 10',
  initialSubject = 'Physics',
  onNavigateTab,
  onSaveAsNote,
  onSaveFlashcards,
  onAwardCoins,
}: AvatarClassroomViewProps) {
  const { awardPoints } = useFirebase();

  const initialLangMode: 'en' | 'te' | 'bilingual' = language === 'te' ? 'te' : 'en';

  const [subTab, setSubTab] = useState<ClassroomSubTab>('classroom');
  const [lessonLang, setLessonLang] = useState<'en' | 'te' | 'bilingual'>(initialLangMode);
  const [teacherId, setTeacherId] = useState<AvatarTeacherId>(
    language === 'te' ? 'te-female' : 'en-female'
  );
  const [subject, setSubject] = useState<string>(initialSubject);
  const [topicInput, setTopicInput] = useState<string>('');
  const [cameraPreset, setCameraPreset] = useState<AvatarCameraPreset>('classroom');

  // Voice & Playback controls (respecting Permanent Voice Lock)
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [speechSpeed, setSpeechSpeed] = useState<LockedVoiceSpeed>('normal');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [overrideExpression, setOverrideExpression] = useState<AvatarExpression | null>(null);
  const [liveCaption, setLiveCaption] = useState<string>('');
  const [lockedVoiceInfo, setLockedVoiceInfo] = useState(() => getLockedVoiceSettings());

  // Lesson & Step State
  const [lesson, setLesson] = useState<AvatarLessonPlan>(() =>
    createStarterLesson(initialLangMode)
  );
  const [stepIdx, setStepIdx] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([0]);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Live Interrupt / Ask Teacher (Voice + Text)
  const [askInput, setAskInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [micStatusMsg, setMicStatusMsg] = useState<string | null>(null);
  const [interruptedMidLesson, setInterruptedMidLesson] = useState(false);
  const [clarificationNote, setClarificationNote] = useState<ClarificationBoardNote | null>(null);
  const [qaLog, setQaLog] = useState<
    Array<{ role: 'student' | 'teacher'; text: string; followUp?: string }>
  >([]);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // History & Student Stats
  const [history, setHistory] = useState<AvatarLessonPlan[]>(() => loadLessonHistory());
  const [stats, setStats] = useState<AvatarStudentStats>(() => loadAvatarStats());

  // Preserved Mistake Detector state
  const [problemStatement, setProblemStatement] = useState(
    'Find the kinetic energy of a 4 kg ball moving at 3 m/s.'
  );
  const [studentAttempt, setStudentAttempt] = useState('KE = m * v = 4 * 3 = 12 Joules');
  const [mistakeLoading, setMistakeLoading] = useState(false);
  const [mistakeError, setMistakeError] = useState<string | null>(null);
  const [mistakeResult, setMistakeResult] = useState<MistakeAnalysis | null>(null);

  const [cartoonChar, setCartoonChar] = useState<CartoonTeacherCharacter>(() =>
    getCartoonCharacterById(getSelectedCartoonCharacterId())
  );

  const activeTeacher = useMemo(
    () => AVATAR_TEACHER_PROFILES.find((p) => p.id === teacherId) || AVATAR_TEACHER_PROFILES[0],
    [teacherId]
  );

  const activeStep = lesson.steps[stepIdx] || lesson.steps[0] || null;
  const activeExpression: AvatarExpression =
    overrideExpression || activeStep?.expression || 'friendly';
  const badges = useMemo(() => computeAvatarBadges(stats), [stats]);
  const level = Math.floor(stats.xp / 150) + 1;
  const levelPct = Math.round(((stats.xp % 150) / 150) * 100);
  const progressPct = lesson.steps.length
    ? Math.round((completedSteps.length / lesson.steps.length) * 100)
    : 0;

  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const stepIdxRef = useRef(stepIdx);
  stepIdxRef.current = stepIdx;
  const lessonRef = useRef(lesson);
  lessonRef.current = lesson;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    setLockedVoiceInfo(getLockedVoiceSettings());
    const unsubCartoon = subscribeCartoonCharacterChange((next) => setCartoonChar(next));
    return () => {
      unsubCartoon();
      stopNaturalVoice();
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const grantXp = useCallback(
    (xpAmount: number, updater?: (prev: AvatarStudentStats) => Partial<AvatarStudentStats>) => {
      const next = updateAvatarStats((prev) => ({
        ...prev,
        ...(updater ? updater(prev) : {}),
        xp: prev.xp + xpAmount,
      }));
      setStats(next);
      awardPoints(xpAmount, {});
      const coins = Math.max(2, Math.round(xpAmount / 4));
      onAwardCoins?.(coins);
    },
    [awardPoints, onAwardCoins]
  );

  // Speak text strictly via Permanent Voice Lock service
  const speakTeacherText = useCallback(
    (
      text: string,
      options?: {
        onFinished?: () => void;
        forceTrack?: 'english' | 'telugu';
      }
    ) => {
      if (!text.trim()) return;
      stopNaturalVoice();
      setIsPaused(false);
      setLiveCaption(text);
      const track = options?.forceTrack || activeTeacher.track;
      const speechLangCode = track === 'telugu' ? 'te' : lessonLang === 'te' ? 'te' : 'en';
      void speakClearVoice(text, {
        language: speechLangCode,
        speed: speechSpeed,
        forceTrack: track,
        onStart: () => {
          setIsSpeaking(true);
          setIsPaused(false);
        },
        onEnd: () => {
          setIsSpeaking(false);
          setIsPaused(false);
          options?.onFinished?.();
        },
        onError: () => {
          setIsSpeaking(false);
          setIsPaused(false);
        },
      });
    },
    [activeTeacher.track, lessonLang, speechSpeed]
  );

  const playStep = useCallback(
    (idx: number, planOverride?: AvatarLessonPlan, forceSpeak = false) => {
      const targetPlan = planOverride || lessonRef.current;
      const st = targetPlan.steps[idx];
      if (!st) return;
      setStepIdx(idx);
      setOverrideExpression(null);
      setInterruptedMidLesson(false);
      setLiveCaption(st.narration);

      setCompletedSteps((prev) => {
        if (prev.includes(idx)) return prev;
        const updated = [...prev, idx];
        if (updated.length === targetPlan.steps.length && targetPlan.steps.length > 0) {
          grantXp(25, (s) => ({
            lessonsCompleted: s.lessonsCompleted + 1,
            stepsMastered: s.stepsMastered + 1,
          }));
        } else {
          grantXp(6, (s) => ({ stepsMastered: s.stepsMastered + 1 }));
        }
        return updated;
      });

      if (autoSpeak || forceSpeak) {
        speakTeacherText(st.narration, {
          onFinished: () => {
            if (autoAdvanceRef.current && idx + 1 < targetPlan.steps.length) {
              window.setTimeout(() => {
                if (stepIdxRef.current === idx && lessonRef.current.id === targetPlan.id) {
                  playStep(idx + 1, targetPlan, true);
                }
              }, 700);
            }
          },
        });
      }
    },
    [autoSpeak, grantXp, speakTeacherText]
  );

  // Switch teacher & keep language track synchronized cleanly
  const handleSelectTeacher = (id: AvatarTeacherId) => {
    stopNaturalVoice();
    setIsSpeaking(false);
    setIsPaused(false);
    setTeacherId(id);
    const prof = AVATAR_TEACHER_PROFILES.find((p) => p.id === id);
    if (prof?.track === 'telugu' && lessonLang === 'en') {
      setLessonLang('te');
    } else if (prof?.track === 'english' && lessonLang === 'te') {
      setLessonLang('en');
    }
  };

  // Switch lesson language & align teacher track
  const handleSelectLang = (nextLang: 'en' | 'te' | 'bilingual') => {
    setLessonLang(nextLang);
    if (nextLang === 'te' && activeTeacher.track === 'english') {
      setTeacherId(activeTeacher.gender === 'male' ? 'te-male' : 'te-female');
    } else if (nextLang === 'en' && activeTeacher.track === 'telugu') {
      setTeacherId(activeTeacher.gender === 'male' ? 'en-male' : 'en-female');
    }
  };

  // Generate AI Avatar + Whiteboard Lesson from Backend
  const generateLesson = async (params: {
    topic?: string;
    mode?: 'teach' | 'revision' | 'doubt';
    imageDataUrl?: string;
  }) => {
    const cleanTopic = (params.topic ?? topicInput).trim();
    if (!cleanTopic && !params.imageDataUrl) {
      setLessonError('Please type a topic or pick a quick lesson preset first.');
      return;
    }

    stopNaturalVoice();
    setIsSpeaking(false);
    setIsPaused(false);
    setLessonLoading(true);
    setLessonError(null);
    setClarificationNote(null);
    setSubTab('classroom');
    setOverrideExpression('thinking');

    try {
      const resp = await fetch('/api/avatar-tutor/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          topic: cleanTopic,
          grade,
          language: lessonLang,
          teacherName: activeTeacher.name,
          cartoonCharacterName: cartoonChar.name,
          cartoonCharacterStyle: cartoonChar.teachingStyle,
          mode: params.mode || 'teach',
          imageDataUrl: params.imageDataUrl,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !Array.isArray(data?.steps) || data.steps.length === 0) {
        throw new Error(data?.error || 'Could not generate lesson steps.');
      }

      const newPlan: AvatarLessonPlan = {
        id: `lesson-${Date.now()}`,
        lessonTitle: data.lessonTitle || cleanTopic || `${subject} Solution`,
        subject: data.subject || subject,
        summary: data.summary || '',
        language: data.language || lessonLang,
        teacherId,
        createdAt: Date.now(),
        steps: data.steps,
        practiceQuestions: Array.isArray(data.practiceQuestions) ? data.practiceQuestions : [],
        flashcards: Array.isArray(data.flashcards) ? data.flashcards : [],
        teluguKeyTerms: Array.isArray(data.teluguKeyTerms) ? data.teluguKeyTerms : [],
      };

      setLesson(newPlan);
      setCompletedSteps([0]);
      setQuizAnswers({});
      setQuizSubmitted(false);
      setQaLog([]);
      const updatedHistory = saveLessonToHistory(newPlan);
      setHistory(updatedHistory);

      grantXp(params.imageDataUrl ? 20 : 15, (s) => ({
        imagesSolved: s.imagesSolved + (params.imageDataUrl ? 1 : 0),
        bilingualLessons: s.bilingualLessons + (lessonLang !== 'en' ? 1 : 0),
      }));

      setOverrideExpression(null);
      window.setTimeout(() => {
        playStep(0, newPlan, autoSpeak);
      }, 150);
    } catch (err) {
      setOverrideExpression(null);
      setLessonError(err instanceof Error ? err.message : 'Failed to generate lesson.');
    } finally {
      setLessonLoading(false);
    }
  };

  // Student Interrupt & Live Question (Text or Voice)
  const submitStudentQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || asking) return;
    stopNaturalVoice();
    setIsSpeaking(false);
    setIsPaused(false);
    setInterruptedMidLesson(true);
    setAsking(true);
    setAskInput('');
    setOverrideExpression('thinking');
    setQaLog((prev) => [...prev, { role: 'student', text: q }]);

    try {
      const resp = await fetch('/api/avatar-tutor/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: lesson.subject || subject,
          topic: lesson.lessonTitle,
          question: q,
          grade,
          language: lessonLang,
          teacherName: activeTeacher.name,
          cartoonCharacterName: cartoonChar.name,
          cartoonCharacterStyle: cartoonChar.teachingStyle,
          currentStepTitle: activeStep?.title || '',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Could not reach the AI teacher.');
      }
      const spoken = String(data.spokenAnswer || 'Great question!');
      setOverrideExpression((data.expression as AvatarExpression) || 'explaining');
      if (data.boardNote && (data.boardNote.lines?.length || data.boardNote.highlightText)) {
        setClarificationNote(data.boardNote as ClarificationBoardNote);
      }
      setQaLog((prev) => [
        ...prev,
        { role: 'teacher', text: spoken, followUp: data.suggestedFollowUp || undefined },
      ]);
      grantXp(10, (s) => ({ questionsAsked: s.questionsAsked + 1 }));
      if (autoSpeak) {
        speakTeacherText(spoken);
      } else {
        setLiveCaption(spoken);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not answer right now.';
      setQaLog((prev) => [...prev, { role: 'teacher', text: msg }]);
      setOverrideExpression('friendly');
    } finally {
      setAsking(false);
    }
  };

  // Microphone Permission + Speech Recognition for interrupting & asking live questions
  const handleToggleMic = async () => {
    setMicStatusMsg(null);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    // Pause/interrupt avatar immediately when student wants to speak
    stopNaturalVoice();
    setIsSpeaking(false);

    // Explicit microphone permission request
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        setMicStatusMsg(
          'Microphone permission denied. You can still type your question below anytime.'
        );
        return;
      }
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const RecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecCtor) {
      setMicStatusMsg('Voice input is not supported in this browser. Please type your question below.');
      return;
    }

    const rec = new RecCtor();
    rec.lang = lessonLang === 'te' ? 'te-IN' : 'en-IN';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
      if (transcript) {
        setAskInput(transcript);
        void submitStudentQuestion(transcript);
      }
    };
    rec.onerror = (ev) => {
      setIsListening(false);
      if (ev.error === 'not-allowed') {
        setMicStatusMsg('Microphone blocked by browser. Use text input below.');
      } else if (ev.error !== 'aborted') {
        setMicStatusMsg('Could not hear clearly. Tap mic again or type your question.');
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
    }
  };

  // Pause / Resume / Stop / Repeat
  const handlePauseResume = () => {
    if (isSpeaking && !isPaused) {
      pauseNaturalVoice();
      setIsPaused(true);
    } else if (isPaused) {
      resumeNaturalVoice();
      setIsPaused(false);
    } else if (activeStep) {
      playStep(stepIdx, lesson, true);
    }
  };

  const handleStopSpeech = () => {
    stopNaturalVoice();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  const handleRepeatStep = () => {
    if (!activeStep) return;
    setClarificationNote(null);
    setInterruptedMidLesson(false);
    speakTeacherText(activeStep.narration);
  };

  // Save Lesson Flashcards directly to StudyFlow Flashcards
  const handleExportLessonFlashcards = () => {
    if (!lesson.flashcards.length) {
      showToast('No flashcards in this lesson yet.');
      return;
    }
    if (onSaveFlashcards) {
      onSaveFlashcards({
        deckTitle: `${lesson.lessonTitle}`.slice(0, 60),
        subject: lesson.subject,
        description: lesson.summary || `Generated from AI Avatar Classroom (${lesson.subject})`,
        language: lesson.language,
        cards: lesson.flashcards,
      });
      grantXp(12);
      showToast(`Saved ${lesson.flashcards.length} flashcards to Flashcards Hub!`);
    }
  };

  // Submit Practice Quiz
  const handleSubmitQuiz = () => {
    if (!lesson.practiceQuestions.length) return;
    const correct = lesson.practiceQuestions.reduce(
      (sum, q, i) => sum + (quizAnswers[i] === q.correctIndex ? 1 : 0),
      0
    );
    const isPerfect = correct === lesson.practiceQuestions.length;
    setQuizSubmitted(true);
    grantXp(isPerfect ? 40 : correct * 10 + 5, (s) => ({
      quizzesCompleted: s.quizzesCompleted + 1,
      perfectQuizzes: s.perfectQuizzes + (isPerfect ? 1 : 0),
    }));
    const updatedLesson: AvatarLessonPlan = { ...lesson, quizScore: correct };
    setLesson(updatedLesson);
    setHistory(saveLessonToHistory(updatedLesson));
    showToast(
      `Quiz Score: ${correct}/${lesson.practiceQuestions.length} (+${isPerfect ? 40 : correct * 10 + 5} XP)`
    );
  };

  // Preserved Mistake Detector submit
  const handleAnalyzeMistake = async (e: FormEvent) => {
    e.preventDefault();
    if (!problemStatement.trim() || !studentAttempt.trim() || mistakeLoading) return;
    setMistakeLoading(true);
    setMistakeError(null);
    try {
      const resp = await fetch('/api/ai-mistake-detector', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          question: problemStatement.trim(),
          studentAnswer: studentAttempt.trim(),
          language: lessonLang === 'te' ? 'te' : 'en',
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data?.error || 'Could not analyze attempt.');
      setMistakeResult(data as MistakeAnalysis);
      grantXp(15);
    } catch (err) {
      setMistakeError(err instanceof Error ? err.message : 'Analysis failed.');
    } finally {
      setMistakeLoading(false);
    }
  };

  const quickPresets = QUICK_TOPIC_PRESETS[subject] || QUICK_TOPIC_PRESETS.Physics;

  const firstFormulaOnStep = useMemo(() => {
    const f = activeStep?.boardItems.find(
      (b) => b.kind === 'formula' || b.kind === 'equation' || b.kind === 'highlight'
    );
    return f?.text || activeStep?.highlightText || '';
  }, [activeStep]);

  return (
    <div className="space-y-4 pb-8">
      {/* Toast feedback */}
      {toastMsg && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold shadow-xl border border-white/15">
          {toastMsg}
        </div>
      )}

      {/* Futuristic Classroom Top Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white p-4 sm:p-5 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-sky-500/20 border border-sky-400/30 text-sky-200 text-[11px] font-semibold">
                <GraduationCap className="w-3.5 h-3.5" />
                3D AI Avatar &amp; Whiteboard Tutor
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-[10px] font-semibold">
                <Lock className="w-3 h-3" />
                Voice Locked:{' '}
                {activeTeacher.track === 'telugu'
                  ? lockedVoiceInfo.teluguVoiceName
                  : lockedVoiceInfo.englishVoiceName}
              </span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              {lessonLang === 'te'
                ? 'AI 3D టీచర్ & ఇంటరాక్టివ్ వైట్‌బోర్డ్ క్లాస్‌రూమ్'
                : 'Interactive 3D AI Teacher & Smart Whiteboard'}
            </h1>
            <p className="text-xs text-slate-300">
              Synchronized lip-sync, expressions, hand gestures, step-by-step calculations, labelled
              science diagrams &amp; textbook image solver.
            </p>
          </div>

          {/* Student XP, Level & Streak Pill */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 min-w-[140px]">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Zap className="w-3.5 h-3.5" /> Lv {level}
                </span>
                <span className="text-slate-200">{stats.xp} XP</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/15 mt-1 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full transition-all"
                  style={{ width: `${levelPct}%` }}
                />
              </div>
            </div>
            <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 flex items-center gap-1.5 text-xs font-semibold">
              <Flame className="w-4 h-4 text-orange-400" />
              <span>{stats.streakDays}d</span>
            </div>
            <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl border border-white/15">
              {(
                [
                  { id: 'en', label: 'EN' },
                  { id: 'te', label: 'తెలుగు' },
                  { id: 'bilingual', label: 'EN+తె' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectLang(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    lessonLang === opt.id
                      ? 'bg-sky-500 text-white'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mode Tabs + Cross-App Connectors */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'classroom', label: 'Live Classroom + Board', icon: GraduationCap },
                {
                  id: 'quiz',
                  label: `Practice Quiz (${lesson.practiceQuestions.length})`,
                  icon: Trophy,
                },
                { id: 'history', label: `Revision & History (${history.length})`, icon: History },
                { id: 'mistake-detector', label: 'Mistake Detector', icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                    subTab === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onSaveFlashcards && (
              <button
                type="button"
                onClick={handleExportLessonFlashcards}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-[11px] font-semibold"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Save Flashcards</span>
              </button>
            )}
            {onNavigateTab && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigateTab('exams')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-[11px] font-semibold"
                >
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  <span>Quiz Mode</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('study-flow-ai')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-[11px] font-semibold"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-sky-300" />
                  <span>AI Chatbot</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Topic Generator & Teacher Picker Bar (Visible on Classroom tab) */}
      {subTab === 'classroom' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm space-y-3">
          {/* Teacher Selector Row (Male & Female × English & Telugu) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {AVATAR_TEACHER_PROFILES.map((prof) => {
              const selected = prof.id === teacherId;
              return (
                <button
                  key={prof.id}
                  type="button"
                  onClick={() => handleSelectTeacher(prof.id)}
                  className={`text-left px-3 py-2 rounded-xl border transition-all flex items-center gap-2.5 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 ring-1 ring-indigo-500/40'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <span
                    className="w-8 h-8 rounded-lg text-white text-xs font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: prof.accentHex }}
                  >
                    {prof.gender === 'female' ? 'F' : 'M'}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {prof.name}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {prof.nativeName} · {prof.track === 'telugu' ? 'తెలుగు' : 'English'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
            <CartoonCharacterPicker
              selectedId={cartoonChar.id}
              onSelect={(c) => {
                setCartoonChar(setSelectedCartoonCharacterId(c.id));
                showToast(`${c.name} selected to explain lessons!`);
              }}
              compact
              label="Cartoon Lesson Explainers (All 25 Characters)"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <CartoonCharacterAvatar character={cartoonChar} mode="portrait" size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {cartoonChar.name} · {cartoonChar.teluguName}
                  </p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                    {cartoonChar.role} ({cartoonChar.specialty})
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={lessonLoading}
                onClick={() => {
                  setTopicInput(cartoonChar.suggestedTopic);
                  void generateLesson({ topic: cartoonChar.suggestedTopic, mode: 'teach' });
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold shrink-0 disabled:opacity-50"
              >
                Explain: {cartoonChar.suggestedTopic}
              </button>
            </div>
          </div>

          {/* Subject + Topic Input + Generate / Revision Buttons */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void generateLesson({ mode: 'teach' });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-label="Select subject"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-100 sm:w-44 shrink-0"
            >
              {CLASSROOM_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {subj}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder={
                lessonLang === 'te'
                  ? 'పాఠం పేరు లేదా ప్రశ్న రాయండి (ఉదా: ఓమ్ నియమం, పైథాగరస్ సిద్ధాంతం)...'
                  : 'Enter any topic or question (e.g., Pythagoras theorem, Balancing equations, Human heart)...'
              }
              className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="submit"
                disabled={lessonLoading}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {lessonLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{lessonLoading ? 'Preparing...' : 'Teach Lesson'}</span>
              </button>
              <button
                type="button"
                disabled={lessonLoading}
                onClick={() =>
                  void generateLesson({
                    topic: topicInput.trim() || lesson.lessonTitle,
                    mode: 'revision',
                  })
                }
                title="Generate fast high-yield exam revision summary"
                className="h-10 px-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Revision</span>
              </button>
            </div>
          </form>

          {/* Quick Topic Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-400 mr-1">Quick topics:</span>
            {quickPresets.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={lessonLoading}
                onClick={() => {
                  setTopicInput(preset);
                  void generateLesson({ topic: preset, mode: 'teach' });
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-slate-700 dark:text-slate-200 text-[11px] font-medium transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          {lessonError && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{lessonError}</span>
            </div>
          )}
        </div>
      )}

      {/* MAIN LIVE CLASSROOM: 3D AVATAR TEACHER + SYNCHRONIZED INTERACTIVE WHITEBOARD */}
      {subTab === 'classroom' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* LEFT: Realistic 3D Avatar Teacher Stage + Voice & Q&A Controls */}
          <div className="xl:col-span-4 space-y-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden shadow-md">
              {/* Static Header Overlay Bar (no backdrop-blur over WebGL) */}
              <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2 min-w-0">
                  <CartoonCharacterAvatar
                    character={cartoonChar}
                    mode="portrait"
                    size="sm"
                    speaking={isSpeaking && !isPaused}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">
                      {cartoonChar.name} &amp; {activeTeacher.name}{' '}
                      <span className="text-[10px] font-normal text-sky-300">
                        · {activeTeacher.track === 'telugu' ? activeTeacher.nativeName : 'English'}
                      </span>
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {isListening
                        ? 'Listening to your question...'
                        : asking || lessonLoading
                        ? 'Thinking & writing on board...'
                        : isPaused
                        ? 'Lesson paused'
                        : isSpeaking
                        ? 'Teaching live · Lip-sync active'
                        : 'Ready · Tap Play or ask anything'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {(['portrait', 'classroom', 'board'] as AvatarCameraPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPreset(preset)}
                      title={`Camera: ${preset}`}
                      className={`px-2 py-1 rounded-md text-[10px] font-semibold capitalize ${
                        cameraPreset === preset
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {preset === 'portrait' ? (
                        <span className="inline-flex items-center gap-0.5">
                          <Camera className="w-2.5 h-2.5" /> Close
                        </span>
                      ) : (
                        preset
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dedicated Isolated 3D WebGL Canvas Container */}
              <div className="relative w-full h-[300px] sm:h-[340px]">
                <Teacher3DStage
                  teacherId={teacherId}
                  isSpeaking={isSpeaking}
                  isPaused={isPaused}
                  isListening={isListening}
                  expression={activeExpression}
                  speechSpeed={speechSpeed}
                  boardTitle={activeStep?.title || lesson.lessonTitle}
                  boardFormula={firstFormulaOnStep}
                  boardSubject={lesson.subject}
                  cameraPreset={cameraPreset}
                />
                <div className="absolute bottom-2.5 right-2.5 pointer-events-none">
                  <CartoonCharacterAvatar
                    character={cartoonChar}
                    mode="full"
                    size="lg"
                    speaking={isSpeaking && !isPaused}
                    className="shadow-xl"
                  />
                </div>
              </div>

              {/* Compact Playback & Speed Control Dock (below canvas, zero occlusion) */}
              <div className="px-3 py-2.5 bg-slate-900 border-t border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handlePauseResume}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
                    >
                      {isSpeaking && !isPaused ? (
                        <>
                          <Pause className="w-3.5 h-3.5" /> Pause
                        </>
                      ) : isPaused ? (
                        <>
                          <Play className="w-3.5 h-3.5" /> Resume
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" /> Teach
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleRepeatStep}
                      title="Repeat current step"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleStopSpeech}
                      title="Stop speaking"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-400"
                    >
                      <Square className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoSpeak((prev) => {
                          if (prev) stopNaturalVoice();
                          return !prev;
                        });
                      }}
                      title={autoSpeak ? 'Mute auto-voice' : 'Enable auto-voice'}
                      className={`p-1.5 rounded-lg ${
                        autoSpeak ? 'bg-emerald-600/25 text-emerald-300' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Speed Controls */}
                  <div className="flex items-center gap-0.5 bg-slate-800 p-0.5 rounded-lg text-[10px] font-bold">
                    {(['slow', 'normal', 'fast'] as LockedVoiceSpeed[]).map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setSpeechSpeed(spd)}
                        className={`px-2 py-1 rounded-md capitalize ${
                          speechSpeed === spd ? 'bg-sky-600 text-white' : 'text-slate-300'
                        }`}
                      >
                        {spd === 'slow' ? '0.85×' : spd === 'fast' ? '1.2×' : '1×'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Subtitles / Spoken Caption */}
                <div className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-2 text-[11px] leading-relaxed text-slate-200 max-h-24 overflow-y-auto">
                  {liveCaption || activeStep?.narration || 'Tap Teach to begin the spoken walkthrough.'}
                </div>
              </div>
            </div>

            {/* Interrupt & Ask Live Question Box (Voice + Text Fallback) */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-indigo-600" />
                  Interrupt &amp; Ask Teacher
                </p>
                {interruptedMidLesson && (
                  <button
                    type="button"
                    onClick={() => {
                      setClarificationNote(null);
                      setInterruptedMidLesson(false);
                      playStep(stepIdx, lesson, true);
                    }}
                    className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    ▶ Continue Lesson
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitStudentQuestion(askInput);
                }}
                className="flex items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => void handleToggleMic()}
                  title="Ask using microphone (requests permission first)"
                  aria-label={isListening ? 'Stop listening' : 'Ask with microphone'}
                  className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    isListening
                      ? 'bg-rose-600 text-white'
                      : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  type="text"
                  value={askInput}
                  onChange={(e) => setAskInput(e.target.value)}
                  placeholder={
                    lessonLang === 'te'
                      ? 'మీ సందేహం అడగండి...'
                      : 'Type a doubt anytime during the lesson...'
                  }
                  className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!askInput.trim() || asking}
                  className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-45"
                >
                  {asking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                </button>
              </form>

              {micStatusMsg && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800">
                  {micStatusMsg}
                </p>
              )}

              {qaLog.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {qaLog.slice(-6).map((item, i) => (
                    <div
                      key={i}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] leading-snug ${
                        item.role === 'student'
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-200 ml-4'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 mr-2'
                      }`}
                    >
                      <span className="font-bold mr-1">
                        {item.role === 'student' ? 'You:' : `${activeTeacher.name}:`}
                      </span>
                      {item.text}
                      {item.followUp && (
                        <button
                          type="button"
                          onClick={() => void submitStudentQuestion(item.followUp!)}
                          className="block mt-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          Ask: {item.followUp}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Synchronized AI Interactive Whiteboard + Step Progress Timeline */}
          <div className="xl:col-span-8 space-y-3">
            {/* Step Progress & Classroom Controls Bar */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {lesson.lessonTitle}
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                    {progressPct}% done
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 mr-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoAdvance}
                    onChange={(e) => setAutoAdvance(e.target.checked)}
                    className="accent-indigo-600 rounded"
                  />
                  Auto-next
                </label>
                <button
                  type="button"
                  disabled={stepIdx <= 0}
                  onClick={() => playStep(stepIdx - 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Previous step"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 min-w-[54px] text-center">
                  {stepIdx + 1} / {lesson.steps.length}
                </span>
                <button
                  type="button"
                  disabled={stepIdx >= lesson.steps.length - 1}
                  onClick={() => playStep(stepIdx + 1)}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Next step"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Step Selector Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {lesson.steps.map((st, idx) => {
                const isActive = idx === stepIdx;
                const isDone = completedSteps.includes(idx);
                return (
                  <button
                    key={st.stepNumber}
                    type="button"
                    onClick={() => playStep(idx)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap border transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                      isActive
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                        : isDone
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {isDone && !isActive && <CheckCircle2 className="w-3 h-3" />}
                    <span>
                      {idx + 1}. {st.title.slice(0, 26)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* LARGE INTERACTIVE DIGITAL WHITEBOARD */}
            <InteractiveWhiteboardCanvas
              lesson={lesson}
              activeStep={activeStep}
              stepIndex={stepIdx}
              totalSteps={lesson.steps.length}
              isSpeaking={isSpeaking && !isPaused}
              clarificationNote={clarificationNote}
              onDismissClarification={() => setClarificationNote(null)}
              solvingImage={lessonLoading}
              onSolveUploadedImage={(imgUrl, customPrompt) =>
                void generateLesson({
                  topic: customPrompt || 'Read and solve the uploaded textbook question step by step.',
                  mode: 'doubt',
                  imageDataUrl: imgUrl,
                })
              }
              onSolveCurrentCanvas={(imgUrl) =>
                void generateLesson({
                  topic: 'Analyze and solve the handwritten equation, question, or diagram on this whiteboard step by step.',
                  mode: 'doubt',
                  imageDataUrl: imgUrl,
                })
              }
              onSaveBoardNote={(title, body) => {
                onSaveAsNote?.({
                  title,
                  subject: lesson.subject,
                  cues: lesson.steps.map((s) => s.title).join(', '),
                  body,
                  summary: lesson.summary || title,
                });
                grantXp(10);
                showToast('Saved whiteboard lesson to StudyFlow Notes!');
              }}
              onExportTracked={() => {
                grantXp(8, (s) => ({ whiteboardExports: s.whiteboardExports + 1 }));
                showToast('Whiteboard exported successfully!');
              }}
            />

            {/* Bilingual English ↔ Telugu Key Terms Glossary */}
            {lesson.teluguKeyTerms.length > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm">
                <p className="text-xs font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                  Key Terms · English ↔ తెలుగు Glossary
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {lesson.teluguKeyTerms.map((kt, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <p className="font-bold text-slate-900 dark:text-white">
                        {kt.term}{' '}
                        <span className="text-teal-700 dark:text-teal-300 font-semibold">
                          · {kt.telugu}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {kt.meaning}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POST-LESSON PRACTICE QUIZ TAB */}
      {subTab === 'quiz' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Practice Quiz · {lesson.lessonTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Test your understanding and earn up to +40 XP &amp; coins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              Reset Quiz
            </button>
          </div>

          <div className="space-y-4">
            {lesson.practiceQuestions.map((q, qIdx) => {
              const chosen = quizAnswers[qIdx];
              return (
                <div
                  key={qIdx}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = chosen === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let cls =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-indigo-400';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          cls =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-bold';
                        } else if (isSelected) {
                          cls =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200';
                        }
                      } else if (isSelected) {
                        cls =
                          'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 font-semibold';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${cls}`}
                        >
                          <span className="font-bold mr-1.5">{String.fromCharCode(65 + oIdx)}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                      <strong className="text-emerald-600 dark:text-emerald-400">Explanation:</strong>{' '}
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {!quizSubmitted ? (
            <button
              type="button"
              onClick={handleSubmitQuiz}
              disabled={Object.keys(quizAnswers).length < lesson.practiceQuestions.length}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-45"
            >
              Submit Answers &amp; Claim XP
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportLessonFlashcards}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                Save {lesson.flashcards.length} Flashcards from Lesson
              </button>
              <button
                type="button"
                onClick={() => setSubTab('classroom')}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                Back to 3D Classroom
              </button>
            </div>
          )}
        </div>
      )}

      {/* REVISION MODE, LESSON HISTORY & ACHIEVEMENTS TAB */}
      {subTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <History className="w-4 h-4 text-indigo-600" />
              Saved Lesson History &amp; Revision Mode
            </h2>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                Generate your first lesson in Live Classroom to save it here for instant revision!
              </p>
            ) : (
              <div className="space-y-2">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {item.lessonTitle}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.subject} · {item.steps.length} steps ·{' '}
                        {new Date(item.createdAt).toLocaleDateString()}
                        {typeof item.quizScore === 'number'
                          ? ` · Quiz ${item.quizScore}/${item.practiceQuestions.length}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setLesson(item);
                          setTeacherId(item.teacherId);
                          setLessonLang(item.language);
                          setCompletedSteps([0]);
                          setQuizAnswers({});
                          setQuizSubmitted(false);
                          setSubTab('classroom');
                          playStep(0, item, false);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                      >
                        Revise
                      </button>
                      <button
                        type="button"
                        onClick={() => setHistory(deleteLessonFromHistory(item.id))}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        aria-label="Delete saved lesson"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />
              Classroom Badges &amp; Achievements
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`p-3 rounded-xl border text-xs ${
                    b.unlocked
                      ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold text-white bg-gradient-to-r ${b.colorClass}`}
                    >
                      {b.unlocked ? 'UNLOCKED' : b.progressText}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 dark:text-white mt-1.5">{b.title}</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {b.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PRESERVED MISTAKE DETECTOR TAB */}
      {subTab === 'mistake-detector' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              AI Step-by-Step Mistake Detector
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste a problem and your solution attempt. Your AI Teacher finds misconceptions and
              shows the corrected steps.
            </p>
          </div>
          <form onSubmit={handleAnalyzeMistake} className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Problem Statement
              </label>
              <textarea
                rows={2}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                className="mt-1 w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Your Attempt
              </label>
              <textarea
                rows={3}
                value={studentAttempt}
                onChange={(e) => setStudentAttempt(e.target.value)}
                className="mt-1 w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={mistakeLoading}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {mistakeLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Analyze My Work</span>
            </button>
          </form>

          {mistakeError && <p className="text-xs text-rose-600">{mistakeError}</p>}

          {mistakeResult && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span
                  className={`font-bold ${
                    mistakeResult.isCorrect ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {mistakeResult.isCorrect ? '✓ Correct Solution!' : 'Needs a small correction'}
                </span>
                <span className="font-bold">Score: {mistakeResult.scoreOutOf10}/10</span>
              </div>
              <p>
                <strong>Misconception:</strong> {mistakeResult.detectedMisconception}
              </p>
              <ul className="list-disc pl-5 space-y-1">
                {mistakeResult.stepByStepAnalysis.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
              <p className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-mono">
                {mistakeResult.correctedSolution}
              </p>
              <p className="text-indigo-700 dark:text-indigo-300 font-medium">
                💡 {mistakeResult.encouragementTip}
              </p>
              {Array.isArray(mistakeResult.similarPracticeProblems) &&
                mistakeResult.similarPracticeProblems.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      Similar Practice Problems:
                    </p>
                    <ul className="space-y-1">
                      {mistakeResult.similarPracticeProblems.map((p, idx) => (
                        <li key={idx} className="text-slate-600 dark:text-slate-300">
                          {typeof p === 'string'
                            ? `• ${p}`
                            : `• ${p.problem} (Ans: ${p.answer})`}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

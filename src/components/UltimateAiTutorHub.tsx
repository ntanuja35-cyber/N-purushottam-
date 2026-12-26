import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  pauseNaturalVoice,
  resumeNaturalVoice,
  speakClearVoice,
  stopNaturalVoice,
} from '../services/naturalVoiceService';
import { formatLocalDate } from '../services/timeService';
import {
  Award,
  BookmarkPlus,
  BookOpen,
  Brain,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileQuestion,
  Flame,
  GitFork,
  Globe,
  GraduationCap,
  HelpCircle,
  History,
  ImagePlus,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Network,
  PenTool,
  Search,
  Sigma,
  Sparkles,
  Trash2,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { GRADE_OPTIONS, TEACHER_COMPANIONS, TeacherCompanion } from '../data/studioProfiles';
import {
  getBcp47SpeechLocale,
  getBestAudioRecorderMime,
  requestBrowserMicrophoneStream,
  stopMediaStream,
  transcribeAudioBlob,
} from '../utils/microphoneAccess';
import { AnimatedTeacherStage, AvatarExpression } from './AnimatedTeacherStage';
import { AiInteractiveWhiteboard } from './AiInteractiveWhiteboard';
import {
  CartoonTeacherCharacter,
  getCartoonCharacterById,
  getSelectedCartoonCharacterId,
  subscribeCartoonCharacterChange,
} from '../data/cartoonCharacters';

export const GLOBAL_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Telugu',
  'Hindi',
  'Social Studies',
  'History',
  'Geography',
  'Computer Science',
  'Programming',
  'Environmental Science',
  'Economics',
  'General Knowledge',
  'Commerce & Accounts',
  'Other Academic Subject',
];

const SYLLABUS_OPTIONS = [
  'NCERT / CBSE',
  'State Board (AP / TS)',
  'ICSE / ISC',
  'IB / IGCSE',
  'IIT-JEE / NEET',
  'University / Higher Ed',
];

const TUTOR_LANG_OPTIONS = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
  { code: 'bn', label: 'Bengali', native: 'বাংলা' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'pa', label: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
  { code: 'as', label: 'Assamese', native: 'অসমীয়া' },
  { code: 'ur', label: 'Urdu', native: 'اردو' },
  { code: 'sa', label: 'Sanskrit', native: 'संस्कृतम्' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'it', label: 'Italian', native: 'Italiano' },
  { code: 'pt', label: 'Portuguese', native: 'Português' },
  { code: 'ru', label: 'Russian', native: 'Русский' },
  { code: 'ar', label: 'Arabic', native: 'العربية' },
  { code: 'zh', label: 'Chinese', native: '中文' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'ko', label: 'Korean', native: '한국어' },
  { code: 'tr', label: 'Turkish', native: 'Türkçe' },
  { code: 'nl', label: 'Dutch', native: 'Nederlands' },
  { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia' },
  { code: 'vi', label: 'Vietnamese', native: 'Tiếng Việt' },
  { code: 'th', label: 'Thai', native: 'ไทย' },
];

type HubSection = 'teacher' | 'tools' | 'whiteboard' | 'exam';
type TeacherSubMode = 'personal-teacher' | 'doubt-solver' | 'homework-guide';
type LearningToolId =
  | 'lesson-creator'
  | 'chapter-reader'
  | 'story-teacher'
  | 'memory-coach'
  | 'mind-map'
  | 'flashcard-maker'
  | 'question-predictor'
  | 'answer-evaluator'
  | 'diagram-generator'
  | 'formula-master'
  | 'revision-coach'
  | 'doubt-history';

const TWELVE_TOOLS: Array<{
  id: LearningToolId;
  title: string;
  desc: string;
  Icon: typeof BookOpen;
  accent: string;
}> = [
  { id: 'lesson-creator', title: 'AI Lesson Creator', desc: 'Creates complete lessons from topics', Icon: BookOpen, accent: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'chapter-reader', title: 'AI Chapter Reader', desc: 'Reads textbook chapters aloud', Icon: Volume2, accent: 'text-sky-600 dark:text-sky-400' },
  { id: 'story-teacher', title: 'AI Story Teacher', desc: 'Explains concepts through stories', Icon: Sparkles, accent: 'text-fuchsia-600 dark:text-fuchsia-400' },
  { id: 'memory-coach', title: 'AI Memory Coach', desc: 'Mnemonics & revision reminders', Icon: Brain, accent: 'text-amber-600 dark:text-amber-400' },
  { id: 'mind-map', title: 'AI Mind Map', desc: 'Converts chapters into mind maps', Icon: Network, accent: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'flashcard-maker', title: 'AI Flashcard Maker', desc: 'Creates flashcards automatically', Icon: Layers, accent: 'text-blue-600 dark:text-blue-400' },
  { id: 'question-predictor', title: 'AI Question Predictor', desc: 'Important exam topics & weightage', Icon: FileQuestion, accent: 'text-rose-600 dark:text-rose-400' },
  { id: 'answer-evaluator', title: 'AI Answer Evaluator', desc: 'Checks answers against rubrics', Icon: ClipboardCheck, accent: 'text-teal-600 dark:text-teal-400' },
  { id: 'diagram-generator', title: 'AI Diagram Generator', desc: 'Creates labeled visual diagrams', Icon: GitFork, accent: 'text-violet-600 dark:text-violet-400' },
  { id: 'formula-master', title: 'AI Formula Master', desc: 'Teaches & organizes formulas', Icon: Sigma, accent: 'text-orange-600 dark:text-orange-400' },
  { id: 'revision-coach', title: 'AI Revision Coach', desc: 'Personalized timed revision sessions', Icon: CalendarClock, accent: 'text-cyan-600 dark:text-cyan-400' },
  { id: 'doubt-history', title: 'AI Doubt History', desc: 'Saved questions & explanations', Icon: History, accent: 'text-slate-600 dark:text-slate-300' },
];

interface TutorToolResponse {
  title: string;
  summary: string;
  spokenScript: string;
  simplerAnalogy?: string;
  modelAnswer?: string;
  score?: number;
  maxMarks?: number;
  sections: Array<{ heading: string; body: string }>;
  keyPoints: string[];
  commonMistakes?: string[];
  practiceQuestions?: string[];
  extraItems?: string[];
  flashcards?: Array<{ front: string; back: string }>;
  formulas?: Array<{ name: string; expression: string; variables: string; example: string }>;
  mindMapBranches?: Array<{ label: string; color?: string; children: string[] }>;
  diagramNodes?: Array<{ id: string; label: string; detail?: string; x: number; y: number; color?: string }>;
  diagramEdges?: Array<{ from: string; to: string; label?: string }>;
}

interface DoubtHistoryEntry {
  id: string;
  createdAt: number;
  tool: string;
  subject: string;
  grade: string;
  language: string;
  query: string;
  result: TutorToolResponse;
}

interface TutorPrefs {
  grade: string;
  syllabus: string;
  subject: string;
  learningLevel: 'beginner' | 'intermediate' | 'advanced';
  companionId: TeacherCompanion['id'];
  lessonsDone: number;
  examsTaken: number;
  totalExamPct: number;
  weakTopics: string[];
}

interface MockExamPaper {
  examTitle: string;
  durationMinutes: number;
  mcqs: Array<{
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    topicTag?: string;
  }>;
  shortQuestions: Array<{
    id: string;
    question: string;
    marks: number;
    rubric: string;
    modelAnswer: string;
  }>;
  longQuestions: Array<{
    id: string;
    question: string;
    marks: number;
    rubric: string;
    modelAnswer: string;
  }>;
  revisionPlan: string[];
}

interface GradedWrittenItem {
  id: string;
  awardedMarks: number;
  maxMarks: number;
  feedback: string;
  missingPoints?: string[];
}

const PREFS_KEY = 'studyflow_ultimate_tutor_prefs_v1';
const DOUBTS_KEY = 'studyflow_ultimate_tutor_doubts_v1';

function loadPrefs(): TutorPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<TutorPrefs>;
      return {
        grade: p.grade || 'Class 10',
        syllabus: p.syllabus || 'NCERT / CBSE',
        subject: p.subject || 'Mathematics',
        learningLevel: p.learningLevel || 'intermediate',
        companionId: p.companionId || 'aarav',
        lessonsDone: Number(p.lessonsDone) || 0,
        examsTaken: Number(p.examsTaken) || 0,
        totalExamPct: Number(p.totalExamPct) || 0,
        weakTopics: Array.isArray(p.weakTopics) ? p.weakTopics.slice(0, 10) : [],
      };
    }
  } catch {
    // ignore
  }
  return {
    grade: 'Class 10',
    syllabus: 'NCERT / CBSE',
    subject: 'Mathematics',
    learningLevel: 'intermediate',
    companionId: 'aarav',
    lessonsDone: 0,
    examsTaken: 0,
    totalExamPct: 0,
    weakTopics: [],
  };
}

function loadDoubts(): DoubtHistoryEntry[] {
  try {
    const raw = localStorage.getItem(DOUBTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.slice(0, 60);
    }
  } catch {
    // ignore
  }
  return [];
}

interface UltimateAiTutorHubProps {
  language: string;
  onChangeLanguage?: (lang: string) => void;
  onSaveAsNote?: (payload: { title: string; subject: string; cues: string; summary: string }) => void;
  onSaveAsFlashcardDeck?: (payload: {
    title: string;
    subject: string;
    cards: Array<{ front: string; back: string }>;
  }) => void;
}

export function UltimateAiTutorHub({
  language,
  onChangeLanguage,
  onSaveAsNote,
  onSaveAsFlashcardDeck,
}: UltimateAiTutorHubProps) {
  const [section, setSection] = useState<HubSection>('teacher');
  const [prefs, setPrefs] = useState<TutorPrefs>(loadPrefs);
  const [tutorLang, setTutorLang] = useState<string>(language || 'en');
  const [doubts, setDoubts] = useState<DoubtHistoryEntry[]>(loadDoubts);
  const [doubtSearch, setDoubtSearch] = useState('');

  // Teacher & Tool state
  const [teacherMode, setTeacherMode] = useState<TeacherSubMode>('personal-teacher');
  const [activeTool, setActiveTool] = useState<LearningToolId>('lesson-creator');
  const [topicInput, setTopicInput] = useState('');
  const [studentAnswerInput, setStudentAnswerInput] = useState('');
  const [maxMarksInput, setMaxMarksInput] = useState(10);
  const [uploadedImg, setUploadedImg] = useState<{ dataUrl: string; mimeType: string; name: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TutorToolResponse | null>(null);
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});
  const [selectedDiagNode, setSelectedDiagNode] = useState<string | null>(null);

  // Voice & Avatar state
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [captionText, setCaptionText] = useState('');
  const [isRecordingMic, setIsRecordingMic] = useState(false);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRecorderRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<Blob[]>([]);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  // Exam Prep state
  const [examChapter, setExamChapter] = useState('');
  const [examDifficulty, setExamDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [mcqCount, setMcqCount] = useState(5);
  const [shortCount, setShortCount] = useState(2);
  const [longCount, setLongCount] = useState(1);
  const [examPaper, setExamPaper] = useState<MockExamPaper | null>(null);
  const [examMcqPicks, setExamMcqPicks] = useState<Record<string, number>>({});
  const [examWrittenAns, setExamWrittenAns] = useState<Record<string, string>>({});
  const [examSecondsLeft, setExamSecondsLeft] = useState(0);
  const [examRunning, setExamRunning] = useState(false);
  const [examGrading, setExamGrading] = useState(false);
  const [examReport, setExamReport] = useState<{
    mcqScore: number;
    mcqTotal: number;
    writtenScore: number;
    writtenTotal: number;
    pct: number;
    evaluations: GradedWrittenItem[];
    overallFeedback: string;
    weakTopics: string[];
  } | null>(null);

  const [cartoonChar, setCartoonChar] = useState<CartoonTeacherCharacter>(() =>
    getCartoonCharacterById(getSelectedCartoonCharacterId())
  );

  useEffect(() => {
    return subscribeCartoonCharacterChange((next) => setCartoonChar(next));
  }, []);

  useEffect(() => {
    if (language && TUTOR_LANG_OPTIONS.some((l) => l.code === language)) {
      setTutorLang(language);
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(DOUBTS_KEY, JSON.stringify(doubts.slice(0, 60)));
    } catch {
      // ignore
    }
  }, [doubts]);

  // Live exam countdown timer
  useEffect(() => {
    if (!examRunning || examSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setExamSecondsLeft((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [examRunning, examSecondsLeft]);

  const companion = useMemo(
    () =>
      TEACHER_COMPANIONS.find((c) => c.id === prefs.companionId) || TEACHER_COMPANIONS[0],
    [prefs.companionId]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3200);
  };

  const stopSpeech = useCallback(() => {
    stopNaturalVoice();
    setSpeaking(false);
    setPaused(false);
  }, []);

  const speakScript = useCallback(
    (text: string) => {
      const clean = text.replace(/[*#`_]/g, '').trim();
      if (!clean) return;
      setCaptionText(clean);
      const rate = companion.voiceRate || 1.0;
      const speed = rate <= 0.9 ? 'slow' : rate >= 1.12 ? 'fast' : 'normal';
      setSpeaking(true);
      setPaused(false);
      void speakClearVoice(clean, {
        language: tutorLang,
        speed,
        onStart: () => {
          setSpeaking(true);
          setPaused(false);
        },
        onEnd: () => {
          setSpeaking(false);
          setPaused(false);
        },
        onError: () => {
          setSpeaking(false);
          setPaused(false);
        },
      });
    },
    [tutorLang, companion]
  );

  const handlePauseSpeech = () => {
    pauseNaturalVoice();
    setPaused(true);
  };

  const handleResumeOrPlay = () => {
    if (paused) {
      resumeNaturalVoice();
      setPaused(false);
      return;
    }
    if (result?.spokenScript) {
      speakScript(result.spokenScript);
    }
  };

  useEffect(() => {
    return () => {
      if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
        try {
          micRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopMediaStream(micStreamRef.current);
      micStreamRef.current = null;
      stopSpeech();
    };
  }, [stopSpeech]);

  const handleToggleMic = async () => {
    if (isRecordingMic) {
      if (micRecorderRef.current && micRecorderRef.current.state !== 'inactive') {
        micRecorderRef.current.stop();
      } else {
        stopMediaStream(micStreamRef.current);
        micStreamRef.current = null;
        setIsRecordingMic(false);
      }
      return;
    }

    stopSpeech();
    setErrorMsg(null);
    const perm = await requestBrowserMicrophoneStream();
    if (!perm.ok || !perm.stream) {
      setErrorMsg(perm.error || 'Please allow microphone access to ask by voice.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      stopMediaStream(perm.stream);
      setErrorMsg('Audio recording is not supported in this browser.');
      return;
    }

    micStreamRef.current = perm.stream;
    micChunksRef.current = [];
    const mime = getBestAudioRecorderMime();
    const rec = mime
      ? new MediaRecorder(perm.stream, { mimeType: mime })
      : new MediaRecorder(perm.stream);
    micRecorderRef.current = rec;
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) micChunksRef.current.push(ev.data);
    };
    rec.onstop = async () => {
      const blob = new Blob(micChunksRef.current, { type: rec.mimeType || mime || 'audio/webm' });
      micChunksRef.current = [];
      stopMediaStream(micStreamRef.current);
      micStreamRef.current = null;
      setIsRecordingMic(false);
      if (blob.size < 400) {
        setErrorMsg('No voice detected. Tap Mic, speak clearly, then tap Stop.');
        return;
      }
      setLoading(true);
      try {
        const spoken = await transcribeAudioBlob(blob, tutorLang);
        if (spoken) {
          setTopicInput(spoken);
          showToast('Voice transcribed! Running AI Tutor...');
          const targetTool = section === 'tools' ? activeTool : teacherMode;
          if (targetTool !== 'doubt-history') {
            await runTutorTool(targetTool, { overrideTopic: spoken, autoSpeakReply: true });
          }
        } else {
          setErrorMsg('Could not hear speech clearly. Please try again.');
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Voice transcription failed.');
      } finally {
        setLoading(false);
      }
    };
    rec.start(200);
    setIsRecordingMic(true);
  };

  const handleImagePick = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a JPEG, PNG, or WebP question image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMsg('Image must be under 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        setUploadedImg({ dataUrl, mimeType: file.type, name: file.name });
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const runTutorTool = async (
    toolId: string,
    opts?: {
      overrideTopic?: string;
      simpler?: boolean;
      overrideImageDataUrl?: string;
      autoSpeakReply?: boolean;
    }
  ) => {
    const query = (opts?.overrideTopic ?? topicInput).trim();
    const imgDataUrl = opts?.overrideImageDataUrl ?? uploadedImg?.dataUrl;
    const imgMime = opts?.overrideImageDataUrl ? 'image/png' : uploadedImg?.mimeType;

    if (!query && !imgDataUrl) {
      setErrorMsg('Please enter a topic, paste a question, speak into the mic, or upload an image.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setFlippedCards({});
    setSelectedDiagNode(null);
    stopSpeech();

    try {
      const resp = await fetch('/api/ai-tutor-tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: toolId,
          topic: query,
          studentAnswer: toolId === 'answer-evaluator' ? studentAnswerInput : undefined,
          maxMarks: toolId === 'answer-evaluator' ? maxMarksInput : undefined,
          subject: prefs.subject,
          grade: prefs.grade,
          syllabus: prefs.syllabus,
          learningLevel: prefs.learningLevel,
          language: tutorLang,
          teacherName: companion.name,
          cartoonCharacterName: cartoonChar.name,
          cartoonCharacterStyle: cartoonChar.teachingStyle,
          simpler: Boolean(opts?.simpler),
          imageBase64: imgDataUrl,
          imageMimeType: imgMime,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.title) {
        throw new Error(data?.error || 'Could not generate AI Tutor response.');
      }

      const typed = data as TutorToolResponse;
      setResult(typed);
      setCaptionText(typed.spokenScript || typed.summary);

      // Save automatically to Doubt History & update learning progress
      const entry: DoubtHistoryEntry = {
        id: `dh_${Date.now()}`,
        createdAt: Date.now(),
        tool: toolId,
        subject: prefs.subject,
        grade: prefs.grade,
        language: tutorLang,
        query: query || typed.title,
        result: typed,
      };
      setDoubts((prev) => [entry, ...prev].slice(0, 60));
      setPrefs((prev) => ({ ...prev, lessonsDone: prev.lessonsDone + 1 }));

      if (opts?.autoSpeakReply || toolId === 'chapter-reader') {
        speakScript(typed.spokenScript || typed.summary);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateExam = async () => {
    const chap = examChapter.trim();
    if (!chap) {
      setErrorMsg('Please enter a chapter or topic for your mock exam.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setExamReport(null);
    setExamMcqPicks({});
    setExamWrittenAns({});
    try {
      const resp = await fetch('/api/ai-tutor-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          chapter: chap,
          subject: prefs.subject,
          grade: prefs.grade,
          syllabus: prefs.syllabus,
          difficulty: examDifficulty,
          language: tutorLang,
          mcqCount,
          shortCount,
          longCount,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !Array.isArray(data?.mcqs)) {
        throw new Error(data?.error || 'Could not generate mock exam.');
      }
      const paper = data as MockExamPaper;
      setExamPaper(paper);
      setExamSecondsLeft(Math.max(5, Math.min(90, Number(paper.durationMinutes) || 15)) * 60);
      setExamRunning(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mock exam generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!examPaper) return;
    setExamRunning(false);
    setExamGrading(true);
    setErrorMsg(null);

    let mcqScore = 0;
    const missedTopics: string[] = [];
    for (const q of examPaper.mcqs) {
      if (examMcqPicks[q.id] === q.correctIndex) {
        mcqScore += 1;
      } else if (q.topicTag) {
        missedTopics.push(q.topicTag);
      }
    }

    const writtenAll = [...examPaper.shortQuestions, ...examPaper.longQuestions];
    const writtenTotal = writtenAll.reduce((acc, q) => acc + (Number(q.marks) || 3), 0);

    try {
      let evaluations: GradedWrittenItem[] = [];
      let overallFeedback = 'Mock exam evaluated!';
      let aiWeak: string[] = [];

      if (writtenAll.length > 0) {
        const resp = await fetch('/api/ai-tutor-exam', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'grade',
            subject: prefs.subject,
            grade: prefs.grade,
            syllabus: prefs.syllabus,
            language: tutorLang,
            writtenSubmissions: writtenAll.map((q) => ({
              id: q.id,
              question: q.question,
              maxMarks: q.marks,
              rubric: q.rubric,
              studentAnswer: (examWrittenAns[q.id] || '').trim() || '(Unanswered)',
            })),
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && Array.isArray(data?.evaluations)) {
          evaluations = data.evaluations;
          overallFeedback = data.overallFeedback || overallFeedback;
          aiWeak = Array.isArray(data.weakTopics) ? data.weakTopics : [];
        }
      }

      const writtenScore = evaluations.reduce(
        (acc, e) => acc + Math.max(0, Math.min(e.maxMarks, Number(e.awardedMarks) || 0)),
        0
      );
      const totalEarned = mcqScore + writtenScore;
      const totalPossible = examPaper.mcqs.length + writtenTotal;
      const pct = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;
      const mergedWeak = Array.from(new Set([...missedTopics, ...aiWeak])).slice(0, 6);

      setExamReport({
        mcqScore,
        mcqTotal: examPaper.mcqs.length,
        writtenScore,
        writtenTotal,
        pct,
        evaluations,
        overallFeedback,
        weakTopics: mergedWeak,
      });

      setPrefs((prev) => ({
        ...prev,
        examsTaken: prev.examsTaken + 1,
        totalExamPct: prev.totalExamPct + pct,
        weakTopics: Array.from(new Set([...mergedWeak, ...prev.weakTopics])).slice(0, 8),
      }));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Exam grading failed.');
    } finally {
      setExamGrading(false);
    }
  };

  const handleDownloadModelPaper = () => {
    if (!examPaper) return;
    const lines: string[] = [
      `# ${examPaper.examTitle}`,
      `Grade: ${prefs.grade} | Syllabus: ${prefs.syllabus} | Subject: ${prefs.subject} | Duration: ${examPaper.durationMinutes} min`,
      '',
      '## Section A: Multiple Choice Questions (1 mark each)',
      ...examPaper.mcqs.map(
        (q, i) =>
          `${i + 1}. ${q.question}\n${q.options.map((o, oi) => `   ${String.fromCharCode(65 + oi)}) ${o}`).join('\n')}`
      ),
      '',
      '## Section B: Short Answer Questions',
      ...examPaper.shortQuestions.map((q, i) => `${i + 1}. (${q.marks}m) ${q.question}`),
      '',
      '## Section C: Long Answer Questions',
      ...examPaper.longQuestions.map((q, i) => `${i + 1}. (${q.marks}m) ${q.question}`),
      '',
      '## Revision Plan',
      ...examPaper.revisionPlan.map((r, i) => `${i + 1}. ${r}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${examPaper.examTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const avatarExpression: AvatarExpression = loading
    ? 'thinking'
    : speaking && !paused
    ? 'explaining'
    : result
    ? 'happy'
    : 'neutral';

  const avgExam = prefs.examsTaken > 0 ? Math.round(prefs.totalExamPct / prefs.examsTaken) : 0;

  const filteredDoubts = useMemo(() => {
    const q = doubtSearch.trim().toLowerCase();
    if (!q) return doubts;
    return doubts.filter(
      (d) =>
        d.query.toLowerCase().includes(q) ||
        d.subject.toLowerCase().includes(q) ||
        d.result.title.toLowerCase().includes(q) ||
        d.result.summary.toLowerCase().includes(q)
    );
  }, [doubts, doubtSearch]);

  const renderStructuredResult = () => {
    if (!result) return null;
    const nodeById = new Map((result.diagramNodes || []).map((n) => [n.id, n]));
    const activeDiag = selectedDiagNode ? nodeById.get(selectedDiagNode) : null;

    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
              <span>{prefs.subject}</span>
              <span>·</span>
              <span>{prefs.grade}</span>
              <span>·</span>
              <span>{prefs.syllabus}</span>
              {typeof result.score === 'number' && typeof result.maxMarks === 'number' && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">
                  Score: {result.score} / {result.maxMarks}
                </span>
              )}
            </div>
            <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-white">
              {result.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {result.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => speakScript(result.spokenScript || result.summary)}
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Volume2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Read Aloud</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                runTutorTool(section === 'tools' ? activeTool : teacherMode, {
                  overrideTopic: topicInput.trim() || result.title,
                  simpler: true,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Explain Simpler</span>
            </button>
            {onSaveAsNote && (
              <button
                type="button"
                onClick={() => {
                  onSaveAsNote({
                    title: result.title,
                    subject: prefs.subject,
                    cues: result.keyPoints.join('\n'),
                    summary: [
                      result.summary,
                      ...result.sections.map((s) => `${s.heading}: ${s.body}`),
                    ].join('\n\n'),
                  });
                  showToast('Saved lesson to Study Notes.');
                }}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save Note</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive Visual Mind Map */}
        {Array.isArray(result.mindMapBranches) && result.mindMapBranches.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Network className="w-4 h-4 text-emerald-600" />
              Interactive Chapter Mind Map
            </p>
            <div className="flex justify-center">
              <div className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow-sm">
                {result.title}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {result.mindMapBranches.map((br, i) => {
                const borderHex =
                  br.color && /^#[0-9a-fA-F]{6}$/.test(br.color)
                    ? br.color
                    : ['#4f46e5', '#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed'][i % 6];
                return (
                  <div
                    key={i}
                    className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2"
                    style={{ borderTopWidth: 3, borderTopColor: borderHex }}
                  >
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{br.label}</h4>
                    <ul className="space-y-1">
                      {br.children.map((child, ci) => (
                        <li
                          key={ci}
                          className="text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-1.5"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                            style={{ backgroundColor: borderHex }}
                          />
                          <span>{child}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Safe SVG Vector Diagram / Flowchart */}
        {Array.isArray(result.diagramNodes) && result.diagramNodes.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <GitFork className="w-4 h-4 text-violet-600" />
              Interactive Diagram (click any node for detail)
            </p>
            <svg viewBox="0 0 800 420" className="w-full h-auto rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <defs>
                <marker id="diag-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
                  <polygon points="0 0, 8 3, 0 6" fill="#64748b" />
                </marker>
              </defs>
              {(result.diagramEdges || []).map((edge, idx) => {
                const a = nodeById.get(edge.from);
                const b = nodeById.get(edge.to);
                if (!a || !b) return null;
                const x1 = 70 + (Math.max(0, Math.min(100, a.x)) / 100) * 660;
                const y1 = 50 + (Math.max(0, Math.min(100, a.y)) / 100) * 320;
                const x2 = 70 + (Math.max(0, Math.min(100, b.x)) / 100) * 660;
                const y2 = 50 + (Math.max(0, Math.min(100, b.y)) / 100) * 320;
                return (
                  <g key={idx}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#64748b"
                      strokeWidth="2"
                      markerEnd="url(#diag-arrow)"
                    />
                    {edge.label && (
                      <text
                        x={(x1 + x2) / 2}
                        y={(y1 + y2) / 2 - 6}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#475569"
                      >
                        {edge.label.slice(0, 22)}
                      </text>
                    )}
                  </g>
                );
              })}
              {result.diagramNodes.map((n, idx) => {
                const cx = 70 + (Math.max(0, Math.min(100, n.x)) / 100) * 660;
                const cy = 50 + (Math.max(0, Math.min(100, n.y)) / 100) * 320;
                const fill =
                  n.color && /^#[0-9a-fA-F]{6}$/.test(n.color)
                    ? n.color
                    : ['#4f46e5', '#0284c7', '#059669', '#d97706', '#7c3aed', '#dc2626'][idx % 6];
                const isSel = selectedDiagNode === n.id;
                return (
                  <g
                    key={n.id}
                    onClick={() => setSelectedDiagNode(n.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={cx - 64}
                      y={cy - 22}
                      width={128}
                      height={44}
                      rx={10}
                      fill={fill}
                      stroke={isSel ? '#0f172a' : '#ffffff'}
                      strokeWidth={isSel ? 3 : 2}
                    />
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#ffffff"
                    >
                      {n.label.slice(0, 19)}
                    </text>
                  </g>
                );
              })}
            </svg>
            {activeDiag && (
              <p className="text-xs text-slate-700 dark:text-slate-200 px-1">
                <strong>{activeDiag.label}:</strong> {activeDiag.detail || 'Selected component.'}
              </p>
            )}
          </div>
        )}

        {/* Interactive Flip Flashcards + Save Deck */}
        {Array.isArray(result.flashcards) && result.flashcards.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Generated Flashcards (click card to flip)
              </p>
              {onSaveAsFlashcardDeck && (
                <button
                  type="button"
                  onClick={() => {
                    onSaveAsFlashcardDeck({
                      title: result.title,
                      subject: prefs.subject,
                      cards: result.flashcards!,
                    });
                    showToast(`Saved ${result.flashcards!.length} flashcards to your Flashcards tab.`);
                  }}
                  className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Save Deck</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {result.flashcards.map((fc, i) => {
                const flipped = Boolean(flippedCards[i]);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setFlippedCards((p) => ({ ...p, [i]: !p[i] }))}
                    className={`p-3.5 rounded-xl border text-left transition-all min-h-[88px] flex flex-col justify-between ${
                      flipped
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {flipped ? `Answer #${i + 1}` : `Card #${i + 1} · Tap to reveal`}
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 mt-1">
                      {flipped ? fc.back : fc.front}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Organized Formulas */}
        {Array.isArray(result.formulas) && result.formulas.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {result.formulas.map((f, i) => (
              <div
                key={i}
                className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/50 dark:bg-orange-950/20 p-3.5 space-y-1.5"
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{f.name}</p>
                <p className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 font-mono text-xs sm:text-sm font-semibold text-indigo-700 dark:text-sky-300 border border-slate-200 dark:border-slate-800">
                  {f.expression}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>Variables:</strong> {f.variables}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  <strong>Example:</strong> {f.example}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Structured Lesson / Step-by-Step Sections */}
        {result.sections?.length > 0 && (
          <div className="space-y-2.5">
            {result.sections.map((sec, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-1"
              >
                <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span>{sec.heading}</span>
                </h4>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line pl-7">
                  {sec.body}
                </p>
              </div>
            ))}
          </div>
        )}

        {result.simplerAnalogy && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-950 dark:text-amber-100">
            <strong>Simple Real-Life Analogy:</strong> {result.simplerAnalogy}
          </div>
        )}

        {result.modelAnswer && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-1">
            <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
              Full-Marks Model Answer
            </p>
            <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
              {result.modelAnswer}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {result.keyPoints?.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Key Takeaways / Strengths
              </p>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {result.keyPoints.map((kp, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{kp}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.commonMistakes && result.commonMistakes.length > 0 && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 p-3 space-y-1.5">
              <p className="text-xs font-semibold text-rose-800 dark:text-rose-300">
                Common Mistakes / Improvements
              </p>
              <ul className="space-y-1 text-xs text-rose-900 dark:text-rose-200">
                {result.commonMistakes.map((cm, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    <span>{cm}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {result.practiceQuestions && result.practiceQuestions.length > 0 && (
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-3 space-y-1.5">
            <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
              Practice Questions &amp; Active Recall
            </p>
            <ol className="list-decimal list-inside space-y-1 text-xs text-slate-800 dark:text-slate-200">
              {result.practiceQuestions.map((pq, i) => (
                <li key={i}>{pq}</li>
              ))}
            </ol>
          </div>
        )}

        {result.extraItems && result.extraItems.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              Revision Schedule &amp; Reminders
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {result.extraItems.map((item, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] text-slate-700 dark:text-slate-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4 bg-slate-50/60 dark:bg-slate-950/40">
      {/* Hidden image upload input */}
      <input
        ref={imgInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          handleImagePick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Personalization & Progress Strip */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h2 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                StudyFlow AI · Ultimate Tutor Studio
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Personalized teaching · 17 global subjects · 29 languages · 12 AI learning tools
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
              <Flame className="w-3.5 h-3.5" />
              {prefs.lessonsDone} Lessons
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <Award className="w-3.5 h-3.5" />
              {prefs.examsTaken > 0 ? `${avgExam}% Avg (${prefs.examsTaken})` : '0 Exams'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              <History className="w-3.5 h-3.5" />
              {doubts.length} Saved
            </span>
          </div>
        </div>

        {/* Grade / Syllabus / Subject / Level / Language Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          <select
            value={prefs.grade}
            onChange={(e) => setPrefs((p) => ({ ...p, grade: e.target.value }))}
            aria-label="Class or grade"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          >
            {GRADE_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={prefs.syllabus}
            onChange={(e) => setPrefs((p) => ({ ...p, syllabus: e.target.value }))}
            aria-label="Syllabus"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          >
            {SYLLABUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={prefs.subject}
            onChange={(e) => setPrefs((p) => ({ ...p, subject: e.target.value }))}
            aria-label="Subject"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          >
            {GLOBAL_SUBJECTS.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <select
            value={prefs.learningLevel}
            onChange={(e) =>
              setPrefs((p) => ({
                ...p,
                learningLevel: e.target.value as TutorPrefs['learningLevel'],
              }))
            }
            aria-label="Learning level"
            className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100"
          >
            <option value="beginner">Level: Beginner</option>
            <option value="intermediate">Level: Intermediate</option>
            <option value="advanced">Level: Advanced</option>
          </select>

          <label className="col-span-2 sm:col-span-1 inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100">
            <Globe className="w-3.5 h-3.5 text-indigo-600 dark:text-sky-400 shrink-0" />
            <select
              value={tutorLang}
              onChange={(e) => {
                setTutorLang(e.target.value);
                onChangeLanguage?.(e.target.value);
              }}
              aria-label="Tutor language"
              className="w-full bg-transparent focus:outline-none text-xs"
            >
              {TUTOR_LANG_OPTIONS.map((l) => (
                <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                  {l.native === l.label ? l.label : `${l.native} · ${l.label}`}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* 4 Section Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          {(
            [
              { id: 'teacher', label: 'Personal Teacher & Doubts', Icon: HelpCircle },
              { id: 'tools', label: '12 AI Learning Tools', Icon: Sparkles },
              { id: 'whiteboard', label: 'Interactive Whiteboard', Icon: PenTool },
              { id: 'exam', label: 'AI Exam Prep', Icon: ClipboardCheck },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSection(id);
                setErrorMsg(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-xs font-semibold transition-colors ${
                section === id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Feedback banners */}
      {toastMsg && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200">
          {toastMsg}
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2"
        >
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* SECTION 1: PERSONAL TEACHER, SMART DOUBT SOLVER & HOMEWORK ASSISTANT */}
      {section === 'teacher' && (
        <div className="space-y-4">
          <AnimatedTeacherStage
            companion={companion}
            expression={avatarExpression}
            speaking={speaking}
            paused={paused}
            captionText={captionText}
            hasAudioScript={Boolean(result?.spokenScript || result?.summary)}
            onSelectCompanion={(id) => setPrefs((p) => ({ ...p, companionId: id }))}
            onPlayOrResume={handleResumeOrPlay}
            onPause={handlePauseSpeech}
            onReplay={() => {
              if (result?.spokenScript || result?.summary) {
                speakScript(result.spokenScript || result.summary);
              }
            }}
            onStop={stopSpeech}
          />

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'personal-teacher', label: 'AI Personal Teacher' },
                  { id: 'doubt-solver', label: 'Smart Doubt Solver (Text / Voice / Photo)' },
                  { id: 'homework-guide', label: 'AI Homework Assistant (Guided)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTeacherMode(m.id)}
                  className={`px-3 h-8 rounded-lg text-xs font-medium border transition-colors ${
                    teacherMode === m.id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {uploadedImg && (
              <div className="inline-flex items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                <img
                  src={uploadedImg.dataUrl}
                  alt="Uploaded question"
                  className="w-12 h-12 rounded-lg object-cover"
                />
                <span className="text-xs text-slate-700 dark:text-slate-200 max-w-[180px] truncate">
                  {uploadedImg.name}
                </span>
                <button
                  type="button"
                  onClick={() => setUploadedImg(null)}
                  className="p-1 text-slate-400 hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <textarea
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              rows={3}
              aria-label="Ask your AI teacher"
              placeholder={
                teacherMode === 'homework-guide'
                  ? 'Paste your homework question here for step-by-step guidance without just copying...'
                  : teacherMode === 'doubt-solver'
                  ? 'Type a doubt, math equation, upload a question photo, or tap the Mic to speak...'
                  : `Ask ${companion.name} to teach any ${prefs.subject} topic for ${prefs.grade}...`
              }
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleMic}
                  className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-semibold border transition-colors ${
                    isRecordingMic
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {isRecordingMic ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isRecordingMic ? 'Stop & Ask' : 'Ask by Voice'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Upload Question Photo</span>
                </button>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => runTutorTool(teacherMode, { autoSpeakReply: true })}
                className="inline-flex items-center gap-1.5 px-5 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>
                  {teacherMode === 'homework-guide'
                    ? 'Guide Me Step by Step'
                    : teacherMode === 'doubt-solver'
                    ? 'Solve Doubt'
                    : 'Teach & Speak Aloud'}
                </span>
              </button>
            </div>
          </div>

          {renderStructuredResult()}
        </div>
      )}

      {/* SECTION 2: ALL 12 AI LEARNING TOOLS */}
      {section === 'tools' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {TWELVE_TOOLS.map(({ id, title, desc, Icon, accent }) => {
              const active = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTool(id);
                    setErrorMsg(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all space-y-1 ${
                    active
                      ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/50 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 shrink-0 ${accent}`} />
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {desc}
                  </p>
                </button>
              );
            })}
          </div>

          {activeTool === 'doubt-history' ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Saved Doubt &amp; Lesson History ({doubts.length})
                </h3>
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    value={doubtSearch}
                    onChange={(e) => setDoubtSearch(e.target.value)}
                    placeholder="Search saved doubts..."
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>
              {filteredDoubts.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No saved doubts yet. Every explanation you generate is saved here automatically.
                </p>
              ) : (
                <div className="space-y-2 max-h-[380px] overflow-y-auto">
                  {filteredDoubts.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setResult(item.result);
                          setTopicInput(item.query);
                          setCaptionText(item.result.spokenScript || item.result.summary);
                        }}
                        className="flex-1 text-left min-w-0 space-y-0.5"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {item.result.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                          {item.subject} · {item.grade} · {item.tool} ·{' '}
                          {formatLocalDate(item.createdAt)}
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakScript(item.result.spokenScript || item.result.summary)}
                          title="Read aloud"
                          className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDoubts((prev) => prev.filter((d) => d.id !== item.id))}
                          title="Delete"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {renderStructuredResult()}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {TWELVE_TOOLS.find((t) => t.id === activeTool)?.title}
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {prefs.subject} · {prefs.grade}
                  </span>
                </div>

                <textarea
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  rows={activeTool === 'chapter-reader' ? 4 : 2}
                  placeholder={
                    activeTool === 'chapter-reader'
                      ? 'Paste a textbook chapter or enter a chapter name to read aloud & summarize...'
                      : activeTool === 'answer-evaluator'
                      ? 'Enter the exam question here...'
                      : `Enter a ${prefs.subject} chapter or topic...`
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />

                {activeTool === 'answer-evaluator' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        Your Written Answer
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <span>Max Marks:</span>
                        <input
                          type="number"
                          min={2}
                          max={100}
                          value={maxMarksInput}
                          onChange={(e) => setMaxMarksInput(Number(e.target.value) || 10)}
                          className="w-16 h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                        />
                      </label>
                    </div>
                    <textarea
                      value={studentAnswerInput}
                      onChange={(e) => setStudentAnswerInput(e.target.value)}
                      rows={4}
                      placeholder="Write or paste your answer to evaluate against marking criteria..."
                      className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs sm:text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-xl text-xs font-medium border ${
                      isRecordingMic
                        ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {isRecordingMic ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{isRecordingMic ? 'Stop & Run' : 'Speak Topic'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => runTutorTool(activeTool)}
                    className="inline-flex items-center gap-1.5 px-5 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>
                      {activeTool === 'chapter-reader'
                        ? 'Prepare & Read Aloud'
                        : activeTool === 'answer-evaluator'
                        ? 'Evaluate Answer'
                        : 'Generate'}
                    </span>
                  </button>
                </div>
              </div>

              {renderStructuredResult()}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: AI INTERACTIVE WHITEBOARD */}
      {section === 'whiteboard' && (
        <div className="space-y-4">
          <AiInteractiveWhiteboard
            subject={prefs.subject}
            solving={loading}
            onSolveWithAi={async (imageDataUrl, notePrompt) => {
              setTopicInput(notePrompt);
              await runTutorTool('doubt-solver', {
                overrideTopic: notePrompt,
                overrideImageDataUrl: imageDataUrl,
                autoSpeakReply: false,
              });
            }}
            onSaveBoardNote={
              onSaveAsNote
                ? (title, summary) =>
                    onSaveAsNote({
                      title,
                      subject: prefs.subject,
                      cues: 'Interactive Whiteboard Session',
                      summary,
                    })
                : undefined
            }
          />
          {renderStructuredResult()}
        </div>
      )}

      {/* SECTION 4: AI EXAM PREPARATION & TIMED MOCK TESTS */}
      {section === 'exam' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Generate Chapter-Wise Timed Mock Examination
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input
                type="text"
                value={examChapter}
                onChange={(e) => setExamChapter(e.target.value)}
                placeholder="Chapter name (e.g. Quadratic Equations, Optics)..."
                className="sm:col-span-2 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
              />
              <select
                value={examDifficulty}
                onChange={(e) => setExamDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard / Board</option>
              </select>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <label className="flex items-center gap-1">
                  MCQ
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={mcqCount}
                    onChange={(e) => setMcqCount(Number(e.target.value) || 5)}
                    className="w-11 h-9 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs"
                  />
                </label>
                <label className="flex items-center gap-1">
                  S
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={shortCount}
                    onChange={(e) => setShortCount(Number(e.target.value) || 0)}
                    className="w-10 h-9 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs"
                  />
                </label>
                <label className="flex items-center gap-1">
                  L
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={longCount}
                    onChange={(e) => setLongCount(Number(e.target.value) || 0)}
                    className="w-10 h-9 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xs"
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={handleGenerateExam}
                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>Build Mock Test</span>
              </button>
            </div>

            {prefs.weakTopics.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                <span className="text-slate-500 font-medium">Focus Areas:</span>
                {prefs.weakTopics.map((wt) => (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => setExamChapter(wt)}
                    className="px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900 hover:underline"
                  >
                    {wt}
                  </button>
                ))}
              </div>
            )}
          </div>

          {examPaper && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h4 className="text-base font-display font-bold text-slate-900 dark:text-white">
                    {examPaper.examTitle}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {examPaper.mcqs.length} MCQs · {examPaper.shortQuestions.length} Short ·{' '}
                    {examPaper.longQuestions.length} Long
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-mono font-semibold ${
                      examSecondsLeft < 120 && examRunning
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {Math.floor(examSecondsLeft / 60)}:
                    {String(examSecondsLeft % 60).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    onClick={handleDownloadModelPaper}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Model Paper</span>
                  </button>
                </div>
              </div>

              {examReport && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                      Result: {examReport.pct}% (MCQ {examReport.mcqScore}/{examReport.mcqTotal}
                      {examReport.writtenTotal > 0
                        ? ` · Written ${examReport.writtenScore}/${examReport.writtenTotal}`
                        : ''}
                      )
                    </p>
                  </div>
                  <p className="text-xs text-emerald-900 dark:text-emerald-100">
                    {examReport.overallFeedback}
                  </p>
                </div>
              )}

              {/* MCQs */}
              <div className="space-y-3">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Section A · Multiple Choice Questions
                </h5>
                {examPaper.mcqs.map((q, qi) => {
                  const picked = examMcqPicks[q.id];
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                    >
                      <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                        {qi + 1}. {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oi) => {
                          const isPicked = picked === oi;
                          const isCorrect = q.correctIndex === oi;
                          const tone = examReport
                            ? isCorrect
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100'
                              : isPicked
                              ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
                              : 'border-slate-200 dark:border-slate-800'
                            : isPicked
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800';
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={Boolean(examReport)}
                              onClick={() => setExamMcqPicks((p) => ({ ...p, [q.id]: oi }))}
                              className={`px-3 py-2 rounded-lg border text-left text-xs transition-colors ${tone}`}
                            >
                              <strong className="mr-1.5">{String.fromCharCode(65 + oi)}.</strong>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {examReport && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-1">
                          <strong>Explanation:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Short & Long Questions */}
              {[...examPaper.shortQuestions, ...examPaper.longQuestions].length > 0 && (
                <div className="space-y-3">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Section B · Short &amp; Long Answer Questions
                  </h5>
                  {[...examPaper.shortQuestions, ...examPaper.longQuestions].map((q, qi) => {
                    const evalItem = examReport?.evaluations.find((e) => e.id === q.id);
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                            {qi + 1}. {q.question}
                          </p>
                          <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                            {q.marks}m
                          </span>
                        </div>
                        <textarea
                          rows={q.marks >= 5 ? 4 : 3}
                          disabled={Boolean(examReport)}
                          value={examWrittenAns[q.id] || ''}
                          onChange={(e) =>
                            setExamWrittenAns((p) => ({ ...p, [q.id]: e.target.value }))
                          }
                          placeholder="Write your answer here..."
                          className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
                        />
                        {examReport && (
                          <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-2.5 text-[11px] space-y-1">
                            {evalItem && (
                              <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                                Marks: {evalItem.awardedMarks} / {evalItem.maxMarks} —{' '}
                                {evalItem.feedback}
                              </p>
                            )}
                            <p className="text-slate-600 dark:text-slate-300">
                              <strong>Model Answer:</strong> {q.modelAnswer}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {!examReport && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={examGrading}
                    onClick={handleSubmitExam}
                    className="inline-flex items-center gap-2 px-6 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {examGrading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ClipboardCheck className="w-4 h-4" />
                    )}
                    <span>Submit &amp; Evaluate Exam</span>
                  </button>
                </div>
              )}

              {examPaper.revisionPlan?.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Chapter Revision Plan
                  </p>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 dark:text-slate-300">
                    {examPaper.revisionPlan.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  Atom,
  BookOpen,
  Box,
  Check,
  CheckCircle2,
  Circle,
  ExternalLink,
  Flame,
  FlaskConical,
  HeartPulse,
  Leaf,
  Loader2,
  Mic,
  MicOff,
  Moon,
  Orbit,
  Palette,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Sun,
  Sunset,
  Triangle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { THREE_EXHIBITS, ThreeModelId } from '../data/knowledgeUniverseData';
import {
  findNcertChapterForModel,
  NCERT_SCIENCE_CHAPTERS,
  NcertActivity,
} from '../data/ncertScienceData';
import {
  BACKDROP_COLOR_SWATCHES,
  MODEL_COLOR_SWATCHES,
  STUDIO_THEME_PRESETS,
  StudioProfileSettings,
  TEACHER_COMPANIONS,
} from '../data/studioProfiles';
import { LanguageCode } from '../i18n/types';
import {
  Procedural3DBlueprint,
  StudioLightingMood,
  ThreeModelViewport,
} from './three/ThreeModelViewport';
import { TeacherAvatarPortrait } from './TeacherAvatarPortrait';
import {
  getBestAudioRecorderMime,
  requestBrowserMicrophoneStream,
  stopMediaStream,
  transcribeAudioBlob,
} from '../utils/microphoneAccess';

interface WonderLab3DStudioPanelProps {
  language: LanguageCode;
  isDark: boolean;
  profile: StudioProfileSettings;
  onToggleDark: () => void;
  onUpdateProfile: (patch: Partial<StudioProfileSettings>) => void;
  onOpenSettings: () => void;
  onEarnXp?: (xp: number, meta?: { quizzesPlayed?: number }) => void;
  onAskStudyFlowAi?: () => void;
}

interface CoreExperimentSpec {
  id: ThreeModelId;
  title: string;
  branch: string;
  Icon: typeof Flame;
  materials: string[];
  steps: string[];
}

const SIX_CORE_EXPERIMENTS: CoreExperimentSpec[] = [
  {
    id: 'volcano',
    title: 'Volcano Eruption',
    branch: 'Earth Science',
    Icon: Flame,
    materials: [
      'Volcanic cone model / cutaway tray',
      'Magma chamber pressure indicator',
      'Baking soda & vinegar (safe classroom demo)',
      'Safety goggles & observation sheet',
    ],
    steps: [
      'Inspect the underground magma chamber and layered rock strata in 3D.',
      'Open the cutaway view to trace the main conduit vent to the summit crater.',
      'Increase eruption intensity to observe gas pressure lifting molten lava.',
      'Record how ash plumes spread upward while cooled lava builds the cone.',
    ],
  },
  {
    id: 'solar-system',
    title: 'Solar System',
    branch: 'Space Science',
    Icon: Orbit,
    materials: [
      '3D Solar System orbital model',
      'Orbital speed / intensity slider',
      'Notebook for planet distance comparison',
    ],
    steps: [
      'Locate the Sun at the center holding 99.86% of total system mass.',
      'Compare the rapid orbits of rocky inner planets with outer gas giants.',
      'Zoom into Earth and Moon to observe axial stability and lunar orbit.',
      'Inspect Saturn’s icy rings and the asteroid belt between Mars and Jupiter.',
    ],
  },
  {
    id: 'human-heart',
    title: 'Human Heart',
    branch: 'Biology',
    Icon: HeartPulse,
    materials: [
      '3D four-chambered heart cutaway model',
      'Stopwatch (for measuring resting pulse)',
      'Circulation diagram notebook',
    ],
    steps: [
      'Count your resting wrist pulse for 60 seconds and note beats per minute.',
      'Locate the right atrium and right ventricle carrying deoxygenated blood.',
      'Follow oxygen-rich blood returning to the left atrium and left ventricle.',
      'Observe the thick left ventricle wall pumping blood into the aorta.',
    ],
  },
  {
    id: 'atom-bohr',
    title: 'Bohr Atom',
    branch: 'Chemistry',
    Icon: Atom,
    materials: [
      '3D Bohr atomic shell model',
      'Periodic table reference chart',
      'Pencil & shell occupancy sheet (2n²)',
    ],
    steps: [
      'Click the central nucleus made of positively charged protons and neutrons.',
      'Count electrons in the inner K shell (max 2×1² = 2).',
      'Check the L shell capacity (max 2×2² = 8) around the nucleus.',
      'Identify outer valence electrons that govern chemical bonding.',
    ],
  },
  {
    id: 'physics-prism',
    title: 'Light Prism',
    branch: 'Physics · Optics',
    Icon: Triangle,
    materials: [
      'Triangular glass prism',
      'Narrow white light beam / torch',
      'White paper screen & protractor',
    ],
    steps: [
      'Aim a narrow beam of white light onto one angled face of the glass prism.',
      'Observe refraction bending light inward as it enters denser glass.',
      'Note how violet bends most and red bends least exiting the prism.',
      'Record all seven spectrum colors in order (VIBGYOR).',
    ],
  },
  {
    id: 'plant-cell',
    title: 'Plant Cell',
    branch: 'Biology',
    Icon: Leaf,
    materials: [
      '3D Plant Cell cutaway model',
      'Onion peel slide & microscope (lab version)',
      'Organelle identification chart',
    ],
    steps: [
      'Examine the rigid cellulose cell wall protecting the cell boundary.',
      'Locate the green chloroplasts capturing sunlight for photosynthesis.',
      'Identify the nucleus directing DNA transcription and cell growth.',
      'Inspect mitochondria converting glucose into usable ATP energy.',
    ],
  },
];

interface TeacherReplyData {
  headline: string;
  explanation: string;
  keySteps: string[];
  ncertNote: string;
  spokenScript: string;
  checkQuestion: string;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecCtor(): (new () => SpeechRecLike) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecLike;
    webkitSpeechRecognition?: new () => SpeechRecLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function getSpeechLocale(code: LanguageCode): string {
  const map: Record<string, string> = {
    en: 'en-IN',
    hi: 'hi-IN',
    te: 'te-IN',
    ta: 'ta-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
    bn: 'bn-IN',
    mr: 'mr-IN',
    gu: 'gu-IN',
    pa: 'pa-IN',
    es: 'es-ES',
    fr: 'fr-FR',
    de: 'de-DE',
    ar: 'ar-SA',
    zh: 'zh-CN',
    ja: 'ja-JP',
    ko: 'ko-KR',
  };
  return map[code] || 'en-US';
}

export function WonderLab3DStudioPanel({
  language,
  isDark,
  profile,
  onToggleDark,
  onUpdateProfile,
  onOpenSettings,
  onEarnXp,
  onAskStudyFlowAi,
}: WonderLab3DStudioPanelProps) {
  const accentHex = profile.themeColorHex || '#4338ca';

  const [activeModelId, setActiveModelId] = useState<ThreeModelId>('volcano');
  const [activeActivity, setActiveActivity] = useState<NcertActivity | null>(null);
  const [customBlueprint, setCustomBlueprint] = useState<Procedural3DBlueprint | null>(null);

  // Active top panel from the 3 primary actions
  const [activeDrawer, setActiveDrawer] = useState<
    'none' | 'do-experiment' | 'ncert-books' | 'add-color' | 'create-3d'
  >('none');

  // Live 3D Color & Lighting states
  const [modelTintColor, setModelTintColor] = useState<string>('');
  const [backdropColor, setBackdropColor] = useState<string>('');
  const [lightingMood, setLightingMood] = useState<StudioLightingMood>('night');

  // Do Experiment interactive checklist states
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [checkedMaterials, setCheckedMaterials] = useState<Record<string, boolean>>({});

  // NCERT Books search & class filter
  const [ncertClassFilter, setNcertClassFilter] = useState<number>(0);
  const [ncertSearch, setNcertSearch] = useState('');

  // Direct 3D Creation states
  const [create3dPrompt, setCreate3dPrompt] = useState('');
  const [create3dLoading, setCreate3dLoading] = useState(false);
  const [create3dError, setCreate3dError] = useState<string | null>(null);

  // Ask Bar & AI Teacher states
  const [askInput, setAskInput] = useState('');
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [teacherReply, setTeacherReply] = useState<TeacherReplyData | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recRef = useRef<SpeechRecLike | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const micChunksRef = useRef<Blob[]>([]);

  const selectedCompanion = useMemo(
    () =>
      TEACHER_COMPANIONS.find((c) => c.id === profile.selectedCompanionId) ||
      TEACHER_COMPANIONS[0],
    [profile.selectedCompanionId]
  );

  const activeCoreExp = useMemo(
    () => SIX_CORE_EXPERIMENTS.find((e) => e.id === activeModelId) || null,
    [activeModelId]
  );

  const activeExhibitSpec = useMemo(
    () => THREE_EXHIBITS.find((e) => e.id === activeModelId) || THREE_EXHIBITS[0],
    [activeModelId]
  );

  const linkedNcertChapter = useMemo(
    () => findNcertChapterForModel(activeModelId),
    [activeModelId]
  );

  const currentExperimentTitle = customBlueprint
    ? customBlueprint.title
    : activeActivity
    ? `${activeActivity.code}: ${activeActivity.title}`
    : activeExhibitSpec.title;

  const currentMaterials = activeActivity
    ? activeActivity.materials
    : activeCoreExp
    ? activeCoreExp.materials
    : ['Interactive 3D Model Viewer', 'Part Inspector', 'Observation Notebook'];

  const currentSteps = activeActivity
    ? activeActivity.steps
    : activeCoreExp
    ? activeCoreExp.steps
    : activeExhibitSpec.parts.map(
        (p) => `Inspect ${p.name}: ${p.role}`
      );

  const stopVoice = useCallback(() => {
    stopNaturalVoice();
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      recRef.current?.stop();
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
        try {
          mediaRecRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopMediaStream(micStreamRef.current);
      micStreamRef.current = null;
      stopVoice();
    };
  }, [stopVoice]);

  const speakSafe = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      const rate = profile.voiceRate || selectedCompanion.voiceRate || 1.0;
      const speed = rate <= 0.9 ? 'slow' : rate >= 1.12 ? 'fast' : 'normal';
      void speakClearVoice(text, {
        language,
        speed,
        voiceName: 'Kore',
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    },
    [language, profile.voiceRate, selectedCompanion]
  );

  const handleSelectExperimentBubble = (id: ThreeModelId) => {
    setActiveModelId(id);
    setActiveActivity(null);
    setCustomBlueprint(null);
    setCheckedSteps({});
    setCheckedMaterials({});
    setTeacherReply(null);
    setTeacherError(null);
  };

  const handleLaunchNcertActivity = (act: NcertActivity) => {
    setActiveModelId(act.modelId);
    setActiveActivity(act);
    setCustomBlueprint(null);
    setCheckedSteps({});
    setCheckedMaterials({});
    setActiveDrawer('do-experiment');
  };

  const callTeacherApi = async (mode: 'teacher-lesson' | 'ask', customQ?: string) => {
    const q = (customQ ?? askInput).trim();
    if (mode === 'ask' && !q) return;
    setTeacherLoading(true);
    setTeacherError(null);
    stopVoice();
    try {
      const resp = await fetch('/api/wonderlab-teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          experimentTitle: currentExperimentTitle,
          question: q,
          grade: profile.grade || 'Class 8',
          language,
          teacherName: selectedCompanion.name,
          ncertTitle: linkedNcertChapter?.title || '',
          ncertClass: linkedNcertChapter?.classLevel || '',
          mode,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.explanation) {
        throw new Error(data?.error || 'Could not load AI explanation.');
      }
      const typed = data as TeacherReplyData;
      setTeacherReply(typed);
      if (mode === 'ask' && customQ === undefined) {
        setAskInput('');
      }
      if (typed.spokenScript) {
        speakSafe(typed.spokenScript);
      }
      onEarnXp?.(10);
    } catch (err) {
      setTeacherError(err instanceof Error ? err.message : 'Unable to reach AI Teacher.');
    } finally {
      setTeacherLoading(false);
    }
  };

  const handleToggleMic = async (autoAskAfterSpeech: boolean) => {
    if (isListening) {
      recRef.current?.stop();
      if (mediaRecRef.current && mediaRecRef.current.state !== 'inactive') {
        try {
          mediaRecRef.current.stop();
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

    stopVoice();
    setTeacherError(null);

    // Explicitly request real browser microphone permission first
    const perm = await requestBrowserMicrophoneStream();
    if (!perm.ok || !perm.stream) {
      setTeacherError(perm.error || 'Microphone permission is required to talk.');
      return;
    }

    const startRecorderCapture = (stream: MediaStream) => {
      if (typeof MediaRecorder === 'undefined') {
        stopMediaStream(stream);
        setTeacherError('Voice recording is not supported in this browser.');
        return;
      }
      micStreamRef.current = stream;
      micChunksRef.current = [];
      const mime = getBestAudioRecorderMime();
      const recorder = mime
        ? new MediaRecorder(stream, { mimeType: mime })
        : new MediaRecorder(stream);
      mediaRecRef.current = recorder;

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
        setTeacherLoading(true);
        try {
          const spoken = await transcribeAudioBlob(blob, language);
          if (spoken) {
            setAskInput(spoken);
            if (autoAskAfterSpeech) {
              await callTeacherApi('ask', spoken);
            }
          } else {
            setTeacherError('Could not hear speech clearly. Tap the mic and try again.');
          }
        } catch (err) {
          setTeacherError(
            err instanceof Error ? err.message : 'Could not transcribe voice input.'
          );
        } finally {
          setTeacherLoading(false);
        }
      };

      recorder.start(200);
      setIsListening(true);
    };

    const Ctor = getSpeechRecCtor();
    if (!Ctor) {
      startRecorderCapture(perm.stream);
      return;
    }

    // Release temporary permission check stream before SpeechRecognition starts
    stopMediaStream(perm.stream);
    const rec = new Ctor();
    rec.lang = getSpeechLocale(language);
    rec.interimResults = false;
    rec.continuous = false;

    rec.onresult = (ev) => {
      const parts: string[] = [];
      for (let i = 0; i < ev.results.length; i++) {
        parts.push(ev.results[i][0]?.transcript || '');
      }
      const spoken = parts.join(' ').trim();
      if (spoken) {
        setAskInput(spoken);
        if (autoAskAfterSpeech) {
          callTeacherApi('ask', spoken);
        }
      }
    };
    rec.onerror = async () => {
      setIsListening(false);
      // Automatic MediaRecorder fallback if browser SpeechRecognition fails
      const retry = await requestBrowserMicrophoneStream();
      if (retry.ok && retry.stream) {
        startRecorderCapture(retry.stream);
      }
    };
    rec.onend = () => setIsListening(false);
    recRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
      const retry = await requestBrowserMicrophoneStream();
      if (retry.ok && retry.stream) {
        startRecorderCapture(retry.stream);
      }
    }
  };

  const handleCreateDirect3D = async () => {
    const prompt = create3dPrompt.trim();
    if (!prompt || create3dLoading) return;
    setCreate3dLoading(true);
    setCreate3dError(null);
    try {
      const resp = await fetch('/api/create-3d-blueprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          grade: profile.grade || 'Class 8',
          language,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !Array.isArray(data?.parts) || data.parts.length === 0) {
        throw new Error(data?.error || 'Could not build 3D model.');
      }
      const bp = data as Procedural3DBlueprint;
      setCustomBlueprint(bp);
      setActiveActivity(null);
      if (bp.suggestedBackdrop) {
        setBackdropColor(bp.suggestedBackdrop);
      }
      setActiveDrawer('none');
      onEarnXp?.(20);
    } catch (err) {
      setCreate3dError(err instanceof Error ? err.message : '3D creation failed.');
    } finally {
      setCreate3dLoading(false);
    }
  };

  const filteredNcertChapters = useMemo(() => {
    const q = ncertSearch.trim().toLowerCase();
    return NCERT_SCIENCE_CHAPTERS.filter((ch) => {
      if (ncertClassFilter !== 0 && ch.classLevel !== ncertClassFilter) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        `class ${ch.classLevel}`.includes(q) ||
        ch.activities.some(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.aim.toLowerCase().includes(q) ||
            a.code.toLowerCase().includes(q)
        )
      );
    });
  }, [ncertClassFilter, ncertSearch]);

  const completedStepsCount = currentSteps.filter((_, i) => checkedSteps[`s-${i}`]).length;
  const stepPct = currentSteps.length > 0 ? Math.round((completedStepsCount / currentSteps.length) * 100) : 0;

  const displayName = profile.name.trim() || 'Student';
  const initials = displayName.slice(0, 2).toUpperCase();

  const renderAskBar = (compact = false) => (
    <div
      className={`rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm ${
        compact ? 'p-2' : 'p-2.5 sm:p-3'
      }`}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          callTeacherApi('ask');
        }}
        className="flex items-center gap-2"
      >
        <button
          type="button"
          onClick={() => handleToggleMic(true)}
          aria-label={isListening ? 'Stop listening' : 'Ask with microphone'}
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            isListening
              ? 'bg-rose-600 text-white animate-pulse'
              : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={askInput}
          onChange={(e) => setAskInput(e.target.value)}
          placeholder={`Ask about ${currentExperimentTitle} (${profile.grade})...`}
          aria-label="Ask science question"
          className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
        />

        <button
          type="submit"
          disabled={teacherLoading || !askInput.trim()}
          style={{ backgroundColor: accentHex }}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-40 transition-opacity shrink-0"
        >
          {teacherLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">Ask</span>
        </button>
      </form>
    </div>
  );

  const renderSixExperimentBubbles = () => (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      {SIX_CORE_EXPERIMENTS.map((exp) => {
        const IconComp = exp.Icon;
        const active = !customBlueprint && activeModelId === exp.id;
        return (
          <button
            key={exp.id}
            type="button"
            onClick={() => handleSelectExperimentBubble(exp.id)}
            style={
              active
                ? {
                    borderColor: accentHex,
                    backgroundColor: isDark ? `${accentHex}30` : `${accentHex}14`,
                  }
                : undefined
            }
            className={`flex items-center gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
              active
                ? 'shadow-sm'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span
              style={active ? { backgroundColor: accentHex } : undefined}
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                active
                  ? 'text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <IconComp className="w-4 h-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate">
                {exp.title}
              </span>
              <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {exp.branch}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Studio Toolbar: Title + Clickable Profile Summary + Theme Toggle + Direct 3D + Settings */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{ backgroundColor: accentHex }}
            className="w-10 h-10 rounded-xl text-white flex items-center justify-center shadow-xs shrink-0"
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-display font-semibold text-slate-900 dark:text-white truncate">
              3D Science Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Grade-adapted explanations · {profile.grade} · Official NCERT Class 6–10
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setActiveDrawer((d) => (d === 'create-3d' ? 'none' : 'create-3d'))
            }
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
              activeDrawer === 'create-3d'
                ? 'text-white border-transparent'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            style={activeDrawer === 'create-3d' ? { backgroundColor: accentHex } : undefined}
          >
            <Box className="w-3.5 h-3.5" />
            <span>Direct 3D Create</span>
          </button>

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {profile.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={displayName}
                className="w-6 h-6 rounded-full object-cover border border-slate-300 dark:border-slate-600"
              />
            ) : (
              <span
                style={{ backgroundColor: accentHex }}
                className="w-6 h-6 rounded-full text-white text-[10px] font-semibold flex items-center justify-center"
              >
                {initials}
              </span>
            )}
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[90px] truncate">
              {displayName}
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
              · {profile.grade}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open studio settings"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* 3 + 3 + 3 Workspace Grid */}
      {/* Top 3 Primary Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() =>
            setActiveDrawer((d) => (d === 'do-experiment' ? 'none' : 'do-experiment'))
          }
          style={
            activeDrawer === 'do-experiment'
              ? { backgroundColor: accentHex, borderColor: accentHex }
              : undefined
          }
          className={`flex items-center justify-center gap-2 h-12 rounded-2xl border text-sm font-semibold transition-all ${
            activeDrawer === 'do-experiment'
              ? 'text-white shadow-md'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <FlaskConical className="w-4 h-4" />
          <span>Do Experiment</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveDrawer((d) => (d === 'ncert-books' ? 'none' : 'ncert-books'))
          }
          style={
            activeDrawer === 'ncert-books'
              ? { backgroundColor: accentHex, borderColor: accentHex }
              : undefined
          }
          className={`flex items-center justify-center gap-2 h-12 rounded-2xl border text-sm font-semibold transition-all ${
            activeDrawer === 'ncert-books'
              ? 'text-white shadow-md'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>NCERT Books</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveDrawer((d) => (d === 'add-color' ? 'none' : 'add-color'))
          }
          style={
            activeDrawer === 'add-color'
              ? { backgroundColor: accentHex, borderColor: accentHex }
              : undefined
          }
          className={`flex items-center justify-center gap-2 h-12 rounded-2xl border text-sm font-semibold transition-all ${
            activeDrawer === 'add-color'
              ? 'text-white shadow-md'
              : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Add Color</span>
        </button>
      </div>

      {/* Rows 2 & 3: Six Experiment Bubbles (3 + 3) */}
      {renderSixExperimentBubbles()}

      {/* Expandable Panel: Direct 3D Model Creation */}
      {activeDrawer === 'create-3d' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Direct 3D Model Creation
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Type any science object to build an interactive Three.js 3D model directly on stage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCreateDirect3D();
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={create3dPrompt}
              onChange={(e) => setCreate3dPrompt(e.target.value)}
              placeholder="Describe the 3D object to build..."
              className="flex-1 min-w-[220px] h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
            />
            <button
              type="submit"
              disabled={create3dLoading || !create3dPrompt.trim()}
              style={{ backgroundColor: accentHex }}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-xl text-white text-xs font-semibold disabled:opacity-45"
            >
              {create3dLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Building 3D...</span>
                </>
              ) : (
                <>
                  <Box className="w-4 h-4" />
                  <span>Create in 3D</span>
                </>
              )}
            </button>
            {customBlueprint && (
              <button
                type="button"
                onClick={() => setCustomBlueprint(null)}
                className="px-3 h-10 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Reset Model
              </button>
            )}
          </form>
          {create3dError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{create3dError}</p>
          )}
        </div>
      )}

      {/* Expandable Panel: Add Color (App Theme + 3D Model + 3D Backdrop + Lighting Mood) */}
      {activeDrawer === 'add-color' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Live Color &amp; Lighting Studio
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setModelTintColor('');
                  setBackdropColor('');
                  setLightingMood('night');
                  onUpdateProfile({ themeColorHex: '#4338ca' });
                }}
                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveDrawer('none')}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 1. App Theme Color */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  App Theme Color
                </span>
                <input
                  type="color"
                  aria-label="Custom app theme color"
                  value={accentHex}
                  onChange={(e) => onUpdateProfile({ themeColorHex: e.target.value })}
                  className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {STUDIO_THEME_PRESETS.map((p) => {
                  const active = accentHex.toLowerCase() === p.hex.toLowerCase();
                  return (
                    <button
                      key={p.id}
                      type="button"
                      title={p.name}
                      onClick={() => onUpdateProfile({ themeColorHex: p.hex })}
                      style={{ backgroundColor: p.hex }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-white border-2 transition-transform ${
                        active ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. 3D Model Color */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  3D Model &amp; Glow Color
                </span>
                <input
                  type="color"
                  aria-label="Custom 3D model color"
                  value={modelTintColor || '#4f46e5'}
                  onChange={(e) => setModelTintColor(e.target.value)}
                  className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {MODEL_COLOR_SWATCHES.map((sw) => {
                  const active = modelTintColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.name}
                      type="button"
                      title={sw.name}
                      onClick={() => setModelTintColor(sw.hex)}
                      style={sw.hex ? { backgroundColor: sw.hex } : undefined}
                      className={`h-8 ${
                        sw.hex ? 'w-8 rounded-full' : 'px-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200'
                      } flex items-center justify-center border-2 transition-transform ${
                        active ? 'border-slate-900 dark:border-white scale-105' : 'border-slate-300/60 dark:border-slate-700'
                      }`}
                    >
                      {!sw.hex ? 'Auto' : active ? <Check className="w-3.5 h-3.5 text-white drop-shadow" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. 3D Backdrop & Lighting Mood */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  3D Backdrop &amp; Mood
                </span>
                <input
                  type="color"
                  aria-label="Custom 3D backdrop color"
                  value={backdropColor || '#060b18'}
                  onChange={(e) => setBackdropColor(e.target.value)}
                  className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {BACKDROP_COLOR_SWATCHES.map((sw) => {
                  const active = backdropColor.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.name}
                      type="button"
                      title={sw.name}
                      onClick={() => setBackdropColor(sw.hex)}
                      style={{ backgroundColor: sw.hex }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-transform ${
                        active ? 'border-indigo-500 scale-110' : 'border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {[
                  { id: 'daylight', label: 'Daylight', Icon: Sun },
                  { id: 'sunset', label: 'Sunset', Icon: Sunset },
                  { id: 'night', label: 'Night', Icon: Moon },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setBackdropColor('');
                      setLightingMood(m.id as StudioLightingMood);
                    }}
                    className={`inline-flex items-center justify-center gap-1 h-8 rounded-lg border text-[11px] font-medium transition-colors ${
                      lightingMood === m.id && !backdropColor
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <m.Icon className="w-3 h-3" />
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Panel: NCERT Class 6–10 Books & Activities */}
      {activeDrawer === 'ncert-books' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Official NCERT Science Textbooks (Class 6–10)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Search any lesson name to view all textbook experiments and activities in 3D.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ncertSearch}
                onChange={(e) => setNcertSearch(e.target.value)}
                placeholder="Search lesson or activity name..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1">
              {[0, 6, 7, 8, 9, 10].map((cls) => (
                <button
                  key={cls}
                  type="button"
                  onClick={() => setNcertClassFilter(cls)}
                  style={ncertClassFilter === cls ? { backgroundColor: accentHex } : undefined}
                  className={`px-3 h-9 rounded-xl text-xs font-semibold border transition-colors ${
                    ncertClassFilter === cls
                      ? 'text-white border-transparent'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {cls === 0 ? 'All' : `Class ${cls}`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
            {filteredNcertChapters.map((ch) => (
              <div
                key={ch.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono-tabular font-semibold text-indigo-700 dark:text-indigo-400">
                      Class {ch.classLevel} · Chapter {ch.chapterNumber}
                    </p>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {ch.title}
                    </h4>
                  </div>
                  <a
                    href={ch.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500 shrink-0"
                  >
                    <span>NCERT PDF</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{ch.summary}</p>
                <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                  {ch.activities.map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {act.code}: {act.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {act.aim}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleLaunchNcertActivity(act)}
                        style={{ backgroundColor: accentHex }}
                        className="px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold whitespace-nowrap shrink-0 hover:opacity-95"
                      >
                        View in 3D
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {filteredNcertChapters.length === 0 && (
              <p className="col-span-full text-center py-8 text-xs text-slate-500">
                No NCERT chapters or activities matched your search.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Expandable Panel: Do Experiment Interactive Checklist + 6 Bubbles + Embedded Ask Bar */}
      {activeDrawer === 'do-experiment' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                Do Experiment: {currentExperimentTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {completedStepsCount} of {currentSteps.length} steps completed ({stepPct}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveDrawer('none')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${stepPct}%`, backgroundColor: accentHex }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Materials Checklist */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Required Materials
              </h4>
              <div className="space-y-1.5">
                {currentMaterials.map((mat, i) => {
                  const key = `m-${i}`;
                  const done = Boolean(checkedMaterials[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setCheckedMaterials((prev) => ({ ...prev, [key]: !done }))
                      }
                      className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-colors ${
                        done
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 line-through text-slate-500'
                          : 'border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span>{mat}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Steps Checklist */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Step-by-Step Procedure
              </h4>
              <div className="space-y-1.5">
                {currentSteps.map((st, i) => {
                  const key = `s-${i}`;
                  const done = Boolean(checkedSteps[key]);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        setCheckedSteps((prev) => ({ ...prev, [key]: !done }))
                      }
                      className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl border text-left text-xs transition-colors ${
                        done
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-slate-500 line-through'
                          : 'border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-mono-tabular font-semibold flex items-center justify-center shrink-0 mt-0.5">
                          {i + 1}
                        </span>
                      )}
                      <span>{st}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Switch Experiment
            </p>
            {renderSixExperimentBubbles()}
          </div>

          {renderAskBar(true)}
        </div>
      )}

      {/* Main Live 3D Stage + Optional On-Screen Teacher Character Guide */}
      <div className={`grid grid-cols-1 ${profile.aiCompanionEnabled ? 'xl:grid-cols-[1fr_320px]' : ''} gap-4 items-start`}>
        <div className="space-y-3 min-w-0">
          <ThreeModelViewport
            modelId={activeModelId}
            customBlueprint={customBlueprint}
            customTitle={currentExperimentTitle}
            modelTintColor={modelTintColor}
            backdropColor={backdropColor}
            lightingMood={lightingMood}
            language={language}
            heightClass="h-[420px] sm:h-[490px]"
            onEarnXp={onEarnXp}
            onAskStudyFlowAi={onAskStudyFlowAi}
          />

          {/* Automatic NCERT Textbook Link Bar */}
          {linkedNcertChapter && !customBlueprint && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-200 truncate">
                  <strong>NCERT Class {linkedNcertChapter.classLevel} Ch. {linkedNcertChapter.chapterNumber}:</strong>{' '}
                  {linkedNcertChapter.title}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setNcertClassFilter(linkedNcertChapter.classLevel);
                    setNcertSearch(linkedNcertChapter.title.split(' ')[0]);
                    setActiveDrawer('ncert-books');
                  }}
                  className="text-indigo-700 dark:text-indigo-400 font-semibold hover:underline"
                >
                  Chapter Activities
                </button>
                <a
                  href={linkedNcertChapter.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <span>Official Book</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Opt-In On-Screen AI Science Teacher Companion (Shown ONLY if enabled in Settings) */}
        {profile.aiCompanionEnabled && (
          <aside className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Your Science Teacher
              </span>
              <button
                type="button"
                onClick={() => onUpdateProfile({ aiCompanionEnabled: false })}
                title="Hide guide (re-enable anytime in Settings)"
                className="text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                Hide
              </button>
            </div>

            <div className="flex flex-col items-center text-center space-y-2.5">
              <TeacherAvatarPortrait
                companion={selectedCompanion}
                size="lg"
                speaking={isSpeaking}
              />
              <div>
                <h4 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                  {selectedCompanion.name}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedCompanion.role}
                </p>
              </div>
            </div>

            {/* Quick switch between all 4 guides (2 boys, 2 girls) */}
            <div className="grid grid-cols-4 gap-1.5">
              {TEACHER_COMPANIONS.map((c) => {
                const active = c.id === selectedCompanion.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onUpdateProfile({ selectedCompanionId: c.id })}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <TeacherAvatarPortrait companion={c} size="sm" />
                    <span className="text-[10px] font-medium text-slate-700 dark:text-slate-200 truncate w-full text-center">
                      {c.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={teacherLoading}
                onClick={() => callTeacherApi('teacher-lesson')}
                style={{ backgroundColor: accentHex }}
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl text-white text-xs font-semibold hover:opacity-95 disabled:opacity-45 shadow-xs"
              >
                {teacherLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>Explain Like a Teacher</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleMic(true)}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border text-xs font-medium transition-colors ${
                    isListening
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isListening ? 'Listening' : 'Ask Voice'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isSpeaking) stopVoice();
                    else if (teacherReply?.spokenScript) speakSafe(teacherReply.spokenScript);
                  }}
                  disabled={!isSpeaking && !teacherReply?.spokenScript}
                  className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? 'Stop' : 'Replay'}</span>
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Teacher / Ask Bar Response Output Card */}
      {teacherError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-200 flex items-center justify-between gap-2"
        >
          <span>{teacherError}</span>
          <button type="button" onClick={() => setTeacherError(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {teacherReply && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                {selectedCompanion.name} · Adapted for {profile.grade}
              </p>
              <h4 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                {teacherReply.headline}
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  isSpeaking ? stopVoice() : speakSafe(teacherReply.spokenScript)
                }
                className="inline-flex items-center gap-1 px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isSpeaking ? 'Stop Voice' : 'Listen'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopVoice();
                  setTeacherReply(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {teacherReply.explanation}
          </p>

          {teacherReply.keySteps?.length > 0 && (
            <ul className="space-y-1.5 pl-1">
              {teacherReply.keySteps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                >
                  <span
                    style={{ backgroundColor: accentHex }}
                    className="w-5 h-5 rounded-full text-white text-[10px] font-mono-tabular font-semibold flex items-center justify-center shrink-0 mt-0.5"
                  >
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          )}

          {teacherReply.ncertNote && (
            <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
              <strong>NCERT Connection:</strong> {teacherReply.ncertNote}
            </p>
          )}
          {teacherReply.checkQuestion && (
            <p className="text-xs font-medium text-indigo-800 dark:text-indigo-300">
              Quick Check: {teacherReply.checkQuestion}
            </p>
          )}
        </div>
      )}

      {/* Docked Bottom AI Ask Bar */}
      {renderAskBar(false)}
    </div>
  );
}

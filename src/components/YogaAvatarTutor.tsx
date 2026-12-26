import { useEffect, useRef, useState } from 'react';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Globe,
  Heart,
  Languages,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Subtitles,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { playFocusChime, playZenSingingBowl } from '../utils/sound';

export interface YogaPoseInfo {
  id: string;
  sanskritName: string;
  englishName: string;
  duration: string;
  category: string;
  imageUrl?: string;
  description: string;
  steps: string[];
  benefits: string[];
}

interface YogaAvatarTutorProps {
  initialPose?: YogaPoseInfo | null;
  language: LanguageCode;
  onSaveAsNote?: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
  onClose: () => void;
}

export interface VoiceLanguageOption {
  code: string;
  name: string;
  native: string;
  bcp47: string;
  flag: string;
}

export const ALL_YOGA_VOICE_LANGUAGES: VoiceLanguageOption[] = [
  { code: 'te', name: 'Telugu', native: 'తెలుగు', bcp47: 'te-IN', flag: '🇮🇳' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN', flag: '🇮🇳' },
  { code: 'en', name: 'English', native: 'English', bcp47: 'en-US', flag: '🇺🇸' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', bcp47: 'ta-IN', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', bcp47: 'kn-IN', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', bcp47: 'ml-IN', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', bcp47: 'bn-IN', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', bcp47: 'mr-IN', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', bcp47: 'gu-IN', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', bcp47: 'pa-IN', flag: '🇮🇳' },
  { code: 'sa', name: 'Sanskrit', native: 'संस्कृतम्', bcp47: 'sa-IN', flag: '🇮🇳' },
  { code: 'ur', name: 'Urdu', native: 'اردو', bcp47: 'ur-IN', flag: '🇮🇳' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', bcp47: 'or-IN', flag: '🇮🇳' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', bcp47: 'as-IN', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', native: 'Español', bcp47: 'es-ES', flag: '🇪🇸' },
  { code: 'fr', name: 'French', native: 'Français', bcp47: 'fr-FR', flag: '🇫🇷' },
  { code: 'de', name: 'German', native: 'Deutsch', bcp47: 'de-DE', flag: '🇩🇪' },
  { code: 'pt', name: 'Portuguese', native: 'Português', bcp47: 'pt-BR', flag: '🇧🇷' },
  { code: 'ar', name: 'Arabic', native: 'العربية', bcp47: 'ar-SA', flag: '🇸🇦' },
  { code: 'zh', name: 'Chinese', native: '中文', bcp47: 'zh-CN', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', native: '日本語', bcp47: 'ja-JP', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', native: '한국어', bcp47: 'ko-KR', flag: '🇰🇷' },
  { code: 'ru', name: 'Russian', native: 'Русский', bcp47: 'ru-RU', flag: '🇷🇺' },
  { code: 'it', name: 'Italian', native: 'Italiano', bcp47: 'it-IT', flag: '🇮🇹' },
  { code: 'tr', name: 'Turkish', native: 'Türkçe', bcp47: 'tr-TR', flag: '🇹🇷' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands', bcp47: 'nl-NL', flag: '🇳🇱' },
  { code: 'id', name: 'Indonesian', native: 'Bahasa Indonesia', bcp47: 'id-ID', flag: '🇮🇩' },
  { code: 'vi', name: 'Vietnamese', native: 'Tiếng Việt', bcp47: 'vi-VN', flag: '🇻🇳' },
  { code: 'th', name: 'Thai', native: 'ไทย', bcp47: 'th-TH', flag: '🇹🇭' },
];

const PRESET_YOGA_ROUTINES = [
  {
    id: 'exam-calm',
    title: 'Pre-Exam Calm & Anxiety Release',
    sanskritName: 'Prasanna Manas',
    duration: '5 mins',
    category: 'Stress Relief',
    imageUrl: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=1000&q=80',
    description: 'A rapid emergency calming routine designed for students right before an exam, viva, or timed test to lower heart rate and eliminate panic.',
    steps: [
      'Sit tall with your spine erect, shoulders gently rolled back and relaxed.',
      'Place your left hand on your chest and your right hand on your abdomen.',
      'Take 5 deep belly breaths: inhale for 4 seconds, pause for 2, exhale slowly for 6 seconds.',
      'Release muscle tension in your jaw, forehead, and hands.',
    ],
    benefits: ['Lowers heart rate', 'Releases test anxiety', 'Stabilizes blood pressure'],
    affirmation: 'My mind is calm, clear, and ready to recall all knowledge.',
  },
  {
    id: 'desk-relief',
    title: 'Study Desk Neck & Spine Release',
    sanskritName: 'Greeva & Skandha Kriya',
    duration: '4 mins',
    category: 'Neck & Back',
    imageUrl: 'https://images.unsplash.com/photo-1575052814086-f385e2e2ad1b?auto=format&fit=crop&w=1000&q=80',
    description: 'Targeted gentle stretches that counteract the heavy strain from leaning over books, laptops, and study desks for hours.',
    steps: [
      'Gently drop your chin to your chest and hold for 3 deep breaths.',
      'Roll your head slowly toward the right shoulder, pause, then to the left.',
      'Interlace fingers behind your back and gently draw knuckles down to open the chest.',
      'Reach both arms overhead, stretch tall, and exhale with a soft sigh.',
    ],
    benefits: ['Relieves tension headaches', 'Restores spinal alignment', 'Improves oxygen to the brain'],
    affirmation: 'I release all physical tension and welcome fresh mental energy.',
  },
  {
    id: 'brain-reset',
    title: 'Brain Fog & Memory Reset',
    sanskritName: 'Medha Vardhak',
    duration: '7 mins',
    category: 'Mind Focus',
    imageUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1000&q=80',
    description: 'A rejuvenating pranayama and gentle forward tilt sequence that increases cerebral blood flow and sharpens problem-solving clarity.',
    steps: [
      'Perform 5 rounds of gentle Bhramari (humming bee breathing).',
      'Hinge forward from your hips with soft knees, letting your head hang loose.',
      'Place palms gently over closed eyes (palming) to rest tired optic nerves.',
      'Sit upright and visualize a radiant golden light at the center of your forehead.',
    ],
    benefits: ['Clears cognitive fatigue', 'Boosts memory consolidation', 'Soothes digital eye strain'],
    affirmation: 'My intellect is sharp, focused, and receptive to deep learning.',
  },
];

type VideoCameraMode = 'guru' | 'pose' | 'zen';
type VideoColorFilter = 'studio' | 'sunset' | 'emerald' | 'indigo';

export function YogaAvatarTutor({
  initialPose,
  language,
  onSaveAsNote,
  onClose,
}: YogaAvatarTutorProps) {
  const [selectedPose, setSelectedPose] = useState<YogaPoseInfo | null>(initialPose ?? null);
  const [activeRoutineId, setActiveRoutineId] = useState<string>(initialPose ? '' : 'exam-calm');

  // Voice language state: allow changing to any language!
  const [voiceLang, setVoiceLang] = useState<string>(() => {
    return ALL_YOGA_VOICE_LANGUAGES.some((l) => l.code === language) ? language : 'te';
  });
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Video stream state
  const [cameraMode, setCameraMode] = useState<VideoCameraMode>('guru');
  const [colorFilter, setColorFilter] = useState<VideoColorFilter>('emerald');
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [showSkeletonOverlay, setShowSkeletonOverlay] = useState<boolean>(true);
  const [isFullscreenVideo, setIsFullscreenVideo] = useState<boolean>(false);
  const [currentCaption, setCurrentCaption] = useState<string>('');

  // Audio / Speech state
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speechRate, setSpeechRate] = useState<number>(0.95);
  const [mouthOpen, setMouthOpen] = useState<number>(0);
  const [mouthTimer, setMouthTimer] = useState<number | null>(null);

  // Content state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [avatarExplanation, setAvatarExplanation] = useState<string>('');
  const [breathingGuidance, setBreathingGuidance] = useState<string>('');
  const [studentAffirmation, setStudentAffirmation] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const videoContainerRef = useRef<HTMLDivElement>(null);

  // Load available system synthesis voices
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        setBrowserVoices(window.speechSynthesis.getVoices());
      }
    };

    updateVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  const currentLangMeta =
    ALL_YOGA_VOICE_LANGUAGES.find((l) => l.code === voiceLang) || ALL_YOGA_VOICE_LANGUAGES[0];

  // Count native voices available in user's browser for this language
  const matchingVoicesCount = browserVoices.filter(
    (v) =>
      v.lang.toLowerCase().replace('_', '-').startsWith(currentLangMeta.code) ||
      v.lang.toLowerCase().replace('_', '-') === currentLangMeta.bcp47.toLowerCase()
  ).length;

  // Load avatar advice based on selected pose, routine, and voice language
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setSavedNotice(false);

    // Cancel any ongoing speech when language or pose changes
    stopNaturalVoice();
    setIsSpeaking(false);

    const targetPose = selectedPose;
    const routine = PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId);

    const title = targetPose ? targetPose.englishName : routine?.title ?? 'Mindful Study Yoga';
    const sanskrit = targetPose ? targetPose.sanskritName : routine?.sanskritName ?? 'Shanti';

    const fetchExplanation = async () => {
      try {
        const resp = await fetch('/api/explain-yoga', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            englishName: title,
            sanskritName: sanskrit,
            category: targetPose?.category || routine?.category || 'Mind Focus',
            duration: targetPose?.duration || routine?.duration || '5 mins',
            targetLanguage: voiceLang,
            studentGoal: 'Relieve study stress and increase cognitive focus',
          }),
        });

        if (resp.ok) {
          const data = await resp.json();
          if (isMounted) {
            const explanationText =
              data.spokenScript ||
              data.postureGuidance ||
              `Welcome, student. I am Master Ananya, your live video mindfulness guide in ${currentLangMeta.name}. Practicing ${title} (${sanskrit}) calms your nervous system and restores deep focus.`;
            setAvatarExplanation(explanationText);
            setCurrentCaption(explanationText.slice(0, 120) + '...');
            setBreathingGuidance(
              data.breathingCue ||
                'Inhale calm confidence through your nostrils for 4 counts, hold gently for 2, and exhale all academic pressure for 6 counts.'
            );
            setStudentAffirmation(
              data.affirmation || routine?.affirmation || 'My mind is peaceful, centered, and fully capable.'
            );
            setIsLoading(false);
            return;
          }
        }
      } catch {
        // Fallback
      }

      if (isMounted) {
        let fallbackGreeting = `Namaste, dear student. I am Master Ananya, your live video yoga guru. Today we practice ${title} (${sanskrit}). Conscious movement and breathing dissolves study exhaustion and restores sharp mental clarity.`;
        if (voiceLang === 'te') {
          fallbackGreeting = `నమస్కారం విద్యార్థి! నేను మాస్టర్ అనన్య, మీ లైవ్ వీడియో యోగా గురువును. ఈ రోజు మనం ${title} (${sanskrit}) అభ్యాసం చేద్దాం. దీర్ఘ శ్వాస తీసుకోవడం ద్వారా మీ ఒత్తిడి తగ్గి, చదువులో ఏకాగ్రత పెరుగుతుంది.`;
        } else if (voiceLang === 'hi') {
          fallbackGreeting = `नमस्ते विद्यार्थी! मैं मास्टर अनन्या, आपकी लाइव वीडियो योग गुरु हूँ। आज हम ${title} (${sanskrit}) का अभ्यास करेंगे। गहरी श्वास और सही मुद्रा से परीक्षा का तनाव दूर होता है और ध्यान केंद्रित होता है।`;
        } else if (voiceLang === 'ta') {
          fallbackGreeting = `வணக்கம் மாணவரே! நான் மாஸ்டர் அனன்யா, உங்கள் யோகா குரு. இன்று நாம் ${title} (${sanskrit}) பயிற்சி செய்வோம். இது உங்கள் மன அழுத்தத்தைக் குறைத்து நினைவாற்றலை மேம்படுத்தும்.`;
        } else if (voiceLang === 'kn') {
          fallbackGreeting = `ನಮಸ್ಕಾರ ವಿದ್ಯಾರ್ಥಿ! ನಾನು ಮಾಸ್ಟರ್ ಅನನ್ಯಾ. ಇಂದು ನಾವು ${title} (${sanskrit}) ಅಭ್ಯಾಸ ಮಾಡೋಣ. ಇದು ನಿಮ್ಮ ಪರೀಕ್ಷೆಯ ಒತ್ತಡವನ್ನು ನಿವಾರಿಸಿ ಏಕಾಗ್ರತೆಯನ್ನು ಹೆಚ್ಚಿಸುತ್ತದೆ.`;
        }

        setAvatarExplanation(fallbackGreeting);
        setCurrentCaption(fallbackGreeting.slice(0, 120) + '...');
        setBreathingGuidance(
          voiceLang === 'te'
            ? '4 సెకన్లు నెమ్మదిగా శ్వాస తీసుకోండి, 2 సెకన్లు ఆపండి, 6 సెకన్లు శ్వాస వదలండి.'
            : voiceLang === 'hi'
            ? '4 सेकंड तक नाक से गहरी सांस लें, 2 सेकंड रोकें, और 6 सेकंड तक धीरे-धीरे छोड़ें।'
            : 'Synchronize your breath: Inhale for 4 seconds, pause for 2, and exhale slowly for 6 seconds.'
        );
        setStudentAffirmation(
          routine?.affirmation || 'My mind is relaxed, clear, and perfectly focused on my goals.'
        );
        setIsLoading(false);
      }
    };

    fetchExplanation();

    return () => {
      isMounted = false;
      stopNaturalVoice();
    };
  }, [selectedPose, activeRoutineId, voiceLang]);

  // Speaking mouth & viseme animation simulation loop
  useEffect(() => {
    if (!isSpeaking) {
      setMouthOpen(0);
      if (mouthTimer) clearInterval(mouthTimer);
      return;
    }

    const interval = window.setInterval(() => {
      setMouthOpen(Math.floor(Math.random() * 4));
    }, 120);

    setMouthTimer(interval);
    return () => clearInterval(interval);
  }, [isSpeaking]);

  const handleToggleSpeech = () => {
    if (isSpeaking) {
      stopNaturalVoice();
      setIsSpeaking(false);
      return;
    }

    const fullScript = `${avatarExplanation} ${breathingGuidance} ${studentAffirmation}`;
    const speed = speechRate <= 0.9 ? 'slow' : speechRate >= 1.12 ? 'fast' : 'normal';
    setIsSpeaking(true);
    setCurrentCaption(fullScript.slice(0, 90) + '...');

    void speakClearVoice(fullScript, {
      language: currentLangMeta.code,
      speed,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        setCurrentCaption('Session completed · శాంతిః · Peace');
      },
      onError: () => {
        setIsSpeaking(false);
      },
    });
  };

  const handleSelectRoutine = (routineId: string) => {
    stopNaturalVoice();
    setIsSpeaking(false);
    setSelectedPose(null);
    setActiveRoutineId(routineId);
  };

  const handleSaveToNotes = () => {
    if (!onSaveAsNote) return;

    const currentTitle = selectedPose
      ? `${selectedPose.englishName} (${selectedPose.sanskritName})`
      : PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId)?.title || 'Yoga Routine';

    const steps = selectedPose
      ? selectedPose.steps
      : PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId)?.steps || [];

    const benefits = selectedPose
      ? selectedPose.benefits
      : PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId)?.benefits || [];

    onSaveAsNote({
      title: `Video Avatar Yoga (${currentLangMeta.name}): ${currentTitle}`,
      subject: 'Mindfulness & Health',
      cues: `Master Ananya Voice Language: ${currentLangMeta.native} (${currentLangMeta.name})\nBreathing: ${breathingGuidance}\nAffirmation: ${studentAffirmation}`,
      body: `## Master Ananya's Video Avatar Guidance in ${currentLangMeta.native} (${currentLangMeta.name}): ${currentTitle}\n\n${avatarExplanation}\n\n### Step-by-Step Alignment:\n${steps
        .map((s, idx) => `${idx + 1}. ${s}`)
        .join('\n')}\n\n### Breathing Cadence:\n${breathingGuidance}\n\n### Student Affirmation:\n"${studentAffirmation}"\n\n### Study Benefits:\n${benefits
        .map((b) => `- ${b}`)
        .join('\n')}`,
      summary: `Mindful study yoga advice guided by Video Avatar Master Ananya in ${currentLangMeta.name} for stress release and mental endurance.`,
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const currentPoseImageUrl =
    selectedPose?.imageUrl ||
    PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId)?.imageUrl ||
    'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1000&q=80';

  const filterClassMap: Record<VideoColorFilter, string> = {
    studio: 'contrast-105 brightness-100',
    sunset: 'sepia-[0.35] saturate-150 hue-rotate-[-15deg] brightness-105',
    emerald: 'saturate-125 hue-rotate-[10deg] brightness-100 contrast-105',
    indigo: 'saturate-110 hue-rotate-[45deg] contrast-110 brightness-95',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div
        ref={videoContainerRef}
        className={`bg-slate-950 rounded-3xl w-full max-h-[96vh] shadow-2xl border border-slate-800 overflow-hidden flex flex-col text-slate-100 ${
          isFullscreenVideo ? 'max-w-6xl h-[95vh]' : 'max-w-3xl'
        }`}
      >
        {/* Top Video Broadcast Bar with Voice Language Selector */}
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-600/90 text-white font-mono-tabular font-bold text-[11px] tracking-wide">
              <span className={`w-2 h-2 rounded-full bg-white ${isSpeaking ? 'animate-ping' : ''}`} />
              <span>LIVE AVATAR</span>
            </div>

            {/* Voice Language Changer Dropdown */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
              <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-semibold text-[11px] text-emerald-400 hidden sm:inline">Voice:</span>
              <select
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value)}
                aria-label="Yoga Avatar Voice Language"
                className="bg-transparent text-xs font-semibold focus:outline-none cursor-pointer pr-1 text-white"
              >
                {ALL_YOGA_VOICE_LANGUAGES.map((lang) => (
                  <option
                    key={lang.code}
                    value={lang.code}
                    className="bg-slate-900 text-white"
                  >
                    {lang.flag} {lang.native} ({lang.name})
                  </option>
                ))}
              </select>
            </div>

            {matchingVoicesCount > 0 && (
              <span className="hidden lg:inline text-[10px] text-slate-400 font-mono">
                {matchingVoicesCount} native voice{matchingVoicesCount > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => playZenSingingBowl()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/90 transition-colors text-xs font-medium"
              title="Play 432Hz Tibetan Singing Bowl chime"
            >
              <Bell className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Singing Bowl</span>
            </button>
            <button
              type="button"
              onClick={() => setIsFullscreenVideo((f) => !f)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Toggle Theater / Large View"
            >
              {isFullscreenVideo ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopNaturalVoice();
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Close Video Avatar"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Quick Language Switcher Pills Bar */}
        <div className="px-4 py-2 bg-slate-900/90 border-b border-slate-800 overflow-x-auto flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-400 shrink-0 mr-1 flex items-center gap-1">
            <Languages className="w-3 h-3 text-emerald-400" />
            <span>Popular Voices:</span>
          </span>
          {[
            { code: 'te', label: 'తెలుగు (Telugu)' },
            { code: 'hi', label: 'हिन्दी (Hindi)' },
            { code: 'en', label: 'English' },
            { code: 'ta', label: 'தமிழ் (Tamil)' },
            { code: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
            { code: 'ml', label: 'മലയാളം (Malayalam)' },
            { code: 'bn', label: 'বাংলা (Bengali)' },
            { code: 'mr', label: 'मराठी (Marathi)' },
            { code: 'sa', label: 'संस्कृतम् (Sanskrit)' },
            { code: 'ur', label: 'اردو (Urdu)' },
            { code: 'es', label: 'Español' },
            { code: 'fr', label: 'Français' },
          ].map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setVoiceLang(l.code)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all shrink-0 whitespace-nowrap ${
                voiceLang === l.code
                  ? 'bg-emerald-600 text-white font-bold shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* Cinematic Video Viewport */}
        <div className="relative aspect-video w-full bg-black overflow-hidden select-none flex items-center justify-center">
          {/* Background Video Stream Representation */}
          <div className={`absolute inset-0 transition-all duration-700 ${filterClassMap[colorFilter]}`}>
            {cameraMode === 'guru' && (
              <div className="relative w-full h-full">
                <img
                  src="https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1200&q=80"
                  alt="Live Guru Avatar Video Stream"
                  className={`w-full h-full object-cover transition-transform duration-1000 ${
                    isSpeaking ? 'scale-105' : 'scale-100'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-black/40" />

                {/* Animated Speaking Avatar Face Overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <div className="relative">
                    {/* Glowing Aura Rings */}
                    <div
                      className={`absolute -inset-4 rounded-full bg-emerald-400/20 blur-xl transition-all duration-500 ${
                        isSpeaking ? 'scale-125 opacity-80 animate-pulse' : 'scale-90 opacity-30'
                      }`}
                    />

                    {/* Master Ananya Avatar Close-up with Speaking Visemes */}
                    <div className="relative w-32 h-32 sm:w-44 sm:h-44 rounded-full p-1 bg-gradient-to-tr from-emerald-400 via-teal-300 to-cyan-400 shadow-2xl ring-4 ring-emerald-500/30 overflow-hidden">
                      <img
                        src="https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=400&q=80"
                        alt="Master Ananya Video Face"
                        className={`w-full h-full object-cover transition-transform duration-500 ${
                          isSpeaking ? 'scale-105' : 'scale-100'
                        }`}
                      />

                      {/* Animated Lip-Sync Mouth Overlay */}
                      {isSpeaking && (
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-6 h-3 flex items-center justify-center">
                          <div
                            className="bg-rose-950/90 border border-rose-500/80 rounded-full transition-all duration-100"
                            style={{
                              width: `${14 + mouthOpen * 3}px`,
                              height: `${4 + mouthOpen * 3}px`,
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 text-center">
                    <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md text-emerald-300 font-display font-semibold text-xs tracking-wide border border-emerald-500/30">
                      Master Ananya · AI Guru ({currentLangMeta.native})
                    </span>
                  </div>
                </div>
              </div>
            )}

            {cameraMode === 'pose' && (
              <div className="relative w-full h-full">
                <img
                  src={currentPoseImageUrl}
                  alt="Asana Posture Video Feed"
                  className="w-full h-full object-cover transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-black/40" />

                {/* Anatomical Alignment Rays Overlay */}
                {showSkeletonOverlay && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <svg className="w-full h-full opacity-70" viewBox="0 0 100 100">
                      <circle cx="50" cy="30" r="4" fill="none" stroke="#10b981" strokeWidth="1.2" strokeDasharray="1 1" />
                      <line x1="50" y1="34" x2="50" y2="60" stroke="#34d399" strokeWidth="1.5" />
                      <line x1="50" y1="42" x2="35" y2="52" stroke="#38bdf8" strokeWidth="1.2" />
                      <line x1="50" y1="42" x2="65" y2="52" stroke="#38bdf8" strokeWidth="1.2" />
                      <line x1="50" y1="60" x2="40" y2="80" stroke="#10b981" strokeWidth="1.2" />
                      <line x1="50" y1="60" x2="60" y2="80" stroke="#10b981" strokeWidth="1.2" />
                      <circle cx="50" cy="42" r="2" fill="#38bdf8" />
                      <circle cx="50" cy="60" r="2" fill="#34d399" />
                    </svg>
                  </div>
                )}
              </div>
            )}

            {cameraMode === 'zen' && (
              <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-teal-950 via-slate-950 to-emerald-950">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500/20 via-transparent to-transparent animate-pulse" />
                <div className="relative text-center space-y-4">
                  <div className={`w-36 h-36 rounded-full border-4 border-emerald-400/60 flex items-center justify-center transition-all duration-1000 ${isSpeaking ? 'scale-110 shadow-[0_0_50px_rgba(52,211,153,0.4)]' : 'scale-95'}`}>
                    <Wind className="w-16 h-16 text-emerald-300 animate-pulse" />
                  </div>
                  <p className="text-xs font-mono tracking-widest uppercase text-emerald-400">
                    Breathe Deeply with Master Ananya ({currentLangMeta.native})
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Video Viewfinder HUD overlay */}
          <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
            {/* Viewfinder Corners */}
            <div className="flex justify-between items-start opacity-60">
              <span className="w-4 h-4 border-t-2 border-l-2 border-white/60" />
              <div className="flex items-center gap-2">
                {isSpeaking && (
                  <div className="flex items-end gap-1 px-2 py-1 rounded bg-black/60 backdrop-blur-md">
                    <span className="w-1 h-3 bg-emerald-400 animate-pulse" />
                    <span className="w-1 h-5 bg-emerald-400 animate-bounce" />
                    <span className="w-1 h-2 bg-emerald-400 animate-pulse" />
                    <span className="w-1 h-4 bg-emerald-400 animate-bounce" />
                  </div>
                )}
                <span className="text-[10px] font-mono text-white/80 bg-black/50 px-2 py-0.5 rounded">
                  {currentLangMeta.flag} {currentLangMeta.code.toUpperCase()} · {cameraMode.toUpperCase()} CAM
                </span>
              </div>
              <span className="w-4 h-4 border-t-2 border-r-2 border-white/60" />
            </div>

            {/* Bottom Subtitle Caption Bar */}
            {showSubtitles && (
              <div className="max-w-2xl mx-auto w-full text-center px-4 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/10 text-white shadow-xl transition-all">
                <p className="text-xs sm:text-sm font-medium leading-relaxed tracking-wide text-emerald-100 font-sans">
                  {currentCaption || 'Listening to Guru Master Ananya...'}
                </p>
              </div>
            )}

            {/* Bottom Viewfinder Corners */}
            <div className="flex justify-between items-end opacity-60">
              <span className="w-4 h-4 border-b-2 border-l-2 border-white/60" />
              <span className="w-4 h-4 border-b-2 border-r-2 border-white/60" />
            </div>
          </div>
        </div>

        {/* Video Control Bar */}
        <div className="p-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Camera Angles Switcher */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setCameraMode('guru')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                cameraMode === 'guru'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Guru Video</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraMode('pose')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                cameraMode === 'pose'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>Posture Cam</span>
            </button>
            <button
              type="button"
              onClick={() => setCameraMode('zen')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                cameraMode === 'zen'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Zen Breath</span>
            </button>
          </div>

          {/* Video Player Main Action Controls */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleSpeech}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold shadow-md transition-all ${
                isSpeaking
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isSpeaking ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isSpeaking ? 'Pause Voice' : `Play Voice (${currentLangMeta.native})`}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSubtitles((s) => !s)}
              className={`p-2 rounded-xl border transition-colors ${
                showSubtitles
                  ? 'bg-slate-800 border-emerald-500/60 text-emerald-300'
                  : 'border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
              title="Toggle Subtitles (CC)"
            >
              <Subtitles className="w-4 h-4" />
            </button>

            {cameraMode === 'pose' && (
              <button
                type="button"
                onClick={() => setShowSkeletonOverlay((s) => !s)}
                className={`p-2 rounded-xl border transition-colors ${
                  showSkeletonOverlay
                    ? 'bg-slate-800 border-sky-500/60 text-sky-300'
                    : 'border-slate-800 text-slate-500 hover:text-slate-300'
                }`}
                title="Toggle Alignment Skeleton"
              >
                <Layers className="w-4 h-4" />
              </button>
            )}

            {/* Video Filter Cycle */}
            <button
              type="button"
              onClick={() => {
                const filters: VideoColorFilter[] = ['emerald', 'sunset', 'studio', 'indigo'];
                const nextIdx = (filters.indexOf(colorFilter) + 1) % filters.length;
                setColorFilter(filters[nextIdx]);
              }}
              className="p-2 rounded-xl border border-slate-800 text-slate-400 hover:text-white transition-colors"
              title={`Video Filter: ${colorFilter}`}
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Quick Routine Selector */}
        <div className="p-3 bg-slate-900/60 border-t border-slate-800/80 overflow-x-auto flex items-center gap-2">
          {PRESET_YOGA_ROUTINES.map((routine) => {
            const isActive = !selectedPose && activeRoutineId === routine.id;
            return (
              <button
                key={routine.id}
                type="button"
                onClick={() => handleSelectRoutine(routine.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:bg-slate-800 hover:text-slate-200'
                }`}
              >
                {routine.title}
              </button>
            );
          })}
        </div>

        {/* Scrollable Explanations & Action Notes Area */}
        <div className="p-5 sm:p-6 space-y-5 flex-1 overflow-y-auto bg-slate-950">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider">
                {selectedPose ? `${selectedPose.category} · ${selectedPose.duration}` : 'Study Mindfulness Routine'} ·{' '}
                {currentLangMeta.flag} {currentLangMeta.name}
              </span>
              <h3 className="text-xl font-display font-semibold text-slate-100">
                {selectedPose ? selectedPose.englishName : PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId)?.title}
              </h3>
              <p className="text-xs italic text-emerald-400 font-serif">
                {selectedPose ? selectedPose.sanskritName : PRESET_YOGA_ROUTINES.find((r) => r.id === activeRoutineId)?.sanskritName}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Guru Speed:</span>
              {[0.85, 0.95, 1.1].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeechRate(rate)}
                  className={`px-2 py-0.5 rounded-md font-mono ${
                    speechRate === rate
                      ? 'bg-emerald-950 text-emerald-300 font-bold border border-emerald-500/50'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-slate-400">
                Master Ananya is translating and preparing your live video guidance in {currentLangMeta.name} ({currentLangMeta.native})...
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                    <Video className="w-4 h-4" />
                    <span>Guru Video Transcript ({currentLangMeta.native})</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {currentLangMeta.bcp47}
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed font-sans">
                  {avatarExplanation}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-teal-950/40 border border-teal-900/50 space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5" />
                    <span>Breathing Cadence</span>
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {breathingGuidance}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-cyan-950/40 border border-cyan-900/50 space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5" />
                    <span>Mindset Affirmation</span>
                  </span>
                  <p className="text-xs italic font-medium text-slate-200 leading-relaxed">
                    "{studentAffirmation}"
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Footer Actions */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopNaturalVoice();
                onClose();
              }}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              Close Video
            </button>
            {savedNotice && (
              <span className="text-xs font-medium text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Saved to Notes!</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onSaveAsNote && (
              <button
                type="button"
                onClick={handleSaveToNotes}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-xl border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                <span>Save Video Guidance to Notes</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleSpeech}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs sm:text-sm shadow-md transition-all"
            >
              {isSpeaking ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Pause Voice</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play {currentLangMeta.name} Voice</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

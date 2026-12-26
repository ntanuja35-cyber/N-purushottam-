import { useState } from 'react';
import { GuidingTeachersSection } from './GuidingTeachersSection';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlarmClock,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Check,
  ClipboardCheck,
  Crown,
  FileText,
  Gamepad2,
  Globe,
  GraduationCap,
  Heart,
  Keyboard,
  Landmark,
  Layers,
  LayoutDashboard,
  MessagesSquare,
  NotebookPen,
  Orbit,
  ScanLine,
  ShieldCheck,
  Radio,
  Sparkles,
  Swords,
  Users,
  Wind,
  X,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { LanguageCode } from '../i18n/types';
import { ActiveTab } from '../types/study';

export interface AppBoxModule {
  id: ActiveTab;
  shortLabel: string;
  title: string;
  subtitle: string;
  iconBg: string;
  iconColor: string;
  Icon: typeof LayoutDashboard;
}

export const APP_BOX_MODULES: AppBoxModule[] = [
  {
    id: 'overview',
    shortLabel: 'Overview',
    title: 'Overview',
    subtitle: 'Focus timer, daily tasks & exam planner',
    iconBg: 'bg-blue-600 dark:bg-sky-500',
    iconColor: 'text-white',
    Icon: LayoutDashboard,
  },
  {
    id: 'multiplayer-lobby',
    shortLabel: 'Lobby',
    title: 'Multiplayer Gaming Lobby & Arena',
    subtitle: 'Free Fire inspired 3D avatar customizer, online friends & battles',
    iconBg: 'bg-gradient-to-br from-red-600 to-orange-600',
    iconColor: 'text-white',
    Icon: Swords,
  },
  {
    id: 'world-explorer',
    shortLabel: '3D World',
    title: 'Global 3D World Explorer',
    subtitle: 'Interactive 3D Earth, 195+ countries, flags & AI geography tutor',
    iconBg: 'bg-gradient-to-br from-emerald-600 to-teal-700',
    iconColor: 'text-white',
    Icon: Globe,
  },
  {
    id: 'security-privacy',
    shortLabel: 'Security',
    title: 'Security & Privacy Dashboard',
    subtitle: 'Face recognition login, biometric unlock, app lock & privacy',
    iconBg: 'bg-gradient-to-br from-blue-700 to-indigo-900',
    iconColor: 'text-white',
    Icon: ShieldCheck,
  },
  {
    id: 'media-permissions',
    shortLabel: 'Camera & Mic',
    title: 'Global Camera & Mic Manager',
    subtitle: 'Centralized hardware permissions across video and voice modules',
    iconBg: 'bg-gradient-to-br from-purple-600 to-indigo-600',
    iconColor: 'text-white',
    Icon: Radio,
  },
  {
    id: 'study-flow-ai',
    shortLabel: 'Study Flow AI',
    title: 'Study Flow AI',
    subtitle: 'ChatGPT-style AI tutor in Telugu, Hindi & English',
    iconBg: 'bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-sky-500 dark:to-blue-600',
    iconColor: 'text-white',
    Icon: Sparkles,
  },
  {
    id: 'collab',
    shortLabel: 'Collaborate',
    title: 'Collaboration Hub',
    subtitle: 'Study groups, real-time chat, shared rooms & forum',
    iconBg: 'bg-gradient-to-br from-emerald-600 to-teal-700 dark:from-emerald-500 dark:to-teal-600',
    iconColor: 'text-white',
    Icon: MessagesSquare,
  },
  {
    id: 'syllabus',
    shortLabel: 'Syllabus',
    title: 'Syllabus',
    subtitle: 'Class 1–10, Inter, Degree & UPSC bits',
    iconBg: 'bg-indigo-600 dark:bg-indigo-500',
    iconColor: 'text-white',
    Icon: BookOpen,
  },
  {
    id: 'papers',
    shortLabel: 'Papers',
    title: 'Model Papers',
    subtitle: 'Board & competitive solved papers',
    iconBg: 'bg-slate-800 dark:bg-slate-700',
    iconColor: 'text-white',
    Icon: FileText,
  },
  {
    id: 'flashcards',
    shortLabel: 'Flashcards',
    title: 'Flashcards',
    subtitle: 'Spaced-repetition active recall decks',
    iconBg: 'bg-amber-500 dark:bg-amber-500',
    iconColor: 'text-white',
    Icon: Layers,
  },
  {
    id: 'notes',
    shortLabel: 'Notes',
    title: 'Notes',
    subtitle: 'Cornell notebooks & chapter summaries',
    iconBg: 'bg-emerald-600 dark:bg-emerald-500',
    iconColor: 'text-white',
    Icon: NotebookPen,
  },
  {
    id: 'scanner',
    shortLabel: 'Scanner',
    title: 'Scanner',
    subtitle: 'Scan textbook pages & solve doubts',
    iconBg: 'bg-cyan-600 dark:bg-cyan-500',
    iconColor: 'text-white',
    Icon: ScanLine,
  },
  {
    id: 'resume',
    shortLabel: 'Resume',
    title: 'Resume & CV',
    subtitle: 'ATS resume builder & interview prep',
    iconBg: 'bg-rose-600 dark:bg-rose-500',
    iconColor: 'text-white',
    Icon: Briefcase,
  },
  {
    id: 'yoga',
    shortLabel: 'Yoga',
    title: 'Yoga & Relax',
    subtitle: 'Guided breathing & study break stretches',
    iconBg: 'bg-teal-600 dark:bg-teal-500',
    iconColor: 'text-white',
    Icon: Wind,
  },
  {
    id: 'business-pitch',
    shortLabel: 'Pitch & Tags',
    title: 'Business Pitch & Tags',
    subtitle: 'AI business pitch, 10–30 tags, slogans & proposals',
    iconBg: 'bg-emerald-600 dark:bg-emerald-500',
    iconColor: 'text-white',
    Icon: Briefcase,
  },
  {
    id: 'schedule',
    shortLabel: 'Alarms',
    title: 'Alarms & Plan',
    subtitle: 'Study alarms, timetable & homework tracker',
    iconBg: 'bg-violet-600 dark:bg-violet-500',
    iconColor: 'text-white',
    Icon: AlarmClock,
  },
  {
    id: 'board',
    shortLabel: 'AI & Board',
    title: 'AI & Study Board',
    subtitle: 'AI assistant & interactive study canvas',
    iconBg: 'bg-sky-600 dark:bg-sky-500',
    iconColor: 'text-white',
    Icon: Bot,
  },
  {
    id: 'friends',
    shortLabel: 'Friends',
    title: 'Friends & Rank',
    subtitle: 'Live quiz, mic chat, leaderboard & certs',
    iconBg: 'bg-fuchsia-600 dark:bg-fuchsia-500',
    iconColor: 'text-white',
    Icon: Users,
  },
  {
    id: 'india-govt',
    shortLabel: 'India Govt 🇮🇳',
    title: 'India Govt & Politics 🇮🇳',
    subtitle: 'Constitution, 15 Depts, IAS/IPS/DEO/MEO, AP 26 Districts & Maps',
    iconBg: 'bg-gradient-to-br from-amber-600 via-blue-800 to-emerald-700',
    iconColor: 'text-white',
    Icon: Landmark,
  },
  {
    id: 'exams',
    shortLabel: 'Exams',
    title: 'Exam System',
    subtitle: 'Mock tests, previous papers, exam hall & analytics',
    iconBg: 'bg-rose-700 dark:bg-rose-600',
    iconColor: 'text-white',
    Icon: ClipboardCheck,
  },
  {
    id: 'universe',
    shortLabel: 'Universe',
    title: 'Universe & Satellites',
    subtitle: 'Solar system, ISRO & global satellites, Future India',
    iconBg: 'bg-slate-900 dark:bg-sky-700',
    iconColor: 'text-white',
    Icon: Orbit,
  },
  {
    id: 'portals',
    shortLabel: 'Portals',
    title: 'Rewards & Portals',
    subtitle: 'XP badges, portfolio, Parent & Teacher dashboards',
    iconBg: 'bg-amber-600 dark:bg-amber-500',
    iconColor: 'text-white',
    Icon: Award,
  },
  {
    id: 'knowledge-world',
    shortLabel: '3D World',
    title: '3D Knowledge Universe',
    subtitle: 'Open-world learning city, 3D racing & student home',
    iconBg: 'bg-gradient-to-br from-sky-500 to-indigo-600',
    iconColor: 'text-white',
    Icon: Gamepad2,
  },
  {
    id: 'avatar-classroom',
    shortLabel: 'AI Class',
    title: '3D AI Avatar Classroom',
    subtitle: '3D AI teacher, video studio & mistake detector',
    iconBg: 'bg-gradient-to-br from-violet-600 to-purple-700',
    iconColor: 'text-white',
    Icon: GraduationCap,
  },
  {
    id: 'chess-arena',
    shortLabel: 'Chess Arena',
    title: 'Grandmaster Chess Arena',
    subtitle: 'Play vs AI, online multiplayer with User ID & puzzles',
    iconBg: 'bg-gradient-to-br from-amber-500 to-yellow-600',
    iconColor: 'text-slate-950 font-bold',
    Icon: Crown,
  },
  {
    id: 'brain-power',
    shortLabel: 'Brain Games',
    title: 'Brain Power · Mind Master',
    subtitle: '50 interactive brain training games & daily challenges',
    iconBg: 'bg-gradient-to-br from-fuchsia-600 to-pink-600',
    iconColor: 'text-white',
    Icon: Brain,
  },
  {
    id: 'typing-master',
    shortLabel: 'Typing Master',
    title: 'Ultimate Typing Master Online',
    subtitle: '12 modes, 15s–5m speed tests, AI coach & live User ID battles',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-600',
    iconColor: 'text-slate-950',
    Icon: Keyboard,
  },
  {
    id: 'live-ai',
    shortLabel: 'Live AI',
    title: 'Real-Time Live AI Assistant',
    subtitle: 'Bidirectional voice & camera AI tutor in English and Telugu',
    iconBg: 'bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600',
    iconColor: 'text-white',
    Icon: Radio,
  },
];

interface IntroVideoOverlayProps {
  language: LanguageCode;
  appName: string;
  onSelectLanguage: (lang: LanguageCode) => void;
  onEnterWorkspace: (targetTab?: ActiveTab) => void;
  getNavLabel: (id: ActiveTab) => string;
}

const FEATURED_LANGUAGES = SUPPORTED_LANGUAGES.slice(0, 8);

export function IntroVideoOverlay({
  language,
  appName,
  onSelectLanguage,
  onEnterWorkspace,
  getNavLabel,
}: IntroVideoOverlayProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const currentLangMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const handleNext = () => {
    if (step === 1) setStep(2);
    else if (step === 2) setStep(3);
    else onEnterWorkspace('overview');
  };

  const handleBack = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${appName} Setup`}
      className="fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between overflow-y-auto"
    >
      {/* Top Bar */}
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-5 pb-3 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-700 dark:bg-sky-500 text-white flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="text-lg font-display font-semibold tracking-tight">{appName}</span>
          <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">·</span>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 hidden sm:inline">
            Step {step} of 3
          </span>
        </div>

        <button
          type="button"
          onClick={() => onEnterWorkspace('overview')}
          className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <span>Skip</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Step Content Stage */}
      <div className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-8 py-6 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {/* STEP 1: Introduce App Name StudyFlow */}
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="text-center max-w-2xl mx-auto space-y-6"
            >
              <div className="w-24 h-24 mx-auto rounded-[28px] bg-blue-700 dark:bg-sky-500 text-white flex items-center justify-center shadow-xl shadow-blue-700/20 dark:shadow-sky-500/20">
                <BookOpen className="w-11 h-11" />
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-sky-400">
                  Step 1 · Welcome
                </p>
                <h1 className="text-5xl sm:text-7xl font-display font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
                  {appName}
                </h1>
                <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
                  Your complete personal study workspace — syllabus, model papers, flashcards, notes, scanner, resume, and yoga in one place.
                </p>
              </div>

              <GuidingTeachersSection variant="welcome" />
            </motion.div>
          )}

          {/* STEP 2: Choose Language */}
          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-4xl mx-auto space-y-6 text-center"
            >
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-sky-400">
                  <Globe className="w-4 h-4" />
                  <span>Step 2 · Choose Language</span>
                </div>
                <h2 className="text-3xl sm:text-5xl font-display font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
                  Select Your Language
                </h2>
                <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
                  Selected:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {currentLangMeta.nativeName} · {currentLangMeta.englishName}
                  </strong>
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {FEATURED_LANGUAGES.map((lang) => {
                  const isSelected = lang.code === language;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onSelectLanguage(lang.code)}
                      className={`relative p-4 rounded-2xl border text-left transition-all min-h-[72px] flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-500 shadow-lg shadow-blue-700/15'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-blue-400 dark:hover:border-sky-500'
                      }`}
                    >
                      <div>
                        <p className="text-base font-semibold leading-tight">{lang.nativeName}</p>
                        <p
                          className={`text-xs mt-0.5 ${
                            isSelected ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {lang.englishName}
                        </p>
                      </div>
                      {isSelected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <label className="inline-flex items-center gap-2 px-3.5 h-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium">
                  <Globe className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                  <span>All 16 Languages:</span>
                  <select
                    value={language}
                    onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
                    aria-label="Choose study language"
                    className="bg-transparent font-semibold focus:outline-none cursor-pointer"
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option
                        key={l.code}
                        value={l.code}
                        className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      >
                        {l.nativeName} · {l.englishName}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Linear Phone App Boxes */}
          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-5xl mx-auto space-y-7 text-center"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700 dark:text-sky-400">
                  Step 3 · Choose a Study App
                </p>
                <h2 className="text-3xl sm:text-5xl font-display font-semibold tracking-tight text-slate-900 dark:text-white text-balance">
                  Your Study Apps
                </h2>
                <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
                  Tap any phone app box below to open it, or click Next to enter {appName}.
                </p>
              </div>

              {/* Linear Row of Phone App Boxes */}
              <div className="w-full overflow-x-auto py-2 px-1">
                <div className="inline-flex items-stretch gap-3 min-w-max">
                  {APP_BOX_MODULES.map((mod) => {
                    const IconComp = mod.Icon;
                    const label = getNavLabel(mod.id);

                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => onEnterWorkspace(mod.id)}
                        className="group flex flex-col items-center justify-start p-3.5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-500 dark:hover:border-sky-400 hover:-translate-y-1 active:scale-95 transition-all w-[104px] lg:w-auto shadow-xs"
                      >
                        <div
                          className={`w-14 h-14 rounded-2xl ${mod.iconBg} ${mod.iconColor} flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                        >
                          <IconComp className="w-7 h-7" />
                        </div>
                        <span className="mt-2.5 text-xs font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Step Navigation Footer (Back / Dots / Next) */}
      <div className="w-full max-w-[900px] mx-auto px-4 sm:px-8 pb-7 pt-2 shrink-0">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1}
            className="inline-flex items-center gap-2 px-4 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {/* Step Tabs */}
          <div className="flex items-center gap-2">
            {([1, 2, 3] as const).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setStep(num)}
                aria-label={`Go to step ${num}`}
                className={`h-2.5 rounded-full transition-all ${
                  step === num
                    ? 'w-8 bg-blue-700 dark:bg-sky-500'
                    : 'w-2.5 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-sm font-semibold shadow-sm transition-all active:scale-[0.98]"
          >
            <span>{step === 3 ? `Open ${appName}` : 'Next'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

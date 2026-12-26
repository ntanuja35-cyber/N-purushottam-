import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BookmarkPlus,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { APBookSpec } from '../data/apBooksCatalog';
import { LanguageCode } from '../i18n/types';
import { speakClearVoice, stopNaturalVoice } from '../services/naturalVoiceService';
import { CurriculumTierId } from '../types/study';
import { buildChapterStudyGuide } from '../utils/bookPdf';

export interface VideoLessonSlide {
  slideTitle: string;
  slideKind: 'intro' | 'concept' | 'formula' | 'example' | 'recap';
  chalkboardHeading: string;
  keyFormulaOrHighlight: string;
  bulletPoints: string[];
  narrationScript: string;
}

interface LessonAvatarTutorProps {
  tierId?: CurriculumTierId;
  tierName: string;
  levelNumber?: number;
  topicTitle: string;
  subject: string;
  language: LanguageCode;
  book?: APBookSpec | null;
  initialChapterIndex?: number;
  onStartQuiz?: () => void;
  onSaveAsNote?: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
  onClose: () => void;
}

const SPEECH_LOCALE_MAP: Record<string, string> = {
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
  or: 'or-IN',
  ur: 'ur-PK',
  sa: 'hi-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
};

function buildFallbackVideoSlides(
  book: APBookSpec | null | undefined,
  tierName: string,
  subject: string,
  chapterTitle: string,
  chapterIdx: number,
  topicTitle: string
): { lessonTitle: string; slides: VideoLessonSlide[]; examTip: string } {
  if (book) {
    const guide = buildChapterStudyGuide(book, chapterTitle, chapterIdx);
    return {
      lessonTitle: `${book.board} · ${chapterTitle}`,
      slides: [
        {
          slideTitle: 'Lesson Intro & Goals',
          slideKind: 'intro',
          chalkboardHeading: `Chapter ${guide.chapterNumber}: ${chapterTitle}`,
          keyFormulaOrHighlight: `${book.board} · ${tierName} · ${book.subjectTag || subject}`,
          bulletPoints: guide.learningObjectives,
          narrationScript: `Welcome to class! Today we are exploring ${chapterTitle} from ${book.title}. Let us see what key learning goals we will master in this animated lesson.`,
        },
        {
          slideTitle: 'Core Concepts',
          slideKind: 'concept',
          chalkboardHeading: 'Foundational Concepts',
          keyFormulaOrHighlight: `Core Framework · ${subject}`,
          bulletPoints: guide.coreConcepts,
          narrationScript: `Let us break down the core ideas in ${chapterTitle}. Pay attention to how each principle connects step by step.`,
        },
        {
          slideTitle: 'Rules & Formulas',
          slideKind: 'formula',
          chalkboardHeading: 'Essential Rules & Formulas',
          keyFormulaOrHighlight: guide.keyFormulasOrRules[0] || chapterTitle,
          bulletPoints: guide.keyFormulasOrRules,
          narrationScript: `Keep these golden rules and formulas ready on your desk. They form the backbone of problem solving in this chapter.`,
        },
        {
          slideTitle: 'Solved Application',
          slideKind: 'example',
          chalkboardHeading: 'Textbook Application Drill',
          keyFormulaOrHighlight: 'Stepwise Method: Concept -> Rule -> Verify',
          bulletPoints: guide.practiceQuestions,
          narrationScript: `Now let us look at how exam questions test ${chapterTitle}. Practice outlining the concept before jumping to the final value.`,
        },
        {
          slideTitle: 'Quick Exam Recap',
          slideKind: 'recap',
          chalkboardHeading: '5-Point Revision Summary',
          keyFormulaOrHighlight: `Mastery Checkpoint · ${chapterTitle}`,
          bulletPoints: [
            `Review definitions & core terms of ${chapterTitle}`,
            'Double-check units, diagrams, or grammar conventions',
            'Practice the 100-level quiz bits or save this lesson to Notes',
          ],
          narrationScript: `Great job completing this chapter preview! Click the AI Deep Lesson button anytime for custom worked examples, or jump straight into practice.`,
        },
      ],
      examTip: `Highlight key terms, neat diagrams, and structured steps for full marks in ${chapterTitle}.`,
    };
  }

  return {
    lessonTitle: `${tierName} · ${topicTitle}`,
    slides: [
      {
        slideTitle: 'Lesson Intro',
        slideKind: 'intro',
        chalkboardHeading: topicTitle,
        keyFormulaOrHighlight: `${tierName} · ${subject}`,
        bulletPoints: [
          `Master core definitions and concepts of ${topicTitle}`,
          'Understand common patterns asked in competitive and board exams',
          'Build recall speed before answering practice bits',
        ],
        narrationScript: `Hello student! I am Professor Maya. Today we are mastering ${topicTitle} for ${subject}.`,
      },
      {
        slideTitle: 'Core Breakdown',
        slideKind: 'concept',
        chalkboardHeading: 'Conceptual Foundations',
        keyFormulaOrHighlight: `Core Principle · ${subject}`,
        bulletPoints: [
          'Connect foundational rules to real-world phenomena',
          'Contrast key terms to avoid negative-marking traps',
          'Follow cause-and-effect reasoning step by step',
        ],
        narrationScript: `Focus on the underlying logic rather than rote memorization. Compare related concepts side by side.`,
      },
      {
        slideTitle: 'Key Formula / Rule',
        slideKind: 'formula',
        chalkboardHeading: 'High-Yield Exam Rules',
        keyFormulaOrHighlight: 'Concept Precision + Unit Check = Full Accuracy',
        bulletPoints: [
          'Check units, signs, and exceptions carefully',
          'Write down given quantities before picking an option',
          'Apply elimination on extreme or contradictory choices',
        ],
        narrationScript: `Before picking an MCQ option, always double-check units, qualifiers, and exception rules.`,
      },
      {
        slideTitle: 'Example Strategy',
        slideKind: 'example',
        chalkboardHeading: 'How to Approach Questions',
        keyFormulaOrHighlight: 'Read -> Identify Topic -> Eliminate -> Confirm',
        bulletPoints: [
          'Read the entire question stem including words like NOT or EXCEPT',
          'Predict the core answer mentally before scanning options A to D',
          'Verify your choice against the fundamental textbook rule',
        ],
        narrationScript: `When solving tricky bits, predict the concept first and verify all four options carefully.`,
      },
      {
        slideTitle: 'Quick Recap',
        slideKind: 'recap',
        chalkboardHeading: 'Ready for the Quiz',
        keyFormulaOrHighlight: 'You are ready to score 100%',
        bulletPoints: [
          `Reviewed ${topicTitle}`,
          'Locked in rules and exam elimination strategies',
          'Save tricky bits to flashcards as you practice',
        ],
        narrationScript: `You are ready! Jump into the quiz or replay any scene whenever you want a quick refresher.`,
      },
    ],
    examTip: `Eliminate wrong options systematically and save missed bits to flashcards for spaced repetition.`,
  };
}

function SlideVisualDiagram({ kind }: { kind: VideoLessonSlide['slideKind'] }) {
  if (kind === 'formula') {
    return (
      <svg viewBox="0 0 180 86" className="w-full h-20" aria-hidden="true">
        <rect x="6" y="10" width="168" height="66" rx="8" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" />
        <motion.path
          d="M 18 60 Q 52 16 90 44 T 162 24"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0.2, opacity: 0.6 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.4, repeat: Infinity, repeatType: 'reverse' }}
        />
        <circle cx="90" cy="44" r="4" fill="#fbbf24" />
        <circle cx="162" cy="24" r="4" fill="#34d399" />
      </svg>
    );
  }
  if (kind === 'example') {
    return (
      <svg viewBox="0 0 180 86" className="w-full h-20" aria-hidden="true">
        {[0, 1, 2].map((step) => (
          <motion.g
            key={step}
            initial={{ opacity: 0.4, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: step * 0.25, repeat: Infinity, repeatType: 'reverse' }}
          >
            <rect
              x={14 + step * 54}
              y="22"
              width="42"
              height="40"
              rx="6"
              fill="rgba(56, 189, 248, 0.14)"
              stroke="#38bdf8"
              strokeWidth="1.5"
            />
            <text x={35 + step * 54} y="46" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="600">
              {step === 0 ? 'Given' : step === 1 ? 'Solve' : 'Check'}
            </text>
          </motion.g>
        ))}
      </svg>
    );
  }
  if (kind === 'recap') {
    return (
      <svg viewBox="0 0 180 86" className="w-full h-20" aria-hidden="true">
        <motion.circle
          cx="90"
          cy="43"
          r="28"
          fill="rgba(52, 211, 153, 0.15)"
          stroke="#34d399"
          strokeWidth="2"
          animate={{ scale: [0.95, 1.05, 0.95] }}
          transition={{ duration: 2.2, repeat: Infinity }}
        />
        <path d="M 76 43 L 86 53 L 106 33" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 86" className="w-full h-20" aria-hidden="true">
      <circle cx="42" cy="43" r="16" fill="rgba(56, 189, 248, 0.18)" stroke="#38bdf8" strokeWidth="1.5" />
      <circle cx="90" cy="43" r="18" fill="rgba(129, 140, 248, 0.22)" stroke="#818cf8" strokeWidth="1.5" />
      <circle cx="138" cy="43" r="16" fill="rgba(52, 211, 153, 0.18)" stroke="#34d399" strokeWidth="1.5" />
      <motion.line
        x1="58"
        y1="43"
        x2="72"
        y2="43"
        stroke="#cbd5e1"
        strokeWidth="2"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.2, repeat: Infinity }}
      />
      <motion.line
        x1="108"
        y1="43"
        x2="122"
        y2="43"
        stroke="#cbd5e1"
        strokeWidth="2"
        animate={{ opacity: [0.3, 1, 0.3] }}
        transition={{ duration: 1.2, delay: 0.3, repeat: Infinity }}
      />
    </svg>
  );
}

function AnimatedProfessorAvatar({ isAnimating }: { isAnimating: boolean }) {
  const [mouthFrame, setMouthFrame] = useState<number>(0);
  const [isBlinking, setIsBlinking] = useState<boolean>(false);

  useEffect(() => {
    const blinkInterval = window.setInterval(() => {
      setIsBlinking(true);
      window.setTimeout(() => setIsBlinking(false), 160);
    }, 3400);
    return () => window.clearInterval(blinkInterval);
  }, []);

  useEffect(() => {
    if (!isAnimating) {
      setMouthFrame(0);
      return;
    }
    const mouthInterval = window.setInterval(() => {
      setMouthFrame((f) => (f + 1) % 3);
    }, 170);
    return () => window.clearInterval(mouthInterval);
  }, [isAnimating]);

  return (
    <motion.div
      animate={isAnimating ? { y: [0, -3, 0] } : { y: 0 }}
      transition={{ duration: 2.2, repeat: isAnimating ? Infinity : 0, ease: 'easeInOut' }}
      className="relative w-36 h-36 sm:w-44 sm:h-44 mx-auto select-none"
    >
      <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-md" role="img" aria-label="Animated Professor Maya Tutor">
        <defs>
          <linearGradient id="studioRing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="blazerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="100%" stopColor="#172554" />
          </linearGradient>
        </defs>

        {/* Backdrop Circle */}
        <circle cx="100" cy="100" r="92" fill="#0f172a" stroke="url(#studioRing)" strokeWidth="4" />

        {/* Back Hair */}
        <path d="M 52 88 C 48 44, 152 44, 148 88 L 154 142 C 138 148, 62 148, 46 142 Z" fill="#1e1b4b" />

        {/* Blazer & Collar */}
        <path d="M 38 186 C 42 144, 72 134, 100 134 C 128 134, 158 144, 162 186 Z" fill="url(#blazerGrad)" />
        <path d="M 80 136 L 100 166 L 120 136 Z" fill="#f8fafc" />
        <path d="M 96 146 L 104 146 L 102 174 L 98 174 Z" fill="#0284c7" />

        {/* Neck */}
        <rect x="88" y="114" width="24" height="26" rx="10" fill="#eab38f" />

        {/* Head */}
        <ellipse cx="100" cy="84" rx="36" ry="42" fill="#f5c6a5" />

        {/* Hair Front Swoop */}
        <path d="M 62 78 C 62 42, 138 42, 138 78 C 122 58, 86 58, 62 78 Z" fill="#1e1b4b" />

        {/* Eyebrows */}
        <path d="M 74 70 Q 82 66 90 70" fill="none" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 110 70 Q 118 66 126 70" fill="none" stroke="#1e1b4b" strokeWidth="2.5" strokeLinecap="round" />

        {/* Glasses */}
        <rect x="70" y="74" width="24" height="16" rx="5" fill="rgba(255,255,255,0.12)" stroke="#334155" strokeWidth="2.2" />
        <rect x="106" y="74" width="24" height="16" rx="5" fill="rgba(255,255,255,0.12)" stroke="#334155" strokeWidth="2.2" />
        <line x1="94" y1="82" x2="106" y2="82" stroke="#334155" strokeWidth="2.2" />

        {/* Eyes (blinking) */}
        {isBlinking ? (
          <>
            <line x1="76" y1="82" x2="88" y2="82" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="112" y1="82" x2="124" y2="82" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="82" cy="82" r="3.4" fill="#0f172a" />
            <circle cx="118" cy="82" r="3.4" fill="#0f172a" />
            <circle cx="83.2" cy="80.8" r="1.1" fill="#ffffff" />
            <circle cx="119.2" cy="80.8" r="1.1" fill="#ffffff" />
          </>
        )}

        {/* Nose & Gentle Smile / Lip-Sync Mouth */}
        <path d="M 100 84 L 98 96 L 103 97" fill="none" stroke="#d99b78" strokeWidth="2" strokeLinecap="round" />

        {mouthFrame === 0 && (
          <path d="M 89 106 Q 100 113 111 106" fill="none" stroke="#991b1b" strokeWidth="2.6" strokeLinecap="round" />
        )}
        {mouthFrame === 1 && (
          <ellipse cx="100" cy="108" rx="8" ry="4.5" fill="#991b1b" />
        )}
        {mouthFrame === 2 && (
          <ellipse cx="100" cy="108" rx="10" ry="6.5" fill="#7f1d1d" />
        )}

        {/* Animated Teaching Pointer Hand */}
        <motion.g
          animate={isAnimating ? { rotate: [-6, 8, -6] } : { rotate: 0 }}
          transition={{ duration: 1.5, repeat: isAnimating ? Infinity : 0, ease: 'easeInOut' }}
          style={{ originX: '150px', originY: '165px' }}
        >
          <circle cx="152" cy="152" r="8" fill="#f5c6a5" />
          <line x1="152" y1="152" x2="178" y2="112" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="179" cy="110" r="3" fill="#fbbf24" />
        </motion.g>
      </svg>
    </motion.div>
  );
}

export function LessonAvatarTutor({
  tierId,
  tierName,
  levelNumber,
  topicTitle,
  subject,
  language,
  book,
  initialChapterIndex = 0,
  onStartQuiz,
  onSaveAsNote,
  onClose,
}: LessonAvatarTutorProps) {
  const chapters = book?.chapters && book.chapters.length > 0 ? book.chapters : [topicTitle];
  const [chapterIdx, setChapterIdx] = useState<number>(
    Math.min(Math.max(0, initialChapterIndex), chapters.length - 1)
  );

  const activeChapterName = chapters[chapterIdx] || topicTitle;

  const fallbackPack = useMemo(
    () =>
      buildFallbackVideoSlides(
        book,
        tierName,
        subject,
        activeChapterName,
        chapterIdx,
        topicTitle
      ),
    [book, tierName, subject, activeChapterName, chapterIdx, topicTitle]
  );

  const [lessonTitle, setLessonTitle] = useState<string>(fallbackPack.lessonTitle);
  const [slides, setSlides] = useState<VideoLessonSlide[]>(fallbackPack.slides);
  const [examTip, setExamTip] = useState<string>(fallbackPack.examTip);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [revealedBullets, setRevealedBullets] = useState<number>(3);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [doubtInput, setDoubtInput] = useState<string>('');
  const [savedLesson, setSavedLesson] = useState<boolean>(false);

  const playSessionRef = useRef<number>(0);

  // Sync immediate chapter storyboard when chapter changes
  useEffect(() => {
    const nextFallback = buildFallbackVideoSlides(
      book,
      tierName,
      subject,
      activeChapterName,
      chapterIdx,
      topicTitle
    );
    setLessonTitle(nextFallback.lessonTitle);
    setSlides(nextFallback.slides);
    setExamTip(nextFallback.examTip);
    setSlideIdx(0);
    setRevealedBullets(nextFallback.slides[0]?.bulletPoints.length || 3);
    setSavedLesson(false);
  }, [book, tierName, subject, activeChapterName, chapterIdx]);

  const fetchAiVideoLesson = async (customDoubt?: string) => {
    setIsAiLoading(true);
    setApiError(null);
    try {
      const resp = await fetch('/api/lesson-video-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: book?.tierId || tierId,
          tierName,
          bookTitle: book?.title || topicTitle,
          bookBoard: book?.board || 'Curriculum',
          chapterName: activeChapterName,
          subject: book?.subjectTag || subject,
          studentQuestion: customDoubt || '',
          targetLanguage: language,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Unable to generate AI video lesson (${resp.status}).`
        );
      }

      if (Array.isArray(data?.slides) && data.slides.length > 0) {
        const cleanedSlides: VideoLessonSlide[] = data.slides.map((s: Partial<VideoLessonSlide>) => ({
          slideTitle: s.slideTitle || 'Concept Scene',
          slideKind:
            s.slideKind === 'intro' ||
            s.slideKind === 'concept' ||
            s.slideKind === 'formula' ||
            s.slideKind === 'example' ||
            s.slideKind === 'recap'
              ? s.slideKind
              : 'concept',
          chalkboardHeading: s.chalkboardHeading || activeChapterName,
          keyFormulaOrHighlight: s.keyFormulaOrHighlight || activeChapterName,
          bulletPoints: Array.isArray(s.bulletPoints) ? s.bulletPoints : [],
          narrationScript: s.narrationScript || '',
        }));
        setLessonTitle(typeof data.lessonTitle === 'string' ? data.lessonTitle : activeChapterName);
        setSlides(cleanedSlides);
        if (typeof data.examTip === 'string') setExamTip(data.examTip);
        setSlideIdx(0);
        setIsPlaying(true);
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to fetch AI video lesson script.'
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  // Fetch AI video lesson automatically when chapter changes
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!cancelled) {
        await fetchAiVideoLesson();
      }
    };
    run();
    return () => {
      cancelled = true;
      stopNaturalVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, chapterIdx, language]);

  // Progressive bullet reveal + locked neural voice playback engine
  useEffect(() => {
    const activeSlide = slides[slideIdx];
    if (!activeSlide) return;

    const currentRun = ++playSessionRef.current;

    if (!isPlaying) {
      stopNaturalVoice();
      setRevealedBullets(activeSlide.bulletPoints.length);
      return;
    }

    // Reveal bullets progressively on the animated chalkboard
    setRevealedBullets(1);
    const t1 = window.setTimeout(() => {
      if (playSessionRef.current === currentRun) setRevealedBullets(2);
    }, 1400);
    const t2 = window.setTimeout(() => {
      if (playSessionRef.current === currentRun) {
        setRevealedBullets(Math.max(3, activeSlide.bulletPoints.length));
      }
    }, 2800);

    let advanceTimer: number | null = null;

    const advanceToNext = () => {
      if (playSessionRef.current !== currentRun) return;
      if (slideIdx + 1 < slides.length) {
        setSlideIdx((prev) => prev + 1);
      } else {
        setIsPlaying(false);
      }
    };

    if (voiceEnabled) {
      const speed = playbackRate <= 0.9 ? 'slow' : playbackRate >= 1.12 ? 'fast' : 'normal';
      let hadError = false;
      const scheduleAdvance = (delayMs: number) => {
        if (playSessionRef.current !== currentRun) return;
        if (advanceTimer !== null) window.clearTimeout(advanceTimer);
        advanceTimer = window.setTimeout(advanceToNext, delayMs);
      };
      void speakClearVoice(
        `${activeSlide.chalkboardHeading}. ${activeSlide.narrationScript}`,
        {
          language,
          speed,
          onError: () => {
            hadError = true;
            scheduleAdvance(5500);
          },
          onEnd: () => {
            if (!hadError) scheduleAdvance(900);
          },
        }
      );
    } else {
      advanceTimer = window.setTimeout(advanceToNext, Math.round(5800 / playbackRate));
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (advanceTimer !== null) window.clearTimeout(advanceTimer);
      stopNaturalVoice();
    };
  }, [isPlaying, slideIdx, slides, voiceEnabled, playbackRate, language]);

  const activeSlide = slides[slideIdx] || slides[0];

  const handleSaveVideoToNotes = () => {
    if (!onSaveAsNote) return;
    const body = slides
      .map(
        (s, i) =>
          `Scene ${i + 1}: ${s.slideTitle}\nHighlight: ${s.keyFormulaOrHighlight}\n${s.bulletPoints
            .map((b) => `• ${b}`)
            .join('\n')}\nExplanation: ${s.narrationScript}`
      )
      .join('\n\n');

    onSaveAsNote({
      title: `Video Lesson: ${lessonTitle}`,
      subject: book?.subjectTag || subject,
      cues: slides.map((s, i) => `${i + 1}. ${s.chalkboardHeading}`).join('\n'),
      body,
      summary: examTip,
    });
    setSavedLesson(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Animated Video Lesson: ${lessonTitle}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/80 backdrop-blur-xs"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-5xl max-h-[94vh] overflow-hidden flex flex-col shadow-2xl">
        {/* Top Studio Bar */}
        <header className="px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-700 dark:text-sky-400 truncate">
              {book ? `${book.board} · ${tierName}` : `${tierName} · Level ${levelNumber || 1}`} · Animated Video Lesson
            </p>
            <h2 className="text-base sm:text-lg font-display font-medium text-slate-900 dark:text-slate-100 truncate">
              {book ? book.title : topicTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {chapters.length > 1 && (
              <select
                value={chapterIdx}
                onChange={(e) => {
                  setIsPlaying(false);
                  setChapterIdx(Number(e.target.value));
                }}
                aria-label="Select textbook chapter"
                className="h-9 max-w-[240px] px-2.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              >
                {chapters.map((ch, idx) => (
                  <option key={idx} value={idx}>
                    Ch {idx + 1}: {ch}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => {
                stopNaturalVoice();
                onClose();
              }}
              aria-label="Close Video Studio"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Video Stage: Left Animated Avatar + Right Animated Blackboard */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {apiError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {apiError} Showing built-in structured textbook storyboard so you can still watch the chapter lesson.
              </span>
            </div>
          )}

          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 text-white grid grid-cols-1 lg:grid-cols-12">
            {/* Avatar Presenter Stage (Left 4 cols) */}
            <div className="lg:col-span-4 p-5 bg-slate-950/70 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col items-center justify-between gap-4 text-center">
              <div className="space-y-1">
                <p className="text-xs font-medium text-sky-400">Animated AI Educator</p>
                <h3 className="text-base font-display font-medium text-white">Professor Maya</h3>
              </div>

              <AnimatedProfessorAvatar isAnimating={isPlaying} />

              {/* Audio Voice Bars + Status */}
              <div className="w-full space-y-2">
                <div className="flex items-center justify-center gap-1 h-5" aria-hidden="true">
                  {[0.4, 0.8, 1, 0.6, 0.9, 0.5, 0.75].map((h, i) => (
                    <motion.span
                      key={i}
                      className="w-1 rounded-full bg-sky-400"
                      animate={
                        isPlaying && voiceEnabled
                          ? { scaleY: [0.3, h, 0.35], opacity: [0.6, 1, 0.6] }
                          : { scaleY: 0.25, opacity: 0.35 }
                      }
                      transition={{ duration: 0.55, delay: i * 0.08, repeat: isPlaying ? Infinity : 0 }}
                      style={{ height: '18px', transformOrigin: 'center' }}
                    />
                  ))}
                </div>
                <p className="text-xs text-slate-400">
                  {isAiLoading
                    ? 'Generating AI narration script...'
                    : isPlaying
                    ? `Playing Scene ${slideIdx + 1} of ${slides.length}`
                    : 'Press Play to start animated video'}
                </p>
              </div>
            </div>

            {/* Animated Chalkboard Video Canvas (Right 8 cols) */}
            <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-5 min-h-[340px]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2 text-xs text-sky-300 font-mono-tabular">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    Scene {slideIdx + 1}/{slides.length} · {activeSlide?.slideTitle}
                  </span>
                </div>
                {isAiLoading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-sky-300">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Tailoring AI Lesson...</span>
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                {activeSlide && (
                  <motion.div
                    key={`${chapterIdx}-${slideIdx}-${activeSlide.chalkboardHeading}`}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.28 }}
                    className="space-y-4 flex-1"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                      <div className="sm:col-span-8 space-y-2">
                        <h4 className="text-xl sm:text-2xl font-display font-medium text-white leading-snug">
                          {activeSlide.chalkboardHeading}
                        </h4>
                        <div className="px-3.5 py-2.5 rounded-lg bg-slate-800/90 border border-slate-700 text-xs sm:text-sm font-mono-tabular text-sky-200">
                          {activeSlide.keyFormulaOrHighlight}
                        </div>
                      </div>

                      <div className="sm:col-span-4 rounded-lg bg-slate-950/60 border border-slate-800 p-2 text-slate-300">
                        <SlideVisualDiagram kind={activeSlide.slideKind} />
                      </div>
                    </div>

                    <ul className="space-y-2 pt-1">
                      {activeSlide.bulletPoints.map((bullet, idx) => {
                        const isVisible = idx < revealedBullets;
                        return (
                          <motion.li
                            key={idx}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: isVisible ? 1 : 0.2, y: 0 }}
                            transition={{ duration: 0.25 }}
                            className="flex items-start gap-2.5 text-sm text-slate-200 leading-relaxed"
                          >
                            <span className="font-mono-tabular text-xs text-sky-400 mt-1 shrink-0">
                              0{idx + 1}.
                            </span>
                            <span>{bullet}</span>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Live Subtitles Strip */}
              <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-slate-200 leading-relaxed">
                <span className="font-semibold text-sky-400 mr-1.5">Maya:</span>
                {activeSlide?.narrationScript}
              </div>
            </div>
          </div>

          {/* Video Transport Controls + Scene Timeline */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
            {/* 5-Scene Clickable Progress Strip */}
            <div className="grid grid-cols-5 gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  className={`text-start px-2.5 py-2 rounded-lg border text-xs transition-colors truncate ${
                    idx === slideIdx
                      ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600 font-medium'
                      : idx < slideIdx
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                  title={s.slideTitle}
                >
                  {idx + 1}. {s.slideTitle}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={slideIdx === 0}
                  onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                  aria-label="Previous Scene"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{isPlaying ? 'Pause Video' : 'Play Animated Video'}</span>
                </button>

                <button
                  type="button"
                  disabled={slideIdx >= slides.length - 1}
                  onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40"
                  aria-label="Next Scene"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSlideIdx(0);
                    setIsPlaying(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{voiceEnabled ? 'Voice On' : 'Muted'}</span>
                </button>

                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  aria-label="Narration speed"
                  className="h-9 px-2 text-xs font-mono-tabular bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
                >
                  <option value={0.9}>0.9x</option>
                  <option value={1}>1.0x</option>
                  <option value={1.2}>1.2x</option>
                </select>
              </div>
            </div>
          </div>

          {/* Ask Doubt / Regenerate Custom Animated Explanation */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!doubtInput.trim()) return;
              fetchAiVideoLesson(doubtInput.trim());
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={doubtInput}
              onChange={(e) => setDoubtInput(e.target.value)}
              placeholder={`Ask Maya a doubt about "${activeChapterName}" to animate a custom lesson...`}
              className="flex-1 h-10 px-3.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={isAiLoading || !doubtInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-medium rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-slate-200 text-white dark:text-slate-900 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Animate Doubt Lesson</span>
            </button>
          </form>
        </div>

        {/* Footer Actions */}
        <footer className="px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {onSaveAsNote && (
              <button
                type="button"
                onClick={handleSaveVideoToNotes}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                {savedLesson ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Saved Lesson to Notes</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                    <span>Save Lesson to Notes</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopNaturalVoice();
                onClose();
              }}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              Close
            </button>

            {onStartQuiz && (
              <button
                type="button"
                onClick={() => {
                  stopNaturalVoice();
                  onStartQuiz();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Practice Textbook / Level Bits</span>
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

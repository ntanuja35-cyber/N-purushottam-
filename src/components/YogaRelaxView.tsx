import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Heart,
  Moon,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Video,
  Volume2,
  Wind,
} from 'lucide-react';
import { YOGA_100_EXERCISES, YOGA_CATEGORIES, YogaExercise } from '../data/yogaCatalog';
import { LanguageCode } from '../i18n/types';
import { playFocusChime, playZenSingingBowl } from '../utils/sound';
import { ALL_YOGA_VOICE_LANGUAGES, YogaAvatarTutor } from './YogaAvatarTutor';

interface YogaRelaxViewProps {
  language: LanguageCode;
  onSaveAsNote: (payload: {
    title: string;
    subject: string;
    cues: string;
    body: string;
    summary: string;
  }) => void;
}

const ITEMS_PER_PAGE = 12;

export function YogaRelaxView({ language, onSaveAsNote }: YogaRelaxViewProps) {
  const [selectedPose, setSelectedPose] = useState<YogaExercise | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Gentle'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Avatar Modal State
  const [showAvatarModal, setShowAvatarModal] = useState<boolean>(false);
  const [avatarTargetPose, setAvatarTargetPose] = useState<YogaExercise | null>(null);

  // Breathing timer state
  const [isBreathingActive, setIsBreathingActive] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale (4s)' | 'Hold (7s)' | 'Exhale (8s)'>('Inhale (4s)');
  const [breathSecondsLeft, setBreathSecondsLeft] = useState<number>(4);
  const [breathCycleCount, setBreathCycleCount] = useState<number>(0);

  useEffect(() => {
    if (!isBreathingActive) return;

    const timer = window.setInterval(() => {
      setBreathSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (breathPhase === 'Inhale (4s)') {
          setBreathPhase('Hold (7s)');
          return 7;
        } else if (breathPhase === 'Hold (7s)') {
          setBreathPhase('Exhale (8s)');
          return 8;
        } else {
          setBreathPhase('Inhale (4s)');
          setBreathCycleCount((c) => c + 1);
          return 4;
        }
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isBreathingActive, breathPhase]);

  const handleStartBreathing = () => {
    setIsBreathingActive(true);
    setBreathPhase('Inhale (4s)');
    setBreathSecondsLeft(4);
    setBreathCycleCount(0);
    playFocusChime();
  };

  const handleStopBreathing = () => {
    setIsBreathingActive(false);
  };

  // Filter 100 exercises
  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return YOGA_100_EXERCISES.filter((pose) => {
      if (activeCategory !== 'All' && pose.category !== activeCategory) return false;
      if (difficultyFilter !== 'All' && pose.difficulty !== difficultyFilter) return false;
      if (q) {
        const matchesEnglish = pose.englishName.toLowerCase().includes(q);
        const matchesSanskrit = pose.sanskritName.toLowerCase().includes(q);
        const matchesDesc = pose.description.toLowerCase().includes(q);
        const matchesBenefit = pose.benefits.some((b) => b.toLowerCase().includes(q));
        if (!matchesEnglish && !matchesSanskrit && !matchesDesc && !matchesBenefit) return false;
      }
      return true;
    });
  }, [activeCategory, difficultyFilter, searchQuery]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, difficultyFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredExercises.length / ITEMS_PER_PAGE));
  const paginatedExercises = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredExercises.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredExercises, currentPage]);

  const handleSavePoseToNotes = (pose: YogaExercise) => {
    onSaveAsNote({
      title: `Yoga & Mindfulness: ${pose.englishName} (${pose.sanskritName})`,
      subject: 'Mindfulness & Health',
      cues: `Duration: ${pose.duration}\nCategory: ${pose.category}\nDifficulty: ${pose.difficulty}\nBenefits: ${pose.benefits.join(', ')}`,
      body: `## ${pose.englishName} (${pose.sanskritName})\n\n${pose.description}\n\n### Step-by-Step Practice:\n${pose.steps
        .map((s, idx) => `${idx + 1}. ${s}`)
        .join('\n')}\n\n### Key Benefits for Students:\n${pose.benefits
        .map((b) => `- ${b}`)
        .join('\n')}`,
      summary: `Relaxation routine for study stamina and mental clarity: ${pose.englishName}.`,
    });
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      {/* Hero Relaxation Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-800 to-cyan-900 text-white p-6 sm:p-10 shadow-xl border border-emerald-700/40">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium text-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>100 Yoga Poses, Breathing Exercises & Video Avatar</span>
          </div>

          <h2 className="text-2xl sm:text-4xl font-display font-bold tracking-tight">
            Yoga & Mindfulness for 100% Study Focus
          </h2>
          <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
            Overcome exam stress, eliminate desk neck stiffness, and enhance memory recall with our complete 100-exercise yoga and pranayama catalog—featuring the live video avatar Master Ananya speaking in your mother language.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAvatarTargetPose(null);
                setShowAvatarModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 text-slate-950 font-semibold text-xs sm:text-sm transition-all shadow-lg hover:scale-105"
            >
              <Video className="w-4 h-4 text-slate-950" />
              <span>Live Video Avatar (Master Ananya)</span>
            </button>
            <button
              type="button"
              onClick={handleStartBreathing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-900 font-medium text-xs sm:text-sm hover:bg-emerald-50 transition-all shadow-md"
            >
              <Wind className="w-4 h-4 text-emerald-700" />
              <span>Start 4-7-8 Breathing Guide</span>
            </button>
            <button
              type="button"
              onClick={() => playZenSingingBowl()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/40 text-emerald-200 font-medium text-xs sm:text-sm hover:bg-emerald-900/80 transition-all"
            >
              <Volume2 className="w-4 h-4 text-emerald-300" />
              <span>Play Tibetan Singing Bowl</span>
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 4-7-8 Breathing Modal / Widget */}
      {isBreathingActive && (
        <div className="glass-panel p-6 sm:p-8 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 text-center space-y-6 relative overflow-hidden subtle-glow">
          <button
            type="button"
            onClick={handleStopBreathing}
            className="absolute top-4 right-4 text-xs px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 transition-colors"
          >
            Close Breathing Trainer
          </button>

          <div className="space-y-1">
            <span className="text-xs font-semibold tracking-wider text-emerald-600 dark:text-emerald-400 uppercase">
              Guided 4-7-8 Relaxation Technique
            </span>
            <h3 className="text-xl sm:text-2xl font-display font-semibold text-slate-900 dark:text-slate-100">
              {breathPhase}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Completed Cycles: <strong className="font-mono-tabular">{breathCycleCount}</strong>
            </p>
          </div>

          <div className="flex items-center justify-center py-6">
            <div
              className={`w-36 h-36 sm:w-48 sm:h-48 rounded-full flex flex-col items-center justify-center transition-all duration-1000 shadow-xl ${
                breathPhase.includes('Inhale')
                  ? 'bg-emerald-500/20 border-4 border-emerald-500 scale-110 text-emerald-800 dark:text-emerald-200'
                  : breathPhase.includes('Hold')
                  ? 'bg-teal-500/20 border-4 border-teal-500 scale-105 text-teal-800 dark:text-teal-200'
                  : 'bg-cyan-500/20 border-4 border-cyan-500 scale-95 text-cyan-800 dark:text-cyan-200'
              }`}
            >
              <span className="text-3xl sm:text-4xl font-bold font-mono-tabular">
                {breathSecondsLeft}s
              </span>
              <span className="text-xs font-medium opacity-80 mt-1">
                {breathPhase.split(' ')[0]}
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {breathPhase.includes('Inhale') && 'Breathe in slowly and quietly through your nose into your belly.'}
            {breathPhase.includes('Hold') && 'Hold your breath gently and remain completely relaxed.'}
            {breathPhase.includes('Exhale') && 'Exhale completely and audibly through your mouth with a soft whoosh.'}
          </p>
        </div>
      )}

      {/* 100 Exercises Header & Search / Filter Controls */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-display font-bold text-slate-900 dark:text-slate-50">
              Complete 100 Yoga Exercises Catalog
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Showing <strong className="text-emerald-700 dark:text-emerald-400">{filteredExercises.length}</strong> of 100 poses & breathwork exercises
            </p>
          </div>

          {/* Search Box */}
          <div className="relative min-w-[260px] sm:min-w-[320px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by pose name, Sanskrit or benefit..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto py-1">
            {YOGA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap ${
                  activeCategory === cat
                    ? 'bg-emerald-700 text-white shadow-md'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cat} {cat === 'All' ? '(100)' : '(20)'}
              </button>
            ))}
          </div>

          {/* Difficulty Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-slate-400 font-medium">Level:</span>
            {(['All', 'Beginner', 'Intermediate', 'Gentle'] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficultyFilter(diff)}
                className={`px-2.5 py-1 text-xs rounded-lg transition-colors ${
                  difficultyFilter === diff
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 100 Yoga Poses Cards Grid */}
      {paginatedExercises.length === 0 ? (
        <div className="py-16 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No yoga exercises found matching "{searchQuery}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
              setDifficultyFilter('All');
            }}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paginatedExercises.map((pose) => (
            <div
              key={pose.id}
              className="glass-panel rounded-2xl overflow-hidden card-hover-lift flex flex-col justify-between border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm"
            >
              <div>
                <div className="relative h-48 sm:h-52 overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <img
                    src={pose.imageUrl}
                    alt={pose.englishName}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white text-[11px] font-medium border border-white/10">
                      {pose.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/80 text-white text-[10px] font-bold uppercase tracking-wider">
                      {pose.difficulty}
                    </span>
                  </div>

                  {/* Bottom Image Info */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                    <div>
                      <h4 className="text-base font-display font-semibold text-white drop-shadow-sm">
                        {pose.englishName}
                      </h4>
                      <p className="text-xs italic text-emerald-300 font-serif">
                        {pose.sanskritName}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-xs bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-lg">
                      <Clock className="w-3.5 h-3.5" />
                      <span className="font-mono-tabular">{pose.duration}</span>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-3.5">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {pose.description}
                  </p>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Key Student Benefits
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {pose.benefits.slice(0, 3).map((b, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium"
                        >
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="line-clamp-1">{b}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-5 pt-0 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPose(pose)}
                  className="flex-1 py-2 text-xs font-medium rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  View Steps
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarTargetPose(pose);
                    setShowAvatarModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-xs"
                  title="Ask Master Ananya to explain this pose with video and voice in any language"
                >
                  <Video className="w-3.5 h-3.5 text-amber-300" />
                  <span>Video Avatar</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSavePoseToNotes(pose)}
                  title="Save Pose to Study Notes"
                  className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                >
                  <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Page <strong className="text-slate-800 dark:text-slate-200">{currentPage}</strong> of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{totalPages}</strong> (12 per page)
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                type="button"
                onClick={() => setCurrentPage(page)}
                className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                  currentPage === page
                    ? 'bg-emerald-700 text-white shadow-xs font-bold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {page}
              </button>
            ))}

            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Detailed Pose Modal */}
      {selectedPose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  {selectedPose.category} · {selectedPose.duration} · {selectedPose.difficulty}
                </span>
                <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-slate-50 mt-1">
                  {selectedPose.englishName}
                </h3>
                <p className="text-sm italic text-emerald-700 dark:text-emerald-300 font-serif">
                  {selectedPose.sanskritName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPose(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="relative h-64 rounded-2xl overflow-hidden shadow-md">
              <img
                src={selectedPose.imageUrl}
                alt={selectedPose.englishName}
                className="w-full h-full object-cover"
              />
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {selectedPose.description}
            </p>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Step-by-Step Practice Guide
              </h4>
              <ol className="space-y-2">
                {selectedPose.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Key Benefits for Students
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {selectedPose.benefits.map((b, idx) => (
                  <li
                    key={idx}
                    className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/50 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-medium flex items-center gap-2"
                  >
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAvatarTargetPose(selectedPose);
                  setShowAvatarModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-sm"
              >
                <Video className="w-3.5 h-3.5 text-amber-300" />
                <span>Open Video Avatar Guide (In Any Language)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSavePoseToNotes(selectedPose);
                  setSelectedPose(null);
                }}
                className="px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                Save to Notes
              </button>
              <button
                type="button"
                onClick={() => setSelectedPose(null)}
                className="px-4 py-2.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Master Ananya Yoga Avatar Tutor Modal with Multi-Language Voice */}
      {showAvatarModal && (
        <YogaAvatarTutor
          initialPose={avatarTargetPose}
          language={language}
          onSaveAsNote={onSaveAsNote}
          onClose={() => {
            setShowAvatarModal(false);
            setAvatarTargetPose(null);
          }}
        />
      )}
    </div>
  );
}

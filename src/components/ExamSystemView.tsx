import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { AP_CURRICULUM_TIERS, CURRICULUM_ORDER, getCuratedBitsForLevel } from '../data/apSyllabus';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { ActiveTab, CurriculumTierId } from '../types/study';

interface ExamSystemViewProps {
  language: LanguageCode;
  onNavigateTab?: (tab: ActiveTab) => void;
}

interface GeneratedQuestion {
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: string;
}

type ExamMode = 'mock' | 'practice' | 'chapter' | 'timed' | 'revision';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ExamSystemView({ language, onNavigateTab }: ExamSystemViewProps) {
  const sylT = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;
  const {
    examResults,
    saveExamResult,
    issueCertificate,
    publicProfile,
  } = useFirebase();

  const [viewMode, setViewMode] = useState<'setup' | 'hall' | 'results' | 'analytics'>('setup');

  // Setup state
  const [examMode, setExamMode] = useState<ExamMode>('mock');
  const [tierId, setTierId] = useState<CurriculumTierId>('class-10');
  const [subject, setSubject] = useState<string>(AP_CURRICULUM_TIERS['class-10'].subjects[0] || 'Mathematics');
  const [chapterTopic, setChapterTopic] = useState<string>('');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [generating, setGenerating] = useState<boolean>(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Active Exam Hall state
  const [examTitle, setExamTitle] = useState<string>('');
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(900);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(900);
  const [certIssued, setCertIssued] = useState<boolean>(false);

  const tierSpec = AP_CURRICULUM_TIERS[tierId];
  const subjectsForTier = tierSpec.subjects;

  useEffect(() => {
    if (!subjectsForTier.includes(subject)) {
      setSubject(subjectsForTier[0] || 'General');
    }
  }, [tierId, subjectsForTier, subject]);

  const knownWeakTopics = useMemo(() => {
    const counts = new Map<string, number>();
    (publicProfile?.weakTopics || []).forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    examResults.forEach((r) => {
      r.weakTopics.forEach((t) => counts.set(t, (counts.get(t) || 0) + 1));
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([topic, freq]) => ({ topic, freq }));
  }, [examResults, publicProfile?.weakTopics]);

  // Countdown tick in Exam Hall Mode
  useEffect(() => {
    if (viewMode !== 'hall') return;
    if (secondsLeft <= 0) {
      handleSubmitExam();
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, secondsLeft === 0]);

  const startExamGeneration = async (override?: {
    mode?: ExamMode;
    tier?: CurriculumTierId;
    subj?: string;
    focus?: string;
  }) => {
    const useMode = override?.mode || examMode;
    const useTier = override?.tier || tierId;
    const useSubj = override?.subj || subject;
    const useFocus =
      override?.focus ||
      (useMode === 'revision' && knownWeakTopics.length > 0
        ? knownWeakTopics.slice(0, 4).map((w) => w.topic).join(', ')
        : chapterTopic.trim());

    setGenerating(true);
    setGenError(null);
    setCertIssued(false);

    try {
      const resp = await fetch('/api/generate-exam', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examMode: useMode,
          tierId: useTier,
          tierLabel: sylT.tierNames[useTier] || AP_CURRICULUM_TIERS[useTier].board,
          subject: useSubj,
          chapterOrTopic: useFocus || undefined,
          questionCount,
          targetLanguage: language,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      let qs: GeneratedQuestion[] = Array.isArray(data?.questions) ? data.questions : [];
      let title = typeof data?.title === 'string' && data.title ? data.title : `${useSubj} ${useMode.toUpperCase()} Test`;
      const mins = Math.max(5, Number(data?.durationMinutes || durationMinutes));

      if (!resp.ok || qs.length === 0) {
        throw new Error(data?.error || 'Fallback to offline question bank.');
      }

      setQuestions(qs);
      setExamTitle(title);
      setAnswers({});
      setMarked({});
      setCurrentIdx(0);
      setTotalDurationSec(mins * 60);
      setSecondsLeft(mins * 60);
      setViewMode('hall');
    } catch {
      // Deterministic offline fallback from built-in curated bank
      const fallbackQs: GeneratedQuestion[] = [];
      for (let lvl = 1; lvl <= 4 && fallbackQs.length < questionCount; lvl++) {
        const res = getCuratedBitsForLevel(useTier, useSubj, lvl, 'practice', 'mixed');
        res.questions.forEach((bit) => {
          if (fallbackQs.length < questionCount) {
            fallbackQs.push({
              topic: bit.topic || useSubj,
              question: bit.question,
              options: bit.options,
              correctIndex: bit.correctIndex,
              explanation: bit.explanation,
              difficulty: 'medium',
            });
          }
        });
      }
      if (fallbackQs.length === 0) {
        setGenError('Unable to generate exam questions right now. Please try again.');
      } else {
        setQuestions(fallbackQs);
        setExamTitle(`${useSubj} Offline Practice Paper`);
        setAnswers({});
        setMarked({});
        setCurrentIdx(0);
        setTotalDurationSec(durationMinutes * 60);
        setSecondsLeft(durationMinutes * 60);
        setViewMode('hall');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitExam = async () => {
    if (questions.length === 0) return;
    let score = 0;
    const missedTopics = new Set<string>();
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        score += 1;
      } else if (q.topic) {
        missedTopics.add(q.topic);
      }
    });
    const pct = Math.round((score / questions.length) * 100);
    const spentSec = Math.max(5, totalDurationSec - secondsLeft);

    setViewMode('results');

    await saveExamResult({
      examTitle,
      subject,
      tierId,
      mode: examMode,
      score,
      total: questions.length,
      scorePercent: pct,
      durationSec: spentSec,
      weakTopics: Array.from(missedTopics),
    });
  };

  const resultsSummary = useMemo(() => {
    let correct = 0;
    let answered = 0;
    const missed: string[] = [];
    questions.forEach((q, idx) => {
      if (answers[idx] !== undefined) answered += 1;
      if (answers[idx] === q.correctIndex) {
        correct += 1;
      } else if (q.topic) {
        missed.push(q.topic);
      }
    });
    const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
    return {
      correct,
      answered,
      wrong: answered - correct,
      unanswered: questions.length - answered,
      pct,
      weakTopics: Array.from(new Set(missed)),
    };
  }, [questions, answers]);

  return (
    <div className="space-y-6">
      {/* Top Mode Switcher */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            disabled={viewMode === 'hall'}
            onClick={() => setViewMode('setup')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              viewMode === 'setup'
                ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 disabled:opacity-50'
            }`}
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            <span>Exam & Question Bank</span>
          </button>

          {questions.length > 0 && viewMode === 'hall' && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-600 text-white">
              <Clock className="w-3.5 h-3.5" />
              <span>Exam Hall Active</span>
            </span>
          )}

          {questions.length > 0 && viewMode === 'results' && (
            <button
              type="button"
              onClick={() => setViewMode('results')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Latest Result</span>
            </button>
          )}

          <button
            type="button"
            disabled={viewMode === 'hall'}
            onClick={() => setViewMode('analytics')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              viewMode === 'analytics'
                ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 disabled:opacity-50'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Performance & Weak Topics ({examResults.length})</span>
          </button>
        </div>

        <span className="text-xs text-slate-500 dark:text-slate-400">
          Auto-grading · Detailed Explanations · Timed Hall Simulation
        </span>
      </div>

      {/* 1. SETUP & QUESTION BANK */}
      {viewMode === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                Configure Online Mock Exam or Practice Paper
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Supports Subject-Wise Tests, Chapter Tests, Previous Question Papers, IIT-JEE / NEET / EAMCET / UPSC Mock Simulations, and Weak-Topic Revision.
              </p>
            </div>

            {/* Mode Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { id: 'mock', label: 'Online Mock Test' },
                  { id: 'practice', label: 'Previous Papers' },
                  { id: 'chapter', label: 'Chapter-Wise Test' },
                  { id: 'timed', label: 'Timed Exam Hall' },
                  { id: 'revision', label: 'Revision Test' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setExamMode(m.id)}
                  className={`p-2.5 rounded-xl border text-xs font-semibold text-center transition-colors ${
                    examMode === m.id
                      ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Class / Competitive Exam Tier
                </span>
                <select
                  value={tierId}
                  onChange={(e) => setTierId(e.target.value as CurriculumTierId)}
                  className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {CURRICULUM_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {sylT.tierNames[id] || AP_CURRICULUM_TIERS[id].board}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Subject
                </span>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {subjectsForTier.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Specific Chapter, Question Bank Topic, or Year (Optional)
                </span>
                <input
                  type="text"
                  value={chapterTopic}
                  onChange={(e) => setChapterTopic(e.target.value)}
                  placeholder="e.g., Electrostatics, Quadratic Equations, Polity Articles, or leave blank for full syllabus"
                  className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Question Count
                </span>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {[5, 10, 15, 20].map((c) => (
                    <option key={c} value={c}>
                      {c} Questions
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Exam Hall Timer
                </span>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full h-10 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  {[5, 10, 15, 30, 45].map((m) => (
                    <option key={m} value={m}>
                      {m} Minutes
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {genError && (
              <p className="text-xs text-red-600 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{genError}</span>
              </p>
            )}

            <button
              type="button"
              disabled={generating}
              onClick={() => startExamGeneration()}
              className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{generating ? 'Generating Exam Question Paper...' : 'Enter Exam Hall & Start Test'}</span>
            </button>
          </section>

          {/* Competitive Quick Launch + Personalized Practice */}
          <div className="lg:col-span-4 space-y-5">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Competitive Question Bank Presets
                </h3>
              </div>
              <div className="space-y-2">
                {[
                  { label: 'IIT-JEE Physics Mechanics & Optics', tier: 'ncert' as CurriculumTierId, subj: 'Physics', focus: 'Mechanics, Rotational Motion & Optics' },
                  { label: 'NEET Biology Genetics & Physiology', tier: 'neet' as CurriculumTierId, subj: 'Biology (Botany & Zoology)', focus: 'Genetics & Human Physiology' },
                  { label: 'EAMCET Mathematics Calculus', tier: 'intermediate' as CurriculumTierId, subj: 'Mathematics (MPC)', focus: 'Limits, Derivatives & Integration' },
                  { label: 'UPSC Civil Services GS Prelims', tier: 'upsc' as CurriculumTierId, subj: 'Indian Polity & Constitution', focus: 'Fundamental Rights & Parliament' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={generating}
                    onClick={() =>
                      startExamGeneration({
                        mode: 'practice',
                        tier: preset.tier,
                        subj: preset.subj,
                        focus: preset.focus,
                      })
                    }
                    className="w-full text-start p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs transition-colors"
                  >
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{preset.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{preset.focus}</p>
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Personalized Weak-Topic Practice
                </h3>
              </div>
              {knownWeakTopics.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Complete any exam first so StudyFlow identifies topics you missed and builds a personalized revision paper.
                </p>
              ) : (
                <>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Detected weak areas: {knownWeakTopics.slice(0, 4).map((w) => w.topic).join(', ')}
                  </p>
                  <button
                    type="button"
                    disabled={generating}
                    onClick={() =>
                      startExamGeneration({
                        mode: 'revision',
                        focus: knownWeakTopics.slice(0, 4).map((w) => w.topic).join(', '),
                      })
                    }
                    className="w-full h-9 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                  >
                    Launch Personalized Revision Test
                  </button>
                </>
              )}
            </section>
          </div>
        </div>
      )}

      {/* 2. EXAM HALL SIMULATION */}
      {viewMode === 'hall' && questions[currentIdx] && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                  {examTitle} · Q{currentIdx + 1} of {questions.length}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Topic: {questions[currentIdx].topic} · Difficulty: {questions[currentIdx].difficulty}
                </p>
              </div>
              <div
                className={`px-3.5 py-2 rounded-xl font-mono-tabular text-sm font-bold flex items-center gap-2 ${
                  secondsLeft < 60
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-slate-900 dark:bg-slate-800 text-white'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTimer(secondsLeft)}</span>
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
              {questions[currentIdx].question}
            </h3>

            <div className="space-y-2.5">
              {questions[currentIdx].options.map((opt, oIdx) => {
                const isSelected = answers[currentIdx] === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [currentIdx]: oIdx }))}
                    className={`w-full text-start p-4 rounded-xl border text-sm transition-colors flex items-center gap-3 ${
                      isSelected
                        ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 font-medium'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="w-6 h-6 rounded-md border border-current/30 flex items-center justify-center text-xs font-mono-tabular shrink-0">
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 h-9 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setMarked((prev) => ({ ...prev, [currentIdx]: !prev[currentIdx] }))}
                  className={`inline-flex items-center gap-1.5 px-3 h-9 rounded-lg border text-xs font-medium ${
                    marked[currentIdx]
                      ? 'bg-amber-100 border-amber-400 text-amber-900'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>{marked[currentIdx] ? 'Marked' : 'Mark Review'}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="px-5 h-9 rounded-lg bg-blue-700 dark:bg-sky-600 text-white text-xs font-semibold"
                  >
                    Save & Next
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitExam}
                    className="px-5 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Submit Final Exam
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Question Palette */}
          <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 h-fit">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Question Navigator Palette
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((_, idx) => {
                const isCur = idx === currentIdx;
                const isAns = answers[idx] !== undefined;
                const isMark = Boolean(marked[idx]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-lg font-mono-tabular text-xs font-semibold border transition-colors ${
                      isCur
                        ? 'bg-blue-700 text-white border-blue-700 ring-2 ring-blue-300'
                        : isMark
                        ? 'bg-amber-400 text-slate-950 border-amber-500'
                        : isAns
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
              <span>Answered: {Object.keys(answers).length}</span>
              <span>Unanswered: {questions.length - Object.keys(answers).length}</span>
            </div>
            <button
              type="button"
              onClick={handleSubmitExam}
              className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
            >
              Finish & Grade Exam
            </button>
          </aside>
        </div>
      )}

      {/* 3. AUTOMATIC RESULT CALCULATION & EXPLANATIONS */}
      {viewMode === 'results' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono-tabular uppercase text-blue-700 dark:text-sky-400">
                Automatic Exam Evaluation Complete
              </p>
              <h2 className="text-2xl font-display font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {examTitle}: {resultsSummary.correct}/{questions.length} ({resultsSummary.pct}%)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Correct: {resultsSummary.correct} · Wrong: {resultsSummary.wrong} · Skipped: {resultsSummary.unanswered}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {resultsSummary.pct >= 60 && (
                <button
                  type="button"
                  disabled={certIssued}
                  onClick={async () => {
                    await issueCertificate({
                      courseTitle: examTitle,
                      tierId,
                      scorePercent: resultsSummary.pct,
                    });
                    setCertIssued(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <Award className="w-4 h-4" />
                  <span>{certIssued ? 'Certificate Issued!' : 'Generate Certificate'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setViewMode('setup')}
                className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-blue-700 dark:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>New Exam</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const userAns = answers[idx];
              const isCorrect = userAns === q.correctIndex;
              return (
                <article
                  key={idx}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Q{idx + 1}. {q.question}
                    </p>
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-xs space-y-1">
                    <p className={isCorrect ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-rose-600 dark:text-rose-400 font-medium'}>
                      Your Answer: {userAns !== undefined ? q.options[userAns] : 'Not Answered'}
                    </p>
                    <p className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      Correct Answer: {q.options[q.correctIndex]}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl">
                    <strong>Explanation ({q.topic}):</strong> {q.explanation}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. PERFORMANCE COMPARISON OVER TIME & WEAK TOPIC IDENTIFICATION */}
      {viewMode === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Performance Comparison Over Time (%)
                </h2>
                <span className="text-xs text-slate-500">Latest {Math.min(8, examResults.length)} attempts</span>
              </div>

              {examResults.length === 0 ? (
                <p className="text-xs text-slate-500 py-12 text-center">
                  Take your first Mock Test to unlock accuracy comparison charts over time.
                </p>
              ) : (
                <div className="w-full overflow-x-auto">
                  {(() => {
                    const recent = examResults.slice(0, 8).reverse();
                    return (
                      <svg viewBox="0 0 560 190" className="w-full h-48">
                        {recent.map((res, idx) => {
                          const x = 28 + idx * 66;
                          const barH = Math.max(8, Math.round((res.scorePercent / 100) * 120));
                          const y = 140 - barH;
                          return (
                            <g key={res.id}>
                              <rect
                                x={x}
                                y={y}
                                width={38}
                                height={barH}
                                rx={6}
                                className={res.scorePercent >= 75 ? 'fill-emerald-600' : 'fill-blue-600'}
                              />
                              <text
                                x={x + 19}
                                y={y - 6}
                                textAnchor="middle"
                                className="fill-slate-700 dark:fill-slate-200 text-[11px] font-mono"
                              >
                                {res.scorePercent}%
                              </text>
                              <text
                                x={x + 19}
                                y={162}
                                textAnchor="middle"
                                className="fill-slate-500 text-[10px]"
                              >
                                {res.subject.slice(0, 8)}
                              </text>
                            </g>
                          );
                        })}
                      </svg>
                    );
                  })()}
                </div>
              )}
            </section>

            <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Weak Topic Identification
                </h2>
              </div>
              {knownWeakTopics.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Zero weak topics flagged yet! Any missed concepts from exams appear here automatically.
                </p>
              ) : (
                <>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {knownWeakTopics.map((wt) => (
                      <div
                        key={wt.topic}
                        className="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-rose-900 dark:text-rose-200 truncate">{wt.topic}</span>
                        <span className="font-mono-tabular text-rose-600 shrink-0">{wt.freq}x missed</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      startExamGeneration({
                        mode: 'revision',
                        focus: knownWeakTopics.slice(0, 4).map((w) => w.topic).join(', '),
                      })
                    }
                    className="w-full h-9 rounded-xl bg-blue-700 dark:bg-sky-600 text-white text-xs font-semibold"
                  >
                    Generate Weak-Topic Practice Test
                  </button>
                  {onNavigateTab && (
                    <button
                      type="button"
                      onClick={() => onNavigateTab('study-flow-ai')}
                      className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                    >
                      Ask StudyFlow AI to Revise Weak Topics
                    </button>
                  )}
                </>
              )}
            </section>
          </div>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-blue-700 dark:text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Exam History
              </h2>
            </div>
            {examResults.length === 0 ? (
              <p className="text-xs text-slate-500">No exams recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {examResults.map((er) => (
                  <div
                    key={er.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{er.examTitle}</p>
                      <p className="text-slate-500">
                        {er.subject} · {er.mode.toUpperCase()} · {Math.round(er.durationSec / 60)}m spent
                      </p>
                    </div>
                    <span className="font-mono-tabular font-bold text-blue-700 dark:text-sky-400">
                      {er.score}/{er.total} ({er.scorePercent}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

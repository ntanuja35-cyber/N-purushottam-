import { useEffect, useState } from 'react';
import {
  Check,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  Volume2,
  VolumeX,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { interpolate } from '../i18n';
import { TranslationStrings } from '../i18n/types';
import {
  Deck,
  Flashcard,
  FocusMode,
  StudySessionLog,
  StudyTask,
} from '../types/study';
import { ResilientImage } from './ResilientImage';
import { GuidingTeachersSection } from './GuidingTeachersSection';
import { getCurrentDateISO } from '../services/timeService';

interface OverviewViewProps {
  t: TranslationStrings;
  subjects: string[];
  allSubjectsLabel: string;
  todayLabel: string;
  tasks: StudyTask[];
  decks: Deck[];
  cards: Flashcard[];
  sessions: StudySessionLog[];
  weeklyGoalHours: number;
  onUpdateWeeklyGoal: (hours: number) => void;
  onToggleTask: (taskId: string) => void;
  onAddTask: (title: string, subject: string, dueLabel: string, estimatedMinutes: number) => void;
  onDeleteTask: (taskId: string) => void;
  onStartDeckReview: (deckId: string) => void;
  onNavigateFlashcards: () => void;
  focusMode: FocusMode;
  secondsLeft: number;
  totalSeconds: number;
  isRunning: boolean;
  focusSubject: string;
  focusTaskTitle: string;
  soundEnabled: boolean;
  focusDurations: Record<FocusMode, number>;
  onSelectFocusMode: (mode: FocusMode) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onCompleteSessionNow: () => void;
  onChangeFocusSubject: (subject: string) => void;
  onChangeFocusTaskTitle: (title: string) => void;
  onToggleSound: () => void;
  onAdjustDuration: (mode: FocusMode, minutes: number) => void;
}

function formatClock(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function OverviewView({
  t,
  subjects,
  allSubjectsLabel,
  todayLabel,
  tasks,
  decks,
  cards,
  sessions,
  weeklyGoalHours,
  onUpdateWeeklyGoal,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onStartDeckReview,
  onNavigateFlashcards,
  focusMode,
  secondsLeft,
  totalSeconds,
  isRunning,
  focusSubject,
  focusTaskTitle,
  soundEnabled,
  focusDurations,
  onSelectFocusMode,
  onToggleTimer,
  onResetTimer,
  onCompleteSessionNow,
  onChangeFocusSubject,
  onChangeFocusTaskTitle,
  onToggleSound,
  onAdjustDuration,
}: OverviewViewProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(subjects[0] || '');
  const [newTaskMinutes, setNewTaskMinutes] = useState(30);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(weeklyGoalHours));

  useEffect(() => {
    if (subjects.length > 0 && !subjects.includes(newTaskSubject) && newTaskSubject !== allSubjectsLabel) {
      setNewTaskSubject(subjects[0]);
    }
  }, [subjects, newTaskSubject, allSubjectsLabel]);

  const now = Date.now();
  const progressPct =
    totalSeconds > 0
      ? Math.min(100, Math.max(0, ((totalSeconds - secondsLeft) / totalSeconds) * 100))
      : 0;

  const decksWithDue = decks.map((deck) => {
    const deckCards = cards.filter((c) => c.deckId === deck.id);
    const dueCount = deckCards.filter((c) => c.nextReviewAt <= now).length;
    return { deck, totalCount: deckCards.length, dueCount };
  });

  const totalDueCards = decksWithDue.reduce((acc, item) => acc + item.dueCount, 0);

  const sevenDaysAgoISO = getCurrentDateISO(-6);
  const recentSessions = sessions.filter((s) => s.dateISO >= sevenDaysAgoISO);
  const totalMinutesWeek = recentSessions.reduce((acc, s) => acc + s.minutes, 0);
  const totalHoursWeek = (totalMinutesWeek / 60).toFixed(1);
  const goalPct = Math.min(100, Math.round((totalMinutesWeek / (weeklyGoalHours * 60)) * 100));

  const minutesBySubject = recentSessions.reduce<Record<string, number>>((acc, s) => {
    acc[s.subject] = (acc[s.subject] || 0) + s.minutes;
    return acc;
  }, {});

  const subjectBreakdown = Object.entries(minutesBySubject).sort((a, b) => b[1] - a[1]);

  const completedTasksCount = tasks.filter((tItem) => tItem.completed).length;
  const activeTasks = tasks.filter((tItem) => !tItem.completed);

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newTaskSubject || subjects[0], todayLabel, newTaskMinutes);
    setNewTaskTitle('');
  };

  const handleGoalSave = () => {
    const parsed = Number(goalDraft);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 80) {
      onUpdateWeeklyGoal(Math.round(parsed));
    }
    setEditingGoal(false);
  };

  return (
    <div className="space-y-8">
      {/* Primary Two-Zone Focal Stage */}
      <section aria-label={t.overview.deepWorkSession} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 cols: Focus Timer Studio */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between">
          <div className="relative h-36 sm:h-40 w-full overflow-hidden border-b border-slate-200 dark:border-slate-800">
            <ResilientImage
              src="/src/assets/images/study_desk_calm_1796199275001.jpg"
              alt={t.overview.deepWorkSession}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-200">
                  {t.overview.deepWorkSession} · {focusSubject}
                </p>
                <h2 className="text-xl sm:text-2xl font-display font-medium text-white text-balance">
                  {focusTaskTitle || t.overview.selectTopicPlaceholder}
                </h2>
              </div>
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
                className="p-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors shrink-0"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="tablist"
                aria-label="Timer mode"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                {(
                  [
                    { id: 'focus', label: `${t.overview.focusMode} (${focusDurations.focus}m)` },
                    { id: 'shortBreak', label: `${t.overview.shortBreakMode} (${focusDurations.shortBreak}m)` },
                    { id: 'longBreak', label: `${t.overview.longBreakMode} (${focusDurations.longBreak}m)` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    role="tab"
                    type="button"
                    aria-selected={focusMode === item.id}
                    onClick={() => onSelectFocusMode(item.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      focusMode === item.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Quick Preset Buttons (15, 25, 30, 45, 60, 90 min) */}
              <div className="flex items-center gap-1">
                {[15, 25, 30, 45, 60, 90].map((min) => {
                  const isActive = focusDurations[focusMode] === min;
                  return (
                    <button
                      key={min}
                      type="button"
                      disabled={isRunning}
                      onClick={() => onAdjustDuration(focusMode, min - focusDurations[focusMode])}
                      className={`px-2 py-1 text-[11px] font-mono-tabular rounded border transition-colors disabled:opacity-40 ${
                        isActive
                          ? 'bg-blue-700 text-white border-blue-700 dark:bg-sky-600 dark:border-sky-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                      title={`Set ${focusMode} to ${min} minutes`}
                    >
                      {min}m
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="py-2">
              <div className="flex items-baseline justify-between gap-4">
                <div
                  dir="ltr"
                  aria-live="off"
                  className="text-6xl sm:text-7xl font-mono-tabular font-medium tracking-tight text-slate-900 dark:text-slate-50"
                >
                  {formatClock(secondsLeft)}
                </div>

                <div className="flex items-center gap-1.5" dir="ltr">
                  <button
                    type="button"
                    disabled={isRunning || focusDurations[focusMode] <= 5}
                    onClick={() => onAdjustDuration(focusMode, focusDurations[focusMode] - 5)}
                    className="px-2.5 py-1.5 text-xs font-mono-tabular border border-slate-200 dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                    aria-label="Decrease duration by 5 minutes"
                  >
                    -5m
                  </button>
                  <button
                    type="button"
                    disabled={isRunning || focusDurations[focusMode] >= 90}
                    onClick={() => onAdjustDuration(focusMode, focusDurations[focusMode] + 5)}
                    className="px-2.5 py-1.5 text-xs font-mono-tabular border border-slate-200 dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                    aria-label="Increase duration by 5 minutes"
                  >
                    +5m
                  </button>
                </div>
              </div>

              <div className="mt-4 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-700 dark:bg-sky-500 transition-transform duration-300 origin-left"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {t.overview.subjectLabel}
                </span>
                <select
                  value={focusSubject}
                  onChange={(e) => onChangeFocusSubject(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-2 focus:outline-blue-600"
                >
                  {subjects.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  {t.overview.focusGoalLabel}
                </span>
                <input
                  type="text"
                  value={focusTaskTitle}
                  onChange={(e) => onChangeFocusTaskTitle(e.target.value)}
                  placeholder={t.overview.focusGoalPlaceholder}
                  className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>{t.overview.pause}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>
                        {secondsLeft < totalSeconds ? t.overview.resume : t.overview.startFocus}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onResetTimer}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.overview.reset}</span>
                </button>
              </div>

              {focusMode === 'focus' && secondsLeft < totalSeconds && (
                <button
                  type="button"
                  onClick={onCompleteSessionNow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t.overview.logElapsedTime}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right 5 cols: Today's Study Queue */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-display font-medium text-slate-900 dark:text-slate-100">
                  {t.overview.studyQueue}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {interpolate(t.overview.tasksCompletedOf, {
                    done: completedTasksCount,
                    total: tasks.length,
                  })}
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                {interpolate(t.overview.minRemaining, {
                  min: activeTasks.reduce((sum, item) => sum + item.estimatedMinutes, 0),
                })}
              </span>
            </div>

            <form onSubmit={handleTaskSubmit} className="mt-4 space-y-2.5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={t.overview.addTaskPlaceholder}
                  aria-label={t.overview.addTaskPlaceholder}
                  className="flex-1 min-w-0 h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-blue-600"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center px-3.5 h-10 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors shrink-0"
                  aria-label={t.overview.addTaskPlaceholder}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <select
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value)}
                  aria-label={t.overview.subjectLabel}
                  className="flex-1 h-8 px-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300"
                >
                  {[...subjects, allSubjectsLabel].map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
                <select
                  value={newTaskMinutes}
                  onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
                  aria-label={t.planner.minutesLabel}
                  className="w-24 h-8 px-2.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-300 font-mono-tabular"
                >
                  {[15, 25, 30, 45, 60, 90].map((m) => (
                    <option key={m} value={m}>
                      {m} {t.planner.minUnit}
                    </option>
                  ))}
                </select>
              </div>
            </form>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800 max-h-[340px] overflow-y-auto pr-1">
              {tasks.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t.overview.emptyQueue}
                  </p>
                </div>
              ) : (
                tasks.map((task) => (
                  <div
                    key={task.id}
                    className="py-3 flex items-start justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-start gap-3 text-start flex-1 min-w-0"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          task.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600 hover:border-blue-600'
                        }`}
                      >
                        {task.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-sm font-medium leading-snug ${
                            task.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                          <span>{task.subject}</span>
                          <span aria-hidden="true">·</span>
                          <span>{task.dueLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {task.estimatedMinutes} {t.planner.minUnit}
                          </span>
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => {
                            onChangeFocusTaskTitle(task.title);
                            if (subjects.includes(task.subject)) {
                              onChangeFocusSubject(task.subject);
                            }
                          }}
                          className="px-2 py-1 text-xs font-medium text-blue-700 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/50 rounded transition-colors"
                        >
                          {t.overview.focusAction}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label={task.title}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-display font-medium text-slate-900 dark:text-slate-100">
                {t.overview.spacedRepetitionDue}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {interpolate(t.overview.cardsScheduledToday, { count: totalDueCards })}
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateFlashcards}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>{t.overview.allDecks}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {decksWithDue.map(({ deck, totalCount, dueCount }) => (
              <div
                key={deck.id}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-11 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
                    <ResilientImage
                      src={deck.coverImage}
                      alt={deck.title}
                      titleFallback={deck.subject}
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {deck.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                      <span>{deck.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {interpolate(t.overview.cardsCount, { count: totalCount })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`tabular-nums font-medium ${
                          dueCount > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {dueCount > 0
                          ? interpolate(t.overview.dueCount, { count: dueCount })
                          : t.overview.upToDate}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onStartDeckReview(deck.id)}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {dueCount > 0 ? t.overview.reviewDue : t.overview.practice}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-lg font-display font-medium text-slate-900 dark:text-slate-100">
                  {t.overview.weeklyStudyLog}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.overview.rolling7Days}
                </p>
              </div>

              {editingGoal ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    max={80}
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    aria-label={t.overview.goalLabel}
                    className="w-16 h-8 px-2 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                  />
                  <button
                    type="button"
                    onClick={handleGoalSave}
                    className="px-2.5 h-8 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded"
                  >
                    {t.overview.save}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft(String(weeklyGoalHours));
                    setEditingGoal(true);
                  }}
                  className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  {interpolate(t.overview.goalLabel, { hours: weeklyGoalHours })}
                </button>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div className="text-3xl font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                {totalHoursWeek}h
                <span className="text-sm font-normal text-slate-500 dark:text-slate-400 ml-1.5">
                  {interpolate(t.overview.targetLabel, { hours: weeklyGoalHours })}
                </span>
              </div>
              <span className="text-xs font-mono-tabular font-medium text-blue-700 dark:text-sky-400">
                {goalPct}%
              </span>
            </div>

            <div className="mt-2.5 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-700 dark:bg-sky-500 transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>

            <div className="mt-5 space-y-3">
              {subjectBreakdown.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.overview.emptyWeeklyLog}
                </p>
              ) : (
                subjectBreakdown.map(([subject, mins]) => {
                  const pct =
                    totalMinutesWeek > 0 ? Math.round((mins / totalMinutesWeek) * 100) : 0;
                  return (
                    <div key={subject} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {subject}
                        </span>
                        <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                          {(mins / 60).toFixed(1)}h · {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-700 dark:bg-slate-400 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      <GuidingTeachersSection variant="full" />
    </div>
  );
}

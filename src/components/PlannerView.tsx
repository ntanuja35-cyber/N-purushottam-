import { useEffect, useState } from 'react';
import { Calendar, Minus, Plus, Trash2 } from 'lucide-react';
import { interpolate } from '../i18n';
import { TranslationStrings } from '../i18n/types';
import { ExamGoal, StudySessionLog, StudySessionModeKey } from '../types/study';
import { getCurrentDateISO } from '../services/timeService';

interface PlannerViewProps {
  t: TranslationStrings;
  exams: ExamGoal[];
  sessions: StudySessionLog[];
  subjects: string[];
  onAddExam: (exam: Omit<ExamGoal, 'id'>) => void;
  onUpdateExamTopics: (examId: string, delta: number) => void;
  onDeleteExam: (examId: string) => void;
  onLogSession: (session: Omit<StudySessionLog, 'id'>) => void;
  onDeleteSession: (sessionId: string) => void;
}

function getDaysUntil(dateISO: string): number {
  const target = new Date(dateISO + 'T00:00:00Z');
  const today = new Date(getCurrentDateISO() + 'T00:00:00Z');
  return Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
}

export function PlannerView({
  t,
  exams,
  sessions,
  subjects,
  onAddExam,
  onUpdateExamTopics,
  onDeleteExam,
  onLogSession,
  onDeleteSession,
}: PlannerViewProps) {
  const [showExamForm, setShowExamForm] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examSubject, setExamSubject] = useState(subjects[0] || '');
  const [examDate, setExamDate] = useState(() => getCurrentDateISO(14));
  const [examHours] = useState(12);
  const [examTopicsTotal, setExamTopicsTotal] = useState(8);

  const [showLogForm, setShowLogForm] = useState(false);
  const [logSubject, setLogSubject] = useState(subjects[0] || '');
  const [logActivity, setLogActivity] = useState('');
  const [logMinutes, setLogMinutes] = useState(45);
  const [logMode, setLogMode] = useState<StudySessionModeKey>('Reading & Notes');
  const [logDate, setLogDate] = useState(() => getCurrentDateISO());

  useEffect(() => {
    if (subjects.length > 0) {
      if (!subjects.includes(examSubject)) setExamSubject(subjects[0]);
      if (!subjects.includes(logSubject)) setLogSubject(subjects[0]);
    }
  }, [subjects, examSubject, logSubject]);

  const sortedExams = [...exams].sort((a, b) => a.examDate.localeCompare(b.examDate));
  const sortedSessions = [...sessions].sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  const translateMode = (mode: StudySessionModeKey): string => {
    switch (mode) {
      case 'Focus Timer':
        return t.planner.modeFocusTimer;
      case 'Flashcard Review':
        return t.planner.modeFlashcardReview;
      case 'Reading & Notes':
        return t.planner.modeReadingNotes;
      case 'Practice Problems':
        return t.planner.modePracticeProblems;
      default:
        return mode;
    }
  };

  const handleExamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) return;
    onAddExam({
      title: examTitle.trim(),
      subject: examSubject || subjects[0],
      examDate,
      targetHours: examHours,
      topicsCompleted: 0,
      topicsTotal: Math.max(1, examTopicsTotal),
    });
    setExamTitle('');
    setShowExamForm(false);
  };

  const handleSessionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logActivity.trim()) return;
    onLogSession({
      subject: logSubject || subjects[0],
      activity: logActivity.trim(),
      minutes: Math.max(5, logMinutes),
      dateISO: logDate,
      mode: logMode,
    });
    setLogActivity('');
    setShowLogForm(false);
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-display font-medium text-slate-900 dark:text-slate-100">
              {t.planner.upcomingExamsTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.planner.upcomingExamsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowExamForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{t.planner.addMilestone}</span>
          </button>
        </div>

        {showExamForm && (
          <form
            onSubmit={handleExamSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
          >
            <label className="md:col-span-4 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {t.planner.examTitleLabel}
              </span>
              <input
                type="text"
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder={t.planner.examTitlePlaceholder}
                className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                required
              />
            </label>
            <label className="md:col-span-3 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {t.planner.subjectLabel}
              </span>
              <select
                value={examSubject}
                onChange={(e) => setExamSubject(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-2 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {t.planner.dateLabel}
              </span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono-tabular"
                required
              />
            </label>
            <label className="md:col-span-1 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                {t.planner.topicsLabel}
              </span>
              <input
                type="number"
                min={1}
                max={50}
                value={examTopicsTotal}
                onChange={(e) => setExamTopicsTotal(Number(e.target.value))}
                className="w-full h-10 px-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono-tabular"
              />
            </label>
            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-10 px-4 text-sm font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                {t.planner.save}
              </button>
              <button
                type="button"
                onClick={() => setShowExamForm(false)}
                className="h-10 px-2 text-xs text-slate-500"
              >
                {t.planner.cancel}
              </button>
            </div>
          </form>
        )}

        {sortedExams.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
            <Calendar className="w-7 h-7 text-slate-400 mx-auto mb-2" />
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.planner.noExams}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {sortedExams.map((exam) => {
              const daysLeft = getDaysUntil(exam.examDate);
              const pct = Math.round((exam.topicsCompleted / exam.topicsTotal) * 100);
              const loggedSubjectMinutes = sessions
                .filter((s) => s.subject === exam.subject)
                .reduce((acc, s) => acc + s.minutes, 0);
              const loggedHours = (loggedSubjectMinutes / 60).toFixed(1);

              return (
                <article
                  key={exam.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {exam.subject} · {exam.examDate}
                      </p>
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam.id)}
                        aria-label={exam.title}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <h3 className="text-base font-display font-medium text-slate-900 dark:text-slate-100 mt-1.5">
                      {exam.title}
                    </h3>

                    <div className="mt-4 flex items-baseline justify-between">
                      <span
                        className={`text-2xl font-mono-tabular font-medium ${
                          daysLeft <= 5
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {daysLeft > 0
                          ? interpolate(t.planner.daysLeft, { d: daysLeft })
                          : daysLeft === 0
                          ? t.planner.today
                          : t.planner.passed}
                      </span>
                      <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                        {interpolate(t.planner.hoursLoggedOf, {
                          logged: loggedHours,
                          target: exam.targetHours,
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">
                        {t.planner.topicsCovered}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onUpdateExamTopics(exam.id, -1)}
                          disabled={exam.topicsCompleted <= 0}
                          aria-label="Decrease"
                          className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono-tabular font-medium text-slate-900 dark:text-slate-100 min-w-[3.5ch] text-center">
                          {exam.topicsCompleted}/{exam.topicsTotal}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateExamTopics(exam.id, 1)}
                          disabled={exam.topicsCompleted >= exam.topicsTotal}
                          aria-label="Increase"
                          className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-display font-medium text-slate-900 dark:text-slate-100">
              {t.planner.studySessionLogTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.planner.studySessionLogSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLogForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.planner.logOfflineSession}</span>
          </button>
        </div>

        {showLogForm && (
          <form
            onSubmit={handleSessionSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <label className="md:col-span-3 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.planner.subjectLabel}
              </span>
              <select
                value={logSubject}
                onChange={(e) => setLogSubject(e.target.value)}
                className="w-full h-9 px-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="md:col-span-4 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.planner.activityLabel}
              </span>
              <input
                type="text"
                value={logActivity}
                onChange={(e) => setLogActivity(e.target.value)}
                placeholder={t.planner.activityPlaceholder}
                className="w-full h-9 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                required
              />
            </label>
            <label className="md:col-span-2 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.planner.methodLabel}
              </span>
              <select
                value={logMode}
                onChange={(e) => setLogMode(e.target.value as StudySessionModeKey)}
                className="w-full h-9 px-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="Reading & Notes">{t.planner.modeReadingNotes}</option>
                <option value="Practice Problems">{t.planner.modePracticeProblems}</option>
                <option value="Flashcard Review">{t.planner.modeFlashcardReview}</option>
                <option value="Focus Timer">{t.planner.modeFocusTimer}</option>
              </select>
            </label>
            <label className="md:col-span-1 block">
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                {t.planner.minutesLabel}
              </span>
              <input
                type="number"
                min={5}
                max={360}
                value={logMinutes}
                onChange={(e) => setLogMinutes(Number(e.target.value))}
                className="w-full h-9 px-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono-tabular"
              />
            </label>
            <div className="md:col-span-2 flex items-center gap-2">
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                aria-label={t.planner.dateLabel}
                className="sr-only"
              />
              <button
                type="submit"
                className="flex-1 h-9 px-3 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
              >
                {t.planner.addLog}
              </button>
              <button
                type="button"
                onClick={() => setShowLogForm(false)}
                className="h-9 px-2 text-xs text-slate-500"
              >
                {t.planner.cancel}
              </button>
            </div>
          </form>
        )}

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40">
                  <th className="py-3 px-4 text-start">{t.planner.colDate}</th>
                  <th className="py-3 px-4 text-start">{t.planner.colSubject}</th>
                  <th className="py-3 px-4 text-start">{t.planner.colActivity}</th>
                  <th className="py-3 px-4 text-start">{t.planner.colMethod}</th>
                  <th className="py-3 px-4 text-end">{t.planner.colDuration}</th>
                  <th className="py-3 px-4 text-end">{t.planner.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {sortedSessions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-8 px-4 text-center text-slate-500 dark:text-slate-400"
                    >
                      {t.planner.noSessions}
                    </td>
                  </tr>
                ) : (
                  sortedSessions.map((session) => (
                    <tr
                      key={session.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {session.dateISO}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {session.subject}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {session.activity}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {translateMode(session.mode)}
                      </td>
                      <td className="py-3 px-4 text-end font-mono-tabular text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {session.minutes} {t.planner.minUnit}
                      </td>
                      <td className="py-3 px-4 text-end">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(session.id)}
                          aria-label={session.activity}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

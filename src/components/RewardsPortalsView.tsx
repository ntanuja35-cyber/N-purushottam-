import { FormEvent, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Flame,
  GraduationCap,
  Megaphone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { PublicStudyProfile, useFirebase } from '../contexts/FirebaseContext';
import { getCurrentDateISO } from '../services/timeService';

const ALL_BADGES = [
  { id: 'First 100 Pts', title: 'Rising Scholar', req: 'Earn 100+ points across quizzes & focus timers' },
  { id: 'XP Master 500+', title: 'XP Champion', req: 'Reach 500+ total XP' },
  { id: '3-Day Streak', title: 'Consistent Learner', req: 'Check in for 3+ consecutive days' },
  { id: '7-Day Streak', title: 'Unstoppable Streak', req: 'Maintain a 7-day daily study streak' },
  { id: 'Exam Explorer', title: 'Exam Ready', req: 'Complete at least 1 Mock or Chapter Exam' },
  { id: '85%+ Exam Topper', title: 'Academic Distinction', req: 'Score 85%+ on an Exam System test' },
];

export function RewardsPortalsView() {
  const {
    user,
    activeStudyId,
    activeDisplayName,
    activeXp,
    activeLevel,
    activeStreakDays,
    activeBadges,
    lastDailyClaimDate,
    claimDailyStreak,
    leaderboard,
    certificates,
    portfolioItems,
    addPortfolioItem,
    deletePortfolioItem,
    schoolClasses,
    createSchoolClass,
    addClassAnnouncement,
    addClassAssignment,
    lookupProfileByStudyId,
  } = useFirebase();

  const [subTab, setSubTab] = useState<'rewards' | 'parent' | 'teacher'>('rewards');

  // Daily streak claim feedback
  const [streakBanner, setStreakBanner] = useState<string | null>(null);

  // Portfolio form
  const [portTitle, setPortTitle] = useState('');
  const [portCategory, setPortCategory] = useState<'project' | 'certificate' | 'award' | 'research' | 'coding'>('project');
  const [portDate, setPortDate] = useState(() => getCurrentDateISO());
  const [portUrl, setPortUrl] = useState('');
  const [portDesc, setPortDesc] = useState('');

  // Parent lookup state
  const [parentLookupId, setParentLookupId] = useState(activeStudyId);
  const [parentLookupResult, setParentLookupResult] = useState<PublicStudyProfile | null>(null);
  const [parentLookupErr, setParentLookupErr] = useState<string | null>(null);
  const [parentBusy, setParentBusy] = useState(false);

  // Teacher & School Portal state
  const [className, setClassName] = useState('');
  const [classSubject, setClassSubject] = useState('Mathematics');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDue, setAsgDue] = useState(() => getCurrentDateISO());
  const [asgMarks, setAsgMarks] = useState(50);
  const [studentJoinCode, setStudentJoinCode] = useState('');
  const [teacherErr, setTeacherErr] = useState<string | null>(null);

  const todayIso = getCurrentDateISO();
  const claimedToday = lastDailyClaimDate === todayIso;
  const xpInCurrentLevel = activeXp % 200;
  const xpPct = Math.round((xpInCurrentLevel / 200) * 100);

  const activeClass =
    schoolClasses.find((c) => c.id === selectedClassId) ||
    schoolClasses.find((c) => c.teacherUid === user?.uid) ||
    schoolClasses[0];

  const joinedByCodeClass = studentJoinCode.trim()
    ? schoolClasses.find((c) => c.joinCode.toUpperCase() === studentJoinCode.trim().toUpperCase())
    : null;

  const handleClaimStreak = async () => {
    const res = await claimDailyStreak();
    if (res.claimed) {
      setStreakBanner(`Daily streak checked in! ${res.streakDays}-day streak (+${res.bonusXp} XP earned).`);
    } else {
      setStreakBanner('Today’s daily streak bonus has already been claimed. Come back tomorrow!');
    }
  };

  const handleAddPortfolio = async (e: FormEvent) => {
    e.preventDefault();
    if (!portTitle.trim() || !portDesc.trim()) return;
    await addPortfolioItem({
      title: portTitle.trim(),
      category: portCategory,
      description: portDesc.trim(),
      projectUrl: portUrl.trim() || undefined,
      completedDate: portDate,
    });
    setPortTitle('');
    setPortDesc('');
    setPortUrl('');
  };

  const handleParentLookup = async (e: FormEvent) => {
    e.preventDefault();
    setParentBusy(true);
    setParentLookupErr(null);
    try {
      const profile = await lookupProfileByStudyId(parentLookupId);
      if (!profile) {
        setParentLookupResult(null);
        setParentLookupErr(`No student found with Study ID "${parentLookupId}".`);
      } else {
        setParentLookupResult(profile);
      }
    } catch (err) {
      setParentLookupErr(err instanceof Error ? err.message : 'Unable to look up student.');
    } finally {
      setParentBusy(false);
    }
  };

  const handleCreateClass = async (e: FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    setTeacherErr(null);
    try {
      const code = await createSchoolClass({ className: className.trim(), subject: classSubject.trim() || 'General' });
      setClassName('');
      if (code) setStudentJoinCode(code);
    } catch (err) {
      setTeacherErr(err instanceof Error ? err.message : 'Sign in with Google to create a school class.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Rewards and Portals Sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {(
            [
              { id: 'rewards', label: 'Rewards, Badges & Portfolio', Icon: Trophy },
              { id: 'parent', label: 'Parent Progress Dashboard', Icon: UserCheck },
              { id: 'teacher', label: 'Teacher & School Portal', Icon: GraduationCap },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
          {activeDisplayName} · {activeStudyId}
        </span>
      </div>

      {/* TAB 1: REWARDS, BADGES & STUDENT PORTFOLIO */}
      {subTab === 'rewards' && (
        <div className="space-y-6">
          {/* XP Level Ring + Daily Streak Claim */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex items-center gap-5">
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 100 100" className="w-24 h-24 -rotate-90">
                  <circle cx="50" cy="50" r="42" strokeWidth="8" className="stroke-slate-200 dark:stroke-slate-800" fill="none" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={264}
                    strokeDashoffset={264 - (264 * xpPct) / 100}
                    className="stroke-blue-700 dark:stroke-sky-500"
                    fill="none"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] uppercase text-slate-500">Level</span>
                  <span className="text-xl font-mono-tabular font-bold">{activeLevel}</span>
                </div>
              </div>

              <div className="space-y-2 flex-1 min-w-0">
                <p className="text-xs font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                  {activeXp} Total XP · {200 - xpInCurrentLevel} XP to Level {activeLevel + 1}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <Flame className="w-4 h-4 text-amber-500" />
                  <span>{activeStreakDays}-Day Learning Streak</span>
                </div>
                <button
                  type="button"
                  onClick={handleClaimStreak}
                  disabled={claimedToday}
                  className="px-4 h-9 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{claimedToday ? 'Daily Bonus Claimed' : 'Claim Daily Streak XP'}</span>
                </button>
                {streakBanner && <p className="text-[11px] text-emerald-600 dark:text-emerald-400">{streakBanner}</p>}
              </div>
            </section>

            {/* Achievement Badges */}
            <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Achievement Badges ({activeBadges.length}/{ALL_BADGES.length} Unlocked)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {ALL_BADGES.map((b) => {
                  const unlocked = activeBadges.includes(b.id);
                  return (
                    <div
                      key={b.id}
                      className={`p-3 rounded-xl border text-xs ${
                        unlocked
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{b.title}</span>
                        {unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{b.req}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Monthly Student Awards Leaderboard & Earned Certificates */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Monthly Student Awards Leaderboard
                </h2>
              </div>
              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Sign in with Google to appear on the national student leaderboard.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {leaderboard.slice(0, 10).map((row, idx) => (
                    <div
                      key={row.uid}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        #{idx + 1} · {row.displayName} ({row.studyId})
                      </span>
                      <span className="font-mono-tabular font-semibold text-blue-700 dark:text-sky-400 shrink-0">
                        {row.points} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Earned Academic Certificates ({certificates.length})
                </h2>
              </div>
              {certificates.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Score 60%+ in Exam System or complete syllabus levels to earn verified certificates.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/60 text-xs"
                    >
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{cert.courseTitle}</p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        {cert.recipientName} · {cert.scorePercent}% · {cert.issuedAtLabel}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Student Portfolio Builder CRUD */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddPortfolio}
              className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
            >
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Add to Student Portfolio
                </h2>
              </div>
              <input
                type="text"
                required
                value={portTitle}
                onChange={(e) => setPortTitle(e.target.value)}
                placeholder="Project / Science Fair / Olympiad Title"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={portCategory}
                  onChange={(e) =>
                    setPortCategory(
                      e.target.value as 'project' | 'certificate' | 'award' | 'research' | 'coding'
                    )
                  }
                  className="h-9 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="project">Science Project</option>
                  <option value="coding">Coding App</option>
                  <option value="research">Research Paper</option>
                  <option value="award">Olympiad / Award</option>
                  <option value="certificate">External Cert</option>
                </select>
                <input
                  type="date"
                  value={portDate}
                  onChange={(e) => setPortDate(e.target.value)}
                  className="h-9 px-2 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
              <input
                type="url"
                value={portUrl}
                onChange={(e) => setPortUrl(e.target.value)}
                placeholder="GitHub / Demo / Drive Link (optional)"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <textarea
                rows={3}
                required
                value={portDesc}
                onChange={(e) => setPortDesc(e.target.value)}
                placeholder="Key outcomes, tools used, and your role..."
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Portfolio Item</span>
              </button>
            </form>

            <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                My Academic Portfolio ({portfolioItems.length})
              </h2>
              {portfolioItems.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  No portfolio items yet. Document your science projects, coding builds, and awards!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {portfolioItems.map((item) => (
                    <article
                      key={item.id}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] uppercase font-mono-tabular text-blue-700 dark:text-sky-400">
                            {item.category} · {item.completedDate}
                          </p>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                            {item.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => deletePortfolioItem(item.id)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                      {item.projectUrl && (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-700 dark:text-sky-400 hover:underline inline-block"
                        >
                          Open Project Link
                        </a>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 2: PARENT PROGRESS DASHBOARD */}
      {subTab === 'parent' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="max-w-xl space-y-2">
            <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Parent Progress Lookup Portal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter a student’s public StudyFlow ID (e.g., {activeStudyId}) to inspect study points, streak consistency, quizzes completed, and recent exam performance.
            </p>
          </div>

          <form onSubmit={handleParentLookup} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={parentLookupId}
              onChange={(e) => setParentLookupId(e.target.value.toUpperCase())}
              placeholder="SF-XXXXXX"
              className="w-52 h-10 px-3 text-xs font-mono-tabular rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={parentBusy}
              className="px-4 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>{parentBusy ? 'Searching...' : 'View Student Report'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                setParentLookupId(activeStudyId);
                const own = await lookupProfileByStudyId(activeStudyId);
                if (own) setParentLookupResult(own);
              }}
              className="px-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium whitespace-nowrap shrink-0"
            >
              Load My Student Stats
            </button>
          </form>

          {parentLookupErr && <p className="text-xs text-red-600">{parentLookupErr}</p>}

          {parentLookupResult && (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-700">
                <div>
                  <p className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400">
                    {parentLookupResult.studyId}
                  </p>
                  <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                    {parentLookupResult.displayName}
                  </h3>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                  Level {parentLookupResult.level || Math.floor((parentLookupResult.points || 0) / 200) + 1}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-slate-500">Total Points / XP</p>
                  <p className="text-xl font-mono-tabular font-bold mt-1">{parentLookupResult.points}</p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-slate-500">Study Streak</p>
                  <p className="text-xl font-mono-tabular font-bold mt-1">{parentLookupResult.streakDays || 0} days</p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-slate-500">Quizzes & Exams</p>
                  <p className="text-xl font-mono-tabular font-bold mt-1">{parentLookupResult.quizzesPlayed}</p>
                </div>
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-slate-500">Latest Exam</p>
                  <p className="text-sm font-semibold mt-1">
                    {parentLookupResult.lastExamSubject
                      ? `${parentLookupResult.lastExamSubject} (${parentLookupResult.lastExamPercent ?? 0}%)`
                      : `${parentLookupResult.coursesCompleted} Certs`}
                  </p>
                </div>
              </div>

              {parentLookupResult.weakTopics && parentLookupResult.weakTopics.length > 0 && (
                <div className="text-xs">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    Focus Areas Identified for Revision:
                  </p>
                  <p className="text-rose-600 dark:text-rose-400 mt-1">
                    {parentLookupResult.weakTopics.join(' · ')}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TEACHER & SCHOOL PORTAL */}
      {subTab === 'teacher' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Class + Join Code Lookup */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleCreateClass}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Teacher Portal · Create Classroom
                </h2>
              </div>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Class Name (e.g., Grade 10 MPC Section A)"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              <input
                type="text"
                required
                value={classSubject}
                onChange={(e) => setClassSubject(e.target.value)}
                placeholder="Subject (e.g., Physics / Mathematics)"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              {teacherErr && <p className="text-xs text-red-600">{teacherErr}</p>}
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create Class & Generate Join Code</span>
              </button>
            </form>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Student Join Code Lookup
              </h3>
              <input
                type="text"
                value={studentJoinCode}
                onChange={(e) => setStudentJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter Class Join Code (e.g., CLS7X9K2)"
                className="w-full h-9 px-3 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              />
              {joinedByCodeClass && (
                <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-300">
                    {joinedByCodeClass.className} · {joinedByCodeClass.subject}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    Teacher: {joinedByCodeClass.teacherName} · {joinedByCodeClass.assignments.length} assignments
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Class Board: Announcements & Assignments */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            {schoolClasses.length === 0 ? (
              <p className="text-xs text-slate-500 py-10 text-center">
                No school classes created yet. Sign in and create a class on the left to post announcements and assignments.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <select
                    value={activeClass?.id || ''}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="h-9 px-3 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    {schoolClasses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.className} ({c.joinCode})
                      </option>
                    ))}
                  </select>
                  {activeClass && (
                    <span className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                      Join Code: {activeClass.joinCode} · {activeClass.teacherName}
                    </span>
                  )}
                </div>

                {activeClass && activeClass.teacherUid === user?.uid && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!annTitle.trim() || !annBody.trim()) return;
                        await addClassAnnouncement(activeClass.id, annTitle, annBody);
                        setAnnTitle('');
                        setAnnBody('');
                      }}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <p className="text-xs font-semibold flex items-center gap-1.5">
                        <Megaphone className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                        <span>Post Class Announcement</span>
                      </p>
                      <input
                        type="text"
                        required
                        value={annTitle}
                        onChange={(e) => setAnnTitle(e.target.value)}
                        placeholder="Announcement title"
                        className="w-full h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <textarea
                        rows={2}
                        required
                        value={annBody}
                        onChange={(e) => setAnnBody(e.target.value)}
                        placeholder="Instructions for students..."
                        className="w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="submit"
                        className="w-full h-8 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                      >
                        Post Notice
                      </button>
                    </form>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!asgTitle.trim()) return;
                        await addClassAssignment(activeClass.id, {
                          title: asgTitle,
                          subject: activeClass.subject,
                          dueDate: asgDue,
                          maxMarks: asgMarks,
                        });
                        setAsgTitle('');
                      }}
                      className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2"
                    >
                      <p className="text-xs font-semibold">Publish Class Assignment</p>
                      <input
                        type="text"
                        required
                        value={asgTitle}
                        onChange={(e) => setAsgTitle(e.target.value)}
                        placeholder="Assignment title"
                        className="w-full h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={asgDue}
                          onChange={(e) => setAsgDue(e.target.value)}
                          className="h-8 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                        <input
                          type="number"
                          min={5}
                          max={500}
                          value={asgMarks}
                          onChange={(e) => setAsgMarks(Number(e.target.value))}
                          className="h-8 px-2 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full h-8 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                      >
                        Publish Assignment
                      </button>
                    </form>
                  </div>
                )}

                {activeClass && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        Announcements ({activeClass.announcements.length})
                      </h4>
                      {activeClass.announcements.map((a) => (
                        <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                          <p className="font-semibold">{a.title}</p>
                          <p className="text-slate-600 dark:text-slate-300 mt-1">{a.body}</p>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-semibold text-slate-800 dark:text-slate-200">
                        Assignments ({activeClass.assignments.length})
                      </h4>
                      {activeClass.assignments.map((asg) => (
                        <div key={asg.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                          <p className="font-semibold">{asg.title}</p>
                          <p className="text-slate-500 mt-1 font-mono-tabular">
                            Due {asg.dueDate} · Max {asg.maxMarks} marks
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

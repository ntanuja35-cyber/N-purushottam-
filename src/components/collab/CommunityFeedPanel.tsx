import { FormEvent, useState } from 'react';
import {
  Award,
  Flame,
  MessageSquare,
  Plus,
  Send,
  ThumbsUp,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { useFirebase } from '../../contexts/FirebaseContext';
import { formatTimeAgo } from './types';

interface CommunityFeedPanelProps {
  subjects: string[];
  onStartDm: (uid: string) => void;
}

const WEEKLY_CHALLENGES = [
  {
    id: 'ch_streak',
    title: '7-Day Consistent Study Streak',
    reward: '+75 XP',
    desc: 'Log in and complete a Focus Timer or Exam daily for 7 consecutive days.',
  },
  {
    id: 'ch_mock',
    title: 'Weekend Competitive Mock Sprint',
    reward: '+120 XP',
    desc: 'Score 80%+ in any NCERT, NEET, or EAMCET Mock Test in Exam Hall Mode.',
  },
  {
    id: 'ch_doubt',
    title: 'Peer Doubt Solver',
    reward: '+60 XP',
    desc: 'Help classmates in Doubt Forum or share a structured revision summary.',
  },
];

export function CommunityFeedPanel({ subjects, onStartDm }: CommunityFeedPanelProps) {
  const {
    user,
    innovationPosts,
    createInnovationPost,
    toggleUpvoteInnovationPost,
    leaderboard,
    activeLevel,
    activeXp,
    activeStreakDays,
    activeBadges,
    examResults,
  } = useFirebase();

  const [category, setCategory] = useState<'community' | 'achievement' | 'challenge' | 'invention'>('community');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [subject, setSubject] = useState(subjects[0] || 'Science');
  const [filterCat, setFilterCat] = useState<string>('all');
  const [partnerFilter, setPartnerFilter] = useState<string>('');
  const [posting, setPosting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    setPosting(true);
    setErrorMsg(null);
    try {
      await createInnovationPost({
        category,
        title: title.trim(),
        summary: summary.trim(),
        subject,
      });
      setTitle('');
      setSummary('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to post right now.');
    } finally {
      setPosting(false);
    }
  };

  const handleShareMyAchievement = async () => {
    setPosting(true);
    setErrorMsg(null);
    try {
      const topExam = examResults[0];
      const badgeStr = activeBadges.length > 0 ? activeBadges.join(', ') : 'Active Scholar';
      const summaryText = topExam
        ? `Reached Level ${activeLevel} (${activeXp} XP, ${activeStreakDays}-day streak) and scored ${topExam.scorePercent}% on ${topExam.examTitle}. Badges: ${badgeStr}.`
        : `Reached Level ${activeLevel} with ${activeXp} XP and a ${activeStreakDays}-day study streak! Badges unlocked: ${badgeStr}.`;
      await createInnovationPost({
        category: 'achievement',
        title: `Milestone: Level ${activeLevel} Scholar (${activeXp} XP)`,
        summary: summaryText,
        subject: topExam?.subject || subjects[0] || 'All Subjects',
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to share achievement.');
    } finally {
      setPosting(false);
    }
  };

  const filteredPosts = innovationPosts.filter((p) =>
    filterCat === 'all' ? true : p.category === filterCat
  );

  const studyPartners = leaderboard
    .filter((p) => p.uid !== user?.uid)
    .filter((p) => {
      if (!partnerFilter.trim()) return true;
      const q = partnerFilter.trim().toLowerCase();
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.studyId.toLowerCase().includes(q) ||
        (p.subjects || []).some((s) => s.toLowerCase().includes(q)) ||
        (p.classLevel || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 8);

  return (
    <div className="space-y-6">
      {/* Weekly Group Study Challenges & Share Achievement Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Group Study Challenges
              </h2>
            </div>
            <button
              type="button"
              disabled={posting}
              onClick={handleShareMyAchievement}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Award className="w-3.5 h-3.5" />
              <span>Share My Achievement</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {WEEKLY_CHALLENGES.map((ch) => (
              <div
                key={ch.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="text-xs font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                    {ch.reward}
                  </span>
                </div>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {ch.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {ch.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Find Study Partners */}
        <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-blue-700 dark:text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Find Study Partners
            </h2>
          </div>
          <input
            type="text"
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            placeholder="Filter by name, class, or subject..."
            className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {studyPartners.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No matching classmates found yet.
              </p>
            ) : (
              studyPartners.map((partner) => (
                <div
                  key={partner.uid}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {partner.displayName}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {partner.studyId} · {partner.points} pts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartDm(partner.uid)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-700 dark:bg-sky-600 text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>Connect</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Create Post + Live Student Community Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handlePublish}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
        >
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-700 dark:text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Post to Student Community Feed
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-xs text-slate-500 mb-1">Post Type</span>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value as 'community' | 'achievement' | 'challenge' | 'invention'
                  )
                }
                className="w-full h-9 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                <option value="community">Study Update</option>
                <option value="achievement">Achievement</option>
                <option value="challenge">Challenge</option>
                <option value="invention">STEM Idea</option>
              </select>
            </label>
            <label className="block">
              <span className="block text-xs text-slate-500 mb-1">Subject</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full h-9 px-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
                <option value="All Subjects">All Subjects</option>
              </select>
            </label>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline (e.g., Looking for NEET Biology quiz partner)"
            className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />

          <textarea
            rows={4}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Share tips, challenge goals, or study wins with classmates..."
            className="w-full p-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
          />

          {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={posting}
            className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {posting ? <Plus className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Publish Post (+20 XP)</span>
          </button>
        </form>

        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Live Community Feed ({filteredPosts.length})
            </h2>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['all', 'community', 'achievement', 'challenge', 'invention'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilterCat(f)}
                  className={`px-2.5 py-1 text-xs rounded-md capitalize ${
                    filterCat === f
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-medium shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              No community posts yet. Share an achievement or start a study challenge!
            </p>
          ) : (
            <div className="space-y-3">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {post.authorName}
                      </span>{' '}
                      · {post.authorStudyId} · <span className="capitalize">{post.category}</span> ·{' '}
                      {post.subject} · {formatTimeAgo(post.createdAtMs)}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleUpvoteInnovationPost(post.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:border-blue-500 whitespace-nowrap shrink-0"
                    >
                      <ThumbsUp className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                      <span className="font-mono-tabular">{post.upvotesCount}</span>
                    </button>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {post.title}
                  </h3>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {post.summary}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

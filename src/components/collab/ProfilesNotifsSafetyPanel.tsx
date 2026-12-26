import { useMemo, useRef, useState } from 'react';
import {
  Award,
  Bell,
  Check,
  CheckCheck,
  Flag,
  Lock,
  MessageSquare,
  Save,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { PublicStudyProfile, useFirebase } from '../../contexts/FirebaseContext';
import { CollabSectionId, formatTimeAgo, isSafeHttpOrUploadUrl } from './types';

export function StudentProfilesPanel({
  onStartDm,
  onWsNotify,
}: {
  onStartDm: (peerUid: string) => void;
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}) {
  const {
    user,
    publicProfile,
    activeDisplayName,
    activeStudyId,
    leaderboard,
    myGroups,
    blockedUsers,
    updateStudentProfile,
    uploadCollabFile,
    sendNotification,
    blockUser,
    submitSafetyReport,
  } = useFirebase();

  const [displayName, setDisplayName] = useState(
    publicProfile?.displayName || activeDisplayName
  );
  const [photoUrl, setPhotoUrl] = useState(publicProfile?.photoUrl || '');
  const [classLevel, setClassLevel] = useState(publicProfile?.classLevel || '');
  const [subjectsText, setSubjectsText] = useState(
    (publicProfile?.subjects || []).join(', ')
  );
  const [interestsText, setInterestsText] = useState(
    (publicProfile?.interests || []).join(', ')
  );
  const [bio, setBio] = useState(publicProfile?.bio || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [inviteGroupByUid, setInviteGroupByUid] = useState<Record<string, string>>({});

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const blockedSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUid)),
    [blockedUsers]
  );

  const earnedBadges = useMemo(() => {
    const pts = publicProfile?.points || 0;
    const shared = publicProfile?.resourcesShared || 0;
    const solved = publicProfile?.doubtsSolved || 0;
    const mins = publicProfile?.studyMinutes || 0;
    const badges: Array<{ title: string; detail: string }> = [];
    if (pts >= 100) badges.push({ title: 'Active Scholar', detail: '100+ points' });
    if (shared >= 1) badges.push({ title: 'Note Sharer', detail: `${shared} resources shared` });
    if (solved >= 1) badges.push({ title: 'Doubt Solver', detail: `${solved} forum answers` });
    if (mins >= 30) badges.push({ title: 'Focused Learner', detail: `${mins} study mins` });
    if (badges.length === 0) {
      badges.push({ title: 'StudyFlow Starter', detail: 'Earn points by sharing notes & solving doubts' });
    }
    return badges;
  }, [publicProfile]);

  const peers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leaderboard.filter((p) => {
      if (p.uid === user?.uid || blockedSet.has(p.uid)) return false;
      if (!q) return true;
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.studyId.toLowerCase().includes(q) ||
        (p.classLevel || '').toLowerCase().includes(q) ||
        (p.subjects || []).some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [leaderboard, user?.uid, blockedSet, searchTerm]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSaving(true);
    try {
      await updateStudentProfile({
        displayName,
        photoUrl,
        classLevel,
        subjects: subjectsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        interests: interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        bio,
      });
      setStatusMsg('Student profile updated and visible to classmates.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
          Student Profiles & Directory
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Customize your class, subjects, and study interests, view contribution badges, and connect with classmates.
        </p>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Own Student Profile Editor */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-3.5">
            {photoUrl && isSafeHttpOrUploadUrl(photoUrl) ? (
              <img
                src={photoUrl}
                alt={activeDisplayName}
                className="w-14 h-14 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-blue-700 dark:bg-sky-600 text-white font-display font-semibold text-xl flex items-center justify-center">
                {activeDisplayName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeDisplayName}
              </p>
              <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                {activeStudyId} · {publicProfile?.points || 0} pts
              </p>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (!f) return;
                  setUploadingAvatar(true);
                  try {
                    const res = await uploadCollabFile(f);
                    setPhotoUrl(res.url);
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Photo upload failed.');
                  } finally {
                    setUploadingAvatar(false);
                  }
                }}
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-sky-400 hover:underline"
              >
                <Upload className="w-3 h-3" />
                <span>{uploadingAvatar ? 'Uploading...' : 'Change Profile Photo'}</span>
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Display Name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Class / Exam Track
              </label>
              <input
                type="text"
                maxLength={60}
                value={classLevel}
                onChange={(e) => setClassLevel(e.target.value)}
                placeholder="Class 10 SSC / Inter / B.Tech"
                className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Subjects (comma-separated)
            </label>
            <input
              type="text"
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              placeholder="Mathematics, Physics, Telugu, Biology"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Study Interests (comma-separated)
            </label>
            <input
              type="text"
              value={interestsText}
              onChange={(e) => setInterestsText(e.target.value)}
              placeholder="Problem Solving, Coding, Quiz Battles"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Short Study Bio
            </label>
            <textarea
              rows={2}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Preparing for board exams & looking for daily Pomodoro partners..."
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Student Profile'}</span>
          </button>

          {/* Contribution Achievements */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>Achievements & Contributions</span>
            </h3>
            <div className="space-y-1.5">
              {earnedBadges.map((b) => (
                <div
                  key={b.title}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                    <span>{b.title}</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {b.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </form>

        {/* Classmate Directory */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Classmate Directory · {peers.length}
            </h3>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by name, Study ID, class or subject..."
              className="w-64 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
            />
          </div>

          {peers.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
              No other students match this filter yet.
            </div>
          ) : (
            <div className="space-y-3">
              {peers.map((peer: PublicStudyProfile) => (
                <div
                  key={peer.uid}
                  className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {peer.photoUrl && isSafeHttpOrUploadUrl(peer.photoUrl) ? (
                        <img
                          src={peer.photoUrl}
                          alt={peer.displayName}
                          className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-slate-800 dark:bg-slate-700 text-white font-semibold flex items-center justify-center shrink-0">
                          {peer.displayName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {peer.displayName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {peer.studyId} · {peer.classLevel || 'Scholar'} · {peer.points} pts
                          {peer.resourcesShared ? ` · ${peer.resourcesShared} shared` : ''}
                          {peer.doubtsSolved ? ` · ${peer.doubtsSolved} solved` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onStartDm(peer.uid)}
                        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Message</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await submitSafetyReport({
                            targetType: 'user',
                            targetId: peer.uid,
                            targetUid: peer.uid,
                            reason: 'User directory safety report',
                          });
                          setStatusMsg(`Reported ${peer.displayName} for review.`);
                        }}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-600"
                        title="Report"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await blockUser(peer.uid, peer.displayName, 'Blocked from directory');
                          setStatusMsg(`Blocked ${peer.displayName}.`);
                        }}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600"
                        title="Block user"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {(peer.bio || (peer.subjects && peer.subjects.length > 0)) && (
                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                      {peer.bio && <p>{peer.bio}</p>}
                      {peer.subjects && peer.subjects.length > 0 && (
                        <p className="text-slate-500 dark:text-slate-400">
                          Subjects: {peer.subjects.join(' · ')}
                          {peer.interests && peer.interests.length > 0
                            ? ` | Interests: ${peer.interests.join(' · ')}`
                            : ''}
                        </p>
                      )}
                    </div>
                  )}

                  {myGroups.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <select
                        value={inviteGroupByUid[peer.uid] || myGroups[0].id}
                        onChange={(e) =>
                          setInviteGroupByUid((prev) => ({ ...prev, [peer.uid]: e.target.value }))
                        }
                        className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                      >
                        {myGroups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={async () => {
                          const grpId = inviteGroupByUid[peer.uid] || myGroups[0].id;
                          const grp = myGroups.find((g) => g.id === grpId);
                          if (!grp) return;
                          await sendNotification({
                            toUid: peer.uid,
                            type: 'group_invite',
                            title: `Invitation to ${grp.name}`,
                            body: `${activeDisplayName} invited you to join ${grp.name} (${grp.subject}).`,
                            targetId: grp.id,
                            inviteCode: grp.inviteCode,
                            linkTab: 'groups',
                          });
                          onWsNotify({
                            toUid: peer.uid,
                            title: `Group Invite: ${grp.name}`,
                            body: `${activeDisplayName} invited you to join.`,
                            notifType: 'group_invite',
                          });
                          setStatusMsg(`Sent group invite to ${peer.displayName}.`);
                        }}
                        className="inline-flex items-center gap-1 px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Invite to Group</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationsPanel({
  onNavigateSection,
  onSelectGroup,
}: {
  onNavigateSection: (sec: CollabSectionId) => void;
  onSelectGroup: (groupId: string) => void;
}) {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    joinStudyGroup,
  } = useFirebase();

  const [filterUnread, setFilterUnread] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const items = useMemo(
    () => (filterUnread ? notifications.filter((n) => !n.read) : notifications),
    [notifications, filterUnread]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Notifications · {unreadNotificationsCount} unread
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time alerts for new messages, group invitations, project tasks, comments & study reminders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterUnread((v) => !v)}
            className={`px-3 h-9 rounded-xl border text-xs font-semibold ${
              filterUnread
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
            }`}
          >
            {filterUnread ? 'Showing Unread' : 'Unread Only'}
          </button>

          <button
            type="button"
            disabled={unreadNotificationsCount === 0}
            onClick={() => markAllNotificationsRead()}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-40"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {items.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <Bell className="w-7 h-7 mx-auto text-slate-400" />
          <p className="text-xs text-slate-500">
            {filterUnread ? 'You have caught up on all unread alerts.' : 'No notifications yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border flex flex-wrap items-start justify-between gap-3 ${
                n.read
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 opacity-85'
                  : 'bg-blue-50/60 dark:bg-sky-950/25 border-blue-300 dark:border-sky-700'
              }`}
            >
              <div className="space-y-1 min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {n.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{n.body}</p>
                <p className="text-[11px] text-slate-400">
                  From {n.fromName} · {n.type.replace('_', ' ')} ·{' '}
                  {formatTimeAgo(n.createdAtMs)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {n.type === 'group_invite' && n.targetId && (
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await joinStudyGroup(n.targetId!, n.inviteCode);
                        await markNotificationRead(n.id);
                        onSelectGroup(n.targetId!);
                        onNavigateSection('groups');
                        setStatusMsg('Joined study group from invitation!');
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'Unable to join invited group.'
                        );
                      }
                    }}
                    className="px-3 h-8 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                  >
                    Accept & Join
                  </button>
                )}

                {n.linkTab && n.type !== 'group_invite' && (
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      if (n.targetId && (n.linkTab === 'rooms' || n.linkTab === 'projects')) {
                        onSelectGroup(n.targetId);
                      }
                      onNavigateSection(n.linkTab as CollabSectionId);
                    }}
                    className="px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    Open
                  </button>
                )}

                {!n.read && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Read</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SafetyPrivacyPanel() {
  const { blockedUsers, unblockUser, submitSafetyReport } = useFirebase();

  const [targetType, setTargetType] = useState<
    'user' | 'group' | 'message' | 'resource' | 'question'
  >('user');
  const [targetId, setTargetId] = useState('');
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await submitSafetyReport({
        targetType,
        targetId: targetId.trim() || 'general_concern',
        reason,
        details,
      });
      setTargetId('');
      setReason('');
      setDetails('');
      setStatusMsg('Safety report submitted securely for review.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to submit report.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
          Safety & Privacy Controls
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage blocked users, submit moderation reports, and verify private group protection.
        </p>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Lock className="w-4 h-4 text-emerald-600" />
            <span>Active Account & Group Protection</span>
          </div>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <li>• Email addresses & personal credentials stay isolated inside your private user record.</li>
            <li>• Private study groups enforce database membership verification before loading messages, rooms, or projects.</li>
            <li>• Blocked students are automatically filtered from your chats, shared resources, and forum feeds.</li>
          </ul>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-sky-400" />
            <span>Blocked Students · {blockedUsers.length}</span>
          </div>

          {blockedUsers.length === 0 ? (
            <p className="text-xs text-slate-500">
              No blocked users. You can block disruptive users directly from chats, groups, or the student directory.
            </p>
          ) : (
            <div className="space-y-2">
              {blockedUsers.map((b) => (
                <div
                  key={b.blockedUid}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {b.blockedName}
                    </p>
                    {b.reason && (
                      <p className="text-[11px] text-slate-500">{b.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => unblockUser(b.blockedUid)}
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Unblock</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmitReport}
        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
      >
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Submit a Safety or Moderation Report
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          <select
            value={targetType}
            onChange={(e) =>
              setTargetType(
                e.target.value as 'user' | 'group' | 'message' | 'resource' | 'question'
              )
            }
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="user">Student Account</option>
            <option value="group">Study Group</option>
            <option value="message">Chat Message</option>
            <option value="resource">Shared Resource</option>
            <option value="question">Forum Post</option>
          </select>
          <input
            type="text"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            placeholder="Name, Study ID, or item reference"
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <input
            type="text"
            required
            minLength={2}
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (e.g. Spam or off-topic content)"
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
        </div>
        <textarea
          rows={2}
          maxLength={600}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Optional context to help moderators review quickly..."
          className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
          >
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );
}

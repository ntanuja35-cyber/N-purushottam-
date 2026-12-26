import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Crown,
  Edit3,
  Flag,
  Globe,
  Link2,
  Lock,
  LogOut,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Timer,
  Trash2,
  Upload,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  collection,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, logFirestoreListenerError, OperationType } from '../../lib/firebase';
import {
  GroupMemberRecord,
  StudyGroupRecord,
  useFirebase,
} from '../../contexts/FirebaseContext';
import {
  GroupStudyRoomRecord,
  isSafeHttpOrUploadUrl,
  RoomParticipant,
} from './types';
import { playFocusChime } from '../../utils/sound';

interface GroupsPanelProps {
  subjects: string[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onOpenGroupChat: (groupId: string) => void;
  onOpenGroupRooms: (groupId: string) => void;
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}

export function StudyGroupsPanel({
  subjects,
  selectedGroupId,
  onSelectGroup,
  onOpenGroupChat,
  onOpenGroupRooms,
  onWsNotify,
}: GroupsPanelProps) {
  const {
    user,
    myGroups,
    publicGroups,
    leaderboard,
    blockedUsers,
    createStudyGroup,
    joinStudyGroup,
    leaveStudyGroup,
    updateStudyGroup,
    regenerateGroupInvite,
    updateGroupMemberRole,
    removeGroupMember,
    sendNotification,
    uploadCollabFile,
    blockUser,
    submitSafetyReport,
  } = useFirebase();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupSubject, setGroupSubject] = useState(subjects[0] || 'Mathematics');
  const [groupVisibility, setGroupVisibility] = useState<'public' | 'private'>('public');
  const [groupPhotoUrl, setGroupPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [joinLinkOrId, setJoinLinkOrId] = useState('');
  const [joinInviteCode, setJoinInviteCode] = useState('');
  const [searchPublic, setSearchPublic] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [members, setMembers] = useState<GroupMemberRecord[]>([]);
  const [inviteFriendUid, setInviteFriendUid] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [editingGroup, setEditingGroup] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editVisibility, setEditVisibility] = useState<'public' | 'private'>('public');

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const activeGroup: StudyGroupRecord | null = useMemo(() => {
    if (selectedGroupId) {
      const found = myGroups.find((g) => g.id === selectedGroupId);
      if (found) return found;
    }
    return myGroups[0] || null;
  }, [myGroups, selectedGroupId]);

  const myRole = useMemo(() => {
    if (!activeGroup || !user) return 'member';
    const m = members.find((mem) => mem.uid === user.uid);
    return m?.role || (activeGroup.ownerUid === user.uid ? 'admin' : 'member');
  }, [activeGroup, members, user]);

  useEffect(() => {
    if (!activeGroup || !user) {
      setMembers([]);
      return;
    }
    const q = query(
      collection(db, 'studyGroups', activeGroup.id, 'members'),
      where('groupId', '==', activeGroup.id)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: GroupMemberRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            uid: String(raw.uid || d.id),
            groupId: String(raw.groupId || activeGroup.id),
            displayName: String(raw.displayName || 'Scholar'),
            photoUrl: typeof raw.photoUrl === 'string' ? raw.photoUrl : undefined,
            studyId: String(raw.studyId || 'SF-MEMBER'),
            role: raw.role === 'admin' ? 'admin' : 'member',
            joinedAtMs: raw.joinedAt?.toMillis ? raw.joinedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => (a.role === b.role ? a.joinedAtMs - b.joinedAtMs : a.role === 'admin' ? -1 : 1));
        setMembers(list);
      },
      (err) =>
        logFirestoreListenerError(err, OperationType.LIST, `studyGroups/${activeGroup.id}/members`)
    );
    return () => unsub();
  }, [activeGroup?.id, user]);

  const blockedUidSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUid)),
    [blockedUsers]
  );

  const joinedIdSet = useMemo(() => new Set(myGroups.map((g) => g.id)), [myGroups]);

  const discoverGroups = useMemo(() => {
    const q = searchPublic.trim().toLowerCase();
    return publicGroups.filter((g) => {
      if (joinedIdSet.has(g.id)) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
      );
    });
  }, [publicGroups, joinedIdSet, searchPublic]);

  const invitableStudents = useMemo(() => {
    if (!user) return [];
    const memberUids = new Set(members.map((m) => m.uid));
    return leaderboard.filter(
      (s) => s.uid !== user.uid && !memberUids.has(s.uid) && !blockedUidSet.has(s.uid)
    );
  }, [leaderboard, members, user, blockedUidSet]);

  const handleUploadGroupPhoto = async (file: File) => {
    setErrorMsg(null);
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadCollabFile(file);
      setGroupPhotoUrl(uploaded.url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload group image.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const newId = await createStudyGroup({
        name: groupName,
        description: groupDesc,
        subject: groupSubject,
        visibility: groupVisibility,
        photoUrl: groupPhotoUrl,
      });
      onSelectGroup(newId);
      setGroupName('');
      setGroupDesc('');
      setGroupPhotoUrl('');
      setShowCreateForm(false);
      setStatusMsg('Study group created with invitation link ready.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create study group.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    let parsedGroupId = joinLinkOrId.trim();
    let parsedCode = joinInviteCode.trim().toUpperCase();

    if (parsedGroupId.includes('joinGroup=')) {
      try {
        const parsed = new URL(
          parsedGroupId.startsWith('http') ? parsedGroupId : `${window.location.origin}/${parsedGroupId.replace(/^\?/, '?')}`
        );
        parsedGroupId = parsed.searchParams.get('joinGroup') || parsedGroupId;
        parsedCode = (parsed.searchParams.get('invite') || parsedCode).toUpperCase();
      } catch {
        // use raw values
      }
    }

    if (!parsedGroupId) {
      setErrorMsg('Paste a group invitation link or enter the Group ID.');
      return;
    }

    setBusy(true);
    try {
      await joinStudyGroup(parsedGroupId, parsedCode || undefined);
      onSelectGroup(parsedGroupId);
      setJoinLinkOrId('');
      setJoinInviteCode('');
      setStatusMsg('Joined study group successfully.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to join study group.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyInviteLink = async (group: StudyGroupRecord) => {
    const link = `${window.location.origin}/?joinGroup=${encodeURIComponent(group.id)}&invite=${encodeURIComponent(group.inviteCode)}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2200);
      setStatusMsg('Invitation link copied to clipboard.');
    } catch {
      setStatusMsg(`Invite Link: ${link}`);
    }
  };

  const handleInviteFriend = async () => {
    if (!activeGroup || !inviteFriendUid) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const target = leaderboard.find((s) => s.uid === inviteFriendUid);
      await sendNotification({
        toUid: inviteFriendUid,
        type: 'group_invite',
        title: `Study Group Invite: ${activeGroup.name}`,
        body: `Join "${activeGroup.name}" (${activeGroup.subject}) with invite code ${activeGroup.inviteCode}.`,
        targetId: activeGroup.id,
        inviteCode: activeGroup.inviteCode,
        linkTab: 'groups',
      });
      onWsNotify({
        toUid: inviteFriendUid,
        title: `Study Group Invite: ${activeGroup.name}`,
        body: `You were invited to join ${activeGroup.name}`,
        notifType: 'group_invite',
      });
      setStatusMsg(`Invitation sent to ${target?.displayName || 'friend'}.`);
      setInviteFriendUid('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to send invitation.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await updateStudyGroup(activeGroup.id, {
        name: editName,
        description: editDesc,
        subject: editSubject,
        visibility: editVisibility,
      });
      setEditingGroup(false);
      setStatusMsg('Group settings updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update group.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Study Groups
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create public or private study groups, share invite links, and manage member roles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((s) => !s)}
          className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>{showCreateForm ? 'Close Form' : 'Create Study Group'}</span>
        </button>
      </div>

      {(errorMsg || statusMsg) && (
        <div
          role={errorMsg ? 'alert' : 'status'}
          className={`p-3 rounded-xl text-xs font-medium border ${
            errorMsg
              ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {errorMsg || statusMsg}
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleCreateGroup}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-xs"
        >
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Group Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="e.g. AP Class 10 Maths Circle"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Primary Subject
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={groupSubject}
                onChange={(e) => setGroupSubject(e.target.value)}
                placeholder="Mathematics, Physics, NEET Biology..."
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description & Study Focus
            </label>
            <textarea
              required
              minLength={2}
              maxLength={400}
              rows={2}
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="What chapters, exams, or daily study routines will your group focus on?"
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setGroupVisibility('public')}
                className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border text-xs font-semibold transition-colors ${
                  groupVisibility === 'public'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Public Group</span>
              </button>
              <button
                type="button"
                onClick={() => setGroupVisibility('private')}
                className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border text-xs font-semibold transition-colors ${
                  groupVisibility === 'private'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Private (Invite Only)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadGroupPhoto(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingPhoto
                    ? 'Uploading...'
                    : groupPhotoUrl
                    ? 'Photo Ready'
                    : 'Group Picture'}
                </span>
              </button>

              <button
                type="submit"
                disabled={busy}
                className="px-5 h-9 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold disabled:opacity-50"
              >
                {busy ? 'Creating...' : 'Create Group'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Join via Invitation Link / Code */}
      <form
        onSubmit={handleJoinByCode}
        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3"
      >
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
          <Link2 className="w-4 h-4 text-blue-700 dark:text-sky-400" />
          <span>Join by Invite Link or Code</span>
        </div>
        <input
          type="text"
          value={joinLinkOrId}
          onChange={(e) => setJoinLinkOrId(e.target.value)}
          placeholder="Paste invite link or Group ID (grp_...)"
          className="flex-1 min-w-[200px] h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <input
          type="text"
          value={joinInviteCode}
          onChange={(e) => setJoinInviteCode(e.target.value)}
          placeholder="Invite code (optional for public)"
          className="w-48 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-4 h-9 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
        >
          Join Group
        </button>
      </form>

      {/* Main Split: Joined Groups + Selected Group Management */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            My Joined Groups · {myGroups.length}
          </h3>

          {myGroups.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
              <Users className="w-7 h-7 mx-auto text-slate-400" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No study groups joined yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create your own group above or join a public group below.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {myGroups.map((g) => {
                const isSelected = activeGroup?.id === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectGroup(g.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {g.photoUrl && isSafeHttpOrUploadUrl(g.photoUrl) ? (
                      <img
                        src={g.photoUrl}
                        alt={g.name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-blue-700 dark:bg-sky-600 text-white font-display font-semibold flex items-center justify-center shrink-0">
                        {g.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {g.name}
                        </p>
                        {g.visibility === 'private' ? (
                          <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        ) : (
                          <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {g.subject} · {g.memberCount} members ·{' '}
                        {g.visibility === 'private' ? 'Private' : 'Public'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Group Workspace & Admin Panel */}
        <div className="lg:col-span-7">
          {activeGroup ? (
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {activeGroup.photoUrl && isSafeHttpOrUploadUrl(activeGroup.photoUrl) ? (
                    <img
                      src={activeGroup.photoUrl}
                      alt={activeGroup.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-blue-700 dark:bg-sky-600 text-white font-display font-semibold text-lg flex items-center justify-center">
                      {activeGroup.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {activeGroup.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeGroup.subject} · {activeGroup.visibility === 'private' ? 'Private' : 'Public'} ·{' '}
                      {members.length || activeGroup.memberCount} members · Your role: {myRole}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenGroupChat(activeGroup.id)}
                    className="px-3 h-8 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold"
                  >
                    Open Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGroupRooms(activeGroup.id)}
                    className="px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Study Rooms
                  </button>
                  {myRole === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingGroup((v) => !v);
                        setEditName(activeGroup.name);
                        setEditDesc(activeGroup.description);
                        setEditSubject(activeGroup.subject);
                        setEditVisibility(activeGroup.visibility);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  )}
                  {user && activeGroup.ownerUid !== user.uid && (
                    <button
                      type="button"
                      onClick={async () => {
                        setErrorMsg(null);
                        try {
                          await leaveStudyGroup(activeGroup.id);
                          setStatusMsg(`Left ${activeGroup.name}.`);
                        } catch (err) {
                          setErrorMsg(err instanceof Error ? err.message : 'Unable to leave group.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Leave</span>
                    </button>
                  )}
                </div>
              </div>

              {editingGroup ? (
                <form
                  onSubmit={handleSaveEditGroup}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={editSubject}
                      onChange={(e) => setEditSubject(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={editVisibility}
                      onChange={(e) => setEditVisibility(e.target.value as 'public' | 'private')}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value="public">Public</option>
                      <option value="private">Private</option>
                    </select>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingGroup(false)}
                        className="px-3 h-8 rounded-lg text-xs text-slate-600 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busy}
                        className="px-4 h-8 rounded-lg bg-blue-700 text-white text-xs font-semibold"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeGroup.description}
                </p>
              )}

              {/* Invite Link & Friend Invite Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Invite Code: </span>
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-slate-100">
                      {activeGroup.inviteCode}
                    </span>
                    <span className="text-slate-400 mx-1.5">·</span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      Group ID: {activeGroup.id}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyInviteLink(activeGroup)}
                      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {copiedInvite ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedInvite ? 'Copied Link' : 'Copy Invite Link'}</span>
                    </button>
                    {myRole === 'admin' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const code = await regenerateGroupInvite(
                              activeGroup.id,
                              activeGroup.name
                            );
                            setStatusMsg(`New invite code generated: ${code}`);
                          } catch (err) {
                            setErrorMsg(
                              err instanceof Error ? err.message : 'Unable to rotate invite code.'
                            );
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-white dark:hover:bg-slate-900"
                        title="Generate a fresh invitation code"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>New Code</span>
                      </button>
                    )}
                  </div>
                </div>

                {invitableStudents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={inviteFriendUid}
                      onChange={(e) => setInviteFriendUid(e.target.value)}
                      className="flex-1 min-w-[180px] h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value="">Select a classmate to invite...</option>
                      {invitableStudents.map((s) => (
                        <option key={s.uid} value={s.uid}>
                          {s.displayName} ({s.studyId})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!inviteFriendUid || busy}
                      onClick={handleInviteFriend}
                      className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg bg-blue-700 text-white text-xs font-semibold disabled:opacity-40"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Send Invite</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Group Members & Role Controls */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Members · {members.length}
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {members.map((m) => {
                    const isSelf = m.uid === user?.uid;
                    const isOwner = m.uid === activeGroup.ownerUid;
                    return (
                      <div
                        key={m.uid}
                        className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <span>{m.displayName}</span>
                            {isOwner && (
                              <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                            {m.studyId} · {m.role === 'admin' ? 'Admin' : 'Member'}
                          </p>
                        </div>

                        {!isSelf && (
                          <div className="flex items-center gap-1.5">
                            {myRole === 'admin' && !isOwner && (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setErrorMsg(null);
                                    try {
                                      await updateGroupMemberRole(
                                        activeGroup.id,
                                        m.uid,
                                        m.role === 'admin' ? 'member' : 'admin'
                                      );
                                      setStatusMsg(`Updated ${m.displayName}'s role.`);
                                    } catch (err) {
                                      setErrorMsg(
                                        err instanceof Error ? err.message : 'Unable to update member role.'
                                      );
                                    }
                                  }}
                                  className="px-2.5 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                                >
                                  {m.role === 'admin' ? 'Make Member' : 'Make Admin'}
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setErrorMsg(null);
                                    try {
                                      await removeGroupMember(activeGroup.id, m.uid);
                                      setStatusMsg(`Removed ${m.displayName} from group.`);
                                    } catch (err) {
                                      setErrorMsg(
                                        err instanceof Error ? err.message : 'Unable to remove member.'
                                      );
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 px-2 h-7 rounded-lg border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-[11px] hover:bg-red-50 dark:hover:bg-red-950/40"
                                  title="Remove member"
                                >
                                  <UserMinus className="w-3 h-3" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                setErrorMsg(null);
                                try {
                                  await submitSafetyReport({
                                    targetType: 'user',
                                    targetId: m.uid,
                                    targetUid: m.uid,
                                    reason: 'Group member safety report',
                                  });
                                  setStatusMsg(`Reported ${m.displayName} for moderation review.`);
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error ? err.message : 'Unable to report member.'
                                  );
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600"
                              title="Report user"
                            >
                              <Flag className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setErrorMsg(null);
                                try {
                                  await blockUser(m.uid, m.displayName, 'Blocked from study group');
                                  setStatusMsg(`Blocked ${m.displayName}.`);
                                } catch (err) {
                                  setErrorMsg(
                                    err instanceof Error ? err.message : 'Unable to block member.'
                                  );
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                              title="Block user"
                            >
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
              <Users className="w-8 h-8 mx-auto text-blue-700 dark:text-sky-400" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Select or Create a Study Group
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Your groups give you private chat channels, collaborative team projects, and synchronized Pomodoro study rooms.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Discover Public Groups */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Discover Public Study Groups · {discoverGroups.length}
          </h3>
          <input
            type="search"
            value={searchPublic}
            onChange={(e) => setSearchPublic(e.target.value)}
            placeholder="Search groups by subject or name..."
            className="w-64 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        {discoverGroups.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
            No additional public study groups found right now. Create one to invite classmates!
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {discoverGroups.map((g) => (
              <div
                key={g.id}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {g.name}
                    </h4>
                    <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {g.subject} · {g.memberCount} members · Host: {g.ownerName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                    {g.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setErrorMsg(null);
                    try {
                      await joinStudyGroup(g.id);
                      onSelectGroup(g.id);
                      setStatusMsg(`Joined ${g.name}!`);
                    } catch (err) {
                      setErrorMsg(err instanceof Error ? err.message : 'Unable to join group.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="w-full h-9 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold transition-colors"
                >
                  Join Public Group
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface GroupStudyRoomsPanelProps {
  subjects: string[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  wsSocket: WebSocket | null;
  roomPresence: Record<string, RoomParticipant[]>;
  liveTimerOverride: Record<
    string,
    {
      timerMode: 'focus' | 'shortBreak' | 'longBreak';
      timerDurationSec: number;
      timerStatus: 'idle' | 'running' | 'paused';
      timerStartedAtMs: number;
      remainingSec: number;
      pomodoroCount: number;
      updatedByName?: string;
    }
  >;
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function GroupStudyRoomsPanel({
  subjects,
  selectedGroupId,
  onSelectGroup,
  wsSocket,
  roomPresence,
  liveTimerOverride,
  onWsNotify,
}: GroupStudyRoomsPanelProps) {
  const { user, myGroups, activeDisplayName, awardPoints, sendNotification } = useFirebase();

  const activeGroup = useMemo(() => {
    if (selectedGroupId) {
      const found = myGroups.find((g) => g.id === selectedGroupId);
      if (found) return found;
    }
    return myGroups[0] || null;
  }, [myGroups, selectedGroupId]);

  const [rooms, setRooms] = useState<GroupStudyRoomRecord[]>([]);
  const [members, setMembers] = useState<GroupMemberRecord[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');
  const [roomSubject, setRoomSubject] = useState(subjects[0] || 'Mathematics');
  const [roomGoal, setRoomGoal] = useState('');
  const [dailyTarget, setDailyTarget] = useState(90);
  const [inviteMemberUid, setInviteMemberUid] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!activeGroup || !user) {
      setRooms([]);
      setMembers([]);
      return;
    }

    const qRooms = query(
      collection(db, 'studyGroups', activeGroup.id, 'rooms'),
      where('groupId', '==', activeGroup.id)
    );
    const unsubRooms = onSnapshot(
      qRooms,
      (snap) => {
        const list: GroupStudyRoomRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            groupId: String(raw.groupId || activeGroup.id),
            title: String(raw.title || 'Study Room'),
            subject: String(raw.subject || 'All Subjects'),
            goalDescription: typeof raw.goalDescription === 'string' ? raw.goalDescription : undefined,
            dailyTargetMinutes: Number(raw.dailyTargetMinutes || 60),
            loggedMinutes: Number(raw.loggedMinutes || 0),
            hostUid: String(raw.hostUid || ''),
            hostName: String(raw.hostName || 'Scholar'),
            timerMode:
              raw.timerMode === 'shortBreak' || raw.timerMode === 'longBreak'
                ? raw.timerMode
                : 'focus',
            timerDurationSec: Number(raw.timerDurationSec || 1500),
            timerStatus:
              raw.timerStatus === 'running' || raw.timerStatus === 'paused'
                ? raw.timerStatus
                : 'idle',
            timerStartedAtMs: Number(raw.timerStartedAtMs || 0),
            remainingSec: Number(raw.remainingSec ?? 1500),
            pomodoroCount: Number(raw.pomodoroCount || 0),
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setRooms(list);
      },
      (err) =>
        logFirestoreListenerError(err, OperationType.LIST, `studyGroups/${activeGroup.id}/rooms`)
    );

    const qMem = query(
      collection(db, 'studyGroups', activeGroup.id, 'members'),
      where('groupId', '==', activeGroup.id)
    );
    const unsubMem = onSnapshot(
      qMem,
      (snap) => {
        setMembers(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              uid: String(raw.uid || d.id),
              groupId: String(raw.groupId || activeGroup.id),
              displayName: String(raw.displayName || 'Scholar'),
              studyId: String(raw.studyId || 'SF-MEMBER'),
              role: raw.role === 'admin' ? 'admin' : 'member',
              joinedAtMs: Date.now(),
            };
          })
        );
      },
      (err) =>
        logFirestoreListenerError(err, OperationType.LIST, `studyGroups/${activeGroup.id}/members`)
    );

    return () => {
      unsubRooms();
      unsubMem();
    };
  }, [activeGroup?.id, user]);

  const activeRoom = useMemo(() => {
    if (activeRoomId) {
      const found = rooms.find((r) => r.id === activeRoomId);
      if (found) return found;
    }
    return rooms[0] || null;
  }, [rooms, activeRoomId]);

  const roomKey = activeGroup && activeRoom ? `${activeGroup.id}:${activeRoom.id}` : '';
  const mergedTimer = useMemo(() => {
    if (!activeRoom) return null;
    const override = roomKey ? liveTimerOverride[roomKey] : undefined;
    return override
      ? {
          timerMode: override.timerMode,
          timerDurationSec: override.timerDurationSec,
          timerStatus: override.timerStatus,
          timerStartedAtMs: override.timerStartedAtMs,
          remainingSec: override.remainingSec,
          pomodoroCount: override.pomodoroCount,
          updatedByName: override.updatedByName,
        }
      : {
          timerMode: activeRoom.timerMode,
          timerDurationSec: activeRoom.timerDurationSec,
          timerStatus: activeRoom.timerStatus,
          timerStartedAtMs: activeRoom.timerStartedAtMs,
          remainingSec: activeRoom.remainingSec,
          pomodoroCount: activeRoom.pomodoroCount,
          updatedByName: activeRoom.hostName,
        };
  }, [activeRoom, roomKey, liveTimerOverride]);

  // Join room presence on WebSocket
  useEffect(() => {
    if (!wsSocket || wsSocket.readyState !== WebSocket.OPEN || !activeGroup || !activeRoom) {
      return;
    }
    wsSocket.send(
      JSON.stringify({
        type: 'collab:room-join',
        groupId: activeGroup.id,
        roomId: activeRoom.id,
        timerMode: activeRoom.timerMode,
        timerDurationSec: activeRoom.timerDurationSec,
        timerStatus: activeRoom.timerStatus,
        timerStartedAtMs: activeRoom.timerStartedAtMs,
        remainingSec: activeRoom.remainingSec,
        pomodoroCount: activeRoom.pomodoroCount,
      })
    );
    return () => {
      if (wsSocket.readyState === WebSocket.OPEN) {
        wsSocket.send(JSON.stringify({ type: 'collab:room-leave' }));
      }
    };
  }, [wsSocket, activeGroup?.id, activeRoom?.id]);

  // 1-second local tick for running shared Pomodoro timer
  useEffect(() => {
    if (!mergedTimer || mergedTimer.timerStatus !== 'running') return;
    const id = window.setInterval(() => setNowMs(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [mergedTimer?.timerStatus]);

  const displaySeconds = useMemo(() => {
    if (!mergedTimer) return 1500;
    if (mergedTimer.timerStatus !== 'running') return mergedTimer.remainingSec;
    const elapsed = Math.max(0, Math.floor((nowMs - mergedTimer.timerStartedAtMs) / 1000));
    return Math.max(0, mergedTimer.remainingSec - elapsed);
  }, [mergedTimer, nowMs]);

  const completedTriggerRef = useRef<string>('');
  useEffect(() => {
    if (
      mergedTimer &&
      mergedTimer.timerStatus === 'running' &&
      displaySeconds === 0 &&
      activeGroup &&
      activeRoom
    ) {
      const stamp = `${activeRoom.id}:${mergedTimer.timerStartedAtMs}`;
      if (completedTriggerRef.current === stamp) return;
      completedTriggerRef.current = stamp;
      playFocusChime();
      const addedMins =
        mergedTimer.timerMode === 'focus'
          ? Math.round(mergedTimer.timerDurationSec / 60)
          : 0;
      const nextCount =
        mergedTimer.timerMode === 'focus'
          ? mergedTimer.pomodoroCount + 1
          : mergedTimer.pomodoroCount;

      const patch = {
        timerStatus: 'idle' as const,
        timerStartedAtMs: 0,
        remainingSec: mergedTimer.timerDurationSec,
        pomodoroCount: nextCount,
      };

      if (wsSocket?.readyState === WebSocket.OPEN) {
        wsSocket.send(
          JSON.stringify({
            type: 'collab:room-timer-action',
            groupId: activeGroup.id,
            roomId: activeRoom.id,
            timerMode: mergedTimer.timerMode,
            timerDurationSec: mergedTimer.timerDurationSec,
            ...patch,
          })
        );
      }

      updateDoc(doc(db, 'studyGroups', activeGroup.id, 'rooms', activeRoom.id), {
        ...patch,
        loggedMinutes: increment(addedMins),
        updatedAt: serverTimestamp(),
      }).catch(() => {});

      if (addedMins > 0) {
        awardPoints(15, { studyMinutes: addedMins });
        setStatusMsg(`Pomodoro complete! Logged +${addedMins} shared group minutes.`);
      }
    }
  }, [displaySeconds, mergedTimer, activeGroup, activeRoom, wsSocket]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup || !user) return;
    setErrorMsg(null);
    const id = `room_${Date.now().toString(36)}`;
    try {
      await setDoc(doc(db, 'studyGroups', activeGroup.id, 'rooms', id), {
        groupId: activeGroup.id,
        title: roomTitle.trim().slice(0, 100),
        subject: (roomSubject.trim() || activeGroup.subject).slice(0, 80),
        goalDescription: roomGoal.trim().slice(0, 300),
        dailyTargetMinutes: Math.max(15, Math.min(720, Number(dailyTarget) || 60)),
        loggedMinutes: 0,
        hostUid: user.uid,
        hostName: activeDisplayName.slice(0, 80),
        timerMode: 'focus',
        timerDurationSec: 1500,
        timerStatus: 'idle',
        timerStartedAtMs: 0,
        remainingSec: 1500,
        pomodoroCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveRoomId(id);
      setRoomTitle('');
      setRoomGoal('');
      setShowCreate(false);
      setStatusMsg('Virtual study room created and synced.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create study room.');
    }
  };

  const syncTimerAction = async (next: {
    timerMode: 'focus' | 'shortBreak' | 'longBreak';
    timerDurationSec: number;
    timerStatus: 'idle' | 'running' | 'paused';
    timerStartedAtMs: number;
    remainingSec: number;
    pomodoroCount: number;
    extraMinutes?: number;
  }) => {
    if (!activeGroup || !activeRoom) return;
    setNowMs(Date.now());
    if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
      wsSocket.send(
        JSON.stringify({
          type: 'collab:room-timer-action',
          groupId: activeGroup.id,
          roomId: activeRoom.id,
          timerMode: next.timerMode,
          timerDurationSec: next.timerDurationSec,
          timerStatus: next.timerStatus,
          timerStartedAtMs: next.timerStartedAtMs,
          remainingSec: next.remainingSec,
          pomodoroCount: next.pomodoroCount,
        })
      );
    }

    const dbPatch: Record<string, unknown> = {
      timerMode: next.timerMode,
      timerDurationSec: next.timerDurationSec,
      timerStatus: next.timerStatus,
      timerStartedAtMs: next.timerStartedAtMs,
      remainingSec: next.remainingSec,
      pomodoroCount: next.pomodoroCount,
      updatedAt: serverTimestamp(),
    };
    if (next.extraMinutes && next.extraMinutes > 0) {
      dbPatch.loggedMinutes = increment(next.extraMinutes);
    }

    try {
      await updateDoc(
        doc(db, 'studyGroups', activeGroup.id, 'rooms', activeRoom.id),
        dbPatch
      );
    } catch (err) {
      logFirestoreListenerError(
        err,
        OperationType.UPDATE,
        `studyGroups/${activeGroup.id}/rooms/${activeRoom.id}`
      );
      setErrorMsg('Unable to sync study room timer update.');
    }
  };

  if (myGroups.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-2">
        <Timer className="w-8 h-8 mx-auto text-blue-700 dark:text-sky-400" />
        <h3 className="text-base font-semibold">Join a Study Group First</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Virtual study rooms live inside study groups so classmates share live Pomodoro timers and daily study goals securely.
        </p>
      </div>
    );
  }

  const activeParticipants = roomKey ? roomPresence[roomKey] || [] : [];
  const targetPct = activeRoom
    ? Math.min(100, Math.round((activeRoom.loggedMinutes / Math.max(1, activeRoom.dailyTargetMinutes)) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Group Study Rooms
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Synchronized Pomodoro timers, daily study targets, and live classmate presence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeGroup?.id || ''}
            onChange={(e) => {
              onSelectGroup(e.target.value);
              setActiveRoomId(null);
            }}
            className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
          >
            {myGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCreate((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreate ? 'Close' : 'New Study Room'}</span>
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

      {showCreate && (
        <form
          onSubmit={handleCreateRoom}
          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
              placeholder="Room title (e.g. Nightly Board Revision)"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <input
              type="text"
              required
              value={roomSubject}
              onChange={(e) => setRoomSubject(e.target.value)}
              placeholder="Subject focus"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
            <input
              type="number"
              min={15}
              max={720}
              value={dailyTarget}
              onChange={(e) => setDailyTarget(Number(e.target.value))}
              placeholder="Daily target minutes"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono-tabular"
            />
          </div>
          <input
            type="text"
            maxLength={300}
            value={roomGoal}
            onChange={(e) => setRoomGoal(e.target.value)}
            placeholder="Group goal for today (e.g. Finish Chapters 4 & 5 worked problems together)"
            className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 h-9 rounded-xl bg-blue-700 text-white text-xs font-semibold"
            >
              Launch Study Room
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Rooms in {activeGroup?.name} · {rooms.length}
          </h3>
          {rooms.length === 0 ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
              No study rooms yet. Create one to start a live Pomodoro session.
            </div>
          ) : (
            rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRoomId(r.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  activeRoom?.id === r.id
                    ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                }`}
              >
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {r.title}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {r.subject} · {r.loggedMinutes}/{r.dailyTargetMinutes}m today · {r.pomodoroCount} Pomodoros
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-8">
          {activeRoom && mergedTimer ? (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-display font-semibold text-slate-900 dark:text-slate-100">
                    {activeRoom.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {activeRoom.subject} · Host: {activeRoom.hostName} · Live online:{' '}
                    {Math.max(1, activeParticipants.length)}
                  </p>
                  {activeRoom.goalDescription && (
                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">
                      Goal: {activeRoom.goalDescription}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Daily Target</p>
                  <p className="text-base font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                    {activeRoom.loggedMinutes} / {activeRoom.dailyTargetMinutes} min ({targetPct}%)
                  </p>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-700 dark:bg-sky-500 transition-all duration-300"
                  style={{ width: `${targetPct}%` }}
                />
              </div>

              {/* Shared Synchronized Pomodoro Timer */}
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-800 text-center space-y-5">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  {(
                    [
                      { id: 'focus', label: 'Focus · 25m', sec: 1500 },
                      { id: 'shortBreak', label: 'Short Break · 5m', sec: 300 },
                      { id: 'longBreak', label: 'Long Break · 15m', sec: 900 },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        syncTimerAction({
                          timerMode: m.id,
                          timerDurationSec: m.sec,
                          timerStatus: 'idle',
                          timerStartedAtMs: 0,
                          remainingSec: m.sec,
                          pomodoroCount: mergedTimer.pomodoroCount,
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        mergedTimer.timerMode === m.id
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div>
                  <p className="text-5xl sm:text-6xl font-mono-tabular font-semibold tracking-tight text-slate-900 dark:text-white">
                    {formatClock(displaySeconds)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Status: {mergedTimer.timerStatus} · Pomodoros completed:{' '}
                    {mergedTimer.pomodoroCount}
                    {mergedTimer.updatedByName ? ` · Last synced by ${mergedTimer.updatedByName}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {mergedTimer.timerStatus === 'running' ? (
                    <button
                      type="button"
                      onClick={() =>
                        syncTimerAction({
                          timerMode: mergedTimer.timerMode,
                          timerDurationSec: mergedTimer.timerDurationSec,
                          timerStatus: 'paused',
                          timerStartedAtMs: 0,
                          remainingSec: displaySeconds,
                          pomodoroCount: mergedTimer.pomodoroCount,
                        })
                      }
                      className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                    >
                      <Pause className="w-4 h-4" />
                      <span>Pause for All</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        syncTimerAction({
                          timerMode: mergedTimer.timerMode,
                          timerDurationSec: mergedTimer.timerDurationSec,
                          timerStatus: 'running',
                          timerStartedAtMs: Date.now(),
                          remainingSec: displaySeconds || mergedTimer.timerDurationSec,
                          pomodoroCount: mergedTimer.pomodoroCount,
                        })
                      }
                      className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold"
                    >
                      <Play className="w-4 h-4" />
                      <span>Start Shared Timer</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      syncTimerAction({
                        timerMode: mergedTimer.timerMode,
                        timerDurationSec: mergedTimer.timerDurationSec,
                        timerStatus: 'idle',
                        timerStartedAtMs: 0,
                        remainingSec: mergedTimer.timerDurationSec,
                        pomodoroCount: mergedTimer.pomodoroCount,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg(null);
                      try {
                        await syncTimerAction({
                          timerMode: mergedTimer.timerMode,
                          timerDurationSec: mergedTimer.timerDurationSec,
                          timerStatus: 'idle',
                          timerStartedAtMs: 0,
                          remainingSec: mergedTimer.timerDurationSec,
                          pomodoroCount: mergedTimer.pomodoroCount + 1,
                          extraMinutes: 15,
                        });
                        await awardPoints(15, { studyMinutes: 15 });
                        setStatusMsg('Logged +15 minutes to room goal & earned +15 points!');
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'Unable to log study minutes.'
                        );
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>Log +15m Study</span>
                  </button>
                </div>
              </div>

              {/* Active Presence & Classmate Invite */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold">In Room Now: </span>
                  {activeParticipants.length > 0
                    ? activeParticipants.map((p) => p.displayName).join(' · ')
                    : activeDisplayName}
                </div>

                {members.filter((m) => m.uid !== user?.uid).length > 0 && (
                  <div className="flex items-center gap-2">
                    <select
                      value={inviteMemberUid}
                      onChange={(e) => setInviteMemberUid(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    >
                      <option value="">Invite classmate to room...</option>
                      {members
                        .filter((m) => m.uid !== user?.uid)
                        .map((m) => (
                          <option key={m.uid} value={m.uid}>
                            {m.displayName}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      disabled={!inviteMemberUid}
                      onClick={async () => {
                        if (!inviteMemberUid || !activeGroup || !activeRoom) return;
                        setErrorMsg(null);
                        try {
                          await sendNotification({
                            toUid: inviteMemberUid,
                            type: 'study_reminder',
                            title: `Join Study Room: ${activeRoom.title}`,
                            body: `${activeDisplayName} started a shared Pomodoro session in ${activeGroup.name}.`,
                            targetId: activeGroup.id,
                            linkTab: 'rooms',
                          });
                          onWsNotify({
                            toUid: inviteMemberUid,
                            title: `Study Room: ${activeRoom.title}`,
                            body: `${activeDisplayName} invited you to study together.`,
                            notifType: 'study_reminder',
                          });
                          setInviteMemberUid('');
                          setStatusMsg('Study room reminder sent to classmate!');
                        } catch (err) {
                          setErrorMsg(
                            err instanceof Error ? err.message : 'Unable to send room invite.'
                          );
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold disabled:opacity-40"
                    >
                      <Send className="w-3 h-3" />
                      <span>Invite</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
              Select or create a study room to launch the shared Pomodoro timer.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

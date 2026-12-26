import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  FolderKanban,
  HelpCircle,
  LogIn,
  Menu,
  MessageSquare,
  ShieldCheck,
  Timer,
  Trophy,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useFirebase } from '../contexts/FirebaseContext';
import { StudyNote } from '../types/study';
import { CollabSectionId, RoomParticipant } from './collab/types';
import { GroupStudyRoomsPanel, StudyGroupsPanel } from './collab/GroupsAndRoomsPanel';
import { CollabChatPanel } from './collab/CollabChatPanel';
import {
  CollaborativeProjectsPanel,
  DoubtForumPanel,
  SharedResourcesPanel,
} from './collab/ResourcesProjectsForumPanel';
import {
  NotificationsPanel,
  SafetyPrivacyPanel,
  StudentProfilesPanel,
} from './collab/ProfilesNotifsSafetyPanel';
import { CommunityFeedPanel } from './collab/CommunityFeedPanel';

interface CollaborationHubViewProps {
  notes: StudyNote[];
  subjects: string[];
  initialInviteParams?: { groupId: string; inviteCode?: string } | null;
  onClearInitialInvite?: () => void;
}

const NAV_ITEMS: Array<{
  id: CollabSectionId;
  label: string;
  Icon: typeof Users;
}> = [
  { id: 'groups', label: 'Study Groups', Icon: Users },
  { id: 'chat', label: 'Real-Time Chat', Icon: MessageSquare },
  { id: 'rooms', label: 'Group Study Rooms', Icon: Timer },
  { id: 'resources', label: 'Notes & Resources', Icon: BookOpen },
  { id: 'projects', label: 'Team Projects', Icon: FolderKanban },
  { id: 'forum', label: 'Doubt Forum', Icon: HelpCircle },
  { id: 'community', label: 'Community & Challenges', Icon: Trophy },
  { id: 'profiles', label: 'Student Profiles', Icon: UserCircle2 },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'safety', label: 'Safety & Privacy', Icon: ShieldCheck },
];

export function CollaborationHubView({
  notes,
  subjects,
  initialInviteParams,
  onClearInitialInvite,
}: CollaborationHubViewProps) {
  const {
    user,
    authReady,
    authError,
    activeDisplayName,
    activeStudyId,
    myGroups,
    unreadNotificationsCount,
    signInWithGoogle,
    joinStudyGroup,
  } = useFirebase();

  const [section, setSection] = useState<CollabSectionId>('groups');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [dmTargetUid, setDmTargetUid] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [wsSocket, setWsSocket] = useState<WebSocket | null>(null);
  const [typingUsersByTarget, setTypingUsersByTarget] = useState<Record<string, string[]>>({});
  const [roomPresence, setRoomPresence] = useState<Record<string, RoomParticipant[]>>({});
  const [liveTimerOverride, setLiveTimerOverride] = useState<
    Record<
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
    >
  >({});
  const [liveBanner, setLiveBanner] = useState<string | null>(null);
  const handledInviteRef = useRef<string>('');

  // Connect & authenticate /ws/collab WebSocket when signed in
  useEffect(() => {
    if (!authReady || !user) {
      setWsSocket(null);
      return;
    }

    let cancelled = false;
    let socket: WebSocket | null = null;

    const connect = async () => {
      try {
        const idToken = await user.getIdToken();
        if (cancelled) return;
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        socket = new WebSocket(`${proto}//${window.location.host}/ws/collab`);

        socket.onopen = () => {
          if (cancelled || !socket) return;
          socket.send(
            JSON.stringify({
              type: 'collab:auth',
              idToken,
              displayName: activeDisplayName,
              studyId: activeStudyId,
            })
          );
          setWsSocket(socket);
        };

        socket.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data as string);
            if (msg.type === 'collab:typing') {
              const key = `${msg.scope}:${msg.targetId}`;
              const name = String(msg.displayName || 'Classmate');
              setTypingUsersByTarget((prev) => {
                const current = prev[key] || [];
                const next = msg.isTyping
                  ? Array.from(new Set([...current, name]))
                  : current.filter((n) => n !== name);
                return { ...prev, [key]: next };
              });
            } else if (msg.type === 'collab:room-presence') {
              setRoomPresence((prev) => ({
                ...prev,
                [String(msg.roomKey)]: Array.isArray(msg.participants) ? msg.participants : [],
              }));
            } else if (msg.type === 'collab:room-timer-sync') {
              setLiveTimerOverride((prev) => ({
                ...prev,
                [String(msg.roomKey)]: {
                  timerMode: msg.timerMode,
                  timerDurationSec: Number(msg.timerDurationSec || 1500),
                  timerStatus: msg.timerStatus,
                  timerStartedAtMs: Number(msg.timerStartedAtMs || 0),
                  remainingSec: Number(msg.remainingSec ?? 1500),
                  pomodoroCount: Number(msg.pomodoroCount || 0),
                  updatedByName:
                    typeof msg.updatedByName === 'string' ? msg.updatedByName : undefined,
                },
              }));
            } else if (msg.type === 'collab:notification-ping') {
              setLiveBanner(`${msg.title}${msg.body ? ` · ${msg.body}` : ''}`);
              window.setTimeout(() => setLiveBanner(null), 5000);
            }
          } catch {
            // ignore malformed frame
          }
        };

        socket.onerror = () => {
          if (!cancelled) setWsSocket(null);
        };

        socket.onclose = () => {
          if (!cancelled) setWsSocket(null);
        };
      } catch {
        // ignore connection failure
      }
    };

    connect();

    return () => {
      cancelled = true;
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close();
      }
      setWsSocket(null);
    };
  }, [authReady, user, activeDisplayName, activeStudyId]);

  // Handle ?joinGroup=...&invite=... URL query parameter automatically once signed in
  useEffect(() => {
    if (!authReady || !user || !initialInviteParams?.groupId) return;
    const key = `${initialInviteParams.groupId}:${initialInviteParams.inviteCode || ''}`;
    if (handledInviteRef.current === key) return;
    handledInviteRef.current = key;

    joinStudyGroup(initialInviteParams.groupId, initialInviteParams.inviteCode)
      .then(() => {
        setSelectedGroupId(initialInviteParams.groupId);
        setSection('groups');
        setLiveBanner('Joined study group from invitation link!');
      })
      .catch((err) => {
        setLiveBanner(
          err instanceof Error ? err.message : 'Unable to join group from invite link.'
        );
      })
      .finally(() => {
        onClearInitialInvite?.();
      });
  }, [authReady, user, initialInviteParams, joinStudyGroup, onClearInitialInvite]);

  useEffect(() => {
    if (!selectedGroupId && myGroups[0]) {
      setSelectedGroupId(myGroups[0].id);
    }
  }, [myGroups, selectedGroupId]);

  const emitWsNotify = useCallback(
    (payload: { toUid: string; title: string; body: string; notifType: string }) => {
      if (wsSocket && wsSocket.readyState === WebSocket.OPEN) {
        wsSocket.send(
          JSON.stringify({
            type: 'collab:notify',
            ...payload,
          })
        );
      }
    },
    [wsSocket]
  );

  if (!authReady) {
    return (
      <div className="p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
        Connecting to StudyFlow Collaboration Hub...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-5 shadow-xs">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-700 dark:bg-sky-600 text-white flex items-center justify-center">
          <Users className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-display font-semibold text-slate-900 dark:text-slate-100">
            Sign in to Join StudyFlow Collaboration Hub
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Create private or public study groups, message classmates in real time, share PDF notes,
            collaborate on group projects, run shared Pomodoro study rooms, and solve doubts together.
          </p>
        </div>

        {authError && (
          <p className="text-xs text-red-600 dark:text-red-400">{authError}</p>
        )}

        <button
          type="button"
          onClick={() => signInWithGoogle()}
          className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign in with Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {liveBanner && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl bg-blue-700 dark:bg-sky-600 text-white text-xs font-medium flex items-center justify-between gap-3 shadow-sm"
        >
          <span>{liveBanner}</span>
          <button
            type="button"
            onClick={() => setLiveBanner(null)}
            className="text-white/80 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Mobile Sidebar Toggle */}
        <div className="lg:hidden flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {NAV_ITEMS.find((i) => i.id === section)?.label} · {activeDisplayName}
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            <span>Menu</span>
          </button>
        </div>

        {/* Professional Navigation Sidebar */}
        <aside
          className={`lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-3 ${
            mobileNavOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="px-2.5 py-2 border-b border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {activeDisplayName}
            </p>
            <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {activeStudyId} · {myGroups.length} groups
            </p>
          </div>

          <nav aria-label="Collaboration modules" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = section === item.id;
              const Icon = item.Icon;
              const showBadge =
                item.id === 'notifications' && unreadNotificationsCount > 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 h-10 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-blue-700 dark:bg-sky-600 text-white shadow-2xs'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {showBadge && (
                    <span
                      className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-blue-100 dark:bg-sky-900/60 text-blue-700 dark:text-sky-300'
                      }`}
                    >
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Collaboration Dashboard Panel */}
        <motion.section
          key={section}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16 }}
          className="lg:col-span-9 min-w-0"
        >
          {section === 'groups' && (
            <StudyGroupsPanel
              subjects={subjects}
              selectedGroupId={selectedGroupId}
              onSelectGroup={setSelectedGroupId}
              onOpenGroupChat={(gid) => {
                setSelectedGroupId(gid);
                setSection('chat');
              }}
              onOpenGroupRooms={(gid) => {
                setSelectedGroupId(gid);
                setSection('rooms');
              }}
              onWsNotify={emitWsNotify}
            />
          )}

          {section === 'chat' && (
            <CollabChatPanel
              notes={notes}
              selectedGroupId={selectedGroupId}
              initialDmTargetUid={dmTargetUid}
              onClearDmTarget={() => setDmTargetUid(null)}
              wsSocket={wsSocket}
              typingUsersByTarget={typingUsersByTarget}
              onWsNotify={emitWsNotify}
            />
          )}

          {section === 'rooms' && (
            <GroupStudyRoomsPanel
              subjects={subjects}
              selectedGroupId={selectedGroupId}
              onSelectGroup={setSelectedGroupId}
              wsSocket={wsSocket}
              roomPresence={roomPresence}
              liveTimerOverride={liveTimerOverride}
              onWsNotify={emitWsNotify}
            />
          )}

          {section === 'resources' && (
            <SharedResourcesPanel
              subjects={subjects}
              notes={notes}
              onWsNotify={emitWsNotify}
            />
          )}

          {section === 'projects' && (
            <CollaborativeProjectsPanel
              selectedGroupId={selectedGroupId}
              onSelectGroup={setSelectedGroupId}
              onWsNotify={emitWsNotify}
            />
          )}

          {section === 'forum' && (
            <DoubtForumPanel subjects={subjects} onWsNotify={emitWsNotify} />
          )}

          {section === 'community' && (
            <CommunityFeedPanel
              subjects={subjects}
              onStartDm={(peerUid) => {
                setDmTargetUid(peerUid);
                setSection('chat');
              }}
            />
          )}

          {section === 'profiles' && (
            <StudentProfilesPanel
              onStartDm={(peerUid) => {
                setDmTargetUid(peerUid);
                setSection('chat');
              }}
              onWsNotify={emitWsNotify}
            />
          )}

          {section === 'notifications' && (
            <NotificationsPanel
              onNavigateSection={setSection}
              onSelectGroup={setSelectedGroupId}
            />
          )}

          {section === 'safety' && <SafetyPrivacyPanel />}
        </motion.section>
      </div>
    </div>
  );
}

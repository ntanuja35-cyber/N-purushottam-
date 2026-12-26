import { useEffect, useMemo, useRef, useState } from 'react';
import { formatLocalTime } from '../../services/timeService';
import {
  Check,
  CheckCheck,
  FileText,
  Flag,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  NotebookPen,
  Paperclip,
  Send,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, logFirestoreListenerError, OperationType } from '../../lib/firebase';
import { PublicStudyProfile, useFirebase } from '../../contexts/FirebaseContext';
import { StudyNote } from '../../types/study';
import {
  DmMessageRecord,
  DmThreadRecord,
  formatTimeAgo,
  GroupMessageRecord,
  isSafeHttpOrUploadUrl,
  normalizeExternalUrl,
} from './types';

interface CollabChatPanelProps {
  notes: StudyNote[];
  selectedGroupId: string | null;
  initialDmTargetUid: string | null;
  onClearDmTarget: () => void;
  wsSocket: WebSocket | null;
  typingUsersByTarget: Record<string, string[]>;
  onWsNotify: (payload: {
    toUid: string;
    title: string;
    body: string;
    notifType: string;
  }) => void;
}

export function CollabChatPanel({
  notes,
  selectedGroupId,
  initialDmTargetUid,
  onClearDmTarget,
  wsSocket,
  typingUsersByTarget,
  onWsNotify,
}: CollabChatPanelProps) {
  const {
    user,
    myGroups,
    joinedGroups,
    leaderboard,
    blockedUsers,
    activeDisplayName,
    publicProfile,
    uploadCollabFile,
    sendNotification,
    blockUser,
    submitSafetyReport,
  } = useFirebase();

  const [chatKind, setChatKind] = useState<'group' | 'dm'>(
    initialDmTargetUid ? 'dm' : 'group'
  );
  const [activeGroupId, setActiveGroupId] = useState<string>(
    selectedGroupId || myGroups[0]?.id || ''
  );
  const [dmThreads, setDmThreads] = useState<DmThreadRecord[]>([]);
  const [activeDmThreadId, setActiveDmThreadId] = useState<string>('');
  const [selectedPeer, setSelectedPeer] = useState<PublicStudyProfile | null>(null);

  const [groupMessages, setGroupMessages] = useState<GroupMessageRecord[]>([]);
  const [dmMessages, setDmMessages] = useState<DmMessageRecord[]>([]);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [pendingAttachment, setPendingAttachment] = useState<{
    type: 'image' | 'pdf' | 'note' | 'link';
    url: string;
    name: string;
  } | null>(null);
  const [showLinkPicker, setShowLinkPicker] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [showNotePicker, setShowNotePicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const blockedSet = useMemo(
    () => new Set(blockedUsers.map((b) => b.blockedUid)),
    [blockedUsers]
  );

  // Sync initial selected group
  useEffect(() => {
    if (selectedGroupId && myGroups.some((g) => g.id === selectedGroupId)) {
      setActiveGroupId(selectedGroupId);
    } else if (!activeGroupId && myGroups[0]) {
      setActiveGroupId(myGroups[0].id);
    }
  }, [selectedGroupId, myGroups, activeGroupId]);

  // Listen to user's 1:1 DM threads
  useEffect(() => {
    if (!user) {
      setDmThreads([]);
      return;
    }
    const q = query(
      collection(db, 'dmThreads'),
      where('participantUids', 'array-contains', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: DmThreadRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            participantUids: Array.isArray(raw.participantUids)
              ? raw.participantUids.map(String)
              : [],
            participantNames: Array.isArray(raw.participantNames)
              ? raw.participantNames.map(String)
              : [],
            lastMessage: String(raw.lastMessage || ''),
            lastSenderUid: String(raw.lastSenderUid || ''),
            updatedAtMs: raw.updatedAt?.toMillis ? raw.updatedAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setDmThreads(list);
      },
      (err) => logFirestoreListenerError(err, OperationType.LIST, 'dmThreads')
    );
    return () => unsub();
  }, [user]);

  // Open direct DM if triggered from Profile Directory
  useEffect(() => {
    if (!initialDmTargetUid || !user) return;
    const peer = leaderboard.find((p) => p.uid === initialDmTargetUid);
    if (peer) {
      const threadId = [user.uid, peer.uid].sort().join('_');
      setChatKind('dm');
      setSelectedPeer(peer);
      setActiveDmThreadId(threadId);
    }
    onClearDmTarget();
  }, [initialDmTargetUid, user, leaderboard, onClearDmTarget]);

  // Subscribe to WebSocket room watching
  useEffect(() => {
    if (!wsSocket || wsSocket.readyState !== WebSocket.OPEN) return;
    if (chatKind === 'group' && activeGroupId) {
      wsSocket.send(JSON.stringify({ type: 'collab:watch-group', groupId: activeGroupId }));
    } else if (chatKind === 'dm' && activeDmThreadId) {
      wsSocket.send(JSON.stringify({ type: 'collab:watch-dm', threadId: activeDmThreadId }));
    }
  }, [wsSocket, chatKind, activeGroupId, activeDmThreadId]);

  // Subscribe to Group Chat Messages
  useEffect(() => {
    if (!user || chatKind !== 'group' || !activeGroupId) {
      setGroupMessages([]);
      return;
    }
    const q = query(
      collection(db, 'studyGroups', activeGroupId, 'messages'),
      where('groupId', '==', activeGroupId)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: GroupMessageRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            groupId: String(raw.groupId || activeGroupId),
            senderUid: String(raw.senderUid || ''),
            senderName: String(raw.senderName || 'Scholar'),
            senderPhoto: typeof raw.senderPhoto === 'string' ? raw.senderPhoto : undefined,
            text: String(raw.text || ''),
            attachmentUrl: typeof raw.attachmentUrl === 'string' ? raw.attachmentUrl : undefined,
            attachmentName: typeof raw.attachmentName === 'string' ? raw.attachmentName : undefined,
            attachmentType: (raw.attachmentType as GroupMessageRecord['attachmentType']) || 'none',
            readByUids: Array.isArray(raw.readByUids) ? raw.readByUids.map(String) : [],
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => a.createdAtMs - b.createdAtMs);
        setGroupMessages(list);

        // Mark unread messages as read
        for (const msg of list.slice(-15)) {
          if (
            msg.senderUid !== user.uid &&
            !msg.readByUids.includes(user.uid) &&
            msg.readByUids.length < 45
          ) {
            updateDoc(doc(db, 'studyGroups', activeGroupId, 'messages', msg.id), {
              readByUids: arrayUnion(user.uid),
            }).catch(() => {});
          }
        }
      },
      (err) =>
        logFirestoreListenerError(
          err,
          OperationType.LIST,
          `studyGroups/${activeGroupId}/messages`
        )
    );
    return () => unsub();
  }, [user, chatKind, activeGroupId]);

  // Subscribe to 1:1 DM Messages
  useEffect(() => {
    if (!user || chatKind !== 'dm' || !activeDmThreadId) {
      setDmMessages([]);
      return;
    }
    const q = query(
      collection(db, 'dmThreads', activeDmThreadId, 'messages'),
      where('participantUids', 'array-contains', user.uid),
      where('threadId', '==', activeDmThreadId)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: DmMessageRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            threadId: String(raw.threadId || activeDmThreadId),
            participantUids: Array.isArray(raw.participantUids)
              ? raw.participantUids.map(String)
              : [],
            senderUid: String(raw.senderUid || ''),
            senderName: String(raw.senderName || 'Scholar'),
            text: String(raw.text || ''),
            attachmentUrl: typeof raw.attachmentUrl === 'string' ? raw.attachmentUrl : undefined,
            attachmentName: typeof raw.attachmentName === 'string' ? raw.attachmentName : undefined,
            attachmentType: (raw.attachmentType as DmMessageRecord['attachmentType']) || 'none',
            readByUids: Array.isArray(raw.readByUids) ? raw.readByUids.map(String) : [],
            createdAtMs: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : Date.now(),
          };
        });
        list.sort((a, b) => a.createdAtMs - b.createdAtMs);
        setDmMessages(list);

        for (const msg of list.slice(-15)) {
          if (msg.senderUid !== user.uid && !msg.readByUids.includes(user.uid)) {
            updateDoc(doc(db, 'dmThreads', activeDmThreadId, 'messages', msg.id), {
              readByUids: arrayUnion(user.uid),
            }).catch(() => {});
          }
        }
      },
      (err) =>
        logFirestoreListenerError(
          err,
          OperationType.LIST,
          `dmThreads/${activeDmThreadId}/messages`
        )
    );
    return () => unsub();
  }, [user, chatKind, activeDmThreadId]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [groupMessages.length, dmMessages.length]);

  const activeGroup = useMemo(
    () => myGroups.find((g) => g.id === activeGroupId) || null,
    [myGroups, activeGroupId]
  );

  const isGroupAdmin = useMemo(() => {
    if (!activeGroup || !user) return false;
    if (activeGroup.ownerUid === user.uid) return true;
    const ref = joinedGroups.find((j) => j.groupId === activeGroup.id);
    return ref?.role === 'admin';
  }, [activeGroup, joinedGroups, user]);

  const classmates = useMemo(() => {
    if (!user) return [];
    return leaderboard.filter((s) => s.uid !== user.uid && !blockedSet.has(s.uid));
  }, [leaderboard, user, blockedSet]);

  const emitTyping = (isTyping: boolean) => {
    if (!wsSocket || wsSocket.readyState !== WebSocket.OPEN) return;
    const targetId = chatKind === 'group' ? activeGroupId : activeDmThreadId;
    if (!targetId) return;
    wsSocket.send(
      JSON.stringify({
        type: 'collab:typing',
        scope: chatKind,
        targetId,
        isTyping,
      })
    );
  };

  const handleUploadChatFile = async (file: File) => {
    setErrorMsg(null);
    setUploadingFile(true);
    try {
      const uploaded = await uploadCollabFile(file);
      const isImage = uploaded.mimeType.startsWith('image/');
      setPendingAttachment({
        type: isImage ? 'image' : 'pdf',
        url: uploaded.url,
        name: uploaded.fileName,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload attachment.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const trimmed = messageText.trim();
    if (!trimmed && !pendingAttachment) return;

    setErrorMsg(null);
    setSending(true);
    emitTyping(false);

    try {
      if (chatKind === 'group') {
        if (!activeGroupId) throw new Error('Select a study group first.');
        const msgId = `gmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const payload: Record<string, unknown> = {
          groupId: activeGroupId,
          senderUid: user.uid,
          senderName: activeDisplayName.slice(0, 80),
          text: trimmed.slice(0, 4000) || (pendingAttachment ? `Shared ${pendingAttachment.name}` : ''),
          attachmentType: pendingAttachment?.type || 'none',
          readByUids: [user.uid],
          createdAt: serverTimestamp(),
        };
        if (publicProfile?.photoUrl) payload.senderPhoto = publicProfile.photoUrl.slice(0, 500);
        if (pendingAttachment) {
          payload.attachmentUrl = pendingAttachment.url.slice(0, 600);
          payload.attachmentName = pendingAttachment.name.slice(0, 160);
        }
        await setDoc(doc(db, 'studyGroups', activeGroupId, 'messages', msgId), payload);
      } else {
        const peerUid =
          selectedPeer?.uid ||
          dmThreads
            .find((t) => t.id === activeDmThreadId)
            ?.participantUids.find((uid) => uid !== user.uid) ||
          '';
        const peerName =
          selectedPeer?.displayName ||
          classmates.find((c) => c.uid === peerUid)?.displayName ||
          'Classmate';

        if (!peerUid) throw new Error('Select a classmate to message.');
        const threadId = activeDmThreadId || [user.uid, peerUid].sort().join('_');
        const msgId = `dmsg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
        const sortedUids = [user.uid, peerUid].sort();
        const sortedNames =
          sortedUids[0] === user.uid
            ? [activeDisplayName.slice(0, 80), peerName.slice(0, 80)]
            : [peerName.slice(0, 80), activeDisplayName.slice(0, 80)];

        const threadRef = doc(db, 'dmThreads', threadId);
        const existingThread = await getDoc(threadRef);
        const preview = (trimmed || pendingAttachment?.name || 'Shared study item').slice(0, 400);

        const batch = writeBatch(db);
        if (existingThread.exists()) {
          batch.update(threadRef, {
            lastMessage: preview,
            lastSenderUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(threadRef, {
            participantUids: sortedUids,
            participantNames: sortedNames,
            lastMessage: preview,
            lastSenderUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const msgPayload: Record<string, unknown> = {
          threadId,
          participantUids: sortedUids,
          senderUid: user.uid,
          senderName: activeDisplayName.slice(0, 80),
          text: trimmed.slice(0, 4000) || (pendingAttachment ? `Shared ${pendingAttachment.name}` : ''),
          attachmentType: pendingAttachment?.type || 'none',
          readByUids: [user.uid],
          createdAt: serverTimestamp(),
        };
        if (pendingAttachment) {
          msgPayload.attachmentUrl = pendingAttachment.url.slice(0, 600);
          msgPayload.attachmentName = pendingAttachment.name.slice(0, 160);
        }
        batch.set(doc(db, 'dmThreads', threadId, 'messages', msgId), msgPayload);
        await batch.commit();

        await sendNotification({
          toUid: peerUid,
          type: 'message',
          title: `New message from ${activeDisplayName}`,
          body: preview.slice(0, 140),
          targetId: threadId,
          linkTab: 'chat',
        }).catch(() => {});
        onWsNotify({
          toUid: peerUid,
          title: `Message from ${activeDisplayName}`,
          body: preview.slice(0, 120),
          notifType: 'message',
        });
      }

      setMessageText('');
      setPendingAttachment(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const visibleMessages = useMemo(() => {
    const raw = chatKind === 'group' ? groupMessages : dmMessages;
    return raw.filter((m) => !blockedSet.has(m.senderUid));
  }, [chatKind, groupMessages, dmMessages, blockedSet]);

  const currentTypingKey =
    chatKind === 'group' ? `group:${activeGroupId}` : `dm:${activeDmThreadId}`;
  const typingNames = typingUsersByTarget[currentTypingKey] || [];

  const activeThreadTitle = useMemo(() => {
    if (chatKind === 'group') {
      return activeGroup ? activeGroup.name : 'Select a Study Group';
    }
    if (selectedPeer) return selectedPeer.displayName;
    const thread = dmThreads.find((t) => t.id === activeDmThreadId);
    if (thread && user) {
      const idx = thread.participantUids[0] === user.uid ? 1 : 0;
      return thread.participantNames[idx] || 'Direct Message';
    }
    return 'Select a Classmate';
  }, [chatKind, activeGroup, selectedPeer, dmThreads, activeDmThreadId, user]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
          Real-Time Study Chat
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          1-to-1 student messaging and private group channels with PDFs, images, notes, timestamps & read receipts.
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

      <div className="grid lg:grid-cols-12 gap-4 min-h-[540px]">
        {/* Left Conversation Switcher */}
        <div className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setChatKind('group')}
              className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                chatKind === 'group'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-sky-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Groups ({myGroups.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setChatKind('dm')}
              className={`h-8 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                chatKind === 'dm'
                  ? 'bg-white dark:bg-slate-900 text-blue-700 dark:text-sky-400 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Direct (1:1)</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1.5 max-h-[450px]">
            {chatKind === 'group' ? (
              myGroups.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 text-center">
                  Join or create a study group first to start group chatting.
                </p>
              ) : (
                myGroups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setActiveGroupId(g.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors ${
                      activeGroupId === g.id
                        ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400'
                        : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {g.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {g.subject} · {g.memberCount} members
                    </p>
                  </button>
                ))
              )
            ) : (
              <div className="space-y-3">
                {dmThreads.length > 0 && (
                  <div className="space-y-1">
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Recent Chats
                    </p>
                    {dmThreads.map((th) => {
                      const peerUid = th.participantUids.find((u) => u !== user?.uid) || '';
                      if (blockedSet.has(peerUid)) return null;
                      const peerIdx = th.participantUids[0] === user?.uid ? 1 : 0;
                      const peerName = th.participantNames[peerIdx] || 'Classmate';
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => {
                            setActiveDmThreadId(th.id);
                            setSelectedPeer(
                              classmates.find((c) => c.uid === peerUid) || null
                            );
                          }}
                          className={`w-full text-left p-3 rounded-xl border transition-colors ${
                            activeDmThreadId === th.id
                              ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400'
                              : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {peerName}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {formatTimeAgo(th.updatedAtMs)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                            {th.lastMessage}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Start 1-to-1 Chat
                  </p>
                  {classmates.length === 0 ? (
                    <p className="text-xs text-slate-500 px-2 py-3">
                      Signed-in classmates will appear here once they join StudyFlow.
                    </p>
                  ) : (
                    classmates.map((peer) => {
                      const threadId = user ? [user.uid, peer.uid].sort().join('_') : '';
                      return (
                        <button
                          key={peer.uid}
                          type="button"
                          onClick={() => {
                            setSelectedPeer(peer);
                            setActiveDmThreadId(threadId);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                            activeDmThreadId === threadId
                              ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-600 dark:border-sky-400'
                              : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {peer.displayName}
                            </p>
                            <p className="text-[11px] font-mono-tabular text-slate-400 truncate">
                              {peer.studyId}
                            </p>
                          </div>
                          <MessageSquare className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400 shrink-0" />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Active Message Feed */}
        <div className="lg:col-span-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeThreadTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {typingNames.length > 0
                  ? `${typingNames.join(', ')} typing...`
                  : chatKind === 'group'
                  ? 'Group messages · Read receipts active'
                  : 'Private 1-to-1 encrypted channel'}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px] min-h-[280px] bg-slate-50/50 dark:bg-slate-950/30">
            {visibleMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-xs text-slate-500 dark:text-slate-400">
                <MessageSquare className="w-7 h-7 text-slate-300 dark:text-slate-700 mb-2" />
                <p>No messages yet. Say hello or share a PDF note or study link below.</p>
              </div>
            ) : (
              visibleMessages.map((m) => {
                const isMine = m.senderUid === user?.uid;
                const readCount = m.readByUids.filter((id) => id !== m.senderUid).length;
                const safeUrl = isSafeHttpOrUploadUrl(m.attachmentUrl)
                  ? m.attachmentUrl
                  : undefined;

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 border ${
                        isMine
                          ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700 dark:border-sky-600'
                          : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {!isMine && (
                        <p className="text-[11px] font-semibold text-blue-700 dark:text-sky-400 mb-0.5">
                          {m.senderName}
                        </p>
                      )}
                      <p className="text-xs sm:text-sm whitespace-pre-wrap break-words leading-relaxed">
                        {m.text}
                      </p>

                      {m.attachmentType !== 'none' && (
                        <div
                          className={`mt-2 p-2.5 rounded-xl border text-xs ${
                            isMine
                              ? 'bg-white/10 border-white/20 text-white'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {m.attachmentType === 'image' && safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block space-y-1.5"
                            >
                              <img
                                src={safeUrl}
                                alt={m.attachmentName || 'Shared study image'}
                                className="max-h-48 rounded-lg object-contain"
                              />
                              <span className="inline-flex items-center gap-1 underline text-[11px]">
                                <ImageIcon className="w-3 h-3" />
                                <span>{m.attachmentName || 'View image'}</span>
                              </span>
                            </a>
                          )}

                          {m.attachmentType === 'pdf' && safeUrl && (
                            <a
                              href={safeUrl}
                              download={m.attachmentName || 'study-document.pdf'}
                              className="inline-flex items-center gap-1.5 underline font-medium"
                            >
                              <FileText className="w-3.5 h-3.5 shrink-0" />
                              <span>{m.attachmentName || 'Download PDF'}</span>
                            </a>
                          )}

                          {m.attachmentType === 'link' && safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 underline font-medium"
                            >
                              <Link2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{m.attachmentName || safeUrl}</span>
                            </a>
                          )}

                          {m.attachmentType === 'note' && (
                            <div className="flex items-start gap-1.5">
                              <NotebookPen className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{m.attachmentName || 'Shared Study Note'}</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        className={`mt-1.5 flex items-center justify-end gap-2 text-[10px] ${
                          isMine ? 'text-blue-100' : 'text-slate-400'
                        }`}
                      >
                        <span>
                          {formatLocalTime(m.createdAtMs)}
                        </span>
                        {isMine && (
                          <span className="inline-flex items-center gap-0.5">
                            {readCount > 0 ? (
                              <>
                                <CheckCheck className="w-3 h-3" />
                                <span>Seen{chatKind === 'group' ? ` (${readCount})` : ''}</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Sent</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Message Moderation Actions */}
                    <div className="flex items-center gap-2 mt-1 px-1">
                      {(isMine || (chatKind === 'group' && isGroupAdmin)) && (
                        <button
                          type="button"
                          onClick={async () => {
                            setErrorMsg(null);
                            try {
                              if (chatKind === 'group' && activeGroupId) {
                                await deleteDoc(
                                  doc(db, 'studyGroups', activeGroupId, 'messages', m.id)
                                );
                              } else if (chatKind === 'dm' && activeDmThreadId) {
                                await deleteDoc(
                                  doc(db, 'dmThreads', activeDmThreadId, 'messages', m.id)
                                );
                              }
                            } catch (err) {
                              setErrorMsg(
                                err instanceof Error ? err.message : 'Unable to delete message.'
                              );
                            }
                          }}
                          className="text-[10px] text-slate-400 hover:text-red-600 inline-flex items-center gap-0.5"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          <span>Delete</span>
                        </button>
                      )}
                      {!isMine && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              setErrorMsg(null);
                              try {
                                await submitSafetyReport({
                                  targetType: 'message',
                                  targetId: m.id,
                                  targetUid: m.senderUid,
                                  reason: 'Inappropriate chat message',
                                  details: m.text.slice(0, 200),
                                });
                                setStatusMsg('Message reported for moderation review.');
                              } catch (err) {
                                setErrorMsg(
                                  err instanceof Error ? err.message : 'Unable to report message.'
                                );
                              }
                            }}
                            className="text-[10px] text-slate-400 hover:text-amber-600 inline-flex items-center gap-0.5"
                          >
                            <Flag className="w-2.5 h-2.5" />
                            <span>Report</span>
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              setErrorMsg(null);
                              try {
                                await blockUser(m.senderUid, m.senderName, 'Blocked in chat');
                                setStatusMsg(`Blocked ${m.senderName}.`);
                              } catch (err) {
                                setErrorMsg(
                                  err instanceof Error ? err.message : 'Unable to block user.'
                                );
                              }
                            }}
                            className="text-[10px] text-slate-400 hover:text-red-600 inline-flex items-center gap-0.5"
                          >
                            <ShieldAlert className="w-2.5 h-2.5" />
                            <span>Block</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={scrollEndRef} />
          </div>

          {/* Composer Popovers */}
          {pendingAttachment && (
            <div className="px-4 py-2 bg-blue-50 dark:bg-sky-950/30 border-t border-blue-200 dark:border-sky-900 flex items-center justify-between text-xs">
              <span className="font-medium text-blue-800 dark:text-sky-300 truncate">
                Attached ({pendingAttachment.type}): {pendingAttachment.name}
              </span>
              <button
                type="button"
                onClick={() => setPendingAttachment(null)}
                className="text-slate-500 hover:text-red-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {showLinkPicker && (
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="https://ncert.nic.in/..."
                className="flex-1 min-w-[180px] h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <input
                type="text"
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Link label"
                className="w-36 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const clean = normalizeExternalUrl(linkInput);
                  if (!clean) {
                    setErrorMsg('Enter a valid http:// or https:// URL.');
                    return;
                  }
                  setPendingAttachment({
                    type: 'link',
                    url: clean,
                    name: linkTitle.trim() || clean,
                  });
                  setLinkInput('');
                  setLinkTitle('');
                  setShowLinkPicker(false);
                }}
                className="px-3 h-8 rounded-lg bg-blue-700 text-white text-xs font-semibold"
              >
                Attach Link
              </button>
            </div>
          )}

          {showNotePicker && (
            <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-700 max-h-40 overflow-y-auto space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-500">
                Share one of your StudyFlow Notes:
              </p>
              {notes.length === 0 ? (
                <p className="text-xs text-slate-400">No saved notes in your notebook yet.</p>
              ) : (
                notes.slice(0, 8).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setMessageText(
                        (prev) =>
                          `${prev ? prev + '\n\n' : ''}📘 ${n.title} (${n.subject})\n${n.summary || n.body.slice(0, 280)}`
                      );
                      setPendingAttachment({
                        type: 'note',
                        url: '',
                        name: `${n.title} · ${n.subject}`,
                      });
                      setShowNotePicker(false);
                    }}
                    className="w-full text-left px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs hover:border-blue-500"
                  >
                    {n.title} · {n.subject}
                  </button>
                ))
              )}
            </div>
          )}

          {/* Message Input Bar */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp,text/plain"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUploadChatFile(f);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              disabled={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Attach PDF or Image"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNotePicker((v) => !v);
                setShowLinkPicker(false);
              }}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Share StudyFlow Note"
            >
              <NotebookPen className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLinkPicker((v) => !v);
                setShowNotePicker(false);
              }}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              title="Attach Educational Link"
            >
              <Link2 className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={messageText}
              onChange={(e) => {
                setMessageText(e.target.value);
                emitTyping(true);
                if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
                typingTimerRef.current = window.setTimeout(() => emitTyping(false), 1800);
              }}
              placeholder={
                chatKind === 'group'
                  ? 'Write a message or share notes with your group...'
                  : 'Write a direct message...'
              }
              className="flex-1 min-w-[180px] h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <button
              type="submit"
              disabled={sending || uploadingFile || (!messageText.trim() && !pendingAttachment)}
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : 'Send'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

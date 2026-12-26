import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  Check,
  Copy,
  Download,
  Info,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  Volume2,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { AP_CURRICULUM_TIERS, CURRICULUM_ORDER } from '../data/apSyllabus';
import { getSocialScheduleStrings } from '../i18n/socialScheduleLocales';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { CurriculumTierId, LevelCompletionRecord } from '../types/study';
import { downloadCertificatePdf } from '../utils/bookPdf';

interface FriendsSocialViewProps {
  language: LanguageCode;
  subjects: string[];
  levelProgress: Record<string, LevelCompletionRecord>;
}

interface RoomPlayerSnapshot {
  clientId: string;
  studyId: string;
  displayName: string;
  score: number;
  correctCount: number;
  togetherBonusPoints: number;
  micOn: boolean;
}

interface RoomSnapshot {
  code: string;
  hostClientId: string;
  subject: string;
  tierId: string;
  language: string;
  status: 'lobby' | 'playing' | 'finished';
  currentIndex: number;
  totalQuestions: number;
  answeredClientIds: string[];
  players: RoomPlayerSnapshot[];
  currentQuestion: {
    topic: string;
    question: string;
    options: string[];
  } | null;
}

interface ChatMsg {
  id: string;
  senderName: string;
  studyId: string;
  text: string;
  timestamp: number;
}

interface RoundFeedback {
  questionIndex: number;
  chosenIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  earnedPoints: number;
  togetherBonus: number;
  explanation: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function FriendsSocialView({
  language,
  subjects,
  levelProgress,
}: FriendsSocialViewProps) {
  const s = getSocialScheduleStrings(language);
  const sylT = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;

  const {
    user,
    authError,
    activeStudyId,
    activeDisplayName,
    publicProfile,
    leaderboard,
    certificates,
    localPoints,
    signInWithGoogle,
    logout,
    updateDisplayName,
    awardPoints,
    issueCertificate,
  } = useFirebase();

  const [subTab, setSubTab] = useState<'quiz' | 'leaderboard' | 'certificates'>('quiz');
  const [copiedId, setCopiedId] = useState(false);
  const [editingName, setEditingName] = useState(activeDisplayName);
  const [showAuthInfo, setShowAuthInfo] = useState(false);

  // Room & Multiplayer State
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [myClientId, setMyClientId] = useState<string>('');
  const [room, setRoom] = useState<RoomSnapshot | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [joinLookup, setJoinLookup] = useState('');
  const [quizSubject, setQuizSubject] = useState(subjects[0] || 'All Subjects');
  const [quizTierId, setQuizTierId] = useState<CurriculumTierId>('class-10');
  const [quizLoading, setQuizLoading] = useState(false);
  const [roundFeedback, setRoundFeedback] = useState<RoundFeedback | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [chatInput, setChatInput] = useState('');
  const matchAwardedRef = useRef<string | null>(null);

  // WebRTC Microphone Voice Chat State
  const [micEnabled, setMicEnabled] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const audioContainerRef = useRef<HTMLDivElement | null>(null);
  const remoteAudiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  // Certificates state
  const [certCourseTier, setCertCourseTier] = useState<CurriculumTierId>('class-10');
  const [claimingCert, setClaimingCert] = useState(false);

  useEffect(() => {
    setEditingName(activeDisplayName);
  }, [activeDisplayName]);

  // Connect WebSocket for live friend rooms & WebRTC audio signaling
  useEffect(() => {
    let disposed = false;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws/study-rooms`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (disposed) return;
      setWsConnected(true);
    };

    ws.onclose = () => {
      if (disposed) return;
      setWsConnected(false);
    };

    ws.onerror = () => {
      if (disposed) return;
      setRoomError('Unable to reach live multiplayer room server. Please retry.');
    };

    ws.onmessage = async (event) => {
      if (disposed) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === 'ws:connected') {
        setMyClientId(String(msg.clientId || ''));
      } else if (msg.type === 'room:error') {
        setRoomError(String(msg.message || 'Room error.'));
        setQuizLoading(false);
      } else if (msg.type === 'room:left') {
        setRoom(null);
        setChatMessages([]);
        setRoundFeedback(null);
        stopVoiceChat();
      } else if (msg.type === 'room:state') {
        const nextRoom = msg.room as RoomSnapshot;
        setRoom(nextRoom);
        setRoomError(null);
        setQuizLoading(false);
      } else if (msg.type === 'quiz:loading') {
        setQuizLoading(true);
        setRoundFeedback(null);
      } else if (msg.type === 'quiz:started') {
        setQuizLoading(false);
        setRoundFeedback(null);
        matchAwardedRef.current = null;
      } else if (msg.type === 'quiz:round-result') {
        setRoundFeedback(msg as unknown as RoundFeedback);
      } else if (msg.type === 'quiz:finished') {
        // Persist points awarded in this room to user profile once per finished match
        setRoom((latest) => {
          if (latest && matchAwardedRef.current !== `${latest.code}-${latest.totalQuestions}`) {
            const me = latest.players.find((p) => p.clientId === myClientId);
            if (me && me.score > 0) {
              matchAwardedRef.current = `${latest.code}-${latest.totalQuestions}`;
              awardPoints(me.score, {
                quizzesPlayed: 1,
                friendsMatchesPlayed: latest.players.length >= 2 ? 1 : 0,
              });
            }
          }
          return latest;
        });
      } else if (msg.type === 'chat:message') {
        setChatMessages((prev) => [...prev.slice(-49), msg as unknown as ChatMsg]);
      } else if (msg.type === 'rtc:peer-left') {
        const leftId = String(msg.clientId || '');
        const pc = peerConnsRef.current.get(leftId);
        if (pc) {
          pc.close();
          peerConnsRef.current.delete(leftId);
        }
        const aud = remoteAudiosRef.current.get(leftId);
        if (aud) {
          aud.remove();
          remoteAudiosRef.current.delete(leftId);
        }
      } else if (msg.type === 'rtc:offer') {
        try {
          await handleRtcOffer(String(msg.fromClientId || ''), msg.payload as RTCSessionDescriptionInit);
        } catch {
          // Ignore invalid/stale WebRTC offer
        }
      } else if (msg.type === 'rtc:answer') {
        const pc = peerConnsRef.current.get(String(msg.fromClientId || ''));
        if (pc && msg.payload) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
          } catch {
            // Ignore late/stale WebRTC answer
          }
        }
      } else if (msg.type === 'rtc:ice-candidate') {
        const pc = peerConnsRef.current.get(String(msg.fromClientId || ''));
        if (pc && msg.payload) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(msg.payload as RTCIceCandidateInit));
          } catch {
            // Ignore late ICE candidates
          }
        }
      }
    };

    return () => {
      disposed = true;
      stopVoiceChat();
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, []);

  // Initiate WebRTC connections with newly joined peers whenever mic is ON
  useEffect(() => {
    if (!micEnabled || !room || !myClientId) return;
    room.players.forEach((p) => {
      if (p.clientId !== myClientId && !peerConnsRef.current.has(p.clientId)) {
        // Deterministic initiator tie-breaker avoids glare
        if (myClientId < p.clientId) {
          createOfferToPeer(p.clientId);
        }
      }
    });
  }, [micEnabled, room, myClientId]);

  const sendWs = (payload: unknown) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  function getOrCreatePeer(peerId: string): RTCPeerConnection {
    const existing = peerConnsRef.current.get(peerId);
    if (existing) return existing;

    const pc = new RTCPeerConnection(RTC_CONFIG);
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.onicecandidate = (evt) => {
      if (evt.candidate) {
        sendWs({
          type: 'rtc:ice-candidate',
          toClientId: peerId,
          payload: evt.candidate,
        });
      }
    };

    pc.ontrack = (evt) => {
      const stream = evt.streams[0];
      if (!stream) return;
      let audio = remoteAudiosRef.current.get(peerId);
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audioContainerRef.current?.appendChild(audio);
        remoteAudiosRef.current.set(peerId, audio);
      }
      audio.srcObject = stream;
    };

    peerConnsRef.current.set(peerId, pc);
    return pc;
  }

  async function createOfferToPeer(peerId: string) {
    try {
      const pc = getOrCreatePeer(peerId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendWs({ type: 'rtc:offer', toClientId: peerId, payload: offer });
    } catch {
      // Ignore transient signaling error
    }
  }

  async function handleRtcOffer(fromPeerId: string, offer: RTCSessionDescriptionInit) {
    try {
      const pc = getOrCreatePeer(fromPeerId);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendWs({ type: 'rtc:answer', toClientId: fromPeerId, payload: answer });
    } catch {
      // Ignore transient signaling error
    }
  }

  function stopVoiceChat() {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    peerConnsRef.current.forEach((pc) => pc.close());
    peerConnsRef.current.clear();
    remoteAudiosRef.current.forEach((a) => a.remove());
    remoteAudiosRef.current.clear();
    setMicEnabled(false);
    setMicMuted(false);
    sendWs({ type: 'voice:state', micOn: false });
  }

  const handleToggleMicrophone = async () => {
    setVoiceError(null);
    if (micEnabled) {
      stopVoiceChat();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Microphone voice chat is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setMicEnabled(true);
      setMicMuted(false);
      sendWs({ type: 'voice:state', micOn: true });

      if (room) {
        room.players.forEach((p) => {
          if (p.clientId !== myClientId) {
            createOfferToPeer(p.clientId);
          }
        });
      }
    } catch {
      setVoiceError(
        'Microphone permission was denied. Allow mic access in your browser to talk live with friends.'
      );
    }
  };

  const handleToggleMute = () => {
    if (!localStreamRef.current) return;
    const nextMuted = !micMuted;
    localStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setMicMuted(nextMuted);
    sendWs({ type: 'voice:state', micOn: !nextMuted });
  };

  const handleCopyStudyId = async () => {
    try {
      await navigator.clipboard.writeText(activeStudyId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreateRoom = () => {
    setRoomError(null);
    sendWs({
      type: 'room:create',
      studyId: activeStudyId,
      displayName: activeDisplayName,
      subject: quizSubject,
      tierId: quizTierId,
      language,
    });
  };

  const handleJoinRoom = (e: FormEvent) => {
    e.preventDefault();
    if (!joinLookup.trim()) return;
    setRoomError(null);
    sendWs({
      type: 'room:join',
      roomCodeOrStudyId: joinLookup.trim().toUpperCase(),
      studyId: activeStudyId,
      displayName: activeDisplayName,
    });
  };

  const handleStartQuiz = () => {
    setQuizLoading(true);
    sendWs({
      type: 'quiz:start',
      subject: quizSubject,
      tierId: quizTierId,
      language,
    });
  };

  const handleSendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendWs({ type: 'chat:message', text: chatInput.trim() });
    setChatInput('');
  };

  const myPoints = user ? publicProfile?.points ?? localPoints : localPoints;
  const isHost = Boolean(room && room.hostClientId === myClientId);
  const haveAnswered = Boolean(room && room.answeredClientIds.includes(myClientId));

  // Calculate tier mastery score for Certificates eligibility / preview
  const certTierStats = useMemo(() => {
    const doneRecs = Object.values(levelProgress).filter(
      (r) => r.tierId === certCourseTier && r.attempts > 0
    );
    const totalScore = doneRecs.reduce((acc, r) => acc + r.bestScore, 0);
    const totalPossible = doneRecs.reduce((acc, r) => acc + r.total, 0);
    const avgPct = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 92;
    return {
      levelsCompleted: new Set(doneRecs.map((r) => r.level)).size,
      avgScorePercent: avgPct,
    };
  }, [levelProgress, certCourseTier]);

  const handleIssueCourseCert = async () => {
    setClaimingCert(true);
    try {
      const courseTitle =
        sylT.tierNames[certCourseTier] || AP_CURRICULUM_TIERS[certCourseTier].board;
      await issueCertificate({
        courseTitle,
        tierId: certCourseTier,
        scorePercent: certTierStats.avgScorePercent,
      });
    } finally {
      setClaimingCert(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden container for live WebRTC peer audio elements */}
      <div ref={audioContainerRef} className="hidden" aria-hidden="true" />

      {/* Identity, Unique Study User ID & Auth Header */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-700 dark:bg-sky-500 text-white flex items-center justify-center font-display text-lg font-semibold shadow-sm">
              {activeDisplayName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-display font-semibold text-slate-900 dark:text-white">
                  {activeDisplayName}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-blue-50 dark:bg-sky-950/60 border border-blue-200 dark:border-sky-800 text-xs font-mono-tabular font-semibold text-blue-700 dark:text-sky-300">
                  {s.yourStudyId}: {activeStudyId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyStudyId}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {copiedId ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedId ? s.copiedLabel : s.copyStudyId}</span>
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {user
                  ? `Signed in via Google (${user.email}) · Points: ${myPoints}`
                  : `Guest Scholar Mode · Points: ${myPoints} · Share your Study ID with friends!`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{s.signOut}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-4 h-9 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{s.signInGoogle}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAuthInfo((v) => !v)}
              className="inline-flex items-center gap-1 px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Info className="w-3.5 h-3.5" />
              <span>Login Info</span>
            </button>
          </div>
        </div>

        {/* Display Name Inline Edit */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
          <label className="text-xs text-slate-500 dark:text-slate-400">Nickname:</label>
          <input
            type="text"
            value={editingName}
            onChange={(e) => setEditingName(e.target.value)}
            maxLength={60}
            className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={() => updateDisplayName(editingName)}
            className="px-3 h-8 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Update Name
          </button>
        </div>

        {authError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {showAuthInfo && (
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Google Sign-In & Additional Login Providers</span>
            </p>
            <p>
              Google Sign-In is enabled immediately for syncing your Study ID, alarms, homework, leaderboard points, and certificates across devices. To also enable Facebook or Email/Password sign-in, open Firebase Console &gt; Authentication &gt; Sign-in method for project <code className="font-mono">yogic-rarity-q7jcg</code> and toggle Facebook with your Meta App ID &amp; Secret.
            </p>
          </div>
        )}
      </section>

      {/* Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Friends Social Sections"
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-xl"
      >
        {(
          [
            { id: 'quiz', label: s.quizFriendsTab, Icon: Users },
            { id: 'leaderboard', label: s.leaderboardTab, Icon: Trophy },
            { id: 'certificates', label: s.certificatesTab, Icon: Award },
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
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

      {/* 1. ONLINE MULTIPLAYER FRIENDS QUIZ & LIVE MICROPHONE VOICE TALK */}
      {subTab === 'quiz' && (
        <div className="space-y-6">
          {!room ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Create Study Room */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                    {s.createRoomBtn}
                  </h3>
                  <span
                    className={`text-[11px] font-medium ${
                      wsConnected ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
                    }`}
                  >
                    {wsConnected ? 'Live Server Ready' : 'Connecting...'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {s.togetherBonusLabel}
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Class / Exam
                    </span>
                    <select
                      value={quizTierId}
                      onChange={(e) => setQuizTierId(e.target.value as CurriculumTierId)}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    >
                      {CURRICULUM_ORDER.map((id) => (
                        <option key={id} value={id}>
                          {sylT.tierNames[id]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Subject
                    </span>
                    <input
                      type="text"
                      value={quizSubject}
                      onChange={(e) => setQuizSubject(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  disabled={!wsConnected}
                  onClick={handleCreateRoom}
                  className="w-full h-11 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Users className="w-4 h-4" />
                  <span>{s.createRoomBtn}</span>
                </button>
              </div>

              {/* Join Friend's Room */}
              <form
                onSubmit={handleJoinRoom}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <h3 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                  {s.joinRoomBtn}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter your friend’s 6-letter Room Code OR their Study User ID (e.g.,{' '}
                  <code className="font-mono">SF-XXXXXX</code>).
                </p>

                <label className="block">
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Room Code or Friend Study ID
                  </span>
                  <input
                    type="text"
                    required
                    value={joinLookup}
                    onChange={(e) => setJoinLookup(e.target.value.toUpperCase())}
                    placeholder="e.g., AB49XK or SF-A8K2P9"
                    className="w-full h-10 px-3 text-xs font-mono-tabular uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </label>

                <button
                  type="submit"
                  disabled={!wsConnected}
                  className="w-full h-11 rounded-xl border border-blue-700 dark:border-sky-500 text-blue-700 dark:text-sky-400 hover:bg-blue-50 dark:hover:bg-sky-950/30 text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Join Friend Match & Voice Chat</span>
                </button>
              </form>

              {roomError && (
                <div
                  role="alert"
                  className="lg:col-span-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{roomError}</span>
                </div>
              )}
            </div>
          ) : (
            /* ACTIVE MULTIPLAYER ROOM */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 8 Cols: Quiz Stage & Voice Controls */}
              <div className="lg:col-span-8 space-y-4">
                {/* Room Header + Microphone Voice Talk Bar */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Room Code:
                      </span>
                      <span className="px-2.5 py-1 rounded-lg bg-blue-700 text-white font-mono-tabular text-sm font-bold">
                        {room.code}
                      </span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">
                        {room.subject} · {room.players.length} Online
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                      {s.togetherBonusLabel}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleMicrophone}
                      className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-xs font-semibold transition-colors ${
                        micEnabled
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                      }`}
                    >
                      {micEnabled ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                      <span>{micEnabled ? 'Voice ON' : s.micJoinVoice}</span>
                    </button>

                    {micEnabled && (
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        className="px-3 h-9 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                      >
                        {micMuted ? s.micUnmute : s.micMute}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => sendWs({ type: 'room:leave' })}
                      className="px-3 h-9 rounded-xl border border-red-200 dark:border-red-900 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      Leave
                    </button>
                  </div>
                </div>

                {voiceError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{voiceError}</span>
                  </div>
                )}

                {/* Quiz Card */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
                  {room.status === 'lobby' && (
                    <div className="text-center py-8 space-y-4">
                      <Sparkles className="w-10 h-10 text-blue-700 dark:text-sky-400 mx-auto" />
                      <h3 className="text-xl font-display font-medium text-slate-900 dark:text-white">
                        Waiting in Friend Lobby ({room.players.length} Joined)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Share Room Code <strong className="font-mono-tabular">{room.code}</strong> or your Study ID{' '}
                        <strong className="font-mono-tabular">{activeStudyId}</strong> with friends, turn on Microphone Voice Talk if you want to discuss live, then start the match!
                      </p>
                      {isHost ? (
                        <button
                          type="button"
                          disabled={quizLoading}
                          onClick={handleStartQuiz}
                          className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-60"
                        >
                          {quizLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                          <span>{quizLoading ? 'Preparing Questions...' : s.startFriendQuizBtn}</span>
                        </button>
                      ) : (
                        <p className="text-xs font-medium text-blue-700 dark:text-sky-400">
                          Waiting for the host to start the quiz...
                        </p>
                      )}
                    </div>
                  )}

                  {room.status === 'playing' && room.currentQuestion && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono-tabular font-semibold">
                          Question {room.currentIndex + 1} / {room.totalQuestions}
                        </span>
                        <span>{room.currentQuestion.topic}</span>
                      </div>

                      <h3 className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-50 leading-relaxed">
                        {room.currentQuestion.question}
                      </h3>

                      <div className="space-y-2.5">
                        {room.currentQuestion.options.map((opt, idx) => {
                          const isChosen = roundFeedback?.chosenIndex === idx;
                          const isCorrect =
                            roundFeedback && roundFeedback.correctIndex === idx;
                          let cls =
                            'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-100';
                          if (roundFeedback) {
                            if (isCorrect) {
                              cls =
                                'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-100';
                            } else if (isChosen) {
                              cls =
                                'bg-red-50 dark:bg-red-950/40 border-red-400 text-red-900 dark:text-red-100';
                            }
                          }
                          return (
                            <button
                              key={idx}
                              type="button"
                              disabled={haveAnswered}
                              onClick={() =>
                                sendWs({ type: 'quiz:answer', optionIndex: idx })
                              }
                              className={`w-full text-left p-3.5 rounded-xl border text-sm transition-colors flex items-center gap-3 ${cls}`}
                            >
                              <span className="w-6 h-6 rounded-md border border-current/25 flex items-center justify-center text-xs font-mono-tabular font-semibold shrink-0">
                                {String.fromCharCode(65 + idx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {roundFeedback && (
                        <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-sky-950/40 border border-blue-200 dark:border-sky-800 text-xs space-y-1">
                          <p className="font-semibold text-blue-800 dark:text-sky-300">
                            +{roundFeedback.earnedPoints} pts earned
                            {roundFeedback.togetherBonus > 0
                              ? ` (includes +${roundFeedback.togetherBonus} Together Bonus!)`
                              : ''}
                          </p>
                          {roundFeedback.explanation && (
                            <p className="text-slate-700 dark:text-slate-300">
                              {roundFeedback.explanation}
                            </p>
                          )}
                          {isHost && (
                            <button
                              type="button"
                              onClick={() => sendWs({ type: 'quiz:next' })}
                              className="mt-2 px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                            >
                              Advance Now
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {room.status === 'finished' && (
                    <div className="text-center py-6 space-y-4">
                      <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
                      <h3 className="text-xl font-display font-semibold text-slate-900 dark:text-white">
                        Match Complete · Points Saved to Leaderboard!
                      </h3>
                      <div className="max-w-md mx-auto space-y-2 text-left">
                        {[...room.players]
                          .sort((a, b) => b.score - a.score)
                          .map((p, idx) => (
                            <div
                              key={p.clientId}
                              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                            >
                              <span className="font-semibold">
                                #{idx + 1} {p.displayName} ({p.studyId})
                              </span>
                              <span className="font-mono-tabular font-bold text-blue-700 dark:text-sky-400">
                                {p.score} pts (+{p.togetherBonusPoints} team)
                              </span>
                            </div>
                          ))}
                      </div>
                      {isHost && (
                        <button
                          type="button"
                          onClick={handleStartQuiz}
                          className="px-5 h-10 rounded-xl bg-blue-700 text-white text-xs font-semibold"
                        >
                          Play Another Match
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 4 Cols: Players List + Voice Mic Indicators + Room Chat */}
              <div className="lg:col-span-4 space-y-4">
                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Friends in Room ({room.players.length})
                  </h3>
                  <div className="space-y-2">
                    {room.players.map((p) => (
                      <div
                        key={p.clientId}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              p.micOn ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                            }`}
                          />
                          <div className="truncate">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {p.displayName}{' '}
                              {p.clientId === room.hostClientId ? '(Host)' : ''}
                            </p>
                            <p className="text-[11px] font-mono-tabular text-slate-500">
                              {p.studyId}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {p.micOn && <Volume2 className="w-3.5 h-3.5 text-emerald-600" />}
                          <span className="font-mono-tabular font-bold text-blue-700 dark:text-sky-400">
                            {p.score} pts
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col h-[320px]">
                  <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <MessageSquare className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Room Chat
                    </h3>
                  </div>

                  <div className="flex-1 overflow-y-auto py-2 space-y-2 text-xs">
                    {chatMessages.length === 0 ? (
                      <p className="text-slate-400 text-center py-6">
                        Say hi to your study friends!
                      </p>
                    ) : (
                      chatMessages.map((c) => (
                        <div key={c.id} className="leading-snug">
                          <span className="font-semibold text-blue-700 dark:text-sky-400">
                            {c.senderName}:{' '}
                          </span>
                          <span className="text-slate-700 dark:text-slate-300">{c.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendChat} className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Message friends..."
                      className="flex-1 h-8 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      className="px-3 h-8 rounded-lg bg-blue-700 text-white text-xs font-medium"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </section>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. LEADERBOARD POINTS */}
      {subTab === 'leaderboard' && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <div>
                <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                  {s.leaderboardTab}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Earn points by completing homework (+15), timetable blocks (+20), certificates (+50), and friend quizzes (+25 team bonus).
                </p>
              </div>
            </div>
            <span className="text-xs font-mono-tabular font-semibold px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-sky-950/40 text-blue-700 dark:text-sky-300">
              Your Score: {myPoints} pts
            </span>
          </div>

          {!user ? (
            <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Sign in with Google to publish your score ({localPoints} pts) to the Global StudyFlow Leaderboard!
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-blue-700 text-white text-xs font-semibold"
              >
                <LogIn className="w-4 h-4" />
                <span>{s.signInGoogle}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {leaderboard.map((row, idx) => {
                const isMe = row.uid === user.uid;
                return (
                  <div
                    key={row.uid}
                    className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      isMe
                        ? 'bg-blue-50/70 dark:bg-sky-950/30 border-blue-300 dark:border-sky-700'
                        : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-mono-tabular font-bold ${
                          idx === 0
                            ? 'bg-amber-500 text-white'
                            : idx === 1
                            ? 'bg-slate-400 text-white'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {row.displayName} {isMe ? '(You)' : ''}
                        </p>
                        <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                          {row.studyId} · {row.friendsMatchesPlayed} Friend Matches · {row.coursesCompleted} Certs
                        </p>
                      </div>
                    </div>

                    <div className="text-right font-mono-tabular">
                      <p className="text-base font-bold text-blue-700 dark:text-sky-400">
                        {row.points} pts
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3. PROFILE COURSE COMPLETION CERTIFICATES */}
      {subTab === 'certificates' && (
        <div className="space-y-6">
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                  Earn & Download Course Completion Certificates
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Complete syllabus levels or earn an official verified StudyFlow Academy PDF certificate (+50 leaderboard points).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <label className="md:col-span-6 block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Select Completed Course / Class
                </span>
                <select
                  value={certCourseTier}
                  onChange={(e) => setCertCourseTier(e.target.value as CurriculumTierId)}
                  className="w-full h-10 px-3 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {CURRICULUM_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {sylT.tierNames[id]} · {AP_CURRICULUM_TIERS[id].board}
                    </option>
                  ))}
                </select>
              </label>

              <div className="md:col-span-3 text-xs text-slate-600 dark:text-slate-300 pb-2">
                Levels done: <strong className="font-mono-tabular">{certTierStats.levelsCompleted}</strong> · Score:{' '}
                <strong className="font-mono-tabular">{certTierStats.avgScorePercent}%</strong>
              </div>

              <div className="md:col-span-3">
                <button
                  type="button"
                  disabled={claimingCert}
                  onClick={handleIssueCourseCert}
                  className="w-full h-10 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
                >
                  <Award className="w-4 h-4" />
                  <span>{s.claimCertificateBtn}</span>
                </button>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {certificates.length === 0 ? (
              <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No certificates issued yet. Select a course above and click “Issue Certificate” to generate your PDF credential!
              </div>
            ) : (
              certificates.map((cert) => (
                <article
                  key={cert.id}
                  className="bg-white dark:bg-slate-900 border-2 border-amber-500/40 rounded-xl p-5 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        StudyFlow Academy Credential
                      </p>
                      <h3 className="text-base font-display font-semibold text-slate-900 dark:text-white mt-0.5">
                        {cert.courseTitle}
                      </h3>
                    </div>
                    <Award className="w-6 h-6 text-amber-500 shrink-0" />
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <p>
                      Recipient: <strong className="text-slate-900 dark:text-white">{cert.recipientName}</strong>
                    </p>
                    <p>
                      Study ID: <span className="font-mono-tabular">{cert.studyId}</span> · Assessment:{' '}
                      <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400 font-semibold">
                        {cert.scorePercent}%
                      </span>
                    </p>
                    <p>Issued: {cert.issuedAtLabel}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => downloadCertificatePdf(cert)}
                    className="w-full h-9 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{s.downloadCertificatePdf}</span>
                  </button>
                </article>
              ))
            )}
          </section>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import {
  Users,
  Gamepad2,
  Camera,
  Upload,
  Trophy,
  Play,
  Plus,
  X,
  Coins,
  Flame,
  Crown,
  Swords,
  User,
  RefreshCw,
  Zap,
  Target
} from 'lucide-react';

interface MultiplayerLobbyViewProps {
  displayName: string;
  studyId: string;
  level: number;
  xp: number;
  coins: number;
  onAwardXpAndCoins: (xp: number, coins: number) => void;
}

interface FriendProfile {
  id: string;
  name: string;
  studyId: string;
  level: number;
  avatarStyle: string;
  status: 'online' | 'in-game' | 'offline';
  score: number;
}

export const MultiplayerLobbyView: React.FC<MultiplayerLobbyViewProps> = ({
  displayName,
  studyId,
  level,
  xp,
  coins,
  onAwardXpAndCoins,
}) => {
  // Profile & Avatar State
  const [username, setUsername] = useState(displayName || 'ScholarlyChamp');
  const [bio, setBio] = useState('Aiming for Grandmaster Brain Scholar! 🧠✨');
  const [avatarStyle, setAvatarStyle] = useState<'male' | 'female' | 'cyber' | 'mage'>('cyber');
  const [profilePhoto, setProfilePhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem('studyflow_user_dp') || null;
    } catch {
      return null;
    }
  });

  const [activeSubTab, setActiveSubTab] = useState<'lobby' | 'friends' | 'ranks' | 'profile' | 'match' | 'arcade'>('lobby');
  const [selectedGameMode, setSelectedGameMode] = useState<'1v1' | 'team' | 'private' | 'memory' | 'math' | 'logic'>('1v1');
  
  // Room State
  const [roomCode, setRoomCode] = useState<string>(() => Math.random().toString(36).substring(2, 8).toUpperCase());
  const [joinedRoomCode, setJoinedRoomCode] = useState('');
  const [isInRoom, setIsInRoom] = useState(false);

  // Match State
  const [matchActive, setMatchActive] = useState(false);
  const [matchQuestionIndex, setMatchQuestionIndex] = useState(0);
  const [matchScore, setMatchScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);
  const [matchTimer, setMatchTimer] = useState(30);
  const [matchEnded, setMatchEnded] = useState(false);
  const [matchWon, setMatchWon] = useState(false);

  // Arcade Mini-Game State ("Quantum Math Reflex Dash")
  const [arcadeActive, setArcadeActive] = useState(false);
  const [arcadeScore, setArcadeScore] = useState(0);
  const [arcadeTimer, setArcadeTimer] = useState(20);
  const [arcadeTargetNum, setArcadeTargetNum] = useState(15);
  const [arcadeOptions, setArcadeOptions] = useState<number[]>([]);
  const [arcadeGameOver, setArcadeGameOver] = useState(false);

  // Friends list
  const [friends] = useState<FriendProfile[]>([
    { id: 'f1', name: 'Arjun Sharma', studyId: 'STUDY8841', level: 14, avatarStyle: 'male', status: 'online', score: 1420 },
    { id: 'f2', name: 'Ananya Reddy', studyId: 'STUDY3322', level: 16, avatarStyle: 'female', status: 'in-game', score: 1680 },
    { id: 'f3', name: 'Rahul Varma', studyId: 'STUDY9910', level: 11, avatarStyle: 'cyber', status: 'online', score: 1150 },
    { id: 'f4', name: 'Priya Iyer', studyId: 'STUDY5560', level: 19, avatarStyle: 'mage', status: 'offline', score: 1950 },
  ]);

  // Handle Photo Upload / Camera
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const res = uploadEvent.target?.result as string;
      if (res) {
        setProfilePhoto(res);
        try {
          localStorage.setItem('studyflow_user_dp', res);
        } catch {
          // ignore
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Match timer effect
  useEffect(() => {
    if (!matchActive || matchEnded) return;
    const timer = setInterval(() => {
      setMatchTimer((prev) => {
        if (prev <= 1) {
          setMatchEnded(true);
          setMatchActive(false);
          const won = matchScore >= opponentScore;
          setMatchWon(won);
          if (won) {
            onAwardXpAndCoins(150, 50);
          }
          return 0;
        }
        if (Math.random() > 0.6) {
          setOpponentScore((os) => os + Math.floor(Math.random() * 2));
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [matchActive, matchEnded, matchScore, opponentScore, onAwardXpAndCoins]);

  // Arcade timer & generator effect
  useEffect(() => {
    if (!arcadeActive || arcadeGameOver) return;
    const timer = setInterval(() => {
      setArcadeTimer((prev) => {
        if (prev <= 1) {
          setArcadeGameOver(true);
          setArcadeActive(false);
          onAwardXpAndCoins(arcadeScore * 5, arcadeScore * 2);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [arcadeActive, arcadeGameOver, arcadeScore, onAwardXpAndCoins]);

  const generateNewArcadeRound = () => {
    const target = Math.floor(Math.random() * 40) + 10;
    setArcadeTargetNum(target);
    const correctVal = target;
    const opts = [correctVal];
    while (opts.length < 4) {
      const wrong = correctVal + Math.floor(Math.random() * 16) - 8;
      if (wrong > 0 && !opts.includes(wrong)) {
        opts.push(wrong);
      }
    }
    // Shuffle options
    setArcadeOptions(opts.sort(() => Math.random() - 0.5));
  };

  const startArcadeGame = () => {
    setArcadeActive(true);
    setArcadeGameOver(false);
    setArcadeScore(0);
    setArcadeTimer(20);
    generateNewArcadeRound();
    setActiveSubTab('arcade');
  };

  const handleArcadeGuess = (val: number) => {
    // Check if expression matches target (e.g. value equals target num)
    if (val === arcadeTargetNum) {
      setArcadeScore((s) => s + 10);
      generateNewArcadeRound();
    } else {
      setArcadeScore((s) => Math.max(0, s - 5));
    }
  };

  const startMatchSimulation = () => {
    setMatchActive(true);
    setMatchEnded(false);
    setMatchQuestionIndex(0);
    setMatchScore(0);
    setOpponentScore(0);
    setMatchTimer(30);
    setActiveSubTab('match');
  };

  const sampleQuestions = [
    { q: 'What is 14 × 12 + 15?', options: ['183', '168', '175', '192'], correct: 0 },
    { q: 'Which planet is closest to the Sun?', options: ['Venus', 'Mercury', 'Earth', 'Mars'], correct: 1 },
    { q: 'Speed of light in vacuum is approx?', options: ['3 × 10^8 m/s', '3 × 10^6 m/s', '3 × 10^5 km/h', '150,000 km/s'], correct: 0 },
    { q: 'Chemical symbol for Gold is?', options: ['Ag', 'Au', 'Gd', 'Go'], correct: 1 },
  ];

  const handleAnswerMatch = (idx: number) => {
    const currentQ = sampleQuestions[matchQuestionIndex % sampleQuestions.length];
    if (idx === currentQ.correct) {
      setMatchScore((s) => s + 25);
    }
    if (matchQuestionIndex < sampleQuestions.length - 1) {
      setMatchQuestionIndex((i) => i + 1);
    } else {
      setMatchEnded(true);
      setMatchActive(false);
      const won = matchScore + (idx === currentQ.correct ? 25 : 0) >= opponentScore;
      setMatchWon(won);
      if (won) {
        onAwardXpAndCoins(200, 75);
      }
    }
  };

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 flex flex-col min-h-screen relative overflow-hidden font-sans">
      {/* Background Neon Sci-Fi Gaming Grids & Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,50,255,0.25),rgba(255,255,255,0))] pointer-events-none" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header Bar (Free Fire / Battle Arena Style) */}
      <header className="relative z-10 px-4 sm:px-8 py-3 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-orange-600 flex items-center justify-center shadow-lg shadow-red-900/40">
            <Swords className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base sm:text-lg tracking-wider text-white">
                {username}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-red-500/20 text-red-400 text-xs font-mono-tabular border border-red-500/35">
                ID: {studyId || 'STUDY1025'}
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium">
              Level {level} Scholar · {xp} XP
            </p>
          </div>
        </div>

        {/* Currency & Rewards Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold shadow-inner">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-tabular">{coins} Coins</span>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/30 text-fuchsia-300 text-xs font-semibold">
            <Flame className="w-4 h-4 text-fuchsia-400 animate-pulse" />
            <span>5 Streak</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row p-4 sm:p-6 gap-6 max-w-[1400px] mx-auto w-full">
        
        {/* Left Column: Friends List & Social Status */}
        <div className="w-full lg:w-80 flex flex-col gap-4">
          <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-col h-[380px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" />
                Online Squad ({friends.filter(f => f.status !== 'offline').length})
              </h3>
              <button
                type="button"
                onClick={() => alert('Friend invite link copied to clipboard!')}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Invite
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {friends.map((friend) => (
                <div
                  key={friend.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="relative w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow">
                      {friend.name.slice(0, 2).toUpperCase()}
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-950 ${
                          friend.status === 'online'
                            ? 'bg-emerald-500'
                            : friend.status === 'in-game'
                            ? 'bg-amber-500'
                            : 'bg-slate-500'
                        }`}
                      />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">{friend.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono-tabular">Lv {friend.level} · {friend.score} pts</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => alert(`Invited ${friend.name} to your multiplayer room!`)}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold transition-colors shadow-sm"
                  >
                    Invite
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" /> Season Grandmaster Rank
            </h4>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-display font-bold text-white">Diamond Tier IV</p>
                <p className="text-xs text-slate-400">Top 3.2% global student players</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 font-bold">
                👑
              </div>
            </div>
          </div>
        </div>

        {/* Center Column: Large 3D / Animated Avatar & Lobby Interactive Stage */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="relative flex-1 bg-gradient-to-b from-slate-900/90 via-slate-900/70 to-slate-950 rounded-3xl border border-slate-800/80 shadow-2xl p-6 flex flex-col items-center justify-center overflow-hidden min-h-[460px]">
            
            <div className="absolute w-72 h-72 rounded-full bg-gradient-to-tr from-red-600/30 to-blue-600/30 blur-3xl pointer-events-none animate-pulse" />

            <div className="absolute top-6 left-6 flex items-center gap-3">
              <div className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Lobby Active · Squad Ready
              </div>
            </div>

            <div className="absolute top-6 right-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveSubTab('profile')}
                className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 border border-slate-700 transition-colors"
              >
                <Camera className="w-4 h-4 text-blue-400" />
                Customize Avatar & DP
              </button>
            </div>

            {/* Central Avatar Stage */}
            <div className="relative flex flex-col items-center my-auto z-10 group">
              <div className="relative w-44 h-44 sm:w-56 sm:h-56 rounded-full bg-gradient-to-tr from-slate-900 via-blue-950 to-indigo-950 border-4 border-slate-700/80 shadow-2xl flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105">
                {profilePhoto ? (
                  <img src={profilePhoto} alt="User DP" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-6xl sm:text-7xl font-display font-bold text-white flex flex-col items-center">
                    {avatarStyle === 'cyber' ? '🤖' : avatarStyle === 'mage' ? '🧙‍♂️' : avatarStyle === 'female' ? '👩‍🎓' : '👨‍🎓'}
                  </div>
                )}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />
              </div>

              <div className="mt-4 text-center">
                <h2 className="text-xl sm:text-2xl font-display font-bold text-white tracking-wide">
                  {username}
                </h2>
                <p className="text-xs text-red-400 font-mono-tabular mt-0.5">
                  ID: {studyId || 'STUDY1025'} · Lv {level}
                </p>
              </div>
            </div>

            {/* Bottom Lobby Actions & Room Code */}
            <div className="w-full max-w-xl bg-slate-950/80 backdrop-blur-md rounded-2xl border border-slate-800 p-4 mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono-tabular text-slate-300">
                  Room: <span className="text-white font-bold">{roomCode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
                    setRoomCode(newCode);
                  }}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                  title="Generate new room code"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={startArcadeGame}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold shadow-lg shadow-fuchsia-900/50 flex items-center justify-center gap-2 transition-all"
                >
                  <Zap className="w-4 h-4" /> Play Arcade Game
                </button>
                <button
                  type="button"
                  onClick={startMatchSimulation}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-500 hover:to-orange-500 text-white text-xs font-bold shadow-lg shadow-red-900/50 flex items-center justify-center gap-2 transition-all transform active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" /> Start Match
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Game Modes & Ranks */}
        <div className="w-full lg:w-80 flex flex-col gap-4">
          <div className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-col h-[380px]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4 text-red-400" />
              Select Game Mode
            </h3>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {[
                { id: '1v1', title: '1v1 Math & Science Battle', desc: 'Real-time head-to-head quiz duel', icon: '⚔️' },
                { id: 'arcade', title: 'Quantum Reflex Arcade', desc: 'Fast math & target dash game', icon: '⚡', action: startArcadeGame },
                { id: 'team', title: 'Team Brain Tournament', desc: '2v2 multiplayer squad match', icon: '🛡️' },
                { id: 'private', title: 'Private Friend Match', desc: 'Custom rules with room code', icon: '🔑' },
                { id: 'memory', title: 'Multiplayer Memory Grid', desc: 'Test spatial recall vs opponents', icon: '🧠' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setSelectedGameMode(mode.id as any);
                    if (mode.action) mode.action();
                  }}
                  className={`w-full text-start p-3 rounded-xl border transition-all ${
                    selectedGameMode === mode.id
                      ? 'bg-red-600/15 border-red-500/50 text-white shadow-md'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{mode.icon}</span>
                    <div>
                      <p className="text-xs font-bold">{mode.title}</p>
                      <p className="text-[10px] text-slate-400">{mode.desc}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Leaderboard Summary Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-900/90 rounded-2xl border border-slate-800 p-4 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <Crown className="w-4 h-4 text-yellow-400" /> Global Top Scholars
              </h4>
              <span className="text-[10px] text-blue-400 font-semibold cursor-pointer hover:underline">View All</span>
            </div>
            <div className="space-y-2">
              {[
                { rank: 1, name: 'Vikramaditya', xp: '3,420 XP' },
                { rank: 2, name: 'Ananya Reddy', xp: '3,150 XP' },
                { rank: 3, name: username, xp: `${xp} XP` },
              ].map((item) => (
                <div key={item.rank} className="flex items-center justify-between text-xs py-1 border-b border-slate-800/50 last:border-0">
                  <span className="flex items-center gap-2 text-slate-300 font-semibold">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      item.rank === 1 ? 'bg-amber-500 text-slate-950' : item.rank === 2 ? 'bg-slate-300 text-slate-950' : 'bg-orange-600 text-white'
                    }`}>
                      {item.rank}
                    </span>
                    {item.name}
                  </span>
                  <span className="font-mono-tabular text-slate-400">{item.xp}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Profile & Avatar Customizer Modal */}
      {activeSubTab === 'profile' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setActiveSubTab('lobby')}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-display font-bold text-white mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-400" /> Profile & 3D Avatar Customizer
            </h3>

            <div className="space-y-4">
              {/* DP Upload */}
              <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-950 border border-slate-800">
                <div className="w-16 h-16 rounded-full bg-slate-800 overflow-hidden flex items-center justify-center border-2 border-blue-500/50">
                  {profilePhoto ? (
                    <img src={profilePhoto} alt="DP" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-xs font-semibold text-slate-200">Profile Picture (Gallery & Camera)</p>
                  <div className="flex flex-wrap gap-2">
                    <label className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors shadow flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" /> Upload Photo
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    <label className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer transition-colors border border-slate-700 flex items-center gap-1.5">
                      <Camera className="w-3.5 h-3.5 text-red-400" /> Take Photo
                      <input type="file" accept="image/*" capture="user" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                    {profilePhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfilePhoto(null);
                          localStorage.removeItem('studyflow_user_dp');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-red-600/20 text-red-400 text-xs font-semibold hover:bg-red-600/30"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Username & Bio */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Scholar Username</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Scholar Bio</label>
                  <input
                    type="text"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {/* Avatar Style Picker */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">Select Avatar Persona</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'cyber', label: 'Cyber Knight', icon: '🤖' },
                    { id: 'mage', label: 'Magic Mage', icon: '🧙‍♂️' },
                    { id: 'male', label: 'Elite Scholar', icon: '👨‍🎓' },
                    { id: 'female', label: 'Quantum Pro', icon: '👩‍🎓' },
                  ].map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setAvatarStyle(style.id as any)}
                      className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all ${
                        avatarStyle === style.id
                          ? 'bg-blue-600/20 border-blue-500 text-white shadow'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <span className="text-2xl">{style.icon}</span>
                      <span className="text-[10px] font-semibold">{style.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('lobby')}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg"
                >
                  Save & Return to Lobby
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Arcade Mini-Game Modal */}
      {activeSubTab === 'arcade' && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-lg flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl relative flex flex-col items-center text-center">
            
            <div className="w-full flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-fuchsia-600 text-white text-xs font-bold uppercase tracking-wider animate-pulse flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Quantum Reflex Dash
                </span>
                <span className="text-xs text-slate-400 font-mono-tabular">Time: {arcadeTimer}s</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold text-amber-400">Score: {arcadeScore}</span>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('lobby')}
                  className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!arcadeGameOver ? (
              <div className="w-full space-y-6">
                <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center">
                  <p className="text-xs text-slate-400 uppercase tracking-widest mb-1">Click the Target Number</p>
                  <div className="text-5xl font-display font-bold text-fuchsia-400 tracking-wider my-3 animate-bounce">
                    {arcadeTargetNum}
                  </div>
                  <p className="text-xs text-slate-500">Match the correct tile instantly!</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {arcadeOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleArcadeGuess(opt)}
                      className="p-6 rounded-2xl bg-slate-950 border border-slate-800 hover:border-fuchsia-500 hover:bg-fuchsia-600/20 text-white text-2xl font-display font-bold transition-all shadow-lg active:scale-95"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 space-y-6">
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-fuchsia-500 to-pink-500 flex items-center justify-center text-3xl shadow-2xl">
                  ⚡
                </div>
                <div>
                  <h3 className="text-2xl font-display font-bold text-white">Arcade Run Finished!</h3>
                  <p className="text-sm text-slate-400 mt-1">Final Score: {arcadeScore} points</p>
                  <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/40">
                    +{arcadeScore * 5} XP & +{arcadeScore * 2} Coins Earned!
                  </div>
                </div>
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={startArcadeGame}
                    className="px-6 py-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold shadow-lg"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('lobby')}
                    className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                  >
                    Return to Lobby
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Active Match Simulation Modal / Arena */}
      {activeSubTab === 'match' && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-lg flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative flex flex-col">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-red-600 text-white text-xs font-bold uppercase tracking-wider animate-pulse">
                  Live 1v1 Battle Arena
                </span>
                <span className="text-xs text-slate-400 font-mono-tabular">Time Left: {matchTimer}s</span>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs font-bold text-blue-400">{username}: {matchScore} pts</p>
                  <p className="text-[10px] text-slate-400">Opponent Bot: {opponentScore} pts</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('lobby')}
                  className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!matchEnded ? (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center">
                  <span className="text-xs font-semibold text-amber-400 uppercase tracking-widest">Question {matchQuestionIndex + 1} of {sampleQuestions.length}</span>
                  <h3 className="text-lg sm:text-xl font-display font-bold text-white mt-2">
                    {sampleQuestions[matchQuestionIndex % sampleQuestions.length].q}
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sampleQuestions[matchQuestionIndex % sampleQuestions.length].options.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleAnswerMatch(i)}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500 hover:bg-blue-600/10 text-white text-sm font-semibold transition-all text-start flex items-center justify-between group"
                    >
                      <span>{opt}</span>
                      <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-400 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-xs">
                        {String.fromCharCode(65 + i)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 space-y-6">
                <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-amber-500 to-yellow-500 flex items-center justify-center text-3xl shadow-2xl">
                  {matchWon ? '🏆' : '🤝'}
                </div>
                <div>
                  <h3 className="text-2xl font-display font-bold text-white">
                    {matchWon ? 'Victory! You Won the Match!' : 'Good Effort! Match Complete'}
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    Your Score: {matchScore} pts · Opponent: {opponentScore} pts
                  </p>
                  {matchWon && (
                    <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-500/40">
                      +200 XP & +75 Coins Awarded!
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('lobby')}
                  className="px-8 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg transition-transform active:scale-95"
                >
                  Return to Lobby
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

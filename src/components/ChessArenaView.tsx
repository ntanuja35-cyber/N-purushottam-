import { useState, useMemo } from 'react';
import { Chess } from 'chess.js';
import {
  Award,
  Bot,
  CheckCircle2,
  Crown,
  Flag,
  Gamepad2,
  Globe,
  HelpCircle,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { useFirebase } from '../contexts/FirebaseContext';
import { playInteractiveSound } from '../utils/threeStudio';
import { GlobalAvatarTeacherModal } from './GlobalAvatarTeacherModal';

interface ChessArenaViewProps {
  language: LanguageCode;
}

const CHESS_PUZZLES = [
  { id: 'p1', title: 'Mate in 1: Back Rank', fen: '6k1/5ppp/8/8/8/8/4R3/6K1 w - - 0 1', solution: 'Re8#' },
  { id: 'p2', title: 'Mate in 1: Scholar Mate Pattern', fen: 'r1bqkb1r/pppp1ppp/2n5/4p3/2B1n3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 5', solution: 'Qxf7#' },
  { id: 'p3', title: 'Queen Fork Tactic', fen: 'r1bqk2r/pppp1ppp/2n5/4p3/1bB1n3/2N2Q2/PPPP1PPP/R1B1K1NR w KQkq - 0 6', solution: 'Qxf7+' },
];

export function ChessArenaView({ language }: ChessArenaViewProps) {
  const { awardPoints, activeStudyId, activeDisplayName } = useFirebase();

  const [subTab, setSubTab] = useState<'play' | 'puzzle' | 'academy' | 'online'>('play');
  const [gameMode, setGameMode] = useState<'ai' | 'local' | 'online'>('ai');
  const [aiDifficulty, setAiDifficulty] = useState<'beginner' | 'easy' | 'medium' | 'hard'>('medium');
  const [boardTheme, setBoardTheme] = useState<'wood' | 'marble' | 'neon' | 'gold'>('wood');

  const [game, setGame] = useState(() => new Chess());
  const [fen, setFen] = useState(() => new Chess().fen());
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<string[]>([]);
  const [gameStatus, setGameStatus] = useState<string>('White to move');
  const [moveHistory, setMoveHistory] = useState<string[]>([]);

  // Online Multiplayer User ID state
  const [opponentIdInput, setOpponentIdInput] = useState('');
  const [roomInvited, setRoomInvited] = useState(false);
  const [roomActive, setRoomActive] = useState(false);

  // Puzzle state
  const [currentPuzzleIdx, setCurrentPuzzleIdx] = useState(0);
  const [puzzleSolved, setPuzzleSolved] = useState(false);

  // AI Avatar Teacher Modal
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarTopic, setAvatarTopic] = useState('Chess Opening Principles & Centre Control');

  const handleSquareClick = (square: string) => {
    try {
      if (selectedSquare === null) {
        const piece = game.get(square as any);
        if (piece && piece.color === game.turn()) {
          setSelectedSquare(square);
          const moves = game.moves({ square: square as any, verbose: true });
          setPossibleMoves(moves.map((m) => m.to));
        }
      } else {
        const move = game.move({
          from: selectedSquare,
          to: square,
          promotion: 'q',
        });

        if (move) {
          setFen(game.fen());
          setMoveHistory((prev) => [...prev, move.san]);
          setSelectedSquare(null);
          setPossibleMoves([]);
          playInteractiveSound('select');

          if (game.isGameOver()) {
            if (game.isCheckmate()) {
              setGameStatus(`Checkmate! ${game.turn() === 'w' ? 'Black' : 'White'} wins!`);
              awardPoints(50);
            } else if (game.isDraw()) {
              setGameStatus('Draw game!');
              awardPoints(20);
            }
          } else {
            setGameStatus(`${game.turn() === 'w' ? 'White' : 'Black'} to move${game.inCheck() ? ' (Check!)' : ''}`);

            // If playing AI and it's Black's turn
            if (gameMode === 'ai' && game.turn() === 'b' && !game.isGameOver()) {
              window.setTimeout(() => makeAiMove(), 400);
            }
          }
        } else {
          // Re-select if clicking another own piece
          const piece = game.get(square as any);
          if (piece && piece.color === game.turn()) {
            setSelectedSquare(square);
            const moves = game.moves({ square: square as any, verbose: true });
            setPossibleMoves(moves.map((m) => m.to));
          } else {
            setSelectedSquare(null);
            setPossibleMoves([]);
          }
        }
      }
    } catch {
      setSelectedSquare(null);
      setPossibleMoves([]);
    }
  };

  const makeAiMove = () => {
    const moves = game.moves({ verbose: true });
    if (moves.length === 0) return;
    let chosen = moves[0];
    if (aiDifficulty === 'medium' || aiDifficulty === 'hard') {
      const captures = moves.filter((m) => m.captured);
      if (captures.length > 0) {
        chosen = captures[Math.floor(Math.random() * captures.length)];
      } else {
        chosen = moves[Math.floor(Math.random() * moves.length)];
      }
    } else {
      chosen = moves[Math.floor(Math.random() * moves.length)];
    }

    const m = game.move(chosen);
    if (m) {
      setFen(game.fen());
      setMoveHistory((prev) => [...prev, m.san]);
      playInteractiveSound('select');
      if (game.isGameOver()) {
        setGameStatus(game.isCheckmate() ? 'Checkmate! AI wins.' : 'Game Drawn.');
      } else {
        setGameStatus(`White to move${game.inCheck() ? ' (Check!)' : ''}`);
      }
    }
  };

  const handleResetGame = () => {
    const fresh = new Chess();
    setGame(fresh);
    setFen(fresh.fen());
    setSelectedSquare(null);
    setPossibleMoves([]);
    setMoveHistory([]);
    setGameStatus('White to move');
  };

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const themeClasses = {
    wood: 'bg-[#b58863] border-[#8b5a2b]',
    marble: 'bg-slate-300 border-slate-500',
    neon: 'bg-slate-950 border-cyan-500 text-cyan-400',
    gold: 'bg-amber-900 border-amber-500',
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Mode Switcher */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shadow-lg">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-amber-400">
              Smart Study Hub · Ultimate Chess Arena & Online Multiplayer
            </p>
            <h2 className="text-lg font-display font-semibold text-white">Grandmaster Chess Academy</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'play', label: 'Chess Board', Icon: Gamepad2 },
              { id: 'online', label: 'Play with User ID', Icon: Users },
              { id: 'puzzle', label: 'Puzzle Arena', Icon: Trophy },
              { id: 'academy', label: 'Training Academy', Icon: Shield },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                subTab === id
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setAvatarTopic('Mastering Chess Openings & Checkmate Tactics');
              setAvatarModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Teacher Video</span>
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: CHESS BOARD & AI MATCH */}
      {subTab === 'play' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 flex flex-col items-center space-y-4">
            <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Mode:</span>
                <select
                  value={gameMode}
                  onChange={(e) => setGameMode(e.target.value as 'ai' | 'local' | 'online')}
                  aria-label="Chess game mode"
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium"
                >
                  <option value="ai">Play vs AI Bot</option>
                  <option value="local">Pass & Play (Same Device)</option>
                  <option value="online">Online User ID Match</option>
                </select>

                {gameMode === 'ai' && (
                  <select
                    value={aiDifficulty}
                    onChange={(e) => setAiDifficulty(e.target.value as any)}
                    aria-label="AI difficulty"
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium"
                  >
                    <option value="beginner">Beginner AI</option>
                    <option value="easy">Easy AI</option>
                    <option value="medium">Medium AI</option>
                    <option value="hard">Hard AI</option>
                  </select>
                )}
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={boardTheme}
                  onChange={(e) => setBoardTheme(e.target.value as any)}
                  aria-label="Chessboard theme"
                  className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-medium"
                >
                  <option value="wood">Classic Wood</option>
                  <option value="marble">Marble Gray</option>
                  <option value="neon">Cyber Neon</option>
                  <option value="gold">Royal Gold</option>
                </select>

                <button
                  type="button"
                  onClick={handleResetGame}
                  className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Game</span>
                </button>
              </div>
            </div>

            {/* Chessboard Grid (8x8) */}
            <div className="relative p-3 rounded-2xl bg-slate-950 border-4 border-slate-800 shadow-2xl">
              <div className="grid grid-cols-8 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] border-2 border-slate-700">
                {ranks.map((r, rIdx) =>
                  files.map((f, fIdx) => {
                    const square = `${f}${r}`;
                    const isDark = (rIdx + fIdx) % 2 === 1;
                    const piece = game.get(square as any);
                    const isSelected = selectedSquare === square;
                    const isPossible = possibleMoves.includes(square);

                    const pieceSymbols: Record<string, string> = {
                      p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚',
                      P: '♙', R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔',
                    };

                    return (
                      <button
                        key={square}
                        type="button"
                        onClick={() => handleSquareClick(square)}
                        className={`relative flex items-center justify-center text-2xl sm:text-4xl font-bold transition-colors ${
                          isDark ? 'bg-[#855e42]' : 'bg-[#deb887]'
                        } ${isSelected ? 'ring-4 ring-amber-400 z-10' : ''}`}
                      >
                        {isPossible && (
                          <span className="absolute w-3.5 h-3.5 rounded-full bg-emerald-500/80 shadow-sm" />
                        )}
                        {piece && (
                          <span
                            className={
                              piece.color === 'w'
                                ? 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]'
                                : 'text-slate-950 drop-shadow-[0_1px_2px_rgba(255,255,255,0.4)]'
                            }
                          >
                            {pieceSymbols[piece.color === 'w' ? piece.type.toUpperCase() : piece.type.toLowerCase()]}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <p className="text-xs font-mono-tabular text-amber-400 font-semibold">{gameStatus}</p>
          </div>

          <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col h-[520px]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Move History ({moveHistory.length})
            </h3>
            <div className="flex-1 overflow-y-auto font-mono text-xs space-y-1 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              {moveHistory.length === 0 ? (
                <p className="text-slate-400">Game started. Make the first move!</p>
              ) : (
                moveHistory.map((m, idx) => (
                  <div key={idx} className="flex justify-between py-0.5 border-b border-slate-200 dark:border-slate-800/40">
                    <span className="text-slate-400">#{idx + 1}</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{m}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 2: PLAY WITH USER ID (ONLINE MULTIPLAYER) */}
      {subTab === 'online' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <p className="text-xs font-mono-tabular text-amber-500 font-semibold">Your User ID</p>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="px-4 py-2 rounded-xl bg-slate-950 text-sky-400 font-mono text-lg font-bold tracking-wider">
                  {activeStudyId}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(activeStudyId);
                    alert('User ID copied to clipboard!');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  Copy ID
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Challenge Opponent by User ID
              </h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={opponentIdInput}
                  onChange={(e) => setOpponentIdInput(e.target.value.toUpperCase())}
                  placeholder="Enter Friend ID (e.g. STUDY1025)..."
                  className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!opponentIdInput.trim()) return;
                    setRoomInvited(true);
                    playInteractiveSound('quest');
                  }}
                  className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
                >
                  Send Challenge
                </button>
              </div>

              {roomInvited && (
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-sky-950/50 border border-blue-200 dark:border-sky-800 text-xs space-y-2">
                  <p className="font-semibold text-blue-900 dark:text-sky-200">
                    Invitation Sent to {opponentIdInput}!
                  </p>
                  <p className="text-slate-600 dark:text-slate-300">
                    Waiting for opponent to accept. Once accepted, your online chess room CHESS-9824 will launch automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setRoomInvited(false);
                      setRoomActive(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                  >
                    Simulate Opponent Acceptance
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Online Match Status & Room Info
            </h3>
            {roomActive ? (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-700 text-xs space-y-2">
                <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                  Room Connected: CHESS-9824
                </p>
                <p className="text-slate-700 dark:text-slate-200">
                  White: {activeDisplayName} ({activeStudyId}) vs Black: Opponent ({opponentIdInput})
                </p>
                <button
                  type="button"
                  onClick={() => setSubTab('play')}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold"
                >
                  Open Online Chessboard
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                No active online match. Enter a User ID on the left to invite a friend.
              </p>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 3: PUZZLE ARENA */}
      {subTab === 'puzzle' && (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5 text-center">
          <div className="space-y-1">
            <p className="text-xs font-mono-tabular text-amber-500 font-semibold">
              Puzzle #{currentPuzzleIdx + 1} of {CHESS_PUZZLES.length}
            </p>
            <h3 className="text-lg font-bold">{CHESS_PUZZLES[currentPuzzleIdx].title}</h3>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 text-sky-400 font-mono text-sm">
            FEN: {CHESS_PUZZLES[currentPuzzleIdx].fen}
          </div>

          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setPuzzleSolved(true);
                playInteractiveSound('quest');
                awardPoints(30);
              }}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
            >
              Solve: {CHESS_PUZZLES[currentPuzzleIdx].solution}
            </button>
          </div>

          {puzzleSolved && (
            <p className="text-xs font-semibold text-emerald-500">
              Correct! +30 XP awarded. Next puzzle unlocked!
            </p>
          )}
        </div>
      )}

      {/* SUB-TAB 4: ACADEMY */}
      {subTab === 'academy' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: '1. Piece Movement & Values', desc: 'Master how pawns, knights, rooks, bishops, queens and kings move.' },
            { title: '2. Opening Principles & Centre Control', desc: 'Control d4/e4 squares, develop minor pieces, and ensure king safety.' },
            { title: '3. Checkmate Patterns & Tactics', desc: 'Learn back-rank mates, forks, pins, and queen sacrifices.' },
          ].map((lesson, i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono-tabular text-amber-500 font-semibold">Lesson #{i + 1}</span>
                <h3 className="text-sm font-semibold">{lesson.title}</h3>
                <p className="text-xs text-slate-500">{lesson.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAvatarTopic(lesson.title);
                  setAvatarModalOpen(true);
                }}
                className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Avatar Lesson Video</span>
              </button>
            </div>
          ))}
        </div>
      )}

      <GlobalAvatarTeacherModal
        isOpen={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        topic={avatarTopic}
        subject="Chess Strategy & Tactics"
        language={language}
      />
    </div>
  );
}

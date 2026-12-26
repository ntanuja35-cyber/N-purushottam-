import { useEffect, useState, useMemo } from 'react';
import {
  Award,
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Gamepad2,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';
import { useFirebase } from '../contexts/FirebaseContext';
import { playInteractiveSound } from '../utils/threeStudio';

interface BrainTrainingArenaViewProps {
  language: LanguageCode;
}

const BRAIN_GAMES_LIST = [
  'Color Sequence Challenge',
  'Picture Matching Master',
  'Number Memory Test',
  'Pattern Recall',
  'Sudoku Genius',
  'Matchstick Master',
  'Logic Escape',
  'Missing Number Challenge',
  'Lightning Reaction',
  'Color Confusion',
  'Odd One Out',
  'Hidden Object Hunter',
  '3D Mind Rotation',
  'Chess Tactics Master',
  'Math Ninja',
  'Word Scramble Pro',
  'Maze Master',
  'Shape Detective',
  'Mystery Riddles',
  'Multi-Mind Challenge',
  'Reaction Time Speed',
  'Grid Memory Matrix',
  'Spatial Rotation Test',
  'Stroop Test Challenge',
  'Pattern Matrix Logic',
  'Balance Scale Algebra',
  'Word Memory Span',
  'Logic Matrix Builder',
  'Shadow Match Puzzle',
  'Card Memory Match',
  'Directional Flow Tap',
  'Color Harmony Match',
  'Focus Pulse Trainer',
  'Digit Span Memory',
  'Symbol Match Speed',
  'Visual Search Quest',
  'Rhythm Tap Master',
  'Time Estimation Test',
  'Shape Shift Puzzle',
  'Flash Math Challenge',
  'Memory Matrix Grid',
  'Odd Shape Detector',
  'Sequence Recall Pro',
  'Spatial Span Test',
  'Tone Match Memory',
  'Color Grid Puzzle',
  'Number Balance Logic',
  'Pivot Logic Puzzle',
  'Orbit Tap Challenge',
  'Mind Master Ultimate',
];

export function BrainTrainingArenaView({ language }: BrainTrainingArenaViewProps) {
  const { awardPoints, activeXp } = useFirebase();

  const [selectedGame, setSelectedGame] = useState<string | null>(null);
  const [difficulty, setDifficulty] = useState<'beginner' | 'easy' | 'medium' | 'hard' | 'expert'>('medium');
  const [searchQuery, setSearchQuery] = useState('');
  const [gameScore, setGameScore] = useState(0);
  const [gameStarted, setGameStarted] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [streak, setStreak] = useState(5);

  // Active game puzzle state (Math Ninja / Number Memory / Color Confusion)
  const [puzzle, setPuzzle] = useState<{
    prompt: string;
    options: string[];
    correctIndex: number;
  } | null>(null);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return BRAIN_GAMES_LIST;
    return BRAIN_GAMES_LIST.filter((g) => g.toLowerCase().includes(q));
  }, [searchQuery]);

  const handleStartGame = (gameName: string) => {
    setSelectedGame(gameName);
    setGameScore(0);
    setGameStarted(true);
    setFeedback(null);
    generateNewPuzzle(gameName);
    playInteractiveSound('select');
  };

  const generateNewPuzzle = (gameName: string) => {
    const a = Math.floor(Math.random() * 12) + 3;
    const b = Math.floor(Math.random() * 12) + 2;
    const op = Math.random() > 0.5 ? '+' : '×';
    const ans = op === '+' ? a + b : a * b;

    const wrong1 = ans + (Math.random() > 0.5 ? 2 : -3);
    const wrong2 = ans + (Math.random() > 0.5 ? 4 : -5);
    const wrong3 = ans + 7;

    const options = [String(ans), String(wrong1), String(wrong2), String(wrong3)].sort(() => Math.random() - 0.5);
    const correctIndex = options.indexOf(String(ans));

    setPuzzle({
      prompt: `Solve quickly: ${a} ${op} ${b} = ?`,
      options,
      correctIndex,
    });
  };

  const handleAnswerPick = (idx: number) => {
    if (!puzzle) return;
    const correct = idx === puzzle.correctIndex;
    if (correct) {
      setGameScore((s) => s + 20);
      setFeedback('Correct! +20 Points');
      playInteractiveSound('quest');
      awardPoints(15);
      window.setTimeout(() => {
        setFeedback(null);
        if (selectedGame) generateNewPuzzle(selectedGame);
      }, 700);
    } else {
      setFeedback('Incorrect! Try the next round.');
      playInteractiveSound('volcano');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Dashboard Header */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 text-slate-100 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-600 to-pink-600 text-white flex items-center justify-center shadow-lg">
            <Brain className="w-7 h-7" />
          </div>
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-fuchsia-400">
              Brain Power · Mind Master Arena (50 Games)
            </p>
            <h2 className="text-xl font-display font-semibold text-white">Cognitive Fitness & Focus Gym</h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
          <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2 text-amber-400">
            <Trophy className="w-4 h-4" />
            <span>Score: {gameScore} pts</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2 text-rose-400">
            <Flame className="w-4 h-4" />
            <span>{streak} Day Streak</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2 text-sky-400">
            <Sparkles className="w-4 h-4" />
            <span>{activeXp} Total XP</span>
          </div>
        </div>
      </div>

      {!gameStarted ? (
        <div className="space-y-5">
          {/* Controls bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search among all 50 brain games..."
              className="w-full sm:w-72 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-slate-500">Difficulty:</span>
              {(['beginner', 'easy', 'medium', 'hard', 'expert'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`px-3 py-1.5 rounded-lg font-medium capitalize border ${
                    difficulty === lvl
                      ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* 50 Game Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {filteredGames.map((gameName, idx) => (
              <div
                key={gameName}
                onClick={() => handleStartGame(gameName)}
                className="group cursor-pointer bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-fuchsia-500 dark:hover:border-fuchsia-400 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-xs hover:-translate-y-1 transition-all"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono-tabular text-fuchsia-600 dark:text-fuchsia-400 font-semibold">
                    Game #{idx + 1}
                  </span>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-fuchsia-500 transition-colors">
                    {gameName}
                  </h3>
                </div>
                <button
                  type="button"
                  className="w-full py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 group-hover:bg-fuchsia-600 group-hover:text-white text-xs font-semibold transition-colors"
                >
                  Play Now
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Active Game Play Screen */
        <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-6 text-center shadow-2xl">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setGameStarted(false)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
            >
              ← Back to All Games
            </button>
            <h3 className="text-base font-bold text-fuchsia-600 dark:text-fuchsia-400">{selectedGame}</h3>
            <span className="text-xs font-mono-tabular px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              Score: {gameScore}
            </span>
          </div>

          {puzzle && (
            <div className="space-y-6 py-4">
              <p className="text-xl font-display font-bold text-slate-900 dark:text-white">
                {puzzle.prompt}
              </p>

              <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                {puzzle.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleAnswerPick(idx)}
                    className="py-4 rounded-2xl bg-slate-950 text-white text-lg font-bold hover:bg-fuchsia-600 transition-colors shadow-md"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {feedback && (
            <p className="text-sm font-bold text-fuchsia-500 animate-bounce">{feedback}</p>
          )}
        </div>
      )}
    </div>
  );
}

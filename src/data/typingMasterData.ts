import { getCurrentDateISO } from '../services/timeService';

export type TypingModeId =
  | 'home'
  | 'start-typing'
  | 'lessons'
  | 'speed-test'
  | 'accuracy-test'
  | 'time-challenge'
  | 'word-challenge'
  | 'paragraph-practice'
  | 'ai-coach'
  | 'multiplayer'
  | 'daily-challenge'
  | 'progress'
  | 'leaderboard';

export type TypingDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface TypingLesson {
  id: string;
  level: number;
  title: string;
  focusKeys: string;
  difficulty: TypingDifficulty;
  tip: string;
  text: string;
}

export interface FingerGuideInfo {
  finger: string;
  hand: 'Left' | 'Right' | 'Thumbs';
  colorClass: string;
}

export const TYPING_LESSONS: TypingLesson[] = [
  {
    id: 'lesson-1',
    level: 1,
    title: 'Home Row Foundations',
    focusKeys: 'A S D F J K L ;',
    difficulty: 'beginner',
    tip: 'Rest your index fingers on F and J tactile bumps. Keep wrists relaxed and floating.',
    text: 'asdf jkl; fjdk slaj asdf jkl; dad lad sad fall flask asks all salad falls alfalfa jazz; ask dad a sad lad falls; all lads ask a flask;',
  },
  {
    id: 'lesson-2',
    level: 2,
    title: 'Home Row Reach (G & H)',
    focusKeys: 'G H + Home Row',
    difficulty: 'beginner',
    tip: 'Use your left index for G and right index for H, then immediately return to F and J.',
    text: 'fgf jhj glad half hall dash flash gash hash shall flag shag; half a glass had a flash; glad lads dash past the hall;',
  },
  {
    id: 'lesson-3',
    level: 3,
    title: 'Top Row Vowels (E & I)',
    focusKeys: 'E I + Home Row',
    difficulty: 'beginner',
    tip: 'Lift your middle fingers smoothly upward from D to E and from K to I.',
    text: 'ded kik like side slide field shield deal ideal leaf life file sail desk; she likes a safe field; slide the red file beside the desk;',
  },
  {
    id: 'lesson-4',
    level: 4,
    title: 'Top Row Flow (R T U Y)',
    focusKeys: 'R T Y U',
    difficulty: 'beginner',
    tip: 'Stretch index fingers upward for R, T (left) and U, Y (right) without shifting your whole palm.',
    text: 'frf ftf juj jyj true tree try study trust duty future fruit rust jury; study hard today for a bright future; try every truth right here;',
  },
  {
    id: 'lesson-5',
    level: 5,
    title: 'Full Top Row Mastery',
    focusKeys: 'Q W O P',
    difficulty: 'intermediate',
    tip: 'Use ring and pinky fingers gently for W/O and Q/P. Prioritize accuracy before speed.',
    text: 'power world quiet paper quote flower follow people poetry software proper; quiet scholars write powerful poetry for the open world;',
  },
  {
    id: 'lesson-6',
    level: 6,
    title: 'Bottom Row Essentials',
    focusKeys: 'Z X C V B N M',
    difficulty: 'intermediate',
    tip: 'Curl your fingers downward neatly instead of looking down at the keyboard.',
    text: 'mind brain exam science vector carbon oxygen number volume zoom box; modern exams combine clear memory, calm focus, and brave minds;',
  },
  {
    id: 'lesson-7',
    level: 7,
    title: 'Capitals & Punctuation',
    focusKeys: 'Shift , . ? !',
    difficulty: 'intermediate',
    tip: 'Hold the opposite Shift key when capitalizing letters so both hands stay balanced.',
    text: 'StudyFlow AI helps students across India! Can you type cleanly, accurately, and calmly? Practice each day: small steps build mastery.',
  },
  {
    id: 'lesson-8',
    level: 8,
    title: 'Numbers & STEM Symbols',
    focusKeys: '0-9 + - = ( ) %',
    difficulty: 'advanced',
    tip: 'Keep a steady rhythm when reaching up to the number row for formulas and equations.',
    text: 'In 2026, E = mc^2, F = ma, and water boils at 100 C (373.15 K). Solve 3x + 15 = 42, check 98.5% accuracy, and verify pi = 3.14159.',
  },
];

export const PASSAGES_BY_DIFFICULTY: Record<TypingDifficulty, string[]> = {
  beginner: [
    'Learning to type well saves hours every single week. Keep your eyes on the screen and let your fingers find each key naturally. Good posture and calm breathing help you stay steady from start to finish.',
    'Reading books opens doors to science, history, stories, and fresh ideas. Every chapter you finish adds new words to your mind and sharpens how clearly you think and write.',
    'The sun rises in the east and brings warm light across green fields, quiet towns, and busy schools. Morning hours are wonderful for revising notes and solving math problems.',
    'Great habits grow from small daily actions. Ten focused minutes of typing practice every morning will build stronger muscle memory than one rushed hour on Sunday night.',
  ],
  intermediate: [
    'Photosynthesis converts sunlight, water, and carbon dioxide into glucose and oxygen inside plant chloroplasts. This remarkable chemical reaction sustains nearly every food web on Earth and regulates our atmosphere.',
    'Artificial intelligence empowers curious students to break down complex equations, visualize three-dimensional molecules, practice multiple languages, and receive instant step-by-step feedback at their own pace.',
    'India has made extraordinary strides in space exploration through ISRO. Missions like Chandrayaan-3, Mangalyaan, and Aditya-L1 demonstrate how disciplined engineering and teamwork achieve historic milestones.',
    'Effective study schedules balance active recall, spaced repetition, focused breaks, and quality sleep. When you explain a concept in your own words, your brain builds durable neural pathways.',
  ],
  advanced: [
    'Quantum mechanics reveals that subatomic particles exhibit wave-particle duality, governed by probabilistic amplitudes rather than deterministic classical trajectories. Observing a superposed state alters its measurable outcome.',
    'Modern cryptographic protocols rely on asymmetric number theory, elliptic-curve algebra, and collision-resistant hash functions (SHA-256) to guarantee confidentiality, integrity, and authentication across global networks.',
    'Algorithms with O(n log n) time complexity—such as merge sort and heap sort—scale dramatically better than O(n^2) quadratic loops when processing 1,000,000+ records under strict memory budgets.',
    'Climate modeling integrates fluid dynamics, radiative transfer, ocean circulation, and biospheric carbon fluxes across nested spatiotemporal grids to project regional temperature and precipitation anomalies.',
  ],
};

const WORD_BANKS: Record<TypingDifficulty, string[]> = {
  beginner: [
    'book', 'note', 'read', 'desk', 'plan', 'time', 'fast', 'calm', 'good', 'work',
    'star', 'moon', 'tree', 'rain', 'wind', 'blue', 'gold', 'path', 'goal', 'mind',
    'math', 'atom', 'cell', 'wave', 'heat', 'line', 'code', 'play', 'team', 'idea',
    'learn', 'write', 'focus', 'skill', 'light', 'earth', 'water', 'sound', 'green', 'clear',
  ],
  intermediate: [
    'science', 'history', 'gravity', 'molecule', 'equation', 'language', 'keyboard', 'accuracy',
    'velocity', 'practice', 'progress', 'student', 'teacher', 'notebook', 'fraction', 'geometry',
    'universe', 'electron', 'strategy', 'momentum', 'question', 'solution', 'creative', 'database',
    'function', 'internet', 'software', 'research', 'revision', 'discover', 'mountain', 'electric',
  ],
  advanced: [
    'algorithm', 'thermodynamics', 'photosynthesis', 'cryptography', 'electromagnetic', 'differential',
    'architecture', 'asynchronous', 'equilibrium', 'biodiversity', 'spectroscopy', 'optimization',
    'nanotechnology', 'superposition', 'visualization', 'infrastructure', 'synchronization', 'hypothesis',
    'polynomial', 'mitochondria', 'neuroscience', 'astrophysics', 'acceleration', 'approximation',
  ],
};

export function getFingerForChar(ch: string): FingerGuideInfo {
  const c = ch.toLowerCase();
  if (c === ' ') {
    return { finger: 'Thumb (Spacebar)', hand: 'Thumbs', colorClass: 'bg-slate-600 text-white' };
  }
  if ('`1qaz'.includes(c)) {
    return { finger: 'Left Pinky', hand: 'Left', colorClass: 'bg-rose-500 text-white' };
  }
  if ('2wsx'.includes(c)) {
    return { finger: 'Left Ring', hand: 'Left', colorClass: 'bg-amber-500 text-slate-950' };
  }
  if ('3edc'.includes(c)) {
    return { finger: 'Left Middle', hand: 'Left', colorClass: 'bg-emerald-500 text-white' };
  }
  if ('45rtfgvb'.includes(c)) {
    return { finger: 'Left Index', hand: 'Left', colorClass: 'bg-sky-500 text-white' };
  }
  if ('67yuhjnm'.includes(c)) {
    return { finger: 'Right Index', hand: 'Right', colorClass: 'bg-indigo-500 text-white' };
  }
  if ('8ik,'.includes(c)) {
    return { finger: 'Right Middle', hand: 'Right', colorClass: 'bg-emerald-500 text-white' };
  }
  if ('9ol.'.includes(c)) {
    return { finger: 'Right Ring', hand: 'Right', colorClass: 'bg-amber-500 text-slate-950' };
  }
  return { finger: 'Right Pinky', hand: 'Right', colorClass: 'bg-rose-500 text-white' };
}

export function buildWordSprintText(difficulty: TypingDifficulty, count: number): string {
  const bank = WORD_BANKS[difficulty];
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(bank[Math.floor(Math.random() * bank.length)]);
  }
  return out.join(' ');
}

export function buildLongSpeedText(difficulty: TypingDifficulty, durationSec: number): string {
  const pool = PASSAGES_BY_DIFFICULTY[difficulty];
  const repeats = durationSec >= 300 ? 6 : durationSec >= 120 ? 3 : durationSec >= 60 ? 2 : 1;
  const start = Math.floor(Math.random() * pool.length);
  const parts: string[] = [];
  for (let i = 0; i < repeats; i++) {
    parts.push(pool[(start + i) % pool.length]);
  }
  return parts.join(' ');
}

export function getDailyChallengePassage(dateISO = getCurrentDateISO()): string {
  const all = [
    ...PASSAGES_BY_DIFFICULTY.intermediate,
    ...PASSAGES_BY_DIFFICULTY.advanced,
  ];
  let hash = 0;
  for (let i = 0; i < dateISO.length; i++) {
    hash = (hash * 31 + dateISO.charCodeAt(i)) >>> 0;
  }
  const first = all[hash % all.length];
  const second = all[(hash + 3) % all.length];
  return `${first} ${second}`;
}

export const KEYBOARD_ROWS = [
  ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

export type AvatarDiagramId =
  | 'none'
  | 'circuit'
  | 'triangle-pythagoras'
  | 'wave'
  | 'ray-optics'
  | 'projectile'
  | 'plant-cell'
  | 'animal-cell'
  | 'heart'
  | 'photosynthesis'
  | 'atom-bohr'
  | 'water-cycle'
  | 'coordinate-graph'
  | 'chemical-reaction'
  | 'timeline';

export type AvatarExpression =
  | 'friendly'
  | 'explaining'
  | 'excited'
  | 'thinking'
  | 'pointing';

export type AvatarTeacherId =
  | 'en-female'
  | 'en-male'
  | 'te-female'
  | 'te-male';

export interface AvatarTeacherProfile {
  id: AvatarTeacherId;
  name: string;
  nativeName: string;
  role: string;
  gender: 'female' | 'male';
  track: 'english' | 'telugu';
  teluguPersonaId?: 'kavya-te' | 'srinivas-te';
  accentHex: string;
  coatColor: number;
  accentColor: number;
  shirtColor: number;
  skinColor: number;
  hairColor: number;
  hasGlasses: boolean;
  isTraditionalSaree?: boolean;
  hasBindi?: boolean;
  tagline: string;
}

export const AVATAR_TEACHER_PROFILES: AvatarTeacherProfile[] = [
  {
    id: 'en-female',
    name: 'Prof. Clara',
    nativeName: 'English AI Teacher',
    role: 'Clear English · All Subjects',
    gender: 'female',
    track: 'english',
    accentHex: '#4f46e5',
    coatColor: 0x1e3a8a,
    accentColor: 0x38bdf8,
    shirtColor: 0xf8fafc,
    skinColor: 0xf2c6a0,
    hairColor: 0x2c1b12,
    hasGlasses: false,
    tagline: 'Locked English Voice · Step-by-Step Concepts',
  },
  {
    id: 'en-male',
    name: 'Prof. Vikram',
    nativeName: 'English AI Teacher',
    role: 'Clear English · STEM & Board Prep',
    gender: 'male',
    track: 'english',
    accentHex: '#2563eb',
    coatColor: 0x1e293b,
    accentColor: 0x60a5fa,
    shirtColor: 0xe0f2fe,
    skinColor: 0xdba576,
    hairColor: 0x18181b,
    hasGlasses: true,
    tagline: 'Locked English Voice · Formulas & Diagrams',
  },
  {
    id: 'te-female',
    name: 'Triveni Madam',
    nativeName: 'త్రివేణి గారు',
    role: 'తెలుగు AI ఉపాధ్యాయురాలు',
    gender: 'female',
    track: 'telugu',
    teluguPersonaId: 'kavya-te',
    accentHex: '#0d9488',
    coatColor: 0x0f766e,
    accentColor: 0xf59e0b,
    shirtColor: 0xfef3c7,
    skinColor: 0xd9a06e,
    hairColor: 0x141110,
    hasGlasses: false,
    isTraditionalSaree: true,
    hasBindi: true,
    tagline: 'Locked Telugu Voice · సులభమైన తెలుగు వివరణ',
  },
  {
    id: 'te-male',
    name: 'Satyanarayana Sir',
    nativeName: 'సత్యనారాయణ గారు',
    role: 'తెలుగు AI ఉపాధ్యాయుడు',
    gender: 'male',
    track: 'telugu',
    teluguPersonaId: 'srinivas-te',
    accentHex: '#0369a1',
    coatColor: 0x0369a1,
    accentColor: 0xfbbf24,
    shirtColor: 0xf8fafc,
    skinColor: 0xc98f5c,
    hairColor: 0x27272a,
    hasGlasses: true,
    tagline: 'Locked Telugu Voice · స్పష్టమైన తెలుగు బోధన',
  },
];

export const CLASSROOM_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Telugu',
  'Social Studies',
] as const;

export const QUICK_TOPIC_PRESETS: Record<string, string[]> = {
  Mathematics: [
    'Pythagoras Theorem & Solved Examples',
    'Quadratic Equations & Parabola Graph',
    'Linear Equations in Two Variables',
  ],
  Physics: [
    "Ohm's Law & Electric Circuits",
    'Convex Lens Ray Optics Diagram',
    'Transverse Waves & Frequency',
    'Projectile Motion Basics',
  ],
  Chemistry: [
    'Balancing Chemical Equations',
    "Bohr's Atomic Model & Electron Shells",
    'Acids, Bases and Salts Reactions',
  ],
  Biology: [
    'Plant Cell Structure & Organelles',
    'Human Heart & Blood Circulation',
    'Photosynthesis Process in Leaves',
    'Animal Cell Labelled Diagram',
  ],
  English: [
    'Tenses Made Simple with Examples',
    'Active and Passive Voice Rules',
    'Essay Writing & Paragraph Structure',
  ],
  Telugu: [
    'తెలుగు సంధులు & సమాసాలు',
    'అలంకారాలు - ఉదాహరణలతో వివరణ',
    'ఛందస్సు ప్రాథమిక నియమాలు',
  ],
  'Social Studies': [
    'The Water Cycle & Precipitation',
    'Indian Freedom Movement Timeline',
    'Indian Constitution Key Features',
  ],
};

export interface WhiteboardItem {
  kind: 'heading' | 'formula' | 'calculation' | 'equation' | 'bullet' | 'highlight' | 'note';
  text: string;
}

export interface AvatarLessonStep {
  stepNumber: number;
  title: string;
  narration: string;
  expression: AvatarExpression;
  highlightText: string;
  boardItems: WhiteboardItem[];
  diagram: AvatarDiagramId;
  diagramLabels?: string[];
  graphEquation?: string;
  chemicalEquation?: {
    reactants: string;
    products: string;
    condition?: string;
  };
}

export interface AvatarPracticeQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AvatarFlashcardSeed {
  front: string;
  back: string;
  hint: string;
  example: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface AvatarTeluguTerm {
  term: string;
  telugu: string;
  meaning: string;
}

export interface AvatarLessonPlan {
  id: string;
  lessonTitle: string;
  subject: string;
  summary: string;
  language: 'en' | 'te' | 'bilingual';
  teacherId: AvatarTeacherId;
  createdAt: number;
  steps: AvatarLessonStep[];
  practiceQuestions: AvatarPracticeQuestion[];
  flashcards: AvatarFlashcardSeed[];
  teluguKeyTerms: AvatarTeluguTerm[];
  completedSteps?: number[];
  quizScore?: number;
}

export interface AvatarStudentStats {
  xp: number;
  lessonsCompleted: number;
  stepsMastered: number;
  questionsAsked: number;
  quizzesCompleted: number;
  perfectQuizzes: number;
  imagesSolved: number;
  whiteboardExports: number;
  bilingualLessons: number;
  streakDays: number;
  lastActiveISO: string;
}

export interface AvatarBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressText: string;
  colorClass: string;
}

const HISTORY_KEY = 'studyflow_avatar_lesson_history_v1';
const STATS_KEY = 'studyflow_avatar_student_stats_v1';

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadLessonHistory(): AvatarLessonPlan[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AvatarLessonPlan[]).slice(0, 25) : [];
  } catch {
    return [];
  }
}

export function saveLessonToHistory(plan: AvatarLessonPlan): AvatarLessonPlan[] {
  const existing = loadLessonHistory().filter((item) => item.id !== plan.id);
  const next = [plan, ...existing].slice(0, 25);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore quota error
  }
  return next;
}

export function deleteLessonFromHistory(id: string): AvatarLessonPlan[] {
  const next = loadLessonHistory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadAvatarStats(): AvatarStudentStats {
  const defaults: AvatarStudentStats = {
    xp: 0,
    lessonsCompleted: 0,
    stepsMastered: 0,
    questionsAsked: 0,
    quizzesCompleted: 0,
    perfectQuizzes: 0,
    imagesSolved: 0,
    whiteboardExports: 0,
    bilingualLessons: 0,
    streakDays: 0,
    lastActiveISO: '',
  };
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<AvatarStudentStats>) };
  } catch {
    return defaults;
  }
}

export function updateAvatarStats(
  updater: (prev: AvatarStudentStats) => AvatarStudentStats
): AvatarStudentStats {
  const prev = loadAvatarStats();
  const today = todayISO();
  const updated = updater(prev);
  let nextStreak = updated.streakDays;
  if (prev.lastActiveISO !== today) {
    const yesterday = new Date(Date.now() - 86_400_000);
    const yISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    nextStreak = prev.lastActiveISO === yISO ? prev.streakDays + 1 : Math.max(1, prev.streakDays);
  }
  const finalStats: AvatarStudentStats = {
    ...updated,
    streakDays: nextStreak,
    lastActiveISO: today,
  };
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(finalStats));
  } catch {
    // ignore
  }
  return finalStats;
}

export function computeAvatarBadges(stats: AvatarStudentStats): AvatarBadge[] {
  return [
    {
      id: 'first-class',
      title: 'First Live Class',
      description: 'Complete your first AI Avatar Whiteboard lesson',
      unlocked: stats.lessonsCompleted >= 1,
      progressText: `${Math.min(1, stats.lessonsCompleted)}/1`,
      colorClass: 'from-indigo-500 to-blue-600',
    },
    {
      id: 'curious-mind',
      title: 'Curious Scholar',
      description: 'Ask 5 live questions during classroom lessons',
      unlocked: stats.questionsAsked >= 5,
      progressText: `${Math.min(5, stats.questionsAsked)}/5`,
      colorClass: 'from-violet-500 to-purple-600',
    },
    {
      id: 'quiz-ace',
      title: 'Quiz Champion',
      description: 'Score 100% on a post-lesson practice quiz',
      unlocked: stats.perfectQuizzes >= 1,
      progressText: `${Math.min(1, stats.perfectQuizzes)}/1`,
      colorClass: 'from-emerald-500 to-teal-600',
    },
    {
      id: 'bilingual-pro',
      title: 'English + తెలుగు Pro',
      description: 'Study 2 Telugu or Bilingual lessons',
      unlocked: stats.bilingualLessons >= 2,
      progressText: `${Math.min(2, stats.bilingualLessons)}/2`,
      colorClass: 'from-amber-500 to-orange-600',
    },
    {
      id: 'board-artist',
      title: 'Note Archivist',
      description: 'Export 2 whiteboard notes as PDF or PNG',
      unlocked: stats.whiteboardExports >= 2,
      progressText: `${Math.min(2, stats.whiteboardExports)}/2`,
      colorClass: 'from-cyan-500 to-sky-600',
    },
    {
      id: 'vision-solver',
      title: 'Textbook Solver',
      description: 'Upload and solve a textbook question image',
      unlocked: stats.imagesSolved >= 1,
      progressText: `${Math.min(1, stats.imagesSolved)}/1`,
      colorClass: 'from-rose-500 to-pink-600',
    },
  ];
}

export function createStarterLesson(language: 'en' | 'te' | 'bilingual'): AvatarLessonPlan {
  if (language === 'te') {
    return {
      id: 'starter-ohms-te',
      lessonTitle: 'ఓమ్ నియమం & విద్యుత్ వలయం (Ohm\'s Law)',
      subject: 'Physics',
      summary: 'వోల్టేజ్ (V), విద్యుత్ ప్రవాహం (I), మరియు నిరోధం (R) మధ్య సంబంధాన్ని సులభంగా ఉదాహరణలతో నేర్చుకుందాం.',
      language: 'te',
      teacherId: 'te-female',
      createdAt: Date.now(),
      steps: [
        {
          stepNumber: 1,
          title: 'ఓమ్ నియమం పరిచయం',
          narration:
            'నమస్కారం విద్యార్థులారా! ఈరోజు మనం భౌతిక శాస్త్రంలో అత్యంత ముఖ్యమైన ఓమ్ నియమం గురించి నేర్చుకుందాం. స్థిరమైన ఉష్ణోగ్రత వద్ద, వాహకం ద్వారా ప్రవహించే విద్యుత్ ప్రవాహం దాని చివరల మధ్య ఉన్న పొటెన్షియల్ తేడాకు అనులోమానుపాతంలో ఉంటుంది.',
          expression: 'friendly',
          highlightText: 'V ∝ I  →  V = I × R (వోల్టేజ్ = కరెంట్ × నిరోధం)',
          boardItems: [
            { kind: 'heading', text: 'ఓమ్ నియమం (Ohm\'s Law)' },
            { kind: 'formula', text: 'V = I × R' },
            { kind: 'bullet', text: 'V = పొటెన్షియల్ తేడా (Volts - V)' },
            { kind: 'bullet', text: 'I = విద్యుత్ ప్రవాహం (Amperes - A)' },
            { kind: 'bullet', text: 'R = నిరోధం (Ohms - Ω)' },
          ],
          diagram: 'circuit',
          diagramLabels: ['Battery (V)', 'Resistor (R)', 'Current (I)', 'Switch'],
        },
        {
          stepNumber: 2,
          title: 'ఉదాహరణ లెక్క (Solved Example)',
          narration:
            'ఇప్పుడు ఒక సులభమైన లెక్క చేద్దాం. 12 వోల్టుల బ్యాటరీని 4 ఓమ్‌ల నిరోధానికి కలిపితే, వలయంలో ఎంత కరెంట్ ప్రవహిస్తుంది? సూత్రం I = V / R వాడితే 12 భాగాహారం 4 అంటే 3 ఆంపియర్లు వస్తుంది.',
          expression: 'pointing',
          highlightText: 'సమాధానం: I = 12V ÷ 4Ω = 3 A (ఆంపియర్లు)',
          boardItems: [
            { kind: 'note', text: 'ఇచ్చినవి: V = 12 V,  R = 4 Ω' },
            { kind: 'formula', text: 'I = V ÷ R' },
            { kind: 'calculation', text: 'I = 12 ÷ 4' },
            { kind: 'highlight', text: 'I = 3 Amperes (3 A)' },
          ],
          diagram: 'circuit',
          diagramLabels: ['12V Battery', 'R = 4 Ω', 'I = 3 A', 'Closed Switch'],
        },
      ],
      practiceQuestions: [
        {
          question: 'V = 24 V మరియు R = 6 Ω అయితే, కరెంట్ (I) ఎంత?',
          options: ['2 A', '4 A', '6 A', '18 A'],
          correctIndex: 1,
          explanation: 'I = V ÷ R = 24 ÷ 6 = 4 A.',
        },
        {
          question: 'నిరోధం (Resistance) యొక్క SI ప్రమాణం ఏమిటి?',
          options: ['Volt', 'Ampere', 'Ohm (Ω)', 'Watt'],
          correctIndex: 2,
          explanation: 'నిరోధాన్ని ఓమ్ (Ω) లలో కొలుస్తారు.',
        },
        {
          question: 'I = 2 A మరియు R = 5 Ω అయితే వోల్టేజ్ (V) ఎంత?',
          options: ['2.5 V', '7 V', '10 V', '25 V'],
          correctIndex: 2,
          explanation: 'V = I × R = 2 × 5 = 10 V.',
        },
      ],
      flashcards: [
        {
          front: 'ఓమ్ నియమం సూత్రం ఏమిటి?',
          back: 'V = I × R (వోల్టేజ్ = కరెంట్ × నిరోధం)',
          hint: 'V, I, R త్రిభుజం గుర్తుంచుకోండి',
          example: 'V = 12V, R = 4Ω → I = 3A',
          difficulty: 'easy',
        },
        {
          front: 'విద్యుత్ నిరోధం (Resistance) SI ప్రమాణం?',
          back: 'ఓమ్ (Ohm, Ω)',
          hint: 'జార్జ్ సైమన్ ఓమ్ పేరు మీద',
          example: 'R = 10 Ω',
          difficulty: 'easy',
        },
      ],
      teluguKeyTerms: [
        { term: 'Voltage', telugu: 'వోల్టేజ్ / పొటెన్షియల్ తేడా', meaning: 'ఎలక్ట్రాన్లను నెట్టే శక్తి (V)' },
        { term: 'Current', telugu: 'విద్యుత్ ప్రవాహం', meaning: 'ఛార్జ్ ప్రవహించే రేటు (A)' },
        { term: 'Resistance', telugu: 'విద్యుత్ నిరోధం', meaning: 'ప్రవాహాన్ని అడ్డుకునే గుణం (Ω)' },
      ],
    };
  }

  return {
    id: 'starter-ohms-en',
    lessonTitle: "Ohm's Law & Simple Electric Circuits",
    subject: 'Physics',
    summary: 'Master the core relationship between Voltage (V), Current (I), and Resistance (R) with a labelled circuit diagram and step-by-step calculation.',
    language,
    teacherId: 'en-female',
    createdAt: Date.now(),
    steps: [
      {
        stepNumber: 1,
        title: "What is Ohm's Law?",
        narration:
          'Welcome to the 3D AI Avatar Classroom! Today we will master Ohm\'s Law. At constant temperature, the electric current flowing through a conductor is directly proportional to the voltage across its ends.',
        expression: 'friendly',
        highlightText: 'Key Rule: V = I × R  (Voltage = Current × Resistance)',
        boardItems: [
          { kind: 'heading', text: "Ohm's Law Foundation" },
          { kind: 'formula', text: 'V = I × R' },
          { kind: 'bullet', text: 'V = Voltage / Potential Difference (Volts, V)' },
          { kind: 'bullet', text: 'I = Electric Current (Amperes, A)' },
          { kind: 'bullet', text: 'R = Electrical Resistance (Ohms, Ω)' },
        ],
        diagram: 'circuit',
        diagramLabels: ['Battery (V)', 'Resistor (R)', 'Current (I)', 'Switch'],
      },
      {
        stepNumber: 2,
        title: 'Step-by-Step Worked Example',
        narration:
          'Let us look at the whiteboard circuit. Suppose a 12-volt battery is connected to a 4-ohm resistor. To find the current, rearrange the formula to I equals V divided by R. Twelve divided by four gives 3 amperes!',
        expression: 'pointing',
        highlightText: 'Final Answer: I = 12 V ÷ 4 Ω = 3 A',
        boardItems: [
          { kind: 'note', text: 'Given: V = 12 V,   R = 4 Ω,   Find: I = ?' },
          { kind: 'formula', text: 'I = V ÷ R' },
          { kind: 'calculation', text: 'Step 1: Substitute values → I = 12 ÷ 4' },
          { kind: 'highlight', text: 'Result: I = 3 Amperes (3 A)' },
        ],
        diagram: 'circuit',
        diagramLabels: ['12V Battery', 'R = 4 Ω', 'I = 3 A', 'Closed Switch'],
      },
      {
        stepNumber: 3,
        title: 'Quick Memory Triangle & Summary',
        narration:
          'Remember the three forms: V equals I times R, I equals V over R, and R equals V over I. Double the voltage and the current doubles; double the resistance and the current drops in half. Ask me any question or try the practice quiz!',
        expression: 'excited',
        highlightText: 'Higher Resistance → Lower Current (at same Voltage)',
        boardItems: [
          { kind: 'formula', text: 'V = I × R   |   I = V / R   |   R = V / I' },
          { kind: 'bullet', text: 'If V doubles (same R) → Current doubles' },
          { kind: 'bullet', text: 'If R doubles (same V) → Current halves' },
          { kind: 'note', text: 'Try typing any topic above to generate a live lesson!' },
        ],
        diagram: 'coordinate-graph',
        graphEquation: '0.5*x',
        diagramLabels: ['I vs V Linear Graph'],
      },
    ],
    practiceQuestions: [
      {
        question: 'A 24 V battery is connected across a 6 Ω resistor. What is the current I?',
        options: ['2 A', '4 A', '6 A', '18 A'],
        correctIndex: 1,
        explanation: 'Using Ohm\'s Law, I = V ÷ R = 24 ÷ 6 = 4 A.',
      },
      {
        question: 'What is the SI unit of electrical resistance?',
        options: ['Volt (V)', 'Ampere (A)', 'Ohm (Ω)', 'Joule (J)'],
        correctIndex: 2,
        explanation: 'Electrical resistance is measured in Ohms (Ω).',
      },
      {
        question: 'If current is 2 A and resistance is 5 Ω, what is the voltage across the resistor?',
        options: ['2.5 V', '7 V', '10 V', '25 V'],
        correctIndex: 2,
        explanation: 'V = I × R = 2 A × 5 Ω = 10 V.',
      },
    ],
    flashcards: [
      {
        front: "State Ohm's Law formula",
        back: 'V = I × R (Voltage = Current × Resistance)',
        hint: 'Relates V, I, and R',
        example: '12 V = 3 A × 4 Ω',
        difficulty: 'easy',
      },
      {
        front: 'What happens to current if resistance doubles at constant voltage?',
        back: 'Current becomes half (inversely proportional).',
        hint: 'I = V / R',
        example: '12V / 4Ω = 3A → 12V / 8Ω = 1.5A',
        difficulty: 'medium',
      },
      {
        front: 'What is the SI unit of electric current?',
        back: 'Ampere (A)',
        hint: 'Measured using an ammeter',
        example: 'I = 2.5 A',
        difficulty: 'easy',
      },
    ],
    teluguKeyTerms: [
      { term: 'Voltage', telugu: 'వోల్టేజ్', meaning: 'Potential difference pushing charge (V)' },
      { term: 'Current', telugu: 'విద్యుత్ ప్రవాహం', meaning: 'Flow of electric charge per second (A)' },
      { term: 'Resistance', telugu: 'నిరోధం', meaning: 'Opposition offered to current flow (Ω)' },
    ],
  };
}

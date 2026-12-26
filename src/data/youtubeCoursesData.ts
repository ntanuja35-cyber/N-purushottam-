export type YouTubeCourseCategoryId =
  | 'all'
  | 'school-primary'
  | 'school-middle'
  | 'school-high'
  | 'intermediate'
  | 'competitive'
  | 'college'
  | 'coding-ai'
  | 'languages-skills'
  | 'creative-science';

export interface YouTubeVideoItem {
  id: string;
  title: string;
  channel: string;
  duration: string;
  views: string;
  published: string;
  thumbnail: string;
  url: string;
}

export interface YouTubeCoursePreset {
  id: string;
  category: Exclude<YouTubeCourseCategoryId, 'all'>;
  title: string;
  teluguTitle: string;
  subtitle: string;
  levelLabel: string;
  query: string;
  teluguQuery: string;
  hindiQuery: string;
  accentHex: string;
  channelHint: string;
}

export interface YouTubeChannelItem {
  name: string;
  category: Exclude<YouTubeCourseCategoryId, 'all'>;
  topic: string;
  teluguTopic: string;
  url: string;
  accentHex: string;
}

export const YOUTUBE_COURSE_CATEGORIES: Array<{
  id: YouTubeCourseCategoryId;
  label: string;
  teluguLabel: string;
}> = [
  { id: 'all', label: 'All Classes & Courses', teluguLabel: 'అన్ని తరగతులు & కోర్సులు' },
  { id: 'school-primary', label: 'Class 1–5', teluguLabel: 'తరగతి 1–5' },
  { id: 'school-middle', label: 'Class 6–8', teluguLabel: 'తరగతి 6–8' },
  { id: 'school-high', label: 'Class 9–10', teluguLabel: 'తరగతి 9–10' },
  { id: 'intermediate', label: 'Inter 11–12', teluguLabel: 'ఇంటర్ 11–12' },
  { id: 'competitive', label: 'JEE / NEET / UPSC', teluguLabel: 'పోటీ పరీక్షలు' },
  { id: 'college', label: 'B.Tech & Degree', teluguLabel: 'B.Tech & డిగ్రీ' },
  { id: 'coding-ai', label: 'Coding & AI', teluguLabel: 'కోడింగ్ & AI' },
  { id: 'languages-skills', label: 'Languages & Skills', teluguLabel: 'భాషలు & స్కిల్స్' },
  { id: 'creative-science', label: 'Science, Labs & Yoga', teluguLabel: 'సైన్స్ & యోగా' },
];

export const YOUTUBE_COURSE_PRESETS: YouTubeCoursePreset[] = [
  // Primary (Class 1–5)
  {
    id: 'c1-5-english',
    category: 'school-primary',
    title: 'Class 1–3 English & Phonics',
    teluguTitle: 'తరగతి 1–3 ఇంగ్లీష్ & ఫోనిక్స్',
    subtitle: 'Reading, phonics, stories & basic grammar',
    levelLabel: 'Primary',
    query: 'Class 1 2 3 English grammar phonics kids lesson',
    teluguQuery: '1 2 3 class English lessons Telugu medium',
    hindiQuery: 'Class 1 2 3 English grammar Hindi explanation',
    accentHex: '#2563eb',
    channelHint: 'NCERT / Periwinkle',
  },
  {
    id: 'c1-5-maths',
    category: 'school-primary',
    title: 'Class 1–5 Maths Basics',
    teluguTitle: 'తరగతి 1–5 గణితం బేసిక్స్',
    subtitle: 'Numbers, tables, fractions & shapes',
    levelLabel: 'Primary',
    query: 'Class 4 5 Maths fractions multiplication lesson',
    teluguQuery: '5th class Maths lessons Telugu',
    hindiQuery: 'Class 5 Maths full chapter Hindi',
    accentHex: '#059669',
    channelHint: 'Khan Academy Kids',
  },
  {
    id: 'c1-5-evs',
    category: 'school-primary',
    title: 'Class 3–5 EVS & Science',
    teluguTitle: 'తరగతి 3–5 EVS & సైన్స్',
    subtitle: 'Plants, animals, solar system & water cycle',
    levelLabel: 'Primary',
    query: 'Class 4 5 EVS science animated lesson',
    teluguQuery: '5th class EVS science lessons Telugu',
    hindiQuery: 'Class 5 EVS science chapter Hindi',
    accentHex: '#d97706',
    channelHint: 'Magnet Brains',
  },

  // Middle School (Class 6–8)
  {
    id: 'c6-maths',
    category: 'school-middle',
    title: 'Class 6 Maths & Science',
    teluguTitle: '6వ తరగతి గణితం & సైన్స్',
    subtitle: 'Integers, geometry, magnets & food',
    levelLabel: 'Class 6',
    query: 'Class 6 Maths and Science full chapter lesson',
    teluguQuery: '6th class Maths Science lessons AP TS Telugu',
    hindiQuery: 'Class 6 Science Maths full chapter Hindi',
    accentHex: '#0284c7',
    channelHint: 'NCERT Official',
  },
  {
    id: 'c7-all',
    category: 'school-middle',
    title: 'Class 7 All Subjects',
    teluguTitle: '7వ తరగతి అన్ని సబ్జెక్టులు',
    subtitle: 'Fractions, heat, acids & Indian history',
    levelLabel: 'Class 7',
    query: 'Class 7 Science Maths full chapter explanation',
    teluguQuery: '7th class Maths Science lessons Telugu',
    hindiQuery: 'Class 7 Science Maths Hindi medium',
    accentHex: '#0d9488',
    channelHint: 'Magnet Brains',
  },
  {
    id: 'c8-all',
    category: 'school-middle',
    title: 'Class 8 Maths, Physics & Bio',
    teluguTitle: '8వ తరగతి గణితం & సైన్స్',
    subtitle: 'Linear equations, force, cells & sound',
    levelLabel: 'Class 8',
    query: 'Class 8 Maths Science force friction cell lesson',
    teluguQuery: '8th class physical science maths lessons Telugu',
    hindiQuery: 'Class 8 Maths Science one shot Hindi',
    accentHex: '#4f46e5',
    channelHint: 'Physics Wallah Foundation',
  },

  // High School (Class 9–10)
  {
    id: 'c9-maths-sci',
    category: 'school-high',
    title: 'Class 9 Maths & Science',
    teluguTitle: '9వ తరగతి గణితం & సైన్స్',
    subtitle: 'Motion, laws of Newton, atoms & polynomials',
    levelLabel: 'Class 9',
    query: 'Class 9 Physics motion laws of newton full chapter',
    teluguQuery: '9th class physics maths lessons AP TS Telugu',
    hindiQuery: 'Class 9 Science Physics one shot Hindi',
    accentHex: '#2563eb',
    channelHint: 'Physics Wallah / Manocha',
  },
  {
    id: 'c10-maths',
    category: 'school-high',
    title: 'Class 10 Maths Complete',
    teluguTitle: '10వ తరగతి గణితం పూర్తి పాఠాలు',
    subtitle: 'Trigonometry, quadratics, statistics & AP/TS SSC',
    levelLabel: 'Class 10',
    query: 'Class 10 Maths trigonometry quadratic equations full chapter',
    teluguQuery: '10th class Maths AP TS SSC full lessons Telugu',
    hindiQuery: 'Class 10 Maths full syllabus one shot Hindi',
    accentHex: '#4338ca',
    channelHint: 'Dear Sir / Vedantu',
  },
  {
    id: 'c10-physics',
    category: 'school-high',
    title: 'Class 10 Physics & Chemistry',
    teluguTitle: '10వ తరగతి ఫిజిక్స్ & కెమిస్ట్రీ',
    subtitle: 'Electricity, Ohm’s Law, optics & carbon compounds',
    levelLabel: 'Class 10',
    query: 'Class 10 Physics electricity light reflection full chapter',
    teluguQuery: '10th class physical science AP TS lessons Telugu',
    hindiQuery: 'Class 10 Physics Chemistry one shot Hindi',
    accentHex: '#0284c7',
    channelHint: 'Manocha Academy',
  },
  {
    id: 'c10-biology-social',
    category: 'school-high',
    title: 'Class 10 Biology & Social',
    teluguTitle: '10వ తరగతి బయాలజీ & సోషల్',
    subtitle: 'Life processes, heredity, geography & civics',
    levelLabel: 'Class 10',
    query: 'Class 10 Biology life processes full chapter lesson',
    teluguQuery: '10th class biology social lessons Telugu',
    hindiQuery: 'Class 10 Biology life processes Hindi',
    accentHex: '#16a34a',
    channelHint: 'Vedantu Telugu / PW',
  },

  // Intermediate / Class 11–12
  {
    id: 'c11-mpc',
    category: 'intermediate',
    title: 'Class 11 MPC (Maths, Phy, Chem)',
    teluguTitle: 'ఇంటర్ 1వ సంవత్సరం MPC',
    subtitle: 'Calculus basics, kinematics, thermodynamics',
    levelLabel: 'Class 11',
    query: 'Class 11 Physics kinematics Maths calculus full lecture',
    teluguQuery: 'Inter 1st year MPC Maths Physics Telugu lessons',
    hindiQuery: 'Class 11 Physics Maths one shot Hindi',
    accentHex: '#2563eb',
    channelHint: 'Vedantu Telugu / PW',
  },
  {
    id: 'c12-mpc',
    category: 'intermediate',
    title: 'Class 12 MPC Board Prep',
    teluguTitle: 'ఇంటర్ 2వ సంవత్సరం MPC',
    subtitle: 'Electrostatics, integration, organic chemistry',
    levelLabel: 'Class 12',
    query: 'Class 12 Physics electrostatics Maths integration full chapter',
    teluguQuery: 'Inter 2nd year MPC Maths Physics Chemistry Telugu',
    hindiQuery: 'Class 12 Physics Maths one shot Hindi',
    accentHex: '#7c3aed',
    channelHint: 'Physics Wallah',
  },
  {
    id: 'c11-12-bipc',
    category: 'intermediate',
    title: 'Inter BiPC (Botany & Zoology)',
    teluguTitle: 'ఇంటర్ BiPC (బోటనీ & జువాలజీ)',
    subtitle: 'Genetics, human physiology & cell biology',
    levelLabel: 'Inter 11–12',
    query: 'Class 12 Biology genetics human physiology lecture',
    teluguQuery: 'Inter BiPC Botany Zoology lessons Telugu',
    hindiQuery: 'Class 12 Biology genetics one shot Hindi',
    accentHex: '#15803d',
    channelHint: 'PW / Khan Academy',
  },
  {
    id: 'c11-12-cec-mec',
    category: 'intermediate',
    title: 'Commerce, Accounts & Economics',
    teluguTitle: 'కామర్స్, అకౌంట్స్ & ఎకనామిక్స్ (CEC/MEC)',
    subtitle: 'Accountancy, macroeconomics & business studies',
    levelLabel: 'Inter 11–12',
    query: 'Class 11 12 Accountancy Economics full chapter',
    teluguQuery: 'Inter CEC MEC Accountancy Economics Telugu',
    hindiQuery: 'Class 12 Accountancy Economics Hindi',
    accentHex: '#b45309',
    channelHint: 'Rajat Arora / Commerce Baba',
  },

  // Competitive Exams
  {
    id: 'jee-main-adv',
    category: 'competitive',
    title: 'JEE Main & Advanced',
    teluguTitle: 'JEE మెయిన్ & అడ్వాన్స్‌డ్',
    subtitle: 'High-weightage Physics, Chemistry & Maths one-shots',
    levelLabel: 'JEE',
    query: 'JEE Main Physics Chemistry Maths one shot revision',
    teluguQuery: 'JEE Mains EAMCET classes Telugu',
    hindiQuery: 'JEE Main one shot Physics Chemistry Maths Hindi',
    accentHex: '#dc2626',
    channelHint: 'Physics Wallah / Vedantu',
  },
  {
    id: 'neet-ug',
    category: 'competitive',
    title: 'NEET UG Preparation',
    teluguTitle: 'NEET UG ప్రిపరేషన్',
    subtitle: 'NCERT Biology, Organic Chemistry & Physics',
    levelLabel: 'NEET',
    query: 'NEET UG Biology Chemistry Physics full chapter one shot',
    teluguQuery: 'NEET classes in Telugu Vedantu',
    hindiQuery: 'NEET UG NCERT Biology Chemistry Hindi',
    accentHex: '#059669',
    channelHint: 'PW NEET / Unacademy',
  },
  {
    id: 'upsc-ias',
    category: 'competitive',
    title: 'UPSC Civil Services (IAS/IPS)',
    teluguTitle: 'UPSC సివిల్స్ (IAS/IPS)',
    subtitle: 'Polity (Laxmikanth), Economy, History & Current Affairs',
    levelLabel: 'UPSC',
    query: 'UPSC Indian Polity Economy Geography full lecture',
    teluguQuery: 'UPSC APPSC TSPSC polity history classes Telugu',
    hindiQuery: 'UPSC Polity History Geography marathon Hindi',
    accentHex: '#ea580c',
    channelHint: 'StudyIQ / Drishti IAS',
  },
  {
    id: 'appsc-ssc-bank',
    category: 'competitive',
    title: 'APPSC, TSPSC, SSC & Banking',
    teluguTitle: 'APPSC, TSPSC, SSC & బ్యాంకింగ్',
    subtitle: 'Reasoning, aptitude, GS & AP/TS Group exams',
    levelLabel: 'Govt Exams',
    query: 'SSC CGL Banking quantitative aptitude reasoning class',
    teluguQuery: 'APPSC TSPSC Group 2 reasoning arithmetic Telugu',
    hindiQuery: 'SSC CGL Maths reasoning marathon Hindi',
    accentHex: '#0284c7',
    channelHint: 'Adda247 / Adda247 Telugu',
  },

  // College & Degree
  {
    id: 'btech-eng',
    category: 'college',
    title: 'B.Tech & Engineering Lectures',
    teluguTitle: 'B.Tech & ఇంజనీరింగ్ పాఠాలు',
    subtitle: 'Engineering Maths, OS, DBMS, Circuits & Networks',
    levelLabel: 'B.Tech',
    query: 'BTech DBMS Operating Systems Engineering Maths full course',
    teluguQuery: 'BTech CSE DBMS OS classes Telugu',
    hindiQuery: 'BTech DBMS OS Computer Networks one shot Hindi',
    accentHex: '#4f46e5',
    channelHint: 'Gate Smashers / NPTEL',
  },
  {
    id: 'bsc-msc',
    category: 'college',
    title: 'B.Sc / M.Sc Science & Maths',
    teluguTitle: 'B.Sc / M.Sc సైన్స్ & గణితం',
    subtitle: 'Linear algebra, quantum mechanics & organic synthesis',
    levelLabel: 'Degree',
    query: 'MIT OpenCourseWare linear algebra quantum physics lecture',
    teluguQuery: 'Degree BSc Physics Maths Chemistry classes Telugu',
    hindiQuery: 'BSc Physics Maths Chemistry full lecture Hindi',
    accentHex: '#0f766e',
    channelHint: 'MIT OCW / 3Blue1Brown',
  },
  {
    id: 'bcom-mba',
    category: 'college',
    title: 'B.Com, MBA & Finance',
    teluguTitle: 'B.Com, MBA & ఫైనాన్స్',
    subtitle: 'Financial accounting, corporate finance & marketing',
    levelLabel: 'Commerce',
    query: 'Financial accounting MBA corporate finance full course',
    teluguQuery: 'BCom financial accounting taxation Telugu',
    hindiQuery: 'BCom MBA financial accounting Hindi',
    accentHex: '#d97706',
    channelHint: 'Accounting Stuff / CA Parag',
  },

  // Coding & AI
  {
    id: 'coding-python',
    category: 'coding-ai',
    title: 'Python Full Course',
    teluguTitle: 'పైథాన్ (Python) పూర్తి కోర్సు',
    subtitle: 'Zero to hero Python programming & projects',
    levelLabel: 'Beginner–Pro',
    query: 'Python full course for beginners tutorial',
    teluguQuery: 'Python full course in Telugu',
    hindiQuery: 'Python full course Hindi CodeWithHarry',
    accentHex: '#2563eb',
    channelHint: 'freeCodeCamp / CodeWithHarry',
  },
  {
    id: 'coding-web',
    category: 'coding-ai',
    title: 'Web Development (HTML/CSS/JS/React)',
    teluguTitle: 'వెబ్ డెవలప్‌మెంట్ పూర్తి కోర్సు',
    subtitle: 'Full-stack frontend, JavaScript, React & Node.js',
    levelLabel: 'Full Stack',
    query: 'HTML CSS JavaScript React full course tutorial',
    teluguQuery: 'Web development HTML CSS JavaScript Telugu',
    hindiQuery: 'Web development full course Hindi Apna College',
    accentHex: '#0891b2',
    channelHint: 'Apna College / freeCodeCamp',
  },
  {
    id: 'coding-dsa',
    category: 'coding-ai',
    title: 'Java, C++ & DSA Placement',
    teluguTitle: 'Java, C++ & DSA ప్లేస్‌మెంట్ కోర్సు',
    subtitle: 'Data structures, algorithms & interview coding',
    levelLabel: 'Placements',
    query: 'Data structures and algorithms full course Java C++',
    teluguQuery: 'Java DSA full course in Telugu',
    hindiQuery: 'DSA complete course Java C++ Hindi',
    accentHex: '#7c3aed',
    channelHint: 'Striver / Apna College',
  },
  {
    id: 'coding-ai-ml',
    category: 'coding-ai',
    title: 'Data Science, AI & Machine Learning',
    teluguTitle: 'డేటా సైన్స్, AI & మెషీన్ లెర్నింగ్',
    subtitle: 'Neural networks, GenAI, SQL & Python ML',
    levelLabel: 'AI / ML',
    query: 'Machine learning artificial intelligence full course beginners',
    teluguQuery: 'Artificial intelligence machine learning course Telugu',
    hindiQuery: 'Machine learning AI full course Hindi',
    accentHex: '#4338ca',
    channelHint: '3Blue1Brown / Krish Naik',
  },

  // Languages & Skills
  {
    id: 'skill-english',
    category: 'languages-skills',
    title: 'Spoken English & Grammar',
    teluguTitle: 'స్పోకెన్ ఇంగ్లీష్ & గ్రామర్',
    subtitle: 'Fluent speaking, tenses, vocabulary & pronunciation',
    levelLabel: 'All Ages',
    query: 'Spoken English grammar full course beginners',
    teluguQuery: 'Spoken English through Telugu full course',
    hindiQuery: 'Spoken English full course Hindi Dear Sir',
    accentHex: '#0d9488',
    channelHint: 'Dear Sir / English Connection',
  },
  {
    id: 'skill-telugu-hindi',
    category: 'languages-skills',
    title: 'Telugu & Hindi Language Lessons',
    teluguTitle: 'తెలుగు & హిందీ భాషా పాఠాలు',
    subtitle: 'Reading, writing, grammar & speaking fluency',
    levelLabel: 'Languages',
    query: 'Learn Telugu and Hindi grammar reading beginners',
    teluguQuery: 'Telugu vyakaranam grammar full lessons',
    hindiQuery: 'Hindi vyakaran full course explanation',
    accentHex: '#ea580c',
    channelHint: 'Learn Telugu / Hindi Vyakaran',
  },
  {
    id: 'skill-career',
    category: 'languages-skills',
    title: 'Typing, MS Office & Interviews',
    teluguTitle: 'టైపింగ్, MS Office & ఇంటర్వ్యూ స్కిల్స్',
    subtitle: 'Excel, Word, PowerPoint, resume & job prep',
    levelLabel: 'Career',
    query: 'MS Excel Word PowerPoint full course beginners',
    teluguQuery: 'MS Office Excel Word tutorial Telugu',
    hindiQuery: 'MS Excel full course Hindi tutorial',
    accentHex: '#1d4ed8',
    channelHint: 'Kevin Stratvert / Learn More',
  },

  // Science, Creative & Wellness
  {
    id: 'lab-science',
    category: 'creative-science',
    title: 'Science Experiments & Robotics',
    teluguTitle: 'సైన్స్ ప్రయోగాలు & రోబోటిక్స్',
    subtitle: 'Physics demos, chemistry lab, Arduino & robotics',
    levelLabel: 'Hands-on',
    query: 'Amazing physics chemistry science experiments explained',
    teluguQuery: 'Science experiments explained in Telugu',
    hindiQuery: 'Science experiments Arduino robotics Hindi',
    accentHex: '#2563eb',
    channelHint: 'Veritasium / Kurzgesagt',
  },
  {
    id: 'creative-design',
    category: 'creative-science',
    title: 'Graphic Design & Video Editing',
    teluguTitle: 'గ్రాఫిక్ డిజైన్ & వీడియో ఎడిటింగ్',
    subtitle: 'Canva, Figma, Photoshop & CapCut tutorials',
    levelLabel: 'Creative',
    query: 'Canva Figma video editing full beginner tutorial',
    teluguQuery: 'Canva video editing tutorial Telugu',
    hindiQuery: 'Graphic design video editing course Hindi',
    accentHex: '#e11d48',
    channelHint: 'Flux Academy / GFXMentor',
  },
  {
    id: 'wellness-yoga',
    category: 'creative-science',
    title: 'Student Yoga, Focus & Meditation',
    teluguTitle: 'విద్యార్థులకు యోగా & ఏకాగ్రత',
    subtitle: 'Morning yoga, pranayama & memory focus exercises',
    levelLabel: 'Wellness',
    query: 'Morning yoga pranayama concentration for students',
    teluguQuery: 'Yoga pranayama for students memory Telugu',
    hindiQuery: 'Student yoga concentration pranayama Hindi',
    accentHex: '#16a34a',
    channelHint: 'Yoga With Adriene / Fit Tuber',
  },
];

export const YOUTUBE_MASTER_CHANNELS: YouTubeChannelItem[] = [
  { name: 'Khan Academy', category: 'school-high', topic: 'Class 1–12 Maths, Physics & Biology', teluguTopic: 'గణితం, ఫిజిక్స్ & బయాలజీ', url: 'https://www.youtube.com/@khanacademy', accentHex: '#15803d' },
  { name: 'Physics Wallah', category: 'competitive', topic: 'Class 9–12, JEE & NEET', teluguTopic: 'JEE, NEET & బోర్డు పరీక్షలు', url: 'https://www.youtube.com/@PhysicsWallah', accentHex: '#4f46e5' },
  { name: 'Vedantu Telugu', category: 'school-high', topic: 'AP & TS Class 10, Inter, EAMCET & NEET', teluguTopic: 'AP/TS 10వ తరగతి, ఇంటర్ & NEET', url: 'https://www.youtube.com/@VedantuTelugu', accentHex: '#ea580c' },
  { name: 'NCERT Official', category: 'school-middle', topic: 'Official Class 1–12 Textbooks & Lessons', teluguTopic: 'NCERT అధికారిక పాఠాలు', url: 'https://www.youtube.com/@NCERTOFFICIAL', accentHex: '#0284c7' },
  { name: 'Magnet Brains', category: 'school-middle', topic: 'Free Complete Class 1–12 Chapters', teluguTopic: 'తరగతి 1–12 ఉచిత పూర్తి పాఠాలు', url: 'https://www.youtube.com/@MagnetBrainsEducation', accentHex: '#dc2626' },
  { name: 'Manocha Academy', category: 'school-high', topic: 'Crystal-Clear Physics, Chem & Maths', teluguTopic: 'ఫిజిక్స్ & కెమిస్ట్రీ ప్రయోగాలు', url: 'https://www.youtube.com/@ManochaAcademy', accentHex: '#2563eb' },
  { name: 'The Organic Chemistry Tutor', category: 'intermediate', topic: 'Maths, Physics, Calculus & Chemistry', teluguTopic: 'ఫిజిక్స్, కెమిస్ట్రీ & గణితం', url: 'https://www.youtube.com/@TheOrganicChemistryTutor', accentHex: '#0f766e' },
  { name: '3Blue1Brown', category: 'college', topic: 'Visual Maths, Calculus & AI', teluguTopic: 'విజువల్ మ్యాథ్స్ & AI', url: 'https://www.youtube.com/@3blue1brown', accentHex: '#4338ca' },
  { name: 'CrashCourse', category: 'school-high', topic: 'History, Biology, Astronomy & CS', teluguTopic: 'చరిత్ర, బయాలజీ & సైన్స్', url: 'https://www.youtube.com/@crashcourse', accentHex: '#d97706' },
  { name: 'TED-Ed', category: 'creative-science', topic: 'Animated Short Explanations & Riddles', teluguTopic: 'యానిమేటెడ్ విద్యా కథలు', url: 'https://www.youtube.com/@TEDEd', accentHex: '#e11d48' },
  { name: 'freeCodeCamp.org', category: 'coding-ai', topic: 'Python, Web Dev, Data Science & CS', teluguTopic: 'పైథాన్, వెబ్ డెవ్ & AI కోర్సులు', url: 'https://www.youtube.com/@freecodecamp', accentHex: '#1e293b' },
  { name: 'Apna College', category: 'coding-ai', topic: 'Java, C++, DSA & Web Placements', teluguTopic: 'కోడింగ్ & ప్లేస్‌మెంట్స్', url: 'https://www.youtube.com/@ApnaCollegeOfficial', accentHex: '#2563eb' },
  { name: 'CodeWithHarry', category: 'coding-ai', topic: 'Coding Full Courses (Hindi / English)', teluguTopic: 'కోడింగ్ ట్యుటోరియల్స్', url: 'https://www.youtube.com/@CodeWithHarry', accentHex: '#7c3aed' },
  { name: 'Gate Smashers', category: 'college', topic: 'B.Tech CSE, DBMS, OS & GATE', teluguTopic: 'B.Tech & GATE పాఠాలు', url: 'https://www.youtube.com/@GateSmashers', accentHex: '#0891b2' },
  { name: 'MIT OpenCourseWare', category: 'college', topic: 'University Engineering & Science Courses', teluguTopic: 'యూనివర్శిటీ కోర్సులు', url: 'https://www.youtube.com/@mitocw', accentHex: '#b91c1c' },
  { name: 'StudyIQ IAS', category: 'competitive', topic: 'UPSC Polity, History & Current Affairs', teluguTopic: 'UPSC & సివిల్స్', url: 'https://www.youtube.com/@StudyIQEducationLtd', accentHex: '#ea580c' },
  { name: 'Adda247 Telugu', category: 'competitive', topic: 'APPSC, TSPSC, SSC & Banking in Telugu', teluguTopic: 'APPSC, TSPSC & బ్యాంకింగ్', url: 'https://www.youtube.com/@Adda247Telugu', accentHex: '#dc2626' },
  { name: 'Dear Sir', category: 'languages-skills', topic: 'English Grammar & Maths Short Tricks', teluguTopic: 'ఇంగ్లీష్ గ్రామర్ & మ్యాథ్స్ ట్రిక్స్', url: 'https://www.youtube.com/@DearSir', accentHex: '#0d9488' },
  { name: 'Veritasium', category: 'creative-science', topic: 'Physics, Engineering & Science Stories', teluguTopic: 'సైన్స్ ప్రయోగాలు & కథలు', url: 'https://www.youtube.com/@veritasium', accentHex: '#1d4ed8' },
  { name: 'Kurzgesagt', category: 'creative-science', topic: 'Space, Biology & Future Science', teluguTopic: 'అంతరిక్షం & భవిష్యత్తు సైన్స్', url: 'https://www.youtube.com/@kurzgesagt', accentHex: '#0284c7' },
];

export const SAVED_YT_VIDEOS_STORAGE_KEY = 'studyflow_saved_yt_videos_v1';

export function loadSavedYouTubeVideos(): YouTubeVideoItem[] {
  try {
    const raw = localStorage.getItem(SAVED_YT_VIDEOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => v && typeof v.id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSavedYouTubeVideos(items: YouTubeVideoItem[]): void {
  try {
    localStorage.setItem(SAVED_YT_VIDEOS_STORAGE_KEY, JSON.stringify(items.slice(0, 40)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getPresetQueryForLanguage(preset: YouTubeCoursePreset, lang: string): string {
  if (lang === 'te') return preset.teluguQuery || preset.query;
  if (lang === 'hi') return preset.hindiQuery || preset.query;
  return preset.query;
}

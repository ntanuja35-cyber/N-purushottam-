import { CurriculumTierId } from '../types/study';
import { getBooksForTier } from './apBooksCatalog';
import { AP_CURRICULUM_TIERS, CURRICULUM_ORDER } from './apSyllabus';

export type NoteSourceCategory =
  | 'AP Teachers (Class 1–10)'
  | 'NCERT'
  | 'IIT / NEET / EAMCET'
  | 'Inter / Degree / UPSC';

export type NoteCollectionFilter = 'all' | 'ap-teachers' | 'ncert' | 'competitive';

export interface CuratedSyllabusNote {
  id: string;
  tierId: CurriculumTierId;
  subject: string;
  title: string;
  cues: string;
  body: string;
  summary: string;
  noteSource?: NoteSourceCategory;
  classLevelNum?: number;
}

export const CURRICATED_COURSE_NOTES: CuratedSyllabusNote[] = [
  // ================= CLASS 1–5 (AP SCERT PRIMARY) =================
  {
    id: 'note-c1-telugu',
    tierId: 'class-1',
    subject: 'Telugu',
    title: 'Class 1 Telugu Thota — Achulu, Hallulu & Sarala Padalu',
    cues: '1. అచ్చులు (Achulu) ఎన్ని?\n2. హల్లులు (Hallulu) ఎక్కడ నుండి ఎక్కడ వరకు?\n3. ఉభయాక్షరాలు ఏవి?\n4. సరళ పదాలు ఉదాహరణలు',
    body: [
      '• అచ్చులు (Vowels — 16): అ, ఆ, ఇ, ఈ, ఉ, ఊ, ఋ, ౠ, ఎ, ఏ, ఐ, ఒ, ఓ, ఔ, అం, అః (అం, అః ను ఉభయాక్షరాలలోనూ పరిగణిస్తారు).',
      '• హల్లులు (Consonants — 36): క నుండి ఱ వరకు (క వర్గం, చ వర్గం, ట వర్గం, త వర్గం, ప వర్గం, య-ర-ల-వ-శ-ష-స-హ-ళ-క్ష-ఱ).',
      '• ఉభయాక్షరాలు (3): సున్న (ం), అరసున్న (ఁ), విసర్గ (ః).',
      '• సరళ పదాలు (Simple Words): అమ్మ (Mother), ఆట (Play), ఇల్లు (House), ఈగ (Fly), ఉంగరం (Ring), పలక (Slate), కలం (Pen).',
    ].join('\n'),
    summary: 'తెలుగు వర్ణమాలలో అచ్చులు, హల్లులు, ఉభయాక్షరాలను గుర్తించి గుణింత రహిత సరళ పదాలు చదవడం మరియు రాయడం 1వ తరగతి పునాది.',
  },
  {
    id: 'note-c1-maths',
    tierId: 'class-1',
    subject: 'Mathematics',
    title: 'Class 1 Maths Magic — Numbers 1–100, Zero & Shapes',
    cues: '1. What does Zero (0) mean?\n2. How do tens and ones form 10–99?\n3. Four basic flat shapes',
    body: [
      '• Counting 1–9 & Zero: 0 means "nothing" or empty set (e.g., 3 apples minus 3 apples = 0).',
      '• Tens & Ones: 1 bundle of 10 sticks = 1 Ten. Example: 24 = 2 Tens (20) + 4 Ones (4).',
      '• Single-Digit Addition & Subtraction: Combine objects to add (+); cross out or take away to subtract (−).',
      '• Basic Shapes: Circle (coin, wheel), Square (chessboard), Triangle (samosa), Rectangle (slate, door).',
      '• Coins & Currency: ₹1, ₹2, ₹5, ₹10 coins and ₹10, ₹20, ₹50, ₹100 notes.',
    ].join('\n'),
    summary: 'Grouping objects into tens and ones builds the foundation for reading, comparing, and adding numbers from 1 to 100.',
  },
  {
    id: 'note-c2-evs',
    tierId: 'class-2',
    subject: 'My World (EVS)',
    title: 'Class 2 EVS — Water Sources, Plants & AP Rivers',
    cues: '1. Natural vs man-made water sources\n2. Parts of a plant\n3. Major rivers of Andhra Pradesh\n4. Safe drinking water',
    body: [
      '• Sources of Water: Rain is the main natural source; rivers, lakes, wells, borewells, and reservoirs store water.',
      '• Andhra Pradesh Rivers: Godavari, Krishna, Penna, Vamsadhara, and Nagavali flow eastward into the Bay of Bengal.',
      '• Parts of a Plant: Root (absorbs water), Stem (supports plant), Leaf (makes food), Flower & Fruit (make seeds).',
      '• Conservation: Turn off taps after use, collect rainwater, boil or filter drinking water.',
    ].join('\n'),
    summary: 'Rain feeds rivers like Godavari and Krishna; plants rely on clean water absorbed through roots to grow food crops.',
  },
  {
    id: 'note-c2-english',
    tierId: 'class-2',
    subject: 'English',
    title: 'Class 2 Blossoms — Nouns, Singular/Plural & Action Verbs',
    cues: '1. What is a naming word (Noun)?\n2. Singular vs Plural (-s, -es, irregular)\n3. What are doing words (Verbs)?',
    body: [
      '• Nouns (Naming Words): Names of people (teacher), places (Tirupati), animals (parrot), and things (book).',
      '• Singular & Plural: Add -s (cat → cats, pen → pens); add -es after s/sh/ch/x (box → boxes, mango → mangoes); irregular (child → children, tooth → teeth).',
      '• Action Verbs: Words showing action — run, jump, read, write, sing, eat.',
      '• Articles (a / an / the): Use "an" before vowel sounds (an apple, an umbrella) and "a" before consonant sounds (a book, a kite).',
    ].join('\n'),
    summary: 'Naming words (nouns), plural rules, articles (a/an), and action verbs help form clear everyday English sentences.',
  },
  {
    id: 'note-c3-maths',
    tierId: 'class-3',
    subject: 'Mathematics',
    title: 'Class 3 Maths — 4-Digit Numbers, Fractions & Metric Units',
    cues: '1. Expanded form up to 9,999\n2. Multiplication tables 6–12\n3. Half, Quarter & Three-Quarters\n4. Length, Weight & Capacity units',
    body: [
      '• 4-Digit Place Value: Thousands | Hundreds | Tens | Ones. Example: 4,382 = 4000 + 300 + 80 + 2.',
      '• Fractions: Half = 1/2, Quarter = 1/4, Three-quarters = 3/4. Numerator = parts shaded; Denominator = total equal parts.',
      '• Metric Conversions:\n  - 1 metre (m) = 100 centimetres (cm); 1 km = 1,000 m\n  - 1 kilogram (kg) = 1,000 grams (g)\n  - 1 litre (L) = 1,000 millilitres (mL)',
      '• Calendar & Time: 1 hour = 60 minutes; 1 day = 24 hours; 1 ordinary year = 365 days, leap year = 366 days.',
    ].join('\n'),
    summary: 'Place value to thousands, basic unit fractions (1/2, 1/4, 3/4), and metric conversions (m/kg/L) solve everyday measurement problems.',
  },
  {
    id: 'note-c4-evs',
    tierId: 'class-4',
    subject: 'EVS',
    title: 'Class 4 EVS — AP Crops, Irrigation, Vitamins & Freedom Heroes',
    cues: '1. Kharif vs Rabi crops in AP\n2. Major barrages & dams in AP\n3. Vitamins & deficiency diseases\n4. AP Freedom Fighters',
    body: [
      '• Seasons of Crops:\n  - Kharif (June–Oct, monsoon): Paddy, cotton, maize, groundnut.\n  - Rabi (Nov–March, winter): Bengal gram, pulses, wheat, mustard.',
      '• Major AP Irrigation Projects: Polavaram (Godavari), Dowleswaram Barrage (Sir Arthur Cotton), Prakasam Barrage (Krishna, Vijayawada), Nagarjuna Sagar & Srisailam.',
      '• Vitamins & Deficiencies: Vitamin A (Night blindness), Vitamin B1 (Beriberi), Vitamin C (Scurvy), Vitamin D (Rickets), Iron (Anaemia), Iodine (Goitre).',
      '• Andhra Freedom Heroes: Alluri Sitarama Raju (Rampa Rebellion), Tanguturi Prakasam Pantulu (Andhra Kesari), Potti Sriramulu, Pingali Venkayya (National Flag designer).',
    ].join('\n'),
    summary: 'Andhra Pradesh agriculture thrives on Kharif/Rabi cycles fed by Godavari-Krishna projects, alongside balanced nutrition and rich freedom history.',
  },
  {
    id: 'note-c5-all',
    tierId: 'class-5',
    subject: 'EVS',
    title: 'Class 5 EVS — Simple Machines, Solar System, Constitution & Disasters',
    cues: '1. Six types of simple machines\n2. Solar system & Earth motions\n3. Indian Constitution Preamble values\n4. Cyclone safety in coastal AP',
    body: [
      '• Simple Machines: Lever (1st class: scissors, seesaw; 2nd: wheelbarrow; 3rd: tongs), Pulley (well water), Inclined Plane (ramp), Wedge (axe), Screw, Wheel & Axle.',
      '• Earth Motions: Rotation on axis (24h) causes day & night; Revolution around Sun (365.25 days) causes seasons.',
      '• Indian Constitution & Local Governance: Preamble — Sovereign, Socialist, Secular, Democratic, Republic; Gram Panchayat (village), Mandal Parishad, Zilla Parishad; Voting age = 18 years.',
      '• Cyclone Preparedness: Follow IMD coastal alerts, keep emergency kit (torch, ORS, dry food, radio), move to cyclone shelters away from low-lying shores.',
    ].join('\n'),
    summary: 'Class 5 integrates physical science (simple machines, space), civic governance (Panchayati Raj), and coastal disaster readiness.',
  },
  {
    id: 'note-c5-hindi-urdu',
    tierId: 'class-5',
    subject: 'Hindi',
    title: 'Class 5 Languages — Hindi Praveshika & Urdu Zaban Foundations',
    cues: '1. Hindi Swar, Vyanjan & Matrayein\n2. Urdu Huroof-e-Tahajji & Wahid-Jama\n3. Everyday conversation words',
    body: [
      '• Hindi (हिन्दी प्रवेशिका):\n  - Swar (11): अ, आ, इ, ई, उ, ऊ, ऋ, ए, ऐ, ओ, औ (+ अं अनुस्वार, अः विसर्ग).\n  - Vyanjan (33): क-वर्ग, च-वर्ग, ट-वर्ग, त-वर्ग, प-वर्ग, अंतःस्थ (य, र, ल, व), ऊष्म (श, ष, स, ह).\n  - Sangya (Noun), Sarvanam (Pronoun), Ling (Pulling/Striling), Vachan (Ekvachan/Bahuvachan).',
      '• Urdu (اردو زبان):\n  - Huroof-e-Tahajji & Erab (Zabar, Zer, Pesh, Tashdeed).\n  - Wahid-Jama (Singular-Plural): Kitab → Kitabein, Qalam → Aqlam, Bachcha → Bachche.',
    ].join('\n'),
    summary: 'Mastering vowel signs (Matras / Erab) and gender-number rules unlocks fluent reading in both Hindi and Urdu.',
  },

  // ================= CLASS 6–7 (AP SCERT UPPER PRIMARY) =================
  {
    id: 'note-c6-science',
    tierId: 'class-6',
    subject: 'General Science',
    title: 'Class 6 Science — Food Nutrients, Separation, Circuits & Magnets',
    cues: '1. Five food components & tests\n2. Methods of separating mixtures\n3. Open vs Closed electric circuit\n4. Properties of magnets',
    body: [
      '• Nutrients: Carbohydrates (starch gives blue-black with iodine), Proteins (violet with CuSO₄ + NaOH), Fats (translucent paper patch), Vitamins, Minerals, Roughage & Water.',
      '• Separation Methods: Handpicking, Winnowing (density difference by wind), Sieving (size), Sedimentation/Decantation/Filtration (insoluble solids), Evaporation (salt from seawater).',
      '• Electricity: Conductors allow current (copper, aluminium, graphite); Insulators block current (rubber, dry wood, plastic). A switch completes or breaks the circuit.',
      '• Magnetism: Like poles repel, unlike poles attract; freely suspended magnet always aligns North–South.',
    ].join('\n'),
    summary: 'Nutrient tests, physical separation techniques, and basic circuit/magnet rules build experimental science foundations in Class 6.',
  },
  {
    id: 'note-c6-sanskrit',
    tierId: 'class-6',
    subject: 'Sanskrit',
    title: 'Class 6–7 Sanskrit — Shabda Rupani, Dhatu Rupani & Sandhi Basics',
    cues: '1. Three Vachanas & Three Lingas\n2. Present tense (Lat Lakar) endings\n3. Savarna Dirgha & Guna Sandhi\n4. Subhashitam meaning',
    body: [
      '• Three Numbers (Vachana): Ekavachanam (1), Dvivachanam (2), Bahuvachanam (3+).',
      '• Three Genders (Linga): Pullinga (रामः), Strilinga (लता), Napumsakalinga (फलम्).',
      '• Lat Lakar (Present Tense) — पठ् (to read):\n  - Prathama Purusha: पठति, पठतः, पठन्ति\n  - Madhyama Purusha: पठसि, पठथः, पठथ\n  - Uttama Purusha: पठामि, पठावः, पठामः',
      '• Swara Sandhi:\n  - Savarna Dirgha (अ/आ + अ/आ = आ): विद्या + आलयः = विद्यालयः\n  - Guna Sandhi (अ/आ + इ/ई = ए; + उ/ऊ = ओ): सुर + ईशः = सुरेशः, सूर्य + उदयः = सूर्योदयः.',
    ].join('\n'),
    summary: 'Sanskrit relies on exact vibhakti (case), dhatu lakara (tense) endings, and vowel sandhi rules.',
  },
  {
    id: 'note-c7-social',
    tierId: 'class-7',
    subject: 'Social Studies',
    title: 'Class 7 Social — Kakatiyas, Vijayanagara, Winds & State Government',
    cues: '1. Kakatiya rulers & Warangal\n2. Sri Krishnadevaraya & Ashtadiggajas\n3. Sea breeze vs Land breeze\n4. Role of MLA & Chief Minister',
    body: [
      '• Kakatiya Dynasty (Warangal): Prola II, Rudradeva, Ganapati Deva, Rani Rudrama Devi, Prataparudra. Motupalli port flourished; Ramappa Temple (UNESCO site) built in Palampet.',
      '• Vijayanagara Empire: Founded by Harihara & Bukka (1336). Sri Krishnadevaraya (Tuluva dynasty) wrote "Amuktamalyada" in Telugu and patronized the Ashtadiggajas (Allasani Peddana, Tenali Ramakrishna).',
      '• Winds & Atmosphere: Troposphere (weather layer), Stratosphere (ozone). Day: Sea breeze blows cool air from sea to warm land; Night: Land breeze blows from cool land to sea.',
      '• State Governance: Citizens elect MLAs to the Legislative Assembly (Vidhan Sabha); majority party leader is appointed Chief Minister by the Governor.',
    ].join('\n'),
    summary: 'Class 7 connects Andhra regional dynasties (Kakatiya, Vijayanagara) with atmospheric circulation and state legislative democracy.',
  },
  {
    id: 'note-c7-maths',
    tierId: 'class-7',
    subject: 'Mathematics',
    title: 'Class 7 Maths — Integers, Simple Equations, Triangles & Percentages',
    cues: '1. Sign rules for integers\n2. Angle Sum & Exterior Angle theorem\n3. Profit/Loss & Simple Interest formulas\n4. Laws of Exponents',
    body: [
      '• Integer Signs: (−) × (−) = (+); (+) × (−) = (−). Division follows the same sign rules.',
      '• Triangle Properties:\n  - Sum of interior angles = 180°.\n  - Exterior angle = sum of two interior opposite angles.\n  - Triangle Inequality: Sum of any two sides > third side.',
      '• Commercial Maths:\n  - Profit % = (Profit / CP) × 100; Loss % = (Loss / CP) × 100.\n  - Simple Interest: SI = (P × T × R) / 100; Amount = P + SI.',
      '• Exponents: aᵐ × aⁿ = aᵐ⁺ⁿ; aᵐ ÷ aⁿ = aᵐ⁻ⁿ; (aᵐ)ⁿ = aᵐⁿ; a⁰ = 1 (a ≠ 0).',
    ].join('\n'),
    summary: 'Integer rules, triangle angle theorems, exponent laws, and commercial percentage formulas prepare students for Class 8 algebra.',
  },

  // ================= CLASS 8–10 (AP SCERT HIGH SCHOOL & SSC) =================
  {
    id: 'note-c8-phys',
    tierId: 'class-8',
    subject: 'Physical Science',
    title: 'Class 8 Physical Science — Force, Pressure, Sound & Metals/Non-Metals',
    cues: '1. Pressure formula & SI unit\n2. Pitch vs Loudness of sound\n3. Reactivity series & displacement\n4. Zones of a candle flame',
    body: [
      '• Force & Pressure: Pressure P = Force / Area (SI unit: Pascal, N/m²). Smaller contact area produces higher pressure (e.g., sharp knife, needle).',
      '• Friction: Static > Sliding > Rolling friction. Lubricants and ball bearings reduce friction.',
      '• Sound: Needs a medium (cannot travel in vacuum). Amplitude determines Loudness (decibels); Frequency (Hz) determines Pitch. Human audible range: 20 Hz – 20,000 Hz.',
      '• Metals vs Non-Metals: Metals form basic oxides (Na, Mg) and displace hydrogen from dilute acids; non-metals form acidic oxides (CO₂, SO₂). More reactive metal displaces less reactive metal (Zn + CuSO₄ → ZnSO₄ + Cu).',
    ].join('\n'),
    summary: 'Pressure, friction types, wave characteristics of sound, and metal reactivity patterns form the core of Class 8 Physical Science.',
  },
  {
    id: 'note-c9-bio',
    tierId: 'class-9',
    subject: 'Biological Science',
    title: 'Class 9 Biology — Cell Organelles, Plant/Animal Tissues & Cycles',
    cues: '1. Prokaryote vs Eukaryote\n2. Functions of Mitochondria, Plastids, Lysosomes\n3. Xylem vs Phloem\n4. Nitrogen cycle steps',
    body: [
      '• Cell Structure: Plasma membrane is selectively permeable (osmosis/diffusion). Mitochondria = ATP powerhouse; Chloroplast = photosynthesis; Lysosomes = suicide bags; Ribosomes = protein synthesis.',
      '• Plant Tissues:\n  - Meristematic (apical, lateral, intercalary — dividing cells).\n  - Permanent: Parenchyma (storage), Collenchyma (flexibility), Sclerenchyma (lignified strength).\n  - Vascular: Xylem (water/minerals upward), Phloem (bidirectional food translocation).',
      '• Nitrogen Cycle: Nitrogen fixation (Rhizobium, lightning) → Nitrification → Assimilation → Ammonification → Denitrification (Pseudomonas).',
    ].join('\n'),
    summary: 'Organelle division of labour, specialized plant/animal tissues, and nutrient cycling sustain multicellular life.',
  },
  {
    id: 'note-c10-maths',
    tierId: 'class-10',
    subject: 'Mathematics',
    title: 'Class 10 SSC Mathematics — Progressions, Trigonometry, BPT & Coordinate',
    cues: '1. Quadratic formula & Discriminant\n2. AP nth term & Sum formulas\n3. Three Pythagorean Trig Identities\n4. Distance, Section & Area formulas',
    body: [
      '• Quadratic Equations (ax² + bx + c = 0): x = [−b ± √(b² − 4ac)] / 2a. Discriminant D = b² − 4ac (>0 two distinct real roots; =0 equal real roots; <0 no real roots).',
      '• Arithmetic Progression (AP): aₙ = a + (n − 1)d; Sₙ = (n/2)[2a + (n − 1)d] = (n/2)(a + l).',
      '• Similar Triangles: Basic Proportionality Theorem (Thales) — line parallel to one side divides the other two sides in equal ratio; Pythagoras: AC² = AB² + BC².',
      '• Trigonometry Identities:\n  - sin²θ + cos²θ = 1\n  - 1 + tan²θ = sec²θ\n  - 1 + cot²θ = cosec²θ',
      '• Coordinate Geometry: Distance = √[(x₂−x₁)² + (y₂−y₁)²]; Midpoint = ((x₁+x₂)/2, (y₁+y₂)/2); Centroid = ((x₁+x₂+x₃)/3, (y₁+y₂+y₃)/3).',
    ].join('\n'),
    summary: 'Master quadratic discriminants, AP sums, BPT similarity, the three trig identities, and coordinate formulas for AP SSC 100% accuracy.',
  },
  {
    id: 'note-c10-phys',
    tierId: 'class-10',
    subject: 'Physical Science',
    title: 'Class 10 SSC Physical Science — Acids/Bases, Carbon, Optics & Circuits',
    cues: '1. pH scale & Common salts\n2. IUPAC Carbon homologous series\n3. Mirror & Lens formulas + Snell law\n4. Ohm’s Law & Resistors Series/Parallel',
    body: [
      '• Acids, Bases & Salts: pH < 7 acidic, pH = 7 neutral, pH > 7 basic. Bleaching powder (CaOCl₂), Baking soda (NaHCO₃), Washing soda (Na₂CO₃·10H₂O), Plaster of Paris (CaSO₄·½H₂O).',
      '• Carbon Compounds: Catenation & tetravalency. Alkanes (CₙH₂ₙ₊₂, -ane), Alkenes (CₙH₂ₙ, -ene), Alkynes (CₙH₂ₙ₋₂, -yne). Esterification: Acid + Alcohol → Ester + Water.',
      '• Optics: Snell’s Law: n₁ sin i = n₂ sin r. Mirror: 1/f = 1/v + 1/u; Lens: 1/f = 1/v − 1/u; Power P = 1/f (m) in Dioptres. Myopia corrected by concave lens; Hypermetropia by convex lens.',
      '• Electricity: Ohm’s Law V = IR. Series: R = R₁ + R₂; Parallel: 1/R = 1/R₁ + 1/R₂. Electric Power P = VI = I²R = V²/R.',
    ].join('\n'),
    summary: 'AP SSC Physical Science integrates pH salts, organic functional groups, curved-surface ray optics, and series/parallel electric circuits.',
  },
  {
    id: 'note-c10-bio',
    tierId: 'class-10',
    subject: 'Biological Science',
    title: 'Class 10 SSC Biology — Photosynthesis, Respiration, Nephron & Mendel',
    cues: '1. Photosynthesis equation & Light/Dark phases\n2. Aerobic vs Anaerobic respiration\n3. Structure of Nephron\n4. Mendel’s Monohybrid & Dihybrid ratios',
    body: [
      '• Photosynthesis: 6CO₂ + 12H₂O → C₆H₁₂O₆ + 6O₂ + 6H₂O (chlorophyll + light). Light reaction in grana (ATP, NADPH, O₂ photolysis); Calvin dark reaction in stroma.',
      '• Respiration: Glycolysis (cytoplasm) → Pyruvate → Krebs cycle (mitochondria, 38 ATP aerobic) OR Lactic acid/Ethanol (2 ATP anaerobic).',
      '• Excretion: Nephron (functional unit of kidney): Bowman’s capsule + Glomerulus (ultrafiltration) → PCT (selective reabsorption) → Loop of Henle → DCT → Collecting duct.',
      '• Coordination & Genetics: Auxin/Gibberellin/Cytokinin (growth promoters), ABA (growth inhibitor). Mendel’s Monohybrid F₂ phenotypic ratio = 3:1 (genotypic 1:2:1); Dihybrid = 9:3:3:1.',
    ].join('\n'),
    summary: 'Life processes (chloroplast, mitochondria, nephron) and Mendelian inheritance ratios cover the highest-weightage AP SSC Biology chapters.',
  },
  {
    id: 'note-c10-telugu',
    tierId: 'class-10',
    subject: 'Telugu',
    title: 'Class 10 SSC Telugu — Sandhulu, Samasalu, Chandas & Alankaralu',
    cues: '1. తెలుగు & సంస్కృత సంధులు\n2. ప్రధాన సమాసాలు (ద్వంద్వ, ద్విగు, తత్పురుష, బహువ్రీహి)\n3. వృత్త పద్యాలు (గణాలు & యతి)\n4. శబ్దాలంకారాలు & అర్థాలంకారాలు',
    body: [
      '• సంస్కృత సంధులు: సవర్ణదీర్ఘ (అ/ఇ/ఉ/ఋ + సవర్ణ = దీర్ఘం), గుణ (అ + ఇ=ఏ, ఉ=ఓ, ఋ=అర్), వృద్ధి (అ + ఏ=ఐ, ఓ=ఔ), యణాదేశ (ఇ/ఉ/ఋ + అసవర్ణ = య/వ/ర).',
      '• తెలుగు సంధులు: అత్వ, ఇత్వ, ఉత్వ సంధులు; గసడదవాదేశ, సరళాదేశ, రుగాగమ సంధులు.',
      '• సమాసాలు: ద్విగు (సంఖ్యా పూర్వం — సప్తర్షులు), ద్వంద్వ (ఉభయ పదాలు — తల్లిదండ్రులు), కర్మధారయ (విశేషణ-విశేష్యం), బహువ్రీహి (అన్యపదార్థ ప్రధానం — చక్రపాణి).',
      '• ఛందస్సు (వృత్త పద్యాలు):\n  - ఉత్పలమాల: భ, ర, న, భ, భ, ర, వ (20 అక్షరాలు, యతి 10)\n  - చంపకమాల: న, జ, భ, జ, జ, జ, ర (21 అక్షరాలు, యతి 11)\n  - శార్దూలం: మ, స, జ, స, త, త, గ (19 అక్షరాలు, యతి 13)\n  - మత్తేభం: స, భ, ర, న, మ, య, వ (20 అక్షరాలు, యతి 14)',
    ].join('\n'),
    summary: 'సంధులు, సమాస విగ్రహవాక్యాలు మరియు ఉత్పలమాల–చంపకమాల గణ విభజన 10వ తరగతి తెలుగు వ్యాకరణంలో పూర్తి మార్కులకు కీలకం.',
  },
  {
    id: 'note-c10-social',
    tierId: 'class-10',
    subject: 'Social Studies',
    title: 'Class 10 SSC Social — Freedom Movement, Andhra State & Economy',
    cues: '1. Gandhian mass movements (1920–1942)\n2. Andhra State Formation (1953 & 1956)\n3. Federalism & Constitutional Features\n4. Three sectors of Indian Economy & GDP',
    body: [
      '• National Movement: Non-Cooperation (1920), Civil Disobedience / Dandi Salt Satyagraha (1930), Quit India (1942 — "Do or Die").',
      '• Andhra Movement: Potti Sriramulu’s 58-day fast led to Andhra State on 1 Oct 1953 (Kurnool capital, T. Prakasam first CM). States Reorganisation Act formed Andhra Pradesh on 1 Nov 1956.',
      '• Indian Polity: Bicameral Parliament (Lok Sabha 543 elected + Rajya Sabha 245 max), Independent Judiciary, 3 Lists (Union, State, Concurrent).',
      '• Economy: Primary (Agriculture), Secondary (Manufacturing), Tertiary (Services — largest GDP share in India); Formal vs Informal credit (RBI supervision).',
    ].join('\n'),
    summary: 'Connecting India’s freedom milestones, Andhra state formation, constitutional federalism, and GDP sectors masters Class 10 Social Studies.',
  },
  {
    id: 'note-c10-hindi',
    tierId: 'class-10',
    subject: 'Hindi',
    title: 'Class 10 Hindi — Kabir-Tulsi Dohe, Sandhi, Samas & Muhavare',
    cues: '1. दोहों का भावार्थ (कबीर, तुलसी, रहीम)\n2. स्वर और व्यंजन संधि के नियम\n3. प्रमुख समास और उपसर्ग-प्रत्यय\n4. मुहावरे व औपचारिक पत्र प्रारूप',
    body: [
      '• भक्ति काव्य के प्रमुख दोहे: कबीरदास ("साँच बराबर तप नहीं..."), रहीमदास ("रहिमन धागा प्रेम का..."), मीराबाई व सूरदास के पद।',
      '• संधि: दीर्घ (अ+आ=आ, हिम+आलय), गुण (अ+इ=ए, महा+ईश=महेश), वृद्धि (अ+ए=ऐ), यण् (इ+अ=य, अति+अंत=अत्यंत)।',
      '• समास: द्वंद्व (माता-पिता), द्विगु (पंचवटी — संख्या पूर्व), तत्पुरुष (राजपुत्र), कर्मधारय (नीलकमल), बहुव्रीहि (पीतांबर)।',
      '• मुहावरे: नौ दो ग्यारह होना (भाग जाना), आँखों का तारा (अत्यंत प्रिय), ईद का चाँद होना (बहुत दिनों बाद दिखना)।',
    ].join('\n'),
    summary: 'संधि विच्छेद, समास भेद, मुहावरों का वाक्य प्रयोग तथा भक्ति-काव्य दोहों की व्याख्या कक्षा 10 हिन्दी में शत-प्रतिशत अंक दिलाती है।',
  },
  {
    id: 'note-c10-english',
    tierId: 'class-10',
    subject: 'English',
    title: 'Class 10 SSC English — Active/Passive, Reported Speech & Conditionals',
    cues: '1. Passive Voice rules by Tense\n2. Direct to Indirect (Reported) Speech\n3. Three Types of If-Conditionals\n4. Defining vs Non-defining Relative Clauses',
    body: [
      '• Active → Passive: Simple Present (is/am/are + V₃), Simple Past (was/were + V₃), Present Continuous (is/are + being + V₃), Present Perfect (has/have + been + V₃).',
      '• Reported Speech Backshift: Present Simple → Past Simple; Past Simple → Past Perfect; will → would; can → could; today → that day; tomorrow → the next day.',
      '• Conditionals:\n  - Type 1 (Real): If it rains, I will stay inside.\n  - Type 2 (Unreal Present): If I were a bird, I would fly.\n  - Type 3 (Unreal Past): If she had studied, she would have passed.',
    ].join('\n'),
    summary: 'Mastering tense shifts in voice and speech alongside the three conditional patterns handles AP SSC English Paper-I & II grammar.',
  },
  {
    id: 'note-c9-physics',
    tierId: 'class-9',
    subject: 'Physics',
    title: 'Class 9 Physics — Motion Equations, Newton’s Laws & Gravitation',
    cues: '1. Three Equations of Uniformly Accelerated Motion\n2. Newton’s 1st, 2nd & 3rd Laws + Momentum\n3. Universal Law of Gravitation (G vs g)\n4. Archimedes Principle & Buoyancy',
    body: [
      '• Kinematics Equations: v = u + at; s = ut + ½at²; v² − u² = 2as (for uniform acceleration a).',
      '• Newton’s Laws:\n  - 1st Law (Inertia): Body stays at rest/uniform motion unless acted on by unbalanced force.\n  - 2nd Law: F = Δp / Δt = m a (SI unit: Newton; Momentum p = mv).\n  - 3rd Law: Every action has an equal and opposite reaction on two different bodies.',
      '• Gravitation: F = G m₁m₂ / r² (G = 6.67 × 10⁻¹¹ N·m²/kg²); acceleration due to gravity g = 9.8 m/s².',
    ].join('\n'),
    summary: 'Kinematics equations, momentum conservation, and universal gravitation form the backbone of High School and NEET Physics.',
  },
  {
    id: 'note-c10-chem',
    tierId: 'class-10',
    subject: 'Chemistry',
    title: 'Class 10 Chemistry — Periodic Trends, Bonding, Metallurgy & IUPAC',
    cues: '1. Modern Periodic Table groups & periods\n2. Ionic vs Covalent bonding\n3. Extraction of Reactive, Moderate & Noble Metals\n4. Functional Groups (-OH, -CHO, >C=O, -COOH)',
    body: [
      '• Periodic Trends: Across a period (L→R), atomic radius decreases and electronegativity/ionization energy increase. Down a group, atomic radius and metallic character increase.',
      '• Metallurgy: High reactivity (K, Na, Ca, Al) → Electrolytic reduction; Medium reactivity (Zn, Fe, Pb) → Roasting (sulphides) / Calcination (carbonates) + carbon reduction; Thermite reaction Fe₂O₃ + 2Al → 2Fe + Al₂O₃.',
      '• Carbon IUPAC Suffixes: Alcohol (-ol), Aldehyde (-al), Ketone (-one), Carboxylic Acid (-oic acid).',
    ].join('\n'),
    summary: 'Periodic trends, ore-to-metal extraction pathways, and IUPAC organic naming connect AP Class 10 Chemistry to Intermediate.',
  },

  // ================= NCERT FOUNDATION (CLASSES 6–12) =================
  {
    id: 'note-ncert-sci',
    tierId: 'ncert',
    subject: 'Physics (6–12)',
    title: 'NCERT Science High-Yield Summary — Stoichiometry, Reactions & Optics',
    cues: '1. Mole concept & Avogadro constant\n2. Types of chemical reactions\n3. Sign convention in Spherical Mirrors/Lenses\n4. Atmospheric refraction & Tyndall effect',
    body: [
      '• Mole Concept: 1 mole = 6.022 × 10²³ particles = Molar mass in grams. Number of moles n = Given mass / Molar mass.',
      '• 5 Reaction Types: Combination, Decomposition (thermal, electrolytic, photolytic), Displacement, Double Displacement (precipitation), Redox (OIL RIG: Oxidation Is Loss, Reduction Is Gain of e⁻).',
      '• New Cartesian Sign Convention: Distances measured along incident light are (+), opposite are (−). Focal length of concave mirror/lens is (−); convex mirror/lens is (+).',
      '• Scattering & Refraction: Twinkling of stars (atmospheric refraction); blue sky & red sunset (Rayleigh scattering ∝ 1/λ⁴).',
    ].join('\n'),
    summary: 'NCERT Class 9–10 core principles bridge school science straight into JEE, NEET, and UPSC Prelims.',
  },
  {
    id: 'note-ncert-maths',
    tierId: 'ncert',
    subject: 'Mathematics (6–12)',
    title: 'NCERT Mathematics — Sets, Calculus Derivatives, Vectors & Probability',
    cues: '1. De Morgan’s Laws & Venn Diagrams\n2. Standard Derivatives & Chain Rule\n3. Dot Product vs Cross Product of Vectors\n4. Bayes’ Theorem & Conditional Probability',
    body: [
      '• Sets & Functions: (A ∪ B)′ = A′ ∩ B′; n(A ∪ B) = n(A) + n(B) − n(A ∩ B).',
      '• Calculus: d/dx(xⁿ) = nxⁿ⁻¹; d/dx(sin x) = cos x; d/dx(eˣ) = eˣ; d/dx(ln x) = 1/x. Product Rule: (uv)′ = u′v + uv′.',
      '• Vectors: a · b = |a||b|cos θ (perpendicular iff a · b = 0); |a × b| = |a||b|sin θ (area of parallelogram).',
      '• Conditional Probability: P(A|B) = P(A ∩ B) / P(B).',
    ].join('\n'),
    summary: 'Set theory, differentiation rules, vector products, and conditional probability span NCERT Classes 11–12 and competitive exams.',
  },
  {
    id: 'note-ncert-hum',
    tierId: 'ncert',
    subject: 'Social Science (History/Geo/Polity/Econ)',
    title: 'NCERT Humanities — Drainage, Monsoon, Fundamental Rights & Money',
    cues: '1. Himalayan vs Peninsular rivers\n2. ITCZ & Indian Monsoon onset\n3. Six Fundamental Rights (Art 14–32)\n4. Monetary tools of RBI',
    body: [
      '• Drainage Systems: Himalayan (Indus, Ganga, Brahmaputra — perennial, snow + rain) vs Peninsular (Godavari = Dakshin Ganga, Krishna, Kaveri — east-flowing deltas; Narmada & Tapi — west-flowing rift valleys forming estuaries).',
      '• Monsoon Mechanism: Differential heating of land/sea, northward shift of ITCZ over Ganga plains, Tibetan plateau heating, El Niño vs La Niña & Indian Ocean Dipole.',
      '• Fundamental Rights: Equality (14–18), Freedom (19–22), Against Exploitation (23–24), Religion (25–28), Cultural/Educational (29–30), Constitutional Remedies (Art 32).',
    ].join('\n'),
    summary: 'NCERT Geography, Polity, and Economics form the universal backbone for CBSE boards, Degree, APPSC, and UPSC.',
  },

  // ================= NEET UG (BIOLOGY, PHYSICS, CHEMISTRY) =================
  {
    id: 'note-neet-bio',
    tierId: 'neet',
    subject: 'Botany (NCERT 11 & 12)',
    title: 'NEET Biology — Photosynthesis (C₃ vs C₄), Respiration & Genetics',
    cues: '1. Z-Scheme vs Cyclic Photophosphorylation\n2. C₃ (RuBisCO) vs C₄ (Kranz anatomy, PEPcase)\n3. ATP yield in Glycolysis, Link & Krebs\n4. Lac Operon & pBR322 selection',
    body: [
      '• Photosynthesis:\n  - PS-II (P680) + PS-I (P700): Non-cyclic produces ATP + NADPH + O₂. Cyclic (PS-I only) produces only ATP.\n  - C₄ Plants (Maize, Sugarcane, Sorghum): Kranz anatomy; mesophyll cells use PEP carboxylase (no photorespiration); Calvin cycle runs in bundle sheath cells.',
      '• Cellular Respiration: Glycolysis (cytoplasm, net 2 ATP + 2 NADH) → Link reaction (2 NADH) → Krebs cycle (mitochondrial matrix, 6 NADH + 2 FADH₂ + 2 GTP). Total ~30–32 ATP (modern) / 38 ATP (classic).',
      '• Molecular Genetics: DNA replication is semi-conservative (Meselson-Stahl ¹⁵N); Leading strand 5′→3′ continuous, Lagging strand Okazaki fragments. Lac Operon: Lactose (allolactose) binds repressor as inducer.',
    ].join('\n'),
    summary: 'Exact NCERT Class 11–12 physiological pathways, enzyme locations, and operon regulation account for over half of NEET Biology marks.',
  },
  {
    id: 'note-neet-zoology',
    tierId: 'neet',
    subject: 'Zoology (NCERT 11 & 12)',
    title: 'NEET Zoology — Cardiac Cycle, ECG, Counter-Current & Immunity',
    cues: '1. Four phases of Cardiac Cycle (0.8 s)\n2. ECG waves (P, QRS, T)\n3. Counter-current mechanism & ADH/RAAS\n4. Innate vs Acquired Immunity (IgG, IgA, IgE)',
    body: [
      '• Heart & ECG: SAN (pacemaker) → AVN → Bundle of His → Purkinje fibres. Stroke volume = 70 mL; Cardiac output = 70 × 72 ≈ 5,040 mL/min. Lub (AV valves close), Dub (semilunar valves close).',
      '• Kidney Regulation: Loop of Henle & Vasa Recta counter-current creates 300 → 1200 mOsmol/L medullary gradient. ADH (vasopressin) increases water reabsorption in DCT/collecting duct; Aldosterone (RAAS) increases Na⁺ reabsorption.',
      '• Antibodies (H₂L₂): IgA (colostrum), IgE (allergy/mast cells), IgG (crosses placenta), IgM (pentamer, early primary response).',
    ].join('\n'),
    summary: 'Quantifying cardiac output, nephron osmolarity gradients, and immunoglobulin classes makes NEET Zoology rapid and high-scoring.',
  },
  {
    id: 'note-neet-chem',
    tierId: 'neet',
    subject: 'Organic Chemistry',
    title: 'NEET Chemistry — Thermodynamics, Equilibrium, CFT & Named Reactions',
    cues: '1. Gibbs Free Energy ΔG = ΔH − TΔS\n2. Buffer & Solubility Product (Ksp)\n3. SN1 vs SN2 Reactivity Order\n4. Aldol, Cannizzaro & Hoffmann Bromamide',
    body: [
      '• Thermodynamics: Spontaneous iff ΔG < 0. ΔG° = −2.303 RT log K = −nFE°cell.',
      '• Coordination Chemistry: Crystal Field Splitting Δ₀ > P (strong field ligands: CO, CN⁻, en → low spin); Δ₀ < P (weak field: I⁻, Br⁻, Cl⁻, F⁻ → high spin).',
      '• Organic Mechanisms:\n  - SN1: Carbocation intermediate, racemization, rate ∝ [R-X], 3° > 2° > 1°.\n  - SN2: Single transition state, Walden inversion, rate ∝ [R-X][Nu⁻], 1° > 2° > 3°.',
      '• Key Named Reactions: Aldol (requires α-H), Cannizzaro (no α-H), Rosenmund (RCOCl → RCHO), Hoffmann Bromamide (RCONH₂ → RNH₂ with 1 less C).',
    ].join('\n'),
    summary: 'Spontaneity conditions, spectrochemical series, SN1/SN2 stereochemistry, and α-hydrogen rules anchor NEET Chemistry.',
  },
  {
    id: 'note-neet-phys',
    tierId: 'neet',
    subject: 'Physics',
    title: 'NEET Physics — Rotational Motion, Gauss Law, YDSE & Photoelectric Effect',
    cues: '1. Moment of Inertia & Parallel Axis Theorem\n2. Electric Flux & Capacitor Energy\n3. YDSE Fringe Width & Lens Maker Formula\n4. Einstein Photoelectric Equation & De Broglie',
    body: [
      '• Mechanics: I = I_cm + Md²; τ = Iα; L = Iω (conserved if τ_ext = 0). Escape velocity v_e = √(2gR) ≈ 11.2 km/s.',
      '• Electrodynamics: Gauss Law Φ = q_in / ε₀. Energy in capacitor U = ½CV² = Q²/2C. Biot-Savart: B_centre(loop) = μ₀I / 2R.',
      '• Optics: Lens Maker: 1/f = (n − 1)(1/R₁ − 1/R₂). YDSE Fringe width β = λD/d.',
      '• Modern Physics: K_max = hν − φ₀ = eV₀; λ = h/mv = 12.27/√V Å (for electrons). Half-life T₁/₂ = 0.693 / λ.',
    ].join('\n'),
    summary: 'Concise formula recall across rotation, electrostatics, wave optics, and dual nature cuts calculation time in NEET Physics.',
  },

  // ================= INTERMEDIATE (BIEAP) =================
  {
    id: 'note-inter-mpc',
    tierId: 'intermediate',
    subject: 'Mathematics (MPC)',
    title: 'Intermediate MPC — Matrices, Conics, Derivatives & Definite Integrals',
    cues: '1. Inverse of a Matrix & Cramer’s Rule\n2. Standard Conic Sections (e < 1, e = 1, e > 1)\n3. Maxima/Minima Derivative Tests\n4. King’s Property of Definite Integrals',
    body: [
      '• Matrices: A⁻¹ = adj(A) / |A| (exists iff |A| ≠ 0). System AX = B has unique solution iff |A| ≠ 0.',
      '• Conics: Eccentricity e = 1 (Parabola y² = 4ax), 0 < e < 1 (Ellipse x²/a² + y²/b² = 1), e > 1 (Hyperbola x²/a² − y²/b² = 1).',
      '• Calculus: Critical points where f′(x) = 0; f″(x) < 0 → Local Maximum, f″(x) > 0 → Local Minimum.',
      '• Integration Property: ∫₀ᵃ f(x) dx = ∫₀ᵃ f(a − x) dx (resolves symmetric trigonometric definite integrals rapidly).',
    ].join('\n'),
    summary: 'BIEAP Maths IA/IB/IIA/IIB formula mastery powers both AP Intermediate IPE and EAPCET/JEE speed solving.',
  },
  {
    id: 'note-inter-phys-chem',
    tierId: 'intermediate',
    subject: 'Physics',
    title: 'Intermediate Physics & Chemistry — Kinematics, Carnot, pH & Electrochemistry',
    cues: '1. Projectile Range & Maximum Height\n2. Carnot Heat Engine Efficiency\n3. Nernst Equation & Faraday Electrolysis\n4. First-Order Kinetics Half-Life',
    body: [
      '• Projectiles: Time of flight T = 2u sin θ / g; Max Height H = u² sin²θ / 2g; Horizontal Range R = u² sin 2θ / g (max at θ = 45°).',
      '• Thermodynamics: Carnot Efficiency η = 1 − T₂/T₁; First Law ΔQ = ΔU + ΔW.',
      '• Electrochemistry: E_cell = E°_cell − (0.0591 / n) log Q at 298 K. First-Order Reaction: k = (2.303 / t) log([A]₀/[A]); t₁/₂ = 0.693 / k.',
    ].join('\n'),
    summary: 'Projectile relations, Carnot efficiency, Nernst potential, and first-order kinetics cover key BIEAP MPC/BiPC problems.',
  },
  {
    id: 'note-inter-bio',
    tierId: 'intermediate',
    subject: 'Biology (Botany & Zoology)',
    title: 'Intermediate BiPC Biology — Taxonomy, Plant Anatomy & Human Physiology',
    cues: '1. Bentham-Hooker Classification & Five Kingdoms\n2. Monocot vs Dicot Stem Vascular Bundles\n3. Human Heart Valves & Oxygen Dissociation Curve\n4. Gametogenesis & Mendel Exceptions',
    body: [
      '• Five Kingdoms (Whittaker): Monera (prokaryotic), Protista (unicellular eukaryotes), Fungi (chitin cell wall), Plantae, Animalia.',
      '• Vascular Anatomy: Dicot stem has conjoint, collateral, open vascular bundles arranged in a ring; Monocot stem has closed, scattered vascular bundles.',
      '• Physiology & Genetics: Oxyhaemoglobin dissociation curve is sigmoid (Bohr effect: high CO₂/H⁺ shifts right). Incomplete dominance (Mirabilis jalapa) gives 1:2:1 both phenotypic and genotypic ratio.',
    ].join('\n'),
    summary: 'Structural botany, physiological curves, and non-Mendelian inheritance prepare BIEAP BiPC students for IPE and NEET.',
  },

  // ================= DEGREE (APSCHE UG) =================
  {
    id: 'note-deg-cs',
    tierId: 'degree',
    subject: 'B.Tech / BCA Computing',
    title: 'Degree Computing — Data Structures Complexity, SQL 1NF–BCNF & OS',
    cues: '1. Big-O of Arrays, BST, Merge Sort, Hash\n2. Database Normalization (1NF, 2NF, 3NF, BCNF)\n3. Deadlock 4 Coffman Conditions\n4. OSI 7 Layers vs TCP/IP',
    body: [
      '• Complexity: Hash Table average lookup O(1); Binary Search / Balanced BST O(log n); Merge Sort / Heap Sort worst-case O(n log n); Quick Sort average O(n log n), worst O(n²).',
      '• DBMS Normalization: 1NF (atomic attributes, no repeating groups) → 2NF (no partial dependency) → 3NF (no transitive dependency) → BCNF (every determinant is a candidate key).',
      '• OS Deadlock Conditions: Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait (break any one to prevent deadlock).',
      '• TCP vs UDP: TCP is connection-oriented, reliable, ordered; UDP is connectionless, low-overhead (streaming/DNS).',
    ].join('\n'),
    summary: 'Algorithmic complexity, relational normal forms, deadlock prevention, and transport protocols anchor UG Computer Science exams.',
  },
  {
    id: 'note-deg-bcom-ba',
    tierId: 'degree',
    subject: 'B.Com Accounting & Finance',
    title: 'Degree B.Com & B.A — Corporate Accounting, GST, Satavahanas & Polity',
    cues: '1. Accounting Equations & Ratios\n2. CGST, SGST & IGST structure\n3. Satavahana & Ikshvaku contributions in AP\n4. AP Reorganisation Act 2014 highlights',
    body: [
      '• Accounting Ratios: Current Ratio = CA / CL (ideal 2:1); Quick Ratio = (CA − Inventory) / CL (ideal 1:1); Debt-Equity = Total Debt / Shareholders’ Equity.',
      '• GST Structure: Intra-state supply → CGST + SGST; Inter-state supply → IGST; Input Tax Credit (ITC) eliminates cascading tax-on-tax.',
      '• Andhra History (B.A / APPSC): Satavahanas (Gautamiputra Satakarni, Amaravati Stupa, Prakrit/Gatha Saptasati by Hala) → Ikshvakus (Nagarjunakonda) → Eastern Chalukyas (Rajaraja Narendra patronized Nannaya).',
    ].join('\n'),
    summary: 'Connecting financial ratio analysis and GST mechanics with Andhra historical milestones covers core B.Com, B.A, and APPSC Group-2 syllabuses.',
  },

  // ================= UPSC CSE =================
  {
    id: 'note-upsc-gs',
    tierId: 'upsc',
    subject: 'Indian Polity & Governance',
    title: 'UPSC GS Prelims/Mains — Constitutional Writs, Money Bills & MPC/FRBM',
    cues: '1. Five Writs under Art 32 & 226\n2. Money Bill (Art 110) vs Financial Bill\n3. RBI Monetary Policy Committee (MPC)\n4. Protected Areas & Climate Treaties',
    body: [
      '• Five Writs: Habeas Corpus (produce body against illegal detention), Mandamus (command public duty), Prohibition (stop lower court excess jurisdiction), Certiorari (quash lower court order), Quo-Warranto (question authority to hold public office).',
      '• Money Bill (Art 110): Introduced ONLY in Lok Sabha with President’s prior recommendation; Speaker certifies; Rajya Sabha can hold max 14 days and cannot amend/reject; no Joint Sitting.',
      '• Economy & Environment: MPC (6 members: 3 RBI + 3 Govt, Governor has casting vote) targets 4% ± 2% CPI inflation. Kunming-Montreal CBD 30×30 target; Papikonda, Coringa, Rollapadu & Kolleru in AP.',
    ].join('\n'),
    summary: 'Distinguishing Article 32 vs 226, Money Bill procedural traps, MPC inflation targeting, and ecological treaties is essential for UPSC Prelims.',
    noteSource: 'Inter / Degree / UPSC',
  },
  // ================= IIT-JEE & AP EAMCET =================
  {
    id: 'note-iit-jee-physics',
    tierId: 'intermediate',
    subject: 'Physics',
    title: 'IIT-JEE Physics — Rotational Dynamics, Gauss Law, EMI & Wave Optics',
    cues: '1. Parallel & Perpendicular Axis Theorems (Moment of Inertia)\n2. Gauss Law Flux & Electric Field Symmetry\n3. Faraday Law, Lenz Rule & LCR Resonance\n4. YDSE Path Difference & Fringe Width',
    body: [
      '• Rotational Motion: τ = Iα; L = Iω; Parallel Axis I = I_cm + Md²; Rolling on incline a = g sinθ / (1 + I/mR²).',
      '• Electrostatics & EMI: Φ = ∮ E·dA = q_in / ε₀; Induced EMF ε = −dΦ/dt; Series LCR resonance frequency f₀ = 1 / (2π√LC).',
      '• Wave Optics: YDSE fringe width β = λD/d; Constructive path diff Δx = nλ; Destructive Δx = (2n−1)λ/2.',
    ].join('\n'),
    summary: 'High-yield IIT-JEE Main & Advanced derivations combining rotational inertia, Gauss flux symmetry, EMI, and interference.',
    noteSource: 'IIT / NEET / EAMCET',
  },
  {
    id: 'note-iit-jee-maths',
    tierId: 'intermediate',
    subject: 'Mathematics (MPC)',
    title: 'IIT-JEE Mathematics — Calculus Properties, Conics Tangents & Vectors',
    cues: '1. King Property & Walli Formula in Definite Integrals\n2. Tangent Conditions for Circle, Parabola, Ellipse, Hyperbola\n3. De Moivre Theorem & Cube Roots of Unity\n4. Shortest Distance Between Skew Lines',
    body: [
      '• Definite Integrals: ∫[a,b] f(x)dx = ∫[a,b] f(a+b−x)dx; Leibniz rule for differentiating under integral sign.',
      '• Conic Sections: Parabola y = mx + a/m; Ellipse y = mx ± √(a²m² + b²); Hyperbola y = mx ± √(a²m² − b²).',
      '• Vectors & 3D: Scalar Triple Product [a b c] = a·(b×c) gives parallelepiped volume; Coplanar condition [a b c] = 0.',
    ].join('\n'),
    summary: 'Essential IIT-JEE & AP EAPCET calculus transformations, tangent shortcuts, and 3D vector equations.',
    noteSource: 'IIT / NEET / EAMCET',
  },
  {
    id: 'note-ap-eamcet-ranker',
    tierId: 'intermediate',
    subject: 'Chemistry',
    title: 'AP EAPCET / EAMCET Ranker Notes — Named Reactions, Equilibrium & Units',
    cues: '1. Aldol, Cannizzaro, Reimer-Tiemann & Hoffmann Bromamide\n2. Kp = Kc(RT)^Δng & Henderson-Hasselbalch Buffer Equation\n3. Crystal Field Splitting (Δo) & Magnetic Moment μ = √n(n+2) BM\n4. AP Inter Weightage Blueprint',
    body: [
      '• Named Organic Reactions: Aldol requires α-hydrogen; Cannizzaro occurs for aldehydes without α-H (HCHO, C₆H₅CHO); Hofmann bromamide reduces carbon count by 1 (RCONH₂ → RNH₂).',
      '• Equilibrium & Electrochemistry: pH = pKa + log([Salt]/[Acid]); E_cell = E° − (0.0591/n) log Q at 298 K.',
      '• AP EAPCET Exam Tip: 100% Telugu Akademi aligned — revise every in-text table, isomer count, and polymer monomer.',
    ].join('\n'),
    summary: 'Focused AP EAPCET / EAMCET high-speed revision sheet for MPC & BiPC aspirants targeting top state ranks.',
    noteSource: 'IIT / NEET / EAMCET',
  },
];

const TIER_DISPLAY_LABELS: Record<CurriculumTierId, string> = {
  'class-1': 'Class 1 (AP SCERT)',
  'class-2': 'Class 2 (AP SCERT)',
  'class-3': 'Class 3 (AP SCERT)',
  'class-4': 'Class 4 (AP SCERT)',
  'class-5': 'Class 5 (AP SCERT)',
  'class-6': 'Class 6 (AP SCERT)',
  'class-7': 'Class 7 (AP SCERT)',
  'class-8': 'Class 8 (AP SCERT)',
  'class-9': 'Class 9 (AP SCERT)',
  'class-10': 'Class 10 SSC (AP SCERT)',
  ncert: 'NCERT Foundation (6–12)',
  neet: 'NEET UG Medical',
  intermediate: 'AP Intermediate (BIEAP)',
  degree: 'AP Degree (APSCHE UG)',
  upsc: 'UPSC CSE',
};

function getSubjectCoreDetails(
  tierId: CurriculumTierId,
  subject: string
): { cues: string[]; bullets: string[]; summary: string } {
  const s = subject.toLowerCase();
  const tierNum = tierId.startsWith('class-') ? Number(tierId.replace('class-', '')) : 0;

  if (s.includes('telugu')) {
    if (tierNum >= 1 && tierNum <= 5) {
      return {
        cues: [
          'అచ్చులు & హల్లులు / గుణింతాలు ఎలా గుర్తించాలి?',
          'ద్విత్వాక్షర, సంయుక్తాక్షర పదాల భేదం ఏమిటి?',
          'ఏకవచనం – బహువచనం మరియు వ్యతిరేక పదాలు',
          'పాఠ్యపుస్తక పద్యాలు & నీతి కథల సారాంశం',
        ],
        bullets: [
          '• వర్ణమాల & గుణింతాలు: అ నుండి అః వరకు అచ్చులు (16), క నుండి ఱ వరకు హల్లులు (36), గుణింతపు గుర్తులు (తలకట్టు నుండి విసర్గ వరకు).',
          '• ఒత్తులు (Vattulu): ఒకే హల్లు ఒత్తుగా వస్తే ద్విత్వాక్షరం (అమ్మ, అక్క, నాన్న); వేరే హల్లు ఒత్తుగా వస్తే సంయుక్తాక్షరం (సత్యం, విద్య, పుస్తకం).',
          '• వ్యాకరణ పునాది: నామవాచకం (పేరు), సర్వనామం (అతడు, ఆమె, అది), క్రియ (పని), విశేషణం (గుణం).',
          '• రచన & పఠనం: తెలుగు నెలలు (చైత్రం – ఫాల్గుణం), సుమతి & వేమన శతక పద్యాలు, రోజువారీ సంభాషణ వాక్యాలు.',
        ],
        summary: `${TIER_DISPLAY_LABELS[tierId]} తెలుగు తోట పాఠ్యపుస్తకంలో గుణింతాలు, ఒత్తులు, శతక పద్యాలు మరియు భాషాంశాలు పూర్తి పట్టు సాధిస్తాయి.`,
      };
    }
    return {
      cues: [
        'సంస్కృత & తెలుగు సంధుల సూత్రాలు',
        'సమాసాలు & విగ్రహవాక్యాలు (ద్వంద్వ, ద్విగు, తత్పురుష, బహువ్రీహి)',
        'ఛందస్సు (ఉత్పలమాల, చంపకమాల, శార్దూలం, మత్తేభం)',
        'అలంకారాలు & పద్య ప్రతిపదార్థం',
      ],
      bullets: [
        '• సంధులు: సవర్ణదీర్ఘ, గుణ, వృద్ధి, యణాదేశ (సంస్కృతం); అత్వ, ఇత్వ, ఉత్వ, గసడదవాదేశ, సరళాదేశ, రుగాగమ (తెలుగు).',
        '• సమాసాలు: ద్విగు (సంఖ్యా పూర్వం), ద్వంద్వ (ఉభయ ప్రధానం), కర్మధారయ (విశేషణ–విశేష్య), బహువ్రీహి (అన్యపదార్థ ప్రధానం).',
        '• అలంకారాలు: ఉపమ (ఉపమాన-ఉపమేయ పోలిక), ఉత్ప్రేక్ష (ఊహ), రూపక (అభేదం), అతిశయోక్తి; శబ్దాలంకారాలు — వృత్త్యనుప్రాస, ఛేకానుప్రాస, యమకం.',
        '• వ్యాసాలు & లేఖలు: కవి పరిచయాలు, సందర్భానుసార వాక్యాలు, మిత్రునికి/ప్రధానోపాధ్యాయునికి లేఖలు మరియు సొంతవాక్యాలు.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} తెలుగులో సంధి–సమాస విశ్లేషణ, ఛందోగణాలు మరియు ప్రతిపదార్థ రచన పరీక్షలో అత్యధిక మార్కులు సాధిస్తాయి.`,
    };
  }

  if (s.includes('hindi')) {
    if (tierNum >= 1 && tierNum <= 5) {
      return {
        cues: [
          'स्वर और व्यंजन व बारहखड़ी मात्राएँ',
          'संज्ञा, सर्वनाम, लिंग और वचन के नियम',
          'विलोम शब्द व पर्यायवाची शब्द',
          'सरल वाक्य रचना और कविता सार',
        ],
        bullets: [
          '• वर्णमाला और मात्रा ज्ञान: अ–औ (11 स्वर) एवं अनुस्वार/विसर्ग; क–ह (33 व्यंजन) + संयुक्त व्यंजन (क्ष, त्र, ज्ञ, श्र)।',
          '• व्याकरण आधार: संज्ञा (व्यक्ति, वस्तु, स्थान), सर्वनाम (मैं, तुम, वह), लिंग (पुल्लिंग–स्त्रीलिंग), वचन (एकवचन–बहुवचन)।',
          '• शब्द भंडार: विलोम (दिन–रात, अच्छा–बुरा), पर्यायवाची (सूर्य–रवि, जल–पानी) तथा गिनती 1–100।',
        ],
        summary: `${TIER_DISPLAY_LABELS[tierId]} हिन्दी पाठमाला में मात्राओं का शुद्ध उच्चारण, संज्ञा–वचन तथा सरल वाक्य लेखन मुख्य लक्ष्य हैं।`,
      };
    }
    return {
      cues: [
        'स्वर, व्यंजन और विसर्ग संधि के भेद',
        'समास विग्रह (तत्पुरुष, द्वंद्व, द्विगु, बहुव्रीहि, अव्ययीभाव)',
        'काल, कारक चिह्न, उपसर्ग–प्रत्यय और वाच्य',
        'औपचारिक/अनौपचारिक पत्र, निबंध व दोहों का भावार्थ',
      ],
      bullets: [
        '• संधि व समास: दीर्घ, गुण, वृद्धि, यण्, अयादि संधि; समस्त पद का समास विग्रह और भेद पहचान।',
        '• पद परिचय व कारक: कर्ता (ने), कर्म (को), करण (से/के द्वारा), संप्रदान (के लिए), अपादान (से अलग), संबंध (का/के/की), अधिकरण (में/पर)।',
        '• मुहावरे, लोकोक्तियाँ, तत्सम–तद्भव, वाच्य परिवर्तन (कर्तृवाच्य, कर्मवाच्य, भाववाच्य) व अपठित गद्यांश अभ्यास।',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} हिन्दी में संधि, समास, कारक और पद्य-गद्य भावार्थ बोर्ड व प्रतियोगी परीक्षाओं के लिए आवश्यक हैं।`,
    };
  }

  if (s.includes('english')) {
    if (tierNum >= 1 && tierNum <= 5) {
      return {
        cues: [
          'Parts of Speech: Noun, Pronoun, Verb, Adjective',
          'Articles (a, an, the) & Prepositions (in, on, under)',
          'Singular/Plural & Simple Present / Past Tenses',
          'Picture Comprehension & Short Paragraph Writing',
        ],
        bullets: [
          '• Parts of Speech: Nouns (naming words), Pronouns (he, she, it, they), Verbs (action words), Adjectives (describing words like tall, bright).',
          '• Articles & Determiners: "an" before vowel sounds (an egg, an hour); "a" before consonant sounds (a pen, a university); "the" for specific/unique things.',
          '• Sentence Mechanics: Capital letter at start, full stop (.), question mark (?), exclamation mark (!), and Subject + Verb agreement.',
        ],
        summary: `${TIER_DISPLAY_LABELS[tierId]} Blossoms English builds vocabulary, phonics, basic tense usage, and clear sentence construction.`,
      };
    }
    return {
      cues: [
        'All 12 Tense Structures & Subject-Verb Concord',
        'Active ↔ Passive Voice & Direct ↔ Indirect Speech',
        'Relative Clauses, Conditionals (Type 1, 2, 3) & Modals',
        'Discourses: Letter, Notice, Diary, Essay & Comprehension',
      ],
      bullets: [
        '• Grammar Transformations: Voice shifts (Object + be + V₃ + by Subject), Reported Speech tense backshift, Question Tags, and Degrees of Comparison.',
        '• Clauses & Linkers: Defining vs Non-defining relative clauses (who, which, that); contrast linkers (although, despite, however).',
        '• Major & Minor Discourses: Formal/Informal letters, Biographical sketch, Speech script, Diary entry, Poster, and Editing/Omission accuracy.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} English combines high-accuracy grammar transformation rules with structured AP SCERT/NCERT discourse writing.`,
    };
  }

  if (s.includes('urdu')) {
    return {
      cues: [
        'Huroof-e-Tahajji, Erab (Zabar, Zer, Pesh) & Hurf-e-Illat',
        'Wahid–Jama (Singular–Plural) & Muzakkar–Moannas (Gender)',
        'Alfaaz–Mutazad (Antonyms), Mutaradif & Muhaware',
        'Darkhwast (Application), Khat (Letter) & Mazmoon (Essay)',
      ],
      bullets: [
        '• Qawaid (Urdu Grammar): Ism (Noun — Marfa/Nakira), Zameer (Pronoun), Sifat (Adjective), Fail (Verb — Maazi, Haal, Mustaqbil).',
        '• Tashkeel & Imla: Correct usage of Zabar, Zer, Pesh, Jazm, Tashdeed, and Madd in standard AP SCERT/NCERT prose and poetry.',
        '• Literature & Writing: Ghazals, Nazms (Allama Iqbal, classical & modern poets), Tashreeh (explanation of couplets), and formal letters.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} Urdu covers Huroof/Qawaid mastery, couplet explanation (Tashreeh), and formal composition.`,
    };
  }

  if (s.includes('sanskrit')) {
    return {
      cues: [
        'Shabda Rupani (Akaranta, Ikaranta) & Vibhakti 1–7',
        'Dhatu Rupani (Lat, Lrit, Lang, Lot, Vidhiling Lakaras)',
        'Swara, Vyanjana & Visarga Sandhi + Samasa',
        'Shloka Anvaya, Bhavartha & Karak Prayoga',
      ],
      bullets: [
        '• Vibhakti & Karak: Prathama (Karta) through Saptami (Adhikarana); memorising Rama, Lata, Phala, Hari, and Asmad/Yushmad declensions.',
        '• Five Lakaras: Lat (Present), Lrit (Future), Lang (Past), Lot (Imperative), Vidhiling (Potential/Should).',
        '• Sandhi & Pratyaya: Dirgha, Guna, Vriddhi, Yan, Ayadi; Ktva, Lyap, Tumun, Shatri, and Shanach suffixes.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} Sanskrit notes organize Vibhakti tables, 5 Lakaras, Sandhi formulas, and shloka interpretation.`,
    };
  }

  if (s.includes('tamil') || s.includes('kannada') || s.includes('odia')) {
    return {
      cues: [
        'Uyir / Swara (Vowels) & Mei / Vyanjana (Consonants)',
        'Compound Letters (Uyirmei / Kagunita / Matra signs)',
        'Grammar: Nouns, Verbs, Gender, Number & Sentence Order',
        'Prose Comprehension, Poetry Meaning & Moral Vocabulary',
      ],
      bullets: [
        '• Tamil / Kannada / Odia Script Mastery: Mother-tongue vowel-consonant ligatures, clear pronunciation, and orthographic accuracy.',
        '• Core Grammar: Subject–Object–Verb (SOV) sentence order, plural markers, tense suffixes, and polite vs everyday forms.',
        '• AP Multilingual Curriculum: Classic ethical couplets (Thirukkural / Vachanas / Odia moral verse), vocabulary, and guided composition.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} regional language notes reinforce script fluency, SOV grammar, and prescribed AP SCERT prose & poetry.`,
    };
  }

  if (s.includes('math')) {
    if (tierNum >= 1 && tierNum <= 5) {
      return {
        cues: [
          'Place Value, Four Operations (+, −, ×, ÷) & BODMAS intro',
          'Fractions, Decimals, Factors & Multiples (LCM / HCF)',
          'Perimeter, Area of Square/Rectangle & Time/Money',
          'Word-Problem Translation Strategies',
        ],
        bullets: [
          '• Number Sense: Indian Place Value (Ones → Tens → Hundreds → Thousands → Lakhs), comparison, rounding, and mental math.',
          '• Operations & Fractions: Multiplication tables 2–20, long division verification (Dividend = Divisor × Quotient + Remainder), equivalent fractions.',
          '• Geometry & Mensuration: Perimeter of Rectangle = 2(l + b), Area = l × b; Perimeter of Square = 4 × side, Area = side².',
        ],
        summary: `${TIER_DISPLAY_LABELS[tierId]} Mathematics strengthens number operations, fractions, unitary method, and everyday mensuration.`,
      };
    }
    return {
      cues: [
        'Algebraic Identities, Linear/Quadratic Equations & Polynomials',
        'Geometry Theorems: Triangles, Congruence/Similarity & Circles',
        'Mensuration: Surface Area & Volume (Cube, Cylinder, Cone, Sphere)',
        'Trigonometry, Coordinate Geometry, Statistics & Probability',
      ],
      bullets: [
        '• Algebra: (a ± b)² = a² ± 2ab + b²; a² − b² = (a + b)(a − b); Factor & Remainder Theorems; Linear equations in 2 variables.',
        '• Geometry & Mensuration: Pythagoras Theorem, Angle Sum (180°), Cylinder CSA = 2πrh, Cone Vol = ⅓πr²h, Sphere Vol = ⁴⁄₃πr³.',
        '• Data & Probability: Mean = Σx/n, Median (middle value), Mode (most frequent); P(E) = Favourable outcomes / Total outcomes (0 ≤ P ≤ 1).',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} Mathematics builds exam speed with algebraic identities, theorem proofs, 3D mensuration, and data analysis.`,
    };
  }

  if (s.includes('phys') && !s.includes('bio')) {
    return {
      cues: [
        'SI Units, Motion Graphs (v–t slope = a, area = displacement)',
        'Force, Newton’s Laws, Pressure & Work-Energy Theorem',
        'Optics: Reflection, Refraction, Snell’s Law & Mirror/Lens Formulas',
        'Electricity & Magnetism: Ohm’s Law, Series/Parallel & Joule Heating',
      ],
      bullets: [
        '• Mechanics & Motion: Speed = d/t; v = u + at; s = ut + ½at²; Work W = F·s·cosθ; KE = ½mv², PE = mgh.',
        '• Heat, Sound & Light: Heat Q = msΔT; Wave speed v = fλ; Concave/Convex mirror 1/f = 1/v + 1/u; Lens 1/f = 1/v − 1/u.',
        '• Electricity & Chemistry Link (Physical Science): V = IR; H = I²Rt; Acids (H⁺), Bases (OH⁻), pH scale, Balancing chemical equations.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} Physics / Physical Science connects SI definitions, kinematics, optics, and circuits to numerical problem solving.`,
    };
  }

  if (s.includes('chem')) {
    return {
      cues: [
        'Atomic Structure (Bohr Shells, Valency & Electronic Configuration)',
        'Periodic Table Trends & Chemical Bonding (Ionic vs Covalent)',
        'Acids, Bases, Salts, pH Scale & Types of Chemical Reactions',
        'Metals, Metallurgy & Carbon Functional Groups (IUPAC)',
      ],
      bullets: [
        '• Atomic & Periodic Structure: Mass number A = p + n; Valency depends on valence electrons; Electronegativity increases left→right across a period.',
        '• Reactions & Stoichiometry: Conservation of mass in balanced equations; Combination, Decomposition, Displacement, Double Displacement, Redox.',
        '• Applied Chemistry: Neutralization (Acid + Base → Salt + Water); Corrosion prevention (galvanization, alloying); Homologous series differ by –CH₂–.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} Chemistry summarizes atomic models, periodic properties, reaction balancing, and organic nomenclature.`,
    };
  }

  if (s.includes('bio') || s.includes('botany') || s.includes('zoology')) {
    return {
      cues: [
        'Cell Organelles (Prokaryote vs Eukaryote; Plant vs Animal Cell)',
        'Life Processes: Nutrition/Photosynthesis, Respiration, Transport & Excretion',
        'Control, Coordination, Reproduction & Cell Division (Mitosis/Meiosis)',
        'Heredity (Mendel), Microorganisms, Ecology & Conservation',
      ],
      bullets: [
        '• Cellular & Tissue Organization: Nucleus (DNA control), Mitochondria (ATP), Chloroplast (photosynthesis); Xylem (water) vs Phloem (food).',
        '• Human & Plant Physiology: Heart double circulation, alveoli gas exchange, nephron filtration, reflex arc, and plant hormones (Auxin/GA/CK/ABA).',
        '• Microbes & Ecology: Useful microbes (Lactobacillus, Rhizobium, Penicillium); Food chain 10% energy law; Biodiversity conservation.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} Biology maps cellular structure, human/plant physiological systems, genetics, and ecological balance.`,
    };
  }

  if (s.includes('evs') || s.includes('my world') || s.includes('general science')) {
    return {
      cues: [
        'Living World: Plants, Animals, Food Nutrients & Deficiency Diseases',
        'Matter, Water Cycle, Air Pressure & Separation of Mixtures',
        'Force, Simple Machines, Light Shadows, Electricity & Magnets',
        'Our Environment, AP Rivers/Crops & Natural Resource Conservation',
      ],
      bullets: [
        '• Health & Living Systems: Balanced diet (Carbs, Proteins, Fats, Vitamins A/B/C/D, Iron, Iodine); photosynthesis & plant adaptations.',
        '• Physical World: States of matter (Solid/Liquid/Gas), evaporation/condensation, conductors vs insulators, magnetic poles.',
        '• Environment & Society: Soil types in AP, Kharif vs Rabi crops, rainwater harvesting, clean air, and wildlife sanctuaries.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} ${subject} integrates observation-based science with nutrition, environment, and Andhra Pradesh geography.`,
    };
  }

  if (s.includes('social') || s.includes('history') || s.includes('polity') || s.includes('geography') || s.includes('economy') || s.includes('commerce')) {
    return {
      cues: [
        'Geography: Maps, Latitudes/Longitudes, Monsoon, AP Coast & Rivers',
        'History: Ancient/Medieval Dynasties, Freedom Struggle & AP Formation',
        'Civics / Polity: Indian Constitution, Rights, Parliament & Panchayati Raj',
        'Economics: Agriculture, Industry, Services, Money & Credit',
      ],
      bullets: [
        '• AP & Indian Geography: 26 districts of Andhra Pradesh, Eastern Ghats, Godavari–Krishna–Penna basins, climate zones, and map reading.',
        '• Historical Timeline: Indus Valley → Satavahanas/Kakatiyas/Vijayanagara → 1857 Revolt → Gandhian Era (1920–1947) → AP Formation (1953/1956).',
        '• Democracy & Economy: Fundamental Rights & Duties, 3 tiers of local governance, GDP sectors (Primary/Secondary/Tertiary), and RBI banking.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} ${subject} connects Andhra Pradesh regional heritage and Indian constitutional democracy with economic geography.`,
    };
  }

  if (s.includes('current affairs') || s.includes('csat')) {
    return {
      cues: [
        'Andhra Pradesh State Updates: Schemes, Infrastructure, Ports & Culture',
        'Indian Polity, Economy, ISRO Space Missions & Defence Milestones',
        'Science, AI/Tech, Environment Summits, Sports & Major Awards',
        'Static GK + Current Events Linkage for 100-Level Mastery',
      ],
      bullets: [
        '• Andhra Pradesh Spotlight: Polavaram & irrigation projects, Sriharikota (ISRO SDSC), Visakhapatnam/Kakinada ports, Amaravati, and state welfare initiatives.',
        '• National & Space Milestones: Chandrayaan, Aditya-L1, Gaganyaan, Digital Public Infrastructure (UPI/ONDC), and Union Budget key priorities.',
        '• Global & Awards: UN Climate COP agreements, Nobel Prizes, Padma Awards, Olympics/Asian Games medallists, and international summits.',
      ],
      summary: `${TIER_DISPLAY_LABELS[tierId]} ${subject} links Andhra Pradesh, National, and Global current events with exam-ready static GK.`,
    };
  }

  return {
    cues: [
      `Core principles & syllabus definitions for ${subject}`,
      'High-weightage problem patterns & formulas',
      'Common exam traps and step-by-step verification',
    ],
    bullets: [
      `• Core Syllabus Overview: Structured unit-by-unit mastery tailored to ${TIER_DISPLAY_LABELS[tierId]}.`,
      '• Exam Application: Combine concept definitions, worked examples, and active recall cues.',
    ],
    summary: `Comprehensive ${TIER_DISPLAY_LABELS[tierId]} ${subject} revision sheet covering key concepts and exam-ready takeaways.`,
  };
}

function inferNoteSource(note: CuratedSyllabusNote): {
  noteSource: NoteSourceCategory;
  classLevelNum?: number;
} {
  if (note.noteSource) {
    return { noteSource: note.noteSource, classLevelNum: note.classLevelNum };
  }
  if (note.tierId.startsWith('class-')) {
    const clsNum = Number(note.tierId.replace('class-', '')) || 1;
    return { noteSource: 'AP Teachers (Class 1–10)', classLevelNum: clsNum };
  }
  if (note.tierId === 'ncert') {
    return { noteSource: 'NCERT' };
  }
  if (note.tierId === 'neet') {
    return { noteSource: 'IIT / NEET / EAMCET' };
  }
  return { noteSource: 'Inter / Degree / UPSC' };
}

function buildCompleteTierNotes(tierId: CurriculumTierId): CuratedSyllabusNote[] {
  const existing = CURRICATED_COURSE_NOTES.filter((n) => n.tierId === tierId).map((n) => {
    const meta = inferNoteSource(n);
    const isApTeacher = meta.noteSource === 'AP Teachers (Class 1–10)';
    return {
      ...n,
      title:
        isApTeacher && !n.title.startsWith('AP Teachers')
          ? `AP Teachers · ${n.title}`
          : n.title,
      noteSource: meta.noteSource,
      classLevelNum: meta.classLevelNum,
    };
  });

  const spec = AP_CURRICULUM_TIERS[tierId];
  const tierBooks = getBooksForTier(tierId);
  const generated: CuratedSyllabusNote[] = [];

  const isSchoolClass = tierId.startsWith('class-');
  const clsNum = isSchoolClass ? Number(tierId.replace('class-', '')) : undefined;

  // 1. AP Teachers (Class 1 to Class 10) OR Higher Course Subject Notes
  for (const subject of spec.subjects) {
    const subjLower = subject.toLowerCase();
    const alreadyCovered = existing.some((n) => {
      const nSubj = n.subject.toLowerCase();
      return (
        nSubj === subjLower ||
        (subjLower.includes('biology') && nSubj.includes('bio')) ||
        (subjLower.includes('physics') && nSubj.includes('phys')) ||
        (subjLower.includes('chemistry') && nSubj.includes('chem')) ||
        (subjLower.includes('evs') && nSubj.includes('evs'))
      );
    });

    if (alreadyCovered) continue;

    const matchingBooks = tierBooks.filter(
      (b) =>
        b.board !== 'NCERT' &&
        (b.subjectTag?.toLowerCase() === subjLower ||
          b.bookLanguage.toLowerCase() === subjLower ||
          (subjLower.includes(b.bookLanguage.toLowerCase()) &&
            b.bookLanguage !== 'Multi-Medium'))
    );

    const fallbackBooks =
      matchingBooks.length > 0
        ? matchingBooks
        : tierBooks.filter(
            (b) =>
              b.subjectTag?.toLowerCase() === subjLower ||
              b.bookLanguage.toLowerCase() === subjLower
          );

    const chaptersLine =
      fallbackBooks.length > 0
        ? `• AP SCERT Chapters (${fallbackBooks[0].title}): ${fallbackBooks[0].chapters.join(' · ')}.`
        : `• Blueprint Units: ${spec.bands
            .slice(0, 5)
            .map((b) => b.unitTitle)
            .join(' · ')}.`;

    const details = getSubjectCoreDetails(tierId, subject);
    const noteSource: NoteSourceCategory = isSchoolClass
      ? 'AP Teachers (Class 1–10)'
      : tierId === 'ncert'
      ? 'NCERT'
      : tierId === 'neet'
      ? 'IIT / NEET / EAMCET'
      : 'Inter / Degree / UPSC';

    generated.push({
      id: `note-auto-${tierId}-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      tierId,
      subject,
      title: isSchoolClass
        ? `AP Teachers · Class ${clsNum} ${subject} Lesson & Revision Notes`
        : `${TIER_DISPLAY_LABELS[tierId]} — ${subject} Complete Study Notes`,
      cues: details.cues.map((c, idx) => `${idx + 1}. ${c}`).join('\n'),
      body: [
        isSchoolClass
          ? `• Learning Outcomes (AP Teachers Class ${clsNum}): Build conceptual mastery, textual comprehension, and full-mark answer presentation in ${subject}.`
          : '',
        chaptersLine,
        ...details.bullets,
        isSchoolClass
          ? `• AP Teachers Classroom Exam Tip: Revise textbook Try-These activities, definitions, and 1-mark objective bits before SA-1 / SA-2 exams.`
          : '',
      ]
        .filter(Boolean)
        .join('\n'),
      summary: details.summary,
      noteSource,
      classLevelNum: clsNum,
    });
  }

  // 2. Complete NCERT Notes derived from EVERY NCERT textbook (Classes 1–10 & NCERT Foundation 1–12)
  const ncertBooks = tierBooks.filter((b) => b.board === 'NCERT');
  for (const nBook of ncertBooks) {
    const subj = nBook.subjectTag || nBook.bookLanguage || 'NCERT Studies';
    const alreadyExistsInNcertTier =
      tierId === 'ncert' &&
      existing.some(
        (n) =>
          n.noteSource === 'NCERT' &&
          n.subject.toLowerCase().includes(subj.toLowerCase().split(' ')[0])
      );
    if (alreadyExistsInNcertTier) continue;

    const details = getSubjectCoreDetails(tierId, subj);
    generated.push({
      id: `note-ncert-${nBook.id}`,
      tierId,
      subject: subj,
      title: isSchoolClass
        ? `NCERT Class ${clsNum} — ${nBook.title}`
        : `NCERT Complete Notes — ${nBook.title}`,
      cues: [
        `1. NCERT Textbook Chapters (${nBook.chapters.length} Units)`,
        ...details.cues.slice(0, 3).map((c, idx) => `${idx + 2}. ${c}`),
      ].join('\n'),
      body: [
        `• NCERT Textbook (${nBook.nativeTitle}):`,
        ...nBook.chapters.map((ch, idx) => `  ${idx + 1}. ${ch}`),
        '',
        ...details.bullets,
        '• NCERT Exam Tip: Master every NCERT in-text example, summary box, and back-of-chapter exercise question.',
      ].join('\n'),
      summary: `Complete NCERT chapter guide and revision summary for ${nBook.title}.`,
      noteSource: 'NCERT',
      classLevelNum: clsNum,
    });
  }

  return [...existing, ...generated];
}

export function getCuratedNotesForTier(
  tierId: CurriculumTierId | 'all'
): CuratedSyllabusNote[] {
  if (tierId === 'all') {
    return CURRICULUM_ORDER.flatMap((id) => buildCompleteTierNotes(id));
  }
  return buildCompleteTierNotes(tierId);
}

export function getCuratedNotesForCollection(
  collection: NoteCollectionFilter,
  tierId: CurriculumTierId | 'all'
): CuratedSyllabusNote[] {
  const allForTier = getCuratedNotesForTier(tierId);
  if (collection === 'all') return allForTier;
  if (collection === 'ap-teachers') {
    return allForTier.filter(
      (n) => n.noteSource === 'AP Teachers (Class 1–10)' && n.tierId.startsWith('class-')
    );
  }
  if (collection === 'ncert') {
    return allForTier.filter((n) => n.noteSource === 'NCERT');
  }
  return allForTier.filter(
    (n) => n.noteSource === 'IIT / NEET / EAMCET' || n.noteSource === 'Inter / Degree / UPSC'
  );
}


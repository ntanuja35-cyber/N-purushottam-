import {
  BitDifficulty,
  CurrentAffairsFilter,
  CurriculumTierId,
  QuizBit,
} from '../types/study';

export interface LevelBandBlueprint {
  bandIndex: number; // 0..9 -> Levels 1-10 .. 91-100
  rangeLabel: string;
  unitTitle: string;
  syllabusTopics: string;
  currentAffairsTheme: string;
}

export interface CurriculumTierSpec {
  id: CurriculumTierId;
  board: string;
  subjects: string[];
  bands: LevelBandBlueprint[];
}

export const CURRICULUM_ORDER: CurriculumTierId[] = [
  'class-1',
  'class-2',
  'class-3',
  'class-4',
  'class-5',
  'class-6',
  'class-7',
  'class-8',
  'class-9',
  'class-10',
  'ncert',
  'neet',
  'intermediate',
  'degree',
  'upsc',
];

function buildBands(
  entries: Array<{
    unitTitle: string;
    syllabusTopics: string;
    currentAffairsTheme: string;
  }>
): LevelBandBlueprint[] {
  return entries.map((entry, idx) => ({
    bandIndex: idx,
    rangeLabel: `${idx * 10 + 1}–${(idx + 1) * 10}`,
    ...entry,
  }));
}

export const AP_CURRICULUM_TIERS: Record<CurriculumTierId, CurriculumTierSpec> = {
  'class-1': {
    id: 'class-1',
    board: 'AP SCERT · Primary',
    subjects: [
      'Mathematics',
      'My World (EVS)',
      'Hindi',
      'Telugu',
      'English',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Letters, Vowels & Numbers 1–9',
        syllabusTopics: 'Telugu Achulu, English A–Z phonics, counting objects 1–9, family members',
        currentAffairsTheme: 'AP State Symbols & Our School Flag',
      },
      {
        unitTitle: 'Words, Shapes & Number Zero',
        syllabusTopics: 'Simple Telugu words (Padalu), Blossoms phonics, circle/square/triangle, clean habits',
        currentAffairsTheme: 'National Festivals & Clean India (Swachhata)',
      },
      {
        unitTitle: 'Numbers 10–20 & Addition Basics',
        syllabusTopics: 'Tens and ones, single-digit addition, domestic animals, parts of the body',
        currentAffairsTheme: 'India’s National Bird, Animal & Flower',
      },
      {
        unitTitle: 'Subtraction & Everyday Helpers',
        syllabusTopics: 'Taking away within 20, community helpers (teacher, farmer, doctor), sight words',
        currentAffairsTheme: 'Andhra Pradesh Districts & Capital Amaravati',
      },
      {
        unitTitle: 'Numbers up to 50 & Plants Around Us',
        syllabusTopics: 'Number names 21–50, trees, leaves, fruits, healthy food habits',
        currentAffairsTheme: 'World Environment Day & Planting Trees',
      },
      {
        unitTitle: 'Time, Seasons & Simple Sentences',
        syllabusTopics: 'Day/night, morning/evening, summer/rainy/winter, short English dialogues',
        currentAffairsTheme: 'Monsoon Weather & Safe Drinking Water',
      },
      {
        unitTitle: 'Numbers up to 100 & Transport',
        syllabusTopics: 'Counting 51–100, road/rail/water transport, safety rules, Telugu rhymes',
        currentAffairsTheme: 'Vande Bharat Trains & Road Safety Awareness',
      },
      {
        unitTitle: 'Money Coins, Length & Measurement',
        syllabusTopics: 'Indian rupee coins & notes, handspan/footspan, heavy vs light',
        currentAffairsTheme: 'Digital India & Currency Symbols',
      },
      {
        unitTitle: 'Patterns, Sky & Good Manners',
        syllabusTopics: 'Shape patterns, sun/moon/stars, sharing and kindness, picture stories',
        currentAffairsTheme: 'ISRO Moon & Space Missions for Kids',
      },
      {
        unitTitle: 'Class 1 Full Revision & Grand Bits',
        syllabusTopics: 'Mixed Telugu, English, Numbers 1–100, EVS and foundational GK',
        currentAffairsTheme: 'Class 1 AP & National GK Roundup',
      },
    ]),
  },
  'class-2': {
    id: 'class-2',
    board: 'AP SCERT · Primary',
    subjects: [
      'Mathematics',
      'My World (EVS)',
      'Hindi',
      'Telugu',
      'English',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Gunitaksharaalu & 2-Digit Numbers',
        syllabusTopics: 'Telugu Gunintalu, Blossoms reading comprehension, place value up to 99',
        currentAffairsTheme: 'Andhra Pradesh Neighbouring States & Coastline',
      },
      {
        unitTitle: 'Addition with Carry & Our Neighbourhood',
        syllabusTopics: '2-digit addition, post office, hospital, market, singular and plural nouns',
        currentAffairsTheme: 'Post Office, Pin Codes & Public Services',
      },
      {
        unitTitle: 'Subtraction with Borrow & Water Sources',
        syllabusTopics: '2-digit subtraction, rivers/wells/rainwater, saving water at home',
        currentAffairsTheme: 'Godavari & Krishna Rivers of Andhra Pradesh',
      },
      {
        unitTitle: 'Multiplication Tables 2–5 & Animals',
        syllabusTopics: 'Repeated addition, tables 2–5, wild vs pet animals, bird nests',
        currentAffairsTheme: 'Project Tiger & Wildlife Conservation in India',
      },
      {
        unitTitle: 'Numbers up to 999 & Festivals',
        syllabusTopics: 'Hundreds, tens, ones; Sankranti, Ugadi, Independence Day, action verbs',
        currentAffairsTheme: 'Telugu Language Day & Cultural Heritage',
      },
      {
        unitTitle: 'Division Sharing & Food Crops',
        syllabusTopics: 'Equal grouping, paddy/millets/pulses grown in AP, farmer’s work',
        currentAffairsTheme: 'International Year of Millets & Nutrition',
      },
      {
        unitTitle: 'Clock Reading, Calendar & Weather',
        syllabusTopics: 'Hours & half-hours, 12 months & days of week, Telugu months intro',
        currentAffairsTheme: 'Leap Year & Seasons in India',
      },
      {
        unitTitle: '3D Shapes & Air Around Us',
        syllabusTopics: 'Cube, cuboid, cone, sphere; wind, clean air, planting saplings',
        currentAffairsTheme: 'Green Energy & Solar Power Basics',
      },
      {
        unitTitle: 'Indian Currency & Directions',
        syllabusTopics: 'Adding rupees and paise, North/South/East/West, map symbols',
        currentAffairsTheme: 'Famous Sports Stars from Andhra Pradesh',
      },
      {
        unitTitle: 'Class 2 Mastery & Current Affairs',
        syllabusTopics: 'Integrated Telugu, English grammar, 3-digit math & EVS',
        currentAffairsTheme: 'AP & India Junior Current Affairs Review',
      },
    ]),
  },
  'class-3': {
    id: 'class-3',
    board: 'AP SCERT · Primary',
    subjects: [
      'Mathematics',
      'EVS (Science & Social)',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: '4-Digit Numbers & Vattulu Reading',
        syllabusTopics: 'Telugu Dvitva/Samyukta letters, numbers up to 9,999, expanded form',
        currentAffairsTheme: 'Andhra Pradesh State Emblem & Formation Day',
      },
      {
        unitTitle: 'Addition & Subtraction up to 4 Digits',
        syllabusTopics: 'Word problems, estimation, parts of speech (nouns, pronouns)',
        currentAffairsTheme: 'Digital Classroom & Literacy Initiatives',
      },
      {
        unitTitle: 'Plant Life, Roots & Stems',
        syllabusTopics: 'Types of plants (herbs, shrubs, trees), photosynthesis intro, leaf types',
        currentAffairsTheme: 'Mangrove Forests of Coringa (Kakinada)',
      },
      {
        unitTitle: 'Multiplication Tables 6–12 & Habitats',
        syllabusTopics: '2-digit by 1-digit multiplication, forest/desert/aquatic habitats',
        currentAffairsTheme: 'Pulicat Lake Flamingo Festival & Biodiversity',
      },
      {
        unitTitle: 'Division & Human Body Systems',
        syllabusTopics: 'Long division basics, sense organs, teeth, digestive health',
        currentAffairsTheme: 'National Nutrition & Health Awareness',
      },
      {
        unitTitle: 'Fractions Intro & Rocks/Soil',
        syllabusTopics: 'Half, quarter, three-quarters; types of soil in Andhra Pradesh',
        currentAffairsTheme: 'Sriharikota (SHAR) Rocket Launch Pad, AP',
      },
      {
        unitTitle: 'Length, Weight & Capacity Units',
        syllabusTopics: 'cm/m/km, g/kg, ml/l conversions, English tense basics',
        currentAffairsTheme: 'Metric System & Olympic Sports Records',
      },
      {
        unitTitle: 'Our State Andhra Pradesh Geography',
        syllabusTopics: '26 AP districts overview, Eastern Ghats, Bay of Bengal ports',
        currentAffairsTheme: 'Visakhapatnam & Kakinada Maritime Ports',
      },
      {
        unitTitle: 'Data Pictographs & Communication',
        syllabusTopics: 'Reading tally charts & bar pictures, postal to internet evolution',
        currentAffairsTheme: 'Chandrayaan & Aditya-L1 Space Milestones',
      },
      {
        unitTitle: 'Class 3 Final Assessment & GK',
        syllabusTopics: 'Comprehensive Class 3 AP SCERT revision across all subjects',
        currentAffairsTheme: 'National Awards & Young Achievers',
      },
    ]),
  },
  'class-4': {
    id: 'class-4',
    board: 'AP SCERT · Primary',
    subjects: [
      'Mathematics',
      'EVS',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Large Numbers up to Lakhs & Sandhi Intro',
        syllabusTopics: '5-digit & 6-digit place value, Indian numbering system, Telugu padyaalu',
        currentAffairsTheme: 'India’s Constitutional Values & Fundamental Duties',
      },
      {
        unitTitle: 'Factors, Multiples & HCF/LCM Basics',
        syllabusTopics: 'Prime vs composite numbers, divisibility tests (2, 3, 5, 10)',
        currentAffairsTheme: 'National Mathematics Day (Srinivasa Ramanujan)',
      },
      {
        unitTitle: 'Animals, Adaptation & Life Cycles',
        syllabusTopics: 'Oviparous vs viviparous animals, butterfly & frog metamorphosis',
        currentAffairsTheme: 'Olive Ridley Sea Turtles along AP Coastline',
      },
      {
        unitTitle: 'Fractions Operations & Decimals Intro',
        syllabusTopics: 'Like/unlike fractions, comparing fractions, tenths',
        currentAffairsTheme: 'UPI & Digital Transactions in India',
      },
      {
        unitTitle: 'Perimeter, Area & Symmetry',
        syllabusTopics: 'Perimeter of rectangle/square, grid area, line of symmetry',
        currentAffairsTheme: 'Lepakshi & Amaravati Architectural Heritage',
      },
      {
        unitTitle: 'Agriculture, Crops & Irrigation in AP',
        syllabusTopics: 'Kharif & Rabi crops, Polavaram/Nagarjuna Sagar/Prakasam Barrage',
        currentAffairsTheme: 'Food Security & Organic Farming in AP',
      },
      {
        unitTitle: 'Human Organ Systems & Nutrition',
        syllabusTopics: 'Balanced diet, vitamins, deficiency diseases, skeletal system',
        currentAffairsTheme: 'WHO Public Health & Vaccination Drives',
      },
      {
        unitTitle: 'India’s Physical Features & Freedom Heroes',
        syllabusTopics: 'Himalayas, Plains, Deccan Plateau; Alluri Sitarama Raju, Tanguturi Prakasam',
        currentAffairsTheme: 'National Bravery & Freedom Fighter Tributes',
      },
      {
        unitTitle: 'Time 24-Hour Clock & Simple Bar Graphs',
        syllabusTopics: 'AM/PM to 24h conversion, elapsed time, reading bar graphs',
        currentAffairsTheme: 'Indian Standard Time (IST 82.5°E Kakinada Link)',
      },
      {
        unitTitle: 'Class 4 Full Syllabus & Current Affairs',
        syllabusTopics: 'Complete AP SCERT Class 4 synthesis across all 5 subjects',
        currentAffairsTheme: 'AP & National Annual Current Affairs',
      },
    ]),
  },
  'class-5': {
    id: 'class-5',
    board: 'AP SCERT · Primary',
    subjects: [
      'Mathematics',
      'EVS',
      'General Science',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Crores, Roman Numerals & Grammar',
        syllabusTopics: 'Indian & International place value, BODMAS order, active/passive intro',
        currentAffairsTheme: 'Parliament of India & Civic Governance Basics',
      },
      {
        unitTitle: 'Fractions, Decimals & Percentages',
        syllabusTopics: 'Fraction multiplication, decimal division, basic percentage conversion',
        currentAffairsTheme: 'Union & AP State Budget Highlights for Citizens',
      },
      {
        unitTitle: 'Angles, Triangles & Circle Geometry',
        syllabusTopics: 'Acute/obtuse/right angles, protractor use, radius & diameter',
        currentAffairsTheme: 'National Science Day & Sir C.V. Raman',
      },
      {
        unitTitle: 'Force, Work, Energy & Simple Machines',
        syllabusTopics: 'Lever, pulley, inclined plane, solar/wind/hydro energy',
        currentAffairsTheme: 'Kurnool Solar Park & India’s Renewable Targets',
      },
      {
        unitTitle: 'Universe, Solar System & Earth Motions',
        syllabusTopics: 'Rotation vs revolution, eclipses, satellites, layers of atmosphere',
        currentAffairsTheme: 'ISRO Gaganyaan & Aditya-L1 Discoveries',
      },
      {
        unitTitle: 'Forests, Tribes & Biodiversity of AP',
        syllabusTopics: 'Nallamala & Papikondalu forests, Eastern Ghats ecology, soil erosion',
        currentAffairsTheme: 'Wetlands, Ramsar Sites & Kolleru Lake',
      },
      {
        unitTitle: 'Average, Speed-Distance-Time & Profit/Loss',
        syllabusTopics: 'Unitary method, simple speed problems, cost & selling price',
        currentAffairsTheme: 'National Highways & Economic Corridors in AP',
      },
      {
        unitTitle: 'Indian Constitution & Governance Intro',
        syllabusTopics: 'Preamble keywords, Gram Panchayat, Municipality, voting age',
        currentAffairsTheme: 'Election Commission of India & Local Self-Government',
      },
      {
        unitTitle: 'Disasters, First Aid & Communicable Diseases',
        syllabusTopics: 'Cyclone preparedness in coastal AP, ORS, hygiene & safety',
        currentAffairsTheme: 'NDMA & Coastal Cyclone Early Warning Systems',
      },
      {
        unitTitle: 'Class 5 Scholarship & Navodaya Prep Bits',
        syllabusTopics: 'High-yield Class 5 AP SCERT + Navodaya foundation drills',
        currentAffairsTheme: 'Class 5 National & International GK Synthesis',
      },
    ]),
  },
  'class-6': {
    id: 'class-6',
    board: 'AP SCERT · Upper Primary',
    subjects: [
      'Mathematics',
      'General Science',
      'Physics',
      'Chemistry',
      'Biology',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Sanskrit',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Whole Numbers, Integers & Early Humans',
        syllabusTopics: 'Number properties, negative integers, Paleolithic to Neolithic AP sites',
        currentAffairsTheme: 'UNESCO World Heritage Sites in India',
      },
      {
        unitTitle: 'Playing with Numbers, HCF & LCM',
        syllabusTopics: 'Prime factorization, Euclid/division HCF, LCM applications',
        currentAffairsTheme: 'National Education Policy (NEP 2020) Initiatives',
      },
      {
        unitTitle: 'Components of Food & Separation of Substances',
        syllabusTopics: 'Carbohydrates/proteins/fats, sieving, filtration, evaporation',
        currentAffairsTheme: 'Mid-Day Meal & Poshan Abhiyaan Nutrition',
      },
      {
        unitTitle: 'Basic Geometry, Lines, Polygons & Globe',
        syllabusTopics: 'Line segments, parallel lines, latitudes, longitudes, heat zones',
        currentAffairsTheme: 'Arctic/Antarctic Expeditions & Climate Zones',
      },
      {
        unitTitle: 'Indus Valley, Vedic Age & Mahajanapadas',
        syllabusTopics: 'Harappan town planning, Vedas, Janapadas, early Buddhism & Jainism',
        currentAffairsTheme: 'Archaeological Excavations in India & AP',
      },
      {
        unitTitle: 'Living Organisms, Motion & Light Shadows',
        syllabusTopics: 'Habitat adaptation, rectilinear/periodic motion, pinhole camera',
        currentAffairsTheme: 'Indian Defence & Space Robotics Innovations',
      },
      {
        unitTitle: 'Algebra Intro, Ratio & Proportion',
        syllabusTopics: 'Variables, simple linear expressions, unitary method, proportions',
        currentAffairsTheme: 'India’s GDP Growth & Service Sector Milestones',
      },
      {
        unitTitle: 'Electricity, Circuits & Magnetism',
        syllabusTopics: 'Dry cell, conductors/insulators, magnetic poles & compass',
        currentAffairsTheme: 'EV Battery Technology & National Green Hydrogen',
      },
      {
        unitTitle: 'Mauryan Empire, Local Government & Panchayats',
        syllabusTopics: 'Ashoka’s Dhamma, Gram Sabha, Mandal Parishad, District Collector',
        currentAffairsTheme: 'Panchayati Raj Digital Governance in AP',
      },
      {
        unitTitle: 'Class 6 Integrated Revision & NMMS Intro',
        syllabusTopics: 'Mixed Mathematics, Science, Social & Languages cumulative bits',
        currentAffairsTheme: 'Class 6 AP, National & Sports Current Affairs',
      },
    ]),
  },
  'class-7': {
    id: 'class-7',
    board: 'AP SCERT · Upper Primary',
    subjects: [
      'Mathematics',
      'General Science',
      'Physics',
      'Chemistry',
      'Biology',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Sanskrit',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Integers, Fractions & Nutrition in Plants',
        syllabusTopics: 'Integer multiplication/division, autotrophic vs heterotrophic nutrition',
        currentAffairsTheme: 'Global Food Chains & Climate-Resilient Agriculture',
      },
      {
        unitTitle: 'Simple Equations & Acids, Bases, Salts',
        syllabusTopics: 'Solving linear equations, litmus/phenolphthalein indicators, neutralization',
        currentAffairsTheme: 'Ocean Acidification & Environmental Chemistry',
      },
      {
        unitTitle: 'Kakatiya Kingdom, Delhi Sultanate & Mughals',
        syllabusTopics: 'Rudrama Devi, Warangal/Motupalli port, Vijayanagara Empire (Sri Krishnadevaraya)',
        currentAffairsTheme: 'Ramappa Temple UNESCO Heritage & Telugu Literature',
      },
      {
        unitTitle: 'Lines, Angles & Triangle Properties',
        syllabusTopics: 'Transversals, angle sum property, Pythagoras property intro',
        currentAffairsTheme: 'Civil Engineering & Polavaram Infrastructure',
      },
      {
        unitTitle: 'Heat, Respiration & Transportation in Organisms',
        syllabusTopics: 'Conduction/convection/radiation, aerobic/anaerobic respiration, heart & xylem',
        currentAffairsTheme: 'Medical Science & Organ Donation Awareness',
      },
      {
        unitTitle: 'Comparing Quantities & Algebraic Expressions',
        syllabusTopics: 'Percentages, Profit/Loss, Simple Interest, binomials & trinomials',
        currentAffairsTheme: 'RBI Repo Rate & Banking Literacy Basics',
      },
      {
        unitTitle: 'Atmosphere, Winds, Cyclones & Oceans',
        syllabusTopics: 'Troposphere to exosphere, sea/land breeze, ocean currents & tides',
        currentAffairsTheme: 'Bay of Bengal Cyclones & IMD Forecasting',
      },
      {
        unitTitle: 'Light, Mirrors, Lenses & Electric Current',
        syllabusTopics: 'Concave/convex mirrors, fuse/MCB, electromagnets & electric bell',
        currentAffairsTheme: 'Fibre Optic Networks & 5G/6G Connectivity',
      },
      {
        unitTitle: 'State Government, Equality & Bhakti/Sufi',
        syllabusTopics: 'Legislative Assembly (MLA), Chief Minister, Annamacharya & Kabir',
        currentAffairsTheme: 'AP Assembly Governance & Citizen Welfare Schemes',
      },
      {
        unitTitle: 'Class 7 Cumulative Synthesis & Current Affairs',
        syllabusTopics: 'Complete Class 7 AP SCERT multi-subject problem sets',
        currentAffairsTheme: 'India & World Annual Current Affairs',
      },
    ]),
  },
  'class-8': {
    id: 'class-8',
    board: 'AP SCERT · High School',
    subjects: [
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology',
      'Physical Science',
      'Biological Science',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Sanskrit',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Computer Science',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Rational Numbers & Crop Production',
        syllabusTopics: 'Closure/associative/distributive laws, Kharif/Rabi, nitrogen fixation',
        currentAffairsTheme: 'Global Semiconductor & Agri-Tech Partnerships',
      },
      {
        unitTitle: 'Linear Equations & Microorganisms',
        syllabusTopics: 'Variables on both sides, antibiotics, vaccines, food preservation',
        currentAffairsTheme: 'WHO Disease Eradication & mRNA Vaccine Advances',
      },
      {
        unitTitle: 'Force, Pressure, Friction & Sound',
        syllabusTopics: 'Atmospheric pressure, Pascal unit, rolling vs sliding friction, decibels',
        currentAffairsTheme: 'Supersonic Aviation & Acoustic Engineering',
      },
      {
        unitTitle: 'Understanding Quadrilaterals & Cell Structure',
        syllabusTopics: 'Polygons, parallelograms, organelles (mitochondria, plastids, nucleus)',
        currentAffairsTheme: 'CRISPR Gene Editing & Biotechnology Ethics',
      },
      {
        unitTitle: 'Colonial Rule, 1857 Revolt & Social Reformers',
        syllabusTopics: 'East India Company, Ryotwari in Madras/Andhra, Kandukuri Veeresalingam',
        currentAffairsTheme: 'Constitutional Amendments & Social Justice Milestones',
      },
      {
        unitTitle: 'Squares, Cubes & Coal/Petroleum',
        syllabusTopics: 'Pythagorean triplets, cube roots, fractional distillation, CNG/LPG',
        currentAffairsTheme: 'COP Climate Summits & Net-Zero Commitments',
      },
      {
        unitTitle: 'Metals, Non-Metals & Combustion',
        syllabusTopics: 'Reactivity series, displacement reactions, flame zones, calorific value',
        currentAffairsTheme: 'Critical Minerals & Lithium Reserves in India',
      },
      {
        unitTitle: 'Algebraic Identities, Mensuration & Exponents',
        syllabusTopics: '(a±b)², surface area & volume of cube/cuboid/cylinder, laws of exponents',
        currentAffairsTheme: 'PM Awas & Urban Smart City Planning',
      },
      {
        unitTitle: 'Indian Constitution, Parliament & Judiciary',
        syllabusTopics: 'Fundamental Rights, Lok Sabha/Rajya Sabha, Supreme Court & High Courts',
        currentAffairsTheme: 'Recent Supreme Court Landmark Judgments & Bills',
      },
      {
        unitTitle: 'Class 8 NMMS & High School Mastery',
        syllabusTopics: 'MAT/SAT reasoning, Physical & Biological Sciences, Social & Languages',
        currentAffairsTheme: 'Class 8 AP, National & International Affairs',
      },
    ]),
  },
  'class-9': {
    id: 'class-9',
    board: 'AP SCERT · High School',
    subjects: [
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology',
      'Physical Science',
      'Biological Science',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Sanskrit',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Computer Science',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Real Numbers & Matter in Our Surroundings',
        syllabusTopics: 'Irrational numbers, laws of exponents, latent heat, states of matter',
        currentAffairsTheme: 'Nobel Prizes in Physics, Chemistry & Medicine',
      },
      {
        unitTitle: 'Polynomials & Atoms/Molecules',
        syllabusTopics: 'Remainder & Factor theorems, mole concept, Avogadro number, valency',
        currentAffairsTheme: 'CERN Particle Physics & Quantum Computing',
      },
      {
        unitTitle: 'Motion, Laws of Motion & Gravitation',
        syllabusTopics: 'Equations of motion, Newton’s 3 laws, momentum, Archimedes principle',
        currentAffairsTheme: 'ISRO Reusable Launch Vehicle & Satellite Navigation',
      },
      {
        unitTitle: 'Coordinate Geometry, Lines & Triangles',
        syllabusTopics: 'Cartesian plane, congruence criteria (SAS, ASA, SSS, RHS), inequalities',
        currentAffairsTheme: 'GIS Mapping & Disaster Resilience',
      },
      {
        unitTitle: 'Tissues, Diversity & Natural Resources',
        syllabusTopics: 'Meristematic/xylem/phloem, epithelial/nervous tissues, biogeochemical cycles',
        currentAffairsTheme: 'Western & Eastern Ghats Biodiversity Corridors',
      },
      {
        unitTitle: 'French Revolution, Nazism & Democracy',
        syllabusTopics: '1789 Declaration of Rights, Weimar Republic, Electoral Politics in India',
        currentAffairsTheme: 'G20, BRICS & Global Diplomatic Summits',
      },
      {
        unitTitle: 'Circles, Heron’s Formula & Surface Areas',
        syllabusTopics: 'Chord theorems, cyclic quadrilaterals, cone/sphere/hemisphere volumes',
        currentAffairsTheme: 'Architectural Marvels & Modern Infrastructure',
      },
      {
        unitTitle: 'Work, Energy, Power & Structure of Atom',
        syllabusTopics: 'Kinetic/potential energy, conservation, Bohr model, isotopes & isobars',
        currentAffairsTheme: 'Nuclear Fusion & Clean Energy Breakthroughs',
      },
      {
        unitTitle: 'Drainage, Climate & Food Security in India',
        syllabusTopics: 'Himalayan vs Peninsular rivers, monsoon mechanism, buffer stock & PDS',
        currentAffairsTheme: 'El Niño, Monsoon Variability & AP Irrigation',
      },
      {
        unitTitle: 'Class 9 SSC Foundation & Current Affairs',
        syllabusTopics: 'Full Class 9 AP SCERT problem solving across all subjects',
        currentAffairsTheme: 'National Economic, Defence & Science Roundup',
      },
    ]),
  },
  'class-10': {
    id: 'class-10',
    board: 'AP SCERT · SSC Public Exam',
    subjects: [
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology',
      'Physical Science',
      'Biological Science',
      'Social Studies',
      'Hindi',
      'Telugu',
      'English',
      'Sanskrit',
      'Urdu',
      'Tamil / Kannada / Odia',
      'Computer Science',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Real Numbers, Sets & Chemical Equations',
        syllabusTopics: 'Euclid’s lemma, Fundamental Theorem of Arithmetic, balancing reactions',
        currentAffairsTheme: 'India’s Constitutional Bodies & NITI Aayog',
      },
      {
        unitTitle: 'Polynomials, Quadratic Equations & Acids/Bases',
        syllabusTopics: 'Roots & discriminant, pH scale, chlor-alkali process, Plaster of Paris',
        currentAffairsTheme: 'Industrial Safety & Chemical Sustainability',
      },
      {
        unitTitle: 'Progressions (AP/GP) & Nutrition/Respiration',
        syllabusTopics: 'nth term & sum of AP/GP, photosynthesis equation, ATP & cellular respiration',
        currentAffairsTheme: 'National Health Mission & Lifestyle Disease Control',
      },
      {
        unitTitle: 'Similar Triangles, Tangents & Refraction of Light',
        syllabusTopics: 'Thales BPT theorem, secant/tangent, Snell’s law, lens maker formula',
        currentAffairsTheme: 'James Webb Space Telescope & Optical Astronomy',
      },
      {
        unitTitle: 'Trigonometry & Human Eye / Electromagnetism',
        syllabusTopics: 'sin/cos/tan identities, heights & distances, Ohm’s law, Faraday’s law',
        currentAffairsTheme: 'Smart Grids, Bullet Trains & Maglev Tech',
      },
      {
        unitTitle: 'Carbon Compounds & Metallurgy',
        syllabusTopics: 'IUPAC nomenclature, homologous series, esterification, thermite reaction',
        currentAffairsTheme: 'Green Steel & Carbon Capture Policy',
      },
      {
        unitTitle: 'Coordinate Geometry, Mensuration & Statistics',
        syllabusTopics: 'Distance/section formula, combined solids, mean/median/mode, probability',
        currentAffairsTheme: 'Census, Data Science & Economic Surveys',
      },
      {
        unitTitle: 'Control, Heredity & Our Environment',
        syllabusTopics: 'Synapse & hormones, Mendel’s laws, DNA, 10% energy law & ozone',
        currentAffairsTheme: 'Montreal Protocol & Biodiversity COP',
      },
      {
        unitTitle: 'National Movement, Constitution & Post-1947 India',
        syllabusTopics: 'Gandhian era, Quit India, Reorganization of States (Andhra State 1953/1956), Cold War',
        currentAffairsTheme: 'AP Industrial Corridors, Ports & Global Diplomacy',
      },
      {
        unitTitle: 'AP SSC Public Exam Grand Model Bits',
        syllabusTopics: 'High-yield 10th SSC, Polycet & IIIT RGUKT entrance mastery bits',
        currentAffairsTheme: 'Class 10 AP, National & International Affairs',
      },
    ]),
  },
  intermediate: {
    id: 'intermediate',
    board: 'AP BIEAP · Inter 1st & 2nd Year',
    subjects: [
      'Mathematics (MPC)',
      'Physics',
      'Chemistry',
      'Biology (Botany & Zoology)',
      'Botany & Zoology (BiPC)',
      'Commerce & Economics (CEC/MEC)',
      'Social Studies (History & Civics)',
      'Hindi',
      'English',
      'Telugu',
      'Sanskrit',
      'Urdu',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Functions, Matrices & Units/Vectors',
        syllabusTopics: 'Domain/range, determinants, Cramer’s rule, dimensional analysis, dot/cross product',
        currentAffairsTheme: 'AP EAPCET / JEE / NEET Policy & Higher Ed Reforms',
      },
      {
        unitTitle: 'Trigonometric Equations, Atomic Structure & Cell Biology',
        syllabusTopics: 'Quantum numbers, de Broglie, Heisenberg, cell cycle, mitosis & meiosis',
        currentAffairsTheme: 'India’s Quantum Mission & Deep-Tech Startups',
      },
      {
        unitTitle: 'Calculus: Limits, Continuity & Differentiation',
        syllabusTopics: 'Standard limits, chain rule, maxima/minima, kinematics & projectile motion',
        currentAffairsTheme: 'AI Infrastructure & Semiconductor Fab Projects',
      },
      {
        unitTitle: 'Chemical Bonding, Thermodynamics & Plant Physiology',
        syllabusTopics: 'VSEPR, hybridization, Gibbs free energy, C3/C4 photosynthesis pathways',
        currentAffairsTheme: 'Green Ammonia, Solar Hydrogen & Biofuels',
      },
      {
        unitTitle: 'Coordinate Geometry: Conics & Rotational Motion',
        syllabusTopics: 'Circles, parabola, ellipse, hyperbola, moment of inertia & torque',
        currentAffairsTheme: 'ISRO Chandrayaan-4 / Orbital Mechanics',
      },
      {
        unitTitle: 'Integration, Differential Equations & Electrostatics',
        syllabusTopics: 'Definite integrals, Gauss’s law, capacitors, Kirchhoff’s laws',
        currentAffairsTheme: 'Grid-Scale Battery Storage & Power Reforms',
      },
      {
        unitTitle: 'Organic Chemistry Mechanisms & Genetics',
        syllabusTopics: 'SN1/SN2, aldehydes/ketones, biomolecules, Mendelian & molecular inheritance',
        currentAffairsTheme: 'Genome India Project & Pharma Innovation (Vizag/Hyderabad)',
      },
      {
        unitTitle: 'Vectors, 3D Geometry, Probability & Modern Physics',
        syllabusTopics: 'Bayes theorem, photoelectric effect, semiconductors, p-n junction, logic gates',
        currentAffairsTheme: 'India Semiconductor Mission & 5G Telecom',
      },
      {
        unitTitle: 'Macroeconomics, Indian Economy & Business Law',
        syllabusTopics: 'National income (GDP/GNP), RBI monetary policy, balance sheets, partnership accounts',
        currentAffairsTheme: 'RBI Monetary Policy, GST & Union/AP Economic Survey',
      },
      {
        unitTitle: 'EAPCET / JEE / NEET / CA-Foundation Grand Drills',
        syllabusTopics: 'Integrated Intermediate 1st & 2nd Year multi-concept competitive bits',
        currentAffairsTheme: 'National & International Current Affairs for Youth',
      },
    ]),
  },
  degree: {
    id: 'degree',
    board: 'AP APSCHE · UG Degree (B.Sc / B.Com / B.A / B.Tech)',
    subjects: [
      'Mathematics',
      'Physics',
      'Chemistry',
      'Biology & Life Sciences',
      'Social Studies (History/Polity/Econ)',
      'B.Com Accounting & Finance',
      'B.Tech / BCA Computing',
      'Hindi',
      'English',
      'Telugu',
      'Sanskrit',
      'Urdu',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'Linear Algebra, Calculus & Programming Foundations',
        syllabusTopics: 'Eigenvalues, Taylor series, C/Python data types, time complexity (Big-O)',
        currentAffairsTheme: 'IndiaAI Mission & Digital Public Infrastructure (DPI)',
      },
      {
        unitTitle: 'Data Structures, DBMS & Corporate Accounting',
        syllabusTopics: 'Trees, graphs, SQL normalization (1NF–BCNF), share capital & debentures',
        currentAffairsTheme: 'UPI Global Expansion, ONDC & Fintech Regulation',
      },
      {
        unitTitle: 'Modern Indian History & Constitutional Framework',
        syllabusTopics: '1858–1947 constitutional acts, Preamble, DPSPs, Centre–State relations',
        currentAffairsTheme: 'One Nation One Election, Parliamentary Bills & Judiciary',
      },
      {
        unitTitle: 'Quantum Mechanics, Spectroscopy & Molecular Biology',
        syllabusTopics: 'Schrödinger equation, UV/IR/NMR spectroscopy, recombinant DNA & PCR',
        currentAffairsTheme: 'CRISPR Therapeutics & Next-Gen Biotech',
      },
      {
        unitTitle: 'Micro/Macro Economics & Cost/Management Accounting',
        syllabusTopics: 'IS-LM curves, inflation targeting, marginal costing, ratio analysis',
        currentAffairsTheme: 'India’s $5T Economy Path, RBI & IMF Projections',
      },
      {
        unitTitle: 'Operating Systems, Networks & Machine Learning Intro',
        syllabusTopics: 'Process scheduling, deadlocks, TCP/IP layers, regression & classification',
        currentAffairsTheme: 'Cybersecurity Laws (DPDP Act) & Sovereign Cloud',
      },
      {
        unitTitle: 'Environmental Studies, Ecology & Sustainable Dev',
        syllabusTopics: 'EIA, Kyoto/Paris accords, biodiversity hotspots, ESG frameworks',
        currentAffairsTheme: 'India’s Panchamrit Targets & Carbon Credit Trading',
      },
      {
        unitTitle: 'Andhra Pradesh History, Economy & APPSC Foundation',
        syllabusTopics: 'Satavahanas, Vijayanagara, Andhra Movement, AP Reorganisation Act 2014',
        currentAffairsTheme: 'AP Industrial Policy, Visakhapatnam–Chennai Corridor & Ports',
      },
      {
        unitTitle: 'Quantitative Aptitude, Data Interpretation & Logic',
        syllabusTopics: 'Permutations, probability, syllogisms, critical reasoning, academic writing',
        currentAffairsTheme: 'Global Trade Shifts, WTO & Geopolitical Alignments',
      },
      {
        unitTitle: 'UG Semester + PG / APPSC Group-2 Foundation',
        syllabusTopics: 'High-difficulty interdisciplinary degree-level synthesis bits',
        currentAffairsTheme: 'Comprehensive National, AP & Global Current Affairs',
      },
    ]),
  },
  ncert: {
    id: 'ncert',
    board: 'NCERT / CBSE · Classes 6–12',
    subjects: [
      'Mathematics (6–12)',
      'Physics (6–12)',
      'Chemistry (6–12)',
      'Biology (6–12)',
      'Social Science (History/Geo/Polity/Econ)',
      'Hindi',
      'English',
      'Sanskrit',
      'Urdu',
      'Current Affairs',
    ],
    bands: buildBands([
      {
        unitTitle: 'NCERT Middle School Science & Number Systems (6–7)',
        syllabusTopics: 'Nutrients, heat, acids & bases, integers, fractions, triangles',
        currentAffairsTheme: 'National Science & NEP 2020 Milestones',
      },
      {
        unitTitle: 'NCERT Class 8 Science & Linear Algebra',
        syllabusTopics: 'Microorganisms, force & pressure, cell structure, algebraic identities',
        currentAffairsTheme: 'Biotech & Renewable Energy in India',
      },
      {
        unitTitle: 'NCERT Class 9 Matter, Motion & Polynomials',
        syllabusTopics: 'Mole concept, Newton’s laws, gravitation, congruent triangles',
        currentAffairsTheme: 'ISRO Space Launch & Physics Nobel Laureates',
      },
      {
        unitTitle: 'NCERT Class 10 Chemical Reactions, Life Processes & Optics',
        syllabusTopics: 'Balancing equations, pH, ATP respiration, refraction, trigonometry',
        currentAffairsTheme: 'Clean Energy & Biodiversity Conservation',
      },
      {
        unitTitle: 'NCERT History, Geography & Democratic Politics (6–10)',
        syllabusTopics: 'Harappa, Mauryas, Freedom Struggle, Indian Drainage, Federalism',
        currentAffairsTheme: 'Constitutional Bench Rulings & World Heritage Sites',
      },
      {
        unitTitle: 'NCERT Class 11 Mechanics, Atomic Structure & Cell Cycle',
        syllabusTopics: 'Kinematics, rotation, quantum numbers, mitosis/meiosis, plant kingdom',
        currentAffairsTheme: 'Quantum Mission & Genome Sequencing',
      },
      {
        unitTitle: 'NCERT Class 11 Thermodynamics, Equilibrium & Physiology',
        syllabusTopics: 'First/second law, Kp/Kc, C3/C4 cycle, nephron & cardiac cycle',
        currentAffairsTheme: 'Climate Science & Public Health Advances',
      },
      {
        unitTitle: 'NCERT Class 12 Electrostatics, Solutions & Genetics',
        syllabusTopics: 'Gauss law, Raoult law, Mendelian crosses, DNA replication & Lac operon',
        currentAffairsTheme: 'Semiconductor Policy & Gene Editing',
      },
      {
        unitTitle: 'NCERT Class 12 Optics, Organic Mechanisms & Ecology',
        syllabusTopics: 'Wave optics, SN1/SN2, aldehydes, recombinant DNA, ecological pyramids',
        currentAffairsTheme: 'COP Climate Treaties & Ramsar Wetlands',
      },
      {
        unitTitle: 'NCERT Full Exemplar & Competitive Foundation Bits',
        syllabusTopics: 'Assertion-Reason, NCERT Exemplar multi-concept drills',
        currentAffairsTheme: 'Annual NCERT Science, Polity & Global Roundup',
      },
    ]),
  },
  neet: {
    id: 'neet',
    board: 'NEET UG · Medical Entrance (NTA)',
    subjects: [
      'Biology (Botany + Zoology)',
      'Botany (NCERT 11 & 12)',
      'Zoology (NCERT 11 & 12)',
      'Physics',
      'Chemistry',
      'Physical & Inorganic Chemistry',
      'Organic Chemistry',
      'Current Affairs (Medical/Biotech)',
    ],
    bands: buildBands([
      {
        unitTitle: 'Living World, Biological Classification & Units/Mole Concept',
        syllabusTopics: 'Five kingdoms, taxonomy, dimensional analysis, stoichiometry, molarity',
        currentAffairsTheme: 'Newly Discovered Species & ICMR Updates',
      },
      {
        unitTitle: 'Plant & Animal Kingdoms, Kinematics & Atomic Structure',
        syllabusTopics: 'Bryophytes to angiosperms, chordata phyla, projectiles, Bohr model',
        currentAffairsTheme: 'Biomedical Imaging & Radiation Physics',
      },
      {
        unitTitle: 'Cell Biology, Biomolecules & Chemical Bonding',
        syllabusTopics: 'Organelles, enzymes, mitosis/meiosis, VSEPR, hybridization, MOT',
        currentAffairsTheme: 'AlphaFold Protein Folding & Structural Biology',
      },
      {
        unitTitle: 'Plant Physiology & Thermodynamics / Equilibrium',
        syllabusTopics: 'Light/Calvin cycle, C4 Kranz anatomy, glycolysis/Krebs, Gibbs energy, pH',
        currentAffairsTheme: 'Climate-Resilient Crops & Bio-Energy',
      },
      {
        unitTitle: 'Human Physiology I: Breathing, Circulation & Excretion',
        syllabusTopics: 'Bohr effect, ECG, cardiac cycle, counter-current mechanism in nephron',
        currentAffairsTheme: 'Artificial Organs & Cardiovascular Health',
      },
      {
        unitTitle: 'Human Physiology II: Neural, Endocrine & Electrostatics',
        syllabusTopics: 'Action potential, synapse, pituitary/thyroid hormones, Gauss law, capacitors',
        currentAffairsTheme: 'Neurotechnology & Endocrine Research',
      },
      {
        unitTitle: 'Human Reproduction, Genetics & Current/Magnetism',
        syllabusTopics: 'Gametogenesis, menstrual cycle, linkage, pedigree analysis, Kirchhoff & Biot-Savart',
        currentAffairsTheme: 'IVF Advances & Rare Genetic Disorder Therapies',
      },
      {
        unitTitle: 'Molecular Inheritance, Biotech & Ray/Wave Optics',
        syllabusTopics: 'Replication, transcription, Lac operon, PCR, pBR322, lens & YDSE interference',
        currentAffairsTheme: 'CRISPR Gene Therapy & mRNA Vaccine Platforms',
      },
      {
        unitTitle: 'Organic Mechanisms, d/f-Block & Modern Physics',
        syllabusTopics: 'SN1/SN2, Aldol/Cannizzaro, CFT, photoelectric effect, radioactivity, logic gates',
        currentAffairsTheme: 'Pharma API Innovation & Radioisotope Medicine',
      },
      {
        unitTitle: 'NEET 720-Pattern Grand Mock & Assertion-Reason Bits',
        syllabusTopics: 'Statement I & II, match-the-following, NCERT line-by-line high-yield traps',
        currentAffairsTheme: 'Nobel Prizes in Physiology/Medicine, Chemistry & Physics',
      },
    ]),
  },
  upsc: {
    id: 'upsc',
    board: 'UPSC CSE · Prelims & Mains',
    subjects: [
      'Indian Polity & Governance',
      'History & Art-Culture',
      'Indian & World Geography',
      'Indian Economy',
      'Environment & Ecology',
      'Science & Technology',
      'CSAT Aptitude',
      'Current Affairs (Prelims/Mains)',
    ],
    bands: buildBands([
      {
        unitTitle: 'Constitutional Foundations & Historical Evolution',
        syllabusTopics: 'Regulating Act 1773 to 1947, Preamble, Basic Structure, Fundamental Rights (Art 12–35)',
        currentAffairsTheme: 'Supreme Court Constitutional Bench Rulings & Art 21/142',
      },
      {
        unitTitle: 'Parliament, Federalism & Constitutional Bodies',
        syllabusTopics: 'Money vs Financial Bills, GST Council, Finance Commission, ECI, CAG',
        currentAffairsTheme: '16th Finance Commission Terms of Reference & Cooperative Federalism',
      },
      {
        unitTitle: 'Ancient, Medieval History & Indian Art/Architecture',
        syllabusTopics: 'IVC, Mauryan/Gupta art, Chola/Vijayanagara temples, Bhakti/Sufi & Mughal painting',
        currentAffairsTheme: 'UNESCO World Heritage Nominations & Cultural Diplomacy',
      },
      {
        unitTitle: 'Modern Freedom Struggle (1857–1947)',
        syllabusTopics: 'Moderate/Extremist split, Swadeshi, Non-Cooperation, Civil Disobedience, INA',
        currentAffairsTheme: 'Centenaries of Historical Movements & Tribal Uprisings',
      },
      {
        unitTitle: 'Geomorphology, Climatology & Indian Geography',
        syllabusTopics: 'Plate tectonics, jet streams, IOD/ENSO, Himalayan/Peninsular drainage, soils',
        currentAffairsTheme: 'Glacial Lake Outburst Floods, El Niño & Critical Mineral Mapping',
      },
      {
        unitTitle: 'Monetary Policy, Banking, Fiscal Deficit & External Sector',
        syllabusTopics: 'MPC inflation target, FRBM Act, BoP, CAD, FDI vs FPI, WTO Amber/Green Box',
        currentAffairsTheme: 'Union Budget, Economic Survey & Digital Rupee (CBDC)',
      },
      {
        unitTitle: 'Biodiversity, Protected Areas & Climate Treaties',
        syllabusTopics: 'WPA 1972 schedules, Biosphere Reserves, UNFCCC COP, CBD Kunming-Montreal',
        currentAffairsTheme: 'Loss and Damage Fund, International Big Cat Alliance & Ramsar Updates',
      },
      {
        unitTitle: 'Space, Defence, Biotech & Emerging Tech',
        syllabusTopics: 'GSLV/SSLV, NavIC, CRISPR-Cas9, Quantum Key Distribution, AI Governance',
        currentAffairsTheme: 'ISRO Deep Space Missions, DRDO Hypersonics & Semiconductor Policy',
      },
      {
        unitTitle: 'International Relations, Bodies & CSAT Analytical Drills',
        syllabusTopics: 'UNSC reforms, QUAD, BRICS+, I2U2, reading comprehension & data sufficiency',
        currentAffairsTheme: 'India’s Bilateral Corridors (IMEC), Global South & Arctic Policy',
      },
      {
        unitTitle: 'UPSC CSE Full-Length Multi-Statement Simulator',
        syllabusTopics: 'Assertion-Reason, "How many pairs are correctly matched", and Mains-linked Prelims bits',
        currentAffairsTheme: '12-Month High-Yield UPSC Prelims Current Affairs Roundup',
      },
    ]),
  },
};

export interface LevelTopicInfo {
  tier: CurriculumTierSpec;
  band: LevelBandBlueprint;
  level: number;
}

export function getLevelTopicInfo(tierId: CurriculumTierId, level: number): LevelTopicInfo {
  const tier = AP_CURRICULUM_TIERS[tierId];
  const clamped = Math.max(1, Math.min(100, Math.round(level)));
  const bandIdx = Math.min(9, Math.floor((clamped - 1) / 10));
  return {
    tier,
    band: tier.bands[bandIdx],
    level: clamped,
  };
}

interface CuratedQuestionRecord extends QuizBit {
  tiers: CurriculumTierId[];
  difficulty: BitDifficulty;
}

const CURATED_BANK: CuratedQuestionRecord[] = [
  // ================= CLASS 1–3 FOUNDATIONAL & CA =================
  {
    tiers: ['class-1', 'class-2'],
    difficulty: 'easy',
    topic: 'Mathematics · Numbers',
    question: 'Which number comes right after 19?',
    options: ['18', '20', '21', '10'],
    correctIndex: 1,
    explanation: 'When counting forward by 1 from 19, the next number is 20 (two tens).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-1', 'class-2'],
    difficulty: 'easy',
    topic: 'Current Affairs · Andhra Pradesh GK',
    question: 'Which state bird represents Andhra Pradesh?',
    options: ['Peacock', 'Rose-ringed Parakeet (Rama Chiluka)', 'Hornbill', 'Flamingo'],
    correctIndex: 1,
    explanation: 'The Rose-ringed Parakeet (locally called Rama Chiluka) is the official state bird of Andhra Pradesh.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-1', 'class-2'],
    difficulty: 'practice',
    topic: 'My World (EVS) · Plants',
    question: 'Which part of a plant grows under the soil and absorbs water?',
    options: ['Leaf', 'Flower', 'Root', 'Fruit'],
    correctIndex: 2,
    explanation: 'Roots anchor the plant in the soil and absorb water and minerals.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-1', 'class-2'],
    difficulty: 'practice',
    topic: 'Current Affairs · Space for Kids',
    question: 'What is the name of India’s space agency that launches rockets from Sriharikota in Andhra Pradesh?',
    options: ['NASA', 'ISRO', 'WHO', 'UNESCO'],
    correctIndex: 1,
    explanation: 'ISRO (Indian Space Research Organisation) launches rockets from Satish Dhawan Space Centre in Sriharikota, Tirupati district, AP.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-1', 'class-2'],
    difficulty: 'hard',
    topic: 'Mathematics · Place Value',
    question: 'Raju has 4 bundles of 10 sticks and 7 loose sticks. How many sticks does he have in total?',
    options: ['74', '47', '11', '40'],
    correctIndex: 1,
    explanation: '4 tens = 40, plus 7 ones = 47 sticks in total.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-1', 'class-2', 'class-3'],
    difficulty: 'hard',
    topic: 'Current Affairs · National Symbols',
    question: 'Which flower is the official state flower of Andhra Pradesh?',
    options: ['Lotus', 'Jasmine (Malle)', 'Sunflower', 'Marigold'],
    correctIndex: 1,
    explanation: 'Jasmine (Malle) is the state flower of Andhra Pradesh, while Neem is the state tree.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-2', 'class-3'],
    difficulty: 'easy',
    topic: 'EVS · Water & Rivers',
    question: 'Which two major rivers flow through Andhra Pradesh into the Bay of Bengal?',
    options: ['Ganga and Yamuna', 'Godavari and Krishna', 'Narmada and Tapi', 'Kaveri and Vaigai'],
    correctIndex: 1,
    explanation: 'The Godavari and Krishna rivers are the two largest perennial rivers flowing eastward across Andhra Pradesh.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-3', 'class-4'],
    difficulty: 'practice',
    topic: 'Current Affairs · AP Geography',
    question: 'Satish Dhawan Space Centre (SHAR), famous for launching Chandrayaan and Aditya-L1, is located in which state?',
    options: ['Tamil Nadu', 'Andhra Pradesh', 'Karnataka', 'Odisha'],
    correctIndex: 1,
    explanation: 'Sriharikota island in Andhra Pradesh hosts India’s primary orbital launch port.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-3', 'class-4'],
    difficulty: 'easy',
    topic: 'Mathematics · Fractions',
    question: 'If a circular roti is cut into 4 equal pieces and you eat 1 piece, what fraction did you eat?',
    options: ['1/2', '1/3', '1/4', '3/4'],
    correctIndex: 2,
    explanation: '1 part out of 4 equal parts is written as the fraction 1/4 (one-quarter).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-3', 'class-4'],
    difficulty: 'hard',
    topic: 'Mathematics · Arithmetic',
    question: 'A school library has 245 Telugu books and 378 English books. How many books are there altogether?',
    options: ['513', '623', '613', '523'],
    correctIndex: 1,
    explanation: '245 + 378 = 623 books (5+8=13 write 3 carry 1; 4+7+1=12 write 2 carry 1; 2+3+1=6).',
    isCurrentAffairs: false,
  },

  // ================= CLASS 4–5 PRIMARY UPPER =================
  {
    tiers: ['class-4', 'class-5'],
    difficulty: 'easy',
    topic: 'EVS · Nutrition',
    question: 'Deficiency of Vitamin C causes which disease?',
    options: ['Rickets', 'Scurvy', 'Goitre', 'Night blindness'],
    correctIndex: 1,
    explanation: 'Vitamin C (found in amla, lemon, oranges) prevents scurvy, which causes bleeding gums.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-4', 'class-5'],
    difficulty: 'practice',
    topic: 'Current Affairs · Indian Standard Time',
    question: 'Indian Standard Time (IST) is calculated along 82°30′ E longitude, which passes near which coastal town of Andhra Pradesh?',
    options: ['Tirupati', 'Kakinada', 'Anantapur', 'Kurnool'],
    correctIndex: 1,
    explanation: 'The 82.5° E IST meridian passes right next to Kakinada in Andhra Pradesh (as well as Mirzapur in UP).',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-4', 'class-5'],
    difficulty: 'hard',
    topic: 'Mathematics · Mensuration',
    question: 'What is the perimeter of a rectangular playground that is 45 m long and 25 m wide?',
    options: ['70 m', '140 m', '1125 m', '90 m'],
    correctIndex: 1,
    explanation: 'Perimeter of a rectangle = 2 × (length + breadth) = 2 × (45 + 25) = 2 × 70 = 140 m.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-5', 'class-6'],
    difficulty: 'practice',
    topic: 'EVS · Simple Machines',
    question: 'A pair of scissors and a seesaw are examples of which simple machine?',
    options: ['Pulley', 'Inclined plane', 'First-class lever', 'Wheel and axle'],
    correctIndex: 2,
    explanation: 'In a first-class lever, the fulcrum sits between the effort and the load—just like scissors or a seesaw.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-5', 'class-6'],
    difficulty: 'hard',
    topic: 'Current Affairs · Renewable Energy in AP',
    question: 'Which district of Andhra Pradesh hosts one of India’s largest ultra-mega solar parks?',
    options: ['Kurnool', 'Srikakulam', 'West Godavari', 'Chittoor'],
    correctIndex: 0,
    explanation: 'The Kurnool Ultra Mega Solar Park in Andhra Pradesh is one of India’s flagship renewable solar generation hubs.',
    isCurrentAffairs: true,
  },

  // ================= CLASS 6–7 UPPER PRIMARY =================
  {
    tiers: ['class-6', 'class-7'],
    difficulty: 'easy',
    topic: 'Social Studies · Geography',
    question: 'Which imaginary line divides the Earth into the Northern and Southern Hemispheres?',
    options: ['Prime Meridian', 'Tropic of Cancer', 'Equator (0° Latitude)', 'Tropic of Capricorn'],
    correctIndex: 2,
    explanation: 'The Equator at 0° latitude divides the Earth into equal Northern and Southern Hemispheres.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7'],
    difficulty: 'practice',
    topic: 'General Science · Acids & Bases',
    question: 'What colour does blue litmus paper turn when dipped in lemon juice?',
    options: ['Stays blue', 'Turns red', 'Turns green', 'Turns black'],
    correctIndex: 1,
    explanation: 'Lemon juice contains citric acid, and acids turn blue litmus paper red.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7'],
    difficulty: 'hard',
    topic: 'Mathematics · Algebra & Equations',
    question: 'If 3x − 7 = 20, what is the value of x + 5?',
    options: ['9', '14', '12', '8'],
    correctIndex: 1,
    explanation: '3x = 27, so x = 9. Therefore, x + 5 = 9 + 5 = 14.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7'],
    difficulty: 'practice',
    topic: 'Current Affairs · Biodiversity',
    question: 'Pulicat Lake, India’s second largest brackish water lagoon famous for the Flamingo Festival, lies mainly in which district of AP?',
    options: ['Tirupati (Nellore border)', 'Prakasam', 'Kadapa', 'Nandyal'],
    correctIndex: 0,
    explanation: 'Pulicat Lake lies in Tirupati district of Andhra Pradesh (extending slightly into Tamil Nadu) and hosts thousands of migratory flamingos.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-7', 'class-8'],
    difficulty: 'hard',
    topic: 'Social Studies · Andhra History',
    question: 'During the Vijayanagara Empire, which ruler authored the Telugu classic "Amuktamalyada"?',
    options: ['Harihara I', 'Sri Krishnadevaraya', 'Rama Raya', 'Deva Raya II'],
    correctIndex: 1,
    explanation: 'Emperor Sri Krishnadevaraya composed the celebrated Telugu kavya "Amuktamalyada" and patronized the Ashtadiggajas.',
    isCurrentAffairs: false,
  },

  // ================= CLASS 8–10 HIGH SCHOOL / SSC =================
  {
    tiers: ['class-8', 'class-9'],
    difficulty: 'easy',
    topic: 'Biological Science · Cell Biology',
    question: 'Which cell organelle is known as the "powerhouse of the cell" because it produces ATP?',
    options: ['Golgi body', 'Mitochondria', 'Lysosome', 'Ribosome'],
    correctIndex: 1,
    explanation: 'Mitochondria carry out aerobic respiration to generate ATP, the energy currency of the cell.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9'],
    difficulty: 'practice',
    topic: 'Physical Science · Laws of Motion',
    question: 'A body of mass 5 kg is accelerated at 4 m/s². What is the net force acting on it?',
    options: ['1.25 N', '9 N', '20 N', '40 N'],
    correctIndex: 2,
    explanation: 'By Newton’s Second Law, F = m × a = 5 kg × 4 m/s² = 20 N.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'class-10'],
    difficulty: 'practice',
    topic: 'Current Affairs · Space & Defence',
    question: 'Which ISRO mission became the first spacecraft to successfully soft-land near the lunar South Pole?',
    options: ['Chandrayaan-1', 'Mangalyaan', 'Chandrayaan-3', 'Astrosat'],
    correctIndex: 2,
    explanation: 'Chandrayaan-3 Vikram lander achieved a historic soft landing at Shiv Shakti Point near the lunar South Pole in August 2023.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['class-9', 'class-10'],
    difficulty: 'hard',
    topic: 'Mathematics · AP SSC Coordinate Geometry',
    question: 'What is the distance between the points A(3, 4) and B(7, 1)?',
    options: ['4 units', '5 units', '7 units', '√7 units'],
    correctIndex: 1,
    explanation: 'Distance = √[(7−3)² + (1−4)²] = √[16 + 9] = √25 = 5 units.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10'],
    difficulty: 'easy',
    topic: 'Physical Science · Optics (SSC)',
    question: 'What is the SI unit of the power of a lens?',
    options: ['Watt', 'Dioptre (D)', 'Candela', 'Joule'],
    correctIndex: 1,
    explanation: 'Power of a lens P = 1 / f (in metres), measured in Dioptres (D).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10'],
    difficulty: 'practice',
    topic: 'Social Studies · AP Movement',
    question: 'Who fasted unto death in 1952 demanding a separate Andhra state for Telugu-speaking people?',
    options: ['Alluri Sitarama Raju', 'Potti Sriramulu', 'Tanguturi Prakasam', 'Kandukuri Veeresalingam'],
    correctIndex: 1,
    explanation: 'Potti Sriramulu’s 58-day fast led to the formation of Andhra State on 1 October 1953.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10'],
    difficulty: 'hard',
    topic: 'Physical Science · Carbon Compounds',
    question: 'Which functional group is present in ethanoic acid (CH₃COOH)?',
    options: ['Aldehyde (−CHO)', 'Ketone (>C=O)', 'Carboxylic acid (−COOH)', 'Alcohol (−OH)'],
    correctIndex: 2,
    explanation: 'Ethanoic acid (acetic acid) contains the −COOH carboxylic acid functional group.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'intermediate'],
    difficulty: 'hard',
    topic: 'Current Affairs · National Governance',
    question: 'Which Indian state hosts the Polavaram Multipurpose Irrigation Project across the Godavari River?',
    options: ['Telangana', 'Andhra Pradesh', 'Odisha', 'Maharashtra'],
    correctIndex: 1,
    explanation: 'Polavaram is a National Project located across the Godavari River in Eluru / East Godavari region of Andhra Pradesh.',
    isCurrentAffairs: true,
  },

  // ================= INTERMEDIATE (MPC / BiPC / CEC / MEC) =================
  {
    tiers: ['intermediate'],
    difficulty: 'easy',
    topic: 'Physics · BIEAP Mechanics',
    question: 'What is the dimensional formula for Force?',
    options: ['[M L T⁻¹]', '[M L T⁻²]', '[M L² T⁻²]', '[M L⁻¹ T⁻²]'],
    correctIndex: 1,
    explanation: 'Force = mass × acceleration = [M] × [L T⁻²] = [M L T⁻²].',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate'],
    difficulty: 'practice',
    topic: 'Mathematics · Calculus',
    question: 'What is the derivative d/dx of sin(3x) + e^(2x)?',
    options: ['3cos(3x) + 2e^(2x)', 'cos(3x) + e^(2x)', '−3cos(3x) + 2e^(2x)', '3cos(3x) + e^(2x)/2'],
    correctIndex: 0,
    explanation: 'Using the chain rule, d/dx[sin(3x)] = 3cos(3x) and d/dx[e^(2x)] = 2e^(2x).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate'],
    difficulty: 'practice',
    topic: 'Botany & Zoology · BiPC',
    question: 'In which phase of meiosis does crossing over (genetic recombination) occur?',
    options: ['Metaphase I', 'Pachytene of Prophase I', 'Anaphase II', 'Telophase I'],
    correctIndex: 1,
    explanation: 'Crossing over between non-sister chromatids takes place during the Pachytene substage of Prophase I.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate'],
    difficulty: 'hard',
    topic: 'Chemistry · Chemical Thermodynamics',
    question: 'For a chemical reaction to be spontaneous at constant temperature and pressure, which condition must hold?',
    options: ['ΔG > 0', 'ΔG = 0', 'ΔG < 0', 'ΔH > 0 always'],
    correctIndex: 2,
    explanation: 'A process at constant T and P is thermodynamically spontaneous only when Gibbs free energy change ΔG < 0.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree'],
    difficulty: 'practice',
    topic: 'Current Affairs · Science & Economy',
    question: 'India’s Unified Payments Interface (UPI) is operated by which umbrella organization for retail payments?',
    options: ['SEBI', 'NPCI (National Payments Corporation of India)', 'NABARD', 'TRAI'],
    correctIndex: 1,
    explanation: 'NPCI built and operates UPI, RuPay, and IMPS under the oversight of the Reserve Bank of India.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['intermediate'],
    difficulty: 'hard',
    topic: 'Commerce & Economics · CEC/MEC',
    question: 'Which ratio measures a firm’s short-term liquidity by excluding inventories from current assets?',
    options: ['Debt-to-Equity Ratio', 'Quick (Acid-Test) Ratio', 'Gross Profit Ratio', 'Interest Coverage Ratio'],
    correctIndex: 1,
    explanation: 'Quick Ratio = (Current Assets − Inventory) / Current Liabilities, testing immediate liquidity.',
    isCurrentAffairs: false,
  },

  // ================= DEGREE (UG B.Sc / B.Com / B.A / B.Tech) =================
  {
    tiers: ['degree'],
    difficulty: 'easy',
    topic: 'B.Tech / BCA · Data Structures',
    question: 'What is the average-case time complexity of searching for a key in a balanced Binary Search Tree (BST)?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctIndex: 1,
    explanation: 'A balanced BST halves the search space at each comparison, giving O(log n) lookup time.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['degree'],
    difficulty: 'practice',
    topic: 'B.Com · DBMS & Corporate Law',
    question: 'In relational database design, Third Normal Form (3NF) specifically eliminates which type of dependency?',
    options: ['Partial key dependency', 'Transitive dependency on non-prime attributes', 'Repeating groups', 'Foreign key constraints'],
    correctIndex: 1,
    explanation: '3NF requires 2NF plus no transitive dependency of non-key attributes on the primary key.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['degree'],
    difficulty: 'hard',
    topic: 'B.A / APPSC Foundation · Andhra History',
    question: 'Which Buddhist stupa in Andhra Pradesh is celebrated for its limestone reliefs of the Amaravati School of Art?',
    options: ['Sanchi Stupa', 'Amaravati Mahachaitya', 'Bharhut Stupa', 'Sarnath Stupa'],
    correctIndex: 1,
    explanation: 'Amaravati (Dharanikota) on the Krishna River was the cradle of the Satavahana-Ikshvaku Amaravati School of Art.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['degree'],
    difficulty: 'practice',
    topic: 'Current Affairs · Digital Public Infrastructure',
    question: 'India’s Digital Personal Data Protection (DPDP) Act focuses on regulating which aspect of technology?',
    options: [
      'Cryptocurrency mining taxation',
      'Consent-based processing and protection of digital personal data',
      'Spectrum auction pricing for 5G towers',
      'Tariffs on imported solar wafers',
    ],
    correctIndex: 1,
    explanation: 'The DPDP Act establishes rights for Data Principals and obligations for Data Fiduciaries regarding personal data.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['degree'],
    difficulty: 'hard',
    topic: 'B.Sc · Molecular Biology',
    question: 'Which thermostable DNA polymerase enzyme is routinely used in Polymerase Chain Reaction (PCR)?',
    options: ['RNA Polymerase II', 'Taq Polymerase (from Thermus aquaticus)', 'Reverse Transcriptase', 'DNA Ligase'],
    correctIndex: 1,
    explanation: 'Taq polymerase survives the 94–95 °C DNA denaturation cycles in PCR without losing activity.',
    isCurrentAffairs: false,
  },

  // ================= UPSC CSE (PRELIMS & MAINS STANDARD) =================
  {
    tiers: ['upsc'],
    difficulty: 'easy',
    topic: 'UPSC Polity · Constitutional Articles',
    question: 'Which Article of the Indian Constitution empowers the Supreme Court to issue writs for the enforcement of Fundamental Rights?',
    options: ['Article 21', 'Article 32', 'Article 136', 'Article 226'],
    correctIndex: 1,
    explanation: 'Article 32 guarantees the Right to Constitutional Remedies before the Supreme Court (Dr. B.R. Ambedkar called it the heart and soul of the Constitution); Article 226 covers High Courts.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['upsc'],
    difficulty: 'practice',
    topic: 'UPSC Economy · Monetary Policy',
    question: 'When the Reserve Bank of India (RBI) increases the Repo Rate to curb inflation, what is the immediate intended effect?',
    options: [
      'Commercial banks borrow more cheaply and expand credit',
      'Cost of borrowing rises, reducing liquidity and aggregate demand',
      'Statutory Liquidity Ratio (SLR) automatically drops to zero',
      'Government fiscal deficit immediately turns into surplus',
    ],
    correctIndex: 1,
    explanation: 'A higher Repo Rate makes RBI short-term funding costlier for banks, tightening money supply and moderating inflationary demand.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['upsc'],
    difficulty: 'practice',
    topic: 'UPSC Current Affairs · Climate & Treaties',
    question: 'The "Kunming-Montreal Global Biodiversity Framework" (30×30 target) aims primarily to:',
    options: [
      'Eliminate all coal power plants globally by 2027',
      'Protect and conserve at least 30% of Earth’s land and marine areas by 2030',
      'Create a single global carbon tax under the WTO',
      'Replace the Montreal Protocol on ozone-depleting substances',
    ],
    correctIndex: 1,
    explanation: 'Adopted at CBD COP15, Target 3 of the Kunming-Montreal Framework commits countries to conserve 30% of terrestrial, inland water, and marine ecosystems by 2030.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['upsc'],
    difficulty: 'hard',
    topic: 'UPSC Polity · Multi-Statement',
    question:
      'Consider the following statements regarding a Money Bill in India:\n1. It can be introduced in either House of Parliament.\n2. The Speaker of the Lok Sabha certifies whether a Bill is a Money Bill.\n3. The Rajya Sabha cannot amend or reject it, and must return it within 14 days.\nWhich of the statements given above are correct?',
    options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
    correctIndex: 1,
    explanation: 'Under Articles 109–110, a Money Bill can ONLY be introduced in the Lok Sabha (statement 1 is wrong). Statements 2 and 3 are correct.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['upsc'],
    difficulty: 'hard',
    topic: 'UPSC Environment & Current Affairs',
    question:
      'Consider the following pairs regarding Protected Areas in India:\n1. Papikonda National Park — Godavari Gorge (Andhra Pradesh)\n2. Coringa Wildlife Sanctuary — Mangrove Ecosystem\n3. Rollapadu Wildlife Sanctuary — Great Indian Bustard\nHow many of the above pairs are correctly matched?',
    options: ['Only one', 'Only two', 'All three', 'None'],
    correctIndex: 2,
    explanation: 'All three pairs are correctly matched and located in Andhra Pradesh: Papikonda along the Godavari, Coringa mangroves near Kakinada, and Rollapadu grassland sanctuary in Nandyal.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['upsc'],
    difficulty: 'hard',
    topic: 'UPSC Science & Tech · Current Affairs',
    question: 'In the context of India’s Aditya-L1 solar observatory, why was Lagrange Point 1 (L1) chosen for its halo orbit?',
    options: [
      'It is the point closest to Mars for deep-space relay',
      'It provides an uninterrupted view of the Sun without occultation or eclipses',
      'Earth’s magnetic field is strongest at L1, shielding instruments completely',
      'It sits inside Earth’s lower thermosphere for easy servicing',
    ],
    correctIndex: 1,
    explanation: 'L1 sits ~1.5 million km sunward from Earth where gravitational pulls balance orbital motion, giving continuous solar observation.',
    isCurrentAffairs: true,
  },
  {
    tiers: ['upsc'],
    difficulty: 'easy',
    topic: 'UPSC History · Freedom Struggle',
    question: 'During which session of the Indian National Congress was the "Purna Swaraj" (Complete Independence) resolution adopted in 1929?',
    options: ['Calcutta Session', 'Lahore Session', 'Karachi Session', 'Surat Session'],
    correctIndex: 1,
    explanation: 'At the Lahore Session (December 1929), presided over by Jawaharlal Nehru, Congress declared Purna Swaraj as its goal.',
    isCurrentAffairs: false,
  },

  // ================= AP LANGUAGE BOOKS (CLASS 1 TO DEGREE) =================
  {
    tiers: ['class-1', 'class-2', 'class-3'],
    difficulty: 'easy',
    topic: 'Telugu · Telugu Thota (తెలుగు తోట)',
    question: 'తెలుగు వర్ణమాలలో "అ" నుండి "అః" వరకు ఉన్న అక్షరాలను ఏమంటారు?',
    options: ['హల్లులు (Hallulu)', 'అచ్చులు (Achulu)', 'ఉభయాక్షరాలు', 'సంయుక్తాక్షరాలు'],
    correctIndex: 1,
    explanation: 'తెలుగు వర్ణమాలలో అ నుండి అః వరకు ఉన్న స్వరాలను అచ్చులు (Vowels) అంటారు.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-1', 'class-2', 'class-3', 'class-4'],
    difficulty: 'practice',
    topic: 'English · Blossoms Grammar',
    question: 'Choose the correct plural form of the noun "child":',
    options: ['Childs', 'Childes', 'Children', 'Childrens'],
    correctIndex: 2,
    explanation: '"Children" is the irregular plural form of "child".',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-1', 'class-2', 'class-3', 'class-4', 'class-5'],
    difficulty: 'easy',
    topic: 'Urdu · Urdu Zaban (اردو زبان)',
    question: 'اردو حروفِ تہجی میں لفظ "کتاب" کا جمع (Plural) کیا ہے؟',
    options: ['کتابیں / کتب', 'کتابات', 'کتابی', 'مکتب'],
    correctIndex: 0,
    explanation: 'اردو میں "کتاب" کی جمع "کتابیں" (اور عربی قاعدے سے "کتب") استعمال ہوتی ہے۔',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-1', 'class-2', 'class-3', 'class-4', 'class-5'],
    difficulty: 'practice',
    topic: 'Tamil / Kannada / Odia · Border Readers',
    question: 'Who authored the famous classical Tamil moral couplet collection "Thirukkural"?',
    options: ['Kamban', 'Thiruvalluvar', 'Avvaiyar', 'Subramania Bharati'],
    correctIndex: 1,
    explanation: 'Thiruvalluvar composed the Thirukkural, consisting of 1,330 couplets (kurals) on virtue, wealth, and love.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-4', 'class-5', 'class-6'],
    difficulty: 'practice',
    topic: 'Telugu · Vyakaranam',
    question: '"పుస్తకము" అనే పదం ఏ భాషాభాగానికి (Part of Speech) చెందుతుంది?',
    options: ['క్రియ (Verb)', 'సర్వనామం (Pronoun)', 'నామవాచకం (Noun)', 'విశేషణం (Adjective)'],
    correctIndex: 2,
    explanation: 'వస్తువు, వ్యక్తి లేదా ప్రదేశం పేరును తెలిపే పదాన్ని నామవాచకం అంటారు.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-5', 'class-6', 'class-7'],
    difficulty: 'easy',
    topic: 'Hindi · Sugam Hindi (सुगम हिन्दी)',
    question: 'हिन्दी वर्णमाला में स्वर (Vowels) किस वर्ग से शुरू होते हैं?',
    options: ['क, ख, ग', 'अ, आ, इ', 'य, र, ल', 'श, ष, स'],
    correctIndex: 1,
    explanation: 'हिन्दी वर्णमाला में अ, आ, इ, ई... स्वर कहलाते हैं और क से ज्ञ तक व्यंजन होते हैं।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7', 'class-8'],
    difficulty: 'practice',
    topic: 'Sanskrit · Samskruta Bharati (संस्कृतभारती)',
    question: '"विद्या + आलयः" इत्यस्य सन्धिपदं किम् भवति? (Savarna Dirgha Sandhi)',
    options: ['विद्यलयः', 'विद्यालयः', 'विद्यालायः', 'विद्येयलः'],
    correctIndex: 1,
    explanation: 'अकः सवर्णे दीर्घः सूत्रानुसार "आ + आ = आ" होकर "विद्यालयः" बनता है।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7', 'class-8', 'class-9', 'class-10'],
    difficulty: 'hard',
    topic: 'Telugu · Telugu Vachakam (సమాసాలు)',
    question: '"రామలక్ష్మణులు" అనే పదం ఏ సమాసానికి ఉదాహరణ?',
    options: ['ద్విగు సమాసం', 'ద్వంద్వ సమాసం', 'బహువ్రీహి సమాసం', 'తత్పురుష సమాసం'],
    correctIndex: 1,
    explanation: 'ఉభయ పదాల అర్థం ప్రధానంగా ఉండే "రాముడు మరియు లక్ష్మణుడు" ద్వంద్వ సమాసం అవుతుంది.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'class-10'],
    difficulty: 'practice',
    topic: 'Hindi · Vyakaran & Sahitya',
    question: '"गोदान" और "ईदगाह" जैसी प्रसिद्ध हिन्दी रचनाओं के लेखक कौन हैं?',
    options: ['सूर्यकांत त्रिपाठी निराला', 'मुंशी प्रेमचंद', 'जयशंकर प्रसाद', 'रामधारी सिंह दिनकर'],
    correctIndex: 1,
    explanation: 'मुंशी प्रेमचंद को हिन्दी साहित्य का उपन्यास सम्राट कहा जाता है; उन्होंने गोदान, गबन और ईदगाह लिखीं।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'class-10'],
    difficulty: 'hard',
    topic: 'Urdu · Nawa-e-Urdu (نوائے اردو)',
    question: 'اردو شاعری میں غزل کے پہلے شعر کو کیا کہا جاتا ہے جس کے دونوں مصرعے ہم قافیہ ہوں؟',
    options: ['مقطع (Maqta)', 'مطلع (Matla)', 'ردیف (Radif)', 'تخلص (Takhallus)'],
    correctIndex: 1,
    explanation: 'غزل کے پہلے شعر کو "مطلع" کہتے ہیں، جبکہ آخری شعر جس میں شاعر کا تخلص ہو اسے "مقطع" کہتے ہیں۔',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-9', 'class-10'],
    difficulty: 'hard',
    topic: 'English · SSC Grammar & Literature',
    question: 'Identify the correct passive voice for: "The students planted fifty saplings."',
    options: [
      'Fifty saplings are planted by the students.',
      'Fifty saplings were planted by the students.',
      'Fifty saplings had been planted by the students.',
      'Fifty saplings were planting by the students.',
    ],
    correctIndex: 1,
    explanation: 'Simple Past active ("planted") converts to "were + past participle (planted)" with plural subject "fifty saplings".',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree'],
    difficulty: 'practice',
    topic: 'Telugu · Sahitya Manjari & Sahiti Saurabham',
    question: 'తెలుగులో ఆదికవిగా ప్రసిద్ధి చెందిన "నన్నయ భట్టారకుడు" మహాభారతంలో ఏ పర్వాలను రచించారు?',
    options: [
      'ఆది, సభా పర్వాలు మరియు అరణ్యపర్వ శేషం కొంత భాగం',
      'విరాట, ఉద్యోగ పర్వాలు',
      'భీష్మ, ద్రోణ పర్వాలు',
      'కేవలం ఆదిపర్వం మాత్రమే',
    ],
    correctIndex: 0,
    explanation: 'నన్నయ ఆదిపర్వం, సభాపర్వం మరియు అరణ్యపర్వంలో కొంత భాగాన్ని రచించారు (మిగతాది తిక్కన, ఎర్రన పూర్తి చేశారు).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree'],
    difficulty: 'practice',
    topic: 'Sanskrit · Sahitya Saurabham & Parijatam',
    question: 'महाकवि कालिदास विरचितं महाकाव्यं "रघुवंशम्" कति सर्गेषु विभक्तम् अस्ति?',
    options: ['अष्टादश (18)', 'एकोनविंशतिः (19)', 'विंशतिः (20)', 'सप्तदश (17)'],
    correctIndex: 1,
    explanation: 'कालिदास का प्रसिद्ध महाकाव्य "रघुवंशम्" १९ (एकोनविंशतिः) सर्गों में निबद्ध है।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree'],
    difficulty: 'hard',
    topic: 'Hindi · BIEAP & Degree Sahitya',
    question: 'हिन्दी साहित्य में "कामायनी" महाकाव्य के रचयिता तथा छायावाद के प्रमुख स्तंभ कौन हैं?',
    options: ['मैथिलीशरण गुप्त', 'जयशंकर प्रसाद', 'हरिवंशराय बच्चन', 'अज्ञेय'],
    correctIndex: 1,
    explanation: 'जयशंकर प्रसाद ने "कामायनी" (15 सर्ग) की रचना की, जो छायावादी युग की सर्वश्रेष्ठ कृति मानी जाती है।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree'],
    difficulty: 'hard',
    topic: 'Urdu · BIEAP & Degree Urdu Adab',
    question: '"خداے سخن" کے لقب سے اردو شاعری میں کس عظیم شاعر کو یاد کیا جاتا ہے؟',
    options: ['مرزا غالب', 'میر تقی میر', 'علامہ اقبال', 'فیض احمد فیض'],
    correctIndex: 1,
    explanation: 'میر تقی میر کو ان کی سادہ، پُردرد اور پختہ غزل گوئی کی وجہ سے "خدائے سخن" کہا جاتا ہے۔',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree'],
    difficulty: 'easy',
    topic: 'English · General English & Phonetics',
    question: 'Which poetic device gives human qualities or actions to non-human objects or abstract ideas?',
    options: ['Simile', 'Metaphor', 'Personification', 'Alliteration'],
    correctIndex: 2,
    explanation: 'Personification attributes human traits to inanimate objects or ideas (e.g., "The wind whispered").',
    isCurrentAffairs: false,
  },

  // ================= NEET & NCERT FOUNDATION BITS =================
  {
    tiers: ['neet', 'ncert'],
    difficulty: 'easy',
    topic: 'NEET Botany · Plant Physiology',
    question: 'Which enzyme catalyzes the primary CO₂ fixation step in C₃ plants inside the stroma of chloroplasts?',
    options: ['PEP carboxylase', 'RuBisCO', 'Nitrogenase', 'ATP synthase'],
    correctIndex: 1,
    explanation: 'RuBisCO (Ribulose-1,5-bisphosphate carboxylase-oxygenase) fixes CO₂ with RuBP to form two molecules of 3-PGA.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['neet', 'ncert'],
    difficulty: 'practice',
    topic: 'NEET Zoology · Human Physiology',
    question: 'In a healthy human ECG, what does the QRS complex represent?',
    options: [
      'Depolarisation of the atria',
      'Repolarisation of the ventricles',
      'Depolarisation of the ventricles (initiating contraction)',
      'Closure of the semilunar valves only',
    ],
    correctIndex: 2,
    explanation: 'In an ECG, the P-wave represents atrial depolarisation, the QRS complex represents ventricular depolarisation, and the T-wave represents ventricular repolarisation.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['neet', 'ncert'],
    difficulty: 'hard',
    topic: 'NEET Biotechnology · Molecular Biology',
    question: 'In the cloning vector pBR322, insertion of foreign DNA at the BamHI restriction site inside the tetᴿ gene causes:',
    options: [
      'Loss of ampicillin resistance while keeping tetracycline resistance',
      'Insertional inactivation of tetracycline resistance (recombinants grow only on ampicillin)',
      'Loss of the origin of replication (ori)',
      'Immediate lysis of E. coli host cells',
    ],
    correctIndex: 1,
    explanation: 'Ligating foreign DNA at BamHI disrupts the tetᴿ gene; recombinants retain ampicillin resistance (ampᴿ) but become sensitive to tetracycline.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['neet', 'ncert'],
    difficulty: 'practice',
    topic: 'NEET Chemistry · Organic & Equilibrium',
    question: 'Which aldehyde undergoes the Cannizzaro reaction (disproportionation in concentrated NaOH) because it lacks an α-hydrogen?',
    options: ['Acetaldehyde (CH₃CHO)', 'Propanal (CH₃CH₂CHO)', 'Formaldehyde (HCHO)', 'Acetone (CH₃COCH₃)'],
    correctIndex: 2,
    explanation: 'Aldehydes without α-hydrogen atoms (like HCHO and benzaldehyde) undergo Cannizzaro disproportionation into an alcohol and carboxylic acid salt.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['neet', 'ncert'],
    difficulty: 'hard',
    topic: 'NEET Physics · Optics & Modern Physics',
    question: 'In Young’s double-slit experiment (YDSE), if the distance between the slits is halved and screen distance is doubled, the fringe width β becomes:',
    options: ['Unchanged', '2 times', '4 times', '1/4 times'],
    correctIndex: 2,
    explanation: 'Fringe width β = λD/d. With D′ = 2D and d′ = d/2, β′ = λ(2D)/(d/2) = 4(λD/d) = 4β.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['neet', 'ncert'],
    difficulty: 'easy',
    topic: 'Current Affairs · Biotech & Nobel Medicine',
    question: 'Which gene-editing system uses guide RNA and Cas9 endonuclease to make precise edits in DNA?',
    options: ['PCR-ELISA', 'CRISPR-Cas9', 'Southern Blotting', 'X-ray Crystallography'],
    correctIndex: 1,
    explanation: 'CRISPR-Cas9 (discovered by Jennifer Doudna and Emmanuelle Charpentier) acts as programmable molecular scissors for genome editing.',
    isCurrentAffairs: true,
  },

  // ================= PHYSICS (CLASS 6–10, NCERT, INTER, NEET, DEGREE) =================
  {
    tiers: ['class-6', 'class-7', 'class-8', 'ncert'],
    difficulty: 'easy',
    topic: 'Physics · Light & Shadows',
    question: 'An object that does not allow any light to pass through it and casts a sharp shadow is called:',
    options: ['Transparent', 'Translucent', 'Opaque', 'Luminous'],
    correctIndex: 2,
    explanation: 'Opaque materials (like wood or metal) block light completely, forming a dark shadow on a screen behind them.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-7', 'class-8', 'ncert'],
    difficulty: 'practice',
    topic: 'Physics · Heat & Temperature',
    question: 'Which mode of heat transfer does NOT require any material medium and brings heat from the Sun to Earth?',
    options: ['Conduction', 'Convection', 'Radiation', 'Evaporation'],
    correctIndex: 2,
    explanation: 'Radiation transfers thermal energy via electromagnetic waves through vacuum without needing a medium.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'ncert'],
    difficulty: 'practice',
    topic: 'Physics · Force, Pressure & Sound',
    question: 'What is the SI unit of pressure (Force per unit area)?',
    options: ['Newton (N)', 'Joule (J)', 'Pascal (Pa)', 'Watt (W)'],
    correctIndex: 2,
    explanation: 'Pressure P = Force / Area, measured in N/m², which is called Pascal (Pa).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-9', 'class-10', 'ncert'],
    difficulty: 'easy',
    topic: 'Physics · Work & Energy',
    question: 'What is the kinetic energy of a body of mass 2 kg moving with a velocity of 3 m/s?',
    options: ['6 J', '9 J', '12 J', '18 J'],
    correctIndex: 1,
    explanation: 'Kinetic Energy = ½ m v² = ½ × 2 × 3² = 9 Joules.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'ncert', 'intermediate', 'neet'],
    difficulty: 'practice',
    topic: 'Physics · Electricity & Ohm’s Law',
    question: 'Two resistors of 4 Ω and 4 Ω are connected in parallel. What is their equivalent resistance?',
    options: ['8 Ω', '4 Ω', '2 Ω', '1 Ω'],
    correctIndex: 2,
    explanation: 'In parallel, 1/R_eq = 1/4 + 1/4 = 2/4 = 1/2, so R_eq = 2 Ω.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'intermediate', 'neet', 'degree'],
    difficulty: 'hard',
    topic: 'Physics · Ray Optics & Snell’s Law',
    question: 'A person with myopia (near-sightedness) cannot clearly see distant objects. Which corrective lens is prescribed?',
    options: ['Convex lens', 'Concave lens', 'Cylindrical lens only', 'Bifocal plano glass'],
    correctIndex: 1,
    explanation: 'In myopia, distant rays focus in front of the retina; a diverging concave lens shifts the image back onto the retina.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'neet', 'degree', 'ncert'],
    difficulty: 'hard',
    topic: 'Physics · Modern Physics (Photoelectric)',
    question: 'According to Einstein’s photoelectric equation, maximum kinetic energy of emitted photoelectrons depends linearly on:',
    options: ['Intensity of light', 'Frequency of incident light above threshold', 'Surface area of metal plate', 'Distance from light source'],
    correctIndex: 1,
    explanation: 'K_max = hν − φ₀. Stopping potential and maximum kinetic energy increase linearly with incident frequency ν (> ν₀).',
    isCurrentAffairs: false,
  },

  // ================= CHEMISTRY (CLASS 6–10, NCERT, INTER, NEET, DEGREE) =================
  {
    tiers: ['class-6', 'class-7', 'class-8', 'ncert'],
    difficulty: 'easy',
    topic: 'Chemistry · Separation & Matter',
    question: 'Which process is used to separate pure common salt from seawater by heating?',
    options: ['Filtration', 'Magnetic separation', 'Evaporation', 'Winnowing'],
    correctIndex: 2,
    explanation: 'Evaporation vaporizes water into steam while leaving solid dissolved salt crystals behind.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'ncert'],
    difficulty: 'practice',
    topic: 'Chemistry · Atoms & Molecules',
    question: 'What is the value of Avogadro’s constant (number of particles in 1 mole of a substance)?',
    options: ['6.022 × 10²⁰', '6.022 × 10²³', '3.0 × 10⁸', '9.8 × 10²'],
    correctIndex: 1,
    explanation: 'One mole of any chemical entity contains 6.022 × 10²³ particles (Avogadro’s number N_A).',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-9', 'class-10', 'ncert'],
    difficulty: 'easy',
    topic: 'Chemistry · Acids, Bases & Salts',
    question: 'What is the chemical formula of Plaster of Paris, used by doctors for supporting fractured bones?',
    options: ['CaSO₄ · 2H₂O', 'CaSO₄ · ½H₂O', 'Na₂CO₃ · 10H₂O', 'CaOCl₂'],
    correctIndex: 1,
    explanation: 'Heating gypsum (CaSO₄·2H₂O) at 373 K gives calcium sulphate hemihydrate (CaSO₄·½H₂O), Plaster of Paris.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'ncert', 'intermediate'],
    difficulty: 'practice',
    topic: 'Chemistry · Metals & Reactivity',
    question: 'When zinc granules are added to copper sulphate solution, copper is displaced because:',
    options: [
      'Copper is more reactive than zinc',
      'Zinc is more reactive than copper in the activity series',
      'Zinc forms an insoluble carbonate',
      'Copper is a non-metal',
    ],
    correctIndex: 1,
    explanation: 'Zinc sits above copper in the electrochemical reactivity series, so Zn + CuSO₄ → ZnSO₄ + Cu.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'intermediate', 'neet', 'degree'],
    difficulty: 'hard',
    topic: 'Chemistry · Carbon & Hydrocarbons',
    question: 'What is the general molecular formula for homologous series of alkenes (containing one C=C double bond)?',
    options: ['CₙH₂ₙ₊₂', 'CₙH₂ₙ', 'CₙH₂ₙ₋₂', 'CₙHₙ'],
    correctIndex: 1,
    explanation: 'Alkanes follow CₙH₂ₙ₊₂, Alkenes follow CₙH₂ₙ, and Alkynes follow CₙH₂ₙ₋₂.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'neet', 'degree', 'ncert'],
    difficulty: 'practice',
    topic: 'Chemistry · Periodic Table & Bonding',
    question: 'According to VSEPR theory, what is the geometry of a methane (CH₄) molecule?',
    options: ['Trigonal planar', 'Linear', 'Tetrahedral (109.5°)', 'Square planar'],
    correctIndex: 2,
    explanation: 'Carbon in CH₄ is sp³ hybridized with four bond pairs and zero lone pairs, giving a regular tetrahedral geometry.',
    isCurrentAffairs: false,
  },

  // ================= BIOLOGY (CLASS 6–10, NCERT, INTER, NEET, DEGREE) =================
  {
    tiers: ['class-6', 'class-7', 'ncert'],
    difficulty: 'easy',
    topic: 'Biology · Nutrition & Respiration',
    question: 'Which gas is taken in by green leaves from the air during photosynthesis to make glucose?',
    options: ['Oxygen (O₂)', 'Nitrogen (N₂)', 'Carbon dioxide (CO₂)', 'Argon (Ar)'],
    correctIndex: 2,
    explanation: 'Plants absorb CO₂ through stomata and combine it with water in the presence of sunlight and chlorophyll to synthesize glucose.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-7', 'class-8', 'ncert'],
    difficulty: 'practice',
    topic: 'Biology · Plant Vascular Tissues',
    question: 'Which plant vascular tissue transports water and dissolved minerals upward from roots to leaves?',
    options: ['Phloem', 'Xylem', 'Cambium', 'Epidermis'],
    correctIndex: 1,
    explanation: 'Xylem conducts water and minerals unidirectionally from roots to shoots, while phloem translocates prepared food.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'ncert'],
    difficulty: 'easy',
    topic: 'Biology · Microorganisms & Immunity',
    question: 'Which bacterium lives in the root nodules of leguminous plants and fixes atmospheric nitrogen?',
    options: ['Lactobacillus', 'Rhizobium', 'Plasmodium', 'Vibrio'],
    correctIndex: 1,
    explanation: 'Rhizobium forms symbiotic root nodules in pulses/legumes and converts atmospheric N₂ into usable nitrogen compounds.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'ncert', 'intermediate'],
    difficulty: 'practice',
    topic: 'Biology · Human Excretion (Nephron)',
    question: 'What is the structural and functional filtration unit of the human kidney?',
    options: ['Neuron', 'Alveolus', 'Nephron', 'Sarcomere'],
    correctIndex: 2,
    explanation: 'Each human kidney contains ~1 million nephrons consisting of Bowman’s capsule, glomerulus, and renal tubules.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'ncert', 'intermediate', 'neet'],
    difficulty: 'hard',
    topic: 'Biology · Genetics (Mendel)',
    question: 'In Mendel’s monohybrid cross between two heterozygous tall pea plants (Tt × Tt), what is the F₂ phenotypic ratio?',
    options: ['1:1', '3 Tall : 1 Dwarf', '9:3:3:1', '2:1'],
    correctIndex: 1,
    explanation: 'Tt × Tt yields genotypes TT, Tt, Tt, tt — giving a 3:1 phenotypic ratio (3 tall : 1 dwarf) and 1:2:1 genotypic ratio.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'intermediate', 'neet', 'degree'],
    difficulty: 'practice',
    topic: 'Biology · Endocrinology & Nervous System',
    question: 'Which hormone secreted by beta cells of the pancreas lowers blood glucose levels?',
    options: ['Adrenaline', 'Thyroxine', 'Insulin', 'Glucagon'],
    correctIndex: 2,
    explanation: 'Insulin promotes glucose uptake by body cells and glycogenesis in the liver; deficiency causes diabetes mellitus.',
    isCurrentAffairs: false,
  },

  // ================= MATHEMATICS (ALL TIERS) =================
  {
    tiers: ['class-5', 'class-6', 'ncert'],
    difficulty: 'easy',
    topic: 'Mathematics · HCF & LCM',
    question: 'What is the Least Common Multiple (LCM) of 12 and 18?',
    options: ['6', '24', '36', '72'],
    correctIndex: 2,
    explanation: 'Multiples of 18 are 18, 36, 54... Since 36 is divisible by 12, LCM(12, 18) = 36.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-7', 'class-8', 'ncert'],
    difficulty: 'practice',
    topic: 'Mathematics · Percentages & Profit',
    question: 'A textbook bought for ₹200 is sold for ₹240. What is the profit percentage?',
    options: ['10%', '15%', '20%', '25%'],
    correctIndex: 2,
    explanation: 'Profit = ₹40. Profit % = (40 / 200) × 100 = 20%.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'ncert'],
    difficulty: 'practice',
    topic: 'Mathematics · Algebraic Identities',
    question: 'Using standard algebraic identities, what is the value of (a + b)² − (a − b)²?',
    options: ['2a² + 2b²', '4ab', '2ab', 'a² − b²'],
    correctIndex: 1,
    explanation: '(a² + 2ab + b²) − (a² − 2ab + b²) = 4ab.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'ncert', 'intermediate'],
    difficulty: 'easy',
    topic: 'Mathematics · Trigonometry',
    question: 'For any acute angle θ, what is the value of sin²θ + cos²θ?',
    options: ['0', '1', '2', 'tan²θ'],
    correctIndex: 1,
    explanation: 'By the Pythagorean trigonometric identity, sin²θ + cos²θ = 1 for all angles θ.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-10', 'ncert'],
    difficulty: 'practice',
    topic: 'Mathematics · Arithmetic Progressions',
    question: 'Find the 10th term of the Arithmetic Progression (AP): 2, 7, 12, 17, ...',
    options: ['42', '47', '52', '45'],
    correctIndex: 1,
    explanation: 'a = 2, d = 5. a₁₀ = a + (10 − 1)d = 2 + 9×5 = 47.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['intermediate', 'degree', 'upsc'],
    difficulty: 'practice',
    topic: 'Mathematics · Probability & CSAT',
    question: 'Two fair coins are tossed simultaneously. What is the probability of getting at least one Head?',
    options: ['1/4', '1/2', '3/4', '2/3'],
    correctIndex: 2,
    explanation: 'Sample space = {HH, HT, TH, TT}. Three outcomes contain at least one Head, so P = 3/4.',
    isCurrentAffairs: false,
  },

  // ================= HINDI (CLASS 1–10, NCERT, INTER, DEGREE) =================
  {
    tiers: ['class-1', 'class-2', 'class-3', 'class-4'],
    difficulty: 'easy',
    topic: 'Hindi · वर्णमाला और गिनती',
    question: 'हिन्दी में "पढ़ना, लिखना, खेलना" शब्द किस प्रकार के शब्द हैं?',
    options: ['संज्ञा (Noun)', 'सर्वनाम (Pronoun)', 'क्रिया (Verb)', 'विशेषण (Adjective)'],
    correctIndex: 2,
    explanation: 'जिन शब्दों से किसी कार्य के करने या होने का बोध हो, उन्हें क्रिया (Verb) कहते हैं।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-5', 'class-6', 'class-7', 'ncert'],
    difficulty: 'practice',
    topic: 'Hindi · व्याकरण (विलोम और वचन)',
    question: '"आशा" शब्द का सही विलोम (Opposite) शब्द क्या है?',
    options: ['उत्साह', 'निराशा', 'प्रकाश', 'प्रशंसा'],
    correctIndex: 1,
    explanation: '"आशा" (Hope) का विलोम शब्द "निराशा" (Despair) होता है।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7', 'class-8', 'ncert'],
    difficulty: 'practice',
    topic: 'Hindi · संधि और समास',
    question: '"हिमालय" (हिम + आलय) शब्द में कौन-सी संधि है?',
    options: ['गुण संधि', 'दीर्घ स्वर संधि', 'यण संधि', 'विसर्ग संधि'],
    correctIndex: 1,
    explanation: 'अ + आ = आ होने से "हिम + आलय = हिमालय" में दीर्घ स्वर संधि है।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'class-10', 'ncert'],
    difficulty: 'easy',
    topic: 'Hindi · मुहावरे और उपसर्ग',
    question: '"नौ दो ग्यारह होना" मुहावरे का सही अर्थ क्या है?',
    options: ['गिनती सीखना', 'भाग जाना', 'एकत्रित होना', 'गणित हल करना'],
    correctIndex: 1,
    explanation: '"नौ दो ग्यारह होना" का अर्थ चुपके से भाग जाना या रफूचक्कर हो जाना है।',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-9', 'class-10', 'ncert', 'intermediate'],
    difficulty: 'hard',
    topic: 'Hindi · दोहे एवं भक्ति काव्य',
    question: '"साँच बराबर तप नहीं, झूठ बराबर पाप" — यह प्रसिद्ध दोहा किस संत कवि का है?',
    options: ['सूरदास', 'कबीरदास', 'तुलसीदास', 'रसखान'],
    correctIndex: 1,
    explanation: 'यह प्रसिद्ध दोहा भक्तिकाल की निर्गुण ज्ञानाश्रयी शाखा के प्रमुख संत कवि कबीरदास का है।',
    isCurrentAffairs: false,
  },

  // ================= SOCIAL STUDIES (CLASS 3–10, NCERT, INTER, DEGREE) =================
  {
    tiers: ['class-3', 'class-4', 'class-5'],
    difficulty: 'easy',
    topic: 'Social Studies · AP Geography & Governance',
    question: 'Who is the head of a Village Gram Panchayat elected directly by villagers in Andhra Pradesh?',
    options: ['District Collector', 'Sarpanch', 'Governor', 'Chief Justice'],
    correctIndex: 1,
    explanation: 'The Sarpanch is the elected head of a Gram Panchayat at the village level of local self-government.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-6', 'class-7', 'class-8', 'ncert'],
    difficulty: 'practice',
    topic: 'Social Studies · Indian Constitution',
    question: 'Which part of the Indian Constitution guarantees Fundamental Rights to every citizen?',
    options: ['Part II', 'Part III (Articles 12–35)', 'Part IV', 'Part IX'],
    correctIndex: 1,
    explanation: 'Part III (Articles 12 to 35) enshrines the six Fundamental Rights including Equality, Freedom, and Constitutional Remedies.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-8', 'class-9', 'class-10', 'ncert'],
    difficulty: 'practice',
    topic: 'Social Studies · Freedom Struggle & Reformers',
    question: 'Who pioneered widow remarriage and social reform in Andhra Pradesh through the journal "Viveka Vardhani"?',
    options: ['Kandukuri Veeresalingam Pantulu', 'Gurajada Apparao', 'Alluri Sitarama Raju', 'Pingali Venkayya'],
    correctIndex: 0,
    explanation: 'Rao Bahadur Kandukuri Veeresalingam is hailed as the Father of the Renaissance movement in Andhra Pradesh.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-9', 'class-10', 'ncert', 'intermediate'],
    difficulty: 'hard',
    topic: 'Social Studies · Indian Economy & GDP',
    question: 'In India today, which economic sector contributes the largest share to Gross Domestic Product (GDP)?',
    options: ['Primary (Agriculture)', 'Secondary (Manufacturing)', 'Tertiary (Services)', 'Mining only'],
    correctIndex: 2,
    explanation: 'The Tertiary (Services) sector — IT, banking, transport, trade, and communications — accounts for over 50% of India’s GDP.',
    isCurrentAffairs: false,
  },

  // ================= COMPUTER SCIENCE (CLASS 8–10, DEGREE) =================
  {
    tiers: ['class-8', 'class-9', 'class-10', 'degree'],
    difficulty: 'easy',
    topic: 'Computer Science · Binary & Logic',
    question: 'In binary representation used inside computers, what is the decimal value of the binary number 1010₂?',
    options: ['8', '10', '12', '14'],
    correctIndex: 1,
    explanation: '1010₂ = (1 × 8) + (0 × 4) + (1 × 2) + (0 × 1) = 8 + 2 = 10.',
    isCurrentAffairs: false,
  },
  {
    tiers: ['class-9', 'class-10', 'degree'],
    difficulty: 'practice',
    topic: 'Computer Science · Web & Networking',
    question: 'Which protocol is responsible for reliably delivering web pages between a browser and an HTTPS server?',
    options: ['SMTP', 'HTTP / HTTPS over TCP', 'FTP only', 'ICMP'],
    correctIndex: 1,
    explanation: 'HTTPS uses HTTP encrypted with TLS over reliable TCP transport to serve web pages securely.',
    isCurrentAffairs: false,
  },
];

function deterministicLevelMix<T>(items: T[], level: number, count: number): T[] {
  if (items.length === 0) return [];
  const result: T[] = [];
  const start = ((level - 1) * 3) % items.length;
  for (let i = 0; i < count; i++) {
    result.push(items[(start + i) % items.length]);
  }
  return result;
}

function getSubjectKeywords(subject: string): string[] {
  const s = subject.toLowerCase();
  if (s.includes('all subjects')) return [];
  if (s.includes('current affairs')) return ['current affairs'];
  if (s.includes('physics')) return ['physics', 'physical science'];
  if (s.includes('chemistry')) return ['chemistry', 'physical science'];
  if (s.includes('physical science')) return ['physical science', 'physics', 'chemistry'];
  if (s.includes('biology') || s.includes('biological') || s.includes('botany') || s.includes('zoology')) {
    return ['biology', 'biological', 'botany', 'zoology', 'life science'];
  }
  if (s.includes('general science') || s.includes('science (6–10)')) {
    return ['general science', 'physics', 'chemistry', 'biology', 'science'];
  }
  if (s.includes('evs')) return ['evs', 'biology', 'general science', 'social'];
  if (s.includes('math')) return ['math', 'csat'];
  if (s.includes('social') || s.includes('history') || s.includes('geography') || s.includes('polity') || s.includes('commerce') || s.includes('econ')) {
    return ['social', 'history', 'geography', 'polity', 'econom', 'commerce', 'ap movement'];
  }
  if (s.includes('computer') || s.includes('computing')) return ['computer', 'computing', 'data structures', 'dbms'];
  if (s.includes('hindi')) return ['hindi'];
  if (s.includes('telugu')) return ['telugu'];
  if (s.includes('english')) return ['english'];
  if (s.includes('sanskrit')) return ['sanskrit'];
  if (s.includes('urdu')) return ['urdu'];
  if (s.includes('tamil') || s.includes('kannada') || s.includes('odia')) {
    return ['tamil', 'kannada', 'odia'];
  }
  return [s.split(/[\s/(]+/)[0]];
}

function matchesSubjectRecord(record: CuratedQuestionRecord, subject: string): boolean {
  const keywords = getSubjectKeywords(subject);
  if (keywords.length === 0) return true;
  if (keywords.includes('current affairs') && record.isCurrentAffairs) return true;
  const hay = `${record.topic} ${record.question}`.toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

export function getCuratedBitsForLevel(
  tierId: CurriculumTierId,
  subject: string,
  level: number,
  difficulty: BitDifficulty,
  caFilter: CurrentAffairsFilter,
  bookTitle?: string
): { levelTitle: string; questions: QuizBit[] } {
  const { tier, band } = getLevelTopicInfo(tierId, level);

  // Filter matching tier first, then broaden gracefully to adjacent tiers if needed
  let tierPool = CURATED_BANK.filter((q) => q.tiers.includes(tierId));
  if (tierPool.length < 5) {
    const idx = CURRICULUM_ORDER.indexOf(tierId);
    const nearby = CURRICULUM_ORDER.slice(Math.max(0, idx - 1), Math.min(CURRICULUM_ORDER.length, idx + 2));
    tierPool = CURATED_BANK.filter((q) => q.tiers.some((t) => nearby.includes(t)));
  }

  let pool = tierPool;

  // When a specific subject is selected, keep questions locked to that subject first
  const isSpecificSubject = Boolean(subject && subject.toLowerCase() !== 'all subjects');
  if (isSpecificSubject) {
    const tierSubjectMatches = tierPool.filter((q) => matchesSubjectRecord(q, subject));
    const allSubjectMatches = CURATED_BANK.filter((q) => matchesSubjectRecord(q, subject));

    // Combine exact tier matches first, then same-subject bits from other tiers without duplicates
    const combined = [...tierSubjectMatches];
    for (const item of allSubjectMatches) {
      if (!combined.includes(item)) {
        combined.push(item);
      }
    }

    if (combined.length >= 5) {
      pool = combined;
    } else if (combined.length > 0) {
      pool = combined;
      for (const fallback of tierPool) {
        if (pool.length >= 5) break;
        if (!pool.includes(fallback)) pool.push(fallback);
      }
    }
  }

  // Apply Current Affairs filter
  if (caFilter === 'current-affairs' || subject.toLowerCase().includes('current affairs')) {
    const caPool = pool.filter((q) => q.isCurrentAffairs);
    pool = caPool.length >= 3 ? caPool : CURATED_BANK.filter((q) => q.isCurrentAffairs);
  } else if (caFilter === 'syllabus' && !isSpecificSubject) {
    const sylPool = pool.filter((q) => !q.isCurrentAffairs);
    if (sylPool.length >= 3) {
      pool = sylPool;
    }
  }

  // Prioritize exact difficulty match first, then supplement from same pool
  const exactDiff = pool.filter((q) => q.difficulty === difficulty);
  const restDiff = pool.filter((q) => q.difficulty !== difficulty);
  const ordered = [...exactDiff, ...restDiff];

  const picked = deterministicLevelMix(ordered, level, Math.min(5, ordered.length)).map(
    ({ tiers: _t, difficulty: _d, ...bit }) => bit
  );

  const titleSubject =
    bookTitle ||
    (isSpecificSubject ? `${tier.board} · ${subject}` : `${tier.board} · ${band.unitTitle}`);

  return {
    levelTitle: bookTitle ? `${bookTitle} · ${band.rangeLabel}` : titleSubject,
    questions: picked,
  };
}

import { CurriculumTierId } from '../types/study';

export type APBookLanguage =
  | 'All'
  | 'Telugu'
  | 'English'
  | 'Hindi'
  | 'Sanskrit'
  | 'Urdu'
  | 'Tamil'
  | 'Kannada'
  | 'Odia';

export type BookBoard =
  | 'AP SCERT'
  | 'NCERT'
  | 'IIT-JEE'
  | 'AP EAMCET'
  | 'NEET'
  | 'Degree'
  | 'Course';

export const BOOK_BOARDS: Array<'All' | BookBoard> = [
  'All',
  'AP SCERT',
  'NCERT',
  'IIT-JEE',
  'AP EAMCET',
  'NEET',
  'Degree',
  'Course',
];

export interface APBookSpec {
  id: string;
  tierId: CurriculumTierId;
  board: BookBoard;
  title: string;
  nativeTitle: string;
  category: 'Language' | 'Subject' | 'Current Affairs';
  bookLanguage: Exclude<APBookLanguage, 'All'> | 'Multi-Medium';
  subjectTag?: string;
  mediums: string[];
  chapters: string[];
}

export const AP_BOOK_LANGUAGES: APBookLanguage[] = [
  'All',
  'Telugu',
  'English',
  'Hindi',
  'Sanskrit',
  'Urdu',
  'Tamil',
  'Kannada',
  'Odia',
];

function primaryBooksForClass(
  tierId: CurriculumTierId,
  clsNum: 1 | 2 | 3 | 4 | 5
): APBookSpec[] {
  const scertMathsChapters: Record<1 | 2 | 3 | 4 | 5, string[]> = {
    1: [
      'Pre-Mathematical Concepts (Big/Small, Inside/Outside, Top/Bottom)',
      'Shapes & Spatial Understanding (Circle, Square, Triangle, Rectangle)',
      'Numbers 1 to 9 & Concept of Zero (0)',
      'Single-Digit Addition up to 9',
      'Single-Digit Subtraction within 9',
      'Numbers 10 to 20 & Grouping into Tens/Ones',
      'Numbers up to 50 & 100 (Forward/Backward Counting)',
      'Measurement (Length, Weight, Time) & Indian Coins/Notes',
      'Patterns & Simple Picture Data Handling',
    ],
    2: [
      '2-Digit Numbers up to 99 & Place Value',
      'Addition with Carry-Over (Regrouping)',
      'Subtraction with Borrowing',
      'Introduction to Multiplication (Repeated Addition, Tables 2–5)',
      'Equal Sharing & Division Basics',
      '3-Digit Numbers up to 999 (Hundreds, Tens, Ones)',
      '3D Shapes (Cube, Cuboid, Cone, Cylinder, Sphere) & Patterns',
      'Length, Weight, Capacity & Reading the Clock',
      'Indian Currency & Four Cardinal Directions',
    ],
    3: [
      '2D/3D Shapes Around Us & Spatial Sense',
      '4-Digit Numbers up to 9,999 (Expanded Form & Comparison)',
      'Addition & Subtraction of 3–4 Digit Numbers',
      'Multiplication Tables (6–12) & Word Problems',
      'Long Division & Remainder Concepts',
      'Fractions (Half 1/2, Quarter 1/4, Three-Quarters 3/4)',
      'Metric Measurements (m/cm, kg/g, l/ml)',
      'Calendar, Clock & Pictographs',
    ],
    4: [
      'Many Objects & Shapes (Top/Front/Side Views & Nets)',
      'Numbers up to Lakhs (Indian Number System)',
      'Large Addition & Subtraction Applications',
      'Multi-Digit Multiplication & Division Algorithms',
      'Factors, Multiples & Divisibility Tests (2, 3, 5, 10)',
      'Equivalent Fractions & Decimal Tenths',
      'Perimeter, Area of Squares/Rectangles & Symmetry',
      '24-Hour Clock, Time Duration & Bar Graphs',
    ],
    5: [
      'Bigger Numbers (Crores & International Million System)',
      'BODMAS Order of Operations & Multi-Step Word Problems',
      'HCF, LCM & Prime Factorization',
      'Operations on Fractions & Decimals',
      'Percentages, Profit-Loss, Unitary Method & Averages',
      'Angles (Acute/Obtuse/Right), Triangles & Circle Constructions',
      'Perimeter, Area & Volume of Cubes/Cuboids',
      'Speed-Distance-Time & Data Charts',
    ],
  };

  const ncertMathsChapters: Record<1 | 2 | 3 | 4 | 5, string[]> = {
    1: [
      'Finding the Furry Cat! (Pre-number spatial concepts)',
      'What is Long? What is Round? (Shapes)',
      'Mango Treat & Making 10 (Numbers 1–20)',
      'How Many? & Addition/Subtraction Stories',
      'So Many Toys, Patterns & Spending Time',
      'Vegetable Time & How Do We Spend Our Day?',
    ],
    2: [
      'A Day at the Beach (Counting in Groups)',
      'Shapes Around Us (2D & 3D Lines/Shapes)',
      'Fun with Numbers & Shadow Story (Togalu)',
      'Playing with Lines & Decoration for Festival',
      'Rani’s Gift (Measurement), Grouping & Sharing',
      'Which Season is It? & Data Handling Puzzles',
    ],
    3: [
      'What’s in a Name? & Toy Joy (Shapes)',
      'Double Century & Vacation with My Nani Maa',
      'Fun with Shapes, House of Hundreds & Raksha Bandhan',
      'Fair Share (Fractions) & Measuring Length',
      'Time Goes On & The Surajkund Fair (Data)',
    ],
    4: [
      'Building with Bricks & Long and Short',
      'A Trip to Bhopal (Large Number Word Problems)',
      'Tick-Tick-Tick (Clock & Calendar) & The Way the World Looks',
      'The Junk Seller & Jugs and Mugs (Capacity)',
      'Carts and Wheels, Halves & Quarters, Tables and Shares',
      'How Heavy? How Light? & Smart Charts',
    ],
    5: [
      'The Fish Tale (Crores & Lakhs) & Shapes and Angles',
      'How Many Squares? & Parts and Wholes (Fractions)',
      'Does it Look the Same? (Symmetry) & Be My Multiple, I’ll be Your Factor',
      'Can You See the Pattern? & Mapping Your Way',
      'Boxes and Sketches, Tenths and Hundredths (Decimals)',
      'Area and Its Boundary, Ways to Multiply & Divide',
    ],
  };

  const scertEvsChapters: Record<1 | 2 | 3 | 4 | 5, string[]> = {
    1: [
      'My Family, Home & School Friends',
      'Parts of the Body & Clean Healthy Habits',
      'Plants, Leaves & Trees Around Us',
      'Domestic, Pet & Wild Animals',
      'Food We Eat, Clean Water & Shelter',
      'Seasons, Day & Night, Sun, Moon & Stars',
      'Vehicles, Transport & Road Safety',
      'Community Helpers (Teacher, Farmer, Doctor, Postman)',
    ],
    2: [
      'Our Neighbourhood, Market & Hospital',
      'Natural & Man-Made Sources of Water + Conservation',
      'Useful Plants, Food Crops & Medicines',
      'Animal Habitats, Homes & Bird Nests',
      'Clean Air, Breeze, Wind & Weather',
      'Festivals of Andhra Pradesh & India (Sankranti, Ugadi)',
      'Nutritious Food, Cooking & Good Manners',
      'Directions (N/S/E/W) & Simple Neighbourhood Maps',
    ],
    3: [
      'Happy Family, Plants Around Us & Animals Around Us',
      'Our Body, Healthy Food & Water is Precious',
      'Shelters for All & Travel Around (AP Village/Mandal)',
      'Let Us Communicate & Crafts/Festivals of Andhra Pradesh',
    ],
    4: [
      'Family, Green World & Animals Around Us',
      'How Do We Get Food? (Kharif/Rabi Crops in AP)',
      'Water – Drop by Drop & Water Purification',
      'Who Will Do This Work? & Professions',
      'Transport, Means of Communication & AP Heritage Sites',
    ],
    5: [
      'Migration of People & Climate Change',
      'Clothes We Wear & Know Our Organ Systems',
      'Agriculture, Crops & Our Environment',
      'Every Drop is Precious & Who Gives Us Food?',
      'Forests – Tribal Life & Historical Institutions of India',
      'Energy Sources, Our Earth & Constitution Basics',
    ],
  };

  const ncertEvsChapters: Record<1 | 2 | 3 | 4 | 5, string[]> = {
    1: [
      'Me, My Family & My Body (NCERT Raindrops / Early EVS Activity)',
      'Cleanliness, Good Habits & Healthy Eating',
      'Plants, Animals & Birds in Our Surroundings',
      'Water, Weather & Safety at Home/School',
    ],
    2: [
      'Our Neighbourhood, Community Helpers & Markets',
      'Transport, Traffic Rules & Communication',
      'Food Groups, Cooking Utensils & Water Care',
      'Seasons, Sun, Moon & Indian Festivals',
    ],
    3: [
      'Celebrating Festivals & Getting to Know Plants (Wondrous World)',
      'Nature’s Treasures: Water, Soil & Animals',
      'Gifts of Nature: Food, Shelter & Keeping Healthy',
      'Making Things: Pottery, Crafts & Local Work',
    ],
    4: [
      'Going to School, Ear to Ear & A Day with Nandu',
      'The Story of Amrita, Anita and the Honeybees',
      'Omana’s Journey, Changing Families & Hu Tu Tu',
      'A River’s Tale, Basva’s Farm & Defence Officer Wahida',
    ],
    5: [
      'Super Senses, A Snake Charmer’s Story & From Tasting to Digesting',
      'Seeds and Seeds, Every Drop Counts & Experiments with Water',
      'A Treat for Mosquitoes, Up You Go! & Sunita in Space',
      'What if it Finishes?, A Shelter so High! & Blow Hot, Blow Cold',
      'No Place for Us?, Across the Wall & A Seed Tells a Farmer’s Story',
    ],
  };

  const scertBooks: APBookSpec[] = [
    {
      id: `${tierId}-scert-telugu`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Telugu Thota – Class ${clsNum}`,
      nativeTitle: `తెలుగు తోట – ${clsNum}వ తరగతి (AP SCERT)`,
      category: 'Language',
      bookLanguage: 'Telugu',
      subjectTag: 'Telugu',
      mediums: ['Telugu Medium', 'English Medium'],
      chapters: [
        'Achulu, Hallulu & Varnamala Songs',
        'Gunintalu & Sarala Padalu (Simple Words)',
        'Vattulu (Dvitva & Samyukta Aksharalu)',
        'Balageyalu & Moral Stories (Neeti Kathalu)',
        'Nature, Village Life & Festivals of Andhra Pradesh',
        'Sataka Padyalu (Sumati & Vemana) & Freedom Heroes',
        'Foundational Telugu Vyakaranam (Naamavachakam, Kriya, Vachanalu)',
      ],
    },
    {
      id: `${tierId}-scert-english`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Blossoms – Class ${clsNum} (English Reader & Workbook)`,
      nativeTitle: `Blossoms ${clsNum} · AP SCERT English`,
      category: 'Language',
      bookLanguage: 'English',
      subjectTag: 'English',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Warm-Up Rhymes, Phonics & Sight Words',
        'AP SCERT Listening & Everyday Classroom Dialogues',
        'Prose Stories: Kindness, Curiosity & Nature',
        'Vocabulary, Opposites & Singular/Plural',
        'Parts of Speech (Nouns, Pronouns, Verbs, Adjectives)',
        'Articles (a/an/the), Prepositions & Simple Tenses',
        'Picture Composition, Guided Paragraph & Comprehension',
      ],
    },
    {
      id: `${tierId}-scert-hindi`,
      tierId,
      board: 'AP SCERT',
      title:
        clsNum === 5
          ? 'AP SCERT Hindi Praveshika – Class 5'
          : `AP SCERT Hindi Bal Bharati – Class ${clsNum}`,
      nativeTitle: `AP SCERT हिन्दी प्रवेशिका / बाल भारती – कक्षा ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Hindi',
      subjectTag: 'Hindi',
      mediums: ['Telugu Medium', 'English Medium', 'Hindi Medium'],
      chapters: [
        'Swar (अ–औ), Vyanjan (क–ह) & Barahkhadi Matras',
        'Simple Two, Three & Four-Letter Words',
        'AP SCERT Bal Geet, Poems & Moral Stories',
        'Sangya, Sarvanam, Ling & Vachan',
        'Vilom Shabd, Counting 1–100 & Sentence Formation',
      ],
    },
    {
      id: `${tierId}-scert-urdu`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Urdu Zaban – Class ${clsNum}`,
      nativeTitle: `AP SCERT اردو زبان – جماعت ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Urdu',
      subjectTag: 'Urdu',
      mediums: ['Urdu Medium', 'English Medium'],
      chapters: [
        'Huroof-e-Tahajji & Compound Forms',
        'Erab (Zabar, Zer, Pesh, Tashdeed)',
        'Nazms, Children’s Poetry & Akhlaqi Kahaniyan',
        'Qawaid: Ism, Fail, Wahid-Jama & Tazkeer-o-Tanees',
        'Imla (Dictation) & Short Paragraphs',
      ],
    },
    {
      id: `${tierId}-scert-tamil`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Tamil Reader – Class ${clsNum} (தமிழ் பாடநூல்)`,
      nativeTitle: `தமிழ் – வகுப்பு ${clsNum} (AP SCERT Border Medium)`,
      category: 'Language',
      bookLanguage: 'Tamil',
      subjectTag: 'Tamil / Kannada / Odia',
      mediums: ['Tamil Medium', 'English Medium'],
      chapters: [
        'Uyir Ezhuthukkal & Mei Ezhuthukkal',
        'Uyirmei Compound Letters & Word Reading',
        'Aathichudi & Thirukkural Moral Couplets',
        'Prose Stories, Nature Poems & Tamil Festivals',
        'Basic Ilakkanam (Peyarchol, Vinaichol, Orumai-Panmai)',
      ],
    },
    {
      id: `${tierId}-scert-kannada`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Savi Kannada – Class ${clsNum} (ಸವಿ ಕನ್ನಡ)`,
      nativeTitle: `ಸವಿ ಕನ್ನಡ – ತರಗತಿ ${clsNum} (AP SCERT Border Medium)`,
      category: 'Language',
      bookLanguage: 'Kannada',
      subjectTag: 'Tamil / Kannada / Odia',
      mediums: ['Kannada Medium', 'English Medium'],
      chapters: [
        'Kannada Varnamale (Swaragalu & Vyanjanagalu)',
        'Kagunita & Ottakshara (Conjunct Letters)',
        'Children’s Songs, Folk Stories & Moral Poems',
        'Kannada Vyakarana (Namapada, Kriyapada, Vachana)',
      ],
    },
    {
      id: `${tierId}-scert-odia`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Sahitya / Odia Reader – Class ${clsNum} (ଓଡ଼ିଆ)`,
      nativeTitle: `ସାହିତ୍ୟ କଳିକା / ବର୍ଣ୍ଣବୋଧ – ଶ୍ରେଣୀ ${clsNum} (AP SCERT)`,
      category: 'Language',
      bookLanguage: 'Odia',
      subjectTag: 'Tamil / Kannada / Odia',
      mediums: ['Odia Medium', 'English Medium'],
      chapters: [
        'Barnabodha: Odia Swara & Byanjana Barna',
        'Phala & Juktakshara (Compound Letters)',
        'Moral Poems, Folk Tales & Nature Stories',
        'Odia Byakarana (Biseshya, Biseshana, Bachana)',
      ],
    },
    {
      id: `${tierId}-scert-maths`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Maths Magic – Class ${clsNum} (Sem 1 & 2)`,
      nativeTitle: `గణిత మంజరి · AP SCERT Maths Magic ${clsNum}`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium', 'Tamil Medium', 'Kannada Medium', 'Odia Medium'],
      chapters: scertMathsChapters[clsNum],
    },
    {
      id: `${tierId}-scert-evs`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Our World – Class ${clsNum} (EVS Sem 1 & 2)`,
      nativeTitle: `మన ప్రపంచం · AP SCERT Our World ${clsNum}`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: clsNum >= 3 ? 'EVS' : 'My World (EVS)',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium', 'Tamil Medium', 'Kannada Medium', 'Odia Medium'],
      chapters: scertEvsChapters[clsNum],
    },
  ];

  if (clsNum >= 3) {
    scertBooks.push({
      id: `${tierId}-scert-social-found`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Andhra Pradesh Social & Geography Reader – Class ${clsNum}`,
      nativeTitle: `మన రాష్ట్రం & సాంఘిక విజ్ఞానం – ${clsNum}వ తరగతి (AP SCERT)`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Social Studies',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters:
        clsNum === 3
          ? [
              'Our Village, Mandal & 26 Districts of Andhra Pradesh',
              'Cardinal Directions, Local Maps & Transport',
              'Festivals, Crafts & Community Helpers of AP',
            ]
          : clsNum === 4
          ? [
              'Landforms, Rivers (Godavari, Krishna, Penna) & Crops of AP',
              'Freedom Fighters of Andhra Pradesh (Alluri, Prakasam, Pingali)',
              'Historical Monuments & AP Heritage Sites',
            ]
          : [
              'Globe, Continents, Oceans & Weather Zones',
              'Indian Constitution, Fundamental Rights & Panchayati Raj',
              'Coastal Cyclones, Disaster Safety & Civic Duties',
            ],
    });
  }

  // Separate NCERT Books for Primary Classes 1–5
  const ncertBooks: APBookSpec[] = [
    {
      id: `${tierId}-ncert-english`,
      tierId,
      board: 'NCERT',
      title:
        clsNum <= 2
          ? `NCERT Mridang – Class ${clsNum} (English)`
          : `NCERT Santoor / Marigold – Class ${clsNum} (English)`,
      nativeTitle:
        clsNum <= 2 ? `NCERT मृदंग · Mridang Class ${clsNum}` : `NCERT सन्तूर / Marigold Class ${clsNum}`,
      category: 'Language',
      bookLanguage: 'English',
      subjectTag: 'English',
      mediums: ['English Medium'],
      chapters:
        clsNum <= 2
          ? [
              'My Family and Me (Two Little Hands & Greetings)',
              'Life Around Us (Picture Time, The Cap-seller & the Monkeys)',
              'Food (A Farm, Fun with Pictures, The Food We Eat)',
              'Seasons & Rainbow Poems + Listening/Speaking Activities',
            ]
          : [
              'Fun with Friends & Colours of Nature Stories',
              'Toys, Games & Curiosity Prose Lessons',
              'Good Habits, Values & Poetry Appreciation',
              'NCERT Vocabulary, Grammar & Creative Writing Exercises',
            ],
    },
    {
      id: `${tierId}-ncert-hindi`,
      tierId,
      board: 'NCERT',
      title:
        clsNum <= 2
          ? `NCERT Sarangi – Class ${clsNum} (Hindi)`
          : `NCERT Veena / Rimjhim – Class ${clsNum} (Hindi)`,
      nativeTitle:
        clsNum <= 2 ? `NCERT सारंगी – कक्षा ${clsNum}` : `NCERT वीणा / रिमझिम – कक्षा ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Hindi',
      subjectTag: 'Hindi',
      mediums: ['Hindi Medium', 'English Medium'],
      chapters: [
        'Parivar, Mitra aur Prakruti Kavitaen (NCERT Poems)',
        'Bal Katha aur Rochak Kahaniyan (Story Reading)',
        'Chitra Varnan aur Shabd Bhandar (Picture Composition)',
        'Buniyadi Hindi Vyakaran aur Abhyas Prashna',
      ],
    },
    {
      id: `${tierId}-ncert-maths`,
      tierId,
      board: 'NCERT',
      title:
        clsNum <= 2
          ? `NCERT Joyful Mathematics – Class ${clsNum}`
          : `NCERT Maths Mela / Math-Magic – Class ${clsNum}`,
      nativeTitle:
        clsNum <= 2
          ? `NCERT आनंदमय गणित · Joyful Maths ${clsNum}`
          : `NCERT गणित मेला / गणित का जादू – कक्षा ${clsNum}`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics',
      mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
      chapters: ncertMathsChapters[clsNum],
    },
    {
      id: `${tierId}-ncert-evs`,
      tierId,
      board: 'NCERT',
      title:
        clsNum >= 3
          ? `NCERT Our Wondrous World / Looking Around – Class ${clsNum} (EVS)`
          : `NCERT Activity & Environmental Readiness – Class ${clsNum}`,
      nativeTitle: `NCERT आस-पास / हमारा अद्भुत संसार – कक्षा ${clsNum}`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: clsNum >= 3 ? 'EVS' : 'My World (EVS)',
      mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
      chapters: ncertEvsChapters[clsNum],
    },
    {
      id: `${tierId}-ncert-urdu`,
      tierId,
      board: 'NCERT',
      title: `NCERT Ibtedai Urdu – Class ${clsNum}`,
      nativeTitle: `NCERT ابتدائی اردو – جماعت ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Urdu',
      subjectTag: 'Urdu',
      mediums: ['Urdu Medium'],
      chapters: [
        'Huroof Shinasi aur Alfaz Saazi',
        'Aasan Nazmein aur Bachon ki Kahaniyan',
        'Buniyadi Qawaid aur Mashqi Sawalat',
      ],
    },
  ];

  const gkBook: APBookSpec = {
    id: `${tierId}-ca`,
    tierId,
    board: 'Course',
    title: `Class ${clsNum} AP General Knowledge & Current Affairs`,
    nativeTitle: `కరెంట్ అఫైర్స్ & AP GK · Class ${clsNum}`,
    category: 'Current Affairs',
    bookLanguage: 'Multi-Medium',
    subjectTag: 'Current Affairs',
    mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
    chapters: [
      'Andhra Pradesh State Symbols, Capital Amaravati & 26 Districts',
      'Rivers, Coastal Ports & Wildlife Sanctuaries of AP',
      'National Symbols, Festivals & Freedom Heroes',
      'ISRO Sriharikota Rockets, Chandrayaan & Aditya-L1',
      'Sports Achievers, Clean Environment & Digital India',
    ],
  };

  return [...scertBooks, ...ncertBooks, gkBook];
}

function upperPrimaryAndHighSchoolBooks(
  tierId: CurriculumTierId,
  clsNum: 6 | 7 | 8 | 9 | 10
): APBookSpec[] {
  const isHigh = clsNum >= 8;

  const scertMathChapters: Record<6 | 7 | 8 | 9 | 10, string[]> = {
    6: [
      'Knowing Our Numbers & Whole Numbers',
      'Playing with Numbers (HCF, LCM & Divisibility)',
      'Basic Geometrical Ideas & Elementary Shapes',
      'Integers, Fractions & Decimals',
      'Data Handling & Mensuration (Perimeter & Area)',
      'Introduction to Algebra, Ratio & Proportion',
    ],
    7: [
      'Integers, Fractions & Decimals',
      'Simple Linear Equations & Data Handling',
      'Lines, Angles, Triangles & Congruence',
      'Comparing Quantities (Percentage, Profit/Loss, Simple Interest)',
      'Rational Numbers & Exponents',
      'Perimeter, Area & Symmetry',
    ],
    8: [
      'Rational Numbers & Linear Equations in One Variable',
      'Understanding Quadrilaterals & Practical Geometry',
      'Squares, Square Roots, Cubes & Cube Roots',
      'Comparing Quantities (Compound Interest)',
      'Algebraic Expressions, Identities & Factorization',
      'Mensuration (Surface Area & Volume), Exponents & Direct/Inverse Proportions',
    ],
    9: [
      'Number Systems (Real & Irrational Numbers)',
      'Polynomials, Remainder & Factor Theorems',
      'Coordinate Geometry & Linear Equations in Two Variables',
      'Euclid’s Geometry, Lines, Angles, Triangles & Quadrilaterals',
      'Circles & Heron’s Formula',
      'Surface Areas, Volumes & Statistics',
    ],
    10: [
      'Real Numbers (Euclid Lemma & Fundamental Theorem)',
      'Sets, Polynomials & Pair of Linear Equations in Two Variables',
      'Quadratic Equations & Progressions (AP / GP)',
      'Similar Triangles (BPT, Pythagoras) & Coordinate Geometry',
      'Trigonometry & Applications (Heights & Distances)',
      'Tangents and Secants to a Circle & Mensuration',
      'Probability & Statistics (Mean, Median, Mode)',
    ],
  };

  const ncertMathChapters: Record<6 | 7 | 8 | 9 | 10, string[]> = {
    6: [
      'Patterns in Mathematics & Lines and Angles (Ganita Prakash)',
      'Number Play & Data Handling and Presentation',
      'Prime Time (Factors & Multiples) & Perimeter and Area',
      'Fractions, Playing with Constructions & Symmetry',
      'The Other Side of Zero (Integers)',
    ],
    7: [
      'Integers, Fractions and Decimals & Data Handling',
      'Simple Equations & Lines and Angles',
      'The Triangle and Its Properties & Comparing Quantities',
      'Rational Numbers, Perimeter and Area',
      'Algebraic Expressions, Exponents and Powers & Visualising Solid Shapes',
    ],
    8: [
      'Rational Numbers & Linear Equations in One Variable',
      'Understanding Quadrilaterals & Data Handling',
      'Squares and Square Roots, Cubes and Cube Roots',
      'Comparing Quantities, Algebraic Expressions & Identities',
      'Mensuration, Exponents and Powers, Direct/Inverse Proportions & Factorisation',
    ],
    9: [
      'Number Systems & Polynomials',
      'Coordinate Geometry & Linear Equations in Two Variables',
      'Introduction to Euclid’s Geometry, Lines and Angles & Triangles',
      'Quadrilaterals & Circles',
      'Heron’s Formula, Surface Areas and Volumes & Statistics',
    ],
    10: [
      'Real Numbers, Polynomials & Pair of Linear Equations',
      'Quadratic Equations & Arithmetic Progressions',
      'Triangles & Coordinate Geometry',
      'Introduction to Trigonometry & Some Applications of Trigonometry',
      'Circles, Areas Related to Circles & Surface Areas and Volumes',
      'Statistics & Probability (+ NCERT Exemplar Problems)',
    ],
  };

  // -------------------------
  // 1. AP SCERT BOOKS (SEPARATE)
  // -------------------------
  const scertBooks: APBookSpec[] = [
    {
      id: `${tierId}-scert-telugu`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Telugu Vachakam – Class ${clsNum} (1st/2nd Language)`,
      nativeTitle: `తెలుగు వాచకం – ${clsNum}వ తరగతి (AP SCERT)`,
      category: 'Language',
      bookLanguage: 'Telugu',
      subjectTag: 'Telugu',
      mediums: ['Telugu Medium', 'English Medium'],
      chapters: [
        'Prachina Padyalu & Sataka Sudha (Moral Verses)',
        'Adhunika Kavita & Telugu Desha Vaibhavam',
        'Gadya Bhagam: Biographies, Culture & Historical Prose',
        'Telugu & Samskruta Sandhulu (Savarna, Guna, Vriddhi, Yanadesha)',
        'Samasalu (Dvandva, Dvigu, Tatpurusha, Karmadharaya, Bahuvrihi)',
        'Chandas (Utpalamala, Champakamala, Mattebham, Shardulam) & Alankaralu',
      ],
    },
    {
      id: `${tierId}-scert-telugu-upavachakam`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Telugu Upavachakam (Supplementary) – Class ${clsNum}`,
      nativeTitle: `తెలుగు ఉపవాచకం – ${clsNum}వ తరగతి (AP SCERT)`,
      category: 'Language',
      bookLanguage: 'Telugu',
      subjectTag: 'Telugu',
      mediums: ['Telugu Medium', 'English Medium'],
      chapters:
        clsNum === 10
          ? [
              'Balakanda & Ayodhyakanda (Ramayanam Upavachakam)',
              'Aranyakanda & Kishkindhakanda',
              'Sundarakanda & Yuddhakanda',
              'Character Studies & 4-Mark / 8-Mark SSC Answers',
            ]
          : [
              'Telugu Freedom Fighters & Social Reformers',
              'Classical Epics & Moral Biographies',
              'Non-Detailed Story Comprehension & Summaries',
            ],
    },
    {
      id: `${tierId}-scert-hindi`,
      tierId,
      board: 'AP SCERT',
      title:
        clsNum <= 8
          ? `AP SCERT Sugam Hindi – Class ${clsNum}`
          : `AP SCERT Hindi Text Book (2nd Language) – Class ${clsNum}`,
      nativeTitle: `AP SCERT सुगम / द्वितीय भाषा हिन्दी – कक्षा ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Hindi',
      subjectTag: 'Hindi',
      mediums: ['Telugu Medium', 'English Medium', 'Hindi Medium'],
      chapters: [
        'Prachin Dohe, Bhakti Kavya & Deshbhakti Geet',
        'Gadya Khand: Premchand Stories, Essays & Ekanki',
        'Hindi Vyakaran: Sangya, Sarvanam, Visheshan, Kriya, Kaal, Karak',
        'Sandhi, Samas, Upsarg-Pratyay, Muhavare & Vachya',
        'Patra Lekhan, Anuchhed & Nibandh (AP Exam Pattern)',
      ],
    },
    {
      id: `${tierId}-scert-english`,
      tierId,
      board: 'AP SCERT',
      title:
        clsNum <= 8
          ? `AP SCERT Blossoms English – Class ${clsNum} (+ Supplementary)`
          : clsNum === 9
          ? 'AP SCERT Class 9 English Reader (SCERT AP Syllabus)'
          : 'AP SCERT SSC Class 10 English Reader & Workbook',
      nativeTitle: `AP SCERT Class ${clsNum} English`,
      category: 'Language',
      bookLanguage: 'English',
      subjectTag: 'English',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Prose Lessons & Character Analysis (AP State Lessons)',
        'Poetry Appreciation, Poetic Devices & Annotations',
        'Supplementary Reading Comprehension',
        'Grammar: Tenses, Modals, Concord, Voice & Reported Speech',
        'Major & Minor Discourses (Letter, Diary, Speech, Notice, Bio-Sketch)',
      ],
    },
    {
      id: `${tierId}-scert-sanskrit`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Samskruta Bharati – Class ${clsNum}`,
      nativeTitle: `AP SCERT संस्कृतभारती – कक्षा ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Sanskrit',
      subjectTag: 'Sanskrit',
      mediums: ['Telugu Medium', 'English Medium', 'Sanskrit'],
      chapters: [
        'Subhashitani (Moral Verses) & Padya Lessons',
        'Panchatantra & Hitopadesha Prose Stories',
        'Shabda Rupani & Dhatu Rupani',
        'Swara, Vyanjana & Visarga Sandhi + Samasa Rules',
      ],
    },
    {
      id: `${tierId}-scert-urdu`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Nawa-e-Urdu – Class ${clsNum}`,
      nativeTitle: `AP SCERT نوائے اردو – جماعت ${clsNum}`,
      category: 'Language',
      bookLanguage: 'Urdu',
      subjectTag: 'Urdu',
      mediums: ['Urdu Medium', 'English Medium'],
      chapters: [
        'Hamd, Naat, Nazms & Classical Ghazals',
        'Nasr: Afsana, Mazmoon & Scholar Biographies',
        'Urdu Qawaid: Ism, Sifat, Zameer, Fail & Muhaware',
        'Khutoot Nigari, Darkhwast & Mazmoon Nigari',
      ],
    },
    {
      id: `${tierId}-scert-tamil`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Tamil Textbook – Class ${clsNum} (தமிழ் பாடநூல்)`,
      nativeTitle: `தமிழ் – வகுப்பு ${clsNum} (AP SCERT Border Medium)`,
      category: 'Language',
      bookLanguage: 'Tamil',
      subjectTag: 'Tamil / Kannada / Odia',
      mediums: ['Tamil Medium', 'English Medium'],
      chapters: [
        'Sangam Poetry, Thirukkural & Ethical Verse',
        'Classical & Modern Tamil Prose Essays',
        'Ilakkanam: Ezhuthu, Sol, Porul, Yaappu & Ani',
        'Letter Writing, Comprehension & Composition',
      ],
    },
    {
      id: `${tierId}-scert-kannada`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Siri Kannada – Class ${clsNum} (ಸಿರಿ ಕನ್ನಡ)`,
      nativeTitle: `ಸಿರಿ ಕನ್ನಡ – ತರಗತಿ ${clsNum} (AP SCERT Border Medium)`,
      category: 'Language',
      bookLanguage: 'Kannada',
      subjectTag: 'Tamil / Kannada / Odia',
      mediums: ['Kannada Medium', 'English Medium'],
      chapters: [
        'Vachana Sahitya (Basavanna, Akka Mahadevi) & Dasa Sahitya',
        'Modern Kannada Prose, Biographies & Drama',
        'Kannada Vyakarana: Sandhi, Samasa, Vibhakti & Chandas',
        'Essay Writing, Official Letters & Translation',
      ],
    },
    {
      id: `${tierId}-scert-odia`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Sahitya Kusuma / Odia – Class ${clsNum} (ସାହିତ୍ୟ)`,
      nativeTitle: `ସାହିତ୍ୟ ସୌରଭ – ଶ୍ରେଣୀ ${clsNum} (AP SCERT Border Medium)`,
      category: 'Language',
      bookLanguage: 'Odia',
      subjectTag: 'Tamil / Kannada / Odia',
      mediums: ['Odia Medium', 'English Medium'],
      chapters: [
        'Prachina & Adhunika Odia Kabita',
        'Odia Gadya, Short Stories & Cultural Essays',
        'Odia Byakarana: Sandhi, Samasa, Krudanta & Alankara',
        'Prabandha (Essays), Patra Likhana & Comprehension',
      ],
    },
    {
      id: `${tierId}-scert-maths`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Mathematics Textbook – Class ${clsNum} (Sem 1 & 2)`,
      nativeTitle: `గణిత శాస్త్రం · AP SCERT Class ${clsNum} Mathematics`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium', 'Tamil Medium', 'Kannada Medium', 'Odia Medium'],
      chapters: scertMathChapters[clsNum],
    },
  ];

  if (!isHigh) {
    scertBooks.push(
      {
        id: `${tierId}-scert-science`,
        tierId,
        board: 'AP SCERT',
        title: `AP SCERT General Science (Sem 1 & 2) – Class ${clsNum}`,
        nativeTitle: `సామాన్య శాస్త్రం · AP SCERT Class ${clsNum} Science`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'General Science',
        mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
        chapters:
          clsNum === 6
            ? [
                'Our Food & Components of Food',
                'Playing with Magnets & Rain: Where Does It Come From?',
                'What Do Animals Eat? & Habitat',
                'Separation of Substances & Materials and Things',
                'Parts of a Plant, Movement in Animals & Shadow/Light',
                'Simple Electric Circuits & Measurement of Motion',
              ]
            : [
                'Food Components, Acids and Bases',
                'Animal Fibre, Motion and Time & Heat Measurement',
                'Weather, Climate & Electricity/Electric Effects',
                'Air, Winds, Cyclones & Reflection of Light',
                'Nutrition in Plants, Respiration in Organisms & Water',
                'Reproduction in Plants, Seed Dispersal & Forests',
              ],
      },
      {
        id: `${tierId}-scert-social`,
        tierId,
        board: 'AP SCERT',
        title: `AP SCERT Social Studies (Sem 1 & 2) – Class ${clsNum}`,
        nativeTitle: `సాంఘిక శాస్త్రం · AP SCERT Class ${clsNum} Social`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
        chapters:
          clsNum === 6
            ? [
                'Our Earth in the Solar System, Globe & Maps',
                'Landforms of Andhra Pradesh & Early Civilisations',
                'Emergence of Kingdoms (Magadha, Mauryas, Satavahanas)',
                'Local Self-Government (Gram Panchayat & Municipality)',
                'Culture, Architecture & Religious Diversity of India',
              ]
            : [
                'Universe, Earth Interior, Atmosphere & Oceans',
                'Kakatiya Kingdom, Vijayanagara Empire & Mughals',
                'Bhakti & Sufi Movements + Andhra Heritage',
                'State Government, Road Safety & Markets Around Us',
              ],
      }
    );
  } else {
    scertBooks.push(
      {
        id: `${tierId}-scert-phys-sci`,
        tierId,
        board: 'AP SCERT',
        title: `AP SCERT Physical Science (Physics + Chemistry) – Class ${clsNum}`,
        nativeTitle: `భౌతిక రసాయన శాస్త్రం · AP SCERT Class ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Physical Science',
        mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
        chapters:
          clsNum === 8
            ? [
                'Force and Pressure & Friction',
                'Synthetic Fibres and Plastics & Metals and Non-Metals',
                'Sound, Coal and Petroleum & Combustion and Flame',
                'Chemical Effects of Electric Current & Reflection of Light',
              ]
            : clsNum === 9
            ? [
                'Motion, Laws of Motion & Gravitation (Physics)',
                'Matter Around Us, Atoms-Molecules & Atomic Structure (Chemistry)',
                'Floating Bodies, Work-Energy-Power & Sound',
              ]
            : [
                'Heat, Refraction at Plane/Curved Surfaces & Human Eye (Physics)',
                'Electric Current & Electromagnetism (Physics)',
                'Chemical Equations, Acids-Bases-Salts & Structure of Atom (Chemistry)',
                'Periodic Table, Chemical Bonding, Metallurgy & Carbon Compounds (Chemistry)',
              ],
      },
      {
        id: `${tierId}-scert-bio-sci`,
        tierId,
        board: 'AP SCERT',
        title: `AP SCERT Biological Science – Class ${clsNum}`,
        nativeTitle: `జీవ శాస్త్రం · AP SCERT Class ${clsNum} Biology`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Biological Science',
        mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
        chapters:
          clsNum === 8
            ? [
                'Crop Production & Management',
                'Microorganisms: Friend and Foe',
                'Conservation of Plants & Animals + Cell Structure',
                'Reproduction in Animals & Reaching the Age of Adolescence',
              ]
            : clsNum === 9
            ? [
                'Cell: Its Structure and Functions & Plant/Animal Tissues',
                'Plasma Membrane Transport & Diversity in Living Organisms',
                'Animal Behaviour, Soil Pollution & Biogeochemical Cycles',
              ]
            : [
                'Nutrition & Respiration (The Energy Producing System)',
                'Transportation (Circulatory System) & Excretion (Wastage Disposing)',
                'Coordination (Nervous & Endocrine) & Reproduction',
                'Coordination in Life Processes, Heredity & Our Environment',
              ],
      }
    );

    if (clsNum === 8) {
      scertBooks.push({
        id: `${tierId}-scert-social`,
        tierId,
        board: 'AP SCERT',
        title: 'AP SCERT Social Studies (History, Geography & Civics) – Class 8',
        nativeTitle: 'సాంఘిక శాస్త్రం · AP SCERT Class 8 Social Studies',
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
        chapters: [
          'How, When and Where & Colonialism in India / Andhra',
          'Revolt of 1857, Social Reformers (Kandukuri, Gurajada) & National Movement',
          'Resources: Land, Soil, Water, Minerals & Indian Agriculture',
          'Indian Constitution, Parliament, Judiciary & Marginalisation',
        ],
      });
    } else {
      // AP SCERT Class 9 & 10 follow the 4 separate Social Studies books
      scertBooks.push(
        {
          id: `${tierId}-scert-soc-history`,
          tierId,
          board: 'AP SCERT',
          title: `AP SCERT Social Studies: History (India & Contemporary World) – Class ${clsNum}`,
          nativeTitle: `చరిత్ర · AP SCERT Class ${clsNum} History`,
          category: 'Subject',
          bookLanguage: 'Multi-Medium',
          subjectTag: 'Social Studies',
          mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
          chapters:
            clsNum === 9
              ? [
                  'The French Revolution',
                  'Socialism in Europe and the Russian Revolution',
                  'Nazism and the Rise of Hitler',
                  'Forest Society, Colonialism & Pastoralists in the Modern World',
                ]
              : [
                  'The Rise of Nationalism in Europe',
                  'Nationalism in India & Andhra Freedom Movement',
                  'The Making of a Global World & Age of Industrialisation',
                  'Print Culture and the Modern World',
                ],
        },
        {
          id: `${tierId}-scert-soc-geo`,
          tierId,
          board: 'AP SCERT',
          title: `AP SCERT Social Studies: Geography (Contemporary India) – Class ${clsNum}`,
          nativeTitle: `భూగోళ శాస్త్రం · AP SCERT Class ${clsNum} Geography`,
          category: 'Subject',
          bookLanguage: 'Multi-Medium',
          subjectTag: 'Social Studies',
          mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
          chapters:
            clsNum === 9
              ? [
                  'India – Size and Location & Physical Features of India',
                  'Drainage (Himalayan & Peninsular Rivers incl. Godavari/Krishna)',
                  'Climate, Natural Vegetation & Population',
                ]
              : [
                  'Resources and Development & Forest/Wildlife Resources',
                  'Water Resources (Polavaram, Hirakud, Bhakra) & Agriculture',
                  'Minerals, Energy Resources, Manufacturing & Lifelines of Economy',
                ],
        },
        {
          id: `${tierId}-scert-soc-polity`,
          tierId,
          board: 'AP SCERT',
          title: `AP SCERT Social Studies: Political Science (Democratic Politics) – Class ${clsNum}`,
          nativeTitle: `పౌర / రాజనీతి శాస్త్రం · AP SCERT Class ${clsNum} Civics`,
          category: 'Subject',
          bookLanguage: 'Multi-Medium',
          subjectTag: 'Social Studies',
          mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
          chapters:
            clsNum === 9
              ? [
                  'What is Democracy? Why Democracy?',
                  'Constitutional Design & Electoral Politics',
                  'Working of Institutions & Democratic Rights',
                ]
              : [
                  'Power Sharing & Federalism in India',
                  'Gender, Religion and Caste',
                  'Political Parties & Outcomes of Democracy',
                ],
        },
        {
          id: `${tierId}-scert-soc-econ`,
          tierId,
          board: 'AP SCERT',
          title: `AP SCERT Social Studies: Economics – Class ${clsNum}`,
          nativeTitle: `అర్థశాస్త్రం · AP SCERT Class ${clsNum} Economics`,
          category: 'Subject',
          bookLanguage: 'Multi-Medium',
          subjectTag: 'Social Studies',
          mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
          chapters:
            clsNum === 9
              ? [
                  'The Story of Village Palampur',
                  'People as Resource & Poverty as a Challenge',
                  'Food Security in India (PDS & MSP)',
                ]
              : [
                  'Development & Sectors of the Indian Economy',
                  'Money and Credit (RBI, SHGs)',
                  'Globalisation and the Indian Economy & Consumer Rights',
                ],
        }
      );
    }

    scertBooks.push({
      id: `${tierId}-scert-cs`,
      tierId,
      board: 'AP SCERT',
      title: `AP SCERT Computer Science & ICT – Class ${clsNum}`,
      nativeTitle: `కంప్యూటర్ సైన్స్ & ICT · AP Class ${clsNum}`,
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Computer Science',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Binary Number System, Logic Gates & Hardware',
        'Operating Systems, Spreadsheets & Presentation Tools',
        'Algorithms, Flowcharts & Python / HTML Foundations',
        'Cyber Safety, Internet Protocols & Digital Literacy',
      ],
    });
  }

  // -------------------------
  // 2. NCERT BOOKS (SEPARATE)
  // -------------------------
  const ncertBooks: APBookSpec[] = [];

  if (clsNum === 6) {
    ncertBooks.push(
      {
        id: 'class-6-ncert-english',
        tierId,
        board: 'NCERT',
        title: 'NCERT Poorvi / Honeysuckle & A Pact with the Sun – Class 6 (English)',
        nativeTitle: 'NCERT पूर्वी / Honeysuckle Class 6 English',
        category: 'Language',
        bookLanguage: 'English',
        subjectTag: 'English',
        mediums: ['English Medium'],
        chapters: [
          'Fables & Folk Tales (A Bottle of Dew, The Raven & the Fox)',
          'Friendship, The Unlikely Best Friends & Culture/Tradition',
          'Nurturing Nature & Sports/Wellness Stories',
          'A Pact with the Sun: Tansen, The Monkey & the Crocodile',
        ],
      },
      {
        id: 'class-6-ncert-hindi',
        tierId,
        board: 'NCERT',
        title: 'NCERT Malhar / Vasant Bhag-1 & Bal Ramkatha – Class 6 (Hindi)',
        nativeTitle: 'NCERT मल्हार / वसंत भाग-1 व बाल रामकथा – कक्षा 6',
        category: 'Language',
        bookLanguage: 'Hindi',
        subjectTag: 'Hindi',
        mediums: ['Hindi Medium', 'English Medium'],
        chapters: [
          'Matrubhumi, Gol, Pehli Boond & Haar Ki Jeet (Malhar)',
          'Voh Chidiya Jo, Bachpan & Naadan Dost (Vasant-1)',
          'Bal Ramkatha: Avadhpuri mein Ram, Janakpur se Lanka',
        ],
      },
      {
        id: 'class-6-ncert-sanskrit',
        tierId,
        board: 'NCERT',
        title: 'NCERT Deepakam / Ruchira Prathamo Bhagah – Class 6 (Sanskrit)',
        nativeTitle: 'NCERT दीपकम् / रुचिरा प्रथमो भागः – कक्षा 6',
        category: 'Language',
        bookLanguage: 'Sanskrit',
        subjectTag: 'Sanskrit',
        mediums: ['Sanskrit', 'Hindi', 'English'],
        chapters: [
          'Shabda Parichaya (Akaranta Pulling/Striling/Napumsakling)',
          'Vrikshah, Samudratatah, Bakasya Pratikarah & Suktisthabakah',
          'Basic Dhatu Rupani (Lat Lakara) & Counting in Sanskrit',
        ],
      },
      {
        id: 'class-6-ncert-maths',
        tierId,
        board: 'NCERT',
        title: 'NCERT Ganita Prakash / Mathematics + Exemplar – Class 6',
        nativeTitle: 'NCERT गणित प्रकाश / गणित + प्रश्न प्रदर्शिका – कक्षा 6',
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Mathematics',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters: ncertMathChapters[6],
      },
      {
        id: 'class-6-ncert-science',
        tierId,
        board: 'NCERT',
        title: 'NCERT Curiosity / Science Textbook + Exemplar – Class 6',
        nativeTitle: 'NCERT जिज्ञासा / विज्ञान – कक्षा 6',
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'General Science',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters: [
          'The Wonderful World of Science & Diversity in the Living World',
          'Mindful Eating: A Path to a Healthy Body',
          'Exploring Magnets & Measurement of Length and Motion',
          'Materials Around Us, Temperature & States of Water',
          'Methods of Separation, Living Creatures & Nature’s Treasures',
        ],
      },
      {
        id: 'class-6-ncert-social',
        tierId,
        board: 'NCERT',
        title: 'NCERT Exploring Society: India and Beyond – Class 6 (Social Science)',
        nativeTitle: 'NCERT समाज का अध्ययन: भारत और उसके आगे – कक्षा 6',
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters: [
          'Locating Places on the Earth, Oceans and Continents & Landforms',
          'Timeline and Sources of History, India That Is Bharat & Harappan Civilisation',
          'India’s Cultural Roots, Family & Community',
          'Grassroots Democracy: Rural & Urban Local Governance + Economic Activities',
        ],
      }
    );
  } else if (clsNum === 7 || clsNum === 8) {
    ncertBooks.push(
      {
        id: `${tierId}-ncert-english`,
        tierId,
        board: 'NCERT',
        title:
          clsNum === 7
            ? 'NCERT Honeycomb & An Alien Hand – Class 7 (English)'
            : 'NCERT Honeydew & It So Happened – Class 8 (English)',
        nativeTitle:
          clsNum === 7
            ? 'NCERT Honeycomb & An Alien Hand (Class 7)'
            : 'NCERT Honeydew & It So Happened (Class 8)',
        category: 'Language',
        bookLanguage: 'English',
        subjectTag: 'English',
        mediums: ['English Medium'],
        chapters:
          clsNum === 7
            ? [
                'Honeycomb: Three Questions, A Gift of Chappals, Gopal & the Hilsa Fish',
                'Poetry: The Squirrel, The Rebel, Trees, Meadow Surprises',
                'An Alien Hand: The Tiny Teacher, Golu Grows a Nose, Chandni',
              ]
            : [
                'Honeydew: The Best Christmas Present, Tsunami, Glimpses of the Past',
                'Poetry: The Ant and the Cricket, Geography Lesson, The Duck & the Kangaroo',
                'It So Happened: How the Camel Got His Hump, Princess September, Jalebis',
              ],
      },
      {
        id: `${tierId}-ncert-hindi`,
        tierId,
        board: 'NCERT',
        title:
          clsNum === 7
            ? 'NCERT Vasant Bhag-2 & Bal Mahabharat Katha – Class 7 (Hindi)'
            : 'NCERT Vasant Bhag-3 & Bharat Ki Khoj – Class 8 (Hindi)',
        nativeTitle:
          clsNum === 7
            ? 'NCERT वसंत भाग-2 व बाल महाभारत – कक्षा 7'
            : 'NCERT वसंत भाग-3 व भारत की खोज – कक्षा 8',
        category: 'Language',
        bookLanguage: 'Hindi',
        subjectTag: 'Hindi',
        mediums: ['Hindi Medium', 'English Medium'],
        chapters:
          clsNum === 7
            ? [
                'Hum Panchhi Unmukt Gagan Ke, Himalaya Ki Betiyan, Kathputli',
                'Mithaiwala, Rahim Ke Dohe, Khanpan Ki Badalti Tasveer',
                'Bal Mahabharat Katha: Shantanu se Kurukshetra Yuddh',
              ]
            : [
                'Lakh Ki Chudiyan, Bus Ki Yatra, Deewanon Ki Hasti',
                'Bhagwan Ke Dakiye, Kabir Ki Sakhiyan, Sudama Charit',
                'Bharat Ki Khoj (Nehru): Indus Valley to Freedom Struggle',
              ],
      },
      {
        id: `${tierId}-ncert-sanskrit`,
        tierId,
        board: 'NCERT',
        title: `NCERT Ruchira Bhag-${clsNum - 5} – Class ${clsNum} (Sanskrit)`,
        nativeTitle: `NCERT रुचिरा भाग-${clsNum - 5} – कक्षा ${clsNum}`,
        category: 'Language',
        bookLanguage: 'Sanskrit',
        subjectTag: 'Sanskrit',
        mediums: ['Sanskrit', 'Hindi', 'English'],
        chapters: [
          'Subhashitani & Sadachara Verses',
          'Prose Lessons, Dialogues & Moral Fables',
          'Sanskrit Sandhi, Samasa, Pratyaya & Shabda/Dhatu Rupani',
        ],
      },
      {
        id: `${tierId}-ncert-maths`,
        tierId,
        board: 'NCERT',
        title: `NCERT Mathematics Textbook + Exemplar – Class ${clsNum}`,
        nativeTitle: `NCERT गणित + प्रश्न प्रदर्शिका – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Mathematics',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters: ncertMathChapters[clsNum],
      },
      {
        id: `${tierId}-ncert-science`,
        tierId,
        board: 'NCERT',
        title: `NCERT Science Textbook + Exemplar – Class ${clsNum}`,
        nativeTitle: `NCERT विज्ञान + प्रश्न प्रदर्शिका – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: clsNum === 7 ? 'General Science' : 'Physical Science',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 7
            ? [
                'Nutrition in Plants & Nutrition in Animals',
                'Heat, Acids, Bases and Salts & Physical/Chemical Changes',
                'Respiration in Organisms & Transportation in Animals and Plants',
                'Reproduction in Plants, Motion and Time',
                'Electric Current and its Effects, Light & Forests/Wastewater',
              ]
            : [
                'Crop Production & Microorganisms: Friend and Foe',
                'Coal and Petroleum & Combustion and Flame',
                'Conservation of Plants/Animals, Reproduction & Adolescence',
                'Force and Pressure, Friction & Sound',
                'Chemical Effects of Electric Current, Natural Phenomena & Light',
              ],
      },
      {
        id: `${tierId}-ncert-history`,
        tierId,
        board: 'NCERT',
        title: `NCERT Our Pasts-${clsNum === 7 ? 'II' : 'III'} (History) – Class ${clsNum}`,
        nativeTitle: `NCERT हमारे अतीत-${clsNum === 7 ? '2' : '3'} (इतिहास) – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 7
            ? [
                'Tracing Changes Through a Thousand Years',
                'Kings and Kingdoms, Delhi 12th–15th Century & The Mughals',
                'Tribes, Nomads, Devotional Paths to the Divine & 18th Century Formations',
              ]
            : [
                'From Trade to Territory & Ruling the Countryside',
                'Tribals, Dikus & When People Rebel (1857 and After)',
                'Civilising the Native, Women-Caste-Reform & National Movement (1870s–1947)',
              ],
      },
      {
        id: `${tierId}-ncert-geography`,
        tierId,
        board: 'NCERT',
        title:
          clsNum === 7
            ? 'NCERT Our Environment (Geography) – Class 7'
            : 'NCERT Resources and Development (Geography) – Class 8',
        nativeTitle:
          clsNum === 7
            ? 'NCERT हमारा पर्यावरण (भूगोल) – कक्षा 7'
            : 'NCERT संसाधन एवं विकास (भूगोल) – कक्षा 8',
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 7
            ? [
                'Environment, Inside Our Earth & Our Changing Earth',
                'Air (Atmosphere) & Water (Oceans/Tides)',
                'Human Environment Interactions (Tropical, Subtropical & Deserts)',
              ]
            : [
                'Resources & Land, Soil, Water, Natural Vegetation and Wildlife',
                'Agriculture (Major Crops & Types of Farming)',
                'Industries & Human Resources',
              ],
      },
      {
        id: `${tierId}-ncert-civics`,
        tierId,
        board: 'NCERT',
        title: `NCERT Social and Political Life-${clsNum === 7 ? 'II' : 'III'} (Civics) – Class ${clsNum}`,
        nativeTitle: `NCERT सामाजिक एवं राजनीतिक जीवन-${clsNum === 7 ? '2' : '3'} – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 7
            ? [
                'On Equality & Role of Government in Health',
                'How the State Government Works & Growing up as Boys and Girls',
                'Understanding Media, Markets Around Us & A Shirt in the Market',
              ]
            : [
                'The Indian Constitution & Understanding Secularism',
                'Parliament and the Making of Laws & The Judiciary',
                'Understanding Marginalisation, Public Facilities & Law/Social Justice',
              ],
      }
    );
  } else {
    // Classes 9 & 10 NCERT Separate Books
    const roman = clsNum === 9 ? 'I' : 'II';
    ncertBooks.push(
      {
        id: `${tierId}-ncert-eng-main`,
        tierId,
        board: 'NCERT',
        title:
          clsNum === 9
            ? 'NCERT Beehive (English Literature) – Class 9'
            : 'NCERT First Flight (English Literature) – Class 10',
        nativeTitle: `NCERT ${clsNum === 9 ? 'Beehive' : 'First Flight'} – Class ${clsNum}`,
        category: 'Language',
        bookLanguage: 'English',
        subjectTag: 'English',
        mediums: ['English Medium'],
        chapters:
          clsNum === 9
            ? [
                'The Fun They Had, The Sound of Music & The Little Girl',
                'A Truly Beautiful Mind, The Snake and the Mirror & My Childhood',
                'Reach for the Top, Kathmandu & If I Were You',
                'Poems: The Road Not Taken, Wind, Rain on the Roof, No Men Are Foreign',
              ]
            : [
                'A Letter to God, Nelson Mandela: Long Walk to Freedom & Two Stories About Flying',
                'From the Diary of Anne Frank, Glimpses of India & Mijbil the Otter',
                'Madam Rides the Bus, The Sermon at Benares & The Proposal',
                'Poems: Dust of Snow, Fire and Ice, Tiger in the Zoo, Trees, Fog',
              ],
      },
      {
        id: `${tierId}-ncert-eng-supp`,
        tierId,
        board: 'NCERT',
        title:
          clsNum === 9
            ? 'NCERT Moments (Supplementary English) – Class 9'
            : 'NCERT Footprints Without Feet (Supplementary English) – Class 10',
        nativeTitle: `NCERT ${clsNum === 9 ? 'Moments' : 'Footprints Without Feet'} – Class ${clsNum}`,
        category: 'Language',
        bookLanguage: 'English',
        subjectTag: 'English',
        mediums: ['English Medium'],
        chapters:
          clsNum === 9
            ? [
                'The Lost Child, Adventures of Toto & Iswaran the Storyteller',
                'In the Kingdom of Fools & The Happy Prince',
                'The Last Leaf, A House Is Not a Home & The Beggar',
              ]
            : [
                'A Triumph of Surgery, The Thief’s Story & The Midnight Visitor',
                'A Question of Trust, Footprints Without Feet & The Making of a Scientist',
                'The Necklace, Bholi & The Book That Saved the Earth',
              ],
      },
      {
        id: `${tierId}-ncert-hindi-kshitij`,
        tierId,
        board: 'NCERT',
        title: `NCERT Kshitij Bhag-${roman} & Kritika Bhag-${roman} (Hindi) – Class ${clsNum}`,
        nativeTitle: `NCERT क्षितिज-${roman} व कृतिका-${roman} – कक्षा ${clsNum}`,
        category: 'Language',
        bookLanguage: 'Hindi',
        subjectTag: 'Hindi',
        mediums: ['Hindi Medium', 'English Medium'],
        chapters:
          clsNum === 9
            ? [
                'Kshitij Kavya: Kabir, Laldyad, Raskhan, Makhanlal Chaturvedi',
                'Kshitij Gadya: Do Bailon Ki Katha (Premchand), Lhasa Ki Aur',
                'Kritika-I: Is Jal Pralay Mein, Mere Sang Ki Auratein, Reedh Ki Haddi',
              ]
            : [
                'Kshitij Kavya: Surdas Ke Pad, Ram-Lakshman-Parashuram Samvad, Utsah',
                'Kshitij Gadya: Netaji Ka Chashma, Balgobin Bhagat, Lakhnavi Andaz',
                'Kritika-II: Mata Ka Aanchal, Sana Sana Hath Jodi, Main Kyon Likhta Hun',
              ],
      },
      {
        id: `${tierId}-ncert-hindi-sparsh`,
        tierId,
        board: 'NCERT',
        title: `NCERT Sparsh Bhag-${roman} & Sanchayan Bhag-${roman} (Hindi) – Class ${clsNum}`,
        nativeTitle: `NCERT स्पर्श-${roman} व संचयन-${roman} – कक्षा ${clsNum}`,
        category: 'Language',
        bookLanguage: 'Hindi',
        subjectTag: 'Hindi',
        mediums: ['Hindi Medium', 'English Medium'],
        chapters: [
          'Sparsh Kavya Khand: Raidas, Rahim, Maithilisharan Gupt, Dinkar',
          'Sparsh Gadya Khand: Dukh Ka Adhikar, Everest, Bade Bhai Sahab',
          'Sanchayan Supplementary Stories & Moral Narratives',
        ],
      },
      {
        id: `${tierId}-ncert-sanskrit`,
        tierId,
        board: 'NCERT',
        title: `NCERT Shemushi Bhag-${roman} & Abhyaswaan Bhava – Class ${clsNum} (Sanskrit)`,
        nativeTitle: `NCERT शेमुषी भाग-${roman} व अभ्यासवान् भव – कक्षा ${clsNum}`,
        category: 'Language',
        bookLanguage: 'Sanskrit',
        subjectTag: 'Sanskrit',
        mediums: ['Sanskrit', 'Hindi', 'English'],
        chapters: [
          'Padya & Natya Lessons (Bharati Vasantagitih / Shuchiparyavaranam)',
          'Subhashitani, Budhirbalavati Sada & Janani Tulyavatsala',
          'Vyakaranavithi: Sandhi, Samasa, Pratyaya, Vachya & Anuchhed',
        ],
      },
      {
        id: `${tierId}-ncert-maths`,
        tierId,
        board: 'NCERT',
        title: `NCERT Mathematics Textbook + Exemplar – Class ${clsNum}`,
        nativeTitle: `NCERT गणित + प्रश्न प्रदर्शिका – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Mathematics',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters: ncertMathChapters[clsNum],
      },
      {
        id: `${tierId}-ncert-science`,
        tierId,
        board: 'NCERT',
        title: `NCERT Science Textbook + Exemplar (Physics, Chemistry, Biology) – Class ${clsNum}`,
        nativeTitle: `NCERT विज्ञान + प्रश्न प्रदर्शिका – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Physical Science',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 9
            ? [
                'Chemistry: Matter in Our Surroundings, Pure Matter, Atoms & Atomic Structure',
                'Biology: The Fundamental Unit of Life, Tissues & Improvement in Food Resources',
                'Physics: Motion, Force & Laws of Motion, Gravitation, Work-Energy & Sound',
              ]
            : [
                'Chemistry: Chemical Reactions, Acids-Bases-Salts, Metals/Non-Metals & Carbon Compounds',
                'Biology: Life Processes, Control-Coordination, Reproduction, Heredity & Environment',
                'Physics: Light (Reflection & Refraction), Human Eye, Electricity & Magnetic Effects',
              ],
      },
      {
        id: `${tierId}-ncert-history`,
        tierId,
        board: 'NCERT',
        title: `NCERT India and the Contemporary World-${roman} (History) – Class ${clsNum}`,
        nativeTitle: `NCERT भारत और समकालीन विश्व-${roman} (इतिहास) – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 9
            ? [
                'The French Revolution',
                'Socialism in Europe and the Russian Revolution',
                'Nazism and the Rise of Hitler',
                'Forest Society, Colonialism & Pastoralists in the Modern World',
              ]
            : [
                'The Rise of Nationalism in Europe',
                'Nationalism in India (Non-Cooperation, Civil Disobedience)',
                'The Making of a Global World & Age of Industrialisation',
                'Print Culture and the Modern World',
              ],
      },
      {
        id: `${tierId}-ncert-geo`,
        tierId,
        board: 'NCERT',
        title: `NCERT Contemporary India-${roman} (Geography) – Class ${clsNum}`,
        nativeTitle: `NCERT समकालीन भारत-${roman} (भूगोल) – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 9
            ? [
                'India – Size and Location & Physical Features of India',
                'Drainage, Climate, Natural Vegetation & Wildlife',
                'Population Distribution & Density',
              ]
            : [
                'Resources and Development, Forest & Wildlife + Water Resources',
                'Agriculture, Minerals and Energy Resources',
                'Manufacturing Industries & Lifelines of National Economy',
              ],
      },
      {
        id: `${tierId}-ncert-polity`,
        tierId,
        board: 'NCERT',
        title: `NCERT Democratic Politics-${roman} (Political Science) – Class ${clsNum}`,
        nativeTitle: `NCERT लोकतांत्रिक राजनीति-${roman} – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 9
            ? [
                'What is Democracy? Why Democracy? & Constitutional Design',
                'Electoral Politics & Working of Institutions',
                'Democratic Rights',
              ]
            : [
                'Power Sharing & Federalism',
                'Gender, Religion and Caste & Political Parties',
                'Outcomes of Democracy',
              ],
      },
      {
        id: `${tierId}-ncert-econ`,
        tierId,
        board: 'NCERT',
        title:
          clsNum === 9
            ? 'NCERT Economics – Class 9'
            : 'NCERT Understanding Economic Development – Class 10',
        nativeTitle: `NCERT अर्थशास्त्र / आर्थिक विकास की समझ – कक्षा ${clsNum}`,
        category: 'Subject',
        bookLanguage: 'Multi-Medium',
        subjectTag: 'Social Studies',
        mediums: ['English Medium', 'Hindi Medium', 'Urdu Medium'],
        chapters:
          clsNum === 9
            ? [
                'The Story of Village Palampur',
                'People as Resource',
                'Poverty as a Challenge & Food Security in India',
              ]
            : [
                'Development & Sectors of the Indian Economy',
                'Money and Credit',
                'Globalisation and the Indian Economy & Consumer Rights',
              ],
      }
    );
  }

  ncertBooks.push({
    id: `${tierId}-ncert-urdu`,
    tierId,
    board: 'NCERT',
    title:
      clsNum <= 8
        ? `NCERT Apni Zaban / Guldasta – Class ${clsNum} (Urdu)`
        : `NCERT Nawa-e-Urdu / Jaan Pahechan / Door-Paas – Class ${clsNum} (Urdu)`,
    nativeTitle: `NCERT اردو (جماعت ${clsNum})`,
    category: 'Language',
    bookLanguage: 'Urdu',
    subjectTag: 'Urdu',
    mediums: ['Urdu Medium'],
    chapters: [
      'Nazm, Hamd, Naat & Classic Urdu Ghazals',
      'Nasr: Afsane, Mazameen aur Sawaneh',
      'Urdu Qawaid, Mutaradif/Mutazad aur Insha Pardazi',
    ],
  });

  const gkBook: APBookSpec = {
    id: `${tierId}-ca`,
    tierId,
    board: 'Course',
    title: `Class ${clsNum} Current Affairs & Competitive Foundation`,
    nativeTitle: `కరెంట్ అఫైర్స్ · Class ${clsNum}`,
    category: 'Current Affairs',
    bookLanguage: 'Multi-Medium',
    subjectTag: 'Current Affairs',
    mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
    chapters: [
      'Andhra Pradesh Governance, Projects (Polavaram, Ports) & 26 Districts',
      'Indian Constitution, Supreme Court & Parliament Highlights',
      'ISRO Space Missions, Science Discoveries & Digital India',
      'Climate COP Summits, Ramsar Wetlands & Biodiversity',
      'National Economy, Sports & Global Summits (G20, BRICS)',
    ],
  };

  return [...scertBooks, ...ncertBooks, gkBook];
}

export const AP_BOOKS_CATALOG: Record<CurriculumTierId, APBookSpec[]> = {
  'class-1': primaryBooksForClass('class-1', 1),
  'class-2': primaryBooksForClass('class-2', 2),
  'class-3': primaryBooksForClass('class-3', 3),
  'class-4': primaryBooksForClass('class-4', 4),
  'class-5': primaryBooksForClass('class-5', 5),
  'class-6': upperPrimaryAndHighSchoolBooks('class-6', 6),
  'class-7': upperPrimaryAndHighSchoolBooks('class-7', 7),
  'class-8': upperPrimaryAndHighSchoolBooks('class-8', 8),
  'class-9': upperPrimaryAndHighSchoolBooks('class-9', 9),
  'class-10': upperPrimaryAndHighSchoolBooks('class-10', 10),
  intermediate: [
    {
      id: 'inter-english',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'BIEAP English Vol I & II (Prose, Poetry & Grammar)',
      nativeTitle: 'Intermediate 1st & 2nd Year English (AP Board)',
      category: 'Language',
      bookLanguage: 'English',
      subjectTag: 'English',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Prose Essays & Biographical Sketches (1st & 2nd Year)',
        'Poetry Selections & Critical Appreciation',
        'Short Stories & Supplementary Non-Detailed Texts',
        'Grammar: Parts of Speech, Articles, Prepositions, Tenses & Voice',
        'Phonetics, Dialogue Writing, Note-Making & Curriculum Vitae',
      ],
    },
    {
      id: 'inter-telugu',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Telugu Sahitya Manjari Vol I & II (BIEAP Telugu)',
      nativeTitle: 'తెలుగు సాహిత్య మంజరి (ఇంటర్ 1 & 2)',
      category: 'Language',
      bookLanguage: 'Telugu',
      subjectTag: 'Telugu',
      mediums: ['Telugu Medium', 'English Medium'],
      chapters: [
        'Prachina Kavitvam (Nannaya, Tikkana, Potana, Srinatha, Peddana)',
        'Adhunika Kavitvam (Gurajada, Sri Sri, Joshua, C. Narayana Reddy)',
        'Gadya Bhagam & Upavachakam',
        'Sandhulu, Samasalu, Chandas, Alankaralu & Anuvadam',
      ],
    },
    {
      id: 'inter-sanskrit',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Samskruta Sahitya Saurabham Vol I & II (BIEAP Sanskrit)',
      nativeTitle: 'संस्कृत साहित्य सौरभम् (Inter Sanskrit)',
      category: 'Language',
      bookLanguage: 'Sanskrit',
      subjectTag: 'Sanskrit',
      mediums: ['Telugu Medium', 'English Medium', 'Sanskrit'],
      chapters: [
        'Padya Bhagam (Valmiki Ramayana, Kalidasa Raghuvamsha)',
        'Gadya Bhagam & Upavachakam Dramas',
        'Sandhi Prakaranam, Shabda/Dhatu Rupani & Samasa',
        'Alankaras & Translation',
      ],
    },
    {
      id: 'inter-hindi',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Hindi Sahitya Mala & Vyakaran Vol I & II (BIEAP Hindi)',
      nativeTitle: 'हिन्दी साहित्य माला (Inter 1 & 2)',
      category: 'Language',
      bookLanguage: 'Hindi',
      subjectTag: 'Hindi',
      mediums: ['Hindi Medium', 'English Medium', 'Telugu Medium'],
      chapters: [
        'Prachin & Bhakti Kavya (Kabir, Sur, Tulsi, Mirabai)',
        'Adhunik Kavya (Prasad, Pant, Nirala, Dinkar)',
        'Gadya Sankalan & Ekanki',
        'Vyakaran: Sandhi, Samas, Alankar, Ras & Chhand',
      ],
    },
    {
      id: 'inter-urdu',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Urdu Adab & Qawaid Vol I & II (BIEAP Urdu)',
      nativeTitle: 'اردو ادب (انٹرمیڈیٹ سال اول و دوم)',
      category: 'Language',
      bookLanguage: 'Urdu',
      subjectTag: 'Urdu',
      mediums: ['Urdu Medium', 'English Medium'],
      chapters: [
        'Hamd, Naat, Qasida & Marsiya Selections',
        'Classical & Modern Ghazals (Mir, Ghalib, Iqbal, Faiz)',
        'Nasr: Dastan, Novel, Afsana & Khaka',
        'Ilm-e-Bayan, Ilm-e-Badi & Mazmoon Nigari',
      ],
    },
    {
      id: 'inter-maths',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Telugu Akademi Mathematics IA, IB, IIA & IIB (BIEAP MPC)',
      nativeTitle: 'గణితం IA, IB, IIA, IIB (Telugu Akademi)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (MPC)',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'IA: Functions, Matrices, Vectors & Trigonometric Equations',
        'IB: Locus, Straight Lines, 3D Geometry, Limits & Differentiation',
        'IIA: Complex Numbers, Quadratic Expressions, Permutations & Probability',
        'IIB: Circles, Parabola, Ellipse, Hyperbola & Definite Integration',
      ],
    },
    {
      id: 'inter-physics',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Telugu Akademi Physics Vol I & II (BIEAP MPC & BiPC)',
      nativeTitle: 'భౌతిక శాస్త్రం (Telugu Akademi Inter 1st & 2nd Year)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Physics I: Kinematics, Laws of Motion, Work-Energy, Rotation & Thermodynamics',
        'Physics II: Waves, Optics, Electrostatics, Current, Magnetism & Semiconductors',
      ],
    },
    {
      id: 'inter-chemistry',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Telugu Akademi Chemistry Vol I & II (BIEAP MPC & BiPC)',
      nativeTitle: 'రసాయన శాస్త్రం (Telugu Akademi Inter 1st & 2nd Year)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Chemistry',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Chemistry I: Atomic Structure, Bonding, Equilibrium, s/p-Block & Hydrocarbons',
        'Chemistry II: Solutions, Electrochemistry, Kinetics, d/f-Block, Aldehydes & Biomolecules',
      ],
    },
    {
      id: 'inter-bipc',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Telugu Akademi Botany & Zoology Vol I & II (BIEAP BiPC)',
      nativeTitle: 'వృక్ష & జంతు శాస్త్రం (Telugu Akademi BiPC)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Biology (Botany & Zoology)',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Botany I & II: Plant Kingdom, Anatomy, Photosynthesis, Genetics & Biotechnology',
        'Zoology I & II: Animal Diversity, Human Physiology, Immunity & Genetics',
      ],
    },
    {
      id: 'inter-cec-mec',
      tierId: 'intermediate',
      board: 'AP SCERT',
      title: 'Telugu Akademi Commerce, Accountancy, Economics, Civics & History (CEC/MEC/HEC)',
      nativeTitle: 'వాణిజ్య, అర్థ, పౌర & చరిత్ర శాస్త్రాలు (Inter)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Commerce & Economics (CEC/MEC)',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Accountancy I & II: Double Entry, Bank Reconciliation, Partnership & Company Accounts',
        'Commerce & Economics: Business Org, Banking, National Income & AP Economy',
        'Civics & History: Indian Constitution, Rights, Indian & AP History',
      ],
    },
    {
      id: 'inter-ncert-physics',
      tierId: 'intermediate',
      board: 'NCERT',
      title: 'NCERT Physics Class 11 & 12 (Part I & II)',
      nativeTitle: 'NCERT भौतिक विज्ञान – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics',
      mediums: ['English Medium', 'Hindi Medium'],
      chapters: [
        'Class 11 Part 1 & 2: Motion, Laws, Gravitation, Bulk Matter & Thermodynamics',
        'Class 12 Part 1 & 2: Electrostatics, Magnetism, Ray/Wave Optics & Dual Nature',
      ],
    },
    {
      id: 'inter-ncert-chemistry',
      tierId: 'intermediate',
      board: 'NCERT',
      title: 'NCERT Chemistry Class 11 & 12 (Part I & II)',
      nativeTitle: 'NCERT रसायन विज्ञान – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Chemistry',
      mediums: ['English Medium', 'Hindi Medium'],
      chapters: [
        'Class 11 Part 1 & 2: Structure of Atom, Thermodynamics, Redox & Hydrocarbons',
        'Class 12 Part 1 & 2: Electrochemistry, Kinetics, Aldehydes, Amines & Biomolecules',
      ],
    },
    {
      id: 'inter-ncert-maths',
      tierId: 'intermediate',
      board: 'NCERT',
      title: 'NCERT Mathematics Class 11 & 12 (Part I & II + Exemplar)',
      nativeTitle: 'NCERT गणित – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (MPC)',
      mediums: ['English Medium', 'Hindi Medium'],
      chapters: [
        'Class 11: Sets, Relations, Trigonometry, Conics, Limits & Derivatives',
        'Class 12: Matrices, Integrals, Differential Equations, Vectors & 3D Geometry',
      ],
    },
    {
      id: 'inter-ncert-biology',
      tierId: 'intermediate',
      board: 'NCERT',
      title: 'NCERT Biology Class 11 & 12',
      nativeTitle: 'NCERT जीव विज्ञान – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Biology (Botany & Zoology)',
      mediums: ['English Medium', 'Hindi Medium'],
      chapters: [
        'Class 11: Diversity, Structural Organisation, Cell Biology, Plant & Human Physiology',
        'Class 12: Reproduction, Genetics & Evolution, Biotechnology & Ecology',
      ],
    },
    {
      id: 'inter-ca',
      tierId: 'intermediate',
      board: 'Course',
      title: 'Intermediate Current Affairs & EAPCET / JEE / NEET Digest',
      nativeTitle: 'కరెంట్ అఫైర్స్ & పోటీ పరీక్షలు (Inter)',
      category: 'Current Affairs',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Current Affairs',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'India Semiconductor Mission, Quantum Tech & Space Milestones',
        'RBI Monetary Policy, GST, Union & AP State Economic Surveys',
        'Genome India, Pharma/Biotech Hubs & Renewable Energy Grids',
      ],
    },
    {
      id: 'iit-jee-physics',
      tierId: 'intermediate',
      board: 'IIT-JEE',
      title: 'IIT-JEE (Main & Advanced) Physics — Mechanics, Electrodynamics & Optics',
      nativeTitle: 'IIT-JEE భౌతిక శాస్త్రం · Advanced Problem-Solving Volume I & II',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics',
      mediums: ['English Medium', 'Hindi Medium', 'Telugu Medium'],
      chapters: [
        'Kinematics, Relative Motion, Newton’s Laws & Constraints',
        'Work-Energy-Power, Centre of Mass, Collisions & Rotational Dynamics',
        'Gravitation, Fluid Mechanics, SHM, Waves & Thermodynamics',
        'Electrostatics (Gauss Law), Capacitors, Current Electricity & Circuits',
        'Magnetism, Electromagnetic Induction (EMI), Alternating Current',
        'Ray Optics, Wave Optics (YDSE), Modern Physics & Error Analysis',
      ],
    },
    {
      id: 'iit-jee-chemistry',
      tierId: 'intermediate',
      board: 'IIT-JEE',
      title: 'IIT-JEE (Main & Advanced) Chemistry — Physical, Organic & Inorganic',
      nativeTitle: 'IIT-JEE రసాయన శాస్త్రం · Complete Concept & Mechanism Master',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Chemistry',
      mediums: ['English Medium', 'Hindi Medium', 'Telugu Medium'],
      chapters: [
        'Physical: Mole Concept, Atomic Structure, Gaseous State & Thermodynamics',
        'Physical: Chemical & Ionic Equilibrium, Electrochemistry & Chemical Kinetics',
        'Inorganic: Periodic Properties, VSEPR/MOT Bonding, Coordination Compounds & Qualitative Salt Analysis',
        'Organic: GOC, Stereochemistry (R/S, E/Z), Reaction Mechanisms (SN1/SN2/E1/E2)',
        'Organic: Hydrocarbons, Haloalkanes, Carbonyls (Aldol/Cannizzaro), Amines & Biomolecules',
      ],
    },
    {
      id: 'iit-jee-maths',
      tierId: 'intermediate',
      board: 'IIT-JEE',
      title: 'IIT-JEE (Main & Advanced) Mathematics — Algebra, Calculus, Conics & Vectors',
      nativeTitle: 'IIT-JEE గణితం · Differential/Integral Calculus & Coordinate Geometry',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (MPC)',
      mediums: ['English Medium', 'Hindi Medium', 'Telugu Medium'],
      chapters: [
        'Algebra: Quadratic Equations, Complex Numbers (De Moivre), Matrices, Determinants & Probability',
        'Trigonometry & Binomial Theorem, Sequences/Series (AM-GM-HM) & Permutations',
        'Coordinate Geometry: Straight Lines, Circles, Parabola, Ellipse & Hyperbola',
        'Differential Calculus: Functions, Limits, Continuity, Differentiability & Maxima/Minima',
        'Integral Calculus & Vectors: Definite Integrals (King/Queen Rules), Differential Equations & 3D Geometry',
      ],
    },
    {
      id: 'ap-eamcet-maths',
      tierId: 'intermediate',
      board: 'AP EAMCET',
      title: 'AP EAPCET / EAMCET Engineering Mathematics — Shortcuts & Ranker Textbook',
      nativeTitle: 'AP EAPCET (EAMCET) ఇంజనీరింగ్ గణితం · Telugu Akademi Aligned',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (MPC)',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Functions, Mathematical Induction, Matrices & Rank Shortcuts',
        'Vectors, Dot/Cross/Scalar Triple Products & 3D Direction Cosines',
        'Trigonometric Ratios, Hyperbolic Functions & Properties of Triangles',
        'Locus, Pair of Straight Lines, Circles & System of Circles (Radical Axis)',
        'Conic Sections, Partial Fractions, Definite Integrals & Numerical Methods',
      ],
    },
    {
      id: 'ap-eamcet-phys-chem',
      tierId: 'intermediate',
      board: 'AP EAMCET',
      title: 'AP EAPCET / EAMCET Physics & Chemistry (MPC + BiPC Integrated Guide)',
      nativeTitle: 'AP EAPCET (EAMCET) భౌతిక & రసాయన శాస్త్రం · 100% AP Inter Weightage',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Mechanics: Units, Vectors, Motion in a Plane, Work-Power-Energy & Rotational Motion',
        'Thermal & Wave Physics: Kinetic Theory, Doppler Effect, Optics & Ray Diagrams',
        'Electricity & Semiconductors: Kirchhoff Laws, Moving Charges, Logic Gates (AND/OR/NAND)',
        'Physical Chemistry: Solutions (Raoult Law), Electrochemistry (Nernst), Surface Chemistry',
        'Organic & Inorganic Chemistry: Named Reactions, Coordination Complexes & Polymers',
      ],
    },
    {
      id: 'ap-eamcet-bipc',
      tierId: 'intermediate',
      board: 'AP EAMCET',
      title: 'AP EAPCET / EAMCET Agriculture & Pharmacy (BiPC Botany + Zoology)',
      nativeTitle: 'AP EAPCET (EAMCET) వృక్ష & జంతు శాస్త్రం · BiPC Ranker Book',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Biology (Botany & Zoology)',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'Botany: Biological Classification, Plant Morphology, Anatomy & Transport in Plants',
        'Botany: Photosynthesis, Plant Growth Regulators, Mendel Genetics & Biotechnology',
        'Zoology: Animal Diversity, Structural Organisation, Locomotion & Neural Control',
        'Zoology: Human Reproduction, Genetics, Immune System & Applied Biology',
      ],
    },
  ],
  degree: [
    {
      id: 'deg-english',
      tierId: 'degree',
      board: 'Degree',
      title: 'APSCHE General English (Semesters 1–3: Communication & Literature)',
      nativeTitle: 'Degree Part-I General English (Sem 1–3)',
      category: 'Language',
      bookLanguage: 'English',
      subjectTag: 'English',
      mediums: ['English Medium'],
      chapters: [
        'Sem 1: Listening Skills, Phonetics, Speaking, Grammar & Soft Skills',
        'Sem 2: Reading Comprehension, Vocabulary, Poetry & Prose Appreciation',
        'Sem 3: Interview Skills, Resume Writing, Presentation & Group Discussion',
      ],
    },
    {
      id: 'deg-telugu',
      tierId: 'degree',
      board: 'Degree',
      title: 'APSCHE Second Language Telugu (సాహితీ సౌరభం – Sem 1–3)',
      nativeTitle: 'డిగ్రీ తెలుగు (సాహితీ సౌరభం – Sem 1–3)',
      category: 'Language',
      bookLanguage: 'Telugu',
      subjectTag: 'Telugu',
      mediums: ['Telugu Medium', 'English Medium'],
      chapters: [
        'Sem 1 Prachina Sahityam: Nannaya, Tikkana, Errana, Srinatha, Potana',
        'Sem 2 Prabandha & Adhunika Sahityam: Pingali Surana, Gurajada, Viswanatha',
        'Sem 3 Bhasha Shastram, Chandas, Alankaralu & Journalism/Translation',
      ],
    },
    {
      id: 'deg-sanskrit',
      tierId: 'degree',
      board: 'Degree',
      title: 'APSCHE Second Language Sanskrit (संस्कृत पारिजातम् – Sem 1–3)',
      nativeTitle: 'డిగ్రీ సంస్కృతం (संस्कृत पारिजातम् – Sem 1–3)',
      category: 'Language',
      bookLanguage: 'Sanskrit',
      subjectTag: 'Sanskrit',
      mediums: ['Telugu Medium', 'English Medium', 'Sanskrit'],
      chapters: [
        'Sem 1: Kavya & Stotra Sahitya (Kalidasa Kumarasambhava, Bharavi)',
        'Sem 2: Nataka & Gadya Sahitya (Bhasa, Bana)',
        'Sem 3: Alankara Shastra, Darshanas & Vyakarana',
      ],
    },
    {
      id: 'deg-hindi',
      tierId: 'degree',
      board: 'Degree',
      title: 'APSCHE Second Language Hindi (गद्य-पद्य संकलन – Sem 1–3)',
      nativeTitle: 'డిగ్రీ హిందీ (गद्य-पद्य संकलन – Sem 1–3)',
      category: 'Language',
      bookLanguage: 'Hindi',
      subjectTag: 'Hindi',
      mediums: ['Hindi Medium', 'English Medium', 'Telugu Medium'],
      chapters: [
        'Sem 1: Adikal, Bhaktikal Poetry & Hindi Gadya',
        'Sem 2: Chhayavad, Pragativad & Short Fiction',
        'Sem 3: Prayojanmulak Hindi, Rajbhasha & Anuvad',
      ],
    },
    {
      id: 'deg-urdu',
      tierId: 'degree',
      board: 'Degree',
      title: 'APSCHE Second Language Urdu (اردو ادب – Sem 1–3)',
      nativeTitle: 'ڈگری اردو (اردو ادب – Sem 1–3)',
      category: 'Language',
      bookLanguage: 'Urdu',
      subjectTag: 'Urdu',
      mediums: ['Urdu Medium', 'English Medium'],
      chapters: [
        'Sem 1: Classical Ghazal, Qasida & Urdu Nasr',
        'Sem 2: Modern Nazm, Afsana & Drama',
        'Sem 3: History of Urdu Literature & Journalism',
      ],
    },
    {
      id: 'deg-bsc-phys',
      tierId: 'degree',
      board: 'Degree',
      title: 'B.Sc Physical Sciences (Mathematics, Physics, Chemistry – Sem 1–6)',
      nativeTitle: 'B.Sc MPC / MPCs Core Textbooks',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Sem 1–2 Mathematics: Differential Equations, 3D Solid Geometry & Vector Calculus',
        'Sem 3–4 Mathematics: Group Theory, Rings, Real Analysis & Linear Algebra',
        'Sem 1–4 Physics: Mechanics, Waves/Oscillations, Wave Optics, Thermodynamics & Electromagnetism',
        'Sem 5–6 Physics & Chemistry: Quantum Mechanics, Solid State Physics, Coordination & Spectroscopy',
      ],
    },
    {
      id: 'deg-bsc-life',
      tierId: 'degree',
      board: 'Degree',
      title: 'B.Sc Life Sciences (Botany, Zoology, Biotechnology – Sem 1–6)',
      nativeTitle: 'B.Sc BZC / Biotechnology Core Textbooks',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Biology & Life Sciences',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Botany Sem 1–6: Microbial Diversity, Bryophytes/Pteridophytes, Plant Physiology & Genetics',
        'Zoology Sem 1–6: Invertebrates, Chordates, Cell Biology, Molecular Genetics & Immunology',
        'Biotechnology: Recombinant DNA Technology, PCR, Enzymes & Bioinformatics',
      ],
    },
    {
      id: 'deg-bcom',
      tierId: 'degree',
      board: 'Degree',
      title: 'B.Com Accounting, Finance, GST & Business Law (Sem 1–6)',
      nativeTitle: 'B.Com (General & Computer Applications)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'B.Com Accounting & Finance',
      mediums: ['English Medium', 'Telugu Medium'],
      chapters: [
        'Sem 1–2: Fundamentals of Financial Accounting & Business Economics',
        'Sem 3–4: Corporate Accounting (Ind-AS), Banking Theory & Business Statistics',
        'Sem 5–6: Cost & Management Accounting, Income Tax, GST Filing & Mercantile Law',
      ],
    },
    {
      id: 'deg-ba',
      tierId: 'degree',
      board: 'Degree',
      title: 'B.A Humanities (History, Economics, Political Science & AP Studies)',
      nativeTitle: 'B.A HEP / APPSC Group Foundation',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Social Studies (History/Polity/Econ)',
      mediums: ['English Medium', 'Telugu Medium', 'Urdu Medium'],
      chapters: [
        'History: Ancient/Medieval India & History of Andhra Desa (Satavahanas to 2014)',
        'Economics: Micro, Macro, Public Finance, Banking & AP Economic Development',
        'Political Science: Political Theory, Indian Constitution & Public Administration',
      ],
    },
    {
      id: 'deg-computing',
      tierId: 'degree',
      board: 'Degree',
      title: 'B.Tech / BCA / B.Sc Computer Science (Core Computing Syllabus)',
      nativeTitle: 'B.Tech / BCA / B.Sc Computing & Engineering Mathematics',
      category: 'Subject',
      bookLanguage: 'English',
      subjectTag: 'B.Tech / BCA Computing',
      mediums: ['English Medium'],
      chapters: [
        'Engineering Mathematics (M1–M4): Matrices, Laplace Transforms, Fourier Series & Probability',
        'Programming in C, Python & Object-Oriented Java',
        'Data Structures & Algorithms (Trees, Graphs, Dynamic Programming)',
        'DBMS (SQL, Normalization 1NF–BCNF), Operating Systems & Computer Networks',
      ],
    },
    {
      id: 'deg-ca',
      tierId: 'degree',
      board: 'Course',
      title: 'Degree Current Affairs, APPSC Group-2 & Analytical Skills',
      nativeTitle: 'కరెంట్ అఫైర్స్ & APPSC గ్రూప్ ఫౌండేషన్',
      category: 'Current Affairs',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Current Affairs',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'Digital Public Infrastructure (UPI, ONDC, DPDP Act)',
        'AP Industrial Corridors, Ports & AP Reorganisation',
        'Union Budget, RBI Policy & Quantitative Aptitude',
      ],
    },
  ],
  ncert: [
    {
      id: 'ncert-primary-mridang-sarangi',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Classes 1–5 English & Hindi (Mridang, Santoor, Sarangi, Veena)',
      nativeTitle: 'NCERT कक्षा 1–5 · मृदंग, सन्तूर, सारंगी व वीणा',
      category: 'Language',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'English',
      mediums: ['English', 'Hindi'],
      chapters: [
        'Class 1–2: Mridang (English) & Sarangi (Hindi)',
        'Class 3–5: Santoor / Marigold (English) & Veena / Rimjhim (Hindi)',
      ],
    },
    {
      id: 'ncert-primary-maths-evs',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Classes 1–5 Joyful Mathematics, Maths Mela & Our Wondrous World',
      nativeTitle: 'NCERT कक्षा 1–5 · आनंदमय गणित, गणित मेला व पर्यावरण',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Classes 1–2: Joyful Mathematics Vol 1 & 2',
        'Classes 3–5: Maths Mela / Math-Magic & Our Wondrous World / Looking Around EVS',
      ],
    },
    {
      id: 'ncert-6-8-maths-sci',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Classes 6–8 Ganita Prakash, Curiosity Science & Exploring Society',
      nativeTitle: 'NCERT कक्षा 6–8 · गणित, विज्ञान व सामाजिक विज्ञान',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Class 6: Ganita Prakash, Curiosity Science, Exploring Society: India & Beyond',
        'Class 7: NCERT Maths, Science, Our Pasts-II, Our Environment & Civics-II',
        'Class 8: NCERT Maths, Science, Our Pasts-III, Resources & Civics-III',
      ],
    },
    {
      id: 'ncert-9-10-all',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Classes 9–10 Maths, Science & 4 Social Science Books + Exemplar',
      nativeTitle: 'NCERT कक्षा 9–10 · गणित, विज्ञान, इतिहास, भूगोल, राजनीति व अर्थशास्त्र',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Mathematics + Exemplar (Real Numbers, Polynomials, Triangles, Trigonometry)',
        'Science + Exemplar (Chemical Reactions, Life Processes, Optics, Electricity)',
        'Social Science: India & Contemporary World, Contemporary India, Democratic Politics & Economics',
      ],
    },
    {
      id: 'ncert-physics',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Physics Part I & II (Classes 11 & 12)',
      nativeTitle: 'NCERT भौतिक विज्ञान – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Class 11: Kinematics, Rotational Motion, Gravitation, Thermodynamics & Waves',
        'Class 12: Electrostatics, Current, Magnetism, Optics & Modern Physics',
      ],
    },
    {
      id: 'ncert-chemistry',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Chemistry Part I & II (Classes 11 & 12)',
      nativeTitle: 'NCERT रसायन विज्ञान – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Chemistry (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Class 11: Atomic Structure, Equilibrium, Bonding, Thermodynamics & Hydrocarbons',
        'Class 12: Solutions, Electrochemistry, Kinetics, d/f-Block, Aldehydes & Biomolecules',
      ],
    },
    {
      id: 'ncert-biology',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Biology (Classes 11 & 12)',
      nativeTitle: 'NCERT जीव विज्ञान – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Biology (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Class 11: Plant Kingdom, Cell Cycle, Plant & Human Physiology',
        'Class 12: Genetics, Molecular DNA, Biotechnology & Ecology',
      ],
    },
    {
      id: 'ncert-maths',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Mathematics Part I & II + Exemplar (Classes 11 & 12)',
      nativeTitle: 'NCERT गणित – कक्षा 11 & 12',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Mathematics (6–12)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'Class 11: Sets, Trigonometry, Conic Sections, Limits & Probability',
        'Class 12: Matrices, Determinants, Calculus, Vectors & 3D Geometry',
      ],
    },
    {
      id: 'ncert-social',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Humanities: Themes in Indian History, Geography, Polity & Macro/Indian Eco (6–12)',
      nativeTitle: 'NCERT सामाजिक विज्ञान / मानविकी (6–12)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Social Science (History/Geo/Polity/Econ)',
      mediums: ['English', 'Hindi', 'Urdu'],
      chapters: [
        'History: Our Pasts I–III & Themes in Indian History Part I–III',
        'Geography: Contemporary India & Fundamentals of Physical/Human Geography',
        'Polity: Democratic Politics I–II & Indian Constitution at Work',
        'Economics: Indian Economic Development & Introductory Macroeconomics',
      ],
    },
    {
      id: 'ncert-hindi',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Hindi Textbooks (Vasant, Malhar, Kshitij, Kritika, Sparsh, Aroh & Antara)',
      nativeTitle: 'NCERT हिन्दी (कक्षा 6–12)',
      category: 'Language',
      bookLanguage: 'Hindi',
      subjectTag: 'Hindi',
      mediums: ['Hindi', 'English'],
      chapters: [
        'Classes 6–8: Malhar, Vasant Bhags 1–3, Bal Ramkatha & Bharat Ki Khoj',
        'Classes 9–10: Kshitij 1–2, Kritika 1–2, Sparsh 1–2 & Sanchayan',
        'Classes 11–12: Aroh, Vitan, Antara & Antral',
      ],
    },
    {
      id: 'ncert-english',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT English Textbooks (Poorvi, Honeydew, Beehive, First Flight, Flamingo)',
      nativeTitle: 'NCERT English (Classes 6–12)',
      category: 'Language',
      bookLanguage: 'English',
      subjectTag: 'English',
      mediums: ['English'],
      chapters: [
        'Classes 6–8: Poorvi/Honeysuckle, Honeycomb, Honeydew & It So Happened',
        'Classes 9–10: Beehive, Moments, First Flight & Footprints Without Feet',
        'Classes 11–12: Hornbill, Snapshots, Flamingo & Vistas',
      ],
    },
    {
      id: 'ncert-sanskrit',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Sanskrit Textbooks (Deepakam, Ruchira, Shemushi, Bhaswati & Shashwati)',
      nativeTitle: 'NCERT संस्कृत (कक्षा 6–12)',
      category: 'Language',
      bookLanguage: 'Sanskrit',
      subjectTag: 'Sanskrit',
      mediums: ['Sanskrit', 'Hindi', 'English'],
      chapters: [
        'Classes 6–8: Deepakam & Ruchira Parts 1–3',
        'Classes 9–10: Shemushi Parts 1–2, Abhyaswaan Bhava & Vyakaranavithi',
        'Classes 11–12: Bhaswati & Shashwati',
      ],
    },
    {
      id: 'ncert-urdu',
      tierId: 'ncert',
      board: 'NCERT',
      title: 'NCERT Urdu Textbooks (Apni Zaban, Jaan Pahechan, Nawa-e-Urdu, Gulistan-e-Adab)',
      nativeTitle: 'NCERT اردو (جماعت 6–12)',
      category: 'Language',
      bookLanguage: 'Urdu',
      subjectTag: 'Urdu',
      mediums: ['Urdu'],
      chapters: [
        'Classes 6–8: Apni Zaban, Guldasta & Jaan Pahechan',
        'Classes 9–10: Nawa-e-Urdu, Door-Paas & Sab Rang',
        'Classes 11–12: Gulistan-e-Adab, Nai Awaz & Dhanak',
      ],
    },
  ],
  neet: [
    {
      id: 'neet-biology',
      tierId: 'neet',
      board: 'NEET',
      title: 'NEET UG Biology Master (NCERT Class 11 & 12 Botany + Zoology)',
      nativeTitle: 'NEET UG जीव विज्ञान / జీవ శాస్త్రం (360 Marks / 50% Weightage)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Biology (Botany + Zoology)',
      mediums: ['English', 'Hindi', 'Telugu', 'Urdu', 'Tamil', 'Kannada', 'Odia'],
      chapters: [
        'Diversity in Living World, Biological Classification & Plant/Animal Kingdom',
        'Structural Organisation, Cell: The Unit of Life, Biomolecules & Cell Division',
        'Plant Physiology: Photosynthesis (C3/C4), Respiration (Glycolysis/Krebs) & PGRs',
        'Human Physiology: Breathing, Circulation, Excretion, Neural & Endocrine',
        'Genetics, Molecular Basis of Inheritance, Biotechnology & Ecology',
      ],
    },
    {
      id: 'neet-chemistry',
      tierId: 'neet',
      board: 'NEET',
      title: 'NEET UG Chemistry Master (Physical, Inorganic & Organic NCERT 11–12)',
      nativeTitle: 'NEET UG रसायन विज्ञान / రసాయన శాస్త్రం (180 Marks)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Chemistry',
      mediums: ['English', 'Hindi', 'Telugu', 'Urdu', 'Tamil', 'Kannada'],
      chapters: [
        'Mole Concept, Atomic Structure, Chemical Bonding & Thermodynamics',
        'Equilibrium, Electrochemistry & Chemical Kinetics',
        'Periodic Trends, p-Block, d & f-Block, Coordination Compounds',
        'GOC, Isomerism, Hydrocarbons, Haloalkanes, Alcohols, Aldehydes & Amines',
      ],
    },
    {
      id: 'neet-physics',
      tierId: 'neet',
      board: 'NEET',
      title: 'NEET UG Physics Master (Mechanics, Optics, Electrodynamics & Modern)',
      nativeTitle: 'NEET UG भौतिक विज्ञान / భౌతిక శాస్త్రం (180 Marks)',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Physics',
      mediums: ['English', 'Hindi', 'Telugu', 'Urdu', 'Tamil', 'Kannada'],
      chapters: [
        'Units & Dimensions, Kinematics, Laws of Motion, Work-Energy & Rotation',
        'Gravitation, Bulk Properties, Thermodynamics & Kinetic Theory',
        'SHM, Waves, Electrostatics, Capacitance & Current Electricity',
        'Magnetism, EMI, AC, Ray & Wave Optics, Modern Physics & Semiconductors',
      ],
    },
    {
      id: 'neet-ca',
      tierId: 'neet',
      board: 'Course',
      title: 'NEET Medical Science, Biotech & Health Current Affairs',
      nativeTitle: 'NEET · Biotech & Medical Updates',
      category: 'Current Affairs',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Current Affairs (Medical/Biotech)',
      mediums: ['English', 'Hindi', 'Telugu'],
      chapters: [
        'CRISPR-Cas9 Gene Therapy, mRNA Vaccines & Nobel Prize Discoveries',
        'Genome India Project, ICMR Public Health & Antimicrobial Resistance',
      ],
    },
  ],
  upsc: [
    {
      id: 'upsc-polity',
      tierId: 'upsc',
      board: 'Course',
      title: 'Indian Polity, Constitution & Governance (Laxmikanth + NCERT Constitution)',
      nativeTitle: 'UPSC GS-II · Polity & Governance',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Indian Polity & Governance',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'Historical Evolution, Preamble & Basic Structure Doctrine',
        'Fundamental Rights (Art 12–35), DPSPs & Fundamental Duties',
        'Parliament, State Legislatures, Federalism & Supreme Court',
        'Constitutional Bodies & Panchayati Raj (73rd/74th Amendments)',
      ],
    },
    {
      id: 'upsc-history',
      tierId: 'upsc',
      board: 'NCERT',
      title: 'History of India, Art & Culture (Old & New NCERTs + Spectrum)',
      nativeTitle: 'UPSC GS-I · History & Heritage',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'History & Art-Culture',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'Indus Valley, Vedic, Mauryan, Gupta & South Indian Kingdoms',
        'Indian Art, Temple Architecture (Nagara/Dravida/Vesara)',
        'Delhi Sultanate, Vijayanagara, Mughals & Bhakti-Sufi Movements',
        'Modern Freedom Struggle (1857–1947)',
      ],
    },
    {
      id: 'upsc-geo-env',
      tierId: 'upsc',
      board: 'NCERT',
      title: 'Geography, Environment & Ecology (NCERT 6–12 + Shankar IAS)',
      nativeTitle: 'UPSC GS-I & GS-III · Geography & Environment',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Indian & World Geography',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'Geomorphology, Climatology, Indian Monsoon, IOD & El Niño',
        'Indian Drainage, Soils, Agriculture & Critical Minerals',
        'Biodiversity Hotspots, WPA 1972, National Parks & Ramsar Sites',
      ],
    },
    {
      id: 'upsc-econ-sci',
      tierId: 'upsc',
      board: 'Course',
      title: 'Indian Economy, Science & Technology and CSAT',
      nativeTitle: 'UPSC GS-III & Prelims CSAT',
      category: 'Subject',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Indian Economy',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'Monetary Policy (RBI/MPC), Inflation, Banking & Fiscal Policy (FRBM)',
        'External Sector: BoP, Forex, FDI/FPI & Infrastructure',
        'Space (ISRO), Defence, Biotechnology, Quantum & CSAT Logic',
      ],
    },
    {
      id: 'upsc-ca',
      tierId: 'upsc',
      board: 'Course',
      title: 'UPSC 12-Month National, International & AP Current Affairs',
      nativeTitle: 'UPSC Prelims & Mains Current Affairs',
      category: 'Current Affairs',
      bookLanguage: 'Multi-Medium',
      subjectTag: 'Current Affairs (Prelims/Mains)',
      mediums: ['English', 'Telugu', 'Hindi', 'Urdu'],
      chapters: [
        'Supreme Court Constitutional Bench Judgments & Parliamentary Bills',
        '16th Finance Commission, Union Budget & Economic Survey Analysis',
        'Global Diplomacy (IMEC, QUAD, BRICS+, UNSC)',
      ],
    },
  ],
};

export function getBooksForTier(tierId: CurriculumTierId): APBookSpec[] {
  return AP_BOOKS_CATALOG[tierId] || [];
}

export function getAllBooks(): APBookSpec[] {
  return Object.values(AP_BOOKS_CATALOG).flat();
}

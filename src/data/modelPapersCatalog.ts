import {
  CurriculumTierId,
  ModelPaperQuestion,
  ModelPaperSection,
  ModelQuestionPaper,
} from '../types/study';
import { getBooksForTier } from './apBooksCatalog';
import { AP_CURRICULUM_TIERS } from './apSyllabus';

export const EXAM_PATTERN_OPTIONS = [
  'All Exam Patterns',
  'FA-1 / FA-2 (Formative)',
  'SA-1 (Half-Yearly)',
  'SA-2 / Annual Final',
  'SSC Public Exam (100 Marks)',
  'NCERT / CBSE Sample Paper',
  'NEET Mock (NTA Pattern)',
  'BIEAP Inter IPE Paper',
  'Degree Semester End (75M)',
  'UPSC Prelims / Mains Paper',
] as const;

export const CURATED_MODEL_PAPERS: ModelQuestionPaper[] = [
  {
    id: 'mp-c10-ssc-maths',
    tierId: 'class-10',
    subject: 'Mathematics',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC Class 10 Public Exam — Mathematics Model Paper',
    board: 'AP SCERT · SSC Public Examination',
    duration: '3 Hours 15 Minutes',
    maxMarks: 100,
    medium: 'English / Telugu Bilingual Pattern',
    generalInstructions: [
      '15 minutes are allotted exclusively for reading the question paper.',
      'Answer all questions in Sections I, II, and III; Section IV has internal choice.',
      'Draw neat graphs and labelled geometrical figures wherever required.',
    ],
    sections: [
      {
        title: 'Section I — Objective & Very Short Answer',
        instructions: 'Answer all 12 questions. Each question carries 1 mark.',
        totalMarks: 12,
        questions: [
          {
            number: 1,
            marks: 1,
            questionType: 'MCQ',
            question:
              'If the discriminant D = b² − 4ac of ax² + bx + c = 0 is zero, then the nature of the roots is:',
            options: [
              'Two distinct real roots',
              'Two equal real roots',
              'No real roots',
              'One positive and one negative root',
            ],
            modelAnswer:
              'B) Two equal real roots (both roots equal to −b / 2a).',
            markingTip: '1 mark for selecting the correct option.',
          },
          {
            number: 2,
            marks: 1,
            questionType: 'MCQ',
            question: 'The value of sin² 30° + cos² 30° is:',
            options: ['0', '1/2', '1', '√3/2'],
            modelAnswer: 'C) 1 (by the fundamental trigonometric identity sin²θ + cos²θ = 1).',
            markingTip: 'Direct identity application: 1 mark.',
          },
          {
            number: 3,
            marks: 1,
            questionType: 'Very Short Answer',
            question: 'Find the 10th term of the Arithmetic Progression 2, 7, 12, ...',
            modelAnswer: 'a = 2, d = 7 − 2 = 5. a₁₀ = a + 9d = 2 + 9(5) = 47.',
            markingTip: '½ mark for formula aₙ = a + (n−1)d, ½ mark for final answer 47.',
          },
        ],
      },
      {
        title: 'Section II — Short Answer Questions',
        instructions: 'Answer all questions. Each carries 2 marks.',
        totalMarks: 16,
        questions: [
          {
            number: 4,
            marks: 2,
            questionType: 'Short Answer',
            question:
              'Find the distance between the points A(2, 3) and B(4, 1) using the distance formula.',
            modelAnswer:
              'd = √[(x₂ − x₁)² + (y₂ − y₁)²] = √[(4 − 2)² + (1 − 3)²] = √[4 + 4] = √8 = 2√2 units.',
            markingTip: '1 mark for formula & substitution, 1 mark for simplified surd 2√2.',
          },
          {
            number: 5,
            marks: 2,
            questionType: 'Short Answer',
            question:
              'A die is thrown once. Find the probability of getting (i) a prime number and (ii) an even number.',
            modelAnswer:
              'Sample space S = {1, 2, 3, 4, 5, 6}, n(S) = 6.\n(i) Primes = {2, 3, 5} → P = 3/6 = 1/2.\n(ii) Even = {2, 4, 6} → P = 3/6 = 1/2.',
            markingTip: '1 mark each for identifying favourable outcomes and computing probability.',
          },
        ],
      },
      {
        title: 'Section III — Analytical Problems',
        instructions: 'Answer the following questions. Each carries 4 marks.',
        totalMarks: 32,
        questions: [
          {
            number: 6,
            marks: 4,
            questionType: 'Short Answer',
            question:
              'Prove that (sec θ − tan θ)² = (1 − sin θ) / (1 + sin θ).',
            modelAnswer:
              'LHS = (1/cos θ − sin θ/cos θ)² = (1 − sin θ)² / cos²θ = (1 − sin θ)² / (1 − sin²θ) = (1 − sin θ)² / [(1 − sin θ)(1 + sin θ)] = (1 − sin θ) / (1 + sin θ) = RHS.',
            markingTip: '1 mark converting to sin/cos, 2 marks substituting cos²θ = 1 − sin²θ, 1 mark cancellation.',
          },
        ],
      },
      {
        title: 'Section IV — Essay / Long Answer (Internal Choice)',
        instructions: 'Answer either (a) or (b). Each carries 8 marks.',
        totalMarks: 40,
        questions: [
          {
            number: 7,
            marks: 8,
            questionType: 'Essay / Long Answer',
            question:
              'State and prove Basic Proportionality Theorem (Thales Theorem). OR Draw the graph of p(x) = x² − x − 6 and find its zeroes.',
            modelAnswer:
              'BPT Proof: In △ABC, let DE ∥ BC intersect AB at D and AC at E. Join BE, CD; draw EN ⊥ AB and DM ⊥ AC.\nArea(△ADE)/Area(△BDE) = (½·AD·EN)/(½·DB·EN) = AD/DB.\nArea(△ADE)/Area(△CDE) = (½·AE·DM)/(½·EC·DM) = AE/EC.\nSince △BDE and △CDE lie on the same base DE and between same parallels DE ∥ BC, Area(△BDE) = Area(△CDE).\nHence AD/DB = AE/EC.',
            markingTip: '2M Given/To Prove/Figure, 2M Construction, 4M Step-by-step area proof.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-c10-ssc-ps',
    tierId: 'class-10',
    subject: 'Physical Science',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC Class 10 — Physical Science (Physics & Chemistry) Model Paper',
    board: 'AP SCERT · SSC Public Examination',
    duration: '2 Hours 45 Minutes',
    maxMarks: 50,
    medium: 'English / Telugu',
    generalInstructions: [
      'Physical Science carries 50 Marks (Part-A 40M + Part-B Objective 10M).',
      'Write balanced chemical equations and neat ray diagrams with arrows.',
    ],
    sections: [
      {
        title: 'Section I — Objective Bits (1 Mark Each)',
        instructions: 'Choose the most accurate option.',
        totalMarks: 10,
        questions: [
          {
            number: 1,
            marks: 1,
            questionType: 'MCQ',
            question: 'Which compound is used for setting fractured bones in hospitals?',
            options: [
              'Bleaching powder (CaOCl₂)',
              'Baking soda (NaHCO₃)',
              'Plaster of Paris (CaSO₄·½H₂O)',
              'Washing soda (Na₂CO₃·10H₂O)',
            ],
            modelAnswer: 'C) Plaster of Paris (CaSO₄·½H₂O), which sets to Gypsum with water.',
            markingTip: '1 mark.',
          },
          {
            number: 2,
            marks: 1,
            questionType: 'MCQ',
            question: 'The SI unit of Power of a Lens is:',
            options: ['Watt', 'Dioptre', 'Metre', 'Hertz'],
            modelAnswer: 'B) Dioptre (D = 1 / f in metres).',
            markingTip: '1 mark.',
          },
        ],
      },
      {
        title: 'Section II — Short Answer & Numericals (4 Marks Each)',
        instructions: 'Answer clearly with units and sign convention.',
        totalMarks: 16,
        questions: [
          {
            number: 3,
            marks: 4,
            questionType: 'Short Answer',
            question:
              'An object is placed 30 cm in front of a convex lens of focal length 20 cm. Find the image position and nature.',
            modelAnswer:
              'u = −30 cm, f = +20 cm.\nLens formula: 1/f = 1/v − 1/u → 1/v = 1/20 + 1/(−30) = (3 − 2)/60 = 1/60.\nv = +60 cm. Magnification m = v/u = 60/(−30) = −2.\nImage is real, inverted, and magnified (formed 60 cm behind the lens).',
            markingTip: '1M Sign convention, 1M formula, 1M calculation v=+60 cm, 1M nature.',
          },
        ],
      },
      {
        title: 'Section III — Essay Questions (8 Marks Each)',
        instructions: 'Explain mechanism with chemical equations or circuit laws.',
        totalMarks: 24,
        questions: [
          {
            number: 4,
            marks: 8,
            questionType: 'Essay / Long Answer',
            question:
              'Explain Bohr’s atomic model and Quantum Numbers (n, l, m, s), OR derive the equivalent resistance formula for three resistors connected in parallel.',
            modelAnswer:
              'In parallel combination, potential difference V is the same across R₁, R₂, R₃, and total current I = I₁ + I₂ + I₃.\nBy Ohm’s Law: I = V/R_eq, I₁ = V/R₁, I₂ = V/R₂, I₃ = V/R₃.\nV/R_eq = V(1/R₁ + 1/R₂ + 1/R₃) → 1/R_eq = 1/R₁ + 1/R₂ + 1/R₃.',
            markingTip: '2M Circuit diagram, 2M current division rule, 4M algebraic derivation.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-c10-ssc-bio',
    tierId: 'class-10',
    subject: 'Biological Science',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC Class 10 — Biological Science Model Paper',
    board: 'AP SCERT · SSC Public Examination',
    duration: '2 Hours 45 Minutes',
    maxMarks: 50,
    medium: 'English / Telugu',
    generalInstructions: [
      'Draw neat labelled diagrams (Chloroplast, Heart, Nephron, Neuron) wherever asked.',
    ],
    sections: [
      {
        title: 'Section I — Objective Questions',
        instructions: 'Answer all questions.',
        totalMarks: 10,
        questions: [
          {
            number: 1,
            marks: 1,
            questionType: 'MCQ',
            question: 'Which enzyme in saliva begins starch digestion in the mouth?',
            options: ['Pepsin', 'Ptyalin (Salivary amylase)', 'Trypsin', 'Lipase'],
            modelAnswer: 'B) Ptyalin (Salivary amylase) converts starch to maltose.',
          },
        ],
      },
      {
        title: 'Section II — Essay & Diagram Questions',
        instructions: 'Provide crisp physiological steps and labels.',
        totalMarks: 40,
        questions: [
          {
            number: 2,
            marks: 8,
            questionType: 'Essay / Long Answer',
            question:
              'Describe the structure of a Nephron and explain the stages of urine formation.',
            modelAnswer:
              'Structure: Malpighian body (Bowman’s capsule + Glomerulus) followed by PCT, Loop of Henle, DCT, and Collecting Duct.\nStages: (1) Glomerular ultrafiltration, (2) Tubular reabsorption (glucose, amino acids, water in PCT), (3) Tubular secretion (H⁺, K⁺, urea into DCT), (4) Concentration of urine under ADH.',
            markingTip: '4M Diagram & parts, 4M four sequential stages of urine formation.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-c10-ssc-telugu',
    tierId: 'class-10',
    subject: 'Telugu',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC 10వ తరగతి — తెలుగు ప్రథమ భాష నమూనా ప్రశ్నపత్రం (100 మార్కులు)',
    board: 'AP SCERT · SSC Public Examination',
    duration: '3 Hours 15 Minutes',
    maxMarks: 100,
    medium: 'Telugu',
    generalInstructions: [
      'ప్రశ్నపత్రాన్ని చదువుకోవడానికి 15 నిమిషాలు మరియు రాయడానికి 3 గంటల సమయం ఉంటుంది.',
      'అక్షర దోషాలు లేకుండా స్పష్టమైన చేతివ్రాతతో జవాబులు రాయండి.',
    ],
    sections: [
      {
        title: 'విభాగం I — అవగాహన – ప్రతిస్పందన (పద్యం, గద్యం)',
        instructions: 'ఇచ్చిన పద్యం ప్రతిపదార్థం రాయండి & ప్రశ్నలకు జవాబులివ్వండి.',
        totalMarks: 32,
        questions: [
          {
            number: 1,
            marks: 8,
            questionType: 'Essay / Long Answer',
            question:
              'కింది పద్యాలలో ఒకదానికి ప్రతిపదార్థ తాత్పర్యాలు రాయండి: "తల్లిదండ్రులపై దయలేని పుత్రుండు..." లేదా శతక మధురిమ నుండి ఒక పద్యం.',
            modelAnswer:
              'కవి పరిచయం + ప్రతిపదార్థం (ప్రతి పదానికి సరియైన అర్థం) + తాత్పర్యం (సంపూర్ణ భావం) క్రమపద్ధతిలో రాయాలి.',
            markingTip: '2 మార్కులు కవి/పాఠం, 4 మార్కులు ప్రతిపదార్థం, 2 మార్కులు తాత్పర్యం.',
          },
        ],
      },
      {
        title: 'విభాగం II — వ్యక్తీకరణ – సృజనాత్మకత & భాషాంశాలు (సంధులు, సమాసాలు, ఛందస్సు)',
        instructions: 'వ్యాకరణ అంశాలకు ఖచ్చితమైన సూత్రం మరియు విగ్రహవాక్యం రాయండి.',
        totalMarks: 68,
        questions: [
          {
            number: 2,
            marks: 1,
            questionType: 'MCQ',
            question: '“రామాలయం” ఏ సంధికి ఉదాహరణ?',
            options: ['గుణ సంధి', 'సవర్ణదీర్ఘ సంధి', 'వృద్ధి సంధి', 'యణాదేశ సంధి'],
            modelAnswer: 'B) సవర్ణదీర్ఘ సంధి (రామ + ఆలయం = రామాలయం).',
          },
          {
            number: 3,
            marks: 1,
            questionType: 'MCQ',
            question: '“త్రిలోకాలు” అనే పదంలో సమాసం ఏది?',
            options: ['ద్వంద్వ సమాసం', 'ద్విగు సమాసం', 'బహువ్రీహి', 'అవ్యయీభావం'],
            modelAnswer: 'B) ద్విగు సమాసం (మూడు అను సంఖ్యగల లోకాలు — సంఖ్యా పూర్వం ద్విగువు).',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-c10-ssc-hindi',
    tierId: 'class-10',
    subject: 'Hindi',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC कक्षा 10 — द्वितीय भाषा हिन्दी आदर्श प्रश्नपत्र (100 अंक)',
    board: 'AP SCERT · SSC Public Examination',
    duration: '3 Hours 15 Minutes',
    maxMarks: 100,
    medium: 'Hindi',
    generalInstructions: [
      'सभी खंडों के उत्तर क्रमानुसार और शुद्ध वर्तनी में लिखें।',
    ],
    sections: [
      {
        title: 'भाग I — व्याकरण और अपठित गद्यांश',
        instructions: 'सही विकल्प चुनें तथा संधि-समास स्पष्ट करें।',
        totalMarks: 30,
        questions: [
          {
            number: 1,
            marks: 1,
            questionType: 'MCQ',
            question: '“हिमालय” शब्द का सही संधि-विच्छेद और भेद क्या है?',
            options: [
              'हिमा + लय (गुण संधि)',
              'हिम + आलय (दीर्घ संधि)',
              'हिम् + आलय (व्यंजन संधि)',
              'हिम + लय (वृद्धि संधि)',
            ],
            modelAnswer: 'B) हिम + आलय (दीर्घ स्वर संधि: अ + आ = आ)।',
          },
          {
            number: 2,
            marks: 8,
            questionType: 'Essay / Long Answer',
            question:
              'प्रधानाचार्य को पाँच दिन के अवकाश के लिए औपचारिक प्रार्थना पत्र लिखिए अथवा "जल संरक्षण" पर निबंध लिखिए।',
            modelAnswer:
              'पत्र प्रारूप: सेवा में, श्रीमान प्रधानाचार्य महोदय, विद्यालय का नाम, विषय (5 दिन के अवकाश हेतु), महोदय, मुख्य विषयवस्तु, सधन्यवाद, आपका आज्ञाकारी छात्र/छात्रा, दिनांक।',
            markingTip: '2 अंक प्रारूप, 4 अंक विषयवस्तु व भाषा शुद्धता, 2 अंक समापन।',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-c10-ssc-social',
    tierId: 'class-10',
    subject: 'Social Studies',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC Class 10 — Social Studies Model Question Paper',
    board: 'AP SCERT · SSC Public Examination',
    duration: '3 Hours 15 Minutes',
    maxMarks: 100,
    medium: 'English / Telugu',
    generalInstructions: [
      'India and World outline map pointing is compulsory in Section IV.',
    ],
    sections: [
      {
        title: 'Section I & II — Objective & Short Answer',
        instructions: 'Answer precisely with historical dates and economic terms.',
        totalMarks: 28,
        questions: [
          {
            number: 1,
            marks: 1,
            questionType: 'MCQ',
            question: 'Who became the first Chief Minister of Andhra State on 1 October 1953?',
            options: [
              'Potti Sriramulu',
              'Tanguturi Prakasam Pantulu',
              'Neelam Sanjiva Reddy',
              'Kasu Brahmananda Reddy',
            ],
            modelAnswer: 'B) Tanguturi Prakasam Pantulu (Kurnool was the first capital).',
          },
          {
            number: 2,
            marks: 4,
            questionType: 'Short Answer',
            question: 'Distinguish between Himalayan Rivers and Peninsular Rivers.',
            modelAnswer:
              'Himalayan (Indus, Ganga, Brahmaputra): Perennial (fed by melting snow + rain), form meanders & deep gorges.\nPeninsular (Godavari, Krishna, Kaveri): Seasonal/rain-fed, flow through broad shallow valleys in hard plateau rock, form fertile east-coast deltas.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-c10-ssc-english',
    tierId: 'class-10',
    subject: 'English',
    examPattern: 'SSC Public Exam (100 Marks)',
    title: 'AP SSC Class 10 — English Paper (100 Marks)',
    board: 'AP SCERT · SSC Public Examination',
    duration: '3 Hours 15 Minutes',
    maxMarks: 100,
    medium: 'English',
    generalInstructions: [
      'Section A: Reading Comprehension (30M), Section B: Grammar & Vocabulary (40M), Section C: Creative Expression (30M).',
    ],
    sections: [
      {
        title: 'Section B — Grammar & Transformation',
        instructions: 'Rewrite as directed.',
        totalMarks: 40,
        questions: [
          {
            number: 1,
            marks: 2,
            questionType: 'Short Answer',
            question: 'Combine using a non-defining relative clause: "Nick Vujicic is a motivational speaker. He was born without limbs."',
            modelAnswer: 'Nick Vujicic, who was born without limbs, is a motivational speaker.',
            markingTip: 'Commas around the non-defining relative clause are required for full 2 marks.',
          },
          {
            number: 2,
            marks: 10,
            questionType: 'Essay / Long Answer',
            question:
              'Write a biographical sketch of Dr. A.P.J. Abdul Kalam or draft a Speech on "Digital Literacy & Youth".',
            modelAnswer:
              'Include formal greeting, clear thematic paragraphs, concrete examples from India’s digital and scientific progress, and strong concluding call to action.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-ncert-sample',
    tierId: 'ncert',
    subject: 'Physics (6–12)',
    examPattern: 'NCERT / CBSE Sample Paper',
    title: 'NCERT / CBSE Sample Question Paper — Science & Physics (80 Marks)',
    board: 'NCERT / CBSE Board Pattern',
    duration: '3 Hours',
    maxMarks: 80,
    medium: 'English / Hindi',
    generalInstructions: [
      'Section A (20 MCQs / Assertion-Reason × 1M), Section B (6 VSA × 2M), Section C (7 SA × 3M), Section D (3 LA × 5M), Section E (3 Case-Based × 4M).',
    ],
    sections: [
      {
        title: 'Section A — MCQ & Assertion-Reason',
        instructions: 'Select the best option.',
        totalMarks: 20,
        questions: [
          {
            number: 1,
            marks: 1,
            questionType: 'MCQ',
            question:
              'Assertion (A): Blue colour of clear sky is due to Rayleigh scattering.\nReason (R): Shorter wavelengths (blue) scatter much more strongly than red light.',
            options: [
              'Both A and R are true, and R is the correct explanation of A',
              'Both A and R are true, but R is not the correct explanation of A',
              'A is true, R is false',
              'A is false, R is true',
            ],
            modelAnswer: 'A) Both A and R are true and R explains A (scattering ∝ 1/λ⁴).',
          },
        ],
      },
      {
        title: 'Section E — Case-Study Questions',
        instructions: 'Analyze the scenario and answer all sub-parts.',
        totalMarks: 12,
        questions: [
          {
            number: 2,
            marks: 4,
            questionType: 'Case Study',
            question:
              'A household connects two 40 W LED lamps and a 1000 W iron in parallel across 220 V mains. (a) Why are appliances wired in parallel? (b) Find total current drawn.',
            modelAnswer:
              '(a) Parallel wiring gives every appliance full 220 V and independent switching without affecting others.\n(b) Total Power P = 40 + 40 + 1000 = 1080 W. Current I = P / V = 1080 / 220 ≈ 4.91 A.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-neet-mock',
    tierId: 'neet',
    subject: 'Biology (Botany + Zoology)',
    examPattern: 'NEET Mock (NTA Pattern)',
    title: 'NEET UG NTA Pattern Mock Paper — Biology, Physics & Chemistry (720 Marks)',
    board: 'NTA NEET UG Medical Entrance',
    duration: '3 Hours 20 Minutes',
    maxMarks: 720,
    medium: 'English / Multilingual',
    generalInstructions: [
      '180 Compulsory MCQs out of 200 questions (+4 for correct, −1 for wrong answer).',
      'Biology: 90 Questions (360M), Physics: 45 Questions (180M), Chemistry: 45 Questions (180M).',
    ],
    sections: [
      {
        title: 'Biology & Chemistry High-Yield Section (+4 / −1)',
        instructions: 'Choose the exact NCERT-verified statement.',
        totalMarks: 16,
        questions: [
          {
            number: 1,
            marks: 4,
            questionType: 'MCQ',
            question: 'In Kranz anatomy of C₄ plants, RuBisCO is exclusively localized in:',
            options: [
              'Mesophyll chloroplasts',
              'Bundle sheath chloroplasts',
              'Epidermal guard cells',
              'Companion cells of phloem',
            ],
            modelAnswer:
              'B) Bundle sheath chloroplasts (PEPcase fixes CO₂ first in mesophyll cells, preventing photorespiration).',
          },
          {
            number: 2,
            marks: 4,
            questionType: 'MCQ',
            question: 'Which immunoglobulin is abundant in colostrum and protects infants passively?',
            options: ['IgG', 'IgM', 'IgA', 'IgE'],
            modelAnswer: 'C) IgA (secretory antibody in colostrum and mucosal secretions).',
          },
          {
            number: 3,
            marks: 4,
            questionType: 'MCQ',
            question: 'The correct order of SN1 reactivity of alkyl halides is:',
            options: [
              'Methyl > 1° > 2° > 3°',
              '3° > 2° > 1° > Methyl',
              '2° > 3° > 1° > Methyl',
              '1° > 2° > 3° > Methyl',
            ],
            modelAnswer:
              'B) 3° > 2° > 1° > Methyl (governed by carbocation stability via hyperconjugation).',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-inter-ipe',
    tierId: 'intermediate',
    subject: 'Mathematics (MPC)',
    examPattern: 'BIEAP Inter IPE Paper',
    title: 'AP BIEAP Intermediate IPE — Mathematics Model Question Paper (75 Marks)',
    board: 'Board of Intermediate Education AP (BIEAP)',
    duration: '3 Hours',
    maxMarks: 75,
    medium: 'English / Telugu',
    generalInstructions: [
      'Section A: 10 × 2M = 20M (All compulsory). Section B: 5 × 4M = 20M (out of 7). Section C: 5 × 7M = 35M (out of 7).',
    ],
    sections: [
      {
        title: 'Section A — Very Short Answer (10 × 2 = 20 Marks)',
        instructions: 'Answer all questions.',
        totalMarks: 20,
        questions: [
          {
            number: 1,
            marks: 2,
            questionType: 'Very Short Answer',
            question: 'Find the derivative of f(x) = eˣ sin x with respect to x.',
            modelAnswer: 'Using product rule: f′(x) = eˣ cos x + eˣ sin x = eˣ(sin x + cos x).',
          },
        ],
      },
      {
        title: 'Section C — Long Answer (7 Marks Each)',
        instructions: 'Show complete steps and substitutions.',
        totalMarks: 35,
        questions: [
          {
            number: 2,
            marks: 7,
            questionType: 'Essay / Long Answer',
            question:
              'Evaluate ∫₀^(π/2) [sinⁿx / (sinⁿx + cosⁿx)] dx using properties of definite integrals.',
            modelAnswer:
              'Let I = ∫₀^(π/2) [sinⁿx / (sinⁿx + cosⁿx)] dx. Applying ∫₀ᵃ f(x)dx = ∫₀ᵃ f(a−x)dx:\nI = ∫₀^(π/2) [cosⁿx / (cosⁿx + sinⁿx)] dx.\nAdding both: 2I = ∫₀^(π/2) 1 dx = π/2 ⇒ I = π/4.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-degree-sem',
    tierId: 'degree',
    subject: 'B.Tech / BCA Computing',
    examPattern: 'Degree Semester End (75M)',
    title: 'APSCHE UG Degree Semester-End — Data Structures & DBMS Model Paper (75 Marks)',
    board: 'APSCHE / AP State Universities',
    duration: '3 Hours',
    maxMarks: 75,
    medium: 'English',
    generalInstructions: [
      'Section A: Answer any 5 out of 8 short questions (5 × 5 = 25M).',
      'Section B: Answer 5 essay questions choosing one from each Unit (5 × 10 = 50M).',
    ],
    sections: [
      {
        title: 'Section A — Short Answer (5 × 5 = 25 Marks)',
        instructions: 'Answer precisely with examples.',
        totalMarks: 25,
        questions: [
          {
            number: 1,
            marks: 5,
            questionType: 'Short Answer',
            question: 'Explain the 4 necessary Coffman conditions for Deadlock in Operating Systems.',
            modelAnswer:
              '1. Mutual Exclusion (non-shareable resources)\n2. Hold and Wait (holding resource while requesting another)\n3. No Preemption (resources cannot be forcibly taken)\n4. Circular Wait (closed cycle of processes waiting on each other).',
          },
        ],
      },
      {
        title: 'Section B — Unit Essays (5 × 10 = 50 Marks)',
        instructions: 'Include schema diagrams or step-by-step trace.',
        totalMarks: 50,
        questions: [
          {
            number: 2,
            marks: 10,
            questionType: 'Essay / Long Answer',
            question:
              'Explain Database Normalization from 1NF through 2NF, 3NF, and BCNF with an example relation.',
            modelAnswer:
              '1NF: Atomic columns, no repeating groups. 2NF: Full functional dependency on entire primary key (removes partial dependencies). 3NF: Removes transitive dependencies (non-key → non-key). BCNF: Every determinant X in X → Y must be a superkey.',
          },
        ],
      },
    ],
  },
  {
    id: 'mp-upsc-gs',
    tierId: 'upsc',
    subject: 'Indian Polity & Governance',
    examPattern: 'UPSC Prelims / Mains Paper',
    title: 'UPSC CSE Prelims GS-I & Mains Answer Framework Model Paper',
    board: 'UPSC Civil Services Examination',
    duration: '2 Hours (Prelims) / 3 Hours (Mains)',
    maxMarks: 200,
    medium: 'English / Hindi / Multilingual',
    generalInstructions: [
      'Prelims MCQs carry 2 marks each with 1/3rd negative marking (−0.66).',
      'Mains questions test analytical balance: Intro + Constitutional Articles + Challenges + Way Forward.',
    ],
    sections: [
      {
        title: 'Part A — Prelims Analytical Multiple Choice',
        instructions: 'Evaluate all statements carefully.',
        totalMarks: 4,
        questions: [
          {
            number: 1,
            marks: 2,
            questionType: 'MCQ',
            question:
              'With reference to a Money Bill (Article 110) in India, consider:\n1. It can be introduced in either House.\n2. Rajya Sabha cannot amend or reject it.\n3. The Speaker’s certification is final.\nWhich statements are correct?',
            options: ['1 and 2 only', '2 and 3 only', '1 and 3 only', '1, 2 and 3'],
            modelAnswer:
              'B) 2 and 3 only (Statement 1 is incorrect: Money Bills can ONLY be introduced in the Lok Sabha with the President’s prior recommendation).',
          },
        ],
      },
      {
        title: 'Part B — Mains GS Essay (250 Words)',
        instructions: 'Structure in Intro → Body → Conclusion.',
        totalMarks: 15,
        questions: [
          {
            number: 2,
            marks: 15,
            questionType: 'Essay / Long Answer',
            question:
              'Cooperative federalism in India works best when fiscal devolution and state capacity move hand-in-hand. Discuss with reference to the 16th Finance Commission and GST Council.',
            modelAnswer:
              'Intro: Define cooperative federalism (Art 246, 7th Schedule, GST Council Art 279A).\nBody: Mention Finance Commission vertical/horizontal devolution formulas, CSS flexibility, and municipal/panchayat 73rd–74th Amendment capacity.\nWay Forward: Strengthen Inter-State Council, predictable GST compensation principles, and local revenue mobilization.',
          },
        ],
      },
    ],
  },
];

function getDefaultPatternForTier(tierId: CurriculumTierId): string {
  if (tierId === 'class-10') return 'SSC Public Exam (100 Marks)';
  if (tierId === 'ncert') return 'NCERT / CBSE Sample Paper';
  if (tierId === 'neet') return 'NEET Mock (NTA Pattern)';
  if (tierId === 'intermediate') return 'BIEAP Inter IPE Paper';
  if (tierId === 'degree') return 'Degree Semester End (75M)';
  if (tierId === 'upsc') return 'UPSC Prelims / Mains Paper';
  if (
    tierId === 'class-1' ||
    tierId === 'class-2' ||
    tierId === 'class-3' ||
    tierId === 'class-4' ||
    tierId === 'class-5'
  ) {
    return 'SA-2 / Annual Final';
  }
  return 'SA-1 (Half-Yearly)';
}

function getTimingAndMarks(tierId: CurriculumTierId, pattern: string): { duration: string; maxMarks: number } {
  if (pattern.includes('FA-1')) return { duration: '45 Minutes', maxMarks: 25 };
  if (pattern.includes('SA-1')) {
    const isPrimary = ['class-1', 'class-2', 'class-3', 'class-4', 'class-5'].includes(tierId);
    return { duration: isPrimary ? '2 Hours' : '2 Hours 45 Minutes', maxMarks: isPrimary ? 50 : 80 };
  }
  if (pattern.includes('SA-2')) {
    const isPrimary = ['class-1', 'class-2', 'class-3', 'class-4', 'class-5'].includes(tierId);
    return { duration: isPrimary ? '2 Hours 30 Minutes' : '3 Hours', maxMarks: isPrimary ? 50 : 80 };
  }
  if (pattern.includes('SSC')) return { duration: '3 Hours 15 Minutes', maxMarks: 100 };
  if (pattern.includes('NCERT')) return { duration: '3 Hours', maxMarks: 80 };
  if (pattern.includes('NEET')) return { duration: '3 Hours 20 Minutes', maxMarks: 180 };
  if (pattern.includes('IPE')) return { duration: '3 Hours', maxMarks: 75 };
  if (pattern.includes('Degree')) return { duration: '3 Hours', maxMarks: 75 };
  if (pattern.includes('UPSC')) return { duration: '2 Hours', maxMarks: 200 };
  return { duration: '2 Hours 30 Minutes', maxMarks: 80 };
}

function buildDynamicSubjectPaper(
  tierId: CurriculumTierId,
  subject: string,
  pattern: string
): ModelQuestionPaper {
  const spec = AP_CURRICULUM_TIERS[tierId];
  const tierBooks = getBooksForTier(tierId);
  const { duration, maxMarks } = getTimingAndMarks(tierId, pattern);

  const tierTitle =
    tierId === 'class-10'
      ? 'Class 10 (SSC)'
      : tierId.startsWith('class-')
      ? `Class ${tierId.replace('class-', '')}`
      : tierId.toUpperCase();

  const matchingBook = tierBooks.find(
    (b) =>
      b.subjectTag?.toLowerCase() === subject.toLowerCase() ||
      b.bookLanguage.toLowerCase() === subject.toLowerCase() ||
      (subject.toLowerCase().includes(b.bookLanguage.toLowerCase()) &&
        b.bookLanguage !== 'Multi-Medium')
  );

  const unit1 = spec.bands[1]?.unitTitle || spec.bands[0].unitTitle;
  const unit2 = spec.bands[4]?.unitTitle || spec.bands[2].unitTitle;
  const unit3 = spec.bands[7]?.unitTitle || spec.bands[5].unitTitle;
  const chap1 = matchingBook?.chapters[0] || unit1;
  const chap2 = matchingBook?.chapters[Math.min(2, (matchingBook?.chapters.length || 1) - 1)] || unit2;
  const chap3 = matchingBook?.chapters[Math.min(4, (matchingBook?.chapters.length || 1) - 1)] || unit3;

  const isPrimary = ['class-1', 'class-2', 'class-3', 'class-4', 'class-5'].includes(tierId);

  const secAQuestions: ModelPaperQuestion[] = [
    {
      number: 1,
      marks: 1,
      questionType: 'MCQ',
      question: `[${subject} · ${tierTitle}] Which of the following core syllabus units forms the foundation in "${chap1}"?`,
      options: [
        `${unit1} concepts and definitions`,
        'Unrelated advanced postgraduate derivations',
        'Only memorized dates without meaning',
        'None of the prescribed units',
      ],
      modelAnswer: `A) ${unit1} concepts and definitions from ${matchingBook?.title || spec.board}.`,
      markingTip: '1 mark for accurate foundational recognition.',
    },
    {
      number: 2,
      marks: 1,
      questionType: 'MCQ',
      question: `In ${tierTitle} ${subject}, applying concepts from "${chap2}" helps solve:`,
      options: [
        `Real-life and exam problems linked to ${unit2}`,
        'Only non-syllabus trivia',
        'Questions without units or rules',
        'Skipped exercises',
      ],
      modelAnswer: `A) Real-life and exam problems linked to ${unit2}.`,
    },
    {
      number: 3,
      marks: 2,
      questionType: 'Very Short Answer',
      question: `Define two key terms or rules from "${chap1}" in ${subject} and give one textbook example each.`,
      modelAnswer: `State two accurate definitions/grammar or science rules from ${chap1} (${spec.bands[0].syllabusTopics}) paired with clear worked examples.`,
      markingTip: '1 mark per definition + example.',
    },
  ];

  const secBQuestions: ModelPaperQuestion[] = [
    {
      number: 4,
      marks: isPrimary ? 4 : 5,
      questionType: 'Short Answer',
      question: `Explain the main concept or principle covered in "${chap2}" with a neat step-by-step example or diagram.`,
      modelAnswer: `Write the structured principle from ${chap2} (${unit2}), label any diagram/table cleanly, and verify with a sample worked application.`,
      markingTip: 'Half marks for principle/formula, half marks for example or diagram.',
    },
    {
      number: 5,
      marks: isPrimary ? 4 : 5,
      questionType: 'Short Answer',
      question: `Compare and contrast two important methods, rules, or properties studied in "${chap3}".`,
      modelAnswer: `Present 4 clear side-by-side comparison points covering definitions, examples, and exam applications from ${chap3}.`,
    },
  ];

  const secCQuestions: ModelPaperQuestion[] = [
    {
      number: 6,
      marks: isPrimary ? 8 : 10,
      questionType: 'Essay / Long Answer',
      question: `Comprehensive Assessment (${unit3}): Explain the complete concept from "${chap3}", derive or illustrate the core rule, and solve an application problem.`,
      modelAnswer: `Structure into:\n1. Introduction & Core Definition (${chap3})\n2. Step-by-Step Rule / Derivation / Grammar Format\n3. Worked Exam Illustration & Conclusion (${spec.bands[8]?.syllabusTopics || unit3}).`,
      markingTip: 'Award marks proportionally for structure, accuracy, and neat presentation.',
    },
  ];

  const sections: ModelPaperSection[] = [
    {
      title: 'Section I — Objective & Very Short Answer',
      instructions: 'Answer all questions clearly.',
      totalMarks: Math.round(maxMarks * 0.25),
      questions: secAQuestions,
    },
    {
      title: 'Section II — Short Answer & Concept Application',
      instructions: 'Show steps, grammar forms, or neat labelled sketches.',
      totalMarks: Math.round(maxMarks * 0.35),
      questions: secBQuestions,
    },
    {
      title: 'Section III — Long Answer / Essay (Internal Choice)',
      instructions: 'Write comprehensive, well-structured answers.',
      totalMarks: maxMarks - Math.round(maxMarks * 0.25) - Math.round(maxMarks * 0.35),
      questions: secCQuestions,
    },
  ];

  return {
    id: `mp-auto-${tierId}-${subject.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${pattern.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    tierId,
    subject,
    examPattern: pattern,
    title: `${tierTitle} ${subject} — ${pattern} Model Paper`,
    board: spec.board,
    duration,
    maxMarks,
    medium: matchingBook ? matchingBook.mediums.join(' / ') : 'English / Telugu',
    generalInstructions: [
      `Based strictly on ${spec.board} prescribed blueprint (${matchingBook?.title || subject}).`,
      `Read every section instruction carefully before answering; manage time for all ${maxMarks} marks.`,
      'Use neat diagrams, formulas, or clean handwriting for full step marking.',
    ],
    sections,
  };
}

export function getModelPapersForTier(
  tierId: CurriculumTierId,
  subjectFilter = 'All Subjects',
  patternFilter = 'All Exam Patterns'
): ModelQuestionPaper[] {
  const spec = AP_CURRICULUM_TIERS[tierId];
  const curated = CURATED_MODEL_PAPERS.filter((p) => p.tierId === tierId);

  const defaultPattern =
    patternFilter !== 'All Exam Patterns'
      ? patternFilter
      : getDefaultPatternForTier(tierId);

  // Build papers for every subject in the tier so no class/subject is ever empty
  const combined: ModelQuestionPaper[] = [...curated];

  const subjectsToBuild =
    subjectFilter !== 'All Subjects' && spec.subjects.includes(subjectFilter)
      ? [subjectFilter]
      : spec.subjects.filter((s) => !s.toLowerCase().includes('current affairs'));

  for (const subj of subjectsToBuild) {
    const hasExactCurated = curated.some(
      (p) =>
        p.subject.toLowerCase() === subj.toLowerCase() &&
        (patternFilter === 'All Exam Patterns' || p.examPattern === patternFilter)
    );
    if (!hasExactCurated) {
      combined.push(buildDynamicSubjectPaper(tierId, subj, defaultPattern));
    }
  }

  // For Class 1–10 AP SCERT, when "All Exam Patterns" is chosen and a specific subject is picked,
  // also offer FA-1/FA-2 and SA-1/SA-2 variants so all school exams are covered!
  if (
    tierId.startsWith('class-') &&
    patternFilter === 'All Exam Patterns' &&
    subjectFilter !== 'All Subjects' &&
    spec.subjects.includes(subjectFilter)
  ) {
    const extraPatterns = ['FA-1 / FA-2 (Formative)', 'SA-1 (Half-Yearly)', 'SA-2 / Annual Final'];
    for (const pat of extraPatterns) {
      if (!combined.some((p) => p.subject === subjectFilter && p.examPattern === pat)) {
        combined.push(buildDynamicSubjectPaper(tierId, subjectFilter, pat));
      }
    }
  }

  return combined.filter((p) => {
    const matchesSubject =
      subjectFilter === 'All Subjects' ||
      p.subject.toLowerCase() === subjectFilter.toLowerCase();
    const matchesPattern =
      patternFilter === 'All Exam Patterns' || p.examPattern === patternFilter;
    return matchesSubject && matchesPattern;
  });
}

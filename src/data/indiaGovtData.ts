export const LAST_UPDATED_DATE = 'December 10, 2026';

export interface OfficialSourceLink {
  id: string;
  label: string;
  url: string;
  descriptionEn: string;
  descriptionTe: string;
}

export const OFFICIAL_SOURCES: OfficialSourceLink[] = [
  {
    id: 'india-gov',
    label: 'india.gov.in',
    url: 'https://www.india.gov.in',
    descriptionEn: 'National Portal of India — Union ministries, Constitution, Parliament & citizen services',
    descriptionTe: 'భారత జాతీయ పోర్టల్ — కేంద్ర మంత్రిత్వ శాఖలు, రాజ్యాంగం, పార్లమెంట్ & పౌర సేవలు',
  },
  {
    id: 'president',
    label: 'presidentofindia.gov.in',
    url: 'https://www.presidentofindia.gov.in',
    descriptionEn: 'Official portal of the President of India — Rashtrapati Bhavan',
    descriptionTe: 'భారత రాష్ట్రపతి అధికారిక పోర్టల్ — రాష్ట్రపతి భవన్',
  },
  {
    id: 'pmindia',
    label: 'pmindia.gov.in',
    url: 'https://www.pmindia.gov.in',
    descriptionEn: 'Official portal of the Prime Minister of India & Union Cabinet',
    descriptionTe: 'భారత ప్రధానమంత్రి & కేంద్ర మంత్రిమండలి అధికారిక పోర్టల్',
  },
  {
    id: 'sansad',
    label: 'sansad.in',
    url: 'https://sansad.in',
    descriptionEn: 'Digital Sansad — Parliament of India (Lok Sabha & Rajya Sabha)',
    descriptionTe: 'డిజిటల్ సంసద్ — భారత పార్లమెంట్ (లోక్‌సభ & రాజ్యసభ)',
  },
  {
    id: 'eci',
    label: 'eci.gov.in',
    url: 'https://www.eci.gov.in',
    descriptionEn: 'Election Commission of India — Elections, voter services & party registry',
    descriptionTe: 'భారత ఎన్నికల సంఘం — ఎన్నికలు, ఓటరు సేవలు & పార్టీల సమాచారం',
  },
  {
    id: 'upsc',
    label: 'upsc.gov.in',
    url: 'https://www.upsc.gov.in',
    descriptionEn: 'Union Public Service Commission — IAS, IPS, IFoS, IFS & Central Services',
    descriptionTe: 'యూపీఎస్‌సీ — ఐఏఎస్, ఐపీఎస్, ఐఎఫ్‌ఓఎస్, ఐఎఫ్ఎస్ & కేంద్ర సర్వీసులు',
  },
  {
    id: 'ap-gov',
    label: 'ap.gov.in',
    url: 'https://www.ap.gov.in',
    descriptionEn: 'Official Portal of the Government of Andhra Pradesh',
    descriptionTe: 'ఆంధ్రప్రదేశ్ ప్రభుత్వ అధికారిక పోర్టల్',
  },
  {
    id: 'cse-ap',
    label: 'cse.ap.gov.in',
    url: 'https://cse.ap.gov.in',
    descriptionEn: 'Commissioner of School Education, Andhra Pradesh (DEO & MEO administration)',
    descriptionTe: 'పాఠశాల విద్యా శాఖ కమిషనర్, ఆంధ్రప్రదేశ్ (DEO & MEO పాలన)',
  },
  {
    id: 'cdma-ap',
    label: 'cdma.ap.gov.in',
    url: 'https://cdma.ap.gov.in',
    descriptionEn: 'Commissioner & Director of Municipal Administration, Andhra Pradesh',
    descriptionTe: 'పురపాలక పరిపాలన కమిషనర్, ఆంధ్రప్రదేశ్',
  },
];

export interface PoliticalTopic {
  id: string;
  titleEn: string;
  titleTe: string;
  badgeEn: string;
  badgeTe: string;
  articlesRef: string;
  summaryEn: string;
  summaryTe: string;
  pointsEn: string[];
  pointsTe: string[];
  currentOfficeNoteEn?: string;
  currentOfficeNoteTe?: string;
  sourceLabel: string;
  sourceUrl: string;
}

export const POLITICAL_SYSTEM_TOPICS: PoliticalTopic[] = [
  {
    id: 'president',
    titleEn: 'President of India',
    titleTe: 'భారత రాష్ట్రపతి',
    badgeEn: 'Head of State',
    badgeTe: 'దేశాధినేత',
    articlesRef: 'Articles 52 – 62 (Constitution of India)',
    summaryEn:
      'The President is the constitutional Head of State and Supreme Commander of the Indian Armed Forces. Executive actions of the Union are taken in the President’s name.',
    summaryTe:
      'భారత రాష్ట్రపతి దేశ రాజ్యాంగ అధినేత మరియు భారత సాయుధ దళాల సుప్రీం కమాండర్. కేంద్ర ప్రభుత్వ కార్యనిర్వాహక చర్యలన్నీ రాష్ట్రపతి పేరుతో జరుగుతాయి.',
    pointsEn: [
      'Elected indirectly by an Electoral College of elected MPs (Lok Sabha & Rajya Sabha) and elected MLAs of States & UTs (Delhi, Puducherry).',
      'Term of office is 5 years; bills passed by Parliament become Acts after Presidential assent (Article 111).',
      'Appoints the Prime Minister, Union Ministers, Governors, Chief Justice & Judges of Supreme Court/High Courts, CAG, and Chief Election Commissioner.',
      'Holds legislative, executive, judicial (clemency under Article 72), and emergency powers exercised on Union Cabinet advice.',
    ],
    pointsTe: [
      'లోక్‌సభ, రాజ్యసభ ఎంపీలు మరియు రాష్ట్ర/కేంద్రపాలిత అసెంబ్లీల ఎన్నికైన ఎమ్మెల్యేల ఎలక్టోరల్ కాలేజీ ద్వారా పరోక్షంగా ఎన్నికవుతారు.',
      'పదవీకాలం 5 సంవత్సరాలు. పార్లమెంట్ ఆమోదించిన బిల్లులు రాష్ట్రపతి ఆమోదంతో (ఆర్టికల్ 111) చట్టాలుగా మారుతాయి.',
      'ప్రధానమంత్రి, కేంద్ర మంత్రులు, గవర్నర్లు, సుప్రీంకోర్టు & హైకోర్టు న్యాయమూర్తులు, కాగ్, ప్రధాన ఎన్నికల కమిషనర్‌ను నియమిస్తారు.',
      'కేంద్ర మంత్రిమండలి సలహా మేరకు కార్యనిర్వాహక, శాసన, క్షమాభిక్ష (ఆర్టికల్ 72), మరియు అత్యవసర అధికారాలు కలిగి ఉంటారు.',
    ],
    currentOfficeNoteEn: 'Current (15th President): Smt. Droupadi Murmu (assumed office July 25, 2022).',
    currentOfficeNoteTe: 'ప్రస్తుత (15వ) రాష్ట్రపతి: శ్రీమతి ద్రౌపది ముర్ము (జులై 25, 2022 నుండి).',
    sourceLabel: 'presidentofindia.gov.in',
    sourceUrl: 'https://www.presidentofindia.gov.in',
  },
  {
    id: 'vice-president',
    titleEn: 'Vice President of India',
    titleTe: 'భారత ఉపరాష్ట్రపతి',
    badgeEn: 'Ex-Officio Chairman of Rajya Sabha',
    badgeTe: 'రాజ్యసభ ఎక్స్-అఫీషియో చైర్మన్',
    articlesRef: 'Articles 63 – 71',
    summaryEn:
      'The Vice President holds the second-highest constitutional office in India and serves as the Ex-Officio Chairman (presiding officer) of the Rajya Sabha.',
    summaryTe:
      'ఉపరాష్ట్రపతి భారతదేశంలో రెండవ అత్యున్నత రాజ్యాంగ పదవిని కలిగి ఉంటారు మరియు రాజ్యసభ ఎక్స్-అఫీషియో చైర్మన్‌గా వ్యవహరిస్తారు.',
    pointsEn: [
      'Elected by an Electoral College consisting of members of both Lok Sabha and Rajya Sabha (proportional representation, single transferable vote).',
      'Term is 5 years; presides over Rajya Sabha sessions, maintains House decorum, and decides points of order.',
      'Acts as President during any temporary vacancy due to resignation, removal, death, or absence of the President.',
    ],
    pointsTe: [
      'లోక్‌సభ మరియు రాజ్యసభ సభ్యులందరితో కూడిన ఎలక్టోరల్ కాలేజీ ద్వారా ఏకైక బదిలీ ఓటు విధానంలో ఎన్నికవుతారు.',
      'పదవీకాలం 5 సంవత్సరాలు. రాజ్యసభ సమావేశాలకు అధ్యక్షత వహిస్తూ సభా నియమాలను నిర్వహిస్తారు.',
      'రాష్ట్రపతి పదవి ఖాళీ అయినప్పుడు లేదా గైర్హాజరైనప్పుడు తాత్కాలిక రాష్ట్రపతిగా బాధ్యతలు నిర్వర్తిస్తారు.',
    ],
    currentOfficeNoteEn: 'Current (15th Vice President): Shri C. P. Radhakrishnan (assumed office Sept 12, 2025).',
    currentOfficeNoteTe: 'ప్రస్తుత (15వ) ఉపరాష్ట్రపతి: శ్రీ సి. పి. రాధాకృష్ణన్ (సెప్టెంబర్ 12, 2025 నుండి).',
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in',
  },
  {
    id: 'prime-minister',
    titleEn: 'Prime Minister of India',
    titleTe: 'భారత ప్రధానమంత్రి',
    badgeEn: 'Head of Government',
    badgeTe: 'ప్రభుత్వ అధినేత',
    articlesRef: 'Articles 74, 75 & 78',
    summaryEn:
      'The Prime Minister is the real executive head of the Union Government, leader of the majority party/coalition in the Lok Sabha, and Chair of the Union Cabinet.',
    summaryTe:
      'ప్రధానమంత్రి కేంద్ర ప్రభుత్వ వాస్తవ కార్యనిర్వాహక అధినేత, లోక్‌సభలో మెజారిటీ పార్టీ/కూటమి నాయకుడు మరియు కేంద్ర మంత్రిమండలి అధ్యక్షుడు.',
    pointsEn: [
      'Appointed by the President; leads the Council of Ministers and allocates portfolios among Cabinet and Ministers of State.',
      'Acts as the chief link between the President and the Council of Ministers under Article 78.',
      'Chairs NITI Aayog, the National Security Council, and key Cabinet Committees (Appointments, Security, Economic Affairs).',
    ],
    pointsTe: [
      'రాష్ట్రపతిచే నియమించబడతారు; కేంద్ర మంత్రిమండలికి నాయకత్వం వహిస్తూ మంత్రులకు శాఖలను కేటాయిస్తారు.',
      'ఆర్టికల్ 78 ప్రకారం రాష్ట్రపతికి మరియు మంత్రిమండలికి మధ్య ప్రధాన వారధిగా వ్యవహరిస్తారు.',
      'నీతి ఆయోగ్, జాతీయ భద్రతా మండలి మరియు ప్రధాన క్యాబినెట్ కమిటీలకు అధ్యక్షత వహిస్తారు.',
    ],
    currentOfficeNoteEn: 'Current Prime Minister: Shri Narendra Modi (serving third consecutive term since June 9, 2024).',
    currentOfficeNoteTe: 'ప్రస్తుత ప్రధానమంత్రి: శ్రీ నరేంద్ర మోదీ (జూన్ 9, 2024 నుండి మూడవ పర్యాయం).',
    sourceLabel: 'pmindia.gov.in',
    sourceUrl: 'https://www.pmindia.gov.in',
  },
  {
    id: 'union-cabinet',
    titleEn: 'Union Cabinet and Ministers',
    titleTe: 'కేంద్ర మంత్రిమండలి (యూనియన్ క్యాబినెట్)',
    badgeEn: 'Collective Responsibility',
    badgeTe: 'సమిష్టి బాధ్యత',
    articlesRef: 'Articles 74, 75 & 91st Amendment',
    summaryEn:
      'The Union Council of Ministers assists and advises the President and is collectively responsible to the Lok Sabha. Strength cannot exceed 15% of Lok Sabha total strength.',
    summaryTe:
      'కేంద్ర మంత్రిమండలి రాష్ట్రపతికి సహాయ సలహాలు అందిస్తుంది మరియు లోక్‌సభకు సమిష్టిగా బాధ్యత వహిస్తుంది. మంత్రుల సంఖ్య లోక్‌సభ బలంలో 15% మించకూడదు.',
    pointsEn: [
      'Three tiers: Cabinet Ministers (head major ministries & attend Cabinet meetings), Ministers of State (Independent Charge), and Ministers of State (assist Cabinet Ministers).',
      'Major portfolios include Home Affairs, Defence, Finance, External Affairs, Education, Health, Railways, Agriculture, and Electronics & IT.',
      'Supported professionally by the Cabinet Secretariat headed by the Cabinet Secretary (topmost IAS officer in India).',
    ],
    pointsTe: [
      'మూడు శ్రేణులు: క్యాబినెట్ మంత్రులు (ప్రధాన శాఖలు), స్వతంత్ర హోదా సహాయ మంత్రులు, మరియు సహాయ మంత్రులు.',
      'హోం, రక్షణ, ఆర్థిక, విదేశాంగ, విద్య, ఆరోగ్యం, రైల్వే, వ్యవసాయం, ఐటీ వంటి కీలక శాఖలను నిర్వహిస్తారు.',
      'భారత అత్యున్నత ఐఏఎస్ అధికారి అయిన క్యాబినెట్ సెక్రటరీ నేతృత్వంలోని క్యాబినెట్ సెక్రటేరియట్ సహకారం అందిస్తుంది.',
    ],
    sourceLabel: 'cabsec.gov.in',
    sourceUrl: 'https://cabsec.gov.in',
  },
  {
    id: 'parliament',
    titleEn: 'Parliament of India (Sansad)',
    titleTe: 'భారత పార్లమెంట్ (సంసద్)',
    badgeEn: 'Supreme Legislature',
    badgeTe: 'అత్యున్నత శాసనసభ',
    articlesRef: 'Articles 79 – 122',
    summaryEn:
      'India’s Parliament is bicameral and comprises three parts: the President of India, the Rajya Sabha (Council of States), and the Lok Sabha (House of the People).',
    summaryTe:
      'భారత పార్లమెంట్ ద్విసభా విధానాన్ని కలిగి ఉంది. ఇందులో మూడు భాగాలు ఉంటాయి: భారత రాష్ట్రపతి, రాజ్యసభ (పెద్దల సభ) మరియు లోక్‌సభ (ప్రజల సభ).',
    pointsEn: [
      'Primary functions: lawmaking on Union & Concurrent Lists, passing the Union Budget, Question Hour/Zero Hour oversight, and constitutional amendments (Article 368).',
      'Three regular sessions each year: Budget Session (Jan–Apr), Monsoon Session (Jul–Aug), and Winter Session (Nov–Dec).',
      'Parliamentary Committees (Public Accounts Committee, Estimates Committee, Standing Committees) scrutinize bills and expenditure.',
    ],
    pointsTe: [
      'ప్రధాన విధులు: కేంద్ర & ఉమ్మడి జాబితా అంశాలపై చట్టాలు చేయడం, బడ్జెట్ ఆమోదించడం, ప్రశ్నోత్తరాల ద్వారా ప్రభుత్వ పర్యవేక్షణ మరియు రాజ్యాంగ సవరణలు (ఆర్టికల్ 368).',
      'సంవత్సరానికి మూడు సమావేశాలు: బడ్జెట్ సమావేశాలు, వర్షాకాల సమావేశాలు, శీతాకాల సమావేశాలు.',
      'ప్రజా పద్దుల కమిటీ, అంచనాల కమిటీ, స్థాయీ సంఘాలు బిల్లులు మరియు ప్రభుత్వ వ్యయాన్ని పరిశీలిస్తాయి.',
    ],
    sourceLabel: 'sansad.in',
    sourceUrl: 'https://sansad.in',
  },
  {
    id: 'lok-rajya-sabha',
    titleEn: 'Lok Sabha & Rajya Sabha',
    titleTe: 'లోక్‌సభ & రాజ్యసభ',
    badgeEn: 'Two Houses Compared',
    badgeTe: 'ఉభయ సభల తులన',
    articlesRef: 'Articles 80 & 81',
    summaryEn:
      'Lok Sabha represents citizens directly through universal adult suffrage (5-year term), while Rajya Sabha represents Indian States & UTs as a permanent continuing chamber.',
    summaryTe:
      'లోక్‌సభ సార్వత్రిక వయోజన ఓటు హక్కుతో ప్రజలచే నేరుగా ఎన్నుకోబడిన సభ (5 ఏళ్ల పదవీకాలం). రాజ్యసభ రాష్ట్రాలకు ప్రాతినిధ్యం వహించే శాశ్వత సభ.',
    pointsEn: [
      'Lok Sabha (Lower House): Current strength 543 elected MPs; minimum age 25 years; presided over by the Speaker; holds exclusive power over Money Bills (Article 110) and No-Confidence Motions.',
      'Rajya Sabha (Upper House): Maximum 250 (currently 245: 233 elected by State MLAs + 12 nominated by President for Literature, Science, Art, Social Service); minimum age 30 years.',
      'Rajya Sabha cannot be dissolved; 1/3rd of its members retire every 2 years (6-year member term).',
    ],
    pointsTe: [
      'లోక్‌సభ (దిగువ సభ): ప్రస్తుత సభ్యులు 543; కనీస వయసు 25 ఏళ్లు; స్పీకర్ అధ్యక్షత వహిస్తారు; ద్రవ్య బిల్లులు (ఆర్టికల్ 110) మరియు అవిశ్వాస తీర్మానంలో ప్రధాన అధికారం ఉంటుంది.',
      'రాజ్యసభ (ఎగువ సభ): గరిష్టంగా 250 (ప్రస్తుతం 245: రాష్ట్ర ఎమ్మెల్యేల ద్వారా 233 మంది, రాష్ట్రపతిచే నామినేట్ 12 మంది); కనీస వయసు 30 ఏళ్లు.',
      'రాజ్యసభ రద్దు కాదు; ప్రతి 2 ఏళ్లకు ఒకసారి 1/3వ వంతు సభ్యులు పదవీ విరమణ చేస్తారు (సభ్యుని పదవీకాలం 6 ఏళ్లు).',
    ],
    sourceLabel: 'sansad.in',
    sourceUrl: 'https://sansad.in',
  },
  {
    id: 'governors-cm',
    titleEn: 'Governors & Chief Ministers',
    titleTe: 'రాష్ట్ర గవర్నర్లు & ముఖ్యమంత్రులు',
    badgeEn: 'State Executive',
    badgeTe: 'రాష్ట్ర కార్యనిర్వాహక వర్గం',
    articlesRef: 'Articles 153 – 167',
    summaryEn:
      'Mirroring the Union structure, each State has a constitutional Governor appointed by the President and an elected Chief Minister heading the State Council of Ministers.',
    summaryTe:
      'కేంద్ర విధానాన్ని పోలి ప్రతి రాష్ట్రంలో రాష్ట్రపతిచే నియమించబడిన గవర్నర్ రాజ్యాంగ అధినేతగా, ఎన్నికైన ముఖ్యమంత్రి వాస్తవ ప్రభుత్వాధినేతగా వ్యవహరిస్తారు.',
    pointsEn: [
      'Governor: Appointed by the President (normally 5-year term), signs State Bills into Acts, reserves certain bills for Presidential consideration (Article 200).',
      'Chief Minister: Leader of majority party/alliance in the Legislative Assembly (Vidhan Sabha); steers State Cabinet policies, development budgets, and State administration.',
      'State administration runs through the Chief Secretary and Secretaries of each State Government department.',
    ],
    pointsTe: [
      'గవర్నర్: రాష్ట్రపతిచే నియమించబడతారు; రాష్ట్ర బిల్లులకు ఆమోదం తెలుపుతారు లేదా కొన్నింటిని రాష్ట్రపతి పరిశీలనకు (ఆర్టికల్ 200) పంపుతారు.',
      'ముఖ్యమంత్రి: శాసనసభలో మెజారిటీ పక్ష నాయకుడు; రాష్ట్ర మంత్రిమండలి విధానాలు, బడ్జెట్ మరియు రాష్ట్ర పరిపాలనకు నాయకత్వం వహిస్తారు.',
      'రాష్ట్ర ప్రధాన కార్యదర్శి (చీఫ్ సెక్రటరీ) మరియు శాఖల కార్యదర్శులు రాష్ట్ర పరిపాలనను నిర్వహిస్తారు.',
    ],
    currentOfficeNoteEn: 'Andhra Pradesh Current: Governor Shri Syed Abdul Nazeer · Chief Minister Shri N. Chandrababu Naidu.',
    currentOfficeNoteTe: 'ఆంధ్రప్రదేశ్ ప్రస్తుత: గవర్నర్ శ్రీ సయ్యద్ అబ్దుల్ నజీర్ · ముఖ్యమంత్రి శ్రీ ఎన్. చంద్రబాబు నాయుడు.',
    sourceLabel: 'ap.gov.in',
    sourceUrl: 'https://www.ap.gov.in',
  },
  {
    id: 'state-assemblies',
    titleEn: 'State Legislative Assemblies',
    titleTe: 'రాష్ట్ర శాసనసభలు (విధానసభ & విధానపరిషత్)',
    badgeEn: 'State Legislature',
    badgeTe: 'రాష్ట్ర శాసనవ్యవస్థ',
    articlesRef: 'Articles 168 – 212',
    summaryEn:
      'States have either a unicameral legislature (Vidhan Sabha only) or a bicameral legislature (Vidhan Sabha + Vidhan Parishad), making laws on State and Concurrent Lists.',
    summaryTe:
      'రాష్ట్రాలలో ఏకసభ (శాసనసభ మాత్రమే) లేదా ద్విసభ (శాసనసభ + శాసనమండలి) విధానం ఉంటుంది. ఇవి రాష్ట్ర & ఉమ్మడి జాబితాపై చట్టాలు చేస్తాయి.',
    pointsEn: [
      'Legislative Assembly (Vidhan Sabha): Directly elected MLAs for 5 years; strength ranges from 60 to 500 (with special constitutional exceptions for smaller states).',
      'Legislative Council (Vidhan Parishad): Permanent upper house active in 6 states — Andhra Pradesh, Telangana, Bihar, Karnataka, Maharashtra, and Uttar Pradesh.',
      'Andhra Pradesh Legislature has 175 Assembly seats (Vidhan Sabha) and 58 Legislative Council seats (Vidhan Parishad).',
    ],
    pointsTe: [
      'శాసనసభ (విధానసభ): ప్రజలచే 5 సంవత్సరాలకు నేరుగా ఎన్నికయ్యే ఎమ్మెల్యేల సభ (సాధారణంగా 60 నుండి 500 స్థానాలు).',
      'శాసనమండలి (విధానపరిషత్): 6 రాష్ట్రాల్లో ఉన్న శాశ్వత ఎగువ సభ — ఆంధ్రప్రదేశ్, తెలంగాణ, బీహార్, కర్ణాటక, మహారాష్ట్ర, ఉత్తరప్రదేశ్.',
      'ఆంధ్రప్రదేశ్ శాసన వ్యవస్థలో 175 అసెంబ్లీ స్థానాలు మరియు 58 శాసనమండలి స్థానాలు ఉన్నాయి.',
    ],
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in',
  },
  {
    id: 'political-parties',
    titleEn: 'Political Parties & Their Histories',
    titleTe: 'రాజకీయ పార్టీలు & వాటి చరిత్ర',
    badgeEn: 'Multi-Party Democracy',
    badgeTe: 'బహుళ పార్టీ ప్రజాస్వామ్యం',
    articlesRef: 'Election Symbols Order 1968 · ECI',
    summaryEn:
      'India follows a vibrant multi-party system regulated by the Election Commission of India (ECI), classifying parties as National, State (Regional), or Registered Unrecognized parties.',
    summaryTe:
      'భారత ఎన్నికల సంఘం (ECI) నియంత్రణలో భారతదేశం బహుళ-పార్టీ ప్రజాస్వామ్య వ్యవస్థను అనుసరిస్తోంది. పార్టీలను జాతీయ, రాష్ట్ర మరియు రిజిస్టర్డ్ పార్టీలుగా వర్గీకరిస్తారు.',
    pointsEn: [
      'Indian National Congress (INC, est. 1885): Oldest political party; led the Indian independence movement and formed India’s first independent Union Government.',
      'Bharatiya Janata Party (BJP, est. 1980, preceded by Bharatiya Jana Sangh 1951): Major national party leading multiple Union coalitions (1998–2004, 2014–present).',
      'Communist Parties (CPI est. 1925; CPI(M) est. 1964), Bahujan Samaj Party (BSP est. 1984), National People’s Party (NPP est. 2013), Aam Aadmi Party (AAP est. 2012) — recognized National Parties.',
      'Regional pillars in Andhra Pradesh & India: Telugu Desam Party (TDP, founded 1982 by N. T. Rama Rao), YSR Congress Party (YSRCP, 2011), Jana Sena Party (JSP, founded 2014 by Pawan Kalyan), DMK (1949), AIADMK (1972), TMC (1998), BJD (1997).',
    ],
    pointsTe: [
      'భారత జాతీయ కాంగ్రెస్ (INC, 1885): దేశంలో అత్యంత పురాతన పార్టీ; స్వాతంత్ర్య ఉద్యమానికి నాయకత్వం వహించి తొలి ప్రభుత్వాన్ని ఏర్పాటు చేసింది.',
      'భారతీయ జనతా పార్టీ (BJP, 1980; పూర్వపు భారతీయ జనసంఘ్ 1951): ప్రముఖ జాతీయ పార్టీ (1998–2004, 2014–ప్రస్తుతం కేంద్ర సంకీర్ణ ప్రభుత్వాలు).',
      'సీపీఐ (1925), సీపీఐ(ఎం) (1964), బీఎస్పీ (1984), ఎన్‌పీపీ (2013), ఆమ్ ఆద్మీ పార్టీ (2012) — జాతీయ హోదా పొందిన పార్టీలు.',
      'ఆంధ్రప్రదేశ్ & ప్రముఖ ప్రాంతీయ పార్టీలు: తెలుగుదేశం పార్టీ (TDP, 1982లో ఎన్టీఆర్ స్థాపన), వైఎస్ఆర్ కాంగ్రెస్ పార్టీ (YSRCP, 2011), జనసేన పార్టీ (JSP, 2014), డీఎంకే, తృణమూల్ కాంగ్రెస్, బీజేడీ.',
    ],
    sourceLabel: 'eci.gov.in',
    sourceUrl: 'https://www.eci.gov.in',
  },
  {
    id: 'elections-democracy',
    titleEn: 'Elections & Democratic Processes',
    titleTe: 'ఎన్నికలు & ప్రజాస్వామ్య ప్రక్రియలు',
    badgeEn: 'Universal Adult Suffrage',
    badgeTe: 'సార్వత్రిక ఓటు హక్కు',
    articlesRef: 'Articles 324 – 329',
    summaryEn:
      'India conducts the world’s largest democratic elections under the independent Election Commission of India (ECI), ensuring every citizen aged 18+ has one equal vote.',
    summaryTe:
      'స్వతంత్ర సంస్థ అయిన భారత ఎన్నికల సంఘం (ECI) పర్యవేక్షణలో ప్రపంచంలోనే అతిపెద్ద ప్రజాస్వామ్య ఎన్నికలు జరుగుతాయి. 18 ఏళ్లు నిండిన ప్రతి పౌరుడికీ సమాన ఓటు హక్కు ఉంటుంది.',
    pointsEn: [
      'First-Past-The-Post (FPTP) system is used for Lok Sabha & State Assembly elections; Proportional Representation for President, VP, and Rajya Sabha.',
      '61st Constitutional Amendment (1988) lowered the voting age from 21 to 18 years.',
      'Electronic Voting Machines (EVMs) paired with Voter Verifiable Paper Audit Trail (VVPAT) ensure transparent counting.',
      'Model Code of Conduct (MCC) governs fair campaigning from election announcement until polling completion.',
    ],
    pointsTe: [
      'లోక్‌సభ, శాసనసభ ఎన్నికల్లో ఫస్ట్-పాస్ట్-ది-పోస్ట్ (FPTP) విధానం; రాష్ట్రపతి, ఉపరాష్ట్రపతి, రాజ్యసభకు దామాషా ప్రాతినిధ్య విధానం అమలులో ఉంది.',
      '61వ రాజ్యాంగ సవరణ (1988) ద్వారా ఓటు హక్కు వయసు 21 నుండి 18 ఏళ్లకు తగ్గించబడింది.',
      'పారదర్శక ఓటింగ్ కోసం EVMలతో పాటు VVPAT స్లిప్ యంత్రాలను ఉపయోగిస్తారు.',
      'ఎన్నికల ప్రకటన నుండి ఫలితాల వరకు నిష్పక్షపాత ప్రచారం కోసం ఎన్నికల ప్రవర్తనా నియమావళి (MCC) అమలవుతుంది.',
    ],
    sourceLabel: 'eci.gov.in',
    sourceUrl: 'https://www.eci.gov.in',
  },
  {
    id: 'constitution',
    titleEn: 'Constitution of India',
    titleTe: 'భారత రాజ్యాంగం',
    badgeEn: 'Supreme Law of India',
    badgeTe: 'దేశ అత్యున్నత చట్టం',
    articlesRef: 'Adopted 26 Nov 1949 · In force 26 Jan 1950',
    summaryEn:
      'The longest written national constitution in the world, drafted by the Constituent Assembly (Drafting Committee chaired by Dr. B. R. Ambedkar) establishing a Sovereign, Socialist, Secular, Democratic Republic.',
    summaryTe:
      'డాక్టర్ బి.ఆర్. అంబేద్కర్ అధ్యక్షతన డ్రాఫ్టింగ్ కమిటీ రూపొందించిన ప్రపంచంలోనే అతిపెద్ద లిఖిత రాజ్యాంగం. ఇది సార్వభౌమ, సామ్యవాద, లౌకిక, ప్రజాస్వామ్య గణతంత్ర రాజ్యాన్ని స్థాపించింది.',
    pointsEn: [
      'Adopted on November 26, 1949 (Constitution Day) and came into effect on January 26, 1950 (Republic Day).',
      'Originally contained 395 Articles in 22 Parts and 8 Schedules; now spans over 470 Articles, 25 Parts, and 12 Schedules.',
      'Features a federal structure with a strong Union, Parliamentary democracy, Independent Judiciary, and Directive Principles of State Policy (Part IV).',
      'Recognizes 22 Scheduled Languages in the Eighth Schedule, including Telugu, Hindi, Tamil, Kannada, Bengali, Marathi, and Sanskrit.',
    ],
    pointsTe: [
      'నవంబర్ 26, 1949న ఆమోదించబడి (రాజ్యాంగ దినోత్సవం), జనవరి 26, 1950న అమల్లోకి వచ్చింది (గణతంత్ర దినోత్సవం).',
      'ప్రారంభంలో 395 ఆర్టికల్స్, 22 భాగాలు, 8 షెడ్యూళ్లు ఉండగా, ప్రస్తుతం 470+ ఆర్టికల్స్, 25 భాగాలు, 12 షెడ్యూళ్లు ఉన్నాయి.',
      'సమాఖ్య విధానం, పార్లమెంటరీ ప్రజాస్వామ్యం, స్వతంత్ర న్యాయవ్యవస్థ, మరియు ఆదేశిక సూత్రాలు (భాగం IV) దీని ప్రధాన లక్షణాలు.',
      '8వ షెడ్యూల్‌లో తెలుగు సహా 22 అధికారిక గుర్తింపు పొందిన భాషలు ఉన్నాయి.',
    ],
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in/my-government/constitution-india',
  },
  {
    id: 'fundamental-rights-duties',
    titleEn: 'Fundamental Rights & Duties',
    titleTe: 'ప్రాథమిక హక్కులు & విధులు',
    badgeEn: 'Part III & Part IV-A',
    badgeTe: 'భాగం III & భాగం IV-A',
    articlesRef: 'Articles 12 – 35 & Article 51A',
    summaryEn:
      'Six enforceable Fundamental Rights protect citizen dignity and liberty, balanced by eleven Fundamental Duties (added by the 42nd Amendment, 1976) reminding citizens of civic responsibilities.',
    summaryTe:
      'పౌరుల స్వేచ్ఛ, సమానత్వాన్ని కాపాడే 6 ప్రాథమిక హక్కులు మరియు 42వ సవరణ (1976) ద్వారా చేర్చబడిన 11 ప్రాథమిక విధులు పౌర బాధ్యతలను సూచిస్తాయి.',
    pointsEn: [
      '6 Fundamental Rights: Right to Equality (Art. 14–18), Right to Freedom (Art. 19–22 including Right to Education Art. 21A), Right against Exploitation (Art. 23–24), Right to Freedom of Religion (Art. 25–28), Cultural & Educational Rights (Art. 29–30), Constitutional Remedies (Art. 32).',
      'Supreme Court (Art. 32) and High Courts (Art. 226) issue writs (Habeas Corpus, Mandamus, Prohibition, Certiorari, Quo Warranto) to enforce rights.',
      '11 Fundamental Duties (Art. 51A): Respect the Constitution, National Flag & Anthem; protect sovereignty; promote harmony; safeguard public property; protect the environment; provide education opportunities to children aged 6–14.',
    ],
    pointsTe: [
      '6 ప్రాథమిక హక్కులు: సమానత్వ హక్కు (14–18), స్వేచ్ఛా హక్కు (19–22, విద్యా హక్కు 21A సహా), దోపిడీకి వ్యతిరేక హక్కు (23–24), మత స్వాతంత్ర్య హక్కు (25–28), సాంస్కృతిక & విద్యా హక్కులు (29–30), రాజ్యాంగ పరిహార హక్కు (32).',
      'హక్కుల ఉల్లంఘన జరిగితే సుప్రీంకోర్టు (ఆర్టికల్ 32), హైకోర్టు (ఆర్టికల్ 226) రిట్లు జారీ చేస్తాయి.',
      '11 ప్రాథమిక విధులు (ఆర్టికల్ 51A): రాజ్యాంగం, జాతీయ జెండా/గీతాన్ని గౌరవించడం; దేశ ఐక్యతను కాపాడటం; ప్రజా ఆస్తులను, పర్యావరణాన్ని రక్షించడం; 6–14 ఏళ్ల పిల్లలకు విద్య అందించడం.',
    ],
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in',
  },
  {
    id: 'panchayati-raj',
    titleEn: 'Panchayati Raj & Local Government',
    titleTe: 'పంచాయతీ రాజ్ & స్థానిక స్వపరిపాలన',
    badgeEn: '73rd & 74th Amendments',
    badgeTe: '73వ & 74వ రాజ్యాంగ సవరణలు',
    articlesRef: 'Articles 243 – 243ZG · 11th & 12th Schedules',
    summaryEn:
      'Decentralized grassroots democracy empowering rural villages through three-tier Panchayati Raj Institutions (PRIs) and urban towns/cities through Municipalities and Municipal Corporations.',
    summaryTe:
      'గ్రామీణ స్థాయిలో మూడు అంచెల పంచాయతీ రాజ్ సంస్థలు, పట్టణ ప్రాంతాల్లో మున్సిపాలిటీలు & మున్సిపల్ కార్పొరేషన్ల ద్వారా వికేంద్రీకృత ప్రజాస్వామ్యం అమలవుతోంది.',
    pointsEn: [
      'Rural 3-Tier System (73rd Amendment, 1992): Gram Panchayat (Village) -> Mandal/Block Panchayat Samiti -> Zilla Parishad (District).',
      'Urban Local Bodies (74th Amendment, 1992): Nagar Panchayat, Municipal Council, and Municipal Corporation (headed by Mayor & Municipal Commissioner).',
      'At least 1/3rd seats (50% in states like Andhra Pradesh) reserved for women; Gram Sabha is the foundational assembly of all village voters.',
    ],
    pointsTe: [
      'గ్రామీణ మూడు అంచెల వ్యవస్థ (73వ సవరణ, 1992): గ్రామ పంచాయతీ -> మండల ప్రజా పరిషత్ -> జిల్లా పరిషత్.',
      'పట్టణ స్థానిక సంస్థలు (74వ సవరణ, 1992): నగర పంచాయతీ, మున్సిపాలిటీ మరియు మున్సిపల్ కార్పొరేషన్ (మేయర్ & మున్సిపల్ కమిషనర్).',
      'మహిళలకు కనీసం 1/3వ వంతు (ఆంధ్రప్రదేశ్ వంటి రాష్ట్రాల్లో 50%) రిజర్వేషన్; గ్రామసభ గ్రామస్థాయి ప్రత్యక్ష ప్రజాస్వామ్య వేదిక.',
    ],
    sourceLabel: 'panchayat.gov.in',
    sourceUrl: 'https://panchayat.gov.in',
  },
];

export interface GovtDepartmentItem {
  id: string;
  nameEn: string;
  nameTe: string;
  unionMinistryEn: string;
  unionMinisterCurrent: string;
  apCounterpartEn: string;
  responsibilitiesEn: string[];
  responsibilitiesTe: string[];
  citizenServicesEn: string[];
  citizenServicesTe: string[];
  portalUrl: string;
  portalLabel: string;
}

export const GOVT_DEPARTMENTS: GovtDepartmentItem[] = [
  {
    id: 'home-affairs',
    nameEn: 'Home Affairs',
    nameTe: 'హోం వ్యవహారాల శాఖ',
    unionMinistryEn: 'Ministry of Home Affairs (MHA)',
    unionMinisterCurrent: 'Shri Amit Shah',
    apCounterpartEn: 'Home, Disaster Management & Fire Services Dept, AP',
    responsibilitiesEn: [
      'Internal security, border management, Centre–State relations, and administration of Union Territories.',
      'Oversight of IPS cadre management, Central Armed Police Forces (CRPF, BSF, CISF, ITBP, SSB), and disaster response (NDMA/NDRF).',
    ],
    responsibilitiesTe: [
      'దేశ అంతర్గత భద్రత, సరిహద్దు నిర్వహణ, కేంద్ర–రాష్ట్ర సంబంధాలు మరియు కేంద్రపాలిత ప్రాంతాల పాలన.',
      'ఐపీఎస్ కేడర్ నిర్వహణ, కేంద్ర సాయుధ పోలీసు దళాలు (CRPF, BSF, CISF) మరియు విపత్తు నిర్వహణ (NDMA/NDRF).',
    ],
    citizenServicesEn: ['Police clearance & passport verification', 'Disaster relief & 112 emergency helpline', 'Citizenship & Census records (RGI)'],
    citizenServicesTe: ['పోలీస్ వెరిఫికేషన్ & పాస్‌పోర్ట్ విచారణ', 'విపత్తు సహాయం & 112 అత్యవసర సేవలు', 'పౌరసత్వం & జనాభా లెక్కల రికార్డులు'],
    portalUrl: 'https://www.mha.gov.in',
    portalLabel: 'mha.gov.in',
  },
  {
    id: 'education',
    nameEn: 'Education Department',
    nameTe: 'విద్యా శాఖ',
    unionMinistryEn: 'Ministry of Education (School & Higher Education)',
    unionMinisterCurrent: 'Shri Pralhad Joshi',
    apCounterpartEn: 'Department of School Education & Higher Education, AP (CSE AP)',
    responsibilitiesEn: [
      'Formulating National Education Policy (NEP 2020), NCERT textbooks, Samagra Shiksha, PM-POSHAN midday meals, and CBSE/Kendriya Vidyalayas.',
      'Regulating universities & technical colleges via UGC, AICTE, IITs, NITs, and conducting board & DSC teacher recruitment at state level.',
    ],
    responsibilitiesTe: [
      'జాతీయ విద్యా విధానం (NEP 2020), NCERT పాఠ్యపుస్తకాలు, సమగ్ర శిక్ష, మధ్యాహ్న భోజన పథకం నిర్వహణ.',
      'UGC, AICTE, IIT, NITల పర్యవేక్షణ; రాష్ట్ర స్థాయిలో బోర్డు పరీక్షలు, DEO/MEO ద్వారా పాఠశాలల నిర్వహణ.',
    ],
    citizenServicesEn: ['Free public schooling & textbooks', 'PM-POSHAN midday meals & scholarships (NSP)', 'APAAR student ID & board exam certificates'],
    citizenServicesTe: ['ఉచిత ప్రభుత్వ పాఠశాల విద్య & పుస్తకాలు', 'మధ్యాహ్న భోజనం & విద్యార్థి ఉపకార వేతనాలు', 'అపార్ ఐడీ & పరీక్షల సర్టిఫికెట్లు'],
    portalUrl: 'https://www.education.gov.in',
    portalLabel: 'education.gov.in',
  },
  {
    id: 'health',
    nameEn: 'Health Department',
    nameTe: 'ఆరోగ్య & కుటుంబ సంక్షేమ శాఖ',
    unionMinistryEn: 'Ministry of Health and Family Welfare',
    unionMinisterCurrent: 'Shri Jagat Prakash Nadda',
    apCounterpartEn: 'Health, Medical & Family Welfare Department, AP',
    responsibilitiesEn: [
      'National public health policy, immunization drives, disease surveillance, AIIMS/medical colleges (NMC), and drug regulation (CDSCO).',
      'Operating Primary Health Centres (PHCs), Community Health Centres (CHCs), and District Government Hospitals.',
    ],
    responsibilitiesTe: [
      'జాతీయ ప్రజారోగ్య విధానం, టీకా కార్యక్రమాలు, అంటువ్యాధుల నియంత్రణ, AIIMS & వైద్య కళాశాలల పర్యవేక్షణ.',
      'ప్రాథమిక ఆరోగ్య కేంద్రాలు (PHC), సామాజిక ఆరోగ్య కేంద్రాలు (CHC) మరియు జిల్లా ఆసుపత్రుల నిర్వహణ.',
    ],
    citizenServicesEn: ['Ayushman Bharat / ABHA health cards', 'Free immunization & maternal care', 'Jan Aushadhi affordable medicines & 108 ambulance'],
    citizenServicesTe: ['ఆయుష్మాన్ భారత్ / ఆభా హెల్త్ కార్డులు', 'ఉచిత టీకాలు & ప్రసూతి సంరక్షణ', 'జన ఔషధి మందులు & 108 అంబులెన్స్ సేవలు'],
    portalUrl: 'https://www.mohfw.gov.in',
    portalLabel: 'mohfw.gov.in',
  },
  {
    id: 'finance',
    nameEn: 'Finance Department',
    nameTe: 'ఆర్థిక శాఖ',
    unionMinistryEn: 'Ministry of Finance',
    unionMinisterCurrent: 'Smt. Nirmala Sitharaman',
    apCounterpartEn: 'Finance & Planning Department, AP',
    responsibilitiesEn: [
      'Preparing the annual Union Budget, fiscal policy, public debt management, and coordinating with the Reserve Bank of India (RBI).',
      'Taxation administration through CBDT (Income Tax) and CBIC (GST & Customs), plus financial inclusion & public sector bank oversight.',
    ],
    responsibilitiesTe: [
      'వార్షిక కేంద్ర బడ్జెట్ రూపకల్పన, ఆర్థిక విధానం, ప్రజా రుణ నిర్వహణ మరియు రిజర్వ్ బ్యాంక్ (RBI)తో సమన్వయం.',
      'CBDT (ఆదాయపు పన్ను), CBIC (GST & కస్టమ్స్) ద్వారా పన్ను వసూలు మరియు బ్యాంకింగ్ పర్యవేక్షణ.',
    ],
    citizenServicesEn: ['Income tax e-filing & PAN services', 'GST portal for businesses', 'Jan Dhan, Mudra loans & small savings (PPF/SSY)'],
    citizenServicesTe: ['ఆదాయపు పన్ను ఈ-ఫైలింగ్ & పాన్ సేవలు', 'వ్యాపారాల కోసం జీఎస్‌టీ పోర్టల్', 'జన్ ధన్, ముద్రా రుణాలు & చిన్న పొదుపు పథకాలు'],
    portalUrl: 'https://www.finmin.nic.in',
    portalLabel: 'finmin.nic.in',
  },
  {
    id: 'agriculture',
    nameEn: 'Agriculture Department',
    nameTe: 'వ్యవసాయ శాఖ',
    unionMinistryEn: 'Ministry of Agriculture & Farmers Welfare',
    unionMinisterCurrent: 'Shri Shivraj Singh Chouhan',
    apCounterpartEn: 'Agriculture, Cooperation & Marketing Dept, AP',
    responsibilitiesEn: [
      'National crop production strategy, Minimum Support Price (MSP) framework, ICAR agricultural research, and crop insurance (PMFBY).',
      'Soil health testing, seed/fertilizer quality control, and cold-chain/mandi modernization (e-NAM).',
    ],
    responsibilitiesTe: [
      'జాతీయ పంటల ఉత్పత్తి ప్రణాళిక, కనీస మద్దతు ధర (MSP), ICAR పరిశోధన మరియు పంట బీమా (PMFBY).',
      'భూసార పరీక్షలు, నాణ్యమైన విత్తనాలు & ఎరువుల పంపిణీ, ఈ-నామ్ మార్కెట్ల ఆధునీకరణ.',
    ],
    citizenServicesEn: ['PM-KISAN & farmer income support', 'Soil Health Cards & Rythu Seva Kendras', 'Subsidized seeds, drip irrigation & crop loans'],
    citizenServicesTe: ['పీఎం-కిసాన్ & రైతు ఆర్థిక సహాయం', 'భూసార కార్డులు & రైతు సేవా కేంద్రాలు', 'సబ్సిడీ విత్తనాలు, బిందు సేద్యం & పంట రుణాలు'],
    portalUrl: 'https://agriwelfare.gov.in',
    portalLabel: 'agriwelfare.gov.in',
  },
  {
    id: 'revenue',
    nameEn: 'Revenue Department',
    nameTe: 'రెవెన్యూ (భూ పరిపాలన) శాఖ',
    unionMinistryEn: 'Department of Revenue (Union Finance) & State Land Revenue Dept',
    unionMinisterCurrent: 'Smt. Nirmala Sitharaman (Union Revenue)',
    apCounterpartEn: 'Revenue Department & Chief Commissioner of Land Administration (CCLA), AP',
    responsibilitiesEn: [
      'At State/District level: land survey, maintenance of land records (Adangal, ROR 1-B), registration of properties, and disaster relief.',
      'Issuing statutory citizen certificates and magisterial supervision via District Collector, RDO, Tahsildar, and VRO.',
    ],
    responsibilitiesTe: [
      'రాష్ట్ర/జిల్లా స్థాయిలో: భూ సర్వే, భూమి రికార్డుల (అడంగల్, 1-B) నిర్వహణ, ఆస్తుల రిజిస్ట్రేషన్ మరియు విపత్తు సహాయం.',
      'జిల్లా కలెక్టర్, RDO, తహసీల్దార్ ద్వారా చట్టబద్ధమైన ధృవపత్రాల జారీ మరియు రెవెన్యూ న్యాయ పాలన.',
    ],
    citizenServicesEn: ['Caste, Income, Nativity & Family certificates', 'Land mutation, passbooks & MeeSeva/Gram Sachivalayam services', 'Property stamp & registration'],
    citizenServicesTe: ['కుల, ఆదాయ, నివాస ధృవపత్రాలు', 'భూమి మ్యుటేషన్, పట్టాదారు పాస్‌బుక్‌లు & మీసేవా సేవలు', 'ఆస్తుల రిజిస్ట్రేషన్ సేవలు'],
    portalUrl: 'https://webland.ap.gov.in',
    portalLabel: 'webland.ap.gov.in',
  },
  {
    id: 'police',
    nameEn: 'Police Department',
    nameTe: 'పోలీస్ శాఖ',
    unionMinistryEn: 'State Police Forces (List II - State List) & BPR&D / MHA',
    unionMinisterCurrent: 'Shri Amit Shah (Union Home) · State Home Ministers',
    apCounterpartEn: 'Andhra Pradesh Police Department (headed by DGP)',
    responsibilitiesEn: [
      'Maintenance of law and order, crime prevention and investigation (under BNS/BNSS/BSA), traffic management, and cybercrime control.',
      'Structured from DGP at State HQ down to District SP, DSP, Circle Inspector (CI), and Police Station Sub-Inspector (SI).',
    ],
    responsibilitiesTe: [
      'శాంతిభద్రతల పరిరక్షణ, నేరాల నివారణ & దర్యాప్తు, ట్రాఫిక్ నిర్వహణ మరియు సైబర్ క్రైమ్ నియంత్రణ.',
      'రాష్ట్ర స్థాయిలో DGP నుండి జిల్లాలో SP, DSP, సర్కిల్ ఇన్‌స్పెక్టర్ (CI) మరియు సబ్-ఇన్‌స్పెక్టర్ (SI) వరకు వ్యవస్థ.',
    ],
    citizenServicesEn: ['Dial 112 / 100 emergency response & Cyber Helpline 1930', 'Online FIR status, lost document reports & Women Help Desks', 'Traffic challan & citizen verification'],
    citizenServicesTe: ['డయల్ 112 / 100 అత్యవసర సేవలు & సైబర్ హెల్ప్‌లైన్ 1930', 'ఆన్‌లైన్ FIR స్థితి & మహిళా సహాయక కేంద్రాలు', 'ట్రాఫిక్ సేవలు & పోలీస్ క్లియరెన్స్'],
    portalUrl: 'https://citizen.appolice.gov.in',
    portalLabel: 'citizen.appolice.gov.in',
  },
  {
    id: 'defence',
    nameEn: 'Defence Department',
    nameTe: 'రక్షణ శాఖ',
    unionMinistryEn: 'Ministry of Defence (MoD)',
    unionMinisterCurrent: 'Shri Raj Nath Singh',
    apCounterpartEn: 'Union Subject (List I) · Sainik Welfare Dept in States',
    responsibilitiesEn: [
      'National defence policy, coordination of the Indian Army, Indian Navy, Indian Air Force, and Indian Coast Guard under the Chief of Defence Staff (CDS).',
      'Defence R&D (DRDO), indigenous defence production, border infrastructure (BRO), and NCC / Sainik Schools.',
    ],
    responsibilitiesTe: [
      'దేశ రక్షణ విధానం, చీఫ్ ఆఫ్ డిఫెన్స్ స్టాఫ్ (CDS) సమన్వయంతో ఆర్మీ, నేవీ, ఎయిర్ ఫోర్స్ మరియు కోస్ట్ గార్డ్ నిర్వహణ.',
      'DRDO రక్షణ పరిశోధన, స్వదేశీ ఆయుధ తయారీ, సరిహద్దు రహదారులు (BRO) మరియు NCC / సైనిక్ పాఠశాలలు.',
    ],
    citizenServicesEn: ['Agniveer, NDA & CDS recruitment portals', 'NCC student cadet training & Sainik Schools', 'Ex-servicemen healthcare (ECHS) & SPARSH pension'],
    citizenServicesTe: ['అగ్నివీర్, NDA & CDS నియామక పోర్టల్స్', 'NCC విద్యార్థి శిక్షణ & సైనిక్ స్కూల్స్', 'మాజీ సైనికుల సంక్షేమం & పెన్షన్ సేవలు'],
    portalUrl: 'https://www.mod.gov.in',
    portalLabel: 'mod.gov.in',
  },
  {
    id: 'railway',
    nameEn: 'Railway Department',
    nameTe: 'రైల్వే శాఖ',
    unionMinistryEn: 'Ministry of Railways (Indian Railways)',
    unionMinisterCurrent: 'Shri Ashwini Vaishnaw',
    apCounterpartEn: 'Union Subject · South Central Railway & South Coast Railway Zone (Visakhapatnam)',
    responsibilitiesEn: [
      'Operating India’s national railway network across 17+ zones, managing passenger trains (Vande Bharat, Express, suburban) and freight corridors.',
      'Track electrification, station modernization (Amrit Bharat), signalling safety (Kavach), and Railway Protection Force (RPF).',
    ],
    responsibilitiesTe: [
      'దేశవ్యాప్తంగా ప్రయాణికుల (వందే భారత్, ఎక్స్‌ప్రెస్) మరియు సరుకు రవాణా రైళ్ల నిర్వహణ.',
      'ట్రాక్ విద్యుదీకరణ, స్టేషన్ల ఆధునీకరణ, కవచ్ భద్రతా వ్యవస్థ మరియు RPF భద్రత.',
    ],
    citizenServicesEn: ['IRCTC online ticket reservation & UTS unreserved app', 'RailMadad 139 passenger helpline', 'Parcel/freight booking & Divyangjan concessions'],
    citizenServicesTe: ['IRCTC ఆన్‌లైన్ టికెట్ బుకింగ్ & UTS యాప్', 'రైల్ మదద్ 139 ప్రయాణికుల హెల్ప్‌లైన్', 'పార్శిల్ బుకింగ్ & రాయితీ సేవలు'],
    portalUrl: 'https://indianrailways.gov.in',
    portalLabel: 'indianrailways.gov.in',
  },
  {
    id: 'transport',
    nameEn: 'Transport Department',
    nameTe: 'రవాణా & రహదారుల శాఖ',
    unionMinistryEn: 'Ministry of Road Transport & Highways (MoRTH)',
    unionMinisterCurrent: 'Shri Nitin Jairam Gadkari',
    apCounterpartEn: 'Transport, Roads & Buildings Dept / APSRTC, AP',
    responsibilitiesEn: [
      'Construction and maintenance of National Highways (NHAI), road safety standards, and Motor Vehicles Act regulation.',
      'State RTO operations, public bus transport corporations (e.g., APSRTC), and electric vehicle transition policies.',
    ],
    responsibilitiesTe: [
      'జాతీయ రహదారుల (NHAI) నిర్మాణం, రహదారి భద్రతా ప్రమాణాలు మరియు మోటారు వాహన చట్టాల అమలు.',
      'రాష్ట్ర RTO కార్యాలయాలు, APSRTC వంటి ప్రభుత్వ బస్సు సేవలు మరియు ఎలక్ట్రిక్ వాహన ప్రోత్సాహం.',
    ],
    citizenServicesEn: ['Parivahan Driving Licence & Vehicle RC services', 'FASTag highway tolling & fitness certificates', 'Public bus passes & student concessions'],
    citizenServicesTe: ['పరివాహన్ డ్రైవింగ్ లైసెన్స్ & RC సేవలు', 'ఫాస్ట్‌ట్యాగ్ & వాహన ఫిట్‌నెస్ సేవలు', 'విద్యార్థి బస్సు పాస్‌లు & రవాణా సేవలు'],
    portalUrl: 'https://parivahan.gov.in',
    portalLabel: 'parivahan.gov.in',
  },
  {
    id: 'forest',
    nameEn: 'Forest Department',
    nameTe: 'అటవీ & పర్యావరణ శాఖ',
    unionMinistryEn: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
    unionMinisterCurrent: 'Shri Bhupender Yadav',
    apCounterpartEn: 'Environment, Forests, Science & Technology Dept, AP',
    responsibilitiesEn: [
      'Conservation of forests, biodiversity, national parks, tiger reserves, wildlife protection (1972 Act), and climate action.',
      'Staffed by Indian Forest Service (IFoS) officers, Divisional Forest Officers (DFOs), Forest Range Officers, and Beat Officers.',
    ],
    responsibilitiesTe: [
      'అడవుల సంరక్షణ, జీవవైవిధ్యం, జాతీయ ఉద్యానవనాలు, టైగర్ రిజర్వ్‌లు మరియు వన్యప్రాణి సంరక్షణ.',
      'IFoS అధికారులు, జిల్లా అటవీ అధికారి (DFO), రేంజ్ ఆఫీసర్లు మరియు బీట్ ఆఫీసర్ల ద్వారా నిర్వహణ.',
    ],
    citizenServicesEn: ['Eco-tourism & wildlife safari bookings', 'Environmental clearances (PARIVESH) & Van Mahotsav saplings', 'Human–wildlife conflict rescue helplines'],
    citizenServicesTe: ['పర్యావరణ పర్యాటకం & వన్యప్రాణి సఫారీ బుకింగ్', 'పర్యావరణ అనుమతులు & వనమహోత్సవం మొక్కల పంపిణీ', 'వన్యప్రాణి రక్షణ హెల్ప్‌లైన్'],
    portalUrl: 'https://moef.gov.in',
    portalLabel: 'moef.gov.in',
  },
  {
    id: 'rural-development',
    nameEn: 'Rural Development',
    nameTe: 'గ్రామీణాభివృద్ధి & పంచాయతీ రాజ్ శాఖ',
    unionMinistryEn: 'Ministry of Rural Development & Ministry of Panchayati Raj',
    unionMinisterCurrent: 'Shri Shivraj Singh Chouhan',
    apCounterpartEn: 'Panchayati Raj & Rural Development Dept, AP',
    responsibilitiesEn: [
      'Village infrastructure, rural employment guarantee (MGNREGA), rural housing (PMAY-G), and rural roads (PMGSY).',
      'Women Self-Help Groups (NRLM / SERP / VELUGU) and rural drinking water (Jal Jeevan Mission).',
    ],
    responsibilitiesTe: [
      'గ్రామీణ మౌలిక సదుపాయాలు, ఉపాధి హామీ (MGNREGA), గ్రామీణ గృహనిర్మాణం (PMAY-G), గ్రామీణ రోడ్లు (PMGSY).',
      'మహిళా స్వయం సహాయక సంఘాలు (NRLM / SERP) మరియు జల్ జీవన్ మిషన్ తాగునీటి పథకాలు.',
    ],
    citizenServicesEn: ['MGNREGA job cards & wage payments', 'Gram Panchayat birth/death & building approvals', 'SHG bank linkage & livelihood loans'],
    citizenServicesTe: ['ఉపాధి హామీ జాబ్ కార్డులు & వేతనాలు', 'గ్రామ పంచాయతీ జనన/మరణ ధృవపత్రాలు', 'మహిళా పొదుపు సంఘాల రుణాలు'],
    portalUrl: 'https://rural.gov.in',
    portalLabel: 'rural.gov.in',
  },
  {
    id: 'women-child',
    nameEn: 'Women and Child Development',
    nameTe: 'మహిళా & శిశు సంక్షేమ శాఖ',
    unionMinistryEn: 'Ministry of Women and Child Development',
    unionMinisterCurrent: 'Smt. Annpurna Devi',
    apCounterpartEn: 'Department of Women Development & Child Welfare, AP',
    responsibilitiesEn: [
      'Maternal and child nutrition via Anganwadi centres (Mission Saksham Anganwadi & Poshan 2.0) and early childhood care.',
      'Women safety initiatives (One Stop Centres, 181 Helpline), Beti Bachao Beti Padhao, and child protection (Childline 1098).',
    ],
    responsibilitiesTe: [
      'అంగన్‌వాడీ కేంద్రాల ద్వారా తల్లి-బిడ్డ పోషకాహారం (పోషణ్ 2.0) మరియు పూర్వ ప్రాథమిక విద్య.',
      'మహిళా భద్రతా కేంద్రాలు (వన్ స్టాప్ సెంటర్లు, 181 హెల్ప్‌లైన్), బేటీ బచావో బేటీ పడావో మరియు చైల్డ్‌లైన్ 1098.',
    ],
    citizenServicesEn: ['Anganwadi nutrition & ICDS pre-school care', 'Women Helpline 181 & Childline 1098', 'PM Matru Vandana maternity benefit'],
    citizenServicesTe: ['అంగన్‌వాడీ పోషకాహారం & ప్రీ-స్కూల్ సేవలు', 'మహిళా హెల్ప్‌లైన్ 181 & చైల్డ్‌లైన్ 1098', 'మాతృ వందన ప్రసూతి ఆర్థిక సహాయం'],
    portalUrl: 'https://wcd.gov.in',
    portalLabel: 'wcd.gov.in',
  },
  {
    id: 'it',
    nameEn: 'Information Technology',
    nameTe: 'సమాచార సాంకేతిక శాఖ (IT & ఎలక్ట్రానిక్స్)',
    unionMinistryEn: 'Ministry of Electronics and Information Technology (MeitY)',
    unionMinisterCurrent: 'Shri Ashwini Vaishnaw',
    apCounterpartEn: 'ITE&C Department & RTGS (Real Time Governance Society), AP',
    responsibilitiesEn: [
      'Digital India public infrastructure (UPI, Aadhaar/UIDAI, DigiLocker, UMANG, Bhashini) and national cybersecurity (CERT-In).',
      'Semiconductor & electronics manufacturing policy, AI governance (IndiaAI Mission), and startup/IT park promotion.',
    ],
    responsibilitiesTe: [
      'డిజిటల్ ఇండియా సేవలు (UPI, ఆధార్, డిజిలాకర్, ఉమాంగ్, భాషిణి) మరియు సైబర్ భద్రత (CERT-In).',
      'సెమీకండక్టర్ & ఎలక్ట్రానిక్స్ తయారీ, IndiaAI మిషన్ మరియు ఐటీ పార్కుల అభివృద్ధి.',
    ],
    citizenServicesEn: ['DigiLocker digital certificates & UMANG app', 'Aadhaar e-KYC & CSC Digital Seva centres', 'AP WhatsApp Governance / RTGS citizen portals'],
    citizenServicesTe: ['డిజిలాకర్ సర్టిఫికెట్లు & ఉమాంగ్ యాప్', 'ఆధార్ & మీసేవా/CSC డిజిటల్ సేవలు', 'ఏపీ ఆర్టీజీఎస్ & ఆన్‌లైన్ పౌర సేవలు'],
    portalUrl: 'https://www.meity.gov.in',
    portalLabel: 'meity.gov.in',
  },
  {
    id: 'social-welfare',
    nameEn: 'Social Welfare',
    nameTe: 'సాంఘిక సంక్షేమ శాఖ',
    unionMinistryEn: 'Ministry of Social Justice & Empowerment / Tribal Affairs',
    unionMinisterCurrent: 'Dr. Virendra Kumar',
    apCounterpartEn: 'Social Welfare, BC/SC/ST/Minority Welfare Departments, AP',
    responsibilitiesEn: [
      'Educational scholarships, residential schools/hostels (e.g., Eklavya, Gurukulam), and social security pensions for elderly, widows, and PwDs.',
      'Rehabilitation, assistive devices (ADIP), skill training, and constitutional safeguards against discrimination.',
    ],
    responsibilitiesTe: [
      'విద్యార్థి ఉపకార వేతనాలు, గురుకుల పాఠశాలలు & హాస్టళ్లు మరియు వృద్ధులు, వితంతువులు, దివ్యాంగుల పెన్షన్లు.',
      'నైపుణ్య శిక్షణ, దివ్యాంగుల సహాయ పరికరాలు మరియు సమానత్వ రక్షణ చట్టాల అమలు.',
    ],
    citizenServicesEn: ['Pre/Post-Matric scholarships & hostel admissions', 'UDID Disability ID cards & social pensions', 'Free coaching & livelihood grants'],
    citizenServicesTe: ['ఉపకార వేతనాలు & సంక్షేమ హాస్టల్ ప్రవేశాలు', 'దివ్యాంగుల UDID కార్డులు & సామాజిక పెన్షన్లు', 'ఉచిత పోటీ పరీక్షల శిక్షణ & ఉపాధి సహాయం'],
    portalUrl: 'https://socialjustice.gov.in',
    portalLabel: 'socialjustice.gov.in',
  },
];

export type OfficerCategory = 'all-india' | 'central' | 'state-district';

export interface OfficerProfile {
  id: string;
  titleEn: string;
  titleTe: string;
  shortCode: string;
  category: OfficerCategory;
  categoryLabelEn: string;
  categoryLabelTe: string;
  recruitmentEn: string;
  academyEn: string;
  levelEn: string;
  levelTe: string;
  summaryEn: string;
  summaryTe: string;
  dutiesEn: string[];
  dutiesTe: string[];
  sourceLabel: string;
  sourceUrl: string;
}

export const OFFICER_PROFILES: OfficerProfile[] = [
  {
    id: 'ias',
    titleEn: 'IAS – Indian Administrative Service',
    titleTe: 'ఐఏఎస్ – భారత పరిపాలనా సేవ',
    shortCode: 'IAS',
    category: 'all-india',
    categoryLabelEn: 'All India Service',
    categoryLabelTe: 'అఖిల భారత సర్వీసు',
    recruitmentEn: 'UPSC Civil Services Examination (CSE)',
    academyEn: 'LBSNAA, Mussoorie (Uttarakhand)',
    levelEn: 'Sub-Collector -> District Collector -> Department Secretary -> Cabinet Secretary',
    levelTe: 'సబ్-కలెక్టర్ -> జిల్లా కలెక్టర్ -> శాఖా కార్యదర్శి -> క్యాబినెట్ సెక్రటరీ',
    summaryEn:
      'India’s premier administrative civil service. Officers serve both State Governments (as District Collectors and Department Heads) and the Union Government (policy formulation up to Cabinet Secretary).',
    summaryTe:
      'భారతదేశంలో అత్యున్నత పరిపాలనా సేవ. ఐఏఎస్ అధికారులు రాష్ట్ర ప్రభుత్వాల్లో (జిల్లా కలెక్టర్, శాఖాధిపతి) మరియు కేంద్ర ప్రభుత్వంలో (విధాన రూపకల్పన నుండి క్యాబినెట్ సెక్రటరీ వరకు) సేవలు అందిస్తారు.',
    dutiesEn: [
      'Head district revenue, development schemes, elections (District Election Officer), and disaster management.',
      'Draft laws, manage public budgets, and coordinate all government departments in a district or ministry.',
    ],
    dutiesTe: [
      'జిల్లా రెవెన్యూ, అభివృద్ధి పథకాలు, ఎన్నికలు (జిల్లా ఎన్నికల అధికారి), విపత్తు నిర్వహణకు నేతృత్వం వహిస్తారు.',
      'చట్టాలు/విధానాల రూపకల్పన, బడ్జెట్ నిర్వహణ మరియు అన్ని ప్రభుత్వ శాఖల మధ్య సమన్వయం చేస్తారు.',
    ],
    sourceLabel: 'upsc.gov.in',
    sourceUrl: 'https://www.upsc.gov.in',
  },
  {
    id: 'ips',
    titleEn: 'IPS – Indian Police Service',
    titleTe: 'ఐపీఎస్ – భారత పోలీసు సేవ',
    shortCode: 'IPS',
    category: 'all-india',
    categoryLabelEn: 'All India Service',
    categoryLabelTe: 'అఖిల భారత సర్వీసు',
    recruitmentEn: 'UPSC Civil Services Examination (CSE)',
    academyEn: 'Sardar Vallabhbhai Patel National Police Academy (SVPNPA), Hyderabad',
    levelEn: 'ASP -> Superintendent of Police (SP) -> DIG -> IG -> DGP',
    levelTe: 'ఏఎస్పీ -> జిల్లా ఎస్పీ -> డీఐజీ -> ఐజీ -> డీజీపీ',
    summaryEn:
      'Senior police leadership service responsible for law enforcement, internal security, crime investigation supervision, intelligence, and central forces like CBI, IB, NIA, and CAPFs.',
    summaryTe:
      'శాంతిభద్రతల పరిరక్షణ, అంతర్గత భద్రత, నేర దర్యాప్తు పర్యవేక్షణ మరియు CBI, IB, NIA, కేంద్ర బలగాలకు నాయకత్వం వహించే ఉన్నత పోలీసు సేవ.',
    dutiesEn: [
      'Lead district police administration as SP/Commissioner of Police and maintain public order.',
      'Command intelligence, counter-terrorism, VIP security, and cyber-policing units.',
    ],
    dutiesTe: [
      'జిల్లా ఎస్పీ లేదా పోలీస్ కమిషనర్‌గా జిల్లా పోలీసు యంత్రాంగానికి నాయకత్వం వహిస్తారు.',
      'నిఘా, తీవ్రవాద నిరోధక విభాగాలు, ట్రాఫిక్ మరియు సైబర్ భద్రతా విభాగాలను నడిపిస్తారు.',
    ],
    sourceLabel: 'svpnpa.gov.in',
    sourceUrl: 'https://www.svpnpa.gov.in',
  },
  {
    id: 'ifos',
    titleEn: 'IFoS – Indian Forest Service',
    titleTe: 'ఐఎఫ్‌ఓఎస్ – భారత అటవీ సేవ',
    shortCode: 'IFoS',
    category: 'all-india',
    categoryLabelEn: 'All India Service',
    categoryLabelTe: 'అఖిల భారత సర్వీసు',
    recruitmentEn: 'UPSC Indian Forest Service Examination',
    academyEn: 'Indira Gandhi National Forest Academy (IGNFA), Dehradun',
    levelEn: 'ACF -> Divisional Forest Officer (DFO) -> Conservator -> PCCF',
    levelTe: 'ఏసీఎఫ్ -> జిల్లా అటవీ అధికారి (DFO) -> కన్జర్వేటర్ -> పీసీసీఎఫ్',
    summaryEn:
      'One of India’s three All India Services, dedicated to scientific forest management, wildlife conservation, ecological security, and tribal forest-rights coordination.',
    summaryTe:
      'భారతదేశంలోని మూడు అఖిల భారత సర్వీసులలో ఒకటి. అడవుల శాస్త్రీయ నిర్వహణ, వన్యప్రాణి సంరక్షణ మరియు పర్యావరణ పరిరక్షణకు కృషి చేస్తుంది.',
    dutiesEn: [
      'Manage forest divisions, National Parks, Tiger Reserves, and enforce Wildlife & Forest Conservation Acts.',
      'Lead afforestation, biodiversity protection, and anti-poaching enforcement.',
    ],
    dutiesTe: [
      'అటవీ డివిజన్లు, జాతీయ పార్కులు, టైగర్ రిజర్వ్‌ల నిర్వహణ మరియు అటవీ చట్టాల అమలు.',
      'వనీకరణ, జీవవైవిధ్య పరిరక్షణ మరియు వేట నిరోధక చర్యలు చేపట్టడం.',
    ],
    sourceLabel: 'ignfa.gov.in',
    sourceUrl: 'https://www.ignfa.gov.in',
  },
  {
    id: 'ifs',
    titleEn: 'IFS – Indian Foreign Service',
    titleTe: 'ఐఎఫ్‌ఎస్ – భారత విదేశాంగ సేవ',
    shortCode: 'IFS',
    category: 'central',
    categoryLabelEn: 'Central Service (Group A)',
    categoryLabelTe: 'కేంద్ర సర్వీసు (గ్రూప్ ఎ)',
    recruitmentEn: 'UPSC Civil Services Examination (CSE)',
    academyEn: 'Sushma Swaraj Institute of Foreign Service (SSIFS), New Delhi',
    levelEn: 'Third Secretary -> Consul General -> Ambassador / High Commissioner -> Foreign Secretary',
    levelTe: 'థర్డ్ సెక్రటరీ -> కాన్సుల్ జనరల్ -> రాయబారి / హై కమిషనర్ -> విదేశాంగ కార్యదర్శి',
    summaryEn:
      'India’s diplomatic corps handling international relations, embassies, bilateral treaties, trade diplomacy, and protection of Indian citizens abroad.',
    summaryTe:
      'అంతర్జాతీయ సంబంధాలు, రాయబార కార్యాలయాలు, దౌత్య ఒప్పందాలు మరియు విదేశాల్లోని భారతీయ పౌరుల రక్షణ బాధ్యతలు నిర్వర్తించే దౌత్య సేవ.',
    dutiesEn: [
      'Represent India at foreign Embassies, High Commissions, and the United Nations.',
      'Negotiate diplomatic, economic, cultural, and security partnerships and oversee passport/visa policy.',
    ],
    dutiesTe: [
      'విదేశాల్లోని భారత రాయబార కార్యాలయాలు మరియు ఐక్యరాజ్యసమితిలో భారతదేశానికి ప్రాతినిధ్యం వహిస్తారు.',
      'ద్వైపాక్షిక ఒప్పందాలు, వాణిజ్య సంబంధాలు మరియు పాస్‌పోర్ట్/వీసా సేవలను పర్యవేక్షిస్తారు.',
    ],
    sourceLabel: 'mea.gov.in',
    sourceUrl: 'https://www.mea.gov.in',
  },
  {
    id: 'irs',
    titleEn: 'IRS – Indian Revenue Service',
    titleTe: 'ఐఆర్‌ఎస్ – భారత రెవెన్యూ సేవ',
    shortCode: 'IRS',
    category: 'central',
    categoryLabelEn: 'Central Service (Group A)',
    categoryLabelTe: 'కేంద్ర సర్వీసు (గ్రూప్ ఎ)',
    recruitmentEn: 'UPSC Civil Services Examination (CSE)',
    academyEn: 'NADT Nagpur (Income Tax) & NACIN Palasamudram, AP (Customs/GST)',
    levelEn: 'Assistant Commissioner -> Commissioner -> Principal Chief Commissioner',
    levelTe: 'అసిస్టెంట్ కమిషనర్ -> కమిషనర్ -> ప్రిన్సిపల్ చీఫ్ కమిషనర్',
    summaryEn:
      'Administers India’s direct taxes (IRS–Income Tax under CBDT) and indirect taxes/border customs (IRS–Customs & Indirect Taxes under CBIC).',
    summaryTe:
      'దేశ ప్రత్యక్ష పన్నులు (ఆదాయపు పన్ను - CBDT) మరియు పరోక్ష పన్నులు (GST & కస్టమ్స్ - CBIC) నిర్వహించే కేంద్ర ఆర్థిక సేవ.',
    dutiesEn: [
      'Tax policy execution, revenue collection, anti-tax-evasion investigations, and digital tax compliance.',
      'Prevent smuggling, customs fraud, and illicit financial flows at ports and borders.',
    ],
    dutiesTe: [
      'పన్నుల వసూలు, పన్ను ఎగవేత నిరోధక విచారణలు మరియు డిజిటల్ పన్ను పాలన నిర్వహణ.',
      'ఓడరేవులు, విమానాశ్రయాలలో అక్రమ రవాణా మరియు కస్టమ్స్ మోసాలను అరికట్టడం.',
    ],
    sourceLabel: 'incometaxindia.gov.in',
    sourceUrl: 'https://www.incometaxindia.gov.in',
  },
  {
    id: 'ies',
    titleEn: 'IES – Indian Engineering Services',
    titleTe: 'ఐఈఎస్ – భారత ఇంజనీరింగ్ సేవలు',
    shortCode: 'IES',
    category: 'central',
    categoryLabelEn: 'Central Technical Service (Group A)',
    categoryLabelTe: 'కేంద్ర సాంకేతిక సర్వీసు',
    recruitmentEn: 'UPSC Engineering Services Examination (ESE)',
    academyEn: 'Departmental Engineering Training Institutes (CPWD, CWC, MES, Border Roads)',
    levelEn: 'Assistant Executive Engineer -> Executive Engineer -> Chief Engineer',
    levelTe: 'అసిస్టెంట్ ఎగ్జిక్యూటివ్ ఇంజనీర్ -> ఎగ్జిక్యూటివ్ ఇంజనీర్ -> చీఫ్ ఇంజనీర్',
    summaryEn:
      'Techno-managerial Group-A engineers managing India’s public infrastructure across Civil, Mechanical, Electrical, and Electronics & Telecom domains.',
    summaryTe:
      'సివిల్, మెకానికల్, ఎలక్ట్రికల్, ఎలక్ట్రానిక్స్ విభాగాల్లో భారత జాతీయ మౌలిక సదుపాయాలను నిర్మించే మరియు నిర్వహించే ఉన్నత ఇంజనీర్ల సేవ.',
    dutiesEn: [
      'Design and execute national bridges, highways, power grids, dams (CWC), telecom networks, and defence works.',
      'Maintain technical safety standards and project procurement.',
    ],
    dutiesTe: [
      'జాతీయ వంతెనలు, రహదారులు, విద్యుత్ గ్రిడ్‌లు, ఆనకట్టలు (CWC) మరియు రక్షణ నిర్మాణాల రూపకల్పన.',
      'సాంకేతిక నాణ్యత ప్రమాణాలు మరియు ప్రాజెక్టు పర్యవేక్షణ.',
    ],
    sourceLabel: 'upsc.gov.in',
    sourceUrl: 'https://www.upsc.gov.in',
  },
  {
    id: 'iaas',
    titleEn: 'IA&AS – Indian Audit & Accounts Service',
    titleTe: 'ఐఏ & ఏఎస్ – భారత ఆడిట్ మరియు అకౌంట్స్ సేవ',
    shortCode: 'IA&AS',
    category: 'central',
    categoryLabelEn: 'Central Service (Group A)',
    categoryLabelTe: 'కేంద్ర సర్వీసు (గ్రూప్ ఎ)',
    recruitmentEn: 'UPSC Civil Services Examination (CSE)',
    academyEn: 'National Academy of Audit and Accounts (NAAA), Shimla',
    levelEn: 'Assistant Accountant General -> Accountant General -> Deputy CAG',
    levelTe: 'అసిస్టెంట్ అకౌంటెంట్ జనరల్ -> అకౌంటెంట్ జనరల్ -> డిప్యూటీ కాగ్',
    summaryEn:
      'Functions under the Comptroller and Auditor General of India (CAG, Article 148) to audit public funds and maintain Union and State government accounts.',
    summaryTe:
      'భారత కాగ్ (CAG - ఆర్టికల్ 148) ఆధ్వర్యంలో కేంద్ర మరియు రాష్ట్ర ప్రభుత్వాల ప్రజా నిధుల వ్యయాన్ని ఆడిట్ చేసే మరియు లెక్కలు నిర్వహించే సేవ.',
    dutiesEn: [
      'Conduct financial, compliance, and performance audits of ministries, PSUs, and welfare spending.',
      'Prepare independent audit reports tabled before Parliament and State Legislatures.',
    ],
    dutiesTe: [
      'మంత్రిత్వ శాఖలు, ప్రభుత్వ రంగ సంస్థలు మరియు పథకాల వ్యయంపై స్వతంత్ర ఆడిట్ నిర్వహణ.',
      'పార్లమెంట్ మరియు రాష్ట్ర శాసనసభలకు సమర్పించే కాగ్ ఆడిట్ నివేదికల తయారీ.',
    ],
    sourceLabel: 'cag.gov.in',
    sourceUrl: 'https://cag.gov.in',
  },
  {
    id: 'railway-services',
    titleEn: 'Indian Railway Services (IRMS / IRTS / IRSE)',
    titleTe: 'భారత రైల్వే సేవలు (IRMS / IRTS / IRSE)',
    shortCode: 'IRMS',
    category: 'central',
    categoryLabelEn: 'Central Railway Service (Group A)',
    categoryLabelTe: 'కేంద్ర రైల్వే సర్వీసు',
    recruitmentEn: 'UPSC CSE / IRMS Recruitment & ESE',
    academyEn: 'National Academy of Indian Railways (NAIR), Vadodara',
    levelEn: 'Assistant Officer -> Divisional Railway Manager (DRM) -> General Manager -> Railway Board',
    levelTe: 'అసిస్టెంట్ ఆఫీసర్ -> డివిజనల్ రైల్వే మేనేజర్ (DRM) -> జనరల్ మేనేజర్ -> రైల్వే బోర్డు',
    summaryEn:
      'Manages traffic operations (IRTS), railway accounts, personnel, and engineering wings (IRSE/IRSME/IRSEE) across Indian Railways.',
    summaryTe:
      'భారతీయ రైల్వేలో రైళ్ల రాకపోకలు, భద్రత, ఇంజనీరింగ్, అకౌంట్స్ మరియు డివిజనల్ నిర్వహణ బాధ్యతలు చూసే ఉన్నత సర్వీసులు.',
    dutiesEn: [
      'Oversee passenger and freight train scheduling, track engineering, signalling safety, and railway divisions.',
      'Coordinate station upgrades, high-speed corridors, and freight logistics.',
    ],
    dutiesTe: [
      'ప్రయాణికుల & సరుకు రైళ్ల షెడ్యూలింగ్, ట్రాక్ & సిగ్నలింగ్ భద్రత మరియు రైల్వే డివిజన్ల నిర్వహణ.',
      'స్టేషన్ల ఆధునీకరణ మరియు రవాణా సామర్థ్య పెంపు.',
    ],
    sourceLabel: 'indianrailways.gov.in',
    sourceUrl: 'https://indianrailways.gov.in',
  },
  {
    id: 'district-collector',
    titleEn: 'District Collector & District Magistrate (DC / DM)',
    titleTe: 'జిల్లా కలెక్టర్ & జిల్లా మేజిస్ట్రేట్ (DC / DM)',
    shortCode: 'DC / DM',
    category: 'state-district',
    categoryLabelEn: 'District Chief Executive',
    categoryLabelTe: 'జిల్లా ప్రధాన పరిపాలనాధికారి',
    recruitmentEn: 'IAS (or promoted Senior State Civil Service officers)',
    academyEn: 'LBSNAA & State Administrative Training Institutes',
    levelEn: 'Head of District Administration',
    levelTe: 'జిల్లా పరిపాలనా అధినేత',
    summaryEn:
      'The pivotal administrative head of a district combining three historic roles: District Collector (land & revenue), District Magistrate (law, order & executive magistracy), and Chief Coordinator of district development.',
    summaryTe:
      'ఒక జిల్లాకు సర్వోన్నత పాలనాధికారి. వీరు జిల్లా కలెక్టర్‌గా రెవెన్యూ, జిల్లా మేజిస్ట్రేట్‌గా శాంతిభద్రతలు మరియు అభివృద్ధి కార్యక్రమాలకు ప్రధాన సమన్వయకర్తగా పనిచేస్తారు.',
    dutiesEn: [
      'Supervise land revenue, RDOs/Tahsildars, public welfare delivery, health/education reviews, and disaster relief.',
      'Act as District Election Officer (DEO-Elections) and chair District Disaster Management Authority (DDMA).',
    ],
    dutiesTe: [
      'భూ రెవెన్యూ, RDO/తహసీల్దార్లు, సంక్షేమ పథకాలు, విద్య, ఆరోగ్య సమీక్షలు మరియు విపత్తు సహాయాన్ని పర్యవేక్షిస్తారు.',
      'జిల్లా ఎన్నికల అధికారిగా మరియు జిల్లా విపత్తు నిర్వహణ అథారిటీ చైర్మన్‌గా వ్యవహరిస్తారు.',
    ],
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in',
  },
  {
    id: 'deo',
    titleEn: 'District Education Officer (DEO)',
    titleTe: 'జిల్లా విద్యాధికారి (DEO)',
    shortCode: 'DEO',
    category: 'state-district',
    categoryLabelEn: 'District Education Administration',
    categoryLabelTe: 'జిల్లా విద్యా పరిపాలన',
    recruitmentEn: 'State Public Service Commission / Senior Education Service Promotion',
    academyEn: 'SCERT / State Educational Leadership Institutes',
    levelEn: 'District Head of School Education',
    levelTe: 'జిల్లా పాఠశాల విద్యా శాఖ అధిపతి',
    summaryEn:
      'Chief educational officer of a district responsible for school academic quality, board examinations (SSC/Class 10), teacher transfers/postings, textbook distribution, and MEO supervision.',
    summaryTe:
      'జిల్లాలోని పాఠశాలల విద్యా నాణ్యత, పదో తరగతి బోర్డు పరీక్షలు, ఉపాధ్యాయుల నిర్వహణ, పాఠ్యపుస్తకాల పంపిణీ మరియు MEOల పర్యవేక్షణ చూసే జిల్లా ప్రధాన విద్యాధికారి.',
    dutiesEn: [
      'Inspect government, aided, and private recognized schools across all mandals in the district.',
      'Coordinate Samagra Shiksha grants, midday meals, scholarship verifications, and student safety norms.',
    ],
    dutiesTe: [
      'జిల్లాలోని అన్ని మండలాల్లో ఉన్న ప్రభుత్వ, ఎయిడెడ్ మరియు గుర్తింపు పొందిన ప్రైవేట్ పాఠశాలలను తనిఖీ చేస్తారు.',
      'సమగ్ర శిక్ష నిధులు, మధ్యాహ్న భోజనం, పరీక్షల నిర్వహణ మరియు విద్యార్థుల భద్రతా ప్రమాణాలను పర్యవేక్షిస్తారు.',
    ],
    sourceLabel: 'cse.ap.gov.in',
    sourceUrl: 'https://cse.ap.gov.in',
  },
  {
    id: 'meo',
    titleEn: 'Mandal Education Officer (MEO)',
    titleTe: 'మండల విద్యాధికారి (MEO)',
    shortCode: 'MEO',
    category: 'state-district',
    categoryLabelEn: 'Mandal / Block Education',
    categoryLabelTe: 'మండల స్థాయి విద్యా పాలన',
    recruitmentEn: 'State Education Service (Promoted School Complex Headmasters / PSC)',
    academyEn: 'DIET & State Education Dept Training',
    levelEn: 'Mandal Level Educational Supervisor',
    levelTe: 'మండల స్థాయి పాఠశాలల పర్యవేక్షణాధికారి',
    summaryEn:
      'Grassroots block/mandal-level education officer working directly with Primary, Upper Primary, and High Schools to monitor student attendance, teaching quality, textbooks, and midday meals.',
    summaryTe:
      'మండలంలోని ప్రాథమిక, ప్రాథమికోన్నత మరియు ఉన్నత పాఠశాలలతో నేరుగా పనిచేస్తూ విద్యార్థుల హాజరు, బోధనా నాణ్యత, పుస్తకాలు మరియు మధ్యాహ్న భోజనాన్ని పర్యవేక్షించే అధికారి.',
    dutiesEn: [
      'Conduct regular academic inspections of mandal schools and guide school headmasters and teachers.',
      'Act as bridge between schools in the mandal and the District Education Officer (DEO).',
    ],
    dutiesTe: [
      'మండలంలోని పాఠశాలలను క్రమం తప్పకుండా తనిఖీ చేసి ప్రధానోపాధ్యాయులు, ఉపాధ్యాయులకు మార్గదర్శకత్వం వహిస్తారు.',
      'పాఠశాలలకు మరియు జిల్లా విద్యాధికారికి (DEO) మధ్య కీలక వారధిగా పనిచేస్తారు.',
    ],
    sourceLabel: 'cse.ap.gov.in',
    sourceUrl: 'https://cse.ap.gov.in',
  },
  {
    id: 'rdo-tahsildar',
    titleEn: 'Revenue Divisional Officer (RDO) & Tahsildar (MRO)',
    titleTe: 'ఆర్డీఓ (RDO) & తహసీల్దార్ (MRO)',
    shortCode: 'RDO / MRO',
    category: 'state-district',
    categoryLabelEn: 'Sub-Division & Mandal Revenue',
    categoryLabelTe: 'డివిజన్ & మండల రెవెన్యూ పాలన',
    recruitmentEn: 'State PSC Group-I (RDO / Deputy Collector) & Group-II / Promotion (Tahsildar)',
    academyEn: 'APHRDI / State Revenue Training Centres',
    levelEn: 'Division Head (RDO) & Mandal Revenue Head (Tahsildar)',
    levelTe: 'రెవెన్యూ డివిజన్ (RDO) & మండల స్థాయి (తహసీల్దార్)',
    summaryEn:
      'RDO oversees a Revenue Division comprising multiple mandals and acts as Sub-Divisional Magistrate (SDM). Tahsildar (Mandal Revenue Officer / MRO) heads mandal revenue, land records, and certificates.',
    summaryTe:
      'ఆర్డీఓ పలు మండలాలతో కూడిన రెవెన్యూ డివిజన్‌కు అధిపతి మరియు సబ్-డివిజనల్ మేజిస్ట్రేట్ (SDM). తహసీల్దార్ (MRO) మండల స్థాయి భూమి రికార్డులు, ధృవపత్రాలు మరియు విపత్తు సహాయ బాధ్యతలు చూస్తారు.',
    dutiesEn: [
      'RDO: Hears land appeals, supervises Tahsildars, handles land acquisition, and maintains law & order as SDM.',
      'Tahsildar: Updates Adangal/land records, issues caste/income/residence certificates, and oversees flood/drought relief in the mandal.',
    ],
    dutiesTe: [
      'ఆర్డీఓ: భూ వివాదాల అప్పీళ్ల విచారణ, తహసీల్దార్ల పర్యవేక్షణ, భూసేకరణ మరియు SDMగా శాంతిభద్రతల నిర్వహణ.',
      'తహసీల్దార్: భూమి రికార్డుల నవీకరణ, కుల/ఆదాయ/నివాస సర్టిఫికెట్ల జారీ మరియు మండల విపత్తు సహాయ పర్యవేక్షణ.',
    ],
    sourceLabel: 'ap.gov.in',
    sourceUrl: 'https://www.ap.gov.in',
  },
  {
    id: 'municipal-commissioner',
    titleEn: 'Municipal Commissioner',
    titleTe: 'మున్సిపల్ కమిషనర్',
    shortCode: 'MC',
    category: 'state-district',
    categoryLabelEn: 'Urban Local Administration',
    categoryLabelTe: 'పట్టణ స్థానిక సంస్థ పాలన',
    recruitmentEn: 'IAS (Major Corporations) / State Municipal Administrative Service',
    academyEn: 'CDMA / National Institute of Urban Affairs',
    levelEn: 'Chief Executive of Municipality / Municipal Corporation',
    levelTe: 'మున్సిపాలిటీ / కార్పొరేషన్ ప్రధాన కార్యనిర్వాహణాధికారి',
    summaryEn:
      'Executive head of an urban local body (Municipality or Municipal Corporation) implementing elected Council resolutions, urban sanitation, drinking water, streetlights, and town planning.',
    summaryTe:
      'మున్సిపాలిటీ లేదా నగరపాలక సంస్థ కార్యనిర్వాహక అధిపతి. పారిశుద్ధ్యం, తాగునీటి సరఫరా, వీధి దీపాలు, టౌన్ ప్లానింగ్ మరియు ఆస్తి పన్ను పాలనను నిర్వహిస్తారు.',
    dutiesEn: [
      'Manage municipal budget, property tax collection, solid waste management, and urban infrastructure.',
      'Issue building plan approvals, trade licenses, and urban birth/death certificates.',
    ],
    dutiesTe: [
      'మున్సిపల్ బడ్జెట్, ఆస్తి పన్ను వసూలు, ఘన వ్యర్థాల నిర్వహణ మరియు పట్టణ మౌలిక వసతుల పర్యవేక్షణ.',
      'భవన నిర్మాణ అనుమతులు, ట్రేడ్ లైసెన్సులు మరియు పట్టణ జనన/మరణ ధృవపత్రాల జారీ.',
    ],
    sourceLabel: 'cdma.ap.gov.in',
    sourceUrl: 'https://cdma.ap.gov.in',
  },
  {
    id: 'village-panchayat-secretary',
    titleEn: 'Village & Panchayat Secretaries / Sachivalayam Functionaries',
    titleTe: 'గ్రామ & పంచాయతీ కార్యదర్శులు / సచివాలయ సిబ్బంది',
    shortCode: 'PS / VS',
    category: 'state-district',
    categoryLabelEn: 'Village & Panchayat Governance',
    categoryLabelTe: 'గ్రామ స్థాయి పరిపాలన',
    recruitmentEn: 'State District Selection / Public Service Recruitment',
    academyEn: 'State Institute of Rural Development (SIRD)',
    levelEn: 'Gram Panchayat & Village Secretariat Frontline Administration',
    levelTe: 'గ్రామ పంచాయతీ & గ్రామ సచివాలయ స్థాయి పాలన',
    summaryEn:
      'Frontline public servants linking villagers directly with government services—maintaining Gram Panchayat minutes, sanitation, drinking water, pension verification, and certificates.',
    summaryTe:
      'గ్రామ ప్రజలకు ప్రభుత్వ సేవలను నేరుగా అందించే క్షేత్రస్థాయి సిబ్బంది—గ్రామ సభ రికార్డులు, పారిశుద్ధ్యం, తాగునీరు, పెన్షన్లు మరియు ధృవపత్రాల సేవలు నిర్వర్తిస్తారు.',
    dutiesEn: [
      'Convene Gram Sabha & Panchayat meetings, maintain village asset registers, and oversee drinking water & street lighting.',
      'Deliver revenue, welfare, digital, and agriculture citizen services at the Village/Ward Secretariat level.',
    ],
    dutiesTe: [
      'గ్రామసభ, పంచాయతీ సమావేశాల నిర్వహణ, గ్రామ రిజిస్టర్లు, తాగునీరు & వీధి దీపాల పర్యవేక్షణ.',
      'గ్రామ/వార్డు సచివాలయం ద్వారా సంక్షేమ, రెవెన్యూ మరియు డిజిటల్ సేవలను ప్రజలకు అందించడం.',
    ],
    sourceLabel: 'bm-sgsw.ap.gov.in',
    sourceUrl: 'https://bm-sgsw.ap.gov.in',
  },
  {
    id: 'sp-dsp-si',
    titleEn: 'Police Leadership & Field Officers (SP, DSP, SI)',
    titleTe: 'పోలీస్ అధికారులు (SP, DSP, SI)',
    shortCode: 'SP / DSP / SI',
    category: 'state-district',
    categoryLabelEn: 'District & Station Police Hierarchy',
    categoryLabelTe: 'జిల్లా & స్టేషన్ స్థాయి పోలీస్ యంత్రాంగం',
    recruitmentEn: 'SP: IPS (UPSC) · DSP: State PSC Group-I / Promotion · SI: State Police Recruitment Board',
    academyEn: 'SVPNPA Hyderabad (IPS) & State Police Academies',
    levelEn: 'District Police Head (SP) -> Sub-Division (DSP) -> Police Station (SI)',
    levelTe: 'జిల్లా ఎస్పీ (SP) -> సబ్-డివిజన్ (DSP) -> పోలీస్ స్టేషన్ (SI)',
    summaryEn:
      'The operational spine of law & order in every district: Superintendent of Police (SP) leads the district force, Deputy SP (DSP/SDPO) supervises sub-divisions, and Sub-Inspector (SI) serves as Station House Officer.',
    summaryTe:
      'ప్రతి జిల్లాలో శాంతిభద్రతలకు వెన్నెముక: ఎస్పీ జిల్లా పోలీస్ దళానికి, డీఎస్పీ (SDPO) సబ్-డివిజన్‌కు మరియు సబ్-ఇన్‌స్పెక్టర్ (SI) పోలీస్ స్టేషన్‌కు బాధ్యత వహిస్తారు.',
    dutiesEn: [
      'SP: Oversees district crime control, traffic, intelligence, and police station discipline.',
      'DSP: Supervises Circle Inspectors and Police Stations across a sub-division; investigates sensitive cases.',
      'SI: Registers FIRs, conducts primary field investigations, patrols beats, and files charge sheets.',
    ],
    dutiesTe: [
      'SP: జిల్లా మొత్తం నేర నియంత్రణ, ట్రాఫిక్, నిఘా మరియు స్టేషన్ల పనితీరును పర్యవేక్షిస్తారు.',
      'DSP: ఒక సబ్-డివిజన్‌లోని సర్కిల్స్, పోలీస్ స్టేషన్లను పర్యవేక్షిస్తూ కీలక కేసులను దర్యాప్తు చేస్తారు.',
      'SI: ఎఫ్‌ఐఆర్ (FIR) నమోదు చేసి ప్రాథమిక దర్యాప్తు, పెట్రోలింగ్ మరియు చార్జ్‌షీట్ దాఖలు చేస్తారు.',
    ],
    sourceLabel: 'citizen.appolice.gov.in',
    sourceUrl: 'https://citizen.appolice.gov.in',
  },
  {
    id: 'govt-teachers',
    titleEn: 'Government School Teachers (SGT, School Assistant, Headmaster)',
    titleTe: 'ప్రభుత్వ పాఠశాల ఉపాధ్యాయులు (SGT, SA, HM)',
    shortCode: 'Teachers',
    category: 'state-district',
    categoryLabelEn: 'Public School Educators',
    categoryLabelTe: 'ప్రభుత్వ పాఠశాల బోధనా సిబ్బంది',
    recruitmentEn: 'State TET & Mega DSC (District Selection Committee)',
    academyEn: 'DIET / B.Ed / SCERT Continuous Teacher Training',
    levelEn: 'Foundational, Primary, Upper Primary & High School Educators',
    levelTe: 'ప్రాథమిక, ప్రాథమికోన్నత & ఉన్నత పాఠశాల ఉపాధ్యాయులు',
    summaryEn:
      'Backbone of universal public education under the Right to Education Act (Article 21A), nurturing literacy, numeracy, science, Telugu/English fluency, and civic values.',
    summaryTe:
      'విద్యా హక్కు చట్టం (ఆర్టికల్ 21A) కింద ప్రతి విద్యార్థికి అక్షరాస్యత, గణితం, సైన్స్, భాషా నైపుణ్యాలు మరియు పౌర విలువలు అందించే విద్యా వ్యవస్థ వెన్నెముక.',
    dutiesEn: [
      'Deliver classroom instruction, continuous evaluation, remedial learning, and co-curricular mentoring.',
      'Coordinate parent–teacher committees (SMCs) and implement FLN (Foundational Literacy & Numeracy).',
    ],
    dutiesTe: [
      'తరగతి గది బోధన, నిరంతర మూల్యాంకనం, ప్రత్యేక శిక్షణ మరియు విద్యార్థుల సర్వతోముఖాభివృద్ధికి కృషి చేస్తారు.',
      'తల్లిదండ్రుల కమిటీలు (SMC) మరియు కనీస అభ్యాస సామర్థ్యాల (FLN) సాధనలో కీలక పాత్ర పోషిస్తారు.',
    ],
    sourceLabel: 'cse.ap.gov.in',
    sourceUrl: 'https://cse.ap.gov.in',
  },
];

export interface ApCabinetMinister {
  name: string;
  roleEn: string;
  roleTe: string;
  portfoliosEn: string;
  portfoliosTe: string;
}

export interface ApSchemeItem {
  id: string;
  nameEn: string;
  nameTe: string;
  departmentEn: string;
  summaryEn: string;
  summaryTe: string;
  portalLabel: string;
  portalUrl: string;
}

export const AP_GOVT_DATA = {
  lastUpdated: LAST_UPDATED_DATE,
  capitalRegion: 'Amaravati',
  legislatureSeats: '175 Assembly (MLA) · 58 Council (MLC) · 25 Lok Sabha · 11 Rajya Sabha',
  governor: {
    name: 'Shri Syed Abdul Nazeer',
    titleEn: 'Governor of Andhra Pradesh (Current)',
    titleTe: 'ఆంధ్రప్రదేశ్ గవర్నర్ (ప్రస్తుతం)',
    since: 'February 24, 2023',
    noteEn: 'Former Judge of the Supreme Court of India; constitutional head of Andhra Pradesh.',
    noteTe: 'భారత సుప్రీంకోర్టు మాజీ న్యాయమూర్తి; ఆంధ్రప్రదేశ్ రాజ్యాంగ అధినేత.',
    sourceUrl: 'https://governor.ap.gov.in',
  },
  chiefMinister: {
    name: 'Shri N. Chandrababu Naidu',
    titleEn: 'Chief Minister of Andhra Pradesh (Current)',
    titleTe: 'ఆంధ్రప్రదేశ్ ముఖ్యమంత్రి (ప్రస్తుతం)',
    since: 'June 12, 2024',
    noteEn: 'Leader of Telugu Desam Party (TDP); holds General Administration, Law & Order, and Public Enterprises.',
    noteTe: 'తెలుగుదేశం పార్టీ అధినేత; సాధారణ పరిపాలన, శాంతిభద్రతలు మరియు ప్రభుత్వ రంగ సంస్థల శాఖలు నిర్వహిస్తున్నారు.',
    sourceUrl: 'https://www.ap.gov.in',
  },
  deputyCm: {
    name: 'Shri Konidela Pawan Kalyan',
    titleEn: 'Deputy Chief Minister of Andhra Pradesh (Current)',
    titleTe: 'ఆంధ్రప్రదేశ్ ఉప ముఖ్యమంత్రి (ప్రస్తుతం)',
    since: 'June 12, 2024',
    noteEn: 'Holds Panchayati Raj, Rural Development & Rural Water Supply, Environment, Forests, and Science & Technology.',
    noteTe: 'పంచాయతీ రాజ్, గ్రామీణాభివృద్ధి & గ్రామీణ తాగునీరు, అటవీ, పర్యావరణ మరియు సైన్స్ & టెక్నాలజీ శాఖలు నిర్వహిస్తున్నారు.',
    sourceUrl: 'https://www.ap.gov.in',
  },
  cabinetMinisters: [
    {
      name: 'Shri Nara Lokesh',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Human Resources Development (School & Higher Education), ITE&C, Real Time Governance (RTGS)',
      portfoliosTe: 'మానవ వనరుల అభివృద్ధి (విద్య), ఐటీ & ఎలక్ట్రానిక్స్, ఆర్టీజీఎస్',
    },
    {
      name: 'Smt. Vangalapudi Anitha',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Home Affairs & Disaster Management',
      portfoliosTe: 'హోం & విపత్తు నిర్వహణ శాఖ',
    },
    {
      name: 'Shri Payyavula Keshav',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Finance, Planning, Commercial Taxes & Legislative Affairs',
      portfoliosTe: 'ఆర్థిక, ప్రణాళిక, వాణిజ్య పన్నులు & శాసనసభ వ్యవహారాలు',
    },
    {
      name: 'Shri Anagani Satya Prasad',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Revenue, Registration & Stamps',
      portfoliosTe: 'రెవెన్యూ, రిజిస్ట్రేషన్ & స్టాంపుల శాఖ',
    },
    {
      name: 'Shri Satya Kumar Yadav',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Health, Family Welfare & Medical Education',
      portfoliosTe: 'ఆరోగ్యం, కుటుంబ సంక్షేమం & వైద్య విద్య',
    },
    {
      name: 'Shri Kinjarapu Atchannaidu',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Agriculture, Cooperation, Marketing & Animal Husbandry',
      portfoliosTe: 'వ్యవసాయం, సహకార, మార్కెటింగ్ & పశుసంవర్ధక శాఖ',
    },
    {
      name: 'Shri Ponguru Narayana',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Municipal Administration & Urban Development',
      portfoliosTe: 'పురపాలక పరిపాలన & పట్టణాభివృద్ధి',
    },
    {
      name: 'Dr. Nimmala Rama Naidu',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Water Resources Development (Irrigation)',
      portfoliosTe: 'జలవనరుల అభివృద్ధి (నీటిపారుదల)',
    },
    {
      name: 'Dr. Dola Sree Bala Veeranjaneya Swamy',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Social Welfare, Disabled & Senior Citizen Welfare, Gram/Ward Sachivalayam',
      portfoliosTe: 'సాంఘిక సంక్షేమం, దివ్యాంగ & వృద్ధుల సంక్షేమం, సచివాలయ శాఖ',
    },
    {
      name: 'Smt. Gummadi Sandhya Rani',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Women & Child Welfare, Tribal Welfare',
      portfoliosTe: 'మహిళా & శిశు సంక్షేమం, గిరిజన సంక్షేమం',
    },
    {
      name: 'Shri Nasyam Mohammed Farooq',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Law & Justice, Minority Welfare',
      portfoliosTe: 'న్యాయ శాఖ & మైనారిటీ సంక్షేమం',
    },
    {
      name: 'Shri B. C. Janardhan Reddy',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Roads & Buildings, Infrastructure & Investments',
      portfoliosTe: 'రోడ్లు & భవనాలు, మౌలిక సదుపాయాలు',
    },
    {
      name: 'Shri Nadendla Manohar',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Food & Civil Supplies, Consumer Affairs',
      portfoliosTe: 'ఆహార & పౌరసరఫరాలు, వినియోగదారుల వ్యవహారాలు',
    },
    {
      name: 'Shri Gottipati Ravi Kumar',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Energy',
      portfoliosTe: 'ఇంధన (విద్యుత్) శాఖ',
    },
    {
      name: 'Shri T. G. Bharath',
      roleEn: 'Cabinet Minister',
      roleTe: 'క్యాబినెట్ మంత్రి',
      portfoliosEn: 'Industries, Commerce & Food Processing',
      portfoliosTe: 'పరిశ్రమలు, వాణిజ్యం & ఫుడ్ ప్రాసెసింగ్',
    },
  ] as ApCabinetMinister[],
  adminChains: [
    {
      wingEn: 'District & Revenue Administration',
      wingTe: 'జిల్లా & రెవెన్యూ పరిపాలన',
      chainEn: 'CCLA (State) → District Collector & DM → Joint Collector → RDO / Sub-Collector → Tahsildar (MRO) → Village Revenue Officer (VRO)',
      chainTe: 'CCLA (రాష్ట్రం) → జిల్లా కలెక్టర్ → జాయింట్ కలెక్టర్ → ఆర్డీఓ (RDO) → తహసీల్దార్ (MRO) → గ్రామ రెవెన్యూ అధికారి (VRO)',
      portal: 'https://webland.ap.gov.in',
    },
    {
      wingEn: 'School Education Administration',
      wingTe: 'పాఠశాల విద్యా పరిపాలన',
      chainEn: 'Commissioner of School Education (CSE AP) → Regional Joint Director (RJD) → District Education Officer (DEO) → DyEO → Mandal Education Officer (MEO) → School Complex & Headmasters',
      chainTe: 'పాఠశాల విద్యా కమిషనర్ (CSE AP) → RJD → జిల్లా విద్యాధికారి (DEO) → డిప్యూటీ ఈఓ → మండల విద్యాధికారి (MEO) → ప్రధానోపాధ్యాయులు',
      portal: 'https://cse.ap.gov.in',
    },
    {
      wingEn: 'Police Administration',
      wingTe: 'పోలీస్ పరిపాలన',
      chainEn: 'Director General of Police (DGP AP) → IGP / DIG Range → District SP / Commissioner of Police → Additional SP → DSP (SDPO) → Circle Inspector (CI) → Sub-Inspector (SI)',
      chainTe: 'డీజీపీ (DGP AP) → ఐజీ / డీఐజీ → జిల్లా ఎస్పీ / పోలీస్ కమిషనర్ → ఏఎస్పీ → డీఎస్పీ → సీఐ → సబ్-ఇన్‌స్పెక్టర్ (SI)',
      portal: 'https://citizen.appolice.gov.in',
    },
    {
      wingEn: 'Municipal & Urban Administration',
      wingTe: 'పురపాలక & పట్టణ పాలన',
      chainEn: 'CDMA AP → Regional Director (RDMA) → Municipal Commissioner (Mayor & Elected Council) → Town Planning / Engineering Wings → Ward Sachivalayam',
      chainTe: 'CDMA AP → ప్రాంతీయ డైరెక్టర్ → మున్సిపల్ కమిషనర్ (మేయర్ & కౌన్సిల్) → టౌన్ ప్లానింగ్ → వార్డు సచివాలయం',
      portal: 'https://cdma.ap.gov.in',
    },
    {
      wingEn: 'Panchayat & Sachivalayam Governance',
      wingTe: 'పంచాయతీ & సచివాలయ పాలన',
      chainEn: 'Directorate of Gram/Ward Sachivalayam & Panchayat Raj → Zilla Parishad (CEO) → District Panchayat Officer (DPO) → MPDO → Panchayat Secretary & Gram Sachivalayam Staff',
      chainTe: 'సచివాలయ & పంచాయతీ డైరెక్టరేట్ → జిల్లా పరిషత్ (CEO) → DPO → ఎంపీడీఓ → పంచాయతీ కార్యదర్శి & గ్రామ సచివాలయం',
      portal: 'https://bm-sgsw.ap.gov.in',
    },
  ],
  welfareSchemes: [
    {
      id: 'ntr-bharosa',
      nameEn: 'NTR Bharosa Social Security Pensions',
      nameTe: 'ఎన్టీఆర్ భరోసా సామాజిక భద్రతా పెన్షన్లు',
      departmentEn: 'SERP / Panchayat Raj & Rural Development, AP',
      summaryEn: 'Monthly social security financial assistance for elderly citizens, widows, persons with disabilities, and vulnerable occupational groups delivered via Gram/Ward Sachivalayams.',
      summaryTe: 'వృద్ధులు, వితంతువులు, దివ్యాంగులు మరియు చేతివృత్తిదారులకు గ్రామ/వార్డు సచివాలయాల ద్వారా నెలవారీ సామాజిక భద్రతా పెన్షన్ సహాయం.',
      portalLabel: 'sspensions.ap.gov.in',
      portalUrl: 'https://sspensions.ap.gov.in',
    },
    {
      id: 'thalliki-vandanam',
      nameEn: 'Thalliki Vandanam (Education Support)',
      nameTe: 'తల్లికి వందనం (విద్యా ప్రోత్సాహక పథకం)',
      departmentEn: 'Department of School Education, AP',
      summaryEn: 'Annual financial assistance to mothers/guardians of school-going children (Classes 1 to 12) to support uninterrupted school enrolment and attendance.',
      summaryTe: '1 నుండి 12వ తరగతి వరకు చదువుతున్న విద్యార్థుల తల్లులకు పాఠశాల విద్య కొనసాగింపు కోసం వార్షిక ఆర్థిక ప్రోత్సాహకం.',
      portalLabel: 'cse.ap.gov.in',
      portalUrl: 'https://cse.ap.gov.in',
    },
    {
      id: 'deepam-2',
      nameEn: 'Deepam 2.0 (Free LPG Cylinders)',
      nameTe: 'దీపం 2.0 (ఉచిత గ్యాస్ సిలిండర్లు)',
      departmentEn: 'Civil Supplies Department, AP',
      summaryEn: 'Provides subsidized/free domestic LPG cylinder refills annually to eligible households across Andhra Pradesh to promote clean cooking fuel.',
      summaryTe: 'అర్హులైన కుటుంబాలకు స్వచ్ఛమైన వంట ఇంధనం కోసం ఏటా ఉచిత ఎల్పీజీ గ్యాస్ సిలిండర్ల రీఫిల్ సహాయం.',
      portalLabel: 'ap.gov.in',
      portalUrl: 'https://www.ap.gov.in',
    },
    {
      id: 'annadata-sukhibhava',
      nameEn: 'Annadata Sukhibhava',
      nameTe: 'అన్నదాత సుఖీభవ',
      departmentEn: 'Agriculture Department, AP',
      summaryEn: 'State farmer investment support aligned with central PM-KISAN transfers to help cultivators manage seasonal crop input expenses.',
      summaryTe: 'రైతులకు పంట పెట్టుబడి ఖర్చుల్లో తోడ్పాటు అందించేందుకు పీఎం-కిసాన్‌తో అనుసంధానమైన రాష్ట్ర రైతు సహాయ పథకం.',
      portalLabel: 'ap.gov.in',
      portalUrl: 'https://www.ap.gov.in',
    },
    {
      id: 'anna-canteens',
      nameEn: 'Anna Canteens & Public Nutrition',
      nameTe: 'అన్నా క్యాంటీన్లు (సబ్సిడీ భోజనం)',
      departmentEn: 'Municipal Administration & Urban Development, AP',
      summaryEn: 'Provides hygienic breakfast, lunch, and dinner at subsidized ₹5 rates across urban municipalities for daily workers, students, and travellers.',
      summaryTe: 'కార్మికులు, విద్యార్థులు మరియు ప్రయాణికులకు పట్టణ ప్రాంతాల్లో రూ.5కే పోషకమైన అల్పాహారం, మధ్యాహ్న & రాత్రి భోజనం.',
      portalLabel: 'cdma.ap.gov.in',
      portalUrl: 'https://cdma.ap.gov.in',
    },
  ] as ApSchemeItem[],
};

export interface ApDistrictInfo {
  id: string;
  nameEn: string;
  nameTe: string;
  hqEn: string;
  hqTe: string;
  region: 'North Coastal Andhra' | 'Coastal Andhra' | 'Rayalaseema';
  factsEn: string;
  factsTe: string;
  portalUrl: string;
  // Coordinates within 0..520 x 0..520 AP SVG map
  svgX: number;
  svgY: number;
}

export const ALL_AP_26_DISTRICTS: ApDistrictInfo[] = [
  {
    id: 'srikakulam',
    nameEn: 'Srikakulam',
    nameTe: 'శ్రీకాకుళం',
    hqEn: 'Srikakulam',
    hqTe: 'శ్రీకాకుళం',
    region: 'North Coastal Andhra',
    factsEn: 'Northernmost coastal district known for Arasavalli Sun Temple, Kalingapatnam beach, and Nagavali & Vamsadhara river basins.',
    factsTe: 'రాష్ట్ర ఈశాన్య తీర జిల్లా; అరసవల్లి సూర్యనారాయణ ఆలయం, నాగావళి & వంశధార నదులకు ప్రసిద్ధి.',
    portalUrl: 'https://srikakulam.ap.gov.in',
    svgX: 465,
    svgY: 72,
  },
  {
    id: 'parvathipuram-manyam',
    nameEn: 'Parvathipuram Manyam',
    nameTe: 'పార్వతీపురం మన్యం',
    hqEn: 'Parvathipuram',
    hqTe: 'పార్వతీపురం',
    region: 'North Coastal Andhra',
    factsEn: 'Carved out in 2022 with rich Eastern Ghats tribal heritage and ITDA administrative centres.',
    factsTe: '2022లో ఏర్పడిన జిల్లా; తూర్పు కనుమల గిరిజన సంస్కృతి మరియు ITDA పరిపాలనకు కేంద్రం.',
    portalUrl: 'https://manyam.ap.gov.in',
    svgX: 416,
    svgY: 70,
  },
  {
    id: 'vizianagaram',
    nameEn: 'Vizianagaram',
    nameTe: 'విజయనగరం',
    hqEn: 'Vizianagaram',
    hqTe: 'విజయనగరం',
    region: 'North Coastal Andhra',
    factsEn: 'Historic cultural hub home to Vizianagaram Fort, Gurajada Apparao legacy, and Bobbili Veena craft.',
    factsTe: 'విజయనగరం కోట, గురజాడ అప్పారావు సాహిత్య వారసత్వం మరియు బొబ్బిలి వీణకు ప్రసిద్ధి.',
    portalUrl: 'https://vizianagaram.ap.gov.in',
    svgX: 418,
    svgY: 112,
  },
  {
    id: 'alluri-sitharama-raju',
    nameEn: 'Alluri Sitharama Raju',
    nameTe: 'అల్లూరి సీతారామరాజు',
    hqEn: 'Paderu',
    hqTe: 'పాడేరు',
    region: 'North Coastal Andhra',
    factsEn: 'Named after freedom fighter Alluri Sitarama Raju; covers scenic Araku Valley, Lambasingi, and Eastern Ghats forests.',
    factsTe: 'స్వాతంత్ర్య సమరయోధుడు అల్లూరి సీతారామరాజు పేరిట ఏర్పడింది; అరకు లోయ, లంబసింగి ప్రాంతాలు ఇందులో ఉన్నాయి.',
    portalUrl: 'https://allurisitharamaraju.ap.gov.in',
    svgX: 356,
    svgY: 116,
  },
  {
    id: 'visakhapatnam',
    nameEn: 'Visakhapatnam',
    nameTe: 'విశాఖపట్నం',
    hqEn: 'Visakhapatnam',
    hqTe: 'విశాఖపట్నం',
    region: 'North Coastal Andhra',
    factsEn: 'Major port & industrial hub; hosts Eastern Naval Command, Visakhapatnam Steel Plant, and South Coast Railway Zone HQ.',
    factsTe: 'ప్రధాన ఓడరేవు & పారిశ్రామిక నగరం; తూర్పు నౌకాదళ కేంద్రం మరియు దక్షిణ కోస్తా రైల్వే జోన్ ప్రధాన కార్యాలయం.',
    portalUrl: 'https://visakhapatnam.ap.gov.in',
    svgX: 404,
    svgY: 150,
  },
  {
    id: 'anakapalli',
    nameEn: 'Anakapalli',
    nameTe: 'అనకాపల్లి',
    hqEn: 'Anakapalli',
    hqTe: 'అనకాపల్లి',
    region: 'North Coastal Andhra',
    factsEn: 'Famous for Asia’s major jaggery market, Etikoppaka wooden toys (GI tag), and coastal industrial corridors.',
    factsTe: 'ఆసియాలోనే ప్రముఖ బెల్లం మార్కెట్ మరియు ఏటికొప్పాక లక్క బొమ్మలకు (GI ట్యాగ్) ప్రసిద్ధి.',
    portalUrl: 'https://anakapalli.ap.gov.in',
    svgX: 368,
    svgY: 158,
  },
  {
    id: 'kakinada',
    nameEn: 'Kakinada',
    nameTe: 'కాకినాడ',
    hqEn: 'Kakinada',
    hqTe: 'కాకినాడ',
    region: 'Coastal Andhra',
    factsEn: 'Deep-water port city, Coringa Mangrove sanctuary, JNTU Kakinada, and renowned Kakinada Kaja.',
    factsTe: 'డీప్-వాటర్ పోర్ట్ నగరం, కోరింగ మడ అడవులు, జేఎన్‌టీయూ కాకినాడ మరియు కాకినాడ కాజాకు ప్రసిద్ధి.',
    portalUrl: 'https://kakinada.ap.gov.in',
    svgX: 350,
    svgY: 196,
  },
  {
    id: 'east-godavari',
    nameEn: 'East Godavari',
    nameTe: 'తూర్పు గోదావరి',
    hqEn: 'Rajamahendravaram',
    hqTe: 'రాజమహేంద్రవరం',
    region: 'Coastal Andhra',
    factsEn: 'Cultural heartland along the Godavari River; home to Nannaya’s literary heritage and Dowleswaram Barrage.',
    factsTe: 'గోదావరి తీర సాంస్కృతిక కేంద్రం; ఆదికవి నన్నయ వారసత్వం మరియు ధవళేశ్వరం బ్యారేజ్ ఇక్కడ ఉన్నాయి.',
    portalUrl: 'https://eastgodavari.ap.gov.in',
    svgX: 314,
    svgY: 184,
  },
  {
    id: 'konaseema',
    nameEn: 'Dr. B. R. Ambedkar Konaseema',
    nameTe: 'డాక్టర్ బి.ఆర్. అంబేద్కర్ కోనసీమ',
    hqEn: 'Amalapuram',
    hqTe: 'అమలాపురం',
    region: 'Coastal Andhra',
    factsEn: 'Fertile Godavari delta island network famed for coconut groves, paddy, and Antarvedi estuary.',
    factsTe: 'గోదావరి డెల్టా సారవంతమైన ప్రాంతం; కొబ్బరి తోటలు, వరి సాగు మరియు అంతర్వేది సంగమానికి ప్రసిద్ధి.',
    portalUrl: 'https://konaseema.ap.gov.in',
    svgX: 332,
    svgY: 224,
  },
  {
    id: 'eluru',
    nameEn: 'Eluru',
    nameTe: 'ఏలూరు',
    hqEn: 'Eluru',
    hqTe: 'ఏలూరు',
    region: 'Coastal Andhra',
    factsEn: 'Includes Kolleru Bird Sanctuary and Polavaram irrigation project zone; famous for hand-knotted Eluru carpets.',
    factsTe: 'కొల్లేరు పక్షుల అభయారణ్యం, పోలవరం ప్రాజెక్టు ప్రాంతం మరియు ఏలూరు తివాచీలకు ప్రసిద్ధి.',
    portalUrl: 'https://eluru.ap.gov.in',
    svgX: 266,
    svgY: 204,
  },
  {
    id: 'west-godavari',
    nameEn: 'West Godavari',
    nameTe: 'పశ్చిమ గోదావరి',
    hqEn: 'Bhimavaram',
    hqTe: 'భీమవరం',
    region: 'Coastal Andhra',
    factsEn: 'Major aquaculture, paddy delta, and education hub centered at Bhimavaram with Sri Somarama temple.',
    factsTe: 'ఆక్వాకల్చర్, వరి ఉత్పత్తి మరియు విద్యా సంస్థలకు కేంద్రం; భీమవరం పంచారామ క్షేత్రానికి ప్రసిద్ధి.',
    portalUrl: 'https://westgodavari.ap.gov.in',
    svgX: 294,
    svgY: 230,
  },
  {
    id: 'ntr',
    nameEn: 'NTR District',
    nameTe: 'ఎన్టీఆర్ జిల్లా',
    hqEn: 'Vijayawada',
    hqTe: 'విజయవాడ',
    region: 'Coastal Andhra',
    factsEn: 'Named after N. T. Rama Rao; includes Vijayawada railway junction, Kanaka Durga Temple, and Prakasam Barrage.',
    factsTe: 'ఎన్.టి. రామారావు పేరిట ఏర్పడిన జిల్లా; విజయవాడ రైల్వే జంక్షన్, కనకదుర్గ ఆలయం మరియు ప్రకాశం బ్యారేజ్ ఉన్నాయి.',
    portalUrl: 'https://ntr.ap.gov.in',
    svgX: 228,
    svgY: 218,
  },
  {
    id: 'krishna',
    nameEn: 'Krishna',
    nameTe: 'కృష్ణా జిల్లా',
    hqEn: 'Machilipatnam',
    hqTe: 'మచిలీపట్నం',
    region: 'Coastal Andhra',
    factsEn: 'Historic coastal district famed for Kalamkari textile art, Kuchipudi classical dance village, and Machilipatnam port.',
    factsTe: 'కలంకారీ వస్త్ర కళ, కూచిపూడి నాట్య గ్రామం మరియు చారిత్రాత్మక మచిలీపట్నం ఓడరేవుకు ప్రసిద్ధి.',
    portalUrl: 'https://krishna.ap.gov.in',
    svgX: 260,
    svgY: 248,
  },
  {
    id: 'palnadu',
    nameEn: 'Palnadu',
    nameTe: 'పల్నాడు',
    hqEn: 'Narasaraopet',
    hqTe: 'నరసరావుపేట',
    region: 'Coastal Andhra',
    factsEn: 'Historic region of Palnati Brahmanaidu, Nagarjuna Sagar dam right bank, Kotappakonda, and cement/granite industries.',
    factsTe: 'పల్నాటి బ్రహ్మనాయుడు చారిత్రాత్మక భూమి, నాగార్జున సాగర్ ప్రాజెక్టు మరియు కోటప్పకొండకు ప్రసిద్ధి.',
    portalUrl: 'https://palnadu.ap.gov.in',
    svgX: 184,
    svgY: 242,
  },
  {
    id: 'guntur',
    nameEn: 'Guntur',
    nameTe: 'గుంటూరు',
    hqEn: 'Guntur',
    hqTe: 'గుంటూరు',
    region: 'Coastal Andhra',
    factsEn: 'Houses Amaravati Capital Region (Mangalagiri / Tullur), AIIMS Mangalagiri, AP High Court zone, and major chilli market.',
    factsTe: 'అమరావతి రాజధాని ప్రాంతం, ఎయిమ్స్ మంగళగిరి, ఏపీ హైకోర్టు మరియు మిర్చి యార్డ్ ఇక్కడ ఉన్నాయి.',
    portalUrl: 'https://guntur.ap.gov.in',
    svgX: 224,
    svgY: 254,
  },
  {
    id: 'bapatla',
    nameEn: 'Bapatla',
    nameTe: 'బాపట్ల',
    hqEn: 'Bapatla',
    hqTe: 'బాపట్ల',
    region: 'Coastal Andhra',
    factsEn: 'Coastal agricultural district hosting Agricultural College Bapatla and Suryalanka beach.',
    factsTe: 'బాపట్ల వ్యవసాయ కళాశాల మరియు సూర్యలంక తీర ప్రాంతానికి ప్రసిద్ధి చెందిన కోస్తా జిల్లా.',
    portalUrl: 'https://bapatla.ap.gov.in',
    svgX: 238,
    svgY: 286,
  },
  {
    id: 'prakasam',
    nameEn: 'Prakasam',
    nameTe: 'ప్రకాశం',
    hqEn: 'Ongole',
    hqTe: 'ఒంగోలు',
    region: 'Coastal Andhra',
    factsEn: 'Named after Andhra Kesari Tanguturi Prakasam Pantulu; known for Ongole cattle breed and Chimakurthy granite.',
    factsTe: 'ఆంధ్ర కేసరి టంగుటూరి ప్రకాశం పంతులు పేరిట ఏర్పడిన జిల్లా; ఒంగోలు గిత్తలకు ప్రసిద్ధి.',
    portalUrl: 'https://prakasam.ap.gov.in',
    svgX: 186,
    svgY: 300,
  },
  {
    id: 'nellore',
    nameEn: 'Sri Potti Sriramulu Nellore',
    nameTe: 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు',
    hqEn: 'Nellore',
    hqTe: 'నెల్లూరు',
    region: 'Coastal Andhra',
    factsEn: 'Named after Potti Sriramulu; famous for Pennar basin rice cultivation, Krishnapatnam port, and Ranganatha Swamy temple.',
    factsTe: 'పొట్టి శ్రీరాములు పేరిట ఏర్పడిన జిల్లా; పెన్నా నది వరి సాగు మరియు కృష్ణపట్నం ఓడరేవుకు ప్రసిద్ధి.',
    portalUrl: 'https://spsnellore.ap.gov.in',
    svgX: 198,
    svgY: 356,
  },
  {
    id: 'kurnool',
    nameEn: 'Kurnool',
    nameTe: 'కర్నూలు',
    hqEn: 'Kurnool',
    hqTe: 'కర్నూలు',
    region: 'Rayalaseema',
    factsEn: 'First capital of Andhra State (1953–1956); home to Konda Reddy Fort, Mantralayam, and Tungabhadra river.',
    factsTe: '1953 ఆంధ్ర రాష్ట్ర తొలి రాజధాని; కొండారెడ్డి బురుజు, మంత్రాలయం మరియు తుంగభద్ర నది ఇక్కడ ఉన్నాయి.',
    portalUrl: 'https://kurnool.ap.gov.in',
    svgX: 102,
    svgY: 288,
  },
  {
    id: 'nandyal',
    nameEn: 'Nandyal',
    nameTe: 'నంద్యాల',
    hqEn: 'Nandyal',
    hqTe: 'నంద్యాల',
    region: 'Rayalaseema',
    factsEn: 'Includes Srisailam Mallikarjuna Jyotirlinga, Mahanandi, Belum Caves, and Nallamala tiger sanctuary.',
    factsTe: 'శ్రీశైలం మల్లికార్జున జ్యోతిర్లింగ క్షేత్రం, మహానంది, బెలుం గుహలు మరియు నల్లమల అడవులు ఇందులో ఉన్నాయి.',
    portalUrl: 'https://nandyal.ap.gov.in',
    svgX: 146,
    svgY: 288,
  },
  {
    id: 'anantapur',
    nameEn: 'Ananthapuramu',
    nameTe: 'అనంతపురం',
    hqEn: 'Anantapur',
    hqTe: 'అనంతపురం',
    region: 'Rayalaseema',
    factsEn: 'Largest district by area in AP with major solar/wind renewable parks, Gooty Fort, and Central University of AP.',
    factsTe: 'రాష్ట్రంలో విస్తీర్ణపరంగా అతిపెద్ద జిల్లా; సౌర/పవన విద్యుత్ పార్కులు మరియు ఆంధ్రప్రదేశ్ కేంద్ర విశ్వవిద్యాలయం ఉన్నాయి.',
    portalUrl: 'https://ananthapuramu.ap.gov.in',
    svgX: 84,
    svgY: 344,
  },
  {
    id: 'sri-sathya-sai',
    nameEn: 'Sri Sathya Sai',
    nameTe: 'శ్రీ సత్యసాయి జిల్లా',
    hqEn: 'Puttaparthi',
    hqTe: 'పుట్టపర్తి',
    region: 'Rayalaseema',
    factsEn: 'Houses Puttaparthi Prasanthi Nilayam, Lepakshi Veerabhadra Temple, Penukonda Fort, and Kia India manufacturing hub.',
    factsTe: 'పుట్టపర్తి ప్రశాంతి నిలయం, లేపాక్షి వీరభద్ర ఆలయం మరియు పెనుకొండ కోట ఇక్కడ ఉన్నాయి.',
    portalUrl: 'https://srisathyasai.ap.gov.in',
    svgX: 98,
    svgY: 392,
  },
  {
    id: 'ysr-kadapa',
    nameEn: 'YSR Kadapa',
    nameTe: 'వైఎస్ఆర్ కడప',
    hqEn: 'Kadapa',
    hqTe: 'కడప',
    region: 'Rayalaseema',
    factsEn: 'Home to Gandikota Grand Canyon of India, Ontimitta Kodandarama Temple, and Kadapa limestone.',
    factsTe: 'గండికోట, ఒంటిమిట్ట కోదండరామాలయం మరియు కడప నాపరాయికి ప్రసిద్ధి.',
    portalUrl: 'https://kadapa.ap.gov.in',
    svgX: 144,
    svgY: 344,
  },
  {
    id: 'annamayya',
    nameEn: 'Annamayya',
    nameTe: 'అన్నమయ్య జిల్లా',
    hqEn: 'Rayachoti',
    hqTe: 'రాయచోటి',
    region: 'Rayalaseema',
    factsEn: 'Named after saint-poet Tallapaka Annamacharya; includes Horsley Hills and Madanapalle horticultural plateau.',
    factsTe: 'పదకవితా పితామహుడు తాళ్లపాక అన్నమాచార్యుల పేరిట ఏర్పడింది; హార్సిలీ హిల్స్ ఇక్కడ ఉన్నాయి.',
    portalUrl: 'https://annamayya.ap.gov.in',
    svgX: 152,
    svgY: 388,
  },
  {
    id: 'tirupati',
    nameEn: 'Tirupati',
    nameTe: 'తిరుపతి',
    hqEn: 'Tirupati',
    hqTe: 'తిరుపతి',
    region: 'Rayalaseema',
    factsEn: 'Spiritual & educational capital housing Tirumala Venkateswara Temple, IIT Tirupati, IISER, and ISRO SDSC Sriharikota.',
    factsTe: 'తిరుమల శ్రీ వెంకటేశ్వర స్వామి ఆలయం, IIT తిరుపతి, IISER మరియు ఇస్రో శ్రీహరికోట అంతరిక్ష కేంద్రం ఉన్నాయి.',
    portalUrl: 'https://tirupati.ap.gov.in',
    svgX: 204,
    svgY: 406,
  },
  {
    id: 'chittoor',
    nameEn: 'Chittoor',
    nameTe: 'చిత్తూరు',
    hqEn: 'Chittoor',
    hqTe: 'చిత్తూరు',
    region: 'Rayalaseema',
    factsEn: 'Border district famous for Kanipakam Vinayaka Temple, dairy & mango farming, and Kuppam tri-state corridor.',
    factsTe: 'కాణిపాకం వరసిద్ధి వినాయక ఆలయం, పాడి పరిశ్రమ మరియు మామిడి తోటలకు ప్రసిద్ధి.',
    portalUrl: 'https://chittoor.ap.gov.in',
    svgX: 162,
    svgY: 432,
  },
];

export interface IndiaStateMapItem {
  code: string;
  nameEn: string;
  nameTe: string;
  capital: string;
  type: 'state' | 'ut';
  legislature: string;
  highCourt: string;
  svgX: number;
  svgY: number;
}

export const INDIA_STATES_UTS_MAP_DATA: IndiaStateMapItem[] = [
  { code: 'JK', nameEn: 'Jammu & Kashmir', nameTe: 'జమ్మూ & కాశ్మీర్', capital: 'Srinagar / Jammu', type: 'ut', legislature: 'Unicameral UT Assembly', highCourt: 'J&K and Ladakh HC', svgX: 185, svgY: 78 },
  { code: 'LA', nameEn: 'Ladakh', nameTe: 'లడఖ్', capital: 'Leh', type: 'ut', legislature: 'Direct Union Administration (Hill Councils)', highCourt: 'J&K and Ladakh HC', svgX: 230, svgY: 66 },
  { code: 'HP', nameEn: 'Himachal Pradesh', nameTe: 'హిమాచల్ ప్రదేశ్', capital: 'Shimla', type: 'state', legislature: 'Unicameral (68 MLAs)', highCourt: 'Himachal Pradesh HC', svgX: 218, svgY: 110 },
  { code: 'PB', nameEn: 'Punjab', nameTe: 'పంజాబ్', capital: 'Chandigarh', type: 'state', legislature: 'Unicameral (117 MLAs)', highCourt: 'Punjab & Haryana HC', svgX: 182, svgY: 122 },
  { code: 'CH', nameEn: 'Chandigarh', nameTe: 'చండీగఢ్', capital: 'Chandigarh', type: 'ut', legislature: 'Direct Union Administration', highCourt: 'Punjab & Haryana HC', svgX: 204, svgY: 132 },
  { code: 'UK', nameEn: 'Uttarakhand', nameTe: 'ఉత్తరాఖండ్', capital: 'Dehradun', type: 'state', legislature: 'Unicameral (70 MLAs)', highCourt: 'Uttarakhand HC', svgX: 250, svgY: 132 },
  { code: 'HR', nameEn: 'Haryana', nameTe: 'హర్యానా', capital: 'Chandigarh', type: 'state', legislature: 'Unicameral (90 MLAs)', highCourt: 'Punjab & Haryana HC', svgX: 194, svgY: 152 },
  { code: 'DL', nameEn: 'NCT of Delhi', nameTe: 'ఢిల్లీ', capital: 'New Delhi', type: 'ut', legislature: 'Unicameral UT Assembly (70 MLAs)', highCourt: 'Delhi High Court', svgX: 214, svgY: 162 },
  { code: 'RJ', nameEn: 'Rajasthan', nameTe: 'రాజస్థాన్', capital: 'Jaipur', type: 'state', legislature: 'Unicameral (200 MLAs)', highCourt: 'Rajasthan HC', svgX: 145, svgY: 195 },
  { code: 'UP', nameEn: 'Uttar Pradesh', nameTe: 'ఉత్తర ప్రదేశ్', capital: 'Lucknow', type: 'state', legislature: 'Bicameral (403 MLA · 100 MLC)', highCourt: 'Allahabad HC', svgX: 272, svgY: 184 },
  { code: 'BR', nameEn: 'Bihar', nameTe: 'బీహార్', capital: 'Patna', type: 'state', legislature: 'Bicameral (243 MLA · 75 MLC)', highCourt: 'Patna HC', svgX: 344, svgY: 196 },
  { code: 'SK', nameEn: 'Sikkim', nameTe: 'సిక్కిం', capital: 'Gangtok', type: 'state', legislature: 'Unicameral (32 MLAs)', highCourt: 'Sikkim HC', svgX: 382, svgY: 168 },
  { code: 'AR', nameEn: 'Arunachal Pradesh', nameTe: 'అరుణాచల్ ప్రదేశ్', capital: 'Itanagar', type: 'state', legislature: 'Unicameral (60 MLAs)', highCourt: 'Gauhati HC', svgX: 468, svgY: 152 },
  { code: 'AS', nameEn: 'Assam', nameTe: 'అసోం', capital: 'Dispur', type: 'state', legislature: 'Unicameral (126 MLAs)', highCourt: 'Gauhati HC', svgX: 438, svgY: 184 },
  { code: 'NL', nameEn: 'Nagaland', nameTe: 'నాగాలాండ్', capital: 'Kohima', type: 'state', legislature: 'Unicameral (60 MLAs)', highCourt: 'Gauhati HC', svgX: 472, svgY: 186 },
  { code: 'ML', nameEn: 'Meghalaya', nameTe: 'మేఘాలయ', capital: 'Shillong', type: 'state', legislature: 'Unicameral (60 MLAs)', highCourt: 'Meghalaya HC', svgX: 420, svgY: 204 },
  { code: 'MN', nameEn: 'Manipur', nameTe: 'మణిపూర్', capital: 'Imphal', type: 'state', legislature: 'Unicameral (60 MLAs)', highCourt: 'Manipur HC', svgX: 468, svgY: 212 },
  { code: 'TR', nameEn: 'Tripura', nameTe: 'త్రిపుర', capital: 'Agartala', type: 'state', legislature: 'Unicameral (60 MLAs)', highCourt: 'Tripura HC', svgX: 428, svgY: 226 },
  { code: 'MZ', nameEn: 'Mizoram', nameTe: 'మిజోరం', capital: 'Aizawl', type: 'state', legislature: 'Unicameral (40 MLAs)', highCourt: 'Gauhati HC', svgX: 454, svgY: 238 },
  { code: 'WB', nameEn: 'West Bengal', nameTe: 'పశ్చిమ బెంగాల్', capital: 'Kolkata', type: 'state', legislature: 'Unicameral (294 MLAs)', highCourt: 'Calcutta HC', svgX: 374, svgY: 232 },
  { code: 'JH', nameEn: 'Jharkhand', nameTe: 'జార్ఖండ్', capital: 'Ranchi', type: 'state', legislature: 'Unicameral (81 MLAs)', highCourt: 'Jharkhand HC', svgX: 334, svgY: 232 },
  { code: 'MP', nameEn: 'Madhya Pradesh', nameTe: 'మధ్య ప్రదేశ్', capital: 'Bhopal', type: 'state', legislature: 'Unicameral (230 MLAs)', highCourt: 'Madhya Pradesh HC', svgX: 232, svgY: 242 },
  { code: 'GJ', nameEn: 'Gujarat', nameTe: 'గుజరాత్', capital: 'Gandhinagar', type: 'state', legislature: 'Unicameral (182 MLAs)', highCourt: 'Gujarat HC', svgX: 116, svgY: 248 },
  { code: 'DD', nameEn: 'Dadra & Nagar Haveli and Daman & Diu', nameTe: 'దాద్రా నగర్ హవేలీ & డామన్ డయ్యూ', capital: 'Daman', type: 'ut', legislature: 'Direct Union Administration', highCourt: 'Bombay HC', svgX: 126, svgY: 282 },
  { code: 'CG', nameEn: 'Chhattisgarh', nameTe: 'ఛత్తీస్‌గఢ్', capital: 'Raipur', type: 'state', legislature: 'Unicameral (90 MLAs)', highCourt: 'Chhattisgarh HC', svgX: 294, svgY: 266 },
  { code: 'OD', nameEn: 'Odisha', nameTe: 'ఒడిశా', capital: 'Bhubaneswar', type: 'state', legislature: 'Unicameral (147 MLAs)', highCourt: 'Orissa HC', svgX: 334, svgY: 278 },
  { code: 'MH', nameEn: 'Maharashtra', nameTe: 'మహారాష్ట్ర', capital: 'Mumbai', type: 'state', legislature: 'Bicameral (288 MLA · 78 MLC)', highCourt: 'Bombay HC', svgX: 184, svgY: 306 },
  { code: 'TG', nameEn: 'Telangana', nameTe: 'తెలంగాణ', capital: 'Hyderabad', type: 'state', legislature: 'Bicameral (119 MLA · 40 MLC)', highCourt: 'Telangana HC', svgX: 236, svgY: 332 },
  { code: 'AP', nameEn: 'Andhra Pradesh', nameTe: 'ఆంధ్రప్రదేశ్', capital: 'Amaravati', type: 'state', legislature: 'Bicameral (175 MLA · 58 MLC)', highCourt: 'Andhra Pradesh HC', svgX: 256, svgY: 368 },
  { code: 'GA', nameEn: 'Goa', nameTe: 'గోవా', capital: 'Panaji', type: 'state', legislature: 'Unicameral (40 MLAs)', highCourt: 'Bombay HC', svgX: 148, svgY: 356 },
  { code: 'KA', nameEn: 'Karnataka', nameTe: 'కర్ణాటక', capital: 'Bengaluru', type: 'state', legislature: 'Bicameral (224 MLA · 75 MLC)', highCourt: 'Karnataka HC', svgX: 182, svgY: 382 },
  { code: 'PY', nameEn: 'Puducherry', nameTe: 'పుదుచ్చేరి', capital: 'Puducherry', type: 'ut', legislature: 'Unicameral UT Assembly (30 MLAs)', highCourt: 'Madras HC', svgX: 244, svgY: 424 },
  { code: 'TN', nameEn: 'Tamil Nadu', nameTe: 'తమిళనాడు', capital: 'Chennai', type: 'state', legislature: 'Unicameral (234 MLAs)', highCourt: 'Madras HC', svgX: 218, svgY: 446 },
  { code: 'KL', nameEn: 'Kerala', nameTe: 'కేరళ', capital: 'Thiruvananthapuram', type: 'state', legislature: 'Unicameral (140 MLAs)', highCourt: 'Kerala HC', svgX: 178, svgY: 448 },
  { code: 'LD', nameEn: 'Lakshadweep', nameTe: 'లక్షద్వీప్', capital: 'Kavaratti', type: 'ut', legislature: 'Direct Union Administration', highCourt: 'Kerala HC', svgX: 108, svgY: 438 },
  { code: 'AN', nameEn: 'Andaman & Nicobar Islands', nameTe: 'అండమాన్ & నికోబార్ దీవులు', capital: 'Sri Vijaya Puram (Port Blair)', type: 'ut', legislature: 'Direct Union Administration', highCourt: 'Calcutta HC', svgX: 434, svgY: 416 },
];

export type BiographyGroup = 'current' | 'former' | 'civil-servant';

export interface PublicLeaderBio {
  id: string;
  fullName: string;
  fullNameTe: string;
  designationEn: string;
  designationTe: string;
  departmentOrService: string;
  status: 'current' | 'former';
  group: BiographyGroup;
  tenureLabel: string;
  shortBioEn: string;
  shortBioTe: string;
  educationEn: string;
  careerJourneyEn: string;
  achievementsEn: string[];
  publicContributionsEn: string[];
  responsibilitiesOrFactsEn: string[];
  sourceLabel: string;
  sourceUrl: string;
}

export const PUBLIC_LEADER_BIOGRAPHIES: PublicLeaderBio[] = [
  {
    id: 'bio-murmu',
    fullName: 'Smt. Droupadi Murmu',
    fullNameTe: 'శ్రీమతి ద్రౌపది ముర్ము',
    designationEn: '15th President of India',
    designationTe: '15వ భారత రాష్ట్రపతి',
    departmentOrService: 'Constitutional Head of State',
    status: 'current',
    group: 'current',
    tenureLabel: 'July 25, 2022 – Present',
    shortBioEn:
      'Born on June 20, 1958 in Uparbeda, Mayurbhanj, Odisha. She is the first tribal leader and second woman to serve as President of India, and the first President born after Independence.',
    shortBioTe:
      'జూన్ 20, 1958న ఒడిశాలోని మయూర్‌భంజ్ జిల్లా ఉపర్‌బెడాలో జన్మించారు. భారత రాష్ట్రపతిగా పనిచేస్తున్న తొలి గిరిజన నాయకురాలు మరియు స్వాతంత్ర్యానంతరం జన్మించిన తొలి రాష్ట్రపతి.',
    educationEn: 'B.A. from Ramadevi Women’s College, Bhubaneswar (Utkal University).',
    careerJourneyEn:
      'Began her career as a Junior Assistant in Odisha Irrigation & Power Dept and an honorary school teacher before entering public life as Councillor (Rairangpur, 1997), Odisha MLA & State Minister (2000–2009), and Governor of Jharkhand (2015–2021).',
    achievementsEn: [
      'Awarded Nilkantha Award for Best MLA in Odisha Legislative Assembly (2007).',
      'Served a full constitutional term as the first woman Governor of Jharkhand (2015–2021).',
      'Elected 15th President of India in July 2022.',
    ],
    publicContributionsEn: [
      'Advocated tribal welfare, girls’ education, and grassroots public infrastructure.',
    ],
    responsibilitiesOrFactsEn: [
      'Supreme Commander of the Indian Armed Forces and Constitutional Head of the Republic of India.',
    ],
    sourceLabel: 'presidentofindia.gov.in',
    sourceUrl: 'https://www.presidentofindia.gov.in/Profile',
  },
  {
    id: 'bio-cpr',
    fullName: 'Shri C. P. Radhakrishnan',
    fullNameTe: 'శ్రీ సి. పి. రాధాకృష్ణన్',
    designationEn: '15th Vice President of India & Chairman of Rajya Sabha',
    designationTe: '15వ భారత ఉపరాష్ట్రపతి & రాజ్యసభ చైర్మన్',
    departmentOrService: 'Constitutional Office / Parliament of India',
    status: 'current',
    group: 'current',
    tenureLabel: 'September 12, 2025 – Present',
    shortBioEn:
      'Born on May 4, 1957 in Tiruppur, Tamil Nadu. Previously served as Governor of Maharashtra and Governor of Jharkhand before being elected Vice President of India in September 2025.',
    shortBioTe:
      'మే 4, 1957న తమిళనాడులోని తిరుప్పూర్‌లో జన్మించారు. మహారాష్ట్ర మరియు జార్ఖండ్ గవర్నర్‌గా పనిచేసి సెప్టెంబర్ 2025లో భారత ఉపరాష్ట్రపతిగా ఎన్నికయ్యారు.',
    educationEn: 'Bachelor’s degree in Business Administration (BBA) from V.O. Chidambaram College, Thoothukudi.',
    careerJourneyEn:
      'Elected twice to the Lok Sabha from Coimbatore (1998, 1999), served as Chairman of the Coir Board (2016–2019), Governor of Jharkhand (2023–2024), Governor of Maharashtra (2024–2025), and assumed office as Vice President in Sept 2025.',
    achievementsEn: [
      'Led Parliamentary delegations and represented India at the United Nations General Assembly.',
      'Oversaw growth in India’s coir exports during Coir Board tenure.',
    ],
    publicContributionsEn: [
      'Focused on higher education outreach as University Chancellor in Jharkhand and Maharashtra.',
    ],
    responsibilitiesOrFactsEn: [
      'Presides over Rajya Sabha proceedings as Ex-Officio Chairman.',
    ],
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in',
  },
  {
    id: 'bio-modi',
    fullName: 'Shri Narendra Modi',
    fullNameTe: 'శ్రీ నరేంద్ర మోదీ',
    designationEn: 'Prime Minister of India',
    designationTe: 'భారత ప్రధానమంత్రి',
    departmentOrService: 'Union Executive / Prime Minister’s Office',
    status: 'current',
    group: 'current',
    tenureLabel: 'May 26, 2014 – Present',
    shortBioEn:
      'Born on September 17, 1950 in Vadnagar, Gujarat. Served four terms as Chief Minister of Gujarat (2001–2014) and is serving his third consecutive term as Prime Minister of India.',
    shortBioTe:
      'సెప్టెంబర్ 17, 1950న గుజరాత్‌లోని వాద్‌నగర్‌లో జన్మించారు. గుజరాత్ ముఖ్యమంత్రిగా (2001–2014) పనిచేసి, 2014 నుండి వరుసగా మూడు పర్యాయాలు భారత ప్రధానమంత్రిగా బాధ్యతలు నిర్వహిస్తున్నారు.',
    educationEn: 'B.A. in Political Science (University of Delhi) and M.A. in Political Science (Gujarat University).',
    careerJourneyEn:
      'Entered electoral office as Chief Minister of Gujarat in October 2001; elected Member of Parliament from Varanasi in 2014, 2019, and 2024.',
    achievementsEn: [
      'Expanded nationwide financial inclusion (Jan Dhan), Digital Public Infrastructure (UPI/Aadhaar), GST reform, and space/renewable energy missions.',
    ],
    publicContributionsEn: [
      'Initiated Swachh Bharat Mission, Ayushman Bharat, and International Day of Yoga (adopted by UN).',
    ],
    responsibilitiesOrFactsEn: [
      'Heads the Union Cabinet, NITI Aayog, Department of Atomic Energy, and Department of Space.',
    ],
    sourceLabel: 'pmindia.gov.in',
    sourceUrl: 'https://www.pmindia.gov.in',
  },
  {
    id: 'bio-nazeer',
    fullName: 'Shri Syed Abdul Nazeer',
    fullNameTe: 'శ్రీ సయ్యద్ అబ్దుల్ నజీర్',
    designationEn: 'Governor of Andhra Pradesh',
    designationTe: 'ఆంధ్రప్రదేశ్ గవర్నర్',
    departmentOrService: 'Constitutional Head of Andhra Pradesh',
    status: 'current',
    group: 'current',
    tenureLabel: 'February 24, 2023 – Present',
    shortBioEn:
      'Born on January 5, 1958 in Beluvai, Dakshina Kannada, Karnataka. Served as Judge of the Karnataka High Court and Supreme Court of India before becoming Governor of Andhra Pradesh.',
    shortBioTe:
      'జనవరి 5, 1958న కర్ణాటకలో జన్మించారు. కర్ణాటక హైకోర్టు మరియు సుప్రీంకోర్టు న్యాయమూర్తిగా పనిచేసి 2023 నుండి ఆంధ్రప్రదేశ్ గవర్నర్‌గా కొనసాగుతున్నారు.',
    educationEn: 'B.Com from Mahaveera College, Moodabidri and LL.B from SDM Law College, Mangaluru.',
    careerJourneyEn:
      'Enrolled as advocate in 1983, appointed Judge of Karnataka High Court (2003), elevated to Supreme Court of India (2017–2023), and appointed Governor of AP in Feb 2023.',
    achievementsEn: [
      'Part of several landmark Constitutional Bench judgments during Supreme Court tenure.',
    ],
    publicContributionsEn: [
      'Serves as Chancellor of State Universities in Andhra Pradesh.',
    ],
    responsibilitiesOrFactsEn: [
      'Constitutional Head of Andhra Pradesh and patron of the Indian Red Cross Society (AP Branch).',
    ],
    sourceLabel: 'governor.ap.gov.in',
    sourceUrl: 'https://governor.ap.gov.in',
  },
  {
    id: 'bio-cbn',
    fullName: 'Shri N. Chandrababu Naidu',
    fullNameTe: 'శ్రీ నారా చంద్రబాబు నాయుడు',
    designationEn: 'Chief Minister of Andhra Pradesh',
    designationTe: 'ఆంధ్రప్రదేశ్ ముఖ్యమంత్రి',
    departmentOrService: 'Government of Andhra Pradesh',
    status: 'current',
    group: 'current',
    tenureLabel: '1995–2004, 2014–2019, June 2024 – Present',
    shortBioEn:
      'Born on April 20, 1950 in Naravaripalle, Tirupati district (formerly Chittoor). Four-time Chief Minister known for e-governance reforms and IT corridor development.',
    shortBioTe:
      'ఏప్రిల్ 20, 1950న తిరుపతి జిల్లా నారావారిపల్లెలో జన్మించారు. నాలుగు పర్యాయాలు ముఖ్యమంత్రిగా ఈ-గవర్నెన్స్ మరియు ఐటీ రంగ అభివృద్ధికి కృషి చేశారు.',
    educationEn: 'B.A. and M.A. in Economics from Sri Venkateswara University, Tirupati.',
    careerJourneyEn:
      'First elected MLA in 1978, served as Minister in AP (1980–1983), became CM of unified AP (1995–2004), first CM of bifurcated AP (2014–2019), and resumed office in June 2024.',
    achievementsEn: [
      'Spearheaded HITEC City & e-Seva/MeeSeva digital citizen services and Vision 2020 / Swarna Andhra 2047 planning.',
    ],
    publicContributionsEn: [
      'Expanded IT parks, irrigation projects, and real-time governance administration.',
    ],
    responsibilitiesOrFactsEn: [
      'Leads the AP State Cabinet and represents Kuppam Assembly Constituency.',
    ],
    sourceLabel: 'ap.gov.in',
    sourceUrl: 'https://www.ap.gov.in',
  },
  {
    id: 'bio-ambedkar',
    fullName: 'Dr. Bhimrao Ramji Ambedkar',
    fullNameTe: 'డాక్టర్ భీమ్‌రావ్ రాంజీ అంబేద్కర్',
    designationEn: 'Chairman of Drafting Committee & First Law Minister of India',
    designationTe: 'రాజ్యాంగ ముసాయిదా కమిటీ చైర్మన్ & తొలి న్యాయశాఖ మంత్రి',
    departmentOrService: 'Constituent Assembly / Ministry of Law',
    status: 'former',
    group: 'former',
    tenureLabel: '1891 – 1956 (Bharat Ratna 1990)',
    shortBioEn:
      'Jurist, economist, social reformer, and chief architect of the Constitution of India who championed equality, fundamental rights, and abolition of untouchability.',
    shortBioTe:
      'న్యాయవేత్త, ఆర్థికవేత్త, సంఘ సంస్కర్త మరియు భారత రాజ్యాంగ ప్రధాన శిల్పి. సమానత్వం, ప్రాథమిక హక్కుల కోసం అవిరళ కృషి చేశారు.',
    educationEn: 'B.A. (Elphinstone College, Bombay), M.A. & Ph.D. (Columbia University), M.Sc. & D.Sc. (London School of Economics), Barrister-at-Law (Gray’s Inn).',
    careerJourneyEn:
      'Represented depressed classes at Round Table Conferences, chaired the Constitution Drafting Committee (1947–1949), and served as India’s first Law & Justice Minister (1947–1951).',
    achievementsEn: [
      'Drafted the Constitution of India; authored seminal economic works that informed the Reserve Bank of India (RBI) framework.',
      'Posthumously conferred the Bharat Ratna in 1990.',
    ],
    publicContributionsEn: [
      'Established Article 17 (abolition of untouchability), Article 32 (Constitutional Remedies), and labour welfare laws.',
    ],
    responsibilitiesOrFactsEn: [
      'April 14 is observed annually as Ambedkar Jayanti across India.',
    ],
    sourceLabel: 'mea.gov.in',
    sourceUrl: 'https://www.mea.gov.in',
  },
  {
    id: 'bio-patel',
    fullName: 'Sardar Vallabhbhai Patel',
    fullNameTe: 'సర్దార్ వల్లభాయ్ పటేల్',
    designationEn: 'First Deputy Prime Minister & Home Minister of India',
    designationTe: 'భారత తొలి ఉప ప్రధానమంత్రి & హోంమంత్రి',
    departmentOrService: 'Ministry of Home Affairs & States',
    status: 'former',
    group: 'former',
    tenureLabel: '1875 – 1950 (Bharat Ratna 1991)',
    shortBioEn:
      'Known as the "Iron Man of India" and Patron Saint of India’s Civil Servants, he peacefully integrated over 560 princely states into a united Republic of India.',
    shortBioTe:
      '"భారత ఉక్కు మనిషి" మరియు సివిల్ సర్వీసుల పితామహుడిగా ప్రసిద్ధి. 560కి పైగా సంస్థానాలను భారతదేశంలో ఏకం చేశారు.',
    educationEn: 'Matriculation in Nadiad; studied law at Middle Temple Inn, London (1910–1913) and practiced as Barrister in Ahmedabad.',
    careerJourneyEn:
      'Led Kheda (1918) and Bardoli (1928) Satyagrahas (earning the title "Sardar"), President of INC (1931), and India’s first Deputy PM & Home Minister (1947–1950).',
    achievementsEn: [
      'Integrated 565 princely states into India and established the modern All India Services (IAS & IPS) architecture.',
    ],
    publicContributionsEn: [
      'Inspired cooperative dairy movement in Anand (Amul foundation).',
    ],
    responsibilitiesOrFactsEn: [
      'October 31 is celebrated as National Unity Day (Rashtriya Ekta Diwas); April 21 is Civil Services Day.',
    ],
    sourceLabel: 'culture.gov.in',
    sourceUrl: 'https://indianculture.gov.in',
  },
  {
    id: 'bio-kalam',
    fullName: 'Dr. A. P. J. Abdul Kalam',
    fullNameTe: 'డాక్టర్ ఏ.పి.జె. అబ్దుల్ కలాం',
    designationEn: '11th President of India & Aerospace Scientist',
    designationTe: '11వ భారత రాష్ట్రపతి & అంతరిక్ష శాస్త్రవేత్త',
    departmentOrService: 'ISRO / DRDO / Rashtrapati Bhavan',
    status: 'former',
    group: 'former',
    tenureLabel: 'President: 2002 – 2007 (1931 – 2015)',
    shortBioEn:
      'Born in Rameswaram, Tamil Nadu; known as the "Missile Man of India" and the "People’s President" for his lifelong dedication to science and students.',
    shortBioTe:
      'తమిళనాడులోని రామేశ్వరంలో జన్మించారు. "మిస్సైల్ మ్యాన్ ఆఫ్ ఇండియా"గా మరియు విద్యార్థులకు అత్యంత ఆత్మీయ "ప్రజల రాష్ట్రపతి"గా నిలిచారు.',
    educationEn: 'Physics graduate from St. Joseph’s College, Tiruchirappalli; Aerospace Engineering from Madras Institute of Technology (MIT).',
    careerJourneyEn:
      'Project Director of SLV-III at ISRO (placed Rohini satellite in orbit in 1980), Chief of DRDO’s Integrated Guided Missile Development Programme, Principal Scientific Adviser to Govt of India, and 11th President of India.',
    achievementsEn: [
      'Developed Agni & Prithvi missiles; conferred Bharat Ratna (1997), Padma Vibhushan (1990), and Padma Bhushan (1981).',
    ],
    publicContributionsEn: [
      'Authored "Wings of Fire" and "Ignited Minds", inspiring millions of young learners.',
    ],
    responsibilitiesOrFactsEn: [
      'October 15 is observed as World Students’ Day in his honour.',
    ],
    sourceLabel: 'presidentofindia.nic.in',
    sourceUrl: 'https://presidentofindia.nic.in/abdulkalam',
  },
  {
    id: 'bio-prakasam',
    fullName: 'Tanguturi Prakasam Pantulu',
    fullNameTe: 'టంగుటూరి ప్రకాశం పంతులు',
    designationEn: 'First Chief Minister of Andhra State',
    designationTe: 'ఆంధ్ర రాష్ట్ర తొలి ముఖ్యమంత్రి',
    departmentOrService: 'Madras Presidency & Andhra State',
    status: 'former',
    group: 'former',
    tenureLabel: '1872 – 1957 (Andhra Kesari)',
    shortBioEn:
      'Celebrated freedom fighter and statesman known as "Andhra Kesari" (Lion of Andhra), who became the first Chief Minister of Andhra State in October 1953.',
    shortBioTe:
      '"ఆంధ్ర కేసరి"గా పేరుగాంచిన ప్రముఖ స్వాతంత్ర్య సమరయోధుడు మరియు అక్టోబర్ 1953లో ఏర్పడిన ఆంధ్ర రాష్ట్ర తొలి ముఖ్యమంత్రి.',
    educationEn: 'Law training in Madras and called to the Bar in England.',
    careerJourneyEn:
      'Gave up a flourishing legal practice to join the freedom struggle, founded the newspaper "Swarajya", served as Premier of Madras Presidency (1946–1947), and Chief Minister of Andhra State (1953–1954).',
    achievementsEn: [
      'Courageously bared his chest before British police during the 1928 Simon Commission protest in Madras.',
    ],
    publicContributionsEn: [
      'Advocated linguistic statehood and Prakasam District & Prakasam Barrage in AP are named in his honour.',
    ],
    responsibilitiesOrFactsEn: [
      'Led the formative administrative setup of Kurnool as Andhra State capital in 1953.',
    ],
    sourceLabel: 'ap.gov.in',
    sourceUrl: 'https://www.ap.gov.in',
  },
  {
    id: 'bio-kiran-bedi',
    fullName: 'Dr. Kiran Bedi (IPS Retd.)',
    fullNameTe: 'డాక్టర్ కిరణ్ బేడీ (రిటైర్డ్ ఐపీఎస్)',
    designationEn: 'First Woman IPS Officer of India & Former Lt. Governor of Puducherry',
    designationTe: 'భారత తొలి మహిళా ఐపీఎస్ అధికారిణి & పుదుచ్చేరి మాజీ లెఫ్టినెంట్ గవర్నర్',
    departmentOrService: 'Indian Police Service (AGMUT Cadre, 1972 Batch)',
    status: 'former',
    group: 'civil-servant',
    tenureLabel: 'IPS 1972–2007 · Lt. Governor 2016–2021',
    shortBioEn:
      'Pioneering IPS officer who broke barriers in Indian policing and introduced humane prison literacy and meditation reforms at Tihar Jail.',
    shortBioTe:
      '1972లో భారత తొలి మహిళా ఐపీఎస్ అధికారిణిగా నిలిచి, ట్రాఫిక్ పోలీసింగ్ మరియు తీహార్ జైలు సంస్కరణలకు అంతర్జాతీయ గుర్తింపు పొందారు.',
    educationEn: 'B.A. (Hons) English (Government College for Women, Amritsar), M.A. Political Science (Panjab University), LL.B (Delhi University), Ph.D. Social Sciences (IIT Delhi).',
    careerJourneyEn:
      'Joined IPS in 1972; served in Delhi Traffic Police, Inspector General of Tihar Prisons, UN Civilian Police Adviser, Director General of BPR&D, and Lt. Governor of Puducherry.',
    achievementsEn: [
      'Conferred the Ramon Magsaysay Award (1994) for Government Service and the UN Medal for peace operations.',
    ],
    publicContributionsEn: [
      'Founded Navjyoti India Foundation and India Vision Foundation for literacy and drug rehabilitation.',
    ],
    responsibilitiesOrFactsEn: [
      'Documented inspirational example of integrity and community policing.',
    ],
    sourceLabel: 'svpnpa.gov.in',
    sourceUrl: 'https://www.svpnpa.gov.in',
  },
  {
    id: 'bio-seshan',
    fullName: 'Tirunellai Narayana Iyer Seshan (IAS Retd.)',
    fullNameTe: 'టి. ఎన్. శేషన్ (రిటైర్డ్ ఐఏఎస్)',
    designationEn: '10th Chief Election Commissioner of India',
    designationTe: '10వ భారత ప్రధాన ఎన్నికల కమిషనర్',
    departmentOrService: 'Indian Administrative Service (Tamil Nadu Cadre, 1955 Batch)',
    status: 'former',
    group: 'civil-servant',
    tenureLabel: '1932 – 2019 (CEC 1990 – 1996)',
    shortBioEn:
      'Renowned IAS officer and Cabinet Secretary who transformed the Election Commission of India into a fiercely independent guardian of free and fair elections.',
    shortBioTe:
      'మాజీ క్యాబినెట్ సెక్రటరీ మరియు భారత ఎన్నికల కమిషన్‌లో ఎన్నో చారిత్రాత్మక సంస్కరణలు తెచ్చిన ధీశాలి ఐఏఎస్ అధికారి.',
    educationEn: 'B.Sc. (Hons) Physics from Madras Christian College; Master’s in Public Administration (MPA) from Harvard University.',
    careerJourneyEn:
      'Joined IAS in 1955; served as District Collector, Secretary in Atomic Energy/Environment/Defence, 18th Cabinet Secretary of India (1989), and Chief Election Commissioner (1990–1996).',
    achievementsEn: [
      'Introduced Voter ID cards (EPIC), strict enforcement of the Model Code of Conduct, and election expenditure limits; awarded Ramon Magsaysay Award (1996).',
    ],
    publicContributionsEn: [
      'Demonstrated how constitutional authorities safeguard grassroots democracy.',
    ],
    responsibilitiesOrFactsEn: [
      'Frequently cited in UPSC Ethics & Governance studies.',
    ],
    sourceLabel: 'eci.gov.in',
    sourceUrl: 'https://www.eci.gov.in',
  },
  {
    id: 'bio-sreedharan',
    fullName: 'Dr. E. Sreedharan (IRSE Retd.)',
    fullNameTe: 'డాక్టర్ ఇ. శ్రీధరన్ (మెట్రో మ్యాన్)',
    designationEn: 'Indian Railway Service of Engineers · Father of Konkan & Delhi Metro',
    designationTe: 'మెట్రో మ్యాన్ ఆఫ్ ఇండియా · కొంకణ్ రైల్వే & ఢిల్లీ మెట్రో నిర్మాత',
    departmentOrService: 'Indian Railway Service of Engineers (IRSE)',
    status: 'former',
    group: 'civil-servant',
    tenureLabel: 'Born 1932 (Padma Vibhushan 2008)',
    shortBioEn:
      'Celebrated civil servant engineer ("Metro Man of India") famous for delivering mega infrastructure projects ahead of schedule and under budget.',
    shortBioTe:
      '"మెట్రో మ్యాన్ ఆఫ్ ఇండియా"గా ప్రసిద్ధి చెందిన ఇంజనీరింగ్ సివిల్ సర్వెంట్. గడువు కంటే ముందే నాణ్యమైన ప్రాజెక్టులు పూర్తి చేశారు.',
    educationEn: 'B.E. in Civil Engineering from Government Engineering College, Kakinada (now JNTUK, Andhra Pradesh).',
    careerJourneyEn:
      'Cleared IES/IRSE in 1953; rebuilt Pamban Bridge in 46 days (1964), led Kolkata Metro early phase, Chairman & MD of Konkan Railway, and MD of Delhi Metro Rail Corporation (DMRC, 1995–2012).',
    achievementsEn: [
      'Conferred Padma Shri (2001), Padma Vibhushan (2008), and Chevalier de la Légion d’Honneur (France).',
    ],
    publicContributionsEn: [
      'Set benchmarks for punctuality, zero-tolerance corruption, and sustainable urban transit in India.',
    ],
    responsibilitiesOrFactsEn: [
      'Graduated in Civil Engineering from Kakinada in Andhra Pradesh!',
    ],
    sourceLabel: 'india.gov.in',
    sourceUrl: 'https://www.india.gov.in',
  },
  {
    id: 'bio-armstrong-pame',
    fullName: 'Shri Armstrong Pame (IAS)',
    fullNameTe: 'శ్రీ ఆర్మ్‌స్ట్రాంగ్ పామే (ఐఏఎస్)',
    designationEn: 'Indian Administrative Service Officer ("Miracle Man")',
    designationTe: 'ఐఏఎస్ అధికారి ("మిరాకిల్ మ్యాన్")',
    departmentOrService: 'Indian Administrative Service (Manipur Cadre, 2009 Batch)',
    status: 'current',
    group: 'civil-servant',
    tenureLabel: '2009 Batch – Present',
    shortBioEn:
      'First IAS officer from the Zeme Naga tribe of Manipur; widely admired for mobilizing local citizens and crowdfunding to build the 100-km "People’s Road" connecting remote hill villages.',
    shortBioTe:
      'మణిపూర్ జెమే నాగా తెగ నుండి తొలి ఐఏఎస్ అధికారి. ప్రజల సహకారంతో మారుమూల గ్రామాలను కలుపుతూ 100 కి.మీ. "పీపుల్స్ రోడ్" నిర్మించి గుర్తింపు పొందారు.',
    educationEn: 'B.Sc. in Physics (Hons) from St. Stephen’s College, University of Delhi.',
    careerJourneyEn:
      'Selected to IAS in 2009; served as SDM Tousem, District Magistrate of Tamenglong (Manipur), and in Union Ministry positions.',
    achievementsEn: [
      'Built the 100 km People’s Road (2012) without government road budget by uniting villagers and donors.',
      'Named among Young Global Leaders by World Economic Forum and recipient of India’s Most Eminent IAS Award.',
    ],
    publicContributionsEn: [
      'Established "People’s Clinic" and free coaching resources for rural youth.',
    ],
    responsibilitiesOrFactsEn: [
      'Inspiring serving IAS example of grassroots civic leadership.',
    ],
    sourceLabel: 'upsc.gov.in',
    sourceUrl: 'https://www.upsc.gov.in',
  },
];

export interface TimelineMilestone {
  year: string;
  titleEn: string;
  titleTe: string;
  detailEn: string;
  detailTe: string;
}

export const POLITICAL_TIMELINE_EVENTS: TimelineMilestone[] = [
  {
    year: '1946',
    titleEn: 'Constituent Assembly First Sitting',
    titleTe: 'రాజ్యాంగ పరిషత్ తొలి సమావేశం',
    detailEn: 'Met on December 9, 1946 in New Delhi; Dr. Rajendra Prasad was elected permanent President on Dec 11, 1946.',
    detailTe: 'డిసెంబర్ 9, 1946న సమావేశమైంది; డిసెంబర్ 11న డాక్టర్ రాజేంద్ర ప్రసాద్ శాశ్వత అధ్యక్షుడిగా ఎన్నికయ్యారు.',
  },
  {
    year: '1947',
    titleEn: 'Independence of India',
    titleTe: 'భారత స్వాతంత్ర్యం',
    detailEn: 'India attained independence on August 15, 1947; Draft Committee chaired by Dr. B. R. Ambedkar formed Aug 29, 1947.',
    detailTe: 'ఆగస్టు 15, 1947న స్వాతంత్ర్యం సిద్ధించింది; ఆగస్టు 29న డా. అంబేద్కర్ నేతృత్వంలో డ్రాఫ్టింగ్ కమిటీ ఏర్పడింది.',
  },
  {
    year: '1950',
    titleEn: 'Constitution & First Republic Day',
    titleTe: 'రాజ్యాంగం అమలు & గణతంత్ర దినోత్సవం',
    detailEn: 'The Constitution of India came into effect on January 26, 1950; Election Commission of India formed Jan 25, 1950.',
    detailTe: 'జనవరి 26, 1950న రాజ్యాంగం అమల్లోకి వచ్చింది; జనవరి 25న భారత ఎన్నికల సంఘం స్థాపించబడింది.',
  },
  {
    year: '1951–52',
    titleEn: 'First General Elections',
    titleTe: 'తొలి సార్వత్రిక ఎన్నికలు',
    detailEn: 'First Lok Sabha and State Assembly elections conducted under Universal Adult Suffrage; Pandit Jawaharlal Nehru became PM.',
    detailTe: 'సార్వత్రిక వయోజన ఓటు హక్కుతో తొలి లోక్‌సభ ఎన్నికలు జరిగి జవహర్‌లాల్ నెహ్రూ ప్రధాని అయ్యారు.',
  },
  {
    year: '1953 / 1956',
    titleEn: 'Andhra State & States Reorganisation',
    titleTe: 'ఆంధ్ర రాష్ట్రం & రాష్ట్రాల పునర్వ్యవస్థీకరణ',
    detailEn: 'First linguistic state Andhra State carved on October 1, 1953 (following Potti Sriramulu’s sacrifice); unified Andhra Pradesh formed Nov 1, 1956.',
    detailTe: 'పొట్టి శ్రీరాములు త్యాగఫలితంగా అక్టోబర్ 1, 1953న ఆంధ్ర రాష్ట్రం, నవంబర్ 1, 1956న ఆంధ్రప్రదేశ్ అవతరించాయి.',
  },
  {
    year: '1976 & 1988',
    titleEn: 'Fundamental Duties & Age 18 Voting',
    titleTe: 'ప్రాథమిక విధులు & 18 ఏళ్లకు ఓటు హక్కు',
    detailEn: '42nd Amendment (1976) inserted Fundamental Duties (Art. 51A); 61st Amendment (1988) lowered voting age from 21 to 18.',
    detailTe: '42వ సవరణ (1976) ద్వారా ప్రాథమిక విధులు చేరాయి; 61వ సవరణ (1988) ద్వారా ఓటు వయసు 21 నుండి 18కి తగ్గించబడింది.',
  },
  {
    year: '1992–93',
    titleEn: 'Panchayati Raj & Municipalities Constitutional Status',
    titleTe: 'పంచాయతీ రాజ్ & మున్సిపాలిటీలకు రాజ్యాంగ హోదా',
    detailEn: '73rd and 74th Amendments established three-tier rural Panchayats and urban Municipalities with 1/3rd reservation for women.',
    detailTe: '73వ & 74వ సవరణల ద్వారా గ్రామ, పట్టణ స్థానిక సంస్థలకు రాజ్యాంగ బలం మరియు మహిళా రిజర్వేషన్లు వచ్చాయి.',
  },
  {
    year: '2005 & 2009',
    titleEn: 'Right to Information & Right to Education',
    titleTe: 'సమాచార హక్కు & విద్యా హక్కు చట్టాలు',
    detailEn: 'RTI Act (2005) strengthened citizen transparency; RTE Act (2009, Art. 21A) made elementary education (ages 6–14) a fundamental right.',
    detailTe: 'సమాచార హక్కు చట్టం (2005) పారదర్శకతను పెంచగా, విద్యా హక్కు చట్టం (2009) ప్రాథమిక విద్యను ప్రాథమిక హక్కుగా మార్చింది.',
  },
  {
    year: '2014 & 2022',
    titleEn: 'AP Bifurcation & 26 Districts Reorganisation',
    titleTe: 'ఏపీ విభజన & 26 జిల్లాల పునర్వ్యవస్థీకరణ',
    detailEn: 'Andhra Pradesh & Telangana became separate states on June 2, 2014; AP reorganised into 26 districts on April 4, 2022.',
    detailTe: 'జూన్ 2, 2014న ఏపీ, తెలంగాణ విడిపోయాయి; ఏప్రిల్ 4, 2022న ఆంధ్రప్రదేశ్ 26 జిల్లాలుగా పునర్వ్యవస్థీకరించబడింది.',
  },
  {
    year: '2024–2026',
    titleEn: 'Current Democratic Mandate & Digital Governance',
    titleTe: 'ప్రస్తుత పాలన & డిజిటల్ ప్రజా సేవలు',
    detailEn: '18th Lok Sabha & AP Assembly (2024) mandates; expansion of Digital Sansad, DigiLocker, and AP RTGS / Gram Sachivalayam citizen delivery.',
    detailTe: '18వ లోక్‌సభ & ఏపీ శాసనసభ (2024); డిజిటల్ సంసద్, డిజిలాకర్ మరియు ఏపీ ఆర్టీజీఎస్ / సచివాలయ సేవల విస్తరణ.',
  },
];

export type GovtQuizCategory = 'govt-gk' | 'ias-ips' | 'constitution' | 'ap-govt';

export interface GovtQuizQuestion {
  id: string;
  category: GovtQuizCategory;
  questionEn: string;
  questionTe: string;
  optionsEn: string[];
  optionsTe: string[];
  correctIndex: number;
  explanationEn: string;
  explanationTe: string;
}

export const GOVT_QUIZ_QUESTIONS: GovtQuizQuestion[] = [
  {
    id: 'q-const-1',
    category: 'constitution',
    questionEn: 'Which Article of the Indian Constitution is called the "Heart and Soul" of the Constitution for providing Constitutional Remedies?',
    questionTe: 'రాజ్యాంగ పరిహార హక్కును కల్పించి, రాజ్యాంగానికి "ఆత్మ మరియు హృదయం"గా పిలువబడే ఆర్టికల్ ఏది?',
    optionsEn: ['Article 14', 'Article 21A', 'Article 32', 'Article 356'],
    optionsTe: ['ఆర్టికల్ 14', 'ఆర్టికల్ 21A', 'ఆర్టికల్ 32', 'ఆర్టికల్ 356'],
    correctIndex: 2,
    explanationEn: 'Dr. B. R. Ambedkar described Article 32 (Right to Constitutional Remedies) as the heart and soul of the Constitution because citizens can move the Supreme Court directly if Fundamental Rights are violated.',
    explanationTe: 'ప్రాథమిక హక్కుల ఉల్లంఘన జరిగినప్పుడు నేరుగా సుప్రీంకోర్టును ఆశ్రయించే అవకాశం కల్పించే ఆర్టికల్ 32ను డా. అంబేద్కర్ రాజ్యాంగ ఆత్మగా అభివర్ణించారు.',
  },
  {
    id: 'q-const-2',
    category: 'constitution',
    questionEn: 'Which Constitutional Amendment lowered the voting age in India from 21 years to 18 years?',
    questionTe: 'భారతదేశంలో ఓటు హక్కు వయసును 21 ఏళ్ల నుండి 18 ఏళ్లకు తగ్గించిన రాజ్యాంగ సవరణ ఏది?',
    optionsEn: ['42nd Amendment', '44th Amendment', '61st Amendment', '73rd Amendment'],
    optionsTe: ['42వ సవరణ', '44వ సవరణ', '61వ సవరణ', '73వ సవరణ'],
    correctIndex: 2,
    explanationEn: 'The 61st Constitutional Amendment Act (1988, effective 1989) amended Article 326 to lower the voting age to 18 years.',
    explanationTe: '61వ రాజ్యాంగ సవరణ చట్టం (1988) ఆర్టికల్ 326ను సవరించి ఓటు హక్కు వయసును 18 ఏళ్లకు తగ్గించింది.',
  },
  {
    id: 'q-const-3',
    category: 'constitution',
    questionEn: 'How many Fundamental Duties are listed under Article 51A of the Constitution of India?',
    questionTe: 'భారత రాజ్యాంగంలోని ఆర్టికల్ 51A కింద ప్రస్తుతం ఎన్ని ప్రాథమిక విధులు ఉన్నాయి?',
    optionsEn: ['6 Duties', '10 Duties', '11 Duties', '12 Duties'],
    optionsTe: ['6 విధులు', '10 విధులు', '11 విధులు', '12 విధులు'],
    correctIndex: 2,
    explanationEn: 'Originally 10 Fundamental Duties were added by the 42nd Amendment (1976); the 11th duty (children’s education ages 6–14) was added by the 86th Amendment (2002).',
    explanationTe: '42వ సవరణలో 10 విధులు చేర్చబడగా, 86వ సవరణ (2002) ద్వారా 11వ ప్రాథమిక విధి (విద్యా అవకాశం) చేర్చబడింది.',
  },
  {
    id: 'q-ias-1',
    category: 'ias-ips',
    questionEn: 'Where is the Lal Bahadur Shastri National Academy of Administration (LBSNAA) for IAS training located?',
    questionTe: 'ఐఏఎస్ అధికారులకు శిక్షణ ఇచ్చే ఎల్‌బీఎస్‌ఎన్‌ఏఏ (LBSNAA) అకాడమీ ఎక్కడ ఉంది?',
    optionsEn: ['Hyderabad, Telangana', 'Mussoorie, Uttarakhand', 'Dehradun, Uttarakhand', 'Shimla, Himachal Pradesh'],
    optionsTe: ['హైదరాబాద్, తెలంగాణ', 'ముస్సోరి, ఉత్తరాఖండ్', 'డెహ్రాడూన్, ఉత్తరాఖండ్', 'సిమ్లా, హిమాచల్ ప్రదేశ్'],
    correctIndex: 1,
    explanationEn: 'IAS officer trainees complete Foundation and Phase-I/II training at LBSNAA in Mussoorie, whereas IPS officers train at SVPNPA in Hyderabad.',
    explanationTe: 'ఐఏఎస్ అధికారులు ముస్సోరిలోని LBSNAAలో, ఐపీఎస్ అధికారులు హైదరాబాద్‌లోని SVPNPAలో శిక్షణ పొందుతారు.',
  },
  {
    id: 'q-ias-2',
    category: 'ias-ips',
    questionEn: 'Which three services together form India’s "All India Services" under Article 312 of the Constitution?',
    questionTe: 'రాజ్యాంగంలోని ఆర్టికల్ 312 ప్రకారం అఖిల భారత సర్వీసులుగా (All India Services) పిలువబడే మూడు సర్వీసులు ఏవి?',
    optionsEn: [
      'IAS, IFS (Foreign), IRS',
      'IAS, IPS, IFoS (Indian Forest Service)',
      'IAS, IES, IA&AS',
      'IPS, CBI, NIA',
    ],
    optionsTe: [
      'IAS, IFS (విదేశాంగ), IRS',
      'IAS, IPS, IFoS (భారత అటవీ సేవ)',
      'IAS, IES, IA&AS',
      'IPS, CBI, NIA',
    ],
    correctIndex: 1,
    explanationEn: 'IAS, IPS, and IFoS (Indian Forest Service) are the three All India Services whose cadres serve both the Union and State Governments.',
    explanationTe: 'ఐఏఎస్, ఐపీఎస్ మరియు ఐఎఫ్‌ఓఎస్ (భారత అటవీ సేవ) మాత్రమే అఖిల భారత సర్వీసులు. ఇవి కేంద్ర, రాష్ట్ర ప్రభుత్వాలకు రెండింటికీ సేవలు అందిస్తాయి.',
  },
  {
    id: 'q-ias-3',
    category: 'ias-ips',
    questionEn: 'Who serves as the highest-ranking IAS officer and administrative head of the Government of India?',
    questionTe: 'భారత ప్రభుత్వంలో అత్యున్నత ఐఏఎస్ అధికారి మరియు పరిపాలనా అధిపతి ఎవరు?',
    optionsEn: ['Home Secretary', 'Chief Secretary', 'Cabinet Secretary', 'Principal Secretary'],
    optionsTe: ['హోం సెక్రటరీ', 'చీఫ్ సెక్రటరీ', 'క్యాబినెట్ సెక్రటరీ', 'ప్రిన్సిపల్ సెక్రటరీ'],
    correctIndex: 2,
    explanationEn: 'The Cabinet Secretary is the topmost civil servant of India, whereas the Chief Secretary is the top civil servant in each State.',
    explanationTe: 'క్యాబినెట్ సెక్రటరీ కేంద్ర ప్రభుత్వంలో అత్యున్నత సివిల్ సర్వెంట్ కాగా, చీఫ్ సెక్రటరీ రాష్ట్ర స్థాయిలో అత్యున్నత అధికారి.',
  },
  {
    id: 'q-govt-1',
    category: 'govt-gk',
    questionEn: 'Who presides over the Rajya Sabha as its Ex-Officio Chairman?',
    questionTe: 'రాజ్యసభకు ఎక్స్-అఫీషియో చైర్మన్‌గా ఎవరు అధ్యక్షత వహిస్తారు?',
    optionsEn: ['Speaker of Lok Sabha', 'President of India', 'Vice President of India', 'Prime Minister'],
    optionsTe: ['లోక్‌సభ స్పీకర్', 'భారత రాష్ట్రపతి', 'భారత ఉపరాష్ట్రపతి', 'ప్రధానమంత్రి'],
    correctIndex: 2,
    explanationEn: 'Under Article 64 of the Constitution, the Vice President of India is the Ex-Officio Chairman of the Rajya Sabha.',
    explanationTe: 'రాజ్యాంగంలోని ఆర్టికల్ 64 ప్రకారం భారత ఉపరాష్ట్రపతి రాజ్యసభకు ఎక్స్-అఫీషియో చైర్మన్‌గా వ్యవహరిస్తారు.',
  },
  {
    id: 'q-govt-2',
    category: 'govt-gk',
    questionEn: 'At the mandal/block level, which officer directly inspects primary and high schools and coordinates with the District Education Officer (DEO)?',
    questionTe: 'మండల స్థాయిలో పాఠశాలలను తనిఖీ చేస్తూ జిల్లా విద్యాధికారితో (DEO) సమన్వయం చేసే అధికారి ఎవరు?',
    optionsEn: ['Tahsildar', 'Mandal Education Officer (MEO)', 'Sub-Inspector (SI)', 'Municipal Commissioner'],
    optionsTe: ['తహసీల్దార్', 'మండల విద్యాధికారి (MEO)', 'సబ్-ఇన్‌స్పెక్టర్ (SI)', 'మున్సిపల్ కమిషనర్'],
    correctIndex: 1,
    explanationEn: 'The Mandal Education Officer (MEO) supervises government and mandal schools locally and reports to the District Education Officer (DEO).',
    explanationTe: 'మండల విద్యాధికారి (MEO) మండల స్థాయి పాఠశాలలను పర్యవేక్షిస్తూ జిల్లా విద్యాధికారి (DEO)కి నివేదిస్తారు.',
  },
  {
    id: 'q-ap-1',
    category: 'ap-govt',
    questionEn: 'How many districts are there currently in Andhra Pradesh following the 2022 reorganisation?',
    questionTe: '2022 పునర్వ్యవస్థీకరణ తర్వాత ఆంధ్రప్రదేశ్‌లో ప్రస్తుతం మొత్తం ఎన్ని జిల్లాలు ఉన్నాయి?',
    optionsEn: ['13 Districts', '23 Districts', '26 Districts', '33 Districts'],
    optionsTe: ['13 జిల్లాలు', '23 జిల్లాలు', '26 జిల్లాలు', '33 జిల్లాలు'],
    correctIndex: 2,
    explanationEn: 'On April 4, 2022, Andhra Pradesh expanded from 13 to 26 districts.',
    explanationTe: 'ఏప్రిల్ 4, 2022న ఆంధ్రప్రదేశ్ 13 జిల్లాల నుండి 26 జిల్లాలుగా విస్తరించింది.',
  },
  {
    id: 'q-ap-2',
    category: 'ap-govt',
    questionEn: 'How many Legislative Assembly (Vidhan Sabha) constituencies are in Andhra Pradesh?',
    questionTe: 'ఆంధ్రప్రదేశ్ శాసనసభలో (అసెంబ్లీ) మొత్తం ఎన్ని నియోజకవర్గాలు ఉన్నాయి?',
    optionsEn: ['119 Seats', '175 Seats', '200 Seats', '234 Seats'],
    optionsTe: ['119 స్థానాలు', '175 స్థానాలు', '200 స్థానాలు', '234 స్థానాలు'],
    correctIndex: 1,
    explanationEn: 'Andhra Pradesh has a bicameral legislature with 175 MLA seats in the Legislative Assembly and 58 MLC seats in the Legislative Council.',
    explanationTe: 'ఆంధ్రప్రదేశ్ ద్విసభా వ్యవస్థలో 175 శాసనసభ స్థానాలు మరియు 58 శాసనమండలి స్థానాలు ఉన్నాయి.',
  },
];

export interface QuickQaItem {
  id: string;
  questionEn: string;
  questionTe: string;
  answerEn: string;
  answerTe: string;
  tag: string;
}

export const BUILTIN_AI_QA_CARDS: QuickQaItem[] = [
  {
    id: 'qa-ias-role',
    questionEn: 'What is the role of IAS?',
    questionTe: 'ఐఏఎస్ (IAS) అధికారి పాత్ర ఏమిటి?',
    answerEn:
      'IAS (Indian Administrative Service) is India’s top All India Service. Officers head district administration as District Collectors (managing land revenue, elections, disasters, and welfare) and later serve as Secretaries framing Union and State policies.',
    answerTe:
      'ఐఏఎస్ భారతదేశంలో అత్యున్నత అఖిల భారత సర్వీసు. వీరు జిల్లా కలెక్టర్‌గా రెవెన్యూ, ఎన్నికలు, విపత్తు నిర్వహణ మరియు అభివృద్ధిని నడిపిస్తూ, తర్వాత రాష్ట్ర & కేంద్ర ప్రభుత్వ శాఖలకు కార్యదర్శులుగా విధానాలు రూపొందిస్తారు.',
    tag: 'Civil Services',
  },
  {
    id: 'qa-ias-ips',
    questionEn: 'Difference between IAS and IPS?',
    questionTe: 'ఐఏఎస్ మరియు ఐపీఎస్ మధ్య తేడా ఏమిటి?',
    answerEn:
      'Both are recruited via UPSC CSE, but IAS (trained at LBSNAA Mussoorie) handles civil administration, development, revenue, and government policy as District Collector/Secretary, whereas IPS (trained at SVPNPA Hyderabad) leads policing, crime investigation, traffic, and internal security as SP/DGP.',
    answerTe:
      'రెండూ యూపీఎస్‌సీ CSE ద్వారా ఎంపికైనా, ఐఏఎస్ (LBSNAA ముస్సోరి శిక్షణ) జిల్లా కలెక్టర్/కార్యదర్శిగా పరిపాలన & అభివృద్ధిని చూస్తారు; ఐపీఎస్ (SVPNPA హైదరాబాద్ శిక్షణ) ఎస్పీ/డీజీపీగా పోలీస్ వ్యవస్థ, నేర నియంత్రణ & శాంతిభద్రతలను పర్యవేక్షిస్తారు.',
    tag: 'IAS vs IPS',
  },
  {
    id: 'qa-deo-meo',
    questionEn: 'Who is DEO and MEO?',
    questionTe: 'DEO మరియు MEO అంటే ఎవరు?',
    answerEn:
      'DEO (District Education Officer) heads school education across an entire district—supervising public/private schools, SSC board exams, and teacher administration. MEO (Mandal Education Officer) operates at the mandal/block level directly inspecting primary and high schools and reporting to the DEO.',
    answerTe:
      'DEO (జిల్లా విద్యాధికారి) జిల్లా మొత్తం పాఠశాల విద్యా వ్యవస్థ, బోర్డు పరీక్షలు, ఉపాధ్యాయ పాలనకు అధిపతి. MEO (మండల విద్యాధికారి) మండల స్థాయిలో పాఠశాలలను తనిఖీ చేస్తూ DEOకు సహకరిస్తారు.',
    tag: 'Education Admin',
  },
  {
    id: 'qa-parliament',
    questionEn: 'How does the Indian Parliament work?',
    questionTe: 'భారత పార్లమెంట్ ఎలా పనిచేస్తుంది?',
    answerEn:
      'Parliament (Sansad) consists of the President, Lok Sabha (543 directly elected MPs), and Rajya Sabha (245 MPs representing States). Bills are debated and passed in both Houses, reviewed by committees, and become law upon Presidential assent. Parliament also passes the Budget and holds Ministers accountable.',
    answerTe:
      'పార్లమెంట్‌లో రాష్ట్రపతి, లోక్‌సభ (543 మంది ఎన్నికైన ఎంపీలు), రాజ్యసభ (245 మంది సభ్యులు) ఉంటాయి. ఉభయ సభలు చర్చించి బిల్లులను ఆమోదించిన తర్వాత రాష్ట్రపతి సంతకంతో అవి చట్టాలు అవుతాయి.',
    tag: 'Parliament',
  },
  {
    id: 'qa-constitution',
    questionEn: 'What is the Constitution of India?',
    questionTe: 'భారత రాజ్యాంగం అంటే ఏమిటి?',
    answerEn:
      'Adopted on November 26, 1949 and effective from January 26, 1950, it is the world’s longest written constitution. Drafted under Dr. B. R. Ambedkar’s Drafting Committee, it guarantees Fundamental Rights, establishes Parliamentary federalism, and defines powers of Parliament, Executive, and Judiciary.',
    answerTe: 'నవంబర్ 26, 1949న ఆమోదించబడి జనవరి 26, 1950న అమల్లోకి వచ్చిన ప్రపంచంలోనే అతిపెద్ద లిఖిత రాజ్యాంగం. డా. బి.ఆర్. అంబేద్కర్ డ్రాఫ్టింగ్ కమిటీ రూపొందించిన ఈ అత్యున్నత చట్టం ప్రాథమిక హక్కులు మరియు ప్రజాస్వామ్య వ్యవస్థలను నిర్దేశిస్తుంది.',
    tag: 'Constitution',
  },
  {
    id: 'qa-collector',
    questionEn: 'What does a District Collector do?',
    questionTe: 'జిల్లా కలెక్టర్ విధులు ఏమిటి?',
    answerEn:
      'A District Collector (also District Magistrate) is the chief administrative officer of a district: collecting land revenue, coordinating agriculture/health/education/welfare schemes, maintaining public peace as DM, conducting elections as District Election Officer, and leading flood/cyclone relief.',
    answerTe:
      'జిల్లా కలెక్టర్ (జిల్లా మేజిస్ట్రేట్) జిల్లా ప్రధాన పాలనాధికారి. భూ రెవెన్యూ వసూలు, విద్య-వైద్య-సంక్షేమ పథకాల సమన్వయం, శాంతిభద్రతలు, ఎన్నికల నిర్వహణ మరియు తుపాను/వరద విపత్తు సహాయ పనులకు నాయకత్వం వహిస్తారు.',
    tag: 'District Admin',
  },
];

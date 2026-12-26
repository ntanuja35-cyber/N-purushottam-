import { BookBoard } from './apBooksCatalog';

export interface OnlinePortalSpec {
  id: string;
  name: string;
  board: BookBoard | 'All';
  scope: string;
  description: string;
  url: string;
  resourceTypes: Array<'Textbooks PDF' | 'Chapter Notes' | 'Video / Courses' | 'Mock Tests'>;
}

export const ONLINE_STUDY_PORTALS: OnlinePortalSpec[] = [
  {
    id: 'portal-ncert-ebooks',
    name: 'NCERT Official e-Textbooks (Classes 1–12)',
    board: 'NCERT',
    scope: 'Classes 1 to 12 · All Subjects & Mediums',
    description:
      'Official NCERT portal to read and download chapter-wise & complete PDFs for English, Hindi, Urdu, Maths, Science, Social, Physics, Chemistry, and Biology.',
    url: 'https://ncert.nic.in/textbook.php',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes'],
  },
  {
    id: 'portal-diksha',
    name: 'DIKSHA National Digital Learning Portal',
    board: 'AP SCERT',
    scope: 'AP SCERT & NCERT · Classes 1 to 12',
    description:
      'Government of India & Andhra Pradesh SCERT energized textbooks with QR-linked video lessons, teacher notes, and practice worksheets.',
    url: 'https://diksha.gov.in/',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes', 'Video / Courses'],
  },
  {
    id: 'portal-apscert-cse',
    name: 'AP SCERT / Samagra Shiksha e-Textbooks',
    board: 'AP SCERT',
    scope: 'Classes 1 to 10 (Telugu, English, Urdu & Border Mediums)',
    description:
      'Official Andhra Pradesh Department of School Education textbooks, academic calendars, and state exam blueprints.',
    url: 'https://cse.ap.gov.in/',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes'],
  },
  {
    id: 'portal-apteachers',
    name: 'AP Teachers (Classes 1–10 Lesson Plans & Notes)',
    board: 'AP SCERT',
    scope: 'Classes 1 to 10 Only · AP Teachers Resources',
    description:
      'Andhra Pradesh teachers academic handbook resources, chapter summaries, CCE formative/summative bit banks, and model papers.',
    url: 'https://www.apteachers.in/',
    resourceTypes: ['Chapter Notes', 'Mock Tests'],
  },
  {
    id: 'portal-epathshala',
    name: 'ePathshala (NCERT Digital Books & Audio)',
    board: 'NCERT',
    scope: 'Classes 1 to 12 · Students, Teachers & Parents',
    description:
      'Browse flipbooks, ePub textbooks, exemplar problems, and supplementary NCERT reading materials online.',
    url: 'https://epathshala.nic.in/',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes'],
  },
  {
    id: 'portal-bieap',
    name: 'BIEAP Andhra Pradesh Intermediate Portal',
    board: 'AP EAMCET',
    scope: 'Inter 1st & 2nd Year · MPC, BiPC, CEC, MEC',
    description:
      'Board of Intermediate Education AP syllabus, Telugu Akademi textbook references, IPE question banks, and practical manuals.',
    url: 'https://bie.ap.gov.in/',
    resourceTypes: ['Textbooks PDF', 'Mock Tests'],
  },
  {
    id: 'portal-nta-jee',
    name: 'NTA JEE Main & Official Practice Portal',
    board: 'IIT-JEE',
    scope: 'IIT-JEE Main & Advanced · Physics, Chemistry, Maths',
    description:
      'National Testing Agency official JEE Main syllabus, mock test practice papers, and official notices.',
    url: 'https://jeemain.nta.nic.in/',
    resourceTypes: ['Mock Tests', 'Chapter Notes'],
  },
  {
    id: 'portal-nptel',
    name: 'NPTEL & IIT Online Lecture Notes (IITs & IISc)',
    board: 'IIT-JEE',
    scope: 'IIT-JEE Prep, B.Tech & Engineering Courses',
    description:
      'Free IIT/IISc video lectures, downloadable PDF lecture notes, and problem sets across Physics, Maths, Chemistry, and Computer Science.',
    url: 'https://nptel.ac.in/',
    resourceTypes: ['Video / Courses', 'Chapter Notes'],
  },
  {
    id: 'portal-nta-neet',
    name: 'NTA NEET UG Official Information & Syllabus',
    board: 'NEET',
    scope: 'NEET UG · Biology, Physics & Chemistry',
    description:
      'Official NEET UG NMC/NTA reduced & updated syllabus aligned with NCERT Class 11 & 12 Biology, Chemistry, and Physics.',
    url: 'https://neet.nta.nic.in/',
    resourceTypes: ['Mock Tests', 'Chapter Notes'],
  },
  {
    id: 'portal-apsche-degree',
    name: 'APSCHE Andhra Pradesh Degree (UG) Portal',
    board: 'Degree',
    scope: 'B.Sc, B.Com, B.A, BBA & B.Tech (Honours)',
    description:
      'Andhra Pradesh State Council of Higher Education official UG Honours curriculum, semester syllabi, and AP EAPCET portal links.',
    url: 'https://apsche.ap.gov.in/',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes'],
  },
  {
    id: 'portal-swayam-epgp',
    name: 'SWAYAM & e-PG Pathshala (Degree & PG Notes)',
    board: 'Degree',
    scope: 'Undergraduate & Postgraduate Online Books & Notes',
    description:
      'UGC & Ministry of Education portal offering free university-grade e-text modules, PDFs, and self-assessment quizzes.',
    url: 'https://swayam.gov.in/',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes', 'Video / Courses'],
  },
  {
    id: 'portal-ndli',
    name: 'National Digital Library of India (IIT Kharagpur)',
    board: 'Course',
    scope: 'School Class 1 to Degree, Competitive & UPSC Books',
    description:
      'Millions of digitized textbooks, question papers, thesis PDFs, and NCERT/state reference materials in Indian languages.',
    url: 'https://ndl.iitkgp.ac.in/',
    resourceTypes: ['Textbooks PDF', 'Chapter Notes'],
  },
  {
    id: 'portal-upsc',
    name: 'UPSC Official & PIB Reference Portal',
    board: 'Course',
    scope: 'UPSC Civil Services Prelims, Mains & Current Affairs',
    description:
      'Official UPSC syllabi, previous year question papers, and government policy archives for GS & CSAT preparation.',
    url: 'https://upsc.gov.in/',
    resourceTypes: ['Mock Tests', 'Chapter Notes'],
  },
];

export function getOfficialBoardUrl(board: BookBoard): { label: string; url: string } {
  switch (board) {
    case 'NCERT':
      return { label: 'NCERT Online eBooks', url: 'https://ncert.nic.in/textbook.php' };
    case 'AP SCERT':
      return { label: 'AP SCERT / DIKSHA', url: 'https://diksha.gov.in/' };
    case 'IIT-JEE':
      return { label: 'NTA JEE & NPTEL', url: 'https://jeemain.nta.nic.in/' };
    case 'AP EAMCET':
      return { label: 'BIEAP & APSCHE', url: 'https://bie.ap.gov.in/' };
    case 'NEET':
      return { label: 'NTA NEET & NCERT', url: 'https://neet.nta.nic.in/' };
    case 'Degree':
      return { label: 'APSCHE & SWAYAM', url: 'https://apsche.ap.gov.in/' };
    case 'Course':
    default:
      return { label: 'NDLI Digital Library', url: 'https://ndl.iitkgp.ac.in/' };
  }
}

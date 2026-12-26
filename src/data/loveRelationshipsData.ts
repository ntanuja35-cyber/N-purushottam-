export type LoveRelationshipCategory =
  | 'all'
  | 'love'
  | 'crush'
  | 'best-friends'
  | 'family';

export interface LoveRelationshipEntry {
  id: string;
  person: string;
  favorite: string;
  badge: string;
  category: Exclude<LoveRelationshipCategory, 'all'>;
  noteEn?: string;
  noteTe?: string;
  accentIndex: number;
  isDefaultSeed?: boolean;
  updatedAt: string;
}

export const INITIAL_LOVE_RELATIONSHIP_ENTRIES: LoveRelationshipEntry[] = [
  {
    id: 'ff-sanjay-geetha',
    person: 'Sanjay',
    favorite: 'Geetha',
    badge: 'Love',
    category: 'love',
    noteEn: 'Sanjay ❤️ Geetha — Saved relationship card.',
    noteTe: 'సంజయ్ ❤️ గీత — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 0,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-hemanth-ruchitha',
    person: 'Hemanth',
    favorite: 'Ruchitha',
    badge: 'Love',
    category: 'love',
    noteEn: 'Hemanth ❤️ Ruchitha — Saved relationship card.',
    noteTe: 'హేమంత్ ❤️ రుచిత — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 1,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-vinay-meghana',
    person: 'Vinay',
    favorite: 'Meghana',
    badge: 'Crush',
    category: 'crush',
    noteEn: 'Vinay ❤️ Meghana — Saved relationship card.',
    noteTe: 'వినయ్ ❤️ మేఘన — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 2,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-nikhil-mokshitha',
    person: 'Nikhil',
    favorite: 'Mokshitha',
    badge: 'Love',
    category: 'love',
    noteEn: 'Nikhil ❤️ Mokshitha — Saved relationship card.',
    noteTe: 'నిఖిల్ ❤️ మోక్షిత — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 3,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-vasu-mother',
    person: 'Vasu',
    favorite: 'His Mother',
    badge: 'Family',
    category: 'family',
    noteEn: "Vasu's cherished family bond is with His Mother.",
    noteTe: 'వాసు కుటుంబానికి తన అమ్మగారంటే ఎంతో ప్రేమ.',
    accentIndex: 4,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-siddhu-mother',
    person: 'Siddhu',
    favorite: 'His Mother',
    badge: 'Family',
    category: 'family',
    noteEn: "Siddhu's cherished family bond is with His Mother.",
    noteTe: 'సిద్ధు కుటుంబానికి తన అమ్మగారంటే ఎంతో ప్రేమ.',
    accentIndex: 5,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-dinesh-squad',
    person: 'Dinesh',
    favorite: 'Soumia, Sravya and Sonia',
    badge: 'Best Friends',
    category: 'best-friends',
    noteEn: 'Dinesh shares a close friendship with Soumia, Sravya and Sonia.',
    noteTe: 'దినేష్ ప్రియమైన స్నేహితులు సౌమ్య, శ్రావ్య మరియు సోనియా.',
    accentIndex: 6,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-prabhakar-divya',
    person: 'Prabhakar',
    favorite: 'Divya',
    badge: 'Love',
    category: 'love',
    noteEn: 'Prabhakar ❤️ Divya — Saved relationship card.',
    noteTe: 'ప్రభాకర్ ❤️ దివ్య — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 7,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-lasya-srinu',
    person: 'Lasya',
    favorite: 'Srinu',
    badge: 'Crush',
    category: 'crush',
    noteEn: 'Lasya ❤️ Srinu — Saved relationship card.',
    noteTe: 'లాస్య ❤️ శ్రీను — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 0,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-ganesh-sravya',
    person: 'Ganesh',
    favorite: 'Sravya',
    badge: 'Crush',
    category: 'crush',
    noteEn: 'Ganesh ❤️ Sravya — Saved relationship card.',
    noteTe: 'గణేష్ ❤️ శ్రావ్య — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 1,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-mahesh-sravya',
    person: 'Mahesh',
    favorite: 'Sravya',
    badge: 'Crush',
    category: 'crush',
    noteEn: 'Mahesh ❤️ Sravya — Saved relationship card.',
    noteTe: 'మహేష్ ❤️ శ్రావ్య — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 2,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-sonia-prem',
    person: 'Sonia',
    favorite: 'Prem',
    badge: 'Love',
    category: 'love',
    noteEn: 'Sonia ❤️ Prem — Saved relationship card.',
    noteTe: 'సోనియా ❤️ ప్రేమ్ — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 3,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-akhil-geethanjali',
    person: 'Akhil',
    favorite: 'Geethanjali',
    badge: 'Love',
    category: 'love',
    noteEn: 'Akhil ❤️ Geethanjali — Saved relationship card.',
    noteTe: 'అఖిల్ ❤️ గీతాంజలి — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 4,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-yash-vanaja',
    person: 'Yash',
    favorite: 'Vanaja Madam',
    badge: 'Family & Mentor',
    category: 'family',
    noteEn: 'Yash holds deep respect and admiration for Vanaja Madam.',
    noteTe: 'యశ్‌కు వనజ మేడమ్ అంటే ఎంతో గౌరవం మరియు అభిమానం.',
    accentIndex: 5,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-saicharan-trio',
    person: 'Sai Charan',
    favorite: 'Tum Tum, Sahur and Lemon',
    badge: 'Best Friends',
    category: 'best-friends',
    noteEn: 'Sai Charan ❤️ Tum Tum, Sahur and Lemon — Saved relationship card.',
    noteTe: 'సాయి చరణ్ ❤️ టమ్ టమ్, సహూర్ మరియు లెమన్ — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 6,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-moksha-freefire',
    person: 'Moksha',
    favorite: 'Free Fire',
    badge: 'Crush',
    category: 'crush',
    noteEn: 'Moksha ❤️ Free Fire — Saved favourite card.',
    noteTe: 'మోక్ష ❤️ ఫ్రీ ఫైర్ — సేవ్ చేసిన ఇష్టమైన కార్డు.',
    accentIndex: 7,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-purushottam-priyanka',
    person: 'Purushottam',
    favorite: 'Priyanka (True Love)',
    badge: 'True Love',
    category: 'love',
    noteEn: 'Purushottam ❤️ Priyanka (True Love).',
    noteTe: 'పురుషోత్తమ్ ❤️ ప్రియాంక (నిజమైన ప్రేమ / True Love).',
    accentIndex: 0,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-jyothi-charishma',
    person: 'Jyothi',
    favorite: 'Charishma',
    badge: 'Best Friends',
    category: 'best-friends',
    noteEn: 'Jyothi shares a close best-friends bond with Charishma.',
    noteTe: 'జ్యోతి మరియు చరిష్మా ప్రియమైన స్నేహితులు.',
    accentIndex: 1,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-charishma-sanjayvasu',
    person: 'Charishma',
    favorite: 'Sanjay Vasu',
    badge: 'Love',
    category: 'love',
    noteEn: 'Charishma ❤️ Sanjay Vasu — Saved relationship card.',
    noteTe: 'చరిష్మా ❤️ సంజయ్ వాసు — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 2,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-bhargav-vardhan',
    person: 'Bhargav Chakravarthi',
    favorite: 'Vardhan (Besties)',
    badge: 'Best Friends',
    category: 'best-friends',
    noteEn: 'Bhargav Chakravarthi ❤️ Vardhan (Besties) — Best Friends.',
    noteTe: 'భార్గవ్ చక్రవర్తి ❤️ వర్ధన్ (బెస్టీస్) — ప్రాణ స్నేహితులు.',
    accentIndex: 3,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-vardhan-geethasri',
    person: 'Vardhan',
    favorite: 'Geetha Sri',
    badge: 'Love',
    category: 'love',
    noteEn: 'Vardhan ❤️ Geetha Sri — Saved relationship card.',
    noteTe: 'వర్ధన్ ❤️ గీతా శ్రీ — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 4,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-preethi-vardhan',
    person: 'Preethi',
    favorite: 'Vardhan',
    badge: 'Crush',
    category: 'crush',
    noteEn: 'Preethi ❤️ Vardhan — Saved relationship card.',
    noteTe: 'ప్రీతి ❤️ వర్ధన్ — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 5,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
  {
    id: 'ff-varshitha-harshaganesh',
    person: 'Varshitha',
    favorite: 'Harsha Ganesh',
    badge: 'Love',
    category: 'love',
    noteEn: 'Varshitha ❤️ Harsha Ganesh — Saved relationship card.',
    noteTe: 'వర్షిత ❤️ హర్ష గణేష్ — సేవ్ చేసిన సంబంధం కార్డు.',
    accentIndex: 6,
    isDefaultSeed: true,
    updatedAt: '2026-12-10T00:00:00.000Z',
  },
];

export const LOVE_RELATIONSHIPS_STORAGE_KEY = 'studyflow_love_relationships_entries_v1';
export const LEGACY_FRIENDS_FUN_STORAGE_KEY = 'studyflow_friends_fun_entries_v1';

export function normalizeEntryKey(person: string, favorite: string): string {
  return `${person.trim().toLowerCase()}::${favorite.trim().toLowerCase()}`;
}

export function normalizeRelationshipCategory(
  rawCat?: string
): Exclude<LoveRelationshipCategory, 'all'> {
  if (rawCat === 'love' || rawCat === 'crush' || rawCat === 'best-friends' || rawCat === 'family') {
    return rawCat;
  }
  if (rawCat === 'besties') return 'best-friends';
  if (rawCat === 'gaming') return 'crush';
  return 'love';
}

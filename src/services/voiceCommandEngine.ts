import { ActiveTab } from '../types/study';
import { LanguageCode } from '../i18n/types';
import { getCurrentDate, getCurrentTime, getUserTimezone } from './timeService';

export type VoiceActionType =
  | 'none'
  | 'navigate'
  | 'theme'
  | 'language'
  | 'talk_language'
  | 'settings'
  | 'time'
  | 'speed'
  | 'mute'
  | 'continuous'
  | 'clear_history'
  | 'close_talk'
  | 'scroll';

export interface VoiceAppAction {
  type: VoiceActionType;
  targetTab?: ActiveTab;
  theme?: 'dark' | 'light' | 'toggle';
  appLanguage?: LanguageCode;
  talkLanguage?: 'auto' | 'en' | 'te' | 'tenglish';
  voiceSpeed?: 'slow' | 'normal' | 'fast';
  muted?: boolean;
  continuous?: boolean;
  scrollDirection?: 'top' | 'bottom' | 'up' | 'down';
  autoMinimize?: boolean;
  label?: string;
}

export interface InstantCommandResult {
  matched: true;
  action: VoiceAppAction;
  detectedLanguage: 'en' | 'te' | 'tenglish';
  reply: string;
  spokenScript: string;
  translation?: string;
}

interface TabRouteDef {
  tab: ActiveTab;
  labelEn: string;
  labelTe: string;
  patterns: RegExp[];
}

export const TAB_COMMAND_CATALOG: TabRouteDef[] = [
  {
    tab: 'overview',
    labelEn: 'Home Dashboard',
    labelTe: 'హోమ్ డాష్‌బోర్డ్',
    patterns: [
      /\b(home|dashboard|overview|main page|start page|main screen)\b/i,
      /(హోమ్|డాష్\s*బోర్డ్|మెయిన్\s*పేజీ|మొదటి\s*పేజీ)/,
    ],
  },
  {
    tab: 'live-ai',
    labelEn: 'Live AI Assistant',
    labelTe: 'లైవ్ ఏఐ అసిస్టెంట్',
    patterns: [
      /\b(live\s*ai|live\s*assistant|live\s*voice|live\s*tutor|live\s*teacher|live\s*call|voice\s*call\s*ai|start\s*live)\b/i,
      /(లైవ్\s*ఏఐ|లైవ్\s*టీచర్|లైవ్\s*అసిస్టెంట్|లైవ్\s*కాల్)/,
    ],
  },
  {
    tab: 'study-flow-ai',
    labelEn: 'StudyFlow AI Workspace',
    labelTe: 'స్టడీఫ్లో ఏఐ వర్క్‌స్పేస్',
    patterns: [
      /\b(study\s*flow\s*ai|ai\s*chat|chatbot|ai\s*workspace|universal\s*ai|visual\s*studio|ai\s*studio|ask\s*ai)\b/i,
      /(స్టడీ\s*ఫ్లో|ఏఐ\s*చాట్|చాట్\s*బాట్|ఏఐ\s*స్టూడియో)/,
    ],
  },
  {
    tab: 'typing-master',
    labelEn: 'Typing Master',
    labelTe: 'టైపింగ్ మాస్టర్',
    patterns: [
      /\b(typing\s*master|typing\s*test|typing\s*game|typing\s*practice|keyboard\s*practice|typing)\b/i,
      /(టైపింగ్\s*మాస్టర్|టైపింగ్\s*గేమ్|టైపింగ్\s*ప్రాక్టీస్|టైపింగ్)/,
    ],
  },
  {
    tab: 'chess-arena',
    labelEn: 'Online Chess Arena',
    labelTe: 'ఆన్‌లైన్ చెస్ అరీనా',
    patterns: [
      /\b(chess|chess\s*arena|online\s*chess|play\s*chess)\b/i,
      /(చెస్|చదరంగం)/,
    ],
  },
  {
    tab: 'brain-power',
    labelEn: 'Brain Power Games',
    labelTe: 'బ్రెయిన్ పవర్ గేమ్స్',
    patterns: [
      /\b(brain\s*power|brain\s*gym|memory\s*game|puzzle|puzzles|iq\s*game|mind\s*games)\b/i,
      /(బ్రెయిన్\s*పవర్|బ్రెయిన్\s*గేమ్|మెదడు\s*ఆటలు|పజిల్)/,
    ],
  },
  {
    tab: 'multiplayer-lobby',
    labelEn: 'Multiplayer Lobby',
    labelTe: 'మల్టీప్లేయర్ లాబీ',
    patterns: [
      /\b(multiplayer|multi\s*player|game\s*lobby|battle\s*room|play\s*with\s*friends)\b/i,
      /(మల్టీ\s*ప్లేయర్|గేమ్\s*లాబీ|ఫ్రెండ్స్\s*తో\s*ఆడు)/,
    ],
  },
  {
    tab: 'notes',
    labelEn: 'Smart Notes',
    labelTe: 'స్మార్ట్ నోట్స్',
    patterns: [
      /\b(my\s*notes|smart\s*notes|notes\s*generator|ai\s*notes|notebook|notes)\b/i,
      /(నోట్స్|నోట్\s*బుక్|రాసుకున్నవి)/,
    ],
  },
  {
    tab: 'flashcards',
    labelEn: 'Flashcards & Quiz Bits',
    labelTe: 'ఫ్లాష్ కార్డ్స్ & క్విజ్ బిట్స్',
    patterns: [
      /\b(flash\s*cards?|quiz\s*bits|practice\s*bits|mcq|revision\s*cards)\b/i,
      /(ఫ్లాష్\s*కార్డ్|క్విజ్\s*బిట్స్|బిట్స్)/,
    ],
  },
  {
    tab: 'exams',
    labelEn: 'Exams & Quizzes',
    labelTe: 'పరీక్షలు & క్విజ్‌లు',
    patterns: [
      /\b(exams?|mock\s*test|test\s*center|quiz\s*mode|quizzes|examination)\b/i,
      /(ఎగ్జామ్|పరీక్ష|పరీక్షలు|మాక్\s*టెస్ట్|క్విజ్)/,
    ],
  },
  {
    tab: 'papers',
    labelEn: 'Model Question Papers',
    labelTe: 'మోడల్ ప్రశ్నా పత్రాలు',
    patterns: [
      /\b(model\s*papers?|question\s*papers?|past\s*papers?|sample\s*papers?)\b/i,
      /(మోడల్\s*పేపర్|ప్రశ్నా\s*పత్రాలు|క్వశ్చన్\s*పేపర్)/,
    ],
  },
  {
    tab: 'syllabus',
    labelEn: 'Syllabus & Planner',
    labelTe: 'సిలబస్ & స్టడీ ప్లానర్',
    patterns: [
      /\b(syllabus|study\s*planner|planner|curriculum|chapters|textbooks?)\b/i,
      /(సిలబస్|ప్లానర్|పాఠ్య\s*ప్రణాళిక|అధ్యాయాలు)/,
    ],
  },
  {
    tab: 'schedule',
    labelEn: 'Study Timetable & Schedule',
    labelTe: 'స్టడీ టైమ్‌టేబుల్',
    patterns: [
      /\b(time\s*table|schedule|alarm|routine|calendar|reminders?)\b/i,
      /(టైమ్\s*టేబుల్|షెడ్యూల్|క్యాలెండర్|అలారం)/,
    ],
  },
  {
    tab: 'scanner',
    labelEn: 'Image Question Scanner',
    labelTe: 'ఇమేజ్ క్వశ్చన్ స్కానర్',
    patterns: [
      /\b(scanner|scan\s*question|camera\s*solver|photo\s*solver|image\s*solver)\b/i,
      /(స్కానర్|ఫోటో\s*స్కాన్|కెమెరా\s*స్కాన్)/,
    ],
  },
  {
    tab: 'avatar-classroom',
    labelEn: 'Virtual AI Classroom',
    labelTe: 'వర్చువల్ ఏఐ క్లాస్‌రూమ్',
    patterns: [
      /\b(virtual\s*classroom|avatar\s*classroom|classroom|ai\s*teacher|ai\s*tutor)\b/i,
      /(క్లాస్\s*రూమ్|వర్చువల్\s*క్లాస్|ఏఐ\s*టీచర్|ట్యూటర్)/,
    ],
  },
  {
    tab: 'universe',
    labelEn: '3D Space & Universe',
    labelTe: '3డీ అంతరిక్షం & విశ్వం',
    patterns: [
      /\b(universe|cosmos|space\s*explorer|solar\s*system|planets|galaxy)\b/i,
      /(అంతరిక్షం|విశ్వం|గ్రహాలు|స్పేస్|సౌర\s*కుటుంబం)/,
    ],
  },
  {
    tab: 'world-explorer',
    labelEn: 'World & Location Explorer',
    labelTe: 'వరల్డ్ ఎక్స్‌ప్లోరర్',
    patterns: [
      /\b(world\s*explorer|location\s*explorer|globe|world\s*map|geography\s*map)\b/i,
      /(వరల్డ్\s*ఎక్స్\s*ప్లోరర్|ప్రపంచ\s*పటం|మ్యాప్|గ్లోబ్)/,
    ],
  },
  {
    tab: 'knowledge-world',
    labelEn: 'Knowledge World',
    labelTe: 'నాలెడ్జ్ వరల్డ్',
    patterns: [
      /\b(knowledge\s*world|world\s*knowledge|encyclopedia|gk\s*hub)\b/i,
      /(నాలెడ్జ్\s*వరల్డ్|సాధారణ\s*జ్ఞానం)/,
    ],
  },
  {
    tab: 'board',
    labelEn: 'Study Board & Whiteboard',
    labelTe: 'స్టడీ బోర్డ్ & వైట్‌బోర్డ్',
    patterns: [
      /\b(study\s*board|white\s*board|black\s*board|drawing\s*board|canvas\s*board)\b/i,
      /(స్టడీ\s*బోర్డ్|వైట్\s*బోర్డ్|బోర్డ్)/,
    ],
  },
  {
    tab: 'collab',
    labelEn: 'Collaboration & Group Study',
    labelTe: 'గ్రూప్ స్టడీ & కొలాబ్',
    patterns: [
      /\b(collab|collaboration|group\s*study|study\s*room|forum|projects)\b/i,
      /(గ్రూప్\s*స్టడీ|కొలాబ్|ఫోరమ్)/,
    ],
  },

  {
    tab: 'india-govt',
    labelEn: 'India Government & Politics Hub 🇮🇳',
    labelTe: 'భారత ప్రభుత్వం & రాజకీయ కేంద్రం 🇮🇳',
    patterns: [
      /\b(india\s*(gov|govt|government)|indian\s*(polity|politics|constitution)|civil\s*services?|ias\s*(and|&)?\s*ips|andhra\s*pradesh\s*(gov|govt|government)|ap\s*government|public\s*administration)\b/i,
      /(భారత\s*ప్రభుత్వం|భారత\s*రాజ్యాంగం|రాజకీయ\s*వ్యవస్థ|ఆంధ్రప్రదేశ్\s*ప్రభుత్వం|సివిల్\s*సర్వీస్|ఐఏఎస్)/,
    ],
  },
  {
    tab: 'friends',
    labelEn: 'Friends & Leaderboard',
    labelTe: 'ఫ్రెండ్స్ & లీడర్‌బోర్డ్',
    patterns: [
      /\b(friends|leader\s*board|ranking|classmates)\b/i,
      /(ఫ్రెండ్స్|స్నేహితులు|లీడర్\s*బోర్డ్)/,
    ],
  },
  {
    tab: 'resume',
    labelEn: 'Resume Builder',
    labelTe: 'రెజ్యూమ్ బిల్డర్',
    patterns: [
      /\b(resume|cv\s*builder|bio\s*data|portfolio)\b/i,
      /(రెజ్యూమ్|బయోడేటా)/,
    ],
  },
  {
    tab: 'yoga',
    labelEn: 'Yoga & Focus Break',
    labelTe: 'యోగా & ఫోకస్ బ్రేక్',
    patterns: [
      /\b(yoga|meditation|breathing|relax|wellness|focus\s*break)\b/i,
      /(యోగా|ధ్యానం|శ్వాస|విశ్రాంతి)/,
    ],
  },
  {
    tab: 'portals',
    labelEn: 'Rewards & Portals',
    labelTe: 'రివార్డ్స్ & పోర్టల్స్',
    patterns: [
      /\b(rewards?|portals?|badges?|achievements?|xp\s*store|coins)\b/i,
      /(రివార్డ్స్|బ్యాడ్జ్|పోర్టల్స్)/,
    ],
  },
  {
    tab: 'security-privacy',
    labelEn: 'Security & Privacy',
    labelTe: 'సెక్యూరిటీ & ప్రైవసీ',
    patterns: [
      /\b(security|privacy\s*settings|privacy)\b/i,
      /(సెక్యూరిటీ|ప్రైవసీ|భద్రత)/,
    ],
  },
  {
    tab: 'media-permissions',
    labelEn: 'Camera & Mic Permissions',
    labelTe: 'కెమెరా & మైక్ పర్మిషన్స్',
    patterns: [
      /\b(media\s*permissions?|mic\s*permissions?|camera\s*permissions?|permissions)\b/i,
      /(మైక్\s*పర్మిషన్|కెమెరా\s*పర్మిషన్|పర్మిషన్స్)/,
    ],
  },
];

const NAV_INTENT_PATTERN =
  /\b(open|go\s*to|goto|show|launch|start|switch\s*to|take\s*me\s*to|navigate|enter|play|view|visit|bring\s*up|chey|cheyi|cheyandi|vellu|vellandi|chupinchu|chupinchandi|teruvu|modalu)\b|(ఓపెన్|తెరువు|చూపించు|చూపించండి|వెళ్ళు|వెళ్ళండి|ప్రారంభించు|ఆడు|ఆడుదాం|తీసుకెళ్ళు|స్టార్ట్)/i;

const QUESTION_GUARD_PATTERN =
  /\b(what\s+is|who\s+is|why\s+is|how\s+does|explain|define|write\s+an?\s+essay|meaning\s+of|history\s+of|invented|formula)\b|(అంటే\s*ఏమిటి|వివరించండి|ఎవరు|ఎందుకు|చరిత్ర|అర్థం)/i;

export function detectTextLanguage(text: string): 'en' | 'te' | 'tenglish' {
  const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
  const hasLatin = /[a-zA-Z]{2,}/.test(text);
  if (hasTelugu && hasLatin) return 'tenglish';
  if (hasTelugu) return 'te';
  if (
    /\b(cheyi|cheyandi|vellu|vellandi|chupinchu|entha|ela|naku|manaki|telugu\s*lo|aapu|bandh|kavali|pettu|pettandi|marchu|marchandi|namaskaram|bagunnava)\b/i.test(
      text
    )
  ) {
    return 'tenglish';
  }
  return 'en';
}

/**
 * Fast, zero-latency (<2ms) voice & text command parser for English, Telugu, and Tenglish.
 * Returns null if the utterance is a normal question or ambiguous indirect command
 * (which is then handled by Gemini in /api/voice-talk with full natural appAction support).
 */
export function matchInstantVoiceCommand(rawText: string): InstantCommandResult | null {
  const text = rawText.trim();
  if (!text || text.length > 120) return null;

  const lang = detectTextLanguage(text);
  const lower = text.toLowerCase();

  // 1. Time / Date check (instant accurate IST / user timezone from timeService)
  if (
    /\b(what('?s|\s+is)\s+the\s+(current\s+)?(time|date)|tell\s+me\s+the\s+(time|date)|current\s+(time|date)|today('?s)?\s+date|time\s+entha|samayam\s+entha|eroju\s+date|date\s+entha)\b/i.test(
      lower
    ) ||
    /(టైమ్\s*ఎంత|సమయం\s*ఎంత|ఇప్పుడు\s*టైమ్|ఈరోజు\s*తేదీ|డేట్\s*ఎంత)/.test(text)
  ) {
    const nowTime = getCurrentTime({ includeSeconds: false });
    const nowDate = getCurrentDate();
    const tz = getUserTimezone();
    const replyEn = `The current time is ${nowTime} (${tz}), and today is ${nowDate}.`;
    const replyTe = `ఇప్పుడు సమయం ${nowTime} (${tz}), ఈరోజు తేదీ ${nowDate}.`;
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'time', label: `${nowTime}` },
      reply: lang === 'te' ? replyTe : lang === 'tenglish' ? `ఇప్పుడు time ${nowTime} (${tz}), today ${nowDate}.` : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
      translation: lang === 'te' ? replyEn : replyTe,
    };
  }

  // 2. Dark / Light mode control
  if (
    /\b(dark\s*mode|night\s*mode|dark\s*theme|screen\s*dark)\b/i.test(lower) ||
    /(డార్క్\s*మోడ్|నైట్\s*మోడ్|చీకటి\s*థీమ్)/.test(text)
  ) {
    const turnOff = /\b(off|disable|exit|stop|bandh)\b|(ఆఫ్|ఆపు|వద్దు)/i.test(text);
    const nextTheme = turnOff ? 'light' : 'dark';
    const replyEn = nextTheme === 'dark' ? 'Switched StudyFlow AI to Dark Mode.' : 'Switched StudyFlow AI to Light Mode.';
    const replyTe = nextTheme === 'dark' ? 'డార్క్ మోడ్ ఆన్ చేశాను.' : 'లైట్ మోడ్ ఆన్ చేశాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'theme', theme: nextTheme, label: nextTheme === 'dark' ? 'Dark Mode' : 'Light Mode' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
      translation: lang === 'te' ? replyEn : replyTe,
    };
  }
  if (
    /\b(light\s*mode|day\s*mode|light\s*theme|white\s*theme)\b/i.test(lower) ||
    /(లైట్\s*మోడ్|డే\s*మోడ్)/.test(text)
  ) {
    const replyEn = 'Switched StudyFlow AI to Light Mode.';
    const replyTe = 'లైట్ మోడ్ ఆన్ చేశాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'theme', theme: 'light', label: 'Light Mode' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
      translation: lang === 'te' ? replyEn : replyTe,
    };
  }

  // 3. Switch Voice / Talk Language
  if (
    /\b(speak\s+in\s+telugu|switch\s+to\s+telugu|telugu\s*mode|telugu\s*lo\s*matladu|telugu\s*lo\s*cheppu|change\s+language\s+to\s+telugu)\b/i.test(
      lower
    ) ||
    /(తెలుగులో\s*మాట్లాడు|తెలుగు\s*మోడ్|భాష\s*తెలుగు)/.test(text)
  ) {
    const replyTe = 'తప్పకుండా! ఇకపై నేను స్పష్టమైన తెలుగులో మాట్లాడుతాను. ఏమి అడగాలనుకుంటున్నారు?';
    return {
      matched: true,
      detectedLanguage: 'te',
      action: { type: 'talk_language', talkLanguage: 'te', label: 'తెలుగు Mode' },
      reply: replyTe,
      spokenScript: replyTe,
      translation: 'Sure! From now on I will speak in clear Telugu. What would you like to ask?',
    };
  }
  if (
    /\b(speak\s+in\s+english|switch\s+to\s+english|english\s*mode|english\s*lo\s*matladu|change\s+language\s+to\s+english)\b/i.test(
      lower
    ) ||
    /(ఇంగ్లీష్\s*లో\s*మాట్లాడు|ఇంగ్లీష్\s*మోడ్)/.test(text)
  ) {
    const replyEn = 'Sure! Switched voice conversation to clear English mode. How can I help?';
    return {
      matched: true,
      detectedLanguage: 'en',
      action: { type: 'talk_language', talkLanguage: 'en', label: 'English Mode' },
      reply: replyEn,
      spokenScript: replyEn,
      translation: 'తప్పకుండా! వాయిస్ సంభాషణను ఇంగ్లీష్ మోడ్‌కు మార్చాను.',
    };
  }
  if (
    /\b(speak\s+in\s+tenglish|switch\s+to\s+tenglish|tenglish\s*mode|mixed\s*language)\b/i.test(lower) ||
    /(తెంగ్లీష్|టెంగ్లీష్)/.test(text)
  ) {
    const reply = 'సరే! ఇప్పుడు Tenglish mode ఆన్ చేశాను — మనం Telugu + English లో easy గా మాట్లాడుకుందాం!';
    return {
      matched: true,
      detectedLanguage: 'tenglish',
      action: { type: 'talk_language', talkLanguage: 'tenglish', label: 'Tenglish Mode' },
      reply,
      spokenScript: reply,
      translation: 'Okay! Tenglish mode is now active — we can talk easily in Telugu + English.',
    };
  }
  if (/\b(auto\s*language|auto\s*detect\s*language)\b/i.test(lower)) {
    const reply = 'Auto language detection is now enabled. Speak in English, Telugu, or Tenglish anytime!';
    return {
      matched: true,
      detectedLanguage: 'en',
      action: { type: 'talk_language', talkLanguage: 'auto', label: 'Auto Language' },
      reply,
      spokenScript: reply,
    };
  }

  // 4. Voice Speed control
  if (/\b(speak\s*slow(ly|er)?|slow\s*(voice|speed)|nemmadiga\s*matladu)\b/i.test(lower) || /(నెమ్మదిగా\s*మాట్లాడు|స్లో\s*స్పీడ్)/.test(text)) {
    const replyEn = 'Set my voice speed to Slow.';
    const replyTe = 'నా వాయిస్ వేగాన్ని నెమ్మదిగా మార్చాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'speed', voiceSpeed: 'slow', label: 'Speed: Slow' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }
  if (/\b(speak\s*fast(er)?|fast\s*(voice|speed)|veganga\s*matladu)\b/i.test(lower) || /(వేగంగా\s*మాట్లాడు|ఫాస్ట్\s*స్పీడ్)/.test(text)) {
    const replyEn = 'Set my voice speed to Fast.';
    const replyTe = 'నా వాయిస్ వేగాన్ని వేగంగా మార్చాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'speed', voiceSpeed: 'fast', label: 'Speed: Fast' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }
  if (/\b(normal\s*(voice|speed)|regular\s*speed)\b/i.test(lower) || /(నార్మల్\s*స్పీడ్|సాధారణ\s*వేగం)/.test(text)) {
    const replyEn = 'Set my voice speed back to Normal.';
    const replyTe = 'నా వాయిస్ వేగాన్ని సాధారణ స్థాయికి మార్చాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'speed', voiceSpeed: 'normal', label: 'Speed: Normal' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }

  // 5. Continuous conversation mode
  if (
    /\b(start|enable|turn\s*on)\s+(continuous|hands[\s-]*free|auto[\s-]*listen)\b/i.test(lower) ||
    /(హ్యాండ్స్\s*ఫ్రీ\s*ఆన్|కంటిన్యూయస్\s*మోడ్\s*ఆన్)/.test(text)
  ) {
    const replyEn = 'Continuous hands-free conversation is ON. I will keep listening after each answer.';
    const replyTe = 'కంటిన్యూయస్ వాయిస్ మోడ్ ఆన్ చేశాను. ప్రతి సమాధానం తర్వాత మళ్ళీ వింటాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'continuous', continuous: true, label: 'Hands-Free ON' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }
  if (
    /\b(stop|disable|turn\s*off)\s+(continuous|hands[\s-]*free|auto[\s-]*listen|listening)\b/i.test(lower) ||
    /^(stop|aapu|ఆపు|ఆపండి)$/i.test(text)
  ) {
    const replyEn = 'Stopped continuous listening. Tap Start Talk whenever you need me.';
    const replyTe = 'కంటిన్యూయస్ లిజనింగ్ ఆపాను. అవసరమైనప్పుడు Start Talk నొక్కండి.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'continuous', continuous: false, label: 'Hands-Free OFF' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }

  // 6. Mute / Unmute voice
  if (/\b(mute(\s+voice)?|silent\s*mode|turn\s*off\s*voice)\b/i.test(lower) || /(మ్యూట్\s*చేయి|వాయిస్\s*ఆఫ్)/.test(text)) {
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'mute', muted: true, label: 'Voice Muted' },
      reply: lang === 'te' ? 'వాయిస్ మ్యూట్ చేశాను.' : 'AI voice muted.',
      spokenScript: '',
    };
  }
  if (/\b(unmute(\s+voice)?|turn\s*on\s*voice|sound\s*on)\b/i.test(lower) || /(అన్\s*మ్యూట్|వాయిస్\s*ఆన్)/.test(text)) {
    const replyEn = 'AI voice unmuted.';
    const replyTe = 'వాయిస్ ఆన్ చేశాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'mute', muted: false, label: 'Voice Unmuted' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }

  // 7. Clear history / Close Talk / Open Settings / Scroll
  if (/\b(clear\s+(chat|history|conversation)|delete\s+history|new\s+chat)\b/i.test(lower) || /(చాట్\s*క్లియర్|హిస్టరీ\s*తొలగించు)/.test(text)) {
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'clear_history', label: 'Cleared History' },
      reply: lang === 'te' ? 'సంభాషణ చరిత్ర క్లియర్ చేశాను.' : 'Conversation history cleared.',
      spokenScript: lang === 'te' ? 'సంభాషణ చరిత్ర క్లియర్ చేశాను.' : 'Conversation history cleared.',
    };
  }
  if (/\b(close\s*(talk|voice|assistant|modal)|minimize\s*(talk|voice)|bye|exit\s*talk)\b/i.test(lower) || /(క్లోజ్\s*చేయి|మూసివేయి|బై)/.test(text)) {
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'close_talk', label: 'Minimized AI Talk' },
      reply: lang === 'te' ? 'సరే, మళ్ళీ కలుద్దాం!' : 'Minimizing AI Talk. Tap the mic anytime!',
      spokenScript: lang === 'te' ? 'సరే, మళ్ళీ కలుద్దాం!' : 'Minimizing AI Talk.',
    };
  }
  if (/\b(open\s+)?(app\s+)?(settings|profile\s*settings|studio\s*settings|preferences)\b/i.test(lower) || /(సెట్టింగ్స్|ప్రొఫైల్\s*సెట్టింగ్స్)/.test(text)) {
    const replyEn = 'Opening StudyFlow Studio Settings.';
    const replyTe = 'స్టూడియో సెట్టింగ్స్ ఓపెన్ చేస్తున్నాను.';
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'settings', autoMinimize: true, label: 'Studio Settings' },
      reply: lang === 'te' ? replyTe : replyEn,
      spokenScript: lang === 'te' ? replyTe : replyEn,
    };
  }
  if (/\b(scroll\s*(to\s*)?top|go\s*to\s*top)\b/i.test(lower) || /(పైకి\s*వెళ్ళు)/.test(text)) {
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'scroll', scrollDirection: 'top', label: 'Scrolled Top' },
      reply: lang === 'te' ? 'పేజీ పైకి స్క్రోల్ చేశాను.' : 'Scrolled to the top of the page.',
      spokenScript: lang === 'te' ? 'పేజీ పైకి స్క్రోల్ చేశాను.' : 'Scrolled to the top.',
    };
  }
  if (/\b(scroll\s*(to\s*)?bottom|go\s*to\s*bottom)\b/i.test(lower) || /(కిందికి\s*వెళ్ళు)/.test(text)) {
    return {
      matched: true,
      detectedLanguage: lang,
      action: { type: 'scroll', scrollDirection: 'bottom', label: 'Scrolled Bottom' },
      reply: lang === 'te' ? 'పేజీ కిందికి స్క్రోల్ చేశాను.' : 'Scrolled to the bottom of the page.',
      spokenScript: lang === 'te' ? 'పేజీ కిందికి స్క్రోల్ చేశాను.' : 'Scrolled to the bottom.',
    };
  }

  // 8. Module Navigation (only when NOT asking an explanatory question about the topic)
  if (!QUESTION_GUARD_PATTERN.test(text)) {
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const hasNavVerb = NAV_INTENT_PATTERN.test(text);
    const keepOpen = /\b(stay|keep\s*open|don'?t\s*close)\b/i.test(lower);

    // Require either an explicit nav verb OR a short 1–3 word direct module command like "Typing Master" / "చెస్"
    if (hasNavVerb || wordCount <= 3) {
      for (const route of TAB_COMMAND_CATALOG) {
        if (route.patterns.some((rx) => rx.test(text))) {
          const replyEn = `Opening ${route.labelEn} for you now.`;
          const replyTe = `${route.labelTe} ఓపెన్ చేస్తున్నాను.`;
          const replyTenglish = `${route.labelEn} open చేస్తున్నాను!`;
          return {
            matched: true,
            detectedLanguage: lang,
            action: {
              type: 'navigate',
              targetTab: route.tab,
              autoMinimize: !keepOpen,
              label: route.labelEn,
            },
            reply: lang === 'te' ? replyTe : lang === 'tenglish' ? replyTenglish : replyEn,
            spokenScript: lang === 'te' ? replyTe : replyEn,
            translation: lang === 'te' ? replyEn : replyTe,
          };
        }
      }
    }
  }

  return null;
}

export const VALID_ACTIVE_TABS = new Set<ActiveTab>(TAB_COMMAND_CATALOG.map((t) => t.tab));

export const VOICE_COMMAND_EXAMPLES: Array<{
  label: string;
  command: string;
  tag: string;
}> = [
  { label: 'Open Typing Master', command: 'Open Typing Master', tag: 'EN' },
  { label: 'చెస్ ఆడుదాం', command: 'చెస్ ఓపెన్ చేయి', tag: 'తె' },
  { label: 'Notes ki vellu', command: 'Smart notes open cheyi', tag: 'TE+EN' },
  { label: 'Toggle Dark Mode', command: 'Turn on dark mode', tag: 'EN' },
  { label: 'సమయం ఎంత?', command: 'ఇప్పుడు టైమ్ ఎంత?', tag: 'తె' },
  { label: 'Open 3D Space', command: 'Take me to 3D Universe', tag: 'EN' },
];

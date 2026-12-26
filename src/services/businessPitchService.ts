export type PitchLanguage = 'en' | 'te' | 'hi';

export type BusinessToolId =
  | 'business-names'
  | 'startup-ideas'
  | 'slogans'
  | 'taglines'
  | 'logo-prompt'
  | 'presentation'
  | 'investor-pitch'
  | 'proposal'
  | 'product-description'
  | 'marketing-content';

export interface BusinessPitchInput {
  businessName: string;
  appName: string;
  businessIdea: string;
  description: string;
  targetCustomers: string;
  category: string;
  mainProblem: string;
  uniqueFeatures: string;
  language: PitchLanguage;
}

export interface GeneratedBusinessPitch {
  title: string;
  professionalPitch: string;
  elevatorPitch: string;
  detailedDescription: string;
  businessIntroduction: string;
  problemStatement: string;
  proposedSolution: string;
  uniqueSellingProposition: string;
  targetAudience: string;
  mainFeatures: string[];
  benefitsAndAdvantages: string[];
  futureDevelopment: string;
  closingStatement: string;
}

export interface PitchTagCategories {
  businessTags: string[];
  industryKeywords: string[];
  startupTags: string[];
  productTags: string[];
  trendingHashtags: string[];
  marketingKeywords: string[];
  socialHashtags: string[];
  seoKeywords: string[];
  categoryTags: string[];
  innovationTags: string[];
}

export interface GeneratedPitchTags {
  categories: PitchTagCategories;
  allTags: string[];
  generatedAt: string;
}

export interface BusinessToolOutput {
  tool: BusinessToolId;
  language: PitchLanguage;
  title: string;
  items: Array<{ heading: string; content: string }>;
  summaryNote: string;
  generatedAt: string;
}

export interface SavedPitchRecord {
  id: string;
  input: BusinessPitchInput;
  pitch: GeneratedBusinessPitch | null;
  tags: GeneratedPitchTags | null;
  savedAt: string;
}

export const BUSINESS_PITCH_STORAGE_KEY = 'studyflow_business_pitches_v1';

export const BUSINESS_TOOLS_LIST: Array<{
  id: BusinessToolId;
  label: string;
  teluguLabel: string;
  hindiLabel: string;
  shortDesc: string;
}> = [
  {
    id: 'business-names',
    label: 'Business Names',
    teluguLabel: 'బిజినెస్ పేర్లు',
    hindiLabel: 'बिज़नेस नाम',
    shortDesc: '10 brandable startup & app name ideas',
  },
  {
    id: 'startup-ideas',
    label: 'Startup Ideas',
    teluguLabel: 'స్టార్టప్ ఐడియాలు',
    hindiLabel: 'स्टार्टअप आइडिया',
    shortDesc: '6 adjacent opportunities & revenue angles',
  },
  {
    id: 'slogans',
    label: 'Slogans',
    teluguLabel: 'స్లోగన్లు',
    hindiLabel: 'स्लोगन',
    shortDesc: '10 bold marketing slogans',
  },
  {
    id: 'taglines',
    label: 'Brand Taglines',
    teluguLabel: 'బ్రాండ్ ట్యాగ్‌లైన్లు',
    hindiLabel: 'ब्रांड टैगलाइन',
    shortDesc: '8 concise cover & app store taglines',
  },
  {
    id: 'logo-prompt',
    label: 'Logo Prompts',
    teluguLabel: 'లోగో ప్రాంప్ట్‌లు',
    hindiLabel: 'लोगो प्रॉम्प्ट',
    shortDesc: '4 detailed visual brand icon prompts',
  },
  {
    id: 'presentation',
    label: 'Presentation Deck',
    teluguLabel: 'ప్రజెంటేషన్ కంటెంట్',
    hindiLabel: 'प्रेज़ेंटेशन डेक',
    shortDesc: '10-slide ready pitch presentation outline',
  },
  {
    id: 'investor-pitch',
    label: 'Investor Pitch',
    teluguLabel: 'ఇన్వెస్టర్ పిచ్',
    hindiLabel: 'इन्वेस्टर पिच',
    shortDesc: 'Fundraising narrative, moat & ask',
  },
  {
    id: 'proposal',
    label: 'Business Proposal',
    teluguLabel: 'బిజినెస్ ప్రపోజల్',
    hindiLabel: 'बिज़नेस प्रपोज़ल',
    shortDesc: 'Executive summary, scope & deliverables',
  },
  {
    id: 'product-description',
    label: 'Product Description',
    teluguLabel: 'ప్రొడక్ట్ వివరణ',
    hindiLabel: 'प्रोडक्ट विवरण',
    shortDesc: 'Landing page, app store & social bios',
  },
  {
    id: 'marketing-content',
    label: 'Marketing Content',
    teluguLabel: 'మార్కెటింగ్ కంటెంట్',
    hindiLabel: 'मार्केटिंग कंटेंट',
    shortDesc: 'Launch posts, emails & ad headlines',
  },
];

export const TAG_CATEGORY_META: Array<{
  key: keyof PitchTagCategories;
  label: string;
}> = [
  { key: 'businessTags', label: 'Business Tags' },
  { key: 'industryKeywords', label: 'Industry Keywords' },
  { key: 'startupTags', label: 'Startup Tags' },
  { key: 'productTags', label: 'Product Tags' },
  { key: 'trendingHashtags', label: 'Trending Hashtags' },
  { key: 'marketingKeywords', label: 'Marketing Keywords' },
  { key: 'socialHashtags', label: 'Social Hashtags' },
  { key: 'seoKeywords', label: 'SEO Keywords' },
  { key: 'categoryTags', label: 'Category Tags' },
  { key: 'innovationTags', label: 'Innovation & Tech' },
];

export const BUSINESS_CATEGORIES = [
  'EdTech & AI Learning',
  'SaaS & Productivity',
  'E-Commerce & Retail',
  'HealthTech & Wellness',
  'FinTech & Payments',
  'AgriTech & Food',
  'Climate & Clean Energy',
  'Media, Content & Creator Tools',
  'Mobility & Logistics',
  'Social Impact & Community',
  'Developer & AI Infrastructure',
  'Other / Custom',
];

async function parseApiJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function generateBusinessPitchApi(
  input: BusinessPitchInput
): Promise<{ pitch: GeneratedBusinessPitch; generatedAt: string }> {
  const res = await fetch('/api/business-pitch/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseApiJson(res);
}

export async function generatePitchTagsApi(
  input: BusinessPitchInput
): Promise<GeneratedPitchTags> {
  const res = await fetch('/api/business-pitch/tags', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseApiJson(res);
}

export async function runBusinessToolApi(
  tool: BusinessToolId,
  input: BusinessPitchInput
): Promise<BusinessToolOutput> {
  const res = await fetch('/api/business-pitch/tool', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...input, tool }),
  });
  return parseApiJson(res);
}

export function loadSavedPitches(): SavedPitchRecord[] {
  try {
    const raw = localStorage.getItem(BUSINESS_PITCH_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function savePitchRecords(records: SavedPitchRecord[]): void {
  try {
    localStorage.setItem(BUSINESS_PITCH_STORAGE_KEY, JSON.stringify(records.slice(0, 12)));
  } catch {
    // Ignore quota errors
  }
}

export function formatFullPitchAsText(
  input: BusinessPitchInput,
  pitch: GeneratedBusinessPitch | null,
  tags: GeneratedPitchTags | null,
  toolOutput: BusinessToolOutput | null
): string {
  const sections: string[] = [];
  if (input.businessName || input.appName) {
    sections.push(`${input.businessName || input.appName}`.toUpperCase());
  }
  if (pitch) {
    sections.push(
      `# ${pitch.title}`,
      `## Professional Business Pitch\n${pitch.professionalPitch}`,
      `## Elevator Pitch\n${pitch.elevatorPitch}`,
      `## Detailed Description\n${pitch.detailedDescription}`,
      `## Business Introduction\n${pitch.businessIntroduction}`,
      `## Problem Statement\n${pitch.problemStatement}`,
      `## Proposed Solution\n${pitch.proposedSolution}`,
      `## Unique Selling Proposition (USP)\n${pitch.uniqueSellingProposition}`,
      `## Target Audience\n${pitch.targetAudience}`,
      `## Main Features\n${pitch.mainFeatures.map((f) => `- ${f}`).join('\n')}`,
      `## Benefits & Advantages\n${pitch.benefitsAndAdvantages.map((b) => `- ${b}`).join('\n')}`,
      `## Future Development Opportunities\n${pitch.futureDevelopment}`,
      `## Closing Statement\n${pitch.closingStatement}`
    );
  }
  if (tags && tags.allTags.length > 0) {
    sections.push(`## Pitch Tags & Hashtags (${tags.allTags.length})\n${tags.allTags.join(' ')}`);
  }
  if (toolOutput) {
    const itemsText = toolOutput.items
      .map((item) => `### ${item.heading}\n${item.content}`)
      .join('\n\n');
    sections.push(
      `## ${toolOutput.title}\n${itemsText}${
        toolOutput.summaryNote ? `\n\nNote: ${toolOutput.summaryNote}` : ''
      }`
    );
  }
  return sections.join('\n\n');
}

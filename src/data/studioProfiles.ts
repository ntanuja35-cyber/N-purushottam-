export type TeacherCompanionId = 'aarav' | 'kabir' | 'ananya' | 'diya';

export interface TeacherCompanion {
  id: TeacherCompanionId;
  name: string;
  gender: 'boy' | 'girl';
  role: string;
  specialty: string;
  gradient: string;
  accentHex: string;
  voicePitch: number;
  voiceRate: number;
  initials: string;
  skinTone: string;
  hairColor: string;
  shirtColor: string;
  glasses?: boolean;
}

export const TEACHER_COMPANIONS: TeacherCompanion[] = [
  {
    id: 'aarav',
    name: 'Aarav',
    gender: 'boy',
    role: 'Physics & Space Guide',
    specialty: 'Optics, Forces & Astronomy',
    gradient: 'from-indigo-600 to-blue-600',
    accentHex: '#4f46e5',
    voicePitch: 0.94,
    voiceRate: 1.0,
    initials: 'AR',
    skinTone: '#e8be9e',
    hairColor: '#1e1b18',
    shirtColor: '#4f46e5',
    glasses: true,
  },
  {
    id: 'kabir',
    name: 'Kabir',
    gender: 'boy',
    role: 'Chemistry & Tech Guide',
    specialty: 'Atoms, Reactions & Robotics',
    gradient: 'from-emerald-600 to-teal-600',
    accentHex: '#059669',
    voicePitch: 0.88,
    voiceRate: 0.98,
    initials: 'KB',
    skinTone: '#d4a37f',
    hairColor: '#141414',
    shirtColor: '#059669',
  },
  {
    id: 'ananya',
    name: 'Ananya',
    gender: 'girl',
    role: 'Biology & Earth Guide',
    specialty: 'Cells, Heart, DNA & Volcanoes',
    gradient: 'from-violet-600 to-purple-600',
    accentHex: '#7c3aed',
    voicePitch: 1.12,
    voiceRate: 1.0,
    initials: 'AN',
    skinTone: '#ecc5a7',
    hairColor: '#1f1713',
    shirtColor: '#7c3aed',
  },
  {
    id: 'diya',
    name: 'Diya',
    gender: 'girl',
    role: 'NCERT Science Mentor',
    specialty: 'Class 6–10 Activities & Exams',
    gradient: 'from-rose-600 to-pink-600',
    accentHex: '#e11d48',
    voicePitch: 1.16,
    voiceRate: 0.97,
    initials: 'DY',
    skinTone: '#dca985',
    hairColor: '#1c1512',
    shirtColor: '#e11d48',
    glasses: true,
  },
];

export interface StudioThemePreset {
  id: string;
  name: string;
  hex: string;
  darkHex: string;
  softBg: string;
}

export const STUDIO_THEME_PRESETS: StudioThemePreset[] = [
  { id: 'royal-indigo', name: 'Royal Indigo', hex: '#4338ca', darkHex: '#6366f1', softBg: '#eef2ff' },
  { id: 'ocean-blue', name: 'Ocean Blue', hex: '#1d4ed8', darkHex: '#38bdf8', softBg: '#eff6ff' },
  { id: 'emerald-lab', name: 'Emerald Lab', hex: '#047857', darkHex: '#34d399', softBg: '#ecfdf5' },
  { id: 'violet-pulse', name: 'Violet Pulse', hex: '#6d28d9', darkHex: '#a78bfa', softBg: '#f5f3ff' },
  { id: 'crimson-spark', name: 'Crimson Spark', hex: '#be123c', darkHex: '#fb7185', softBg: '#fff1f2' },
  { id: 'amber-solar', name: 'Amber Solar', hex: '#b45309', darkHex: '#fbbf24', softBg: '#fffbeb' },
];

export const MODEL_COLOR_SWATCHES = [
  { name: 'Original', hex: '' },
  { name: 'Royal Indigo', hex: '#4f46e5' },
  { name: 'Cyan Glow', hex: '#06b6d4' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Solar Gold', hex: '#f59e0b' },
  { name: 'Lava Coral', hex: '#f43f5e' },
  { name: 'Violet Neon', hex: '#8b5cf6' },
  { name: 'Arctic White', hex: '#e2e8f0' },
];

export const BACKDROP_COLOR_SWATCHES = [
  { name: 'Deep Space', hex: '#060b18' },
  { name: 'Royal Night', hex: '#131136' },
  { name: 'Daylight Sky', hex: '#dbeafe' },
  { name: 'Lab Slate', hex: '#1e293b' },
  { name: 'Warm Sunset', hex: '#2d1424' },
  { name: 'Forest Dark', hex: '#06201a' },
  { name: 'Soft Paper', hex: '#f1f5f9' },
];

export const GRADE_OPTIONS = [
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'College / University',
];

export interface StudioProfileSettings {
  name: string;
  age: string;
  grade: string;
  gmail: string;
  photoDataUrl: string;
  themeColorHex: string;
  voiceRate: number;
  aiCompanionEnabled: boolean; // Off by default (opt-in in Settings)
  selectedCompanionId: TeacherCompanionId;
  setupCompleted: boolean;
}

export const STUDIO_PROFILE_STORAGE_KEY = 'studyflow_studio_profile_v1';

export const DEFAULT_STUDIO_PROFILE: StudioProfileSettings = {
  name: '',
  age: '',
  grade: 'Class 8',
  gmail: '',
  photoDataUrl: '',
  themeColorHex: '#4338ca', // Royal Indigo default
  voiceRate: 1.0,
  aiCompanionEnabled: false,
  selectedCompanionId: 'aarav',
  setupCompleted: false,
};

export function loadStudioProfile(): StudioProfileSettings {
  try {
    const raw = localStorage.getItem(STUDIO_PROFILE_STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_STUDIO_PROFILE, ...(JSON.parse(raw) as Partial<StudioProfileSettings>) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_STUDIO_PROFILE;
}

export function saveStudioProfile(profile: StudioProfileSettings) {
  try {
    localStorage.setItem(STUDIO_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore quota errors
  }
}

export function resizeProfileImageFile(file: File, maxSize = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not decode image'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

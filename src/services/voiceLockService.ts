/**
 * Permanent Voice Lock & Separate English / Telugu Teachers Store
 *
 * Guarantees:
 * 1. Existing default AI voice ('Kore', pitch 1.0, normal speed) is preserved & migrated automatically.
 * 2. Locked by default — never randomly changed, never auto-replaced on app updates or restarts.
 * 3. Separate dedicated English Teacher and Telugu Teacher (తెలుగు టీచర్) voice identities.
 * 4. Changing Telugu Teacher voice NEVER modifies the locked English AI voice (and vice versa).
 */

export type LockedTtsVoiceName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
export type LockedVoiceSpeed = 'slow' | 'normal' | 'fast';
export type TeacherTrackMode = 'auto' | 'english' | 'telugu';
export type TeluguTeacherPersonaId = 'kavya-te' | 'srinivas-te';

export interface TeluguTeacherPersona {
  id: TeluguTeacherPersonaId;
  name: string;
  teluguName: string;
  title: string;
  teluguTitle: string;
  gender: 'female' | 'male';
  defaultVoice: LockedTtsVoiceName;
  specialty: string;
  stylePrompt: string;
  accentHex: string;
  initials: string;
}

export const TELUGU_TEACHER_PERSONAS: TeluguTeacherPersona[] = [
  {
    id: 'kavya-te',
    name: 'Triveni Madam',
    teluguName: 'త్రివేణి గారు',
    title: 'Dedicated Telugu AI Teacher',
    teluguTitle: 'తెలుగు AI ఉపాధ్యాయురాలు',
    gender: 'female',
    defaultVoice: 'Zephyr',
    specialty: 'తెలుగు వ్యాకరణం, సైన్స్, మ్యాథ్స్ & సులభమైన వివరణలు',
    stylePrompt:
      'Warm, gentle, respectful native Telugu female teacher speaking crystal-clear standard Telugu with authentic Andhra/Telangana pronunciation, clear syllables, and natural pacing.',
    accentHex: '#0d9488',
    initials: 'త్రి',
  },
  {
    id: 'srinivas-te',
    name: 'Satyanarayana Sir',
    teluguName: 'సత్యనారాయణ గారు',
    title: 'Dedicated Telugu AI Teacher',
    teluguTitle: 'తెలుగు AI ఉపాధ్యాయుడు',
    gender: 'male',
    defaultVoice: 'Charon',
    specialty: 'తెలుగు పాఠాలు, సాధారణ జ్ఞానం & పరీక్షల ప్రిపరేషన్',
    stylePrompt:
      'Calm, authoritative, friendly native Telugu male teacher speaking crystal-clear standard Telugu with authentic Andhra/Telangana pronunciation and steady clarity.',
    accentHex: '#0369a1',
    initials: 'స',
  },
];

export const LOCKED_VOICE_OPTIONS: Array<{ id: LockedTtsVoiceName; label: string }> = [
  { id: 'Kore', label: 'Kore · Warm Clear (Default)' },
  { id: 'Zephyr', label: 'Zephyr · Gentle Natural' },
  { id: 'Puck', label: 'Puck · Friendly Bright' },
  { id: 'Charon', label: 'Charon · Calm Deep' },
  { id: 'Fenrir', label: 'Fenrir · Strong Clear' },
];

export interface PermanentVoiceLockSettings {
  version: 1;
  /** When true, voice identity/pitch/accent/speed cannot be altered automatically or accidentally. */
  voiceLocked: boolean;
  /** 'auto' routes English to your locked English voice & Telugu to your dedicated Telugu Teacher. */
  activeTeacherTrack: TeacherTrackMode;
  /** Existing default English AI voice — NEVER replaced unless user explicitly changes it. */
  englishVoiceName: LockedTtsVoiceName;
  englishSpeed: LockedVoiceSpeed;
  englishPitch: number;
  englishBrowserVoiceName: string;
  /** Dedicated separate Telugu AI Teacher settings. */
  teluguTeacherId: TeluguTeacherPersonaId;
  teluguVoiceName: LockedTtsVoiceName;
  teluguSpeed: LockedVoiceSpeed;
  teluguPitch: number;
  teluguBrowserVoiceName: string;
  updatedAt: string;
}

const PERMANENT_VOICE_LOCK_KEY = 'studyflow_permanent_voice_lock_v1';
const LEGACY_TALK_PREFS_KEY = 'studyflow_bilingual_talk_prefs_v1';
const VOICE_LOCK_EVENT = 'studyflow-voice-lock-updated';

const VALID_VOICES = new Set<LockedTtsVoiceName>(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

function sanitizeVoice(v: unknown, fallback: LockedTtsVoiceName): LockedTtsVoiceName {
  return typeof v === 'string' && VALID_VOICES.has(v as LockedTtsVoiceName)
    ? (v as LockedTtsVoiceName)
    : fallback;
}

function sanitizeSpeed(v: unknown, fallback: LockedVoiceSpeed): LockedVoiceSpeed {
  return v === 'slow' || v === 'normal' || v === 'fast' ? v : fallback;
}

function sanitizePitch(v: unknown, fallback = 1.0): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(0.75, Math.min(1.3, Number(v.toFixed(2))));
}

function buildInitialDefaultSettings(): PermanentVoiceLockSettings {
  // Preserve any previously selected existing voice from legacy talk prefs
  let migratedVoice: LockedTtsVoiceName = 'Kore';
  let migratedSpeed: LockedVoiceSpeed = 'normal';
  try {
    const legacyRaw = localStorage.getItem(LEGACY_TALK_PREFS_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as { voiceName?: unknown; speed?: unknown };
      migratedVoice = sanitizeVoice(legacy.voiceName, 'Kore');
      migratedSpeed = sanitizeSpeed(legacy.speed, 'normal');
    }
  } catch {
    // ignore
  }

  return {
    version: 1,
    voiceLocked: true, // Permanently locked by default!
    activeTeacherTrack: 'auto',
    englishVoiceName: migratedVoice,
    englishSpeed: migratedSpeed,
    englishPitch: 1.0,
    englishBrowserVoiceName: '',
    teluguTeacherId: 'kavya-te',
    teluguVoiceName: 'Zephyr',
    teluguSpeed: 'normal',
    teluguPitch: 1.0,
    teluguBrowserVoiceName: '',
    updatedAt: new Date().toISOString(),
  };
}

let inMemorySettings: PermanentVoiceLockSettings | null = null;

export function getLockedVoiceSettings(): PermanentVoiceLockSettings {
  if (inMemorySettings) return inMemorySettings;
  if (typeof window === 'undefined') {
    return buildInitialDefaultSettings();
  }
  try {
    const raw = localStorage.getItem(PERMANENT_VOICE_LOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PermanentVoiceLockSettings>;
      const base = buildInitialDefaultSettings();
      inMemorySettings = {
        version: 1,
        voiceLocked: typeof parsed.voiceLocked === 'boolean' ? parsed.voiceLocked : true,
        activeTeacherTrack:
          parsed.activeTeacherTrack === 'english' ||
          parsed.activeTeacherTrack === 'telugu' ||
          parsed.activeTeacherTrack === 'auto'
            ? parsed.activeTeacherTrack
            : 'auto',
        englishVoiceName: sanitizeVoice(parsed.englishVoiceName, base.englishVoiceName),
        englishSpeed: sanitizeSpeed(parsed.englishSpeed, base.englishSpeed),
        englishPitch: sanitizePitch(parsed.englishPitch, 1.0),
        englishBrowserVoiceName:
          typeof parsed.englishBrowserVoiceName === 'string'
            ? parsed.englishBrowserVoiceName
            : '',
        teluguTeacherId:
          parsed.teluguTeacherId === 'srinivas-te' ? 'srinivas-te' : 'kavya-te',
        teluguVoiceName: sanitizeVoice(parsed.teluguVoiceName, 'Zephyr'),
        teluguSpeed: sanitizeSpeed(parsed.teluguSpeed, 'normal'),
        teluguPitch: sanitizePitch(parsed.teluguPitch, 1.0),
        teluguBrowserVoiceName:
          typeof parsed.teluguBrowserVoiceName === 'string'
            ? parsed.teluguBrowserVoiceName
            : '',
        updatedAt:
          typeof parsed.updatedAt === 'string' ? parsed.updatedAt : base.updatedAt,
      };
      return inMemorySettings;
    }
  } catch {
    // ignore storage errors
  }

  const initial = buildInitialDefaultSettings();
  inMemorySettings = initial;
  try {
    localStorage.setItem(PERMANENT_VOICE_LOCK_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

/**
 * Updates persistent voice settings ONLY when explicitly invoked by a user action.
 * If voiceLocked is true and caller does NOT pass { explicitUnlockOrUserEdit: true },
 * voice identity fields (voiceName, pitch, browserVoiceName) remain strictly unchanged.
 */
export function updateLockedVoiceSettings(
  patch: Partial<Omit<PermanentVoiceLockSettings, 'version' | 'updatedAt'>>,
  opts?: { userExplicitChange?: boolean }
): PermanentVoiceLockSettings {
  const current = getLockedVoiceSettings();
  const canEditIdentity = !current.voiceLocked || opts?.userExplicitChange === true;

  const next: PermanentVoiceLockSettings = {
    ...current,
    version: 1,
    voiceLocked:
      typeof patch.voiceLocked === 'boolean' ? patch.voiceLocked : current.voiceLocked,
    activeTeacherTrack:
      patch.activeTeacherTrack === 'auto' ||
      patch.activeTeacherTrack === 'english' ||
      patch.activeTeacherTrack === 'telugu'
        ? patch.activeTeacherTrack
        : current.activeTeacherTrack,
    englishVoiceName:
      canEditIdentity && patch.englishVoiceName !== undefined
        ? sanitizeVoice(patch.englishVoiceName, current.englishVoiceName)
        : current.englishVoiceName,
    englishSpeed:
      patch.englishSpeed !== undefined
        ? sanitizeSpeed(patch.englishSpeed, current.englishSpeed)
        : current.englishSpeed,
    englishPitch:
      canEditIdentity && patch.englishPitch !== undefined
        ? sanitizePitch(patch.englishPitch, current.englishPitch)
        : current.englishPitch,
    englishBrowserVoiceName:
      canEditIdentity && typeof patch.englishBrowserVoiceName === 'string'
        ? patch.englishBrowserVoiceName
        : current.englishBrowserVoiceName,
    teluguTeacherId:
      patch.teluguTeacherId === 'srinivas-te' || patch.teluguTeacherId === 'kavya-te'
        ? patch.teluguTeacherId
        : current.teluguTeacherId,
    teluguVoiceName:
      canEditIdentity && patch.teluguVoiceName !== undefined
        ? sanitizeVoice(patch.teluguVoiceName, current.teluguVoiceName)
        : current.teluguVoiceName,
    teluguSpeed:
      patch.teluguSpeed !== undefined
        ? sanitizeSpeed(patch.teluguSpeed, current.teluguSpeed)
        : current.teluguSpeed,
    teluguPitch:
      canEditIdentity && patch.teluguPitch !== undefined
        ? sanitizePitch(patch.teluguPitch, current.teluguPitch)
        : current.teluguPitch,
    teluguBrowserVoiceName:
      canEditIdentity && typeof patch.teluguBrowserVoiceName === 'string'
        ? patch.teluguBrowserVoiceName
        : current.teluguBrowserVoiceName,
    updatedAt: new Date().toISOString(),
  };

  inMemorySettings = next;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(PERMANENT_VOICE_LOCK_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(VOICE_LOCK_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  }
  return next;
}

export function subscribeVoiceLockChanges(
  listener: (settings: PermanentVoiceLockSettings) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => listener(getLockedVoiceSettings());
  window.addEventListener(VOICE_LOCK_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(VOICE_LOCK_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function getActiveTeluguTeacher(
  settings?: PermanentVoiceLockSettings
): TeluguTeacherPersona {
  const s = settings ?? getLockedVoiceSettings();
  return (
    TELUGU_TEACHER_PERSONAS.find((p) => p.id === s.teluguTeacherId) ||
    TELUGU_TEACHER_PERSONAS[0]
  );
}

/**
 * Resolves the exact permanently locked voice profile for a given utterance.
 * - Telugu text (or when activeTeacherTrack === 'telugu') uses the dedicated Telugu AI Teacher voice.
 * - English text uses the permanently locked English AI voice without altering pitch/accent/tone.
 */
export function resolveLockedVoiceForSpeech(params: {
  text: string;
  languageHint?: string;
  forceTrack?: 'english' | 'telugu';
  overrideSpeed?: LockedVoiceSpeed;
}): {
  track: 'english' | 'telugu';
  voiceName: LockedTtsVoiceName;
  speed: LockedVoiceSpeed;
  pitch: number;
  browserVoiceName: string;
  languageMode: 'en' | 'te' | 'tenglish';
  teacherLabel: string;
  lockedStylePrompt?: string;
} {
  const s = getLockedVoiceSettings();
  const hasTelugu = /[\u0C00-\u0C7F]/.test(params.text);
  const hasLatin = /[a-zA-Z]{2,}/.test(params.text);

  const isTeluguUtterance =
    params.forceTrack === 'telugu' ||
    (params.forceTrack !== 'english' &&
      (s.activeTeacherTrack === 'telugu' ||
        (s.activeTeacherTrack === 'auto' &&
          (hasTelugu || params.languageHint === 'te' || params.languageHint === 'tenglish'))));

  if (isTeluguUtterance) {
    const teTeacher = getActiveTeluguTeacher(s);
    return {
      track: 'telugu',
      voiceName: s.teluguVoiceName,
      speed: params.overrideSpeed || s.teluguSpeed,
      pitch: s.teluguPitch,
      browserVoiceName: s.teluguBrowserVoiceName,
      languageMode: hasTelugu && hasLatin ? 'tenglish' : 'te',
      teacherLabel: `${teTeacher.name} (${teTeacher.teluguName})`,
      lockedStylePrompt: teTeacher.stylePrompt,
    };
  }

  return {
    track: 'english',
    voiceName: s.englishVoiceName,
    speed: params.overrideSpeed || s.englishSpeed,
    pitch: s.englishPitch,
    browserVoiceName: s.englishBrowserVoiceName,
    languageMode: 'en',
    teacherLabel: 'English AI Teacher',
  };
}

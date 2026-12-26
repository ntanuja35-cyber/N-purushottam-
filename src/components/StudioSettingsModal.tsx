import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Moon,
  Palette,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  Unlock,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  getLockedVoiceSettings,
  LOCKED_VOICE_OPTIONS,
  LockedTtsVoiceName,
  PermanentVoiceLockSettings,
  subscribeVoiceLockChanges,
  TELUGU_TEACHER_PERSONAS,
  TeluguTeacherPersonaId,
  updateLockedVoiceSettings,
} from '../services/voiceLockService';
import { speakClearVoice } from '../services/naturalVoiceService';
import {
  BrowserMicState,
  getMicPreference,
  MicPreference,
  queryBrowserMicState,
  requestBrowserMicrophoneStream,
  setMicPreference,
  stopMediaStream,
} from '../utils/microphoneAccess';
import {
  GRADE_OPTIONS,
  resizeProfileImageFile,
  STUDIO_THEME_PRESETS,
  StudioProfileSettings,
  TEACHER_COMPANIONS,
} from '../data/studioProfiles';
import { LanguageCode } from '../i18n/types';
import { SUPPORTED_LANGUAGES } from '../i18n/languages';
import { TeacherAvatarPortrait } from './TeacherAvatarPortrait';

interface StudioSettingsModalProps {
  open: boolean;
  isSetupMode?: boolean;
  profile: StudioProfileSettings;
  language: LanguageCode;
  isDark: boolean;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleDark: (next: boolean) => void;
  onSaveProfile: (next: StudioProfileSettings) => void;
  onClose: () => void;
  isAdminUnlocked?: boolean;
  onAdminUnlocked?: (token: string) => void;
  onOpenAdminDashboard?: () => void;
  onAdminLock?: () => void;
}

export function StudioSettingsModal({
  open,
  isSetupMode = false,
  profile,
  language,
  isDark,
  onChangeLanguage,
  onToggleDark,
  onSaveProfile,
  onClose,
  isAdminUnlocked = false,
  onAdminUnlocked,
  onOpenAdminDashboard,
  onAdminLock,
}: StudioSettingsModalProps) {
  const [draft, setDraft] = useState<StudioProfileSettings>(profile);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [micPref, setMicPrefState] = useState<MicPreference>(() => getMicPreference());
  const [voiceLock, setVoiceLock] = useState<PermanentVoiceLockSettings>(() =>
    getLockedVoiceSettings()
  );

  useEffect(() => {
    return subscribeVoiceLockChanges(setVoiceLock);
  }, []);
  const [browserMicState, setBrowserMicState] = useState<BrowserMicState>('prompt');
  const [micTestActive, setMicTestActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micStatusMsg, setMicStatusMsg] = useState<string | null>(null);
  const testStreamRef = useRef<MediaStream | null>(null);
  const testCtxRef = useRef<AudioContext | null>(null);
  const testRafRef = useRef<number>(0);

  // Admin Dashboard server-side password gate state
  const [adminSource, setAdminSource] = useState<'loading' | 'env' | 'claimed' | 'unset'>('loading');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [adminSubmitting, setAdminSubmitting] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const adminConfirmRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open || isSetupMode) return;
    let active = true;
    setAdminError(null);
    setAdminPassword('');
    setAdminConfirmPassword('');
    setShowAdminPassword(false);
    setAdminSource('loading');
    fetch('/api/admin/status')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('status failed'))))
      .then((data: { source?: string }) => {
        if (!active) return;
        if (data.source === 'env' || data.source === 'claimed' || data.source === 'unset') {
          setAdminSource(data.source);
        } else {
          setAdminSource('unset');
        }
      })
      .catch(() => {
        if (active) setAdminSource('unset');
      });
    return () => {
      active = false;
    };
  }, [open, isSetupMode]);

  const handleAdminUnlockSubmit = async () => {
    setAdminError(null);
    if (!adminPassword.trim()) {
      setAdminError('Please enter the admin password.');
      return;
    }
    if (adminSource === 'unset') {
      if (adminPassword.length < 6) {
        setAdminError('Password must be at least 6 characters.');
        return;
      }
      if (adminPassword !== adminConfirmPassword) {
        setAdminError('Passwords do not match.');
        return;
      }
    }
    setAdminSubmitting(true);
    try {
      const endpoint = adminSource === 'unset' ? '/api/admin/setup' : '/api/admin/unlock';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        unlocked?: boolean;
        token?: string;
        error?: string;
        needsSetup?: boolean;
      };
      if (!resp.ok || !data.unlocked || !data.token) {
        if (data.needsSetup) setAdminSource('unset');
        setAdminError(data.error || 'Incorrect admin password.');
        return;
      }
      setAdminPassword('');
      setAdminConfirmPassword('');
      setAdminSource(adminSource === 'env' ? 'env' : 'claimed');
      onAdminUnlocked?.(data.token);
      onOpenAdminDashboard?.();
    } catch {
      setAdminError('Unable to reach server. Please try again.');
    } finally {
      setAdminSubmitting(false);
    }
  };

  const stopMicTest = () => {
    if (testRafRef.current) {
      cancelAnimationFrame(testRafRef.current);
      testRafRef.current = 0;
    }
    if (testCtxRef.current) {
      testCtxRef.current.close().catch(() => {});
      testCtxRef.current = null;
    }
    stopMediaStream(testStreamRef.current);
    testStreamRef.current = null;
    setMicTestActive(false);
    setMicLevel(0);
  };

  useEffect(() => {
    if (open) {
      setDraft(profile);
      setPhotoError(null);
      setMicPrefState(getMicPreference());
      setMicStatusMsg(null);
      queryBrowserMicState().then(setBrowserMicState);
    } else {
      stopMicTest();
    }
    return () => {
      stopMicTest();
    };
  }, [open, profile]);

  const handleToggleMicAccess = async () => {
    setMicStatusMsg(null);
    if (micPref === 'allowed') {
      stopMicTest();
      setMicPreference('denied');
      setMicPrefState('denied');
      setMicStatusMsg('Microphone access turned off inside the app.');
      return;
    }
    const res = await requestBrowserMicrophoneStream();
    if (!res.ok || !res.stream) {
      setMicPrefState(res.denied ? 'denied' : getMicPreference());
      setBrowserMicState(res.denied ? 'denied' : await queryBrowserMicState());
      setMicStatusMsg(res.error || 'Could not enable microphone.');
      return;
    }
    stopMediaStream(res.stream);
    setMicPrefState('allowed');
    setBrowserMicState('granted');
    setMicStatusMsg('Microphone access enabled. You can talk across the app.');
  };

  const handleToggleMicTest = async () => {
    setMicStatusMsg(null);
    if (micTestActive) {
      stopMicTest();
      return;
    }
    const res = await requestBrowserMicrophoneStream();
    if (!res.ok || !res.stream) {
      setMicPrefState(res.denied ? 'denied' : getMicPreference());
      setBrowserMicState(res.denied ? 'denied' : await queryBrowserMicState());
      setMicStatusMsg(res.error || 'Could not start microphone test.');
      return;
    }
    setMicPrefState('allowed');
    setBrowserMicState('granted');
    testStreamRef.current = res.stream;
    setMicTestActive(true);
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(res.stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        testCtxRef.current = ctx;
        const data = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 140) * 100)));
          testRafRef.current = requestAnimationFrame(loop);
        };
        testRafRef.current = requestAnimationFrame(loop);
      }
    } catch {
      // ignore visualizer errors
    }
  };

  if (!open) return null;

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file.');
      return;
    }
    setPhotoError(null);
    try {
      const resized = await resizeProfileImageFile(file, 192);
      setDraft((prev) => ({ ...prev, photoDataUrl: resized }));
    } catch {
      setPhotoError('Could not process that image.');
    }
  };

  const handleSave = () => {
    onSaveProfile({ ...draft, setupCompleted: true });
    onClose();
  };

  const initials = (draft.name.trim() || 'ST').slice(0, 2).toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isSetupMode ? 'Set Up Your StudyFlow Profile' : 'Studio Settings'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Clean Header — zero tab bubbles under title */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-display font-semibold text-slate-900 dark:text-white tracking-tight">
              {isSetupMode ? 'Set Up Your StudyFlow Profile' : 'Settings & Your Profile'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Personalize language, grade level, profile, theme colors, voice, and AI guide.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Single-screen, clearly spaced body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          {/* Section 1: Your Profile with generous spacing between fields */}
          <section className="space-y-5">
            <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
              <User className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Your Profile
              </h3>
            </div>

            {/* Optional Profile Picture Upload */}
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  handlePhotoUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              {draft.photoDataUrl ? (
                <img
                  src={draft.photoDataUrl}
                  alt="Profile preview"
                  className="w-16 h-16 rounded-full object-cover border-2 border-indigo-500 shadow-sm shrink-0"
                />
              ) : (
                <div
                  style={{ backgroundColor: draft.themeColorHex || '#4338ca' }}
                  className="w-16 h-16 rounded-full text-white text-lg font-semibold flex items-center justify-center shadow-sm shrink-0"
                >
                  {initials}
                </div>
              )}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Profile Picture (Optional)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{draft.photoDataUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>
                  {draft.photoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, photoDataUrl: '' }))}
                      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                {photoError && <p className="text-[11px] text-rose-600">{photoError}</p>}
              </div>
            </div>

            {/* Spaced Name, Age, Grade, Gmail inputs (no example placeholders) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div className="space-y-2">
                <label
                  htmlFor="studio-profile-name"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Name
                </label>
                <input
                  id="studio-profile-name"
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Your name"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="studio-profile-age"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Age
                </label>
                <input
                  id="studio-profile-age"
                  type="number"
                  min={5}
                  max={99}
                  value={draft.age}
                  onChange={(e) => setDraft((prev) => ({ ...prev, age: e.target.value }))}
                  placeholder="Age"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="studio-profile-grade"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Grade / Class
                </label>
                <select
                  id="studio-profile-grade"
                  value={draft.grade}
                  onChange={(e) => setDraft((prev) => ({ ...prev, grade: e.target.value }))}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Explanations automatically match your selected grade level.
                </p>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="studio-profile-gmail"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Gmail
                </label>
                <input
                  id="studio-profile-gmail"
                  type="email"
                  value={draft.gmail}
                  onChange={(e) => setDraft((prev) => ({ ...prev, gmail: e.target.value }))}
                  placeholder="Gmail address"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Language & Voice */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
              <Globe className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Language &amp; Voice
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label
                  htmlFor="studio-lang-select"
                  className="block text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  Explanation Language
                </label>
                <select
                  id="studio-lang-select"
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/35"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName === lang.englishName
                        ? lang.nativeName
                        : `${lang.nativeName} · ${lang.englishName}`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Voice Speed</span>
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[0.8, 1.0, 1.2, 1.4].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, voiceRate: r }))}
                      className={`h-10 rounded-xl border text-xs font-mono-tabular font-semibold transition-colors ${
                        draft.voiceRate === r
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Permanent Voice Lock & Separate English / Telugu Teachers */}
            <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-800/60 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {voiceLock.voiceLocked ? (
                    <Lock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Unlock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      Permanent Voice Lock &amp; Separate Teachers
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">
                      {voiceLock.voiceLocked
                        ? 'Your selected voices are permanently locked across all pages, restarts & sessions.'
                        : 'Unlocked — pick a voice below, then lock it again to protect it.'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setVoiceLock(
                      updateLockedVoiceSettings({ voiceLocked: !voiceLock.voiceLocked })
                    )
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    voiceLock.voiceLocked
                      ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                      : 'bg-amber-500 text-slate-950 border-amber-500 hover:bg-amber-400'
                  }`}
                >
                  {voiceLock.voiceLocked ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Locked</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Lock Voice</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Locked English AI Teacher */}
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      English AI Teacher
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void speakClearVoice(
                          'Hello! I am your permanently locked StudyFlow English AI teacher.',
                          { forceTrack: 'english' }
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>Test</span>
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Keeps your existing default AI voice unchanged.
                  </p>
                  <select
                    disabled={voiceLock.voiceLocked}
                    value={voiceLock.englishVoiceName}
                    onChange={(e) =>
                      setVoiceLock(
                        updateLockedVoiceSettings(
                          { englishVoiceName: e.target.value as LockedTtsVoiceName },
                          { userExplicitChange: true }
                        )
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {LOCKED_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dedicated Separate Telugu AI Teacher */}
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800/70 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-teal-700 dark:text-teal-300">
                      తెలుగు టీచర్ · Dedicated
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void speakClearVoice(
                          'నమస్కారం! నేను మీ ప్రత్యేక స్టడీఫ్లో తెలుగు ఏఐ టీచర్‌ను.',
                          { forceTrack: 'telugu', language: 'te' }
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[10px] font-semibold text-teal-700 dark:text-teal-300 hover:bg-teal-100"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>వినండి</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TELUGU_TEACHER_PERSONAS.map((tp) => (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() =>
                          setVoiceLock(
                            updateLockedVoiceSettings(
                              {
                                teluguTeacherId: tp.id as TeluguTeacherPersonaId,
                                ...(voiceLock.voiceLocked ? {} : { teluguVoiceName: tp.defaultVoice }),
                              },
                              { userExplicitChange: !voiceLock.voiceLocked }
                            )
                          )
                        }
                        className={`px-2 py-1 rounded-lg text-[10px] font-semibold border text-left truncate transition-colors ${
                          voiceLock.teluguTeacherId === tp.id
                            ? 'bg-teal-600 text-white border-teal-600'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {tp.teluguName}
                      </button>
                    ))}
                  </div>
                  <select
                    disabled={voiceLock.voiceLocked}
                    value={voiceLock.teluguVoiceName}
                    onChange={(e) =>
                      setVoiceLock(
                        updateLockedVoiceSettings(
                          { teluguVoiceName: e.target.value as LockedTtsVoiceName },
                          { userExplicitChange: true }
                        )
                      )
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {LOCKED_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Appearance & App Theme Color */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
              <Palette className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Appearance &amp; Theme Color
              </h3>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                <button
                  type="button"
                  onClick={() => onToggleDark(false)}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg text-xs font-semibold transition-colors ${
                    !isDark
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light Theme</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleDark(true)}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg text-xs font-semibold transition-colors ${
                    isDark
                      ? 'bg-slate-800 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark Theme</span>
                </button>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Custom Color</span>
                <input
                  type="color"
                  value={draft.themeColorHex || '#4338ca'}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, themeColorHex: e.target.value }))
                  }
                  className="w-9 h-9 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {STUDIO_THEME_PRESETS.map((preset) => {
                const active = draft.themeColorHex.toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, themeColorHex: preset.hex }))
                    }
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span
                      style={{ backgroundColor: preset.hex }}
                      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-white"
                    >
                      {active && <Check className="w-3 h-3" />}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 4: Opt-In AI Science Teacher Companion (4 Characters: 2 Boys, 2 Girls) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    AI Science Teacher Character (Optional)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Hidden by default. Turn on to show your chosen guide with live voice on screen.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.aiCompanionEnabled}
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    aiCompanionEnabled: !prev.aiCompanionEnabled,
                  }))
                }
                className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  draft.aiCompanionEnabled
                    ? 'bg-indigo-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    draft.aiCompanionEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TEACHER_COMPANIONS.map((c) => {
                const selected = draft.selectedCompanionId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        selectedCompanionId: c.id,
                        aiCompanionEnabled: true,
                      }))
                    }
                    className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                      selected
                        ? 'border-indigo-600 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <TeacherAvatarPortrait companion={c} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          {c.name}
                        </span>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 capitalize">
                          {c.gender}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 truncate">
                        {c.role}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {c.specialty}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Section 5: Microphone Access for Live AI */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                {micPref === 'allowed' ? (
                  <Mic className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <MicOff className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                )}
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Microphone Access
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Used only when you open Live AI or tap a microphone button. Never active in the background.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={micPref === 'allowed'}
                onClick={handleToggleMicAccess}
                className={`w-12 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                  micPref === 'allowed'
                    ? 'bg-emerald-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    micPref === 'allowed' ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-700 dark:text-slate-200">
                  Status:{' '}
                  <strong className="font-semibold">
                    {browserMicState === 'unsupported'
                      ? 'Not supported'
                      : micPref === 'allowed' && browserMicState === 'granted'
                      ? 'Allowed'
                      : browserMicState === 'denied'
                      ? 'Blocked in browser'
                      : micPref === 'denied'
                      ? 'Off'
                      : 'Ask before use'}
                  </strong>
                </span>

                <button
                  type="button"
                  onClick={handleToggleMicTest}
                  className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-xs font-medium border transition-colors ${
                    micTestActive
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {micTestActive ? (
                    <>
                      <MicOff className="w-3.5 h-3.5" />
                      <span>Stop Test</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>Test Microphone</span>
                    </>
                  )}
                </button>
              </div>

              {micTestActive && (
                <div className="space-y-1">
                  <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-75"
                      style={{ width: `${Math.max(4, micLevel)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Microphone active — speak to check the volume bar.
                  </p>
                </div>
              )}

              {micStatusMsg && (
                <p className="text-[11px] text-slate-600 dark:text-slate-300">{micStatusMsg}</p>
              )}
            </div>
          </section>

          {/* Section: Protected Admin Dashboard Access (Hidden from Sidebar) */}
          {!isSetupMode && (
            <section className="space-y-3 pt-2">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800/80 pb-2.5">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Admin Dashboard Access
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                    isAdminUnlocked
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isAdminUnlocked ? (
                    <>
                      <Unlock className="w-3 h-3" />
                      <span>Unlocked</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" />
                      <span>Password Protected</span>
                    </>
                  )}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4 space-y-3">
                {isAdminUnlocked ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Admin access is unlocked for this active session.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenAdminDashboard?.()}
                        className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Open Admin Dashboard</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdminLock?.()}
                        className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 text-xs font-semibold transition-colors"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Lock</span>
                      </button>
                    </div>
                  </div>
                ) : adminSource === 'loading' ? (
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking admin lock status...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {adminSource === 'unset'
                        ? 'First-time setup: create and confirm your admin password below to protect and open the Admin Dashboard. It is saved securely on the server.'
                        : 'The Admin Dashboard is hidden from the sidebar. Enter the admin password to unlock and open it.'}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="relative">
                        <input
                          type={showAdminPassword ? 'text' : 'password'}
                          value={adminPassword}
                          onChange={(e) => {
                            setAdminPassword(e.target.value);
                            if (adminError) setAdminError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              if (adminSource === 'unset' && !adminConfirmPassword) {
                                adminConfirmRef.current?.focus();
                                return;
                              }
                              void handleAdminUnlockSubmit();
                            }
                          }}
                          autoComplete={adminSource === 'unset' ? 'new-password' : 'current-password'}
                          placeholder={
                            adminSource === 'unset'
                              ? 'Create admin password'
                              : 'Enter admin password'
                          }
                          aria-label="Admin password"
                          className="w-full h-10 pl-3.5 pr-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPassword((v) => !v)}
                          aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        >
                          {showAdminPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {adminSource === 'unset' ? (
                        <input
                          ref={adminConfirmRef}
                          type={showAdminPassword ? 'text' : 'password'}
                          value={adminConfirmPassword}
                          onChange={(e) => {
                            setAdminConfirmPassword(e.target.value);
                            if (adminError) setAdminError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              void handleAdminUnlockSubmit();
                            }
                          }}
                          autoComplete="new-password"
                          placeholder="Confirm admin password"
                          aria-label="Confirm admin password"
                          className="w-full h-10 px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        />
                      ) : (
                        <button
                          type="button"
                          disabled={adminSubmitting}
                          onClick={() => void handleAdminUnlockSubmit()}
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                        >
                          {adminSubmitting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                          <span>Unlock Admin Dashboard</span>
                        </button>
                      )}
                    </div>

                    {adminSource === 'unset' && (
                      <button
                        type="button"
                        disabled={adminSubmitting}
                        onClick={() => void handleAdminUnlockSubmit()}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold transition-colors"
                      >
                        {adminSubmitting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        )}
                        <span>Set Password &amp; Open Admin Dashboard</span>
                      </button>
                    )}

                    {adminError && (
                      <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        {adminError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-10 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            style={{ backgroundColor: draft.themeColorHex || '#4338ca' }}
            className="px-5 h-10 rounded-xl text-white text-xs font-semibold hover:opacity-95 shadow-xs transition-opacity"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}

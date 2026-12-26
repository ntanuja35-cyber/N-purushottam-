import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCurrentDate,
  getCurrentDateISO,
  getCurrentTime,
  getUserTimezone,
} from '../services/timeService';
import {
  AlarmClock,
  Award,
  BarChart3,
  Bell,
  BellRing,
  BookCheck,
  BookHeart,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Flame,
  Headphones,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFirebase } from '../contexts/FirebaseContext';
import { AP_CURRICULUM_TIERS, CURRICULUM_ORDER } from '../data/apSyllabus';
import { getSocialScheduleStrings } from '../i18n/socialScheduleLocales';
import { SYLLABUS_TRANSLATIONS } from '../i18n/syllabusLocales';
import { LanguageCode } from '../i18n/types';
import { CurriculumTierId, FocusMode, LevelCompletionRecord, StudySessionLog } from '../types/study';
import { playFocusChime } from '../utils/sound';

interface StudyScheduleViewProps {
  language: LanguageCode;
  sessions: StudySessionLog[];
  weeklyGoalHours: number;
  levelProgress: Record<string, LevelCompletionRecord>;
  subjects: string[];
  focusMode: FocusMode;
  secondsLeft: number;
  isRunning: boolean;
  focusSubject: string;
  focusDurations: Record<FocusMode, number>;
  onSelectFocusMode: (mode: FocusMode) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onAdjustDuration: (mode: FocusMode, minutes: number) => void;
  onChangeFocusSubject: (subj: string) => void;
  onTriggerTestAlarm: () => void;
}

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudyScheduleView({
  language,
  sessions,
  weeklyGoalHours,
  levelProgress,
  subjects,
  focusMode,
  secondsLeft,
  isRunning,
  focusSubject,
  focusDurations,
  onSelectFocusMode,
  onToggleTimer,
  onResetTimer,
  onAdjustDuration,
  onChangeFocusSubject,
  onTriggerTestAlarm,
}: StudyScheduleViewProps) {
  const s = getSocialScheduleStrings(language);
  const sylT = SYLLABUS_TRANSLATIONS[language] || SYLLABUS_TRANSLATIONS.en;

  const {
    user,
    publicProfile,
    localPoints,
    alarms,
    addAlarm,
    toggleAlarm,
    deleteAlarm,
    homework,
    addHomework,
    toggleHomework,
    deleteHomework,
    timetable,
    addTimetableSlot,
    toggleTimetableSlot,
    deleteTimetableSlot,
    certificates,
    diaryEntries,
    addDiaryEntry,
    deleteDiaryEntry,
    examResults,
    activeStreakDays,
    activeLevel,
    activeXp,
    claimDailyStreak,
  } = useFirebase();

  const [subTab, setSubTab] = useState<
    'alarms' | 'timetable' | 'homework' | 'diary' | 'focus-music' | 'progress'
  >('alarms');
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Alarm form state
  const [alarmTitle, setAlarmTitle] = useState('');
  const [alarmSubject, setAlarmSubject] = useState(subjects[0] || 'Mathematics');
  const [alarmTime, setAlarmTime] = useState('07:00');
  const [alarmType, setAlarmType] = useState<'alarm' | 'reminder' | 'focus'>('alarm');
  const [alarmDays, setAlarmDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const [alarmSound, setAlarmSound] = useState(true);

  // Timetable form & AI generator state
  const [slotDay, setSlotDay] = useState('Daily');
  const [slotStart, setSlotStart] = useState('16:00');
  const [slotEnd, setSlotEnd] = useState('17:00');
  const [slotSubject, setSlotSubject] = useState(subjects[0] || 'Mathematics');
  const [slotTopic, setSlotTopic] = useState('');
  const [slotAlarm, setSlotAlarm] = useState(true);
  const [aiTtTier, setAiTtTier] = useState<CurriculumTierId>('class-10');
  const [aiTtGoal, setAiTtGoal] = useState('Board Exams & Conceptual Mastery');
  const [aiTtWeak, setAiTtWeak] = useState('Algebra, Organic Chemistry');
  const [aiTtHours, setAiTtHours] = useState(3);
  const [aiTtLoading, setAiTtLoading] = useState(false);
  const [aiTtError, setAiTtError] = useState<string | null>(null);
  const [aiTtPreview, setAiTtPreview] = useState<
    Array<{ dayOfWeek: string; startTime: string; endTime: string; subject: string; topic: string }>
  >([]);
  const [breakReminderMins, setBreakReminderMins] = useState<number>(45);
  const [breakReminderOn, setBreakReminderOn] = useState<boolean>(false);

  // Homework form state
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubject, setHwSubject] = useState(subjects[0] || 'Science');
  const [hwDue, setHwDue] = useState(() => getCurrentDateISO());
  const [hwPriority, setHwPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [hwNotes, setHwNotes] = useState('');
  const [hwFilter, setHwFilter] = useState<'all' | 'pending' | 'completed'>('all');

  // Personal Digital Diary state
  const [diaryTitle, setDiaryTitle] = useState('');
  const [diaryMood, setDiaryMood] = useState<'focused' | 'happy' | 'tired' | 'motivated' | 'stressed'>('focused');
  const [diaryDate, setDiaryDate] = useState(() => getCurrentDateISO());
  const [diaryContent, setDiaryContent] = useState('');
  const [selectedCalDate, setSelectedCalDate] = useState<string>('');

  // Focus Music Player (Web Audio API soundscapes) & Zen Mode
  const [soundscape, setSoundscape] = useState<'rain' | 'brown' | 'alpha' | 'space' | 'chime'>('alpha');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.35);
  const [zenMode, setZenMode] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // Offline Learning Pack status
  const [offlineSavedLabel, setOfflineSavedLabel] = useState<string>(() => {
    try {
      const raw = localStorage.getItem('studyflow_offline_pack_meta_v1');
      return raw || '';
    } catch {
      return '';
    }
  });

  const pointsTotal = user ? publicProfile?.points ?? localPoints : localPoints;

  // Break reminder background interval
  useEffect(() => {
    if (!breakReminderOn) return;
    const ms = Math.max(10, breakReminderMins) * 60 * 1000;
    const id = window.setInterval(() => {
      playFocusChime();
    }, ms);
    return () => window.clearInterval(id);
  }, [breakReminderOn, breakReminderMins]);

  // Web Audio soundscape generator & cleanup
  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(musicVolume * 0.4, audioCtxRef.current.currentTime, 0.08);
    }
  }, [musicVolume]);

  useEffect(() => {
    const stopAudio = () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        gainNodeRef.current = null;
      }
    };
    if (!musicPlaying) {
      stopAudio();
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    const masterGain = ctx.createGain();
    masterGain.gain.value = musicVolume * 0.4;
    masterGain.connect(ctx.destination);
    gainNodeRef.current = masterGain;

    if (soundscape === 'rain' || soundscape === 'brown') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (soundscape === 'brown') {
          lastOut = (lastOut + 0.02 * white) / 1.02;
          data[i] = lastOut * 2.5;
        } else {
          data[i] = white * 0.55;
        }
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = soundscape === 'rain' ? 1400 : 320;
      noise.connect(filter);
      filter.connect(masterGain);
      noise.start();
    } else {
      const freqs =
        soundscape === 'alpha'
          ? [200, 210]
          : soundscape === 'space'
          ? [110, 165, 220]
          : [256, 384, 512];
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = soundscape === 'chime' ? 'triangle' : 'sine';
        osc.frequency.value = f;
        const subGain = ctx.createGain();
        subGain.gain.value = soundscape === 'chime' ? 0.14 : 0.22;
        osc.connect(subGain);
        subGain.connect(masterGain);
        osc.start();
      });
    }

    return () => {
      stopAudio();
    };
  }, [musicPlaying, soundscape]);

  const requestDesktopAlerts = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifStatus(result);
    } catch {
      setNotifStatus('denied');
    }
  };

  const handleToggleDay = (day: string) => {
    setAlarmDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const handleCreateAlarm = async (e: FormEvent) => {
    e.preventDefault();
    if (!alarmTitle.trim()) return;
    await addAlarm({
      title: alarmTitle.trim(),
      subject: alarmSubject.trim() || 'General Study',
      timeHHMM: alarmTime,
      days: alarmDays,
      enabled: true,
      alarmType,
      soundEnabled: alarmSound,
    });
    setAlarmTitle('');
  };

  const handleCreateSlot = async (e: FormEvent) => {
    e.preventDefault();
    if (!slotTopic.trim()) return;
    await addTimetableSlot({
      dayOfWeek: slotDay,
      startTime: slotStart,
      endTime: slotEnd,
      subject: slotSubject.trim() || 'Study',
      topic: slotTopic.trim(),
      alarmEnabled: slotAlarm,
      completedToday: false,
    });
    setSlotTopic('');
  };

  const handleCreateHomework = async (e: FormEvent) => {
    e.preventDefault();
    if (!hwTitle.trim()) return;
    await addHomework({
      title: hwTitle.trim(),
      subject: hwSubject.trim() || 'General',
      dueDate: hwDue,
      priority: hwPriority,
      completed: false,
      notes: hwNotes.trim(),
    });
    setHwTitle('');
    setHwNotes('');
  };

  const sortedTimetable = useMemo(
    () => [...timetable].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [timetable]
  );

  const filteredHomework = useMemo(() => {
    if (hwFilter === 'pending') return homework.filter((h) => !h.completed);
    if (hwFilter === 'completed') return homework.filter((h) => h.completed);
    return homework;
  }, [homework, hwFilter]);

  const progressStats = useMemo(() => {
    const totalMinutes = sessions.reduce((acc, sItem) => acc + sItem.minutes, 0);
    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
    const goalPct = Math.min(100, Math.round((totalHours / Math.max(1, weeklyGoalHours)) * 100));

    const hwDone = homework.filter((h) => h.completed).length;
    const hwPct = homework.length ? Math.round((hwDone / homework.length) * 100) : 0;

    const ttDone = timetable.filter((tItem) => tItem.completedToday).length;
    const ttPct = timetable.length ? Math.round((ttDone / timetable.length) * 100) : 0;

    const uniqueLevelsDone = new Set(
      Object.values(levelProgress)
        .filter((rec) => rec.attempts > 0)
        .map((rec) => `${rec.tierId}:${rec.level}`)
    ).size;

    const bySubject = new Map<string, number>();
    sessions.forEach((sess) => {
      bySubject.set(sess.subject, (bySubject.get(sess.subject) || 0) + sess.minutes);
    });

    return {
      totalHours,
      goalPct,
      hwDone,
      hwTotal: homework.length,
      hwPct,
      ttDone,
      ttTotal: timetable.length,
      ttPct,
      uniqueLevelsDone,
      subjectMinutes: Array.from(bySubject.entries()).sort((a, b) => b[1] - a[1]),
    };
  }, [sessions, weeklyGoalHours, homework, timetable, levelProgress]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation + Privacy Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-4">
        <div
          role="tablist"
          aria-label="Study Schedule Sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {(
            [
              { id: 'alarms', label: s.alarmsTab, Icon: AlarmClock },
              { id: 'timetable', label: s.timetableTab, Icon: CalendarClock },
              { id: 'homework', label: s.homeworkTab, Icon: ClipboardList },
              { id: 'diary', label: 'Diary & Calendar', Icon: BookHeart },
              { id: 'focus-music', label: 'Focus Music & Zen', Icon: Headphones },
              { id: 'progress', label: s.progressTab, Icon: BarChart3 },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-blue-700 dark:text-sky-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            {user
              ? `Private to ${user.email || user.displayName || 'Your Account'}`
              : 'Private User-Only Mode (Saved on this device)'}
          </span>
        </div>
      </div>

      {/* 1. ALARMS, STUDY REMINDERS & FOCUS ALARM TIMER */}
      {subTab === 'alarms' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Focus Alarm Timer + Create Alarm Form */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {s.focusTimerQuickLabel}
                  </h2>
                </div>
                <span className="text-xs font-mono-tabular text-blue-700 dark:text-sky-400 font-semibold">
                  {focusDurations[focusMode]}m
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                <div>
                  <p className="text-3xl font-mono-tabular font-semibold text-slate-900 dark:text-white">
                    {formatClock(secondsLeft)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {focusSubject}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleTimer}
                    className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
                  >
                    {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isRunning ? 'Pause' : 'Start'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetTimer}
                    aria-label="Reset focus timer"
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={focusSubject}
                  onChange={(e) => onChangeFocusSubject(e.target.value)}
                  className="h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  {subjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  {[25, 45, 60].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        onSelectFocusMode('focus');
                        onAdjustDuration('focus', mins);
                      }}
                      className={`flex-1 h-9 text-xs font-mono-tabular font-medium rounded-lg border ${
                        focusMode === 'focus' && focusDurations.focus === mins
                          ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Add Study Alarm / Reminder Form */}
            <form
              onSubmit={handleCreateAlarm}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {s.addAlarmTitle}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Time</span>
                  <input
                    type="time"
                    required
                    value={alarmTime}
                    onChange={(e) => setAlarmTime(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Type</span>
                  <select
                    value={alarmType}
                    onChange={(e) =>
                      setAlarmType(e.target.value as 'alarm' | 'reminder' | 'focus')
                    }
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="alarm">Study Alarm</option>
                    <option value="reminder">Study Reminder</option>
                    <option value="focus">Focus Bell</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Alarm Label
                </span>
                <input
                  type="text"
                  required
                  value={alarmTitle}
                  onChange={(e) => setAlarmTitle(e.target.value)}
                  placeholder="e.g., Morning Physics Revision"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Subject
                </span>
                <input
                  type="text"
                  value={alarmSubject}
                  onChange={(e) => setAlarmSubject(e.target.value)}
                  placeholder="Mathematics / Science / Telugu"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>

              <div>
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                  Repeat Days
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const active = alarmDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleToggleDay(day)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                          active
                            ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alarmSound}
                  onChange={(e) => setAlarmSound(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700"
                />
                <span>Play audio chime when alarm triggers</span>
              </label>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Save Study Alarm</span>
              </button>
            </form>
          </div>

          {/* Scheduled Alarms & Reminders List */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <BellRing className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                  <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                    Your Active Study Alarms & Reminders ({alarms.length})
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playFocusChime();
                      onTriggerTestAlarm();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-blue-700 dark:text-sky-400" />
                    <span>{s.testChime}</span>
                  </button>
                  {notifStatus !== 'granted' && notifStatus !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={requestDesktopAlerts}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>{s.enableNotifications}</span>
                    </button>
                  )}
                </div>
              </div>

              {alarms.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                  No study alarms scheduled yet. Add one on the left!
                </p>
              ) : (
                <div className="space-y-3">
                  {alarms.map((alarm) => (
                    <div
                      key={alarm.id}
                      className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 transition-colors ${
                        alarm.enabled
                          ? 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800 opacity-65'
                      }`}
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="px-3 py-2 rounded-xl bg-blue-700/10 dark:bg-sky-500/15 text-blue-700 dark:text-sky-300 font-mono-tabular text-lg font-semibold shrink-0">
                          {alarm.timeHHMM}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {alarm.title}
                            </h3>
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200 capitalize">
                              {alarm.alarmType}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {alarm.subject} · {alarm.days.join(', ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleAlarm(alarm.id)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                            alarm.enabled
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {alarm.enabled ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAlarm(alarm.id)}
                          aria-label={`Delete ${alarm.title}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. DAILY TIME TABLE + AI SMART TIMETABLE GENERATOR */}
      {subTab === 'timetable' && (
        <div className="space-y-6">
          {/* Smart AI Timetable Generator */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Smart AI Timetable Generator
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={breakReminderOn}
                    onChange={(e) => setBreakReminderOn(e.target.checked)}
                    className="rounded border-slate-300 text-blue-700"
                  />
                  <span>Break chime every</span>
                </label>
                <select
                  value={breakReminderMins}
                  onChange={(e) => setBreakReminderMins(Number(e.target.value))}
                  aria-label="Break reminder interval"
                  className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                >
                  <option value={25}>25m</option>
                  <option value={45}>45m</option>
                  <option value={60}>60m</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Course / Class</span>
                <select
                  value={aiTtTier}
                  onChange={(e) => setAiTtTier(e.target.value as CurriculumTierId)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {CURRICULUM_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {sylT.tierNames[id] || AP_CURRICULUM_TIERS[id].board}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Exam Goal</span>
                <input
                  type="text"
                  value={aiTtGoal}
                  onChange={(e) => setAiTtGoal(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Weak Subjects</span>
                <input
                  type="text"
                  value={aiTtWeak}
                  onChange={(e) => setAiTtWeak(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Daily Study Hours</span>
                <select
                  value={aiTtHours}
                  onChange={(e) => setAiTtHours(Number(e.target.value))}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {[2, 3, 4, 5, 6, 8].map((h) => (
                    <option key={h} value={h}>
                      {h} hours / day
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-end">
                <button
                  type="button"
                  disabled={aiTtLoading}
                  onClick={async () => {
                    setAiTtLoading(true);
                    setAiTtError(null);
                    try {
                      const resp = await fetch('/api/ai-timetable', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          tierLabel: sylT.tierNames[aiTtTier] || AP_CURRICULUM_TIERS[aiTtTier].board,
                          examGoal: aiTtGoal,
                          weakSubjects: aiTtWeak.split(',').map((v) => v.trim()).filter(Boolean),
                          dailyHours: aiTtHours,
                        }),
                      });
                      const data = await resp.json().catch(() => ({}));
                      if (!resp.ok || !Array.isArray(data?.slots)) {
                        throw new Error(data?.error || 'Could not generate AI timetable.');
                      }
                      setAiTtPreview(data.slots);
                    } catch (err) {
                      setAiTtError(err instanceof Error ? err.message : 'Failed to generate timetable.');
                    } finally {
                      setAiTtLoading(false);
                    }
                  }}
                  className="w-full h-9 px-3 rounded-lg bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {aiTtLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{aiTtLoading ? 'Building...' : 'Generate AI Schedule'}</span>
                </button>
              </div>
            </div>

            {aiTtError && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                {aiTtError}
              </p>
            )}

            {aiTtPreview.length > 0 && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    AI Proposed Study Blocks ({aiTtPreview.length})
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      for (const item of aiTtPreview) {
                        await addTimetableSlot({
                          dayOfWeek: item.dayOfWeek || 'Daily',
                          startTime: item.startTime || '17:00',
                          endTime: item.endTime || '18:00',
                          subject: item.subject || 'Study',
                          topic: item.topic || 'Focused Revision',
                          alarmEnabled: true,
                          completedToday: false,
                        });
                      }
                      setAiTtPreview([]);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Add All to My Timetable</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {aiTtPreview.map((slot, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <p className="font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                        {slot.startTime}–{slot.endTime} · {slot.dayOfWeek}
                      </p>
                      <p className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{slot.subject}</p>
                      <p className="text-slate-500 dark:text-slate-400 truncate">{slot.topic}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateSlot}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Add Time Table Block
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Start</span>
                <input
                  type="time"
                  required
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">End</span>
                <input
                  type="time"
                  required
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Day</span>
              <select
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value)}
                className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              >
                <option value="Daily">Daily (Mon–Sun)</option>
                <option value="Weekdays">Weekdays (Mon–Fri)</option>
                {WEEK_DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Subject
              </span>
              <input
                type="text"
                required
                value={slotSubject}
                onChange={(e) => setSlotSubject(e.target.value)}
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Study Topic / Textbook Chapter
              </span>
              <input
                type="text"
                required
                value={slotTopic}
                onChange={(e) => setSlotTopic(e.target.value)}
                placeholder="e.g., Chapter 3 · Optics & Ray Diagrams"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={slotAlarm}
                onChange={(e) => setSlotAlarm(e.target.checked)}
                className="rounded border-slate-300 text-blue-700"
              />
              <span>Ring alarm at start time</span>
            </label>

            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add to Daily Time Table</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                  {s.dailyTimetableTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Mark slots finished today to earn +20 leaderboard points and +45 study minutes.
                </p>
              </div>
              <span className="text-xs font-mono-tabular font-semibold px-3 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {progressStats.ttDone}/{progressStats.ttTotal} Done Today
              </span>
            </div>

            <div className="space-y-3">
              {sortedTimetable.map((slot) => (
                <div
                  key={slot.id}
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    slot.completedToday
                      ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60'
                      : 'bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTimetableSlot(slot.id, 'completedToday')}
                      aria-label={`Mark ${slot.subject} complete`}
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        slot.completedToday
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent hover:border-blue-500'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono-tabular font-semibold text-blue-700 dark:text-sky-400">
                          {slot.startTime} – {slot.endTime}
                        </span>
                        <span className="text-xs text-slate-400">·</span>
                        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {slot.dayOfWeek}
                        </span>
                      </div>
                      <h3
                        className={`text-sm font-semibold mt-0.5 ${
                          slot.completedToday
                            ? 'line-through text-slate-500 dark:text-slate-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {slot.subject}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{slot.topic}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleTimetableSlot(slot.id, 'alarmEnabled')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        slot.alarmEnabled
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                          : 'bg-white dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>{slot.alarmEnabled ? 'Alarm ON' : 'Muted'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTimetableSlot(slot.id)}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        </div>
      )}

      {/* 3. HOMEWORK TRACKER */}
      {subTab === 'homework' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateHomework}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Add Homework Task
            </h2>

            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Assignment Title
              </span>
              <input
                type="text"
                required
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                placeholder="e.g., Complete AP SCERT Class 10 Maths Ex 5.2"
                className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Subject
                </span>
                <input
                  type="text"
                  required
                  value={hwSubject}
                  onChange={(e) => setHwSubject(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>
              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Priority
                </span>
                <select
                  value={hwPriority}
                  onChange={(e) => setHwPriority(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>
            </div>

            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Due Date
              </span>
              <input
                type="date"
                required
                value={hwDue}
                onChange={(e) => setHwDue(e.target.value)}
                className="w-full h-9 px-2.5 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Notes (Optional)
              </span>
              <textarea
                rows={2}
                value={hwNotes}
                onChange={(e) => setHwNotes(e.target.value)}
                placeholder="Page numbers, reference book, or teacher instructions"
                className="w-full p-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </label>

            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Save Homework</span>
            </button>
          </form>

          <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-50">
                  {s.homeworkTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Earn +15 points every time you complete an assignment.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['all', 'pending', 'completed'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setHwFilter(f)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize ${
                      hwFilter === f
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredHomework.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                No homework items in this filter.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredHomework.map((hw) => {
                  const priorityColor =
                    hw.priority === 'high'
                      ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'
                      : hw.priority === 'medium'
                      ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
                      : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';

                  return (
                    <div
                      key={hw.id}
                      className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
                        hw.completed
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50'
                          : 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => toggleHomework(hw.id)}
                          aria-label={`Toggle ${hw.title}`}
                          className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                            hw.completed
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent hover:border-blue-500'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3
                              className={`text-sm font-semibold ${
                                hw.completed
                                  ? 'line-through text-slate-500 dark:text-slate-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {hw.title}
                            </h3>
                            <span
                              className={`text-[11px] font-medium px-2 py-0.5 rounded-md border capitalize ${priorityColor}`}
                            >
                              {hw.priority}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            {hw.subject} · Due {hw.dueDate}
                          </p>
                          {hw.notes && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                              {hw.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteHomework(hw.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. PERSONAL DIGITAL DIARY & ASSIGNMENT CALENDAR */}
      {subTab === 'diary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!diaryContent.trim()) return;
                await addDiaryEntry({
                  title: diaryTitle.trim() || 'Daily Study Reflection',
                  mood: diaryMood,
                  content: diaryContent.trim(),
                  dateISO: diaryDate,
                });
                setDiaryTitle('');
                setDiaryContent('');
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Personal Digital Diary
                </h2>
                <span className="text-xs text-emerald-600 dark:text-emerald-400">+10 XP per log</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Date</span>
                  <input
                    type="date"
                    value={diaryDate}
                    onChange={(e) => setDiaryDate(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs font-mono-tabular rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Study Mood</span>
                  <select
                    value={diaryMood}
                    onChange={(e) =>
                      setDiaryMood(
                        e.target.value as 'focused' | 'happy' | 'tired' | 'motivated' | 'stressed'
                      )
                    }
                    className="w-full h-9 px-2.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="focused">Focused</option>
                    <option value="motivated">Motivated</option>
                    <option value="happy">Confident / Happy</option>
                    <option value="tired">Tired</option>
                    <option value="stressed">Needs Revision</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Headline</span>
                <input
                  type="text"
                  value={diaryTitle}
                  onChange={(e) => setDiaryTitle(e.target.value)}
                  placeholder="e.g., Finished Rotational Motion Derivations"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  What did you learn or want to improve tomorrow?
                </span>
                <textarea
                  rows={4}
                  required
                  value={diaryContent}
                  onChange={(e) => setDiaryContent(e.target.value)}
                  placeholder="Write your reflections, key takeaways, or blockers..."
                  className="w-full p-3 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </label>

              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Save Diary Entry</span>
              </button>
            </form>

            {/* Assignment Calendar Mini Month Grid */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Assignment Calendar ({new Intl.DateTimeFormat('en-IN', { timeZone: getUserTimezone(), month: 'long', year: 'numeric' }).format(new Date())})
                </h3>
                {selectedCalDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedCalDate('')}
                    className="text-xs text-blue-700 dark:text-sky-400 hover:underline"
                  >
                    Clear filter
                  </button>
                )}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-400">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {(() => {
                  const now = new Date();
                  const year = now.getFullYear();
                  const month = now.getMonth();
                  const firstDay = new Date(year, month, 1).getDay();
                  const daysInMonth = new Date(year, month + 1, 0).getDate();
                  const hwByDate = new Map<string, number>();
                  homework.forEach((h) => {
                    if (!h.completed) hwByDate.set(h.dueDate, (hwByDate.get(h.dueDate) || 0) + 1);
                  });
                  const cells = [];
                  for (let i = 0; i < firstDay; i++) {
                    cells.push(<div key={`empty-${i}`} className="h-8" />);
                  }
                  for (let day = 1; day <= daysInMonth; day++) {
                    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const count = hwByDate.get(iso) || 0;
                    const isSelected = selectedCalDate === iso;
                    cells.push(
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedCalDate(isSelected ? '' : iso)}
                        className={`h-8 rounded-lg text-xs font-mono-tabular flex flex-col items-center justify-center border transition-colors ${
                          isSelected
                            ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                            : count > 0
                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 font-semibold'
                            : 'bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 border-transparent hover:border-slate-300'
                        }`}
                      >
                        <span>{day}</span>
                        {count > 0 && <span className="text-[9px] leading-none">{count} due</span>}
                      </button>
                    );
                  }
                  return cells;
                })()}
              </div>
              {selectedCalDate && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Due on {selectedCalDate}:
                  </p>
                  {homework.filter((h) => h.dueDate === selectedCalDate).length === 0 ? (
                    <p className="text-xs text-slate-500">No assignments due on this date.</p>
                  ) : (
                    homework
                      .filter((h) => h.dueDate === selectedCalDate)
                      .map((h) => (
                        <p key={h.id} className="text-xs text-slate-600 dark:text-slate-300">
                          • {h.title} ({h.subject})
                        </p>
                      ))
                  )}
                </div>
              )}
            </section>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-display font-medium text-slate-900 dark:text-slate-50 pb-3 border-b border-slate-100 dark:border-slate-800">
              Your Study Diary Logs ({diaryEntries.length})
            </h2>
            {diaryEntries.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-10 text-center">
                No diary entries yet. Log your first daily study reflection on the left.
              </p>
            ) : (
              <div className="space-y-3">
                {diaryEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {entry.dateISO} · Mood: <span className="capitalize font-medium text-blue-700 dark:text-sky-400">{entry.mood}</span>
                        </p>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                          {entry.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDiaryEntry(entry.id)}
                        aria-label={`Delete diary ${entry.title}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {entry.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. FOCUS MUSIC PLAYER & DISTRACTION-FREE ZEN MODE */}
      {subTab === 'focus-music' && (
        <div
          className={
            zenMode
              ? 'fixed inset-0 z-50 bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 space-y-8'
              : 'grid grid-cols-1 lg:grid-cols-12 gap-6'
          }
        >
          <section
            className={
              zenMode
                ? 'w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6 text-center'
                : 'lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5'
            }
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h2 className="text-base font-display font-medium">
                  Distraction-Free Focus & Pomodoro Studio
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setZenMode((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {zenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{zenMode ? 'Exit Zen Mode' : 'Enter Zen Mode'}</span>
              </button>
            </div>

            <div className="py-6 px-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-center space-y-2">
              <p className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {focusSubject} · {focusMode} session
              </p>
              <p className="text-5xl font-mono-tabular font-semibold tracking-tight">
                {formatClock(secondsLeft)}
              </p>
              <div className="flex items-center justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isRunning ? 'Pause Session' : 'Start Focus Session'}</span>
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </section>

          <section
            className={
              zenMode
                ? 'w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4'
                : 'lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5'
            }
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                Synthesized Ambient Focus Music Player
              </h3>
              <button
                type="button"
                onClick={() => setMusicPlaying((p) => !p)}
                className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 ${
                  musicPlaying
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {musicPlaying ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{musicPlaying ? 'Stop Soundscape' : 'Play Soundscape'}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(
                [
                  { id: 'alpha', title: 'Alpha 10Hz Focus Waves', desc: 'Gentle binaural concentration tone' },
                  { id: 'rain', title: 'Soft Monsoon Rain', desc: 'Filtered white rain soundscape' },
                  { id: 'brown', title: 'Warm Brown Noise', desc: 'Deep library acoustic masking' },
                  { id: 'space', title: 'Deep Cosmos Drone', desc: 'Calm orbital ambient harmony' },
                  { id: 'chime', title: 'Harmonic Study Pad', desc: 'Warm meditative fifth chord' },
                ] as const
              ).map((track) => {
                const active = soundscape === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setSoundscape(track.id);
                      if (!musicPlaying) setMusicPlaying(true);
                    }}
                    className={`text-start p-3 rounded-xl border transition-colors ${
                      active
                        ? 'bg-blue-700 dark:bg-sky-600 text-white border-blue-700'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <p className="text-xs font-semibold">{track.title}</p>
                    <p className={`text-[11px] mt-0.5 ${active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {track.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span>Master Volume</span>
                <span className="font-mono-tabular">{Math.round(musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={musicVolume}
                onChange={(e) => setMusicVolume(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </label>
          </section>
        </div>
      )}

      {/* 6. PROGRESS TRACKER & STUDY TIME ANALYTICS */}
      {subTab === 'progress' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                XP & Level ({activeLevel})
              </p>
              <p className="text-3xl font-mono-tabular font-semibold text-blue-700 dark:text-sky-400 mt-1">
                {pointsTotal}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {activeXp} XP · {examResults.length} exams completed
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Study Streak
                </p>
                <Flame className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-3xl font-mono-tabular font-semibold text-slate-900 dark:text-white mt-1">
                {activeStreakDays}d
              </p>
              <button
                type="button"
                onClick={() => claimDailyStreak()}
                className="mt-1 text-xs font-semibold text-blue-700 dark:text-sky-400 hover:underline"
              >
                Check in today (+XP)
              </button>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Study Hours Logged
              </p>
              <p className="text-3xl font-mono-tabular font-semibold text-slate-900 dark:text-white mt-1">
                {progressStats.totalHours}h
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                {progressStats.goalPct}% of {weeklyGoalHours}h weekly target
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Homework & Timetable
              </p>
              <p className="text-3xl font-mono-tabular font-semibold text-slate-900 dark:text-white mt-1">
                {progressStats.hwDone}/{progressStats.hwTotal}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {progressStats.hwPct}% HW · {progressStats.ttPct}% Timetable today
              </p>
            </div>
          </div>

          {/* Weekly Study Time Analytics SVG Chart + Offline Study Pack */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Weekly Study Time Analytics (Last 7 Days)
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Minutes per day across focus & syllabus sessions
                </span>
              </div>
              {(() => {
                const days: Array<{ label: string; mins: number }> = [];
                for (let offset = 6; offset >= 0; offset--) {
                  const iso = getCurrentDateISO(-offset);
                  const label = new Intl.DateTimeFormat('en-US', {
                    timeZone: getUserTimezone(),
                    weekday: 'short',
                  }).format(new Date(Date.now() - offset * 86400000));
                  const mins = sessions
                    .filter((item) => item.dateISO.slice(0, 10) === iso)
                    .reduce((acc, item) => acc + item.minutes, 0);
                  days.push({ label, mins });
                }
                const maxVal = Math.max(60, ...days.map((d) => d.mins));
                return (
                  <div className="w-full overflow-x-auto">
                    <svg viewBox="0 0 560 180" className="w-full h-44 text-slate-700 dark:text-slate-300">
                      {days.map((d, idx) => {
                        const x = 32 + idx * 74;
                        const barH = Math.max(6, Math.round((d.mins / maxVal) * 115));
                        const y = 135 - barH;
                        return (
                          <g key={d.label}>
                            <rect
                              x={x}
                              y={y}
                              width={38}
                              height={barH}
                              rx={6}
                              className={d.mins > 0 ? 'fill-blue-600 dark:fill-sky-500' : 'fill-slate-200 dark:fill-slate-800'}
                            />
                            <text
                              x={x + 19}
                              y={y - 6}
                              textAnchor="middle"
                              className="fill-current text-[11px] font-mono"
                            >
                              {d.mins}m
                            </text>
                            <text
                              x={x + 19}
                              y={158}
                              textAnchor="middle"
                              className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                            >
                              {d.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                );
              })()}
            </section>

            <section className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Offline Learning Pack & Revision Sync
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Cache your active timetable, pending homework, and syllabus mastery summary on this device for zero-network study sessions.
                </p>
                {offlineSavedLabel && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    Cached: {offlineSavedLabel}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    const pack = {
                      savedAt: new Date().toISOString(),
                      timetable,
                      homework,
                      certificatesCount: certificates.length,
                      levelsCompleted: progressStats.uniqueLevelsDone,
                    };
                    localStorage.setItem('studyflow_offline_pack_data_v1', JSON.stringify(pack));
                    const stamp = `${getCurrentDate()} · ${getCurrentTime()} (${timetable.length} slots, ${homework.length} tasks)`;
                    localStorage.setItem('studyflow_offline_pack_meta_v1', stamp);
                    setOfflineSavedLabel(stamp);
                  } catch {
                    // ignore quota
                  }
                }}
                className="w-full h-10 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>Download Offline Study Pack</span>
              </button>
            </section>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Subject Study Distribution */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <BookCheck className="w-4 h-4 text-blue-700 dark:text-sky-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Study Time by Subject
                </h3>
              </div>
              {progressStats.subjectMinutes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  Start a Focus Timer or Syllabus Quiz to track subject mastery hours.
                </p>
              ) : (
                <div className="space-y-3">
                  {progressStats.subjectMinutes.slice(0, 6).map(([subj, mins]) => {
                    const maxMins = Math.max(1, progressStats.subjectMinutes[0][1]);
                    const pct = Math.round((mins / maxMins) * 100);
                    return (
                      <div key={subj} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {subj}
                          </span>
                          <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                            {mins} mins
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-blue-700 dark:bg-sky-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Course Tier Mastery */}
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Class 1–10, Inter, NEET, Degree & UPSC Mastery
                  </h3>
                </div>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {CURRICULUM_ORDER.map((tId) => {
                  const done = new Set(
                    Object.values(levelProgress)
                      .filter((r) => r.tierId === tId && r.attempts > 0)
                      .map((r) => r.level)
                  ).size;
                  const pct = Math.min(100, done);
                  return (
                    <div key={tId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {sylT.tierNames[tId] || AP_CURRICULUM_TIERS[tId].board}
                        </span>
                        <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                          {done}/100 levels
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 dark:bg-emerald-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

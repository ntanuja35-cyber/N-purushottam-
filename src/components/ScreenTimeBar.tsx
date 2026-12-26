import { useEffect, useState } from 'react';
import { Clock, EyeOff, Plus, TimerReset } from 'lucide-react';
import { getCurrentDateISO } from '../services/timeService';

const SCREEN_TIME_KEY = 'studyflow_screen_time_v1';
const DEFAULT_LIMIT_SEC = 31 * 60; // 31 minutes

interface ScreenTimeStore {
  dateISO: string;
  elapsedSec: number;
  nextReminderSec: number;
  dismissedToday: boolean;
}

function getTodayISO(): string {
  return getCurrentDateISO();
}

function loadScreenTime(): ScreenTimeStore {
  const today = getTodayISO();
  try {
    const raw = localStorage.getItem(SCREEN_TIME_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ScreenTimeStore;
      if (parsed.dateISO === today) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return {
    dateISO: today,
    elapsedSec: 0,
    nextReminderSec: DEFAULT_LIMIT_SEC,
    dismissedToday: false,
  };
}

export function ScreenTimeBar({ accentHex = '#4338ca' }: { accentHex?: string }) {
  const [store, setStore] = useState<ScreenTimeStore>(loadScreenTime);
  const [showReminder, setShowReminder] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setStore((prev) => {
        const today = getTodayISO();
        if (prev.dateISO !== today) {
          return {
            dateISO: today,
            elapsedSec: 1,
            nextReminderSec: DEFAULT_LIMIT_SEC,
            dismissedToday: false,
          };
        }
        const nextSec = prev.elapsedSec + 1;
        if (!prev.dismissedToday && nextSec >= prev.nextReminderSec) {
          setShowReminder(true);
        }
        return { ...prev, elapsedSec: nextSec };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SCREEN_TIME_KEY, JSON.stringify(store));
    } catch {
      // ignore
    }
  }, [store]);

  const mins = Math.floor(store.elapsedSec / 60);
  const secs = store.elapsedSec % 60;
  const pct = Math.min(100, (store.elapsedSec / DEFAULT_LIMIT_SEC) * 100);

  const handleExtend = (extraMin: number) => {
    setStore((prev) => ({
      ...prev,
      nextReminderSec: prev.elapsedSec + extraMin * 60,
    }));
    setShowReminder(false);
  };

  const handleDismissToday = () => {
    setStore((prev) => ({
      ...prev,
      dismissedToday: true,
    }));
    setShowReminder(false);
  };

  return (
    <>
      <div
        title={`Screen time today: ${mins}m ${String(secs).padStart(2, '0')}s (31-minute eye-rest bar)`}
        className="hidden md:flex items-center gap-2 px-2.5 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 shrink-0"
      >
        <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
        <div className="flex flex-col gap-0.5 min-w-[78px]">
          <div className="flex items-center justify-between text-[10px] font-mono-tabular leading-none text-slate-700 dark:text-slate-200">
            <span>
              {mins}m {String(secs).padStart(2, '0')}s
            </span>
            <span className="text-slate-400">/31m</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                backgroundColor: mins >= 31 ? '#d97706' : accentHex,
              }}
            />
          </div>
        </div>
      </div>

      {showReminder && (
        <div
          role="alertdialog"
          aria-label="31 minute screen time reminder"
          className="fixed bottom-5 right-5 z-50 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 shadow-2xl p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                31 Minutes Screen Time Reached
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                Great focus! Rest your eyes for a moment, blink, and sip some water.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => handleExtend(5)}
              className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Extend 5 minutes</span>
            </button>
            <button
              type="button"
              onClick={() => handleExtend(15)}
              className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors"
            >
              <TimerReset className="w-3.5 h-3.5" />
              <span>Remind me in 15 minutes</span>
            </button>
            <button
              type="button"
              onClick={handleDismissToday}
              className="w-full inline-flex items-center justify-center gap-1.5 h-8 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Don&apos;t remind me today</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Globe, RefreshCw } from 'lucide-react';
import {
  DEFAULT_TIMEZONE,
  detectBrowserTimezone,
  getTimeSyncStatus,
  isAutoDetectTimezone,
  setAutoDetectTimezone,
  setUserTimezone,
  SUPPORTED_TIMEZONES,
  synchronizeServerTime,
  useSynchronizedClock,
} from '../services/timeService';

export function LiveClockBadge() {
  const clock = useSynchronizedClock(1000);
  const [open, setOpen] = useState(false);
  const [autoDetect, setAutoDetect] = useState<boolean>(() => isAutoDetectTimezone());
  const [syncing, setSyncing] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', onOutside);
    }
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const handleManualSync = async () => {
    setSyncing(true);
    await synchronizeServerTime(true);
    setSyncing(false);
  };

  const syncInfo = getTimeSyncStatus();
  const browserTz = detectBrowserTimezone();

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={`${clock.fullDateText} · ${clock.timeText} (${clock.meta.timeZone}) — Click to change timezone`}
        aria-label="Synchronized clock and timezone selector"
        className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 transition-colors"
      >
        <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span className="font-mono-tabular font-semibold whitespace-nowrap">
          {clock.shortTimeText}
        </span>
        <span className="hidden xl:inline text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
          {clock.meta.abbr}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[300px] sm:w-[330px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-4 space-y-3.5">
          <div className="space-y-1 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 font-medium">
                <Globe className="w-3 h-3 text-indigo-500" />
                {clock.meta.country} · {clock.meta.abbr}
              </span>
              <span className="font-mono-tabular">{clock.meta.offset}</span>
            </div>
            <p className="text-2xl font-display font-bold font-mono-tabular text-slate-900 dark:text-white tracking-tight">
              {clock.timeText}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {clock.fullDateText}
            </p>
          </div>

          <label className="block space-y-1.5">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Select Timezone
            </span>
            <select
              value={clock.timeZone}
              onChange={(e) => {
                setAutoDetect(false);
                setUserTimezone(e.target.value);
              }}
              aria-label="Select application timezone"
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            >
              {SUPPORTED_TIMEZONES.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.country} — {tz.city} ({tz.abbr}, {tz.offset})
                </option>
              ))}
              {!SUPPORTED_TIMEZONES.some((z) => z.id === clock.timeZone) && (
                <option value={clock.timeZone}>{clock.timeZone}</option>
              )}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAutoDetect(false);
                setUserTimezone(DEFAULT_TIMEZONE);
              }}
              className={`flex-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                clock.timeZone === DEFAULT_TIMEZONE && !autoDetect
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              India (IST)
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !autoDetect;
                setAutoDetect(next);
                setAutoDetectTimezone(next);
              }}
              title={`Browser detected: ${browserTz}`}
              className={`flex-1 h-8 px-2.5 rounded-lg text-[11px] font-semibold border inline-flex items-center justify-center gap-1 transition-colors ${
                autoDetect
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {autoDetect && <Check className="w-3 h-3" />}
              <span>Auto-Detect</span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              {syncInfo.synced
                ? `Server UTC synced (${Math.abs(syncInfo.offsetMs) < 1000 ? 'accurate' : `${Math.round(syncInfo.offsetMs / 1000)}s adj`})`
                : 'Using local clock'}
            </span>
            <button
              type="button"
              onClick={() => void handleManualSync()}
              disabled={syncing}
              className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-300 hover:underline disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

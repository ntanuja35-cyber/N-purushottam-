import { useEffect, useState } from 'react';

export const DEFAULT_TIMEZONE = 'Asia/Kolkata';
export const TIMEZONE_STORAGE_KEY = 'studyflow_user_timezone_v1';
export const TIMEZONE_AUTO_KEY = 'studyflow_timezone_auto_v1';
export const TIMEZONE_EVENT = 'studyflow-timezone-updated';

export interface TimezoneOption {
  id: string;
  country: string;
  city: string;
  label: string;
  abbr: string;
  offset: string;
}

export const SUPPORTED_TIMEZONES: TimezoneOption[] = [
  { id: 'Asia/Kolkata', country: 'India', city: 'Kolkata / New Delhi', label: 'India Standard Time', abbr: 'IST', offset: 'UTC+05:30' },
  { id: 'Asia/Dubai', country: 'UAE', city: 'Dubai', label: 'Gulf Standard Time', abbr: 'GST', offset: 'UTC+04:00' },
  { id: 'Asia/Singapore', country: 'Singapore', city: 'Singapore', label: 'Singapore Time', abbr: 'SGT', offset: 'UTC+08:00' },
  { id: 'Asia/Tokyo', country: 'Japan', city: 'Tokyo', label: 'Japan Standard Time', abbr: 'JST', offset: 'UTC+09:00' },
  { id: 'Asia/Seoul', country: 'South Korea', city: 'Seoul', label: 'Korea Standard Time', abbr: 'KST', offset: 'UTC+09:00' },
  { id: 'Asia/Shanghai', country: 'China', city: 'Beijing / Shanghai', label: 'China Standard Time', abbr: 'CST', offset: 'UTC+08:00' },
  { id: 'Asia/Bangkok', country: 'Thailand', city: 'Bangkok', label: 'Indochina Time', abbr: 'ICT', offset: 'UTC+07:00' },
  { id: 'Asia/Dhaka', country: 'Bangladesh', city: 'Dhaka', label: 'Bangladesh Time', abbr: 'BST', offset: 'UTC+06:00' },
  { id: 'Asia/Kathmandu', country: 'Nepal', city: 'Kathmandu', label: 'Nepal Time', abbr: 'NPT', offset: 'UTC+05:45' },
  { id: 'Asia/Colombo', country: 'Sri Lanka', city: 'Colombo', label: 'Sri Lanka Time', abbr: 'SLST', offset: 'UTC+05:30' },
  { id: 'Asia/Karachi', country: 'Pakistan', city: 'Karachi', label: 'Pakistan Standard Time', abbr: 'PKT', offset: 'UTC+05:00' },
  { id: 'Asia/Riyadh', country: 'Saudi Arabia', city: 'Riyadh', label: 'Arabia Standard Time', abbr: 'AST', offset: 'UTC+03:00' },
  { id: 'Europe/London', country: 'United Kingdom', city: 'London', label: 'UK Time', abbr: 'GMT/BST', offset: 'UTC+00:00' },
  { id: 'Europe/Paris', country: 'France', city: 'Paris', label: 'Central European Time', abbr: 'CET', offset: 'UTC+01:00' },
  { id: 'Europe/Berlin', country: 'Germany', city: 'Berlin', label: 'Central European Time', abbr: 'CET', offset: 'UTC+01:00' },
  { id: 'America/New_York', country: 'United States', city: 'New York', label: 'Eastern Time', abbr: 'ET', offset: 'UTC-05:00' },
  { id: 'America/Chicago', country: 'United States', city: 'Chicago', label: 'Central Time', abbr: 'CT', offset: 'UTC-06:00' },
  { id: 'America/Denver', country: 'United States', city: 'Denver', label: 'Mountain Time', abbr: 'MT', offset: 'UTC-07:00' },
  { id: 'America/Los_Angeles', country: 'United States', city: 'Los Angeles', label: 'Pacific Time', abbr: 'PT', offset: 'UTC-08:00' },
  { id: 'America/Toronto', country: 'Canada', city: 'Toronto', label: 'Eastern Time', abbr: 'ET', offset: 'UTC-05:00' },
  { id: 'America/Sao_Paulo', country: 'Brazil', city: 'São Paulo', label: 'Brasília Time', abbr: 'BRT', offset: 'UTC-03:00' },
  { id: 'Australia/Sydney', country: 'Australia', city: 'Sydney', label: 'Australian Eastern Time', abbr: 'AET', offset: 'UTC+10:00' },
  { id: 'Pacific/Auckland', country: 'New Zealand', city: 'Auckland', label: 'New Zealand Time', abbr: 'NZT', offset: 'UTC+12:00' },
  { id: 'Africa/Johannesburg', country: 'South Africa', city: 'Johannesburg', label: 'South Africa Time', abbr: 'SAST', offset: 'UTC+02:00' },
  { id: 'UTC', country: 'Global', city: 'UTC', label: 'Coordinated Universal Time', abbr: 'UTC', offset: 'UTC+00:00' },
];

// Server clock synchronization state (offset = serverUtcMs - localDateNowMs)
let serverOffsetMs = 0;
let lastSyncAtMs = 0;
let lastRttMs = 0;
let isSyncedWithServer = false;
let syncInFlight: Promise<{ ok: boolean; offsetMs: number; rttMs: number }> | null = null;

function isValidTimeZone(tz: string): boolean {
  if (!tz || typeof tz !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function detectBrowserTimezone(): string {
  try {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (detected && isValidTimeZone(detected)) return detected;
  } catch {
    // ignore
  }
  return DEFAULT_TIMEZONE;
}

export function isAutoDetectTimezone(): boolean {
  try {
    return localStorage.getItem(TIMEZONE_AUTO_KEY) === 'true';
  } catch {
    return false;
  }
}

export function getUserTimezone(): string {
  try {
    if (localStorage.getItem(TIMEZONE_AUTO_KEY) === 'true') {
      return detectBrowserTimezone();
    }
    const saved = localStorage.getItem(TIMEZONE_STORAGE_KEY);
    if (saved && isValidTimeZone(saved)) return saved;
  } catch {
    // ignore
  }
  return DEFAULT_TIMEZONE;
}

function emitTimezoneUpdate(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(TIMEZONE_EVENT, { detail: { timeZone: getUserTimezone() } }));
  }
}

export function setUserTimezone(tz: string): void {
  if (!isValidTimeZone(tz)) return;
  try {
    localStorage.setItem(TIMEZONE_AUTO_KEY, 'false');
    localStorage.setItem(TIMEZONE_STORAGE_KEY, tz);
  } catch {
    // ignore
  }
  emitTimezoneUpdate();
}

export function setAutoDetectTimezone(enabled: boolean): string {
  try {
    localStorage.setItem(TIMEZONE_AUTO_KEY, enabled ? 'true' : 'false');
    if (enabled) {
      const detected = detectBrowserTimezone();
      localStorage.setItem(TIMEZONE_STORAGE_KEY, detected);
      emitTimezoneUpdate();
      return detected;
    }
  } catch {
    // ignore
  }
  const current = getUserTimezone();
  emitTimezoneUpdate();
  return current;
}

export function getTimezoneDisplayMeta(tz = getUserTimezone()): {
  timeZone: string;
  label: string;
  abbr: string;
  offset: string;
  country: string;
} {
  const known = SUPPORTED_TIMEZONES.find((z) => z.id === tz);
  if (known) {
    return {
      timeZone: known.id,
      label: known.label,
      abbr: known.abbr,
      offset: known.offset,
      country: known.country,
    };
  }
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      timeZoneName: 'short',
    }).formatToParts(new Date(getNowMs()));
    const abbr = parts.find((p) => p.type === 'timeZoneName')?.value || tz;
    return {
      timeZone: tz,
      label: tz.replace(/_/g, ' '),
      abbr,
      offset: abbr.startsWith('GMT') ? abbr.replace('GMT', 'UTC') : '',
      country: tz.split('/')[0] || 'Custom',
    };
  } catch {
    return {
      timeZone: DEFAULT_TIMEZONE,
      label: 'India Standard Time',
      abbr: 'IST',
      offset: 'UTC+05:30',
      country: 'India',
    };
  }
}

export async function synchronizeServerTime(
  force = false
): Promise<{ ok: boolean; offsetMs: number; rttMs: number }> {
  if (!force && isSyncedWithServer && Date.now() - lastSyncAtMs < 60_000) {
    return { ok: true, offsetMs: serverOffsetMs, rttMs: lastRttMs };
  }
  if (syncInFlight) return syncInFlight;

  syncInFlight = (async () => {
    try {
      const t0 = Date.now();
      const resp = await fetch(`/api/time?t=${t0}`, { cache: 'no-store' });
      const t1 = Date.now();
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      const serverUtcMs = Number(data?.utcMs);
      if (!Number.isFinite(serverUtcMs) || serverUtcMs <= 0) {
        throw new Error('Invalid server UTC timestamp');
      }
      const rtt = Math.max(0, t1 - t0);
      const midpoint = t0 + Math.round(rtt / 2);
      serverOffsetMs = serverUtcMs - midpoint;
      lastRttMs = rtt;
      lastSyncAtMs = t1;
      isSyncedWithServer = true;
      emitTimezoneUpdate();
      return { ok: true, offsetMs: serverOffsetMs, rttMs: rtt };
    } catch {
      return { ok: false, offsetMs: serverOffsetMs, rttMs: lastRttMs };
    } finally {
      syncInFlight = null;
    }
  })();

  return syncInFlight;
}

export function getTimeSyncStatus(): {
  synced: boolean;
  offsetMs: number;
  lastSyncAtMs: number;
  rttMs: number;
} {
  return {
    synced: isSyncedWithServer,
    offsetMs: serverOffsetMs,
    lastSyncAtMs,
    rttMs: lastRttMs,
  };
}

export function getNowMs(): number {
  return Date.now() + serverOffsetMs;
}

export function getSyncedDate(): Date {
  return new Date(getNowMs());
}

function toDateObj(input: number | Date | string): Date {
  if (input instanceof Date) return input;
  if (typeof input === 'number') return new Date(input);
  return new Date(input);
}

/**
 * Timezone-safe YYYY-MM-DD (never shifts to yesterday between 00:00–05:30 IST).
 */
export function formatDateToISO(
  input: number | Date | string = getNowMs(),
  timeZone = getUserTimezone()
): string {
  const d = toDateObj(input);
  if (Number.isNaN(d.getTime())) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d);
    const y = parts.find((p) => p.type === 'year')?.value || '2026';
    const m = parts.find((p) => p.type === 'month')?.value || '01';
    const day = parts.find((p) => p.type === 'day')?.value || '01';
    return `${y}-${m}-${day}`;
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function getCurrentDateISO(offsetDays = 0, timeZone = getUserTimezone()): string {
  return formatDateToISO(getNowMs() + offsetDays * 86_400_000, timeZone);
}

export function getCurrentHHMM(timeZone = getUserTimezone()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(getSyncedDate());
  const h = parts.find((p) => p.type === 'hour')?.value || '00';
  const m = parts.find((p) => p.type === 'minute')?.value || '00';
  return `${h === '24' ? '00' : h}:${m}`;
}

export function getCurrentWeekdayShort(timeZone = getUserTimezone()): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
  }).format(getSyncedDate());
}

export function formatLocalTime(
  input: number | Date | string,
  opts?: {
    locale?: string;
    timeZone?: string;
    includeSeconds?: boolean;
    hour12?: boolean;
  }
): string {
  const d = toDateObj(input);
  if (Number.isNaN(d.getTime())) return '';
  const tz = opts?.timeZone || getUserTimezone();
  return new Intl.DateTimeFormat(opts?.locale || 'en-IN', {
    timeZone: tz,
    hour: '2-digit',
    minute: '2-digit',
    ...(opts?.includeSeconds ? { second: '2-digit' } : {}),
    hour12: opts?.hour12 ?? true,
  }).format(d);
}

export function formatLocalDate(
  input: number | Date | string,
  opts?: {
    locale?: string;
    timeZone?: string;
    weekday?: 'short' | 'long' | 'narrow';
    month?: 'short' | 'long' | 'numeric' | '2-digit';
    day?: 'numeric' | '2-digit';
    year?: 'numeric' | '2-digit';
  }
): string {
  const d = toDateObj(input);
  if (Number.isNaN(d.getTime())) return '';
  const tz = opts?.timeZone || getUserTimezone();
  return new Intl.DateTimeFormat(opts?.locale || 'en-IN', {
    timeZone: tz,
    ...(opts?.weekday ? { weekday: opts.weekday } : {}),
    month: opts?.month ?? 'short',
    day: opts?.day ?? 'numeric',
    ...(opts?.year !== undefined ? { year: opts.year } : { year: 'numeric' }),
  }).format(d);
}

export function formatLocalDateTime(
  input: number | Date | string,
  opts?: {
    locale?: string;
    timeZone?: string;
    includeSeconds?: boolean;
    includeTzAbbr?: boolean;
  }
): string {
  const tz = opts?.timeZone || getUserTimezone();
  const dateStr = formatLocalDate(input, { locale: opts?.locale, timeZone: tz });
  const timeStr = formatLocalTime(input, {
    locale: opts?.locale,
    timeZone: tz,
    includeSeconds: opts?.includeSeconds,
  });
  if (opts?.includeTzAbbr) {
    const meta = getTimezoneDisplayMeta(tz);
    return `${dateStr}, ${timeStr} ${meta.abbr}`;
  }
  return `${dateStr}, ${timeStr}`;
}

export function getCurrentTime(opts?: {
  locale?: string;
  timeZone?: string;
  includeSeconds?: boolean;
  hour12?: boolean;
}): string {
  return formatLocalTime(getNowMs(), opts);
}

export function getCurrentDate(opts?: {
  locale?: string;
  timeZone?: string;
  weekday?: 'short' | 'long' | 'narrow';
  month?: 'short' | 'long' | 'numeric' | '2-digit';
  day?: 'numeric' | '2-digit';
  year?: 'numeric' | '2-digit';
}): string {
  return formatLocalDate(getNowMs(), opts);
}

export function getCurrentDateTime(opts?: {
  locale?: string;
  timeZone?: string;
  includeSeconds?: boolean;
  includeTzAbbr?: boolean;
}): string {
  return formatLocalDateTime(getNowMs(), {
    includeTzAbbr: true,
    ...opts,
  });
}

export function convertTimezone(
  input: number | Date | string,
  targetTimeZone: string,
  opts?: { locale?: string; includeSeconds?: boolean }
): {
  date: string;
  time: string;
  dateISO: string;
  dateTime: string;
  abbr: string;
} {
  const safeTz = isValidTimeZone(targetTimeZone) ? targetTimeZone : DEFAULT_TIMEZONE;
  const meta = getTimezoneDisplayMeta(safeTz);
  return {
    date: formatLocalDate(input, { locale: opts?.locale, timeZone: safeTz }),
    time: formatLocalTime(input, {
      locale: opts?.locale,
      timeZone: safeTz,
      includeSeconds: opts?.includeSeconds,
    }),
    dateISO: formatDateToISO(input, safeTz),
    dateTime: formatLocalDateTime(input, {
      locale: opts?.locale,
      timeZone: safeTz,
      includeSeconds: opts?.includeSeconds,
      includeTzAbbr: true,
    }),
    abbr: meta.abbr,
  };
}

// Kick off periodic background sync on client load
let periodicSyncStarted = false;
export function initGlobalTimeSync(): void {
  if (typeof window === 'undefined' || periodicSyncStarted) return;
  periodicSyncStarted = true;
  void synchronizeServerTime(true);
  window.setInterval(() => {
    void synchronizeServerTime(true);
  }, 5 * 60_000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void synchronizeServerTime(false);
    }
  });
}

/**
 * React hook returning the synchronized current timestamp & user timezone.
 */
export function useSynchronizedClock(tickMs = 1000) {
  const [nowMs, setNowMs] = useState<number>(() => getNowMs());
  const [timeZone, setTimeZone] = useState<string>(() => getUserTimezone());

  useEffect(() => {
    initGlobalTimeSync();
    const update = () => {
      setNowMs(getNowMs());
      setTimeZone(getUserTimezone());
    };
    const id = window.setInterval(update, Math.max(500, tickMs));
    window.addEventListener(TIMEZONE_EVENT, update);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(TIMEZONE_EVENT, update);
    };
  }, [tickMs]);

  const meta = getTimezoneDisplayMeta(timeZone);
  return {
    nowMs,
    dateObj: new Date(nowMs),
    timeZone,
    meta,
    dateISO: formatDateToISO(nowMs, timeZone),
    timeText: formatLocalTime(nowMs, { timeZone, includeSeconds: tickMs <= 1000 }),
    shortTimeText: formatLocalTime(nowMs, { timeZone, includeSeconds: false }),
    dateText: formatLocalDate(nowMs, { timeZone, weekday: 'short', month: 'short', day: 'numeric' }),
    fullDateText: formatLocalDate(nowMs, {
      timeZone,
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

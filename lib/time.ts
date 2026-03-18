import { format, differenceInMinutes, differenceInSeconds, startOfWeek, addWeeks, parseISO } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { TIMEZONE } from './constants';

export function nowJHB(): Date {
  return toZonedTime(new Date(), TIMEZONE);
}

export function formatTimestamp(date?: Date): string {
  const d = date ?? nowJHB();
  return format(d, 'yyyy-MM-dd HH:mm:ss');
}

export function formatTime(date?: Date): string {
  const d = date ?? nowJHB();
  return format(d, 'HH:mm');
}

export function formatDate(date?: Date): string {
  const d = date ?? nowJHB();
  return format(d, 'yyyy-MM-dd');
}

export function formatDateDisplay(date?: Date): string {
  const d = date ?? nowJHB();
  return format(d, 'EEE, dd MMM');
}

export function todayDate(): string {
  return formatDate(nowJHB());
}

export function nowISO(): string {
  return new Date().toISOString();
}

/** Get current week start (Monday) in YYYY-MM-DD */
export function currentWeekStart(): string {
  const now = nowJHB();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  return format(weekStart, 'yyyy-MM-dd');
}

/** Get next week start (Monday) in YYYY-MM-DD */
export function nextWeekStart(): string {
  const now = nowJHB();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const next = addWeeks(weekStart, 1);
  return format(next, 'yyyy-MM-dd');
}

/** Get day-of-week index (0=Mon, 6=Sun) */
export function todayDayIndex(): number {
  const now = nowJHB();
  const jsDay = now.getDay(); // 0=Sun
  return jsDay === 0 ? 6 : jsDay - 1;
}

/** Duration between two ISO timestamps in minutes */
export function durationMinutes(start: string, end: string): number {
  return differenceInMinutes(parseISO(end), parseISO(start));
}

/** Format minutes as "Xh Ym" */
export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

/** Format elapsed seconds as "HH:MM:SS" */
export function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Elapsed seconds from an ISO timestamp to now */
export function elapsedSince(isoTimestamp: string): number {
  return differenceInSeconds(new Date(), parseISO(isoTimestamp));
}

/** Parse a shift string like "10:00-18:00" into start/end hour:minute */
export function parseShift(shift: string | null): { startHour: number; startMin: number; endHour: number; endMin: number } | null {
  if (!shift || shift === 'OFF' || shift === 'off') return null;
  const parts = shift.split('-');
  if (parts.length !== 2) return null;
  const [startH, startM] = parts[0].trim().split(':').map(Number);
  const [endH, endM] = parts[1].trim().split(':').map(Number);
  if (isNaN(startH) || isNaN(endH)) return null;
  return { startHour: startH, startMin: startM || 0, endHour: endH, endMin: endM || 0 };
}

/** Get scheduled shift start as minutes from midnight */
export function shiftStartMinutes(shift: string | null): number | null {
  const parsed = parseShift(shift);
  if (!parsed) return null;
  return parsed.startHour * 60 + parsed.startMin;
}

/** Get scheduled shift end as minutes from midnight */
export function shiftEndMinutes(shift: string | null): number | null {
  const parsed = parseShift(shift);
  if (!parsed) return null;
  return parsed.endHour * 60 + parsed.endMin;
}

/** Current time as minutes from midnight */
export function currentMinutesFromMidnight(): number {
  const now = nowJHB();
  return now.getHours() * 60 + now.getMinutes();
}

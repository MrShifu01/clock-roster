export const TIMEZONE = 'Africa/Johannesburg';

// Idle screen timeout (ms)
export const IDLE_TIMEOUT_MS = 60_000;

// Staff cache refresh interval (ms)
export const STAFF_CACHE_INTERVAL_MS = 30 * 60_000;

// Auto-flag thresholds (minutes)
export const LATE_THRESHOLD_MIN = 15;
export const OVERTIME_THRESHOLD_MIN = 30;

// Post-clockout summary display (ms)
export const SUMMARY_DISPLAY_MS = 5_000;

// Leave types for the request form
export const LEAVE_TYPES = [
  { key: 'Annual' as const, label: 'Annual', icon: 'sunny-outline' as const },
  { key: 'Sick' as const, label: 'Sick', icon: 'medkit-outline' as const },
  { key: 'Family' as const, label: 'Family', icon: 'people-outline' as const },
  { key: 'Unpaid' as const, label: 'Unpaid', icon: 'calendar-outline' as const },
] as const;

// Days of week mapping for schedules
export const DAYS_OF_WEEK = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

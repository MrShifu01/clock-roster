import { supabase } from './supabase';
import { safeInsert, safeUpdate } from './offline-queue';
import { nowISO, shiftStartMinutes, shiftEndMinutes, currentMinutesFromMidnight, todayDayIndex } from './time';
import { LATE_THRESHOLD_MIN, OVERTIME_THRESHOLD_MIN, DAYS_OF_WEEK } from './constants';
import type { ActiveAttendance, Schedule, LeaveEntitlement } from './types';

/** Get today's scheduled shift for a staff member */
export async function getTodayShift(staffId: number): Promise<string | null> {
  const { data } = await supabase
    .from('ppl_schedules')
    .select('*')
    .eq('staff_id', staffId)
    .order('week_starting', { ascending: false })
    .limit(1)
    .single();

  if (!data) return null;

  const dayKey = DAYS_OF_WEEK[todayDayIndex()];
  const shift = (data as Schedule)[dayKey];
  return shift && shift !== 'OFF' ? shift : null;
}

/** Get the active (open) attendance record for a staff member today */
export async function getActiveAttendance(staffId: number): Promise<ActiveAttendance | null> {
  const today = new Date().toISOString().split('T')[0];

  const { data } = await supabase
    .from('ppl_attendance')
    .select('id, clock_in, clock_out, break_start, break_out, scheduled_shift')
    .eq('staff_id', staffId)
    .is('clock_out', null)
    .gte('clock_in', `${today}T00:00:00`)
    .order('clock_in', { ascending: false })
    .limit(1)
    .single();

  if (!data) return null;

  return {
    id: data.id,
    clock_in: data.clock_in,
    break_start: data.break_start,
    break_out: data.break_out,
    scheduled_shift: data.scheduled_shift,
  };
}

/** Clock in: create new attendance record */
export async function clockIn(staffId: number): Promise<{ success: boolean; attendance?: ActiveAttendance; offline?: boolean }> {
  const scheduledShift = await getTodayShift(staffId);
  const clockInTime = nowISO();

  // Auto-flag: late check
  let autoFlagged = false;
  let flagReason: string | null = null;

  if (scheduledShift) {
    const shiftStart = shiftStartMinutes(scheduledShift);
    const currentMin = currentMinutesFromMidnight();
    if (shiftStart !== null && currentMin - shiftStart > LATE_THRESHOLD_MIN) {
      autoFlagged = true;
      flagReason = 'late';
    }
  }

  const record = {
    staff_id: staffId,
    clock_in: clockInTime,
    clock_out: null,
    break_start: null,
    break_out: null,
    scheduled_shift: scheduledShift,
    auto_flagged: autoFlagged,
    flag_reason: flagReason,
  };

  const result = await safeInsert('ppl_attendance', record);

  return {
    success: true,
    offline: result.offline,
    attendance: {
      id: result.data?.id ?? `offline-${Date.now()}`,
      clock_in: clockInTime,
      break_start: null,
      break_out: null,
      scheduled_shift: scheduledShift,
    },
  };
}

/** Start break */
export async function startBreak(attendanceId: number | string): Promise<{ offline: boolean }> {
  return safeUpdate(
    'ppl_attendance',
    { break_start: nowISO() },
    'id',
    String(attendanceId)
  );
}

/** End break */
export async function endBreak(attendanceId: number | string): Promise<{ offline: boolean }> {
  return safeUpdate(
    'ppl_attendance',
    { break_out: nowISO() },
    'id',
    String(attendanceId)
  );
}

/** Clock out */
export async function clockOut(
  attendanceId: number | string,
  scheduledShift: string | null
): Promise<{ offline: boolean }> {
  const clockOutTime = nowISO();

  let updateData: Record<string, unknown> = { clock_out: clockOutTime };

  if (scheduledShift) {
    const shiftEnd = shiftEndMinutes(scheduledShift);
    const currentMin = currentMinutesFromMidnight();
    if (shiftEnd !== null && currentMin - shiftEnd > OVERTIME_THRESHOLD_MIN) {
      updateData.auto_flagged = true;
      updateData.flag_reason = 'overtime_unscheduled';
    }
  }

  return safeUpdate('ppl_attendance', updateData, 'id', String(attendanceId));
}

/** Fetch schedules for a staff member (current + next week) */
export async function fetchSchedules(staffId: number, weekStarts: string[]): Promise<Schedule[]> {
  const { data, error } = await supabase
    .from('ppl_schedules')
    .select('*')
    .eq('staff_id', staffId)
    .in('week_starting', weekStarts)
    .order('week_starting', { ascending: true });

  if (error) {
    console.error('fetchSchedules error:', error.message);
    return [];
  }
  return (data as Schedule[]) ?? [];
}

/** Fetch leave entitlements for current year */
export async function fetchLeaveEntitlements(staffId: number): Promise<LeaveEntitlement | null> {
  const year = new Date().getFullYear();
  const { data } = await supabase
    .from('ppl_leave_entitlements')
    .select('*')
    .eq('staff_id', staffId)
    .eq('year', year)
    .single();

  return data as LeaveEntitlement | null;
}

/** Submit a leave request */
export async function submitLeaveRequest(params: {
  staffId: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
}): Promise<{ offline: boolean }> {
  const record = {
    staff_id: params.staffId,
    leave_type: params.leaveType,
    start_date: params.startDate,
    end_date: params.endDate,
    days: params.days,
    approved: false,
    doctors_note: false,
  };

  const result = await safeInsert('ppl_leave_log', record);
  return { offline: result.offline };
}

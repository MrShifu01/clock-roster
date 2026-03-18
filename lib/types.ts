// ── Database types matching actual BusinessSuite schema ──
// ppl_staff.id is SERIAL (integer), no tenant_id/location_id

export interface Staff {
  id: number;
  full_name: string;
  id_number: string;
  position: string;
  start_date: string | null;
  employment_type: string;
  hourly_rate: number;
  monthly_salary: number;
  gender: string;
  birth_date: string | null;
  emergency_contact: string;
  bank_details_on_file: boolean;
  uif_registered: boolean;
  contract_signed: boolean;
  workweek_start_day: string;
  workweek_start_hour: number;
  active: boolean;
  pin_hash: string | null;
  created_at: string;
}

export interface Attendance {
  id: number;
  staff_id: number;
  clock_in: string;
  clock_out: string | null;
  break_start: string | null;
  break_out: string | null;
  scheduled_shift: string | null;
  auto_flagged: boolean;
  flag_reason: string | null;
  created_at: string;
}

export interface Schedule {
  id: number;
  staff_id: number;
  week_starting: string;
  mon: string;
  tue: string;
  wed: string;
  thu: string;
  fri: string;
  sat: string;
  sun: string;
  notes: string;
}

export interface LeaveLog {
  id: number;
  staff_id: number;
  leave_type: string;
  start_date: string | null;
  end_date: string | null;
  days: number;
  doctors_note: boolean;
  approved: boolean;
  approved_by: string | null;
  date_approved: string | null;
  created_at: string;
}

export interface LeaveEntitlement {
  id: number;
  staff_id: number;
  year: number;
  annual_entitlement: number;
  annual_taken: number;
  sick_entitlement: number;
  sick_taken: number;
  family_entitlement: number;
  family_taken: number;
}

export interface Timesheet {
  id: number;
  staff_id: number;
  month: number;
  year: number;
  normal_hours: number;
  overtime_hours: number;
  sunday_hours: number;
  other_deductions: number;
  paid: boolean;
}

// ── Clock state for UI ──
export type ClockState = 'not_clocked_in' | 'clocked_in' | 'on_break';

export interface ActiveAttendance {
  id: number | string; // string for offline-generated IDs
  clock_in: string;
  break_start: string | null;
  break_out: string | null;
  scheduled_shift: string | null;
}

export type LeaveType = 'Annual' | 'Sick' | 'Family' | 'Unpaid';

-- Migration: Create ppl_attendance table for Clock & Roster app
-- Matches existing BusinessSuite schema (SERIAL ids, no tenant/location columns)

CREATE TABLE IF NOT EXISTS ppl_attendance (
  id SERIAL PRIMARY KEY,
  staff_id INT NOT NULL REFERENCES ppl_staff(id) ON DELETE CASCADE,
  clock_in TIMESTAMPTZ NOT NULL DEFAULT now(),
  clock_out TIMESTAMPTZ,
  break_start TIMESTAMPTZ,
  break_out TIMESTAMPTZ,
  scheduled_shift TEXT,
  auto_flagged BOOLEAN NOT NULL DEFAULT false,
  flag_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast lookups: active attendance for a staff member today
CREATE INDEX IF NOT EXISTS idx_ppl_attendance_staff_clockin
  ON ppl_attendance (staff_id, clock_in DESC);

-- Index for monthly aggregation (timesheet background job)
CREATE INDEX IF NOT EXISTS idx_ppl_attendance_month
  ON ppl_attendance (clock_in);

-- Add pin_hash column to ppl_staff if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'ppl_staff' AND column_name = 'pin_hash'
  ) THEN
    ALTER TABLE ppl_staff ADD COLUMN pin_hash TEXT;
  END IF;
END $$;

-- RLS
ALTER TABLE ppl_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ppl_attendance_select" ON ppl_attendance FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "ppl_attendance_insert" ON ppl_attendance FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "ppl_attendance_update" ON ppl_attendance FOR UPDATE USING (auth.uid() IS NOT NULL);

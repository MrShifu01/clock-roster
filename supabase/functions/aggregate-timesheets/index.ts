// Supabase Edge Function: aggregate-timesheets
// Runs nightly via cron to aggregate ppl_attendance → ppl_timesheets
//
// Schedule: 0 2 * * * (2 AM daily, Africa/Johannesburg)
//
// This function:
// 1. Finds all completed attendance records for the current month
// 2. Calculates normal_hours (Mon-Fri up to 8h/day), overtime_hours (>8h or Sat), sunday_hours
// 3. Upserts into ppl_timesheets

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
);

Deno.serve(async (req) => {
  // Verify cron secret
  const authHeader = req.headers.get('Authorization');
  if (authHeader !== `Bearer ${Deno.env.get('CRON_SECRET')}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1; // 1-indexed
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01T00:00:00+02:00`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const monthEnd = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01T00:00:00+02:00`;

  // Fetch all completed attendance for the month
  const { data: records, error } = await supabase
    .from('ppl_attendance')
    .select('staff_id, tenant_id, location_id, clock_in, clock_out')
    .not('clock_out', 'is', null)
    .gte('clock_in', monthStart)
    .lt('clock_in', monthEnd);

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  // Group by staff + tenant + location
  const grouped = new Map<string, typeof records>();
  for (const r of records ?? []) {
    const key = `${r.staff_id}|${r.tenant_id}|${r.location_id}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(r);
  }

  let upserted = 0;

  for (const [key, entries] of grouped) {
    const [staffId, tenantId, locationId] = key.split('|');
    let normalHours = 0;
    let overtimeHours = 0;
    let sundayHours = 0;

    for (const entry of entries) {
      const clockIn = new Date(entry.clock_in);
      const clockOut = new Date(entry.clock_out);
      const hoursWorked = (clockOut.getTime() - clockIn.getTime()) / (1000 * 60 * 60);
      const dayOfWeek = clockIn.getDay(); // 0=Sun, 6=Sat

      if (dayOfWeek === 0) {
        // Sunday
        sundayHours += hoursWorked;
      } else if (dayOfWeek === 6) {
        // Saturday — all overtime
        overtimeHours += hoursWorked;
      } else {
        // Mon-Fri: first 8h normal, rest overtime
        if (hoursWorked <= 8) {
          normalHours += hoursWorked;
        } else {
          normalHours += 8;
          overtimeHours += hoursWorked - 8;
        }
      }
    }

    // Round to 2 decimal places
    normalHours = Math.round(normalHours * 100) / 100;
    overtimeHours = Math.round(overtimeHours * 100) / 100;
    sundayHours = Math.round(sundayHours * 100) / 100;

    // Upsert into ppl_timesheets
    const { error: upsertError } = await supabase
      .from('ppl_timesheets')
      .upsert(
        {
          tenant_id: tenantId,
          location_id: locationId,
          staff_id: staffId,
          month,
          year,
          normal_hours: normalHours,
          overtime_hours: overtimeHours,
          sunday_hours: sundayHours,
          deductions: 0,
          notes: `Auto-aggregated from ${entries.length} attendance records`,
        },
        { onConflict: 'staff_id,month,year' }
      );

    if (!upsertError) upserted++;
  }

  return Response.json({
    success: true,
    month,
    year,
    staffProcessed: grouped.size,
    timesheetsUpserted: upserted,
  });
});

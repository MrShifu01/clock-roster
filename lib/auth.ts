import { supabase } from './supabase';
import type { Staff } from './types';

// ── Kiosk Authentication ──
// The tablet authenticates as a kiosk user via Supabase Auth.
// Individual staff identify themselves via PIN on the authenticated session.
// All queries run under the kiosk's authenticated session (RLS satisfied).

const KIOSK_EMAIL = process.env.EXPO_PUBLIC_KIOSK_EMAIL ?? '';
const KIOSK_PASSWORD = process.env.EXPO_PUBLIC_KIOSK_PASSWORD ?? '';

/** Sign in the kiosk device to Supabase Auth */
export async function signInKiosk(): Promise<boolean> {
  // Check if already signed in
  const { data: { session } } = await supabase.auth.getSession();
  if (session) return true;

  if (!KIOSK_EMAIL || !KIOSK_PASSWORD) {
    console.error('Kiosk credentials not configured in .env');
    return false;
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: KIOSK_EMAIL,
    password: KIOSK_PASSWORD,
  });

  if (error) {
    console.error('Kiosk sign-in failed:', error.message);
    return false;
  }

  return true;
}

/** Fetch all active staff for the kiosk grid */
export async function fetchActiveStaff(): Promise<Staff[]> {
  const { data, error } = await supabase
    .from('ppl_staff')
    .select('*')
    .eq('active', true)
    .order('full_name', { ascending: true });

  if (error) {
    console.error('fetchActiveStaff error:', error.message);
    return [];
  }
  return data ?? [];
}

/** Verify a staff member's 4-digit PIN against their stored hash.
 *  First-time: sets the PIN. Subsequent: verifies. */
export async function verifyPin(staffId: number, pin: string): Promise<boolean> {
  const pinHash = await hashPin(pin);

  const { data } = await supabase
    .from('ppl_staff')
    .select('pin_hash')
    .eq('id', staffId)
    .single();

  if (!data?.pin_hash) {
    // No PIN set yet — set it now (first-time setup)
    await supabase
      .from('ppl_staff')
      .update({ pin_hash: pinHash })
      .eq('id', staffId);
    return true;
  }

  return data.pin_hash === pinHash;
}

/** Simple SHA-256 hash for PIN */
async function hashPin(pin: string): Promise<string> {
  if (typeof globalThis.crypto?.subtle !== 'undefined') {
    const encoder = new TextEncoder();
    const data = encoder.encode(pin);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback: simple hash (dev only)
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    hash = (hash << 5) - hash + pin.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(16);
}

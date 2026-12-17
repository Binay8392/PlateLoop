/**
 * supabase.ts — Supabase client initialisation
 *
 * The anon/public key is safe to expose in the frontend because:
 *   1. It can only perform actions permitted by Row Level Security policies.
 *   2. The service-role key (which bypasses RLS) is NEVER used in the frontend.
 *
 * If VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are not set, the client
 * will be null and the application falls back to the MockDonationRepository
 * (see AuthContext.tsx). This avoids runtime crashes during local development.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const isValidUrl = Boolean(supabaseUrl && supabaseUrl.startsWith('http'));
const isValidKey = Boolean(supabaseAnonKey && supabaseAnonKey.trim().length > 10);


/**
 * Supabase client — null if environment variables are not configured or invalid.
 * Consumers should check for null and fall back to mock mode.
 */
export const supabase: SupabaseClient | null =
  isValidUrl && isValidKey
    ? createClient(supabaseUrl!, supabaseAnonKey!)
    : null;


/** Returns true when Supabase credentials are available */
export function isSupabaseConfigured(): boolean {
  return supabase !== null;
}

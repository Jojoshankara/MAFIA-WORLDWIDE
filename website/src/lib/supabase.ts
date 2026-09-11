import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/* ============================================================
   SUPABASE CLIENT
   One client for the whole app.

   The anon key is meant to be public — it names the project and
   nothing more. What decides who may read or write is row level
   security in the database, which is why the policies were
   written and tested before any of this was wired up.
   ============================================================ */

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * Whether the app has somewhere to talk to.
 *
 * Deliberately not a thrown error. A missing key should degrade the site to
 * the packaged catalogue, not replace it with a blank page — a shop that
 * cannot reach its database should still show the clothes.
 */
export const supabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

if (!supabaseConfigured && import.meta.env.DEV) {
  console.warn(
    "[supabase] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set — " +
      "running on the packaged catalogue. Copy .env.example to .env.local."
  );
}

/** Narrow the client for call sites that have already checked. */
export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY."
    );
  }
  return supabase;
}

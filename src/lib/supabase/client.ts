import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** False when no Supabase project is configured (see .env.example); sign-in is then unavailable. */
export const isAuthConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/** The one browser client. Only call this when `isAuthConfigured` is true. */
export function createClient(): SupabaseClient {
  if (!client) client = createSupabaseClient(url ?? "", key ?? "");
  return client;
}

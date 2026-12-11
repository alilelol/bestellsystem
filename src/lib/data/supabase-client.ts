import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Server-only Supabase client with the service role. Never import this in client components. */
export function db(): SupabaseClient {
  client ??= createClient(process.env.SUPABASE_URL!.trim(), process.env.SUPABASE_SERVICE_ROLE_KEY!.trim(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Datenbankfehler: ${res.error.message}`);
  return res.data;
}

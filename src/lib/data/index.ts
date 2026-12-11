import "server-only";
import { demoStore } from "./demo-store";
import type { Store } from "./store";
import { supabaseStore } from "./supabase-store";

/** Demo mode runs without a database: used for local testing and sales previews. */
export const isDemoMode = !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY;

export const store: Store = isDemoMode ? demoStore : supabaseStore;

export type { ShopData, NewOrder } from "./store";

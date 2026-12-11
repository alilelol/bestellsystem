import { createClient } from "@supabase/supabase-js";

/** Quick check whether the database connection works. Shows no secrets. */
export async function GET() {
  const url = process.env.SUPABASE_URL ?? "";
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const info = {
    mode: url && key ? "supabase" : "demo",
    url_set: Boolean(url),
    url_looks_ok: /^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url.trim()),
    url_has_whitespace: url !== url.trim(),
    key_set: Boolean(key),
    key_kind: key.startsWith("sb_secret_")
      ? "secret"
      : key.startsWith("sb_publishable_")
        ? "publishable (falsch, Secret Key nehmen)"
        : key.split(".").length === 3
          ? "legacy jwt"
          : key
            ? "unbekannt"
            : "leer",
    key_has_whitespace: key !== key.trim(),
  };
  if (info.mode === "demo") return Response.json(info, { headers: { "cache-control": "no-store" } });
  try {
    const db = createClient(url.trim(), key.trim(), { auth: { persistSession: false } });
    const { data, error } = await db.from("restaurants").select("slug");
    return Response.json(
      { ...info, query_ok: !error, error: error?.message ?? null, restaurants: data?.map((r) => r.slug) ?? [] },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (e) {
    return Response.json({ ...info, query_ok: false, error: String(e) }, { headers: { "cache-control": "no-store" } });
  }
}

import { z } from "zod";
import { isDemoMode } from "@/lib/data";
import { db } from "@/lib/data/supabase-client";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const leadSchema = z.object({
  restaurant_name: z.string().trim().min(1, "Bitte den Namen des Restaurants angeben.").max(100),
  contact_name: z.string().trim().min(1, "Bitte deinen Namen angeben.").max(100),
  phone: z.string().trim().regex(/^[+0-9 ()/-]{6,30}$/, "Bitte eine gültige Telefonnummer angeben."),
  email: z.union([z.literal(""), z.email("Ungültige E-Mail.").max(200)]).optional().transform((v) => (v ? v : null)),
  city: optional(80),
  menu_link: optional(500),
  message: optional(1000),
  website: z.string().max(0).optional(), // honeypot: real people leave it empty
});

/** "Kostenlose Vorschau" requests from the company website. */
export async function POST(request: Request) {
  const parsed = leadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." }, { status: 422 });
  if (isDemoMode) return Response.json({ ok: true });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { website, ...lead } = parsed.data;
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const recent = await db().from("leads").select("id", { count: "exact", head: true }).eq("phone", lead.phone).gte("created_at", hourAgo);
  if ((recent.count ?? 0) >= 3) return Response.json({ ok: true }); // duplicate or spam: accept quietly
  const { error } = await db().from("leads").insert(lead);
  if (error) {
    console.error("lead insert failed", error.message);
    return Response.json({ ok: false, error: "Senden fehlgeschlagen. Bitte ruf uns an." }, { status: 500 });
  }
  return Response.json({ ok: true });
}

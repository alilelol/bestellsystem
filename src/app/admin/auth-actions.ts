"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, requireUser } from "@/lib/auth/session";
import { check, db } from "@/lib/data/supabase-client";

export type FormState = { error?: string; ok?: string } | undefined;

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Bitte E-Mail und Passwort eingeben." };

  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const recent = await db().from("login_attempts").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since);
  if ((recent.count ?? 0) >= 5) return { error: "Zu viele Fehlversuche. Bitte in 15 Minuten nochmal versuchen." };

  const user = check(await db().from("app_users").select("id, password_hash").eq("email", email).maybeSingle()) as {
    id: string;
    password_hash: string;
  } | null;
  const ok = user ? await verifyPassword(password, user.password_hash) : false;
  if (!user || !ok) {
    await db().from("login_attempts").insert({ email });
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return { error: "E-Mail oder Passwort ist falsch." };
  }
  await db().from("app_users").update({ last_login_at: new Date().toISOString() }).eq("id", user.id);
  await db().from("login_attempts").delete().eq("email", email);
  await createSession(user.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

const setupSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(10, "Das Passwort braucht mindestens 10 Zeichen."),
});

/** One-time setup of the first platform account. Refused once any platform account exists. */
export async function setupPlatform(_prev: FormState, formData: FormData): Promise<FormState> {
  const existing = check(await db().from("app_users").select("id").eq("role", "platform").limit(1));
  if (existing && existing.length > 0) return { error: "Die Einrichtung ist schon abgeschlossen." };
  const parsed = setupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };
  const { password, ...rest } = parsed.data;
  const created = check(
    await db()
      .from("app_users")
      .insert({ ...rest, password_hash: await hashPassword(password), role: "platform" })
      .select("id")
      .single(),
  ) as { id: string };
  await createSession(created.id);
  redirect("/admin");
}

const passwordSchema = z.object({
  current: z.string().min(1),
  next: z.string().min(10, "Das neue Passwort braucht mindestens 10 Zeichen."),
});

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = passwordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Ungültige Eingabe." };
  const row = check(await db().from("app_users").select("password_hash").eq("id", user.id).single()) as { password_hash: string };
  if (!(await verifyPassword(parsed.data.current, row.password_hash))) return { error: "Das aktuelle Passwort stimmt nicht." };
  check(await db().from("app_users").update({ password_hash: await hashPassword(parsed.data.next) }).eq("id", user.id));
  return { ok: "Passwort geändert." };
}

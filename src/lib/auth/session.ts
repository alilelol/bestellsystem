import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { check, db } from "../data/supabase-client";
import type { AppUser, Restaurant } from "../types";

const COOKIE = "admin_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

/** Signing key: SESSION_SECRET if set, otherwise derived from the service role key (already secret, server-only). */
function key(): string {
  const base = process.env.SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!base) throw new Error("Kein Schlüssel für Sitzungen konfiguriert.");
  return createHmac("sha256", base).update("admin-session-v1").digest("hex");
}

function sign(payload: string): string {
  return createHmac("sha256", key()).update(payload).digest("base64url");
}

export async function createSession(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString("base64url");
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

async function sessionUserId(): Promise<string | null> {
  await io(); // always per request: reads cookies and the clock
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { uid: string; exp: number };
    return exp > Date.now() / 1000 ? uid : null;
  } catch {
    return null;
  }
}

export type SessionUser = Omit<AppUser, "password_hash">;

export async function currentUser(): Promise<SessionUser | null> {
  const uid = await sessionUserId();
  if (!uid) return null;
  const user = check(
    await db().from("app_users").select("id, email, name, role, restaurant_id, created_at, last_login_at").eq("id", uid).maybeSingle(),
  ) as SessionUser | null;
  return user;
}

/** Redirects to the login page if nobody is logged in. */
export async function requireUser(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requirePlatform(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "platform") redirect("/admin");
  return user;
}

/** The logged-in user must own this restaurant or be on the platform team. */
export async function requireRestaurant(restaurantId: string): Promise<{ user: SessionUser; restaurant: Restaurant }> {
  const user = await requireUser();
  if (user.role !== "platform" && user.restaurant_id !== restaurantId) redirect("/admin");
  const restaurant = check(await db().from("restaurants").select("*").eq("id", restaurantId).maybeSingle()) as Restaurant | null;
  if (!restaurant) redirect("/admin");
  return { user, restaurant };
}

import "server-only";
import { ZodError } from "zod";
import { requireRestaurant } from "../auth/session";

/** Every admin server action starts with this: checks login and access to the restaurant. */
export async function guard(rid: string) {
  if (typeof rid !== "string" || !/^[0-9a-f-]{36}$/i.test(rid)) throw new Error("Ungültiges Restaurant.");
  return requireRestaurant(rid);
}

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

/** Wraps an action body so thrown errors come back as a message instead of a crash. */
export async function run(fn: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const message = await fn();
    return { ok: true, message: message || undefined };
  } catch (e) {
    // redirect() and notFound() must keep propagating
    if (e && typeof e === "object" && "digest" in e) throw e;
    if (e instanceof ZodError) return { ok: false, error: e.issues[0]?.message ?? "Ungültige Eingabe." };
    return { ok: false, error: e instanceof Error ? e.message : "Unbekannter Fehler." };
  }
}

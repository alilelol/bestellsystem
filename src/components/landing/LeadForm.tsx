"use client";
import { useState } from "react";

const field =
  "w-full rounded-lg border-2 border-[var(--lp-ink)]/15 bg-white px-4 py-3 text-[var(--lp-ink)] placeholder:text-[var(--lp-ink)]/40 focus:border-[var(--lp-ink)] focus:outline-none";

export function LeadForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "sent") {
    return (
      <div className="rounded-2xl bg-white p-8 text-[var(--lp-ink)]">
        <p className="text-2xl font-bold">Danke, deine Anfrage ist da.</p>
        <p className="mt-2 text-lg">Wir melden uns innerhalb von 24 Stunden mit deiner Shop-Vorschau – meistens per WhatsApp oder Anruf.</p>
      </div>
    );
  }

  return (
    <form
      className="grid gap-3 rounded-2xl bg-white p-6 sm:grid-cols-2 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        setError(null);
        const data = Object.fromEntries(new FormData(e.currentTarget));
        try {
          const res = await fetch("/api/leads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
          const json = await res.json();
          if (!json.ok) throw new Error(json.error);
          setState("sent");
        } catch (err) {
          setError(err instanceof Error && err.message ? err.message : "Senden fehlgeschlagen. Bitte ruf uns an.");
          setState("idle");
        }
      }}
    >
      <input name="restaurant_name" required placeholder="Name des Restaurants" className={field} aria-label="Name des Restaurants" />
      <input name="city" placeholder="Ort" defaultValue="Essen" className={field} aria-label="Ort" />
      <input name="contact_name" required placeholder="Dein Name" className={field} autoComplete="name" aria-label="Dein Name" />
      <input name="phone" required type="tel" placeholder="Telefon / WhatsApp" className={field} autoComplete="tel" aria-label="Telefon oder WhatsApp" />
      <input name="email" type="email" placeholder="E-Mail (optional)" className={`${field} sm:col-span-2`} autoComplete="email" aria-label="E-Mail" />
      <input
        name="menu_link"
        placeholder="Link zu deiner Speisekarte (Lieferando, Website, Google …) – optional"
        className={`${field} sm:col-span-2`}
        aria-label="Link zur Speisekarte"
      />
      <textarea name="message" rows={3} placeholder="Noch etwas, das wir wissen sollten? (optional)" className={`${field} sm:col-span-2`} aria-label="Nachricht" />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-red-700 sm:col-span-2">{error}</p>}
      <button
        disabled={state === "sending"}
        className="rounded-lg bg-[var(--lp-ink)] px-6 py-4 text-lg font-bold text-white transition hover:bg-[var(--lp-thermal)] disabled:opacity-60 sm:col-span-2"
      >
        {state === "sending" ? "Wird gesendet …" : "Kostenlose Vorschau anfordern"}
      </button>
      <p className="text-sm text-[var(--lp-ink)]/60 sm:col-span-2">Kein Vertrag, keine Kosten. Du siehst deinen Shop, bevor du dich entscheidest.</p>
    </form>
  );
}

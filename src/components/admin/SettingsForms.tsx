"use client";
import { useActionState, useState } from "react";
import { changePassword } from "@/app/admin/auth-actions";
import { rotateKitchenToken, saveSettings, setPaused } from "@/app/admin/[rid]/actions";
import type { Restaurant } from "@/lib/types";
import { Button, Card, Checkbox, Field, Input, Notice } from "./ui";
import { useAction } from "./useAction";

export function SettingsForm({ rid, restaurant }: { rid: string; restaurant: Restaurant }) {
  const [f, setF] = useState({
    name: restaurant.name,
    tagline: restaurant.tagline ?? "",
    street: restaurant.street,
    postcode: restaurant.postcode,
    city: restaurant.city,
    phone: restaurant.phone,
    email: restaurant.email ?? "",
    offers_delivery: restaurant.offers_delivery,
    offers_pickup: restaurant.offers_pickup,
    delivery_minutes: String(restaurant.delivery_minutes),
    pickup_minutes: String(restaurant.pickup_minutes),
    accepts_cash: restaurant.accepts_cash,
    legal_owner: restaurant.legal_owner ?? "",
    legal_vat_id: restaurant.legal_vat_id ?? "",
    instagram_url: restaurant.instagram_url ?? "",
  });
  const { pending, result, exec } = useAction();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((s) => ({ ...s, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        exec(() =>
          saveSettings(rid, { ...f, delivery_minutes: Number(f.delivery_minutes) || 45, pickup_minutes: Number(f.pickup_minutes) || 20 }),
        );
      }}
    >
      <Card title="Restaurant">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><Input value={f.name} onChange={set("name")} required /></Field>
          <Field label="Untertitel im Shop"><Input value={f.tagline} onChange={set("tagline")} placeholder="Steinofenpizza seit 1998" /></Field>
          <Field label="Straße und Hausnummer"><Input value={f.street} onChange={set("street")} required /></Field>
          <div className="grid grid-cols-[7rem_1fr] gap-3">
            <Field label="PLZ"><Input value={f.postcode} onChange={set("postcode")} inputMode="numeric" required /></Field>
            <Field label="Ort"><Input value={f.city} onChange={set("city")} required /></Field>
          </div>
          <Field label="Telefon (für Kunden)"><Input value={f.phone} onChange={set("phone")} required /></Field>
          <Field label="E-Mail"><Input type="email" value={f.email} onChange={set("email")} /></Field>
          <Field label="Instagram-Link (optional)"><Input value={f.instagram_url} onChange={set("instagram_url")} placeholder="https://instagram.com/…" /></Field>
        </div>
      </Card>

      <Card title="Lieferung & Abholung">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <Checkbox label="Lieferung anbieten" checked={f.offers_delivery} onChange={set("offers_delivery")} />
            <Field label="Lieferzeit ca. (Minuten)"><Input type="number" min={5} max={240} value={f.delivery_minutes} onChange={set("delivery_minutes")} /></Field>
          </div>
          <div className="space-y-3">
            <Checkbox label="Abholung anbieten" checked={f.offers_pickup} onChange={set("offers_pickup")} />
            <Field label="Abholzeit ca. (Minuten)"><Input type="number" min={5} max={240} value={f.pickup_minutes} onChange={set("pickup_minutes")} /></Field>
          </div>
          <Checkbox label="Barzahlung annehmen" checked={f.accepts_cash} onChange={set("accepts_cash")} />
        </div>
      </Card>

      <Card title="Impressum" description="Pflichtangaben für den Shop. Bitte vollständig ausfüllen.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Inhaber / Vertretungsberechtigter"><Input value={f.legal_owner} onChange={set("legal_owner")} placeholder="Vor- und Nachname" /></Field>
          <Field label="USt-IdNr. (falls vorhanden)"><Input value={f.legal_vat_id} onChange={set("legal_vat_id")} placeholder="DE123456789" /></Field>
        </div>
      </Card>

      <div className="flex items-center gap-3">
        <Button disabled={pending}>{pending ? "Speichert …" : "Speichern"}</Button>
        <Notice state={result} />
      </div>
    </form>
  );
}

export function PauseToggle({ rid, paused }: { rid: string; paused: boolean }) {
  const { pending, exec } = useAction();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-neutral-700">
        {paused ? "Der Shop nimmt gerade keine Bestellungen an." : "Der Shop nimmt Bestellungen an (während der Öffnungszeiten)."}
      </p>
      <Button variant={paused ? "primary" : "secondary"} disabled={pending} onClick={() => exec(() => setPaused(rid, !paused))}>
        {paused ? "Bestellungen wieder annehmen" : "Bestellungen pausieren"}
      </Button>
    </div>
  );
}

export function KitchenLink({ rid, url }: { rid: string; url: string }) {
  const { pending, result, exec } = useAction();
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input readOnly value={url} className="min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.target.select()} />
        <Button
          type="button"
          variant="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              /* ignore */
            }
          }}
        >
          {copied ? "Kopiert ✓" : "Kopieren"}
        </Button>
        <Button
          type="button"
          variant="danger"
          disabled={pending}
          onClick={() => window.confirm("Neuen Link erstellen? Der alte Link hört sofort auf zu funktionieren.") && exec(() => rotateKitchenToken(rid))}
        >
          Neuen Link erstellen
        </Button>
      </div>
      <Notice state={result} />
    </div>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <Field label="Aktuelles Passwort"><Input name="current" type="password" autoComplete="current-password" required /></Field>
      <Field label="Neues Passwort (mind. 10 Zeichen)"><Input name="next" type="password" autoComplete="new-password" required minLength={10} /></Field>
      <Button disabled={pending}>Ändern</Button>
      <div className="sm:col-span-3"><Notice state={state} /></div>
    </form>
  );
}

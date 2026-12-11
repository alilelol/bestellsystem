"use client";
import Link from "next/link";
import { useState } from "react";
import {
  addTeamMember,
  createRestaurant,
  resetPassword,
  setCustomDomain,
  setLeadStatus,
  setRestaurantActive,
} from "@/app/admin/plattform/actions";
import { euro } from "@/lib/money";
import type { Lead } from "@/lib/types";
import { Modal } from "./Modal";
import { Badge, Button, Card, Field, Input, Notice, Select } from "./ui";
import { useAction } from "./useAction";

export type RestaurantRow = {
  id: string;
  name: string;
  slug: string;
  city: string;
  is_active: boolean;
  custom_domain: string | null;
  month_orders: number;
  month_revenue_cents: number;
  owners: { id: string; email: string; last_login_at: string | null }[];
};

function CredentialsBox({ email, password }: { email?: string; password: string }) {
  const text = email ? `E-Mail: ${email}\nPasswort: ${password}` : `Passwort: ${password}`;
  return (
    <div className="rounded-xl bg-green-50 p-4 text-sm text-green-900">
      <p className="font-semibold">Zugangsdaten – nur jetzt sichtbar, bitte direkt weitergeben:</p>
      <pre className="mt-2 whitespace-pre-wrap font-mono">{text}</pre>
      <Button variant="secondary" className="mt-2" onClick={() => navigator.clipboard?.writeText(text)}>
        Kopieren
      </Button>
    </div>
  );
}

export function CreateRestaurant({ templates }: { templates: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const empty = { name: "", slug: "", street: "", postcode: "", city: "Essen", phone: "", owner_name: "", owner_email: "", copy_from_id: templates[0]?.id ?? "" };
  const [f, setF] = useState(empty);
  const [created, setCreated] = useState<{ id: string; email: string; password: string } | null>(null);
  const { pending, result, setResult, exec } = useAction();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = () =>
    exec(async () => {
      const res = await createRestaurant({ ...f, copy_from_id: f.copy_from_id || null });
      if (res.ok && res.password) setCreated({ id: res.restaurantId!, email: res.email!, password: res.password });
      return res;
    });

  const close = () => {
    setOpen(false);
    setCreated(null);
    setF(empty);
    setResult(undefined);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Neues Restaurant</Button>
      {open && (
        <Modal
          title="Neues Restaurant anlegen"
          onClose={close}
          footer={
            created ? (
              <>
                <Link href={`/admin/${created.id}/speisekarte`} className="rounded-lg bg-neutral-900 px-3.5 py-2 text-sm font-semibold text-white">
                  Speisekarte bearbeiten →
                </Link>
                <Button variant="secondary" onClick={close}>Schließen</Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={close}>Abbrechen</Button>
                <Button disabled={pending} onClick={submit}>{pending ? "Legt an …" : "Anlegen"}</Button>
              </>
            )
          }
        >
          {created ? (
            <div className="space-y-3">
              <p className="text-neutral-800">Restaurant angelegt. Der Inhaber meldet sich unter <span className="font-mono">/admin</span> an.</p>
              <CredentialsBox email={created.email} password={created.password} />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name des Restaurants"><Input value={f.name} onChange={set("name")} placeholder="Pizzeria Roma" /></Field>
                <Field label="Shop-Adresse (optional)" hint={`/r/${f.slug || "wird-aus-dem-namen-erstellt"}`}>
                  <Input value={f.slug} onChange={set("slug")} placeholder="pizzeria-roma-essen" />
                </Field>
                <Field label="Straße und Nr."><Input value={f.street} onChange={set("street")} /></Field>
                <div className="grid grid-cols-[6.5rem_1fr] gap-2">
                  <Field label="PLZ"><Input value={f.postcode} onChange={set("postcode")} inputMode="numeric" /></Field>
                  <Field label="Ort"><Input value={f.city} onChange={set("city")} /></Field>
                </div>
                <Field label="Telefon des Restaurants"><Input value={f.phone} onChange={set("phone")} /></Field>
              </div>
              <div className="grid gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-2">
                <Field label="Name des Inhabers"><Input value={f.owner_name} onChange={set("owner_name")} /></Field>
                <Field label="E-Mail des Inhabers (Login)"><Input type="email" value={f.owner_email} onChange={set("owner_email")} /></Field>
              </div>
              <Field label="Startinhalt" hint="Kopiert Speisekarte, Größen/Extras, Öffnungszeiten und Liefergebiete – danach anpassen.">
                <Select value={f.copy_from_id} onChange={set("copy_from_id")}>
                  <option value="">Leer starten</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>Kopie von {t.name}</option>
                  ))}
                </Select>
              </Field>
              <Notice state={result} />
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

export function RestaurantsTable({ rows }: { rows: RestaurantRow[] }) {
  const { pending, result, exec } = useAction();
  const [domainFor, setDomainFor] = useState<RestaurantRow | null>(null);
  const [domain, setDomain] = useState("");
  const [password, setPassword] = useState<{ email: string; password: string } | null>(null);

  return (
    <Card>
      <Notice state={result} />
      {password && <div className="mb-3"><CredentialsBox email={password.email} password={password.password} /></div>}
      {rows.length === 0 ? (
        <p className="text-sm text-neutral-500">Noch keine Restaurants.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm [&_td]:px-3 [&_th]:px-3">
            <thead>
              <tr className="text-left text-xs text-neutral-500">
                <th className="py-2 font-medium">Restaurant</th>
                <th className="py-2 font-medium">Status</th>
                <th className="py-2 text-right font-medium">Bestellungen (Monat)</th>
                <th className="py-2 text-right font-medium">Umsatz (Monat)</th>
                <th className="py-2 font-medium">Inhaber</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="py-3">
                    <Link href={`/admin/${r.id}`} className="font-semibold text-neutral-900 hover:underline">{r.name}</Link>
                    <p className="text-xs text-neutral-500">
                      {r.city} · <a href={`/r/${r.slug}`} target="_blank" rel="noreferrer" className="underline">/r/{r.slug}</a>
                      {r.custom_domain && ` · ${r.custom_domain}`}
                    </p>
                  </td>
                  <td className="py-3">{r.is_active ? <Badge tone="green">aktiv</Badge> : <Badge>deaktiviert</Badge>}</td>
                  <td className="py-3 text-right tabular-nums">{r.month_orders}</td>
                  <td className="py-3 text-right tabular-nums">{euro(r.month_revenue_cents)}</td>
                  <td className="py-3 text-xs text-neutral-600">
                    {r.owners.length === 0 && "–"}
                    {r.owners.map((o) => (
                      <div key={o.id} className="flex items-center gap-2">
                        <span className="truncate">{o.email}</span>
                        <button
                          className="font-semibold text-neutral-900 underline disabled:opacity-50"
                          disabled={pending}
                          onClick={() =>
                            window.confirm(`Neues Passwort für ${o.email} erstellen?`) &&
                            exec(async () => {
                              const res = await resetPassword(o.id);
                              if (res.ok && res.password) setPassword({ email: o.email, password: res.password });
                              return res;
                            })
                          }
                        >
                          Passwort neu
                        </button>
                      </div>
                    ))}
                  </td>
                  <td className="py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="secondary" onClick={() => { setDomainFor(r); setDomain(r.custom_domain ?? ""); }}>Domain</Button>
                      <Button variant={r.is_active ? "danger" : "secondary"} disabled={pending} onClick={() => exec(() => setRestaurantActive(r.id, !r.is_active))}>
                        {r.is_active ? "Deaktivieren" : "Aktivieren"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {domainFor && (
        <Modal
          title={`Eigene Domain für ${domainFor.name}`}
          onClose={() => setDomainFor(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDomainFor(null)}>Abbrechen</Button>
              <Button disabled={pending} onClick={() => exec(() => setCustomDomain(domainFor.id, domain), { onSuccess: () => setDomainFor(null) })}>Speichern</Button>
            </>
          }
        >
          <div className="space-y-3 text-sm text-neutral-700">
            <Field label="Domain (ohne www)"><Input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="pizzeria-roma.de" /></Field>
            <ol className="list-inside list-decimal space-y-1">
              <li>Domain hier speichern.</li>
              <li>In Vercel: Projekt → Settings → Domains → Domain und www-Domain hinzufügen.</li>
              <li>Beim Domain-Anbieter die DNS-Einträge setzen, die Vercel anzeigt.</li>
            </ol>
          </div>
        </Modal>
      )}
    </Card>
  );
}

const LEAD_STATUSES = ["neu", "kontaktiert", "vorschau", "kunde", "abgesagt"] as const;

export function LeadsList({ leads }: { leads: Lead[] }) {
  const { pending, result, exec } = useAction();
  return (
    <Card>
      <Notice state={result} />
      {leads.length === 0 ? (
        <p className="text-sm text-neutral-500">Noch keine Anfragen über die Website.</p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {leads.map((l) => (
            <li key={l.id} className="flex flex-wrap items-start gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-neutral-900">
                  {l.restaurant_name} <span className="font-normal text-neutral-500">{l.city && `· ${l.city}`}</span>
                </p>
                <p className="text-neutral-700">
                  {l.contact_name} · <a href={`tel:${l.phone}`} className="underline">{l.phone}</a>
                  {l.email && <> · <a href={`mailto:${l.email}`} className="underline">{l.email}</a></>}
                </p>
                {l.menu_link && <p className="truncate text-xs text-neutral-500">Speisekarte: {l.menu_link}</p>}
                {l.message && <p className="text-xs text-neutral-600">„{l.message}“</p>}
                <p className="text-xs text-neutral-400">{new Date(l.created_at).toLocaleString("de-DE", { timeZone: "Europe/Berlin" })}</p>
              </div>
              <div className="w-40 shrink-0">
                <Select value={l.status} disabled={pending} onChange={(e) => exec(() => setLeadStatus(l.id, e.target.value))} aria-label="Status der Anfrage">
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function TeamPanel({ team }: { team: { id: string; email: string; name: string | null }[] }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [creds, setCreds] = useState<{ email: string; password: string } | null>(null);
  const { pending, result, exec } = useAction();
  return (
    <Card description="Team-Konten sehen und verwalten alle Restaurants.">
      <ul className="mb-4 space-y-1 text-sm text-neutral-800">
        {team.map((t) => (
          <li key={t.id}>{t.name ? `${t.name} · ` : ""}{t.email}</li>
        ))}
      </ul>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Vorname" /></Field>
        <Field label="E-Mail"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Button
          disabled={pending}
          onClick={() =>
            exec(async () => {
              const res = await addTeamMember({ name, email });
              if (res.ok && res.password) {
                setCreds({ email, password: res.password });
                setName("");
                setEmail("");
              }
              return res;
            })
          }
        >
          Hinzufügen
        </Button>
      </div>
      <div className="mt-3 space-y-2">
        <Notice state={result} />
        {creds && <CredentialsBox email={creds.email} password={creds.password} />}
      </div>
    </Card>
  );
}

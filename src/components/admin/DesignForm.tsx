"use client";
import { useState } from "react";
import { saveDesign } from "@/app/admin/[rid]/actions";
import { BRAND_COLORS, THEMES, type Theme } from "@/lib/themes";
import type { Restaurant } from "@/lib/types";
import { ImageUpload } from "./ImageUpload";
import { Button, Card, Field, Input, Notice } from "./ui";
import { useAction } from "./useAction";

export function DesignForm({ rid, restaurant, shopUrl }: { rid: string; restaurant: Restaurant; shopUrl: string }) {
  const [theme, setTheme] = useState(restaurant.theme || "klassisch");
  const [color, setColor] = useState(restaurant.primary_color);
  const [logo, setLogo] = useState(restaurant.logo_url);
  const [cover, setCover] = useState(restaurant.cover_url);
  const [announcement, setAnnouncement] = useState(restaurant.announcement ?? "");
  const { pending, result, exec } = useAction();

  return (
    <div className="space-y-4">
      <Card title="Design wählen">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTheme(t.key)}
              className={`overflow-hidden rounded-xl text-left ring-2 transition ${theme === t.key ? "ring-neutral-900" : "ring-transparent hover:ring-neutral-300"}`}
            >
              <ThemePreview theme={t} color={color} name={restaurant.name} />
              <div className="bg-white p-3">
                <p className="font-semibold text-neutral-900">
                  {t.name} {theme === t.key && <span className="text-xs font-normal text-neutral-500">· ausgewählt</span>}
                </p>
                <p className="text-xs text-neutral-500">{t.description}</p>
              </div>
            </button>
          ))}
        </div>
      </Card>

      <Card title="Farbe">
        <div className="flex flex-wrap items-center gap-2">
          {BRAND_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{ background: c }}
              className={`h-9 w-9 rounded-full ring-offset-2 ${color.toLowerCase() === c ? "ring-2 ring-neutral-900" : ""}`}
              aria-label={`Farbe ${c}`}
            />
          ))}
          <label className="ml-2 flex items-center gap-2 text-sm text-neutral-700">
            Eigene:
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-neutral-300" />
          </label>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Logo" description="Quadratisch, mindestens 300 × 300 Pixel.">
          <ImageUpload rid={rid} value={logo} onChange={setLogo} label="Logo hochladen" />
        </Card>
        <Card title="Titelbild" description="Querformat, z. B. ein Foto vom Ofen oder einer Pizza.">
          <ImageUpload rid={rid} value={cover} onChange={setCover} label="Titelbild hochladen" aspect="wide" />
        </Card>
      </div>

      <Card title="Hinweis-Banner" description="Erscheint ganz oben im Shop. Leer lassen für kein Banner.">
        <Field label="Text">
          <Input value={announcement} onChange={(e) => setAnnouncement(e.target.value)} maxLength={160} placeholder="z. B. Heute geschlossen ab 21 Uhr – Danke für euer Verständnis!" />
        </Field>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          disabled={pending}
          onClick={() => exec(() => saveDesign(rid, { theme, primary_color: color, logo_url: logo, cover_url: cover, announcement }))}
        >
          {pending ? "Speichert …" : "Speichern"}
        </Button>
        <a href={shopUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-neutral-700 underline">
          Shop ansehen ↗
        </a>
        <Notice state={result} />
      </div>
    </div>
  );
}

/** Small mock of the shop in a theme, for the picker. */
function ThemePreview({ theme: t, color, name }: { theme: Theme; color: string; name: string }) {
  return (
    <div style={{ ["--brand" as string]: color }} className={`pointer-events-none h-40 ${t.page}`}>
      <div className={`px-3 py-3 ${t.header}`}>
        <p className={`truncate text-sm font-extrabold ${t.heading} ${t.headerTitle}`}>{name}</p>
        <p className={`text-[10px] ${t.headerSub}`}>Jetzt online bestellen</p>
      </div>
      <div className="flex gap-1 px-3 py-2">
        {["Pizza", "Pasta", "Salate"].map((c) => (
          <span key={c} className={`rounded-full border px-2 py-0.5 text-[9px] ${t.chip}`}>{c}</span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 px-3">
        {["Margherita", "Salami"].map((d) => (
          <div key={d} className={`rounded-lg p-2 ${t.card}`}>
            <p className={`text-[10px] font-semibold ${t.title}`}>{d}</p>
            <p className={`text-[9px] ${t.text}`}>ab 7,50 €</p>
            <span className="mt-1 inline-block h-3 w-3 rounded-full bg-[var(--brand)]" />
          </div>
        ))}
      </div>
    </div>
  );
}

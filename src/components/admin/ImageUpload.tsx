"use client";
import { useRef, useState } from "react";
import { uploadImage } from "@/app/admin/[rid]/upload-actions";
import { Button } from "./ui";

type Props = { rid: string; value: string | null; onChange: (url: string | null) => void; label?: string; aspect?: "square" | "wide" };

export function ImageUpload({ rid, value, onChange, label = "Bild hochladen", aspect = "square" }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-3">
      <div className={`overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-neutral-200 ${aspect === "wide" ? "h-16 w-32" : "h-16 w-16"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : null}
      </div>
      <div className="space-y-1">
        <div className="flex gap-2">
          <Button type="button" variant="secondary" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Lädt hoch …" : label}
          </Button>
          {value && (
            <Button type="button" variant="ghost" onClick={() => onChange(null)}>
              Entfernen
            </Button>
          )}
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setBusy(true);
            setError(null);
            const fd = new FormData();
            fd.set("file", file);
            const res = await uploadImage(rid, fd).catch(() => ({ error: "Hochladen fehlgeschlagen.", url: undefined }));
            setBusy(false);
            if (res.url) onChange(res.url);
            else setError(res.error ?? "Fehler");
          }}
        />
      </div>
    </div>
  );
}

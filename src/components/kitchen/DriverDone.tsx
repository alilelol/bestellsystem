"use client";
import { useState } from "react";

export function DriverDone({ token, initiallyDone }: { token: string; initiallyDone: boolean }) {
  const [done, setDone] = useState(initiallyDone);
  const [busy, setBusy] = useState(false);
  if (done) return <p className="rounded-2xl bg-green-100 p-5 text-center text-lg font-bold text-green-800">Zugestellt ✓</p>;
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch(`/api/driver/${token}`, { method: "POST" }).catch(() => null);
        if (res?.ok) setDone(true);
        setBusy(false);
      }}
      className="w-full rounded-2xl bg-green-600 py-5 text-xl font-bold text-white disabled:opacity-50"
    >
      Als zugestellt markieren
    </button>
  );
}

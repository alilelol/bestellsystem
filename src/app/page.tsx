import Link from "next/link";
import { isDemoMode } from "@/lib/data";

// Placeholder start page. Will become the company website (design by Colin).
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-extrabold text-neutral-900">Bestellsystem</h1>
      <p className="text-lg text-neutral-700">
        Eigener Online-Shop für Restaurants – ohne Provision pro Bestellung.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/r/demo-pizzeria" className="rounded-full bg-neutral-900 px-5 py-3 font-semibold text-white">
          Demo-Shop ansehen
        </Link>
        {isDemoMode && (
          <Link href="/kueche/demo-kueche" className="rounded-full border border-neutral-300 px-5 py-3 font-semibold text-neutral-900">
            Demo-Küche öffnen
          </Link>
        )}
      </div>
      {isDemoMode && (
        <p className="text-sm text-neutral-500">Demo-Modus: keine Datenbank verbunden, Bestellungen verschwinden beim Neustart.</p>
      )}
    </main>
  );
}

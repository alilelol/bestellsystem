import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-neutral-100 p-6 text-center">
      <div>
        <p className="text-6xl font-extrabold text-neutral-300">404</p>
        <h1 className="mt-2 text-2xl font-bold text-neutral-900">Diese Seite gibt es nicht.</h1>
        <p className="mt-2 text-neutral-600">Vielleicht hat sich die Adresse geändert, oder der Shop ist nicht mehr aktiv.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-neutral-900 px-5 py-3 font-semibold text-white">
          Zur Startseite
        </Link>
      </div>
    </main>
  );
}

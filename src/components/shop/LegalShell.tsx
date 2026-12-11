import Link from "next/link";

export function LegalShell({ title, backHref, children }: { title: string; backHref: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-neutral-100 px-4 py-10">
      <article className="mx-auto max-w-2xl space-y-4 rounded-3xl bg-white p-6 text-sm leading-relaxed text-neutral-700 shadow-sm ring-1 ring-neutral-200">
        <Link href={backHref} className="text-sm font-medium text-neutral-500 hover:text-neutral-900">
          ← Zur Speisekarte
        </Link>
        <h1 className="text-2xl font-extrabold text-neutral-900">{title}</h1>
        {children}
      </article>
    </div>
  );
}

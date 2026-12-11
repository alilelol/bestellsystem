"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type Props = {
  rid: string;
  restaurantName: string;
  shopUrl: string;
  kitchenUrl: string;
  isPlatform: boolean;
  userEmail: string;
  logout: () => Promise<void>;
};

const ITEMS = [
  { href: "", label: "Übersicht" },
  { href: "/bestellungen", label: "Bestellungen" },
  { href: "/speisekarte", label: "Speisekarte" },
  { href: "/aktionen", label: "Aktionen" },
  { href: "/oeffnungszeiten", label: "Öffnungszeiten" },
  { href: "/liefergebiete", label: "Liefergebiete" },
  { href: "/design", label: "Design" },
  { href: "/einstellungen", label: "Einstellungen" },
];

export function AdminNav({ rid, restaurantName, shopUrl, kitchenUrl, isPlatform, userEmail, logout }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const base = `/admin/${rid}`;

  const nav = (
    <nav className="flex flex-col gap-1">
      {ITEMS.map((item) => {
        const href = base + item.href;
        const active = item.href === "" ? pathname === base : pathname.startsWith(href);
        return (
          <Link
            key={item.href}
            href={href}
            onClick={() => setOpen(false)}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
          >
            {item.label}
          </Link>
        );
      })}
      <div className="my-3 border-t border-neutral-200" />
      <a href={shopUrl} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100">
        Shop ansehen ↗
      </a>
      <a href={kitchenUrl} target="_blank" rel="noreferrer" className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100">
        Küche öffnen ↗
      </a>
      {isPlatform && (
        <Link href="/admin/plattform" className="rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100">
          ← Alle Restaurants
        </Link>
      )}
      <div className="mt-3 border-t border-neutral-200 pt-3">
        <p className="truncate px-3 text-xs text-neutral-500">{userEmail}</p>
        <form action={logout}>
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-neutral-700 hover:bg-neutral-100">Abmelden</button>
        </form>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        <p className="truncate font-bold text-neutral-900">{restaurantName}</p>
        <button onClick={() => setOpen((o) => !o)} className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-semibold">
          {open ? "Schließen" : "Menü"}
        </button>
      </div>
      {open && <div className="border-b border-neutral-200 bg-white p-3 lg:hidden">{nav}</div>}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto border-r border-neutral-200 bg-white p-4 lg:block">
        <p className="mb-4 px-3 text-lg font-bold leading-tight text-neutral-900">{restaurantName}</p>
        {nav}
      </aside>
    </>
  );
}

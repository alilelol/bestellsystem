"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ALLERGENS, ADDITIVES } from "@/lib/allergens";
import { berlinNow, hoursText, nextOpeningText, WEEKDAYS } from "@/lib/hours";
import { euro } from "@/lib/money";
import { applyPromotions, deliveryFee, normalizePostcode, priceLine, PricingError, type PricedLine, type PromotionResult } from "@/lib/pricing";
import { getTheme, type Theme } from "@/lib/themes";
import type { ClosedDay, DeliveryZone, Menu, MenuItemWithOptions, OpeningHour, Promotion, PublicRestaurant } from "@/lib/types";
import { Checkout, type CheckoutData } from "./Checkout";
import { ItemDialog } from "./ItemDialog";
import { useCart, type CartLine } from "./useCart";

type Props = {
  restaurant: PublicRestaurant;
  menu: Menu;
  zones: DeliveryZone[];
  hours: OpeningHour[];
  closedDays: ClosedDay[];
  promotions: Promotion[];
  open: boolean;
  basePath: string;
};

export type CartTotals = { subtotal: number; discount: number; fee: number; total: number };

export function Shop({ restaurant, menu, zones, hours, closedDays, promotions, open, basePath }: Props) {
  const router = useRouter();
  const t = getTheme(restaurant.theme);
  const cart = useCart(restaurant.id, restaurant.offers_delivery ? "delivery" : "pickup");
  const [dialogItem, setDialogItem] = useState<MenuItemWithOptions | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [step, setStep] = useState<"cart" | "checkout">("cart");

  const accepting = open && !restaurant.orders_paused;
  const zone = zones.find((z) => z.postcode === normalizePostcode(cart.postcode));
  const activePromos = promotions.filter((p) => p.is_active).sort((a, b) => a.sort - b.sort);
  const firstOrderPromo = activePromos.find((p) => p.kind === "first_order_percent");

  // Price the cart; drop lines that no longer match the menu.
  const priced = useMemo(() => {
    const out: { line: CartLine; priced: PricedLine }[] = [];
    for (const line of cart.lines) {
      try {
        out.push({ line, priced: priceLine(menu, line) });
      } catch (e) {
        if (!(e instanceof PricingError)) throw e;
      }
    }
    return out;
  }, [cart.lines, menu]);

  const subtotal = priced.reduce((s, p) => s + p.priced.line_total_cents, 0);
  const baseFee = cart.mode === "delivery" && zone ? deliveryFee(zone, subtotal) : 0;
  // New-customer discount is checked on the server by phone number, so it is not counted here.
  const promo = applyPromotions(activePromos, menu, subtotal, baseFee, cart.mode, null);
  const totals: CartTotals = {
    subtotal,
    discount: promo.discount_cents,
    fee: promo.fee_cents,
    total: Math.max(0, subtotal - promo.discount_cents) + promo.fee_cents,
  };
  const count = priced.reduce((s, p) => s + p.line.quantity, 0);

  let blocker: string | null = null;
  const nextOpen = open ? null : nextOpeningText(hours, closedDays);
  if (!accepting)
    blocker = restaurant.orders_paused
      ? "Bestellungen sind gerade pausiert."
      : nextOpen
        ? `Gerade geschlossen – wir öffnen ${nextOpen}.`
        : "Gerade geschlossen.";
  else if (priced.length === 0) blocker = "Warenkorb ist leer.";
  else if (cart.mode === "delivery" && !cart.postcode) blocker = "Bitte Postleitzahl eingeben.";
  else if (cart.mode === "delivery" && !zone) blocker = `Wir liefern nicht nach ${cart.postcode}.`;
  else if (cart.mode === "delivery" && zone && subtotal < zone.min_order_cents)
    blocker = `Noch ${euro(zone.min_order_cents - subtotal)} bis zum Mindestbestellwert.`;

  const submit = async (d: CheckoutData): Promise<string | null> => {
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: restaurant.slug,
          type: cart.mode,
          payment_method: d.payment_method,
          customer: { name: d.name, phone: d.phone, email: d.email },
          address:
            cart.mode === "delivery"
              ? { street: d.street, house_number: d.house_number, postcode: d.postcode, city: d.city, note: d.address_note }
              : undefined,
          order_note: d.order_note,
          lines: priced.map((p) => ({
            item_id: p.line.item_id,
            quantity: p.line.quantity,
            option_ids: p.line.option_ids,
            note: p.line.note,
          })),
        }),
      });
      const json = await res.json();
      if (!json.ok) return json.error ?? "Bestellung fehlgeschlagen.";
      cart.clear();
      router.push(`${basePath}/bestellung/${json.orderId}`);
      return null;
    } catch {
      return "Keine Verbindung. Bitte nochmal versuchen.";
    }
  };

  const today = berlinNow().weekday;
  const cartPanel =
    step === "cart" ? (
      <CartView
        priced={priced}
        totals={totals}
        promo={promo}
        firstOrderTitle={firstOrderPromo?.title ?? null}
        mode={cart.mode}
        hasZone={Boolean(zone)}
        blocker={blocker}
        onQuantity={cart.setQuantity}
        onCheckout={() => setStep("checkout")}
      />
    ) : (
      <Checkout
        restaurant={restaurant}
        mode={cart.mode}
        postcode={cart.postcode}
        totals={totals}
        firstOrderTitle={firstOrderPromo?.title ?? null}
        submit={submit}
        onBack={() => setStep("cart")}
      />
    );

  return (
    <div style={{ ["--brand" as string]: restaurant.primary_color }} className={`min-h-dvh pb-28 lg:pb-0 ${t.page}`}>
      {restaurant.announcement && (
        <div className="bg-[var(--brand)] px-4 py-2 text-center text-sm font-semibold text-white">{restaurant.announcement}</div>
      )}

      <Header restaurant={restaurant} theme={t} accepting={accepting} todayHours={hoursText(hours, today)} nextOpen={nextOpen} />

      {activePromos.length > 0 && (
        <div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pt-4">
          {activePromos.map((p) => (
            <span key={p.id} className="rounded-full bg-[var(--brand)] px-3 py-1 text-sm font-semibold text-white shadow-sm">
              🎁 {p.title}
            </span>
          ))}
        </div>
      )}

      {/* Mode + postcode + categories */}
      <div className={`sticky top-0 z-30 mt-4 border-b backdrop-blur ${t.bar}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:py-3">
          {restaurant.offers_delivery && restaurant.offers_pickup && (
            <div className={`flex rounded-full p-1 text-sm font-semibold ${t.dark ? "bg-neutral-800" : "bg-neutral-100"}`}>
              {(["delivery", "pickup"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => cart.setMode(m)}
                  className={`rounded-full px-3 py-1.5 sm:px-4 sm:py-2 ${
                    cart.mode === m ? (t.dark ? "bg-neutral-950 text-white shadow" : "bg-white text-neutral-900 shadow") : t.muted
                  }`}
                >
                  {m === "delivery" ? "Lieferung" : "Abholung"}
                  <span className="ml-1 hidden font-normal opacity-70 sm:inline">
                    · ca. {m === "delivery" ? restaurant.delivery_minutes : restaurant.pickup_minutes} Min.
                  </span>
                </button>
              ))}
            </div>
          )}
          {cart.mode === "delivery" && (
            <label className={`flex items-center gap-2 text-sm ${t.text}`}>
              <span>PLZ</span>
              <input
                value={cart.postcode}
                onChange={(e) => cart.setPostcode(e.target.value.replace(/\D/g, "").slice(0, 5))}
                inputMode="numeric"
                placeholder={zones[0]?.postcode ?? "45130"}
                className="w-20 rounded-full border border-neutral-300 bg-white px-3 py-1.5 text-neutral-900"
              />
              {cart.postcode.length === 5 &&
                (zone ? (
                  <span className="text-xs sm:text-sm">
                    Mindestbestellwert {euro(zone.min_order_cents)} · Lieferung {zone.fee_cents ? euro(zone.fee_cents) : "kostenlos"}
                    {zone.free_from_cents !== null && zone.fee_cents > 0 ? ` (gratis ab ${euro(zone.free_from_cents)})` : ""}
                  </span>
                ) : (
                  <span className="font-medium text-red-500">Kein Liefergebiet</span>
                ))}
            </label>
          )}
        </div>
        <nav className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-2 text-sm sm:pb-3">
          {menu.categories
            .filter((c) => c.items.length > 0)
            .map((c) => (
              <a key={c.id} href={`#cat-${c.id}`} className={`shrink-0 rounded-full border px-3 py-1 font-medium ${t.chip}`}>
                {c.name}
              </a>
            ))}
        </nav>
      </div>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <main className="min-w-0 flex-1 space-y-8">
          {menu.categories
            .filter((c) => c.items.length > 0)
            .map((c) => (
              <section key={c.id} id={`cat-${c.id}`} className="scroll-mt-36">
                <h2 className={`text-2xl font-bold ${t.heading} ${t.title}`}>{c.name}</h2>
                {c.description && <p className={`text-sm ${t.text}`}>{c.description}</p>}
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {c.items.map((item) => (
                    <DishCard key={item.id} item={item} theme={t} onOpen={() => setDialogItem(item)} />
                  ))}
                </div>
              </section>
            ))}

          <ShopInfo restaurant={restaurant} hours={hours} basePath={basePath} theme={t} />
        </main>

        <aside className="hidden w-96 shrink-0 lg:block">
          <div className="sticky top-36 rounded-2xl bg-white p-5 text-neutral-900 shadow-sm ring-1 ring-neutral-200">{cartPanel}</div>
        </aside>
      </div>

      {count > 0 && !cartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-3 lg:hidden">
          <button onClick={() => setCartOpen(true)} className="flex w-full items-center justify-between rounded-full bg-[var(--brand)] px-6 py-4 font-semibold text-white shadow-lg">
            <span className="rounded-full bg-white/20 px-2.5 py-0.5">{count}</span>
            <span>Warenkorb ansehen</span>
            <span>{euro(totals.total)}</span>
          </button>
        </div>
      )}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 lg:hidden" onClick={() => setCartOpen(false)}>
          <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 text-neutral-900" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setCartOpen(false)} className="float-right -mr-2 -mt-1 rounded-full p-2 text-2xl leading-none text-neutral-500" aria-label="Schließen">
              ×
            </button>
            {cartPanel}
          </div>
        </div>
      )}

      {dialogItem && <ItemDialog item={dialogItem} onAdd={cart.add} onClose={() => setDialogItem(null)} />}
    </div>
  );
}

function Header({
  restaurant,
  theme: t,
  accepting,
  todayHours,
  nextOpen,
}: {
  restaurant: PublicRestaurant;
  theme: Theme;
  accepting: boolean;
  todayHours: string;
  nextOpen: string | null;
}) {
  const pill = t.dark || t.key === "klassisch" || t.key === "trattoria" || t.key === "street" ? "bg-black/25 text-white" : "bg-white/80 text-neutral-800 ring-1 ring-black/5";
  return (
    <header className={`relative overflow-hidden ${t.header}`}>
      {restaurant.cover_url && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={restaurant.cover_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/20" />
        </>
      )}
      <div className={`relative mx-auto flex max-w-6xl items-center gap-4 px-4 ${restaurant.cover_url ? "py-14 sm:py-20" : "py-8 sm:py-10"}`}>
        {restaurant.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={restaurant.logo_url} alt={`${restaurant.name} Logo`} className="h-16 w-16 shrink-0 rounded-2xl bg-white object-cover shadow-md sm:h-20 sm:w-20" />
        )}
        <div className="min-w-0">
          <h1 className={`text-3xl font-extrabold sm:text-4xl ${t.heading} ${restaurant.cover_url ? "text-white" : t.headerTitle}`}>{restaurant.name}</h1>
          {restaurant.tagline && <p className={`mt-1 ${restaurant.cover_url ? "text-white/90" : t.headerSub}`}>{restaurant.tagline}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className={`rounded-full px-3 py-1 font-semibold ${accepting ? "bg-white text-green-700" : "bg-black/40 text-white"}`}>
              {accepting ? "● Jetzt geöffnet" : restaurant.orders_paused ? "Bestellungen pausiert" : nextOpen ? `Geschlossen · öffnet ${nextOpen}` : "Geschlossen"}
            </span>
            <span className={`rounded-full px-3 py-1 ${restaurant.cover_url ? "bg-black/30 text-white" : pill}`}>Heute {todayHours}</span>
            <span className={`hidden rounded-full px-3 py-1 sm:inline ${restaurant.cover_url ? "bg-black/30 text-white" : pill}`}>
              {restaurant.street}, {restaurant.postcode} {restaurant.city}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

function DishCard({ item, theme: t, onOpen }: { item: MenuItemWithOptions; theme: Theme; onOpen: () => void }) {
  const fromPrice = item.option_groups.some((g) => g.options.some((o) => o.price_delta_cents > 0));
  return (
    <button
      disabled={!item.is_available}
      onClick={onOpen}
      className={`flex gap-3 rounded-2xl p-4 text-left transition hover:ring-2 hover:ring-[var(--brand)] disabled:opacity-50 ${t.card}`}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`font-semibold ${t.title}`}>
          {item.number && <span className={t.muted}>{item.number}. </span>}
          {item.name}
          {(item.allergens.length > 0 || item.additives.length > 0) && (
            <sup className={`ml-1 text-[10px] font-normal ${t.muted}`}>{[...item.allergens, ...item.additives].join(",")}</sup>
          )}
        </span>
        {item.description && <span className={`mt-1 text-sm ${t.text}`}>{item.description}</span>}
        <span className={`mt-auto pt-2 font-semibold ${t.title}`}>
          {fromPrice ? "ab " : ""}
          {euro(item.price_cents)}
          {!item.is_available && <span className={`ml-2 text-sm font-normal ${t.muted}`}>ausverkauft</span>}
        </span>
      </span>
      <span className="relative shrink-0">
        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image_url} alt="" className="h-24 w-24 rounded-xl object-cover" loading="lazy" />
        ) : null}
        <span
          className={`grid h-8 w-8 place-items-center rounded-full bg-[var(--brand)] text-lg leading-none text-white ${item.image_url ? "absolute -bottom-2 -right-2 shadow-md" : ""}`}
        >
          +
        </span>
      </span>
    </button>
  );
}

function ShopInfo({ restaurant, hours, basePath, theme: t }: { restaurant: PublicRestaurant; hours: OpeningHour[]; basePath: string; theme: Theme }) {
  return (
    <section className={`grid gap-6 rounded-2xl p-5 text-sm sm:grid-cols-2 ${t.card} ${t.text}`}>
      <div>
        <h3 className={`mb-2 font-semibold ${t.title}`}>Öffnungszeiten</h3>
        <dl className="space-y-1">
          {WEEKDAYS.map((d, i) => (
            <div key={d} className="flex justify-between gap-4">
              <dt>{d}</dt>
              <dd>{hoursText(hours, i + 1)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4">
          {restaurant.street}, {restaurant.postcode} {restaurant.city}
          <br />
          Tel. <a className="underline" href={`tel:${restaurant.phone.replace(/\s/g, "")}`}>{restaurant.phone}</a>
          {restaurant.instagram_url && (
            <>
              <br />
              <a className="underline" href={restaurant.instagram_url} target="_blank" rel="noreferrer">Instagram</a>
            </>
          )}
        </p>
      </div>
      <div>
        <h3 className={`mb-2 font-semibold ${t.title}`}>Allergene & Zusatzstoffe</h3>
        <p className="text-xs leading-relaxed">{Object.entries(ALLERGENS).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>
        <p className="mt-2 text-xs leading-relaxed">{Object.entries(ADDITIVES).map(([k, v]) => `${k} ${v}`).join(" · ")}</p>
        <p className="mt-4 space-x-4">
          <Link className="underline" href={`${basePath}/impressum`}>Impressum</Link>
          <Link className="underline" href={`${basePath}/datenschutz`}>Datenschutz</Link>
        </p>
      </div>
    </section>
  );
}

function CartView({
  priced,
  totals,
  promo,
  firstOrderTitle,
  mode,
  hasZone,
  blocker,
  onQuantity,
  onCheckout,
}: {
  priced: { line: CartLine; priced: PricedLine }[];
  totals: CartTotals;
  promo: PromotionResult;
  firstOrderTitle: string | null;
  mode: "delivery" | "pickup";
  hasZone: boolean;
  blocker: string | null;
  onQuantity: (key: string, q: number) => void;
  onCheckout: () => void;
}) {
  return (
    <div>
      <h2 className="mb-4 text-xl font-bold text-neutral-900">Warenkorb</h2>
      {priced.length === 0 ? (
        <p className="py-8 text-center text-neutral-500">Noch nichts ausgewählt.</p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {priced.map(({ line, priced: p }) => (
            <li key={line.key} className="py-3">
              <div className="flex justify-between gap-3">
                <span className="font-medium text-neutral-900">{p.item.name}</span>
                <span className="text-neutral-900">{euro(p.line_total_cents)}</span>
              </div>
              {p.options.length > 0 && <p className="text-xs text-neutral-500">{p.options.map((o) => o.name).join(", ")}</p>}
              {p.note && <p className="text-xs italic text-neutral-500">„{p.note}“</p>}
              <div className="mt-2 flex items-center gap-1">
                <button onClick={() => onQuantity(line.key, line.quantity - 1)} className="h-8 w-8 rounded-full border border-neutral-300 text-neutral-700" aria-label="Weniger">
                  −
                </button>
                <span className="w-8 text-center text-sm font-semibold text-neutral-900">{line.quantity}</span>
                <button onClick={() => onQuantity(line.key, Math.min(50, line.quantity + 1))} className="h-8 w-8 rounded-full border border-neutral-300 text-neutral-700" aria-label="Mehr">
                  +
                </button>
              </div>
            </li>
          ))}
          {promo.free_items.map((item) => (
            <li key={`free-${item.id}`} className="flex justify-between gap-3 py-3 text-green-700">
              <span className="font-medium">🎁 Gratis: {item.name}</span>
              <span>0,00 €</span>
            </li>
          ))}
        </ul>
      )}
      {priced.length > 0 && promo.upcoming.length > 0 && (
        <div className="mt-2 space-y-1">
          {promo.upcoming.slice(0, 2).map((u) => (
            <p key={u.title} className="rounded-lg bg-[var(--brand)]/10 px-3 py-1.5 text-xs font-medium text-neutral-800">
              Noch {euro(u.missing_cents)} bis: {u.title}
            </p>
          ))}
        </div>
      )}
      <div className="mt-4 space-y-1 border-t border-neutral-200 pt-4 text-sm text-neutral-700">
        <div className="flex justify-between">
          <span>Zwischensumme</span>
          <span>{euro(totals.subtotal)}</span>
        </div>
        {totals.discount > 0 && (
          <div className="flex justify-between text-green-700">
            <span>Rabatt</span>
            <span>−{euro(totals.discount)}</span>
          </div>
        )}
        {mode === "delivery" && (
          <div className="flex justify-between">
            <span>Liefergebühr</span>
            <span>{hasZone ? (totals.fee ? euro(totals.fee) : "kostenlos") : "–"}</span>
          </div>
        )}
        <div className="flex justify-between pt-1 text-base font-bold text-neutral-900">
          <span>Gesamt</span>
          <span>{euro(totals.total)}</span>
        </div>
        {firstOrderTitle && priced.length > 0 && (
          <p className="text-xs text-green-700">Neukunde? {firstOrderTitle} – wird beim Bestellen automatisch abgezogen.</p>
        )}
      </div>
      {blocker && priced.length > 0 && <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{blocker}</p>}
      <button
        disabled={Boolean(blocker)}
        onClick={onCheckout}
        className="mt-4 w-full rounded-full bg-[var(--brand)] px-5 py-3.5 font-semibold text-white disabled:opacity-40"
      >
        Zur Kasse
      </button>
    </div>
  );
}

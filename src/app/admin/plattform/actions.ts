"use server";
import { refresh } from "next/cache";
import { z } from "zod";
import { run, type ActionResult } from "@/lib/admin/guard";
import { generatePassword, hashPassword } from "@/lib/auth/password";
import { requirePlatform } from "@/lib/auth/session";
import { check, db } from "@/lib/data/supabase-client";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);

const createSchema = z.object({
  name: z.string().trim().min(1, "Name fehlt.").max(80),
  slug: z.string().trim().max(50).optional(),
  street: z.string().trim().min(1, "Straße fehlt.").max(120),
  postcode: z.string().trim().regex(/^\d{5}$/, "PLZ muss 5 Ziffern haben."),
  city: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(5, "Telefon fehlt.").max(40),
  owner_name: z.string().trim().max(80).optional(),
  owner_email: z.email("Ungültige E-Mail des Inhabers.").trim().toLowerCase(),
  copy_from_id: z.uuid().optional().nullable(),
});

export type CreateResult = ActionResult & { restaurantId?: string; email?: string; password?: string };

/** Creates a restaurant plus the owner's login. Optionally copies menu, groups, hours and zones from another restaurant. */
export async function createRestaurant(input: z.input<typeof createSchema>): Promise<CreateResult> {
  let extra: Pick<CreateResult, "restaurantId" | "email" | "password"> = {};
  const res = await run(async () => {
    await requirePlatform();
    const c = createSchema.parse(input);
    const slug = slugify(c.slug || c.name);
    if (!slug) throw new Error("Ungültige Shop-Adresse.");
    const taken = check(await db().from("restaurants").select("id").eq("slug", slug).maybeSingle());
    if (taken) throw new Error(`Die Adresse /r/${slug} ist schon vergeben.`);
    const emailTaken = check(await db().from("app_users").select("id").eq("email", c.owner_email).maybeSingle());
    if (emailTaken) throw new Error("Für diese E-Mail gibt es schon ein Konto.");

    const r = check(
      await db()
        .from("restaurants")
        .insert({ name: c.name, slug, street: c.street, postcode: c.postcode, city: c.city, phone: c.phone, legal_owner: c.owner_name || null })
        .select("id")
        .single(),
    ) as { id: string };

    if (c.copy_from_id) await copyRestaurantData(c.copy_from_id, r.id);

    const password = generatePassword();
    check(
      await db()
        .from("app_users")
        .insert({ email: c.owner_email, name: c.owner_name || null, role: "owner", restaurant_id: r.id, password_hash: await hashPassword(password) }),
    );
    extra = { restaurantId: r.id, email: c.owner_email, password };
    refresh();
  });
  return { ...res, ...extra };
}

async function copyRestaurantData(fromId: string, toId: string) {
  const sel = async <T>(table: string, column = "restaurant_id", value: string | string[] = fromId) => {
    const q = db().from(table).select("*");
    return ((Array.isArray(value) ? check(await q.in(column, value)) : check(await q.eq(column, value))) ?? []) as T[];
  };
  type Row = Record<string, unknown> & { id: string };
  const [cats, items, groups, hours, zones] = await Promise.all([
    sel<Row>("menu_categories"),
    sel<Row>("menu_items"),
    sel<Row>("option_groups"),
    sel<Row>("opening_hours"),
    sel<Row>("delivery_zones"),
  ]);
  const options = groups.length ? await sel<Row>("options", "group_id", groups.map((g) => g.id)) : [];
  const links = items.length ? await sel<Row & { item_id: string; group_id: string }>("item_option_groups", "item_id", items.map((i) => i.id)) : [];

  const newId = new Map<string, string>();
  const remap = (rows: Row[]): Row[] =>
    rows.map(({ id, ...rest }) => {
      const nid = crypto.randomUUID();
      newId.set(id, nid);
      return { ...rest, id: nid, restaurant_id: toId };
    });
  const withoutId = <T extends { id: string }>(row: T) => {
    const copy: Record<string, unknown> = { ...row };
    delete copy.id;
    return copy;
  };
  const catsN = remap(cats);
  const groupsN = remap(groups);
  const itemsN = remap(items).map((i) => ({ ...i, category_id: newId.get(i.category_id as string) }));
  if (catsN.length) check(await db().from("menu_categories").insert(catsN));
  if (groupsN.length) check(await db().from("option_groups").insert(groupsN));
  if (itemsN.length) check(await db().from("menu_items").insert(itemsN));
  if (options.length)
    check(await db().from("options").insert(options.map((o) => ({ ...withoutId(o), group_id: newId.get(o.group_id as string) }))));
  if (links.length)
    check(
      await db()
        .from("item_option_groups")
        .insert(links.map((l) => ({ item_id: newId.get(l.item_id), group_id: newId.get(l.group_id), sort: l.sort }))),
    );
  if (hours.length) check(await db().from("opening_hours").insert(hours.map((h) => ({ ...withoutId(h), restaurant_id: toId }))));
  if (zones.length) check(await db().from("delivery_zones").insert(zones.map((z) => ({ ...withoutId(z), restaurant_id: toId }))));
}

export async function setRestaurantActive(id: string, active: boolean): Promise<ActionResult> {
  return run(async () => {
    await requirePlatform();
    check(await db().from("restaurants").update({ is_active: Boolean(active) }).eq("id", z.uuid().parse(id)));
    refresh();
  });
}

export async function setCustomDomain(id: string, domain: string): Promise<ActionResult> {
  return run(async () => {
    await requirePlatform();
    const d = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
    if (d && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) throw new Error("Ungültige Domain, z. B. pizzeria-marco.de");
    check(await db().from("restaurants").update({ custom_domain: d || null }).eq("id", z.uuid().parse(id)));
    refresh();
    return d ? `Domain ${d} gespeichert. Jetzt in Vercel hinzufügen und DNS setzen.` : "Domain entfernt.";
  });
}

/** Sets a new random password for a user and returns it once. */
export async function resetPassword(userId: string): Promise<ActionResult & { password?: string }> {
  let password: string | undefined;
  const res = await run(async () => {
    const me = await requirePlatform();
    if (me.id === userId) throw new Error("Dein eigenes Passwort änderst du in den Einstellungen.");
    password = generatePassword();
    check(await db().from("app_users").update({ password_hash: await hashPassword(password) }).eq("id", z.uuid().parse(userId)));
  });
  return { ...res, password };
}

const teamSchema = z.object({ name: z.string().trim().min(1).max(80), email: z.email().trim().toLowerCase() });

export async function addTeamMember(input: z.input<typeof teamSchema>): Promise<ActionResult & { password?: string }> {
  let password: string | undefined;
  const res = await run(async () => {
    await requirePlatform();
    const t = teamSchema.parse(input);
    const taken = check(await db().from("app_users").select("id").eq("email", t.email).maybeSingle());
    if (taken) throw new Error("Für diese E-Mail gibt es schon ein Konto.");
    password = generatePassword();
    check(await db().from("app_users").insert({ ...t, role: "platform", password_hash: await hashPassword(password) }));
    refresh();
  });
  return { ...res, password };
}

export async function setLeadStatus(id: string, status: string): Promise<ActionResult> {
  return run(async () => {
    await requirePlatform();
    const s = z.enum(["neu", "kontaktiert", "vorschau", "kunde", "abgesagt"]).parse(status);
    check(await db().from("leads").update({ status: s }).eq("id", z.uuid().parse(id)));
    refresh();
  });
}

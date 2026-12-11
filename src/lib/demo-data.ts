// Demo restaurant used in demo mode (no Supabase keys) and as the SQL seed.
// Fictional business for sales previews and testing.
import type {
  ClosedDay,
  DeliveryZone,
  ItemOptionGroup,
  Promotion,
  MenuCategory,
  MenuItem,
  OpeningHour,
  Option,
  OptionGroup,
  Restaurant,
} from "./types";

/** Stable UUIDs so the SQL seed and demo mode match. */
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const DEMO_RESTAURANT_ID = id(1);

export const demoRestaurants: Restaurant[] = [
  {
    id: DEMO_RESTAURANT_ID,
    slug: "demo-pizzeria",
    name: "Pizzeria Da Marco",
    tagline: "Steinofenpizza & Pasta – geliefert in Essen",
    street: "Musterstraße 12",
    postcode: "45130",
    city: "Essen",
    phone: "0201 1234567",
    email: "bestellung@example.com",
    primary_color: "#c0392b",
    logo_url: null,
    cover_url: null,
    custom_domain: null,
    offers_delivery: true,
    offers_pickup: true,
    pickup_minutes: 20,
    delivery_minutes: 45,
    orders_paused: false,
    accepts_cash: true,
    accepts_card_on_delivery: true,
    kitchen_token: "demo-kueche",
    is_active: true,
    legal_owner: "Marco Beispiel (Demo)",
    legal_vat_id: null,
    theme: "klassisch",
    announcement: "Neu: Jetzt direkt bei uns bestellen – ohne Lieferportal!",
    instagram_url: null,
  },
];

const R = DEMO_RESTAURANT_ID;

export const demoOpeningHours: OpeningHour[] = [
  ...[1, 2, 3, 4].map((d, i) => ({ id: id(100 + i), restaurant_id: R, weekday: d, opens: "11:30", closes: "22:30" })),
  ...[5, 6].map((d, i) => ({ id: id(110 + i), restaurant_id: R, weekday: d, opens: "11:30", closes: "23:30" })),
  { id: id(120), restaurant_id: R, weekday: 7, opens: "12:00", closes: "22:00" },
];

export const demoClosedDays: ClosedDay[] = [];

export const demoDeliveryZones: DeliveryZone[] = [
  { id: id(200), restaurant_id: R, postcode: "45130", min_order_cents: 1200, fee_cents: 0, free_from_cents: null },
  { id: id(201), restaurant_id: R, postcode: "45128", min_order_cents: 1200, fee_cents: 100, free_from_cents: 2500 },
  { id: id(202), restaurant_id: R, postcode: "45131", min_order_cents: 1200, fee_cents: 150, free_from_cents: 2500 },
  { id: id(203), restaurant_id: R, postcode: "45127", min_order_cents: 1500, fee_cents: 200, free_from_cents: 3000 },
  { id: id(204), restaurant_id: R, postcode: "45133", min_order_cents: 1500, fee_cents: 250, free_from_cents: 3000 },
  { id: id(205), restaurant_id: R, postcode: "45136", min_order_cents: 1500, fee_cents: 200, free_from_cents: 3000 },
];

const CAT = { pizza: id(300), pasta: id(301), salat: id(302), snacks: id(303), dessert: id(304), drinks: id(305) };

export const demoCategories: MenuCategory[] = [
  { id: CAT.pizza, restaurant_id: R, name: "Pizza", description: "Aus dem Steinofen, mit Tomatensauce und Mozzarella", sort: 1 },
  { id: CAT.pasta, restaurant_id: R, name: "Pasta", description: null, sort: 2 },
  { id: CAT.salat, restaurant_id: R, name: "Salate", description: "Mit Brot", sort: 3 },
  { id: CAT.snacks, restaurant_id: R, name: "Snacks", description: null, sort: 4 },
  { id: CAT.dessert, restaurant_id: R, name: "Desserts", description: null, sort: 5 },
  { id: CAT.drinks, restaurant_id: R, name: "Getränke", description: "zzgl. Pfand", sort: 6 },
];

const G = { size: id(400), extras: id(401), dressing: id(402), pasta: id(403), drinkSize: id(404) };

export const demoOptionGroups: OptionGroup[] = [
  { id: G.size, restaurant_id: R, name: "Größe", min_select: 1, max_select: 1, sort: 1 },
  { id: G.extras, restaurant_id: R, name: "Extra-Zutaten", min_select: 0, max_select: 6, sort: 2 },
  { id: G.dressing, restaurant_id: R, name: "Dressing", min_select: 1, max_select: 1, sort: 1 },
  { id: G.pasta, restaurant_id: R, name: "Nudelsorte", min_select: 1, max_select: 1, sort: 1 },
  { id: G.drinkSize, restaurant_id: R, name: "Getränkegröße", min_select: 1, max_select: 1, sort: 1 },
];

let optN = 500;
const opt = (group_id: string, name: string, price_delta_cents: number, is_default = false, sort = 0): Option => ({
  id: id(optN++),
  group_id,
  name,
  price_delta_cents,
  is_default,
  sort,
});

export const demoOptions: Option[] = [
  opt(G.size, "Klein Ø 26 cm", 0, true, 1),
  opt(G.size, "Groß Ø 32 cm", 250, false, 2),
  opt(G.size, "Familie Ø 40 cm", 700, false, 3),
  opt(G.extras, "Extra Käse", 100, false, 1),
  opt(G.extras, "Salami", 150, false, 2),
  opt(G.extras, "Schinken", 150, false, 3),
  opt(G.extras, "Champignons", 100, false, 4),
  opt(G.extras, "Zwiebeln", 80, false, 5),
  opt(G.extras, "Oliven", 100, false, 6),
  opt(G.extras, "Jalapeños", 100, false, 7),
  opt(G.extras, "Knoblauch", 50, false, 8),
  opt(G.dressing, "Joghurt-Dressing", 0, true, 1),
  opt(G.dressing, "Essig & Öl", 0, false, 2),
  opt(G.dressing, "Cocktail-Dressing", 0, false, 3),
  opt(G.pasta, "Spaghetti", 0, true, 1),
  opt(G.pasta, "Penne", 0, false, 2),
  opt(G.pasta, "Tagliatelle", 0, false, 3),
  opt(G.drinkSize, "0,33 l Dose", 0, true, 1),
  opt(G.drinkSize, "1,0 l Flasche", 150, false, 2),
];

let itemN = 600;
type ItemSpec = [category: string, number: string, name: string, description: string | null, price: number, allergens: string[], additives: string[]];
const items: ItemSpec[] = [
  [CAT.pizza, "1", "Pizza Margherita", "Tomatensauce, Mozzarella, Basilikum", 750, ["A", "G"], []],
  [CAT.pizza, "2", "Pizza Salami", "Rindersalami", 850, ["A", "G"], ["2", "3"]],
  [CAT.pizza, "3", "Pizza Prosciutto", "Hinterschinken", 850, ["A", "G"], ["2", "3"]],
  [CAT.pizza, "4", "Pizza Funghi", "Frische Champignons", 850, ["A", "G"], []],
  [CAT.pizza, "5", "Pizza Tonno", "Thunfisch, Zwiebeln", 950, ["A", "D", "G"], []],
  [CAT.pizza, "6", "Pizza Diavolo", "Scharfe Salami, Peperoni, Jalapeños", 950, ["A", "G"], ["2", "3"]],
  [CAT.pizza, "7", "Pizza Vegetaria", "Paprika, Zucchini, Champignons, Oliven", 950, ["A", "G"], ["5"]],
  [CAT.pizza, "8", "Pizza Hawaii", "Hinterschinken, Ananas", 900, ["A", "G"], ["2", "3"]],
  [CAT.pasta, "20", "Pasta Bolognese", "Hackfleischsauce vom Rind", 950, ["A", "C", "I"], []],
  [CAT.pasta, "21", "Pasta Carbonara", "Speck, Ei, Sahne, Parmesan", 1050, ["A", "C", "G"], ["2"]],
  [CAT.pasta, "22", "Pasta Arrabbiata", "Scharfe Tomatensauce, Knoblauch", 900, ["A"], []],
  [CAT.salat, "30", "Gemischter Salat", "Eisberg, Tomate, Gurke, Mais", 650, [], []],
  [CAT.salat, "31", "Thunfischsalat", "Gemischter Salat mit Thunfisch und Ei", 850, ["C", "D"], []],
  [CAT.snacks, "40", "Pizzabrötchen (6 Stk.)", "Mit Kräuterdip", 450, ["A", "G"], []],
  [CAT.snacks, "41", "Knoblauchbrot", null, 400, ["A", "G"], []],
  [CAT.dessert, "50", "Tiramisu", "Hausgemacht", 450, ["A", "C", "G"], []],
  [CAT.drinks, "60", "Coca-Cola", null, 250, [], ["1", "11"]],
  [CAT.drinks, "61", "Fanta Orange", null, 250, [], ["1"]],
  [CAT.drinks, "62", "Mineralwasser", null, 200, [], []],
];

export const demoItems: MenuItem[] = items.map(([category_id, number, name, description, price_cents, allergens, additives], i) => ({
  id: id(itemN++),
  restaurant_id: R,
  category_id,
  number,
  name,
  description,
  price_cents,
  image_url: null,
  allergens,
  additives,
  is_available: true,
  sort: i,
}));

export const demoItemOptionGroups: ItemOptionGroup[] = demoItems.flatMap((item) => {
  if (item.category_id === CAT.pizza)
    return [
      { item_id: item.id, group_id: G.size, sort: 1 },
      { item_id: item.id, group_id: G.extras, sort: 2 },
    ];
  if (item.category_id === CAT.pasta) return [{ item_id: item.id, group_id: G.pasta, sort: 1 }];
  if (item.category_id === CAT.salat) return [{ item_id: item.id, group_id: G.dressing, sort: 1 }];
  if (item.category_id === CAT.drinks && item.name !== "Mineralwasser")
    return [{ item_id: item.id, group_id: G.drinkSize, sort: 1 }];
  return [];
});

export const demoPromotions: Promotion[] = [
  { id: id(700), restaurant_id: R, kind: "first_order_percent", title: "10 % auf deine erste Bestellung", min_order_cents: 0, percent: 10, free_item_id: null, is_active: true, sort: 1 },
  { id: id(701), restaurant_id: R, kind: "free_item", title: "Gratis Pizzabrötchen ab 30 €", min_order_cents: 3000, percent: null, free_item_id: id(613), is_active: true, sort: 2 },
];

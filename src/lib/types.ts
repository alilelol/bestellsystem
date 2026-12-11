// Shared data types. Money is always in cents.

export type Restaurant = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  street: string;
  postcode: string;
  city: string;
  phone: string;
  email: string | null;
  primary_color: string;
  logo_url: string | null;
  cover_url: string | null;
  custom_domain: string | null;
  offers_delivery: boolean;
  offers_pickup: boolean;
  pickup_minutes: number;
  delivery_minutes: number;
  orders_paused: boolean;
  accepts_cash: boolean;
  accepts_card_on_delivery: boolean;
  kitchen_token: string;
  is_active: boolean;
  legal_owner: string | null;
  legal_vat_id: string | null;
  theme: string;
  announcement: string | null;
  instagram_url: string | null;
};

/** Restaurant without secrets, safe to send to the browser. */
export type PublicRestaurant = Omit<Restaurant, "kitchen_token">;

export type OpeningHour = {
  id: string;
  restaurant_id: string;
  weekday: number; // 1 = Monday ... 7 = Sunday
  opens: string; // "11:00"
  closes: string; // "22:30"
};

export type ClosedDay = {
  id: string;
  restaurant_id: string;
  day: string; // "2026-12-24"
  reason: string | null;
};

export type DeliveryZone = {
  id: string;
  restaurant_id: string;
  postcode: string;
  min_order_cents: number;
  fee_cents: number;
  free_from_cents: number | null;
};

export type MenuCategory = {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  sort: number;
};

export type MenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string;
  number: string | null;
  name: string;
  description: string | null;
  price_cents: number;
  image_url: string | null;
  allergens: string[];
  additives: string[];
  is_available: boolean;
  sort: number;
};

export type OptionGroup = {
  id: string;
  restaurant_id: string;
  name: string;
  min_select: number;
  max_select: number;
  sort: number;
};

export type Option = {
  id: string;
  group_id: string;
  name: string;
  price_delta_cents: number;
  is_default: boolean;
  sort: number;
};

export type ItemOptionGroup = {
  item_id: string;
  group_id: string;
  sort: number;
};

/** Everything the shop page needs, already sorted. */
export type Menu = {
  categories: (MenuCategory & { items: MenuItemWithOptions[] })[];
};

export type MenuItemWithOptions = MenuItem & {
  option_groups: (OptionGroup & { options: Option[] })[];
};

export type OrderStatus = "new" | "accepted" | "rejected" | "on_the_way" | "done";
export type OrderType = "delivery" | "pickup";
export type PaymentMethod = "cash" | "card_on_delivery" | "online";
export type PaymentStatus = "unpaid" | "paid" | "refunded";

export type OrderItemOption = {
  group: string;
  name: string;
  price_delta_cents: number;
};

export type OrderItem = {
  id: string;
  order_id: string;
  item_id: string | null;
  name: string;
  quantity: number;
  unit_price_cents: number;
  options: OrderItemOption[];
  note: string | null;
  line_total_cents: number;
};

export type Order = {
  id: string;
  restaurant_id: string;
  number: number;
  status: OrderStatus;
  type: OrderType;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  street: string | null;
  house_number: string | null;
  postcode: string | null;
  city: string | null;
  address_note: string | null;
  order_note: string | null;
  subtotal_cents: number;
  delivery_fee_cents: number;
  total_cents: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  eta_minutes: number | null;
  reject_reason: string | null;
  driver_token: string;
  created_at: string;
  accepted_at: string | null;
  discount_cents: number;
  promotion_titles: string[];
  customer_phone_digits: string | null;
};

export type OrderWithItems = Order & { items: OrderItem[] };

/** What the browser sends when placing an order. Prices are recomputed on the server. */
export type CartLineInput = {
  item_id: string;
  quantity: number;
  option_ids: string[];
  note?: string;
};

export type PromotionKind = "percent_off" | "first_order_percent" | "free_delivery" | "free_item";

export type Promotion = {
  id: string;
  restaurant_id: string;
  kind: PromotionKind;
  title: string;
  min_order_cents: number;
  percent: number | null;
  free_item_id: string | null;
  is_active: boolean;
  sort: number;
};

export type AppUser = {
  id: string;
  email: string;
  name: string | null;
  password_hash: string;
  role: "platform" | "owner";
  restaurant_id: string | null;
  created_at: string;
  last_login_at: string | null;
};

export type LeadStatus = "neu" | "kontaktiert" | "vorschau" | "kunde" | "abgesagt";

export type Lead = {
  id: string;
  restaurant_name: string;
  contact_name: string;
  phone: string;
  email: string | null;
  city: string | null;
  menu_link: string | null;
  message: string | null;
  status: LeadStatus;
  created_at: string;
};

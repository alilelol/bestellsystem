-- Bestellsystem: initial schema
-- All money amounts are stored in cents (integer).

create extension if not exists pgcrypto;

-- Restaurants ---------------------------------------------------------------
create table restaurants (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  name            text not null,
  tagline         text,
  street          text not null,
  postcode        text not null,
  city            text not null,
  phone           text not null,
  email           text,
  primary_color   text not null default '#c0392b',
  logo_url        text,
  cover_url       text,
  custom_domain   text unique,
  offers_delivery boolean not null default true,
  offers_pickup   boolean not null default true,
  pickup_minutes  int not null default 20,
  delivery_minutes int not null default 45,
  orders_paused   boolean not null default false,
  accepts_cash    boolean not null default true,
  accepts_card_on_delivery boolean not null default true,
  kitchen_token   text not null unique default encode(gen_random_bytes(24), 'hex'),
  is_active       boolean not null default true,
  -- legal info shown in the shop's Impressum
  legal_owner     text,
  legal_vat_id    text,
  created_at      timestamptz not null default now()
);

-- weekday: 1 = Monday ... 7 = Sunday (ISO). Several rows per day allowed (lunch break).
create table opening_hours (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  weekday       int not null check (weekday between 1 and 7),
  opens         time not null,
  closes        time not null
);
create index on opening_hours (restaurant_id);

create table closed_days (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  day           date not null,
  reason        text,
  unique (restaurant_id, day)
);

create table delivery_zones (
  id               uuid primary key default gen_random_uuid(),
  restaurant_id    uuid not null references restaurants(id) on delete cascade,
  postcode         text not null,
  min_order_cents  int not null default 1200,
  fee_cents        int not null default 0,
  free_from_cents  int,
  unique (restaurant_id, postcode)
);

-- Menu -----------------------------------------------------------------------
create table menu_categories (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name          text not null,
  description   text,
  sort          int not null default 0
);
create index on menu_categories (restaurant_id);

create table menu_items (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  category_id   uuid not null references menu_categories(id) on delete cascade,
  number        text,                 -- menu number printed on the flyer, e.g. "12"
  name          text not null,
  description   text,
  price_cents   int not null check (price_cents >= 0),
  image_url     text,
  allergens     text[] not null default '{}',  -- LMIV codes, e.g. {A,G}
  additives     text[] not null default '{}',  -- e.g. {1,3}
  is_available  boolean not null default true,
  sort          int not null default 0
);
create index on menu_items (restaurant_id);

-- e.g. "Größe" (single, required) or "Extras" (multi, max 5)
create table option_groups (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name          text not null,
  min_select    int not null default 0,
  max_select    int not null default 1,
  sort          int not null default 0
);

create table options (
  id               uuid primary key default gen_random_uuid(),
  group_id         uuid not null references option_groups(id) on delete cascade,
  name             text not null,
  price_delta_cents int not null default 0,
  is_default       boolean not null default false,
  sort             int not null default 0
);
create index on options (group_id);

create table item_option_groups (
  item_id  uuid not null references menu_items(id) on delete cascade,
  group_id uuid not null references option_groups(id) on delete cascade,
  sort     int not null default 0,
  primary key (item_id, group_id)
);

-- Orders ---------------------------------------------------------------------
create type order_status as enum ('new', 'accepted', 'rejected', 'on_the_way', 'done');
create type order_type as enum ('delivery', 'pickup');
create type payment_method as enum ('cash', 'card_on_delivery', 'online');
create type payment_status as enum ('unpaid', 'paid', 'refunded');

create table orders (
  id                uuid primary key default gen_random_uuid(),
  restaurant_id     uuid not null references restaurants(id) on delete cascade,
  number            int not null,
  status            order_status not null default 'new',
  type              order_type not null,
  customer_name     text not null,
  customer_phone    text not null,
  customer_email    text,
  street            text,
  house_number      text,
  postcode          text,
  city              text,
  address_note      text,
  order_note        text,
  subtotal_cents    int not null,
  delivery_fee_cents int not null default 0,
  total_cents       int not null,
  payment_method    payment_method not null,
  payment_status    payment_status not null default 'unpaid',
  eta_minutes       int,
  reject_reason     text,
  driver_token      text not null unique default encode(gen_random_bytes(16), 'hex'),
  created_at        timestamptz not null default now(),
  accepted_at       timestamptz,
  unique (restaurant_id, number)
);
create index on orders (restaurant_id, created_at desc);

create table order_items (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references orders(id) on delete cascade,
  item_id         uuid references menu_items(id) on delete set null,
  name            text not null,       -- snapshot at order time
  quantity        int not null check (quantity > 0),
  unit_price_cents int not null,       -- base + options
  options         jsonb not null default '[]',  -- [{group, name, price_delta_cents}]
  note            text,
  line_total_cents int not null
);
create index on order_items (order_id);

-- Running order number per restaurant, assigned atomically on insert.
create or replace function assign_order_number() returns trigger
language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.restaurant_id::text));
  select coalesce(max(number), 0) + 1 into new.number
    from orders where restaurant_id = new.restaurant_id;
  return new;
end $$;

create trigger orders_number before insert on orders
  for each row when (new.number is null or new.number = 0)
  execute function assign_order_number();

-- Row level security ---------------------------------------------------------
-- The public (anon key) may only read active restaurants and their menus.
-- Orders are written and read only by the server with the service role key.
alter table restaurants        enable row level security;
alter table opening_hours      enable row level security;
alter table closed_days        enable row level security;
alter table delivery_zones     enable row level security;
alter table menu_categories    enable row level security;
alter table menu_items         enable row level security;
alter table option_groups      enable row level security;
alter table options            enable row level security;
alter table item_option_groups enable row level security;
alter table orders             enable row level security;
alter table order_items        enable row level security;

-- No public policies: the app reads everything server-side with the service role,
-- so the kitchen token, legal data and orders never reach the browser via the anon key.

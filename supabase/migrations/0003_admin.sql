-- Admin panel, designs, promotions, preview requests

-- Logins for restaurant owners and for the platform team (Ali, Colin).
create table app_users (
  id             uuid primary key default gen_random_uuid(),
  email          text not null unique,          -- stored lowercase
  name           text,
  password_hash  text not null,                 -- scrypt$<salt>$<hash>
  role           text not null default 'owner' check (role in ('platform', 'owner')),
  restaurant_id  uuid references restaurants(id) on delete cascade,
  created_at     timestamptz not null default now(),
  last_login_at  timestamptz,
  check (role = 'platform' or restaurant_id is not null)
);

-- Shop design
alter table restaurants add column theme text not null default 'klassisch';
alter table restaurants add column announcement text;     -- banner on top of the shop
alter table restaurants add column instagram_url text;

-- Automatic promotions, applied without a code
create table promotions (
  id               uuid primary key default gen_random_uuid(),
  restaurant_id    uuid not null references restaurants(id) on delete cascade,
  kind             text not null check (kind in ('percent_off', 'first_order_percent', 'free_delivery', 'free_item')),
  title            text not null,
  min_order_cents  int not null default 0,
  percent          int check (percent between 1 and 50),
  free_item_id     uuid references menu_items(id) on delete set null,
  is_active        boolean not null default true,
  sort             int not null default 0,
  created_at       timestamptz not null default now()
);
create index on promotions (restaurant_id);

alter table orders add column discount_cents int not null default 0;
alter table orders add column promotion_titles text[] not null default '{}';
alter table orders add column customer_phone_digits text;
create index on orders (restaurant_id, customer_phone_digits);

-- "Kostenlose Vorschau" requests from the company website
create table leads (
  id               uuid primary key default gen_random_uuid(),
  restaurant_name  text not null,
  contact_name     text not null,
  phone            text not null,
  email            text,
  city             text,
  menu_link        text,
  message          text,
  status           text not null default 'neu' check (status in ('neu', 'kontaktiert', 'vorschau', 'kunde', 'abgesagt')),
  created_at       timestamptz not null default now()
);

alter table app_users  enable row level security;
alter table promotions enable row level security;
alter table leads      enable row level security;

grant all on app_users, promotions, leads to service_role;

-- Failed logins, to slow down password guessing
create table login_attempts (
  id          bigint generated always as identity primary key,
  email       text not null,
  created_at  timestamptz not null default now()
);
create index on login_attempts (email, created_at desc);
alter table login_attempts enable row level security;
grant all on login_attempts to service_role;

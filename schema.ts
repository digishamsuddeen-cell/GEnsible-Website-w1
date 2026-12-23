// Plain Postgres. Safe to run repeatedly: every statement is idempotent.
export const SCHEMA = /* sql */ `
create table if not exists categories (
  id int generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text not null default '',
  sort int not null default 0,
  visible boolean not null default true
);
create table if not exists products (
  id int generated always as identity primary key,
  slug text not null unique,
  name text not null,
  description text not null default '',
  details text not null default '',
  category_id int references categories(id) on delete set null,
  gender text not null default 'unisex' check (gender in ('men','women','unisex')),
  regular_price int not null check (regular_price > 0),
  sale_price int check (sale_price is null or (sale_price > 0 and sale_price < regular_price)),
  is_featured boolean not null default false,
  is_trending boolean not null default false,
  is_new boolean not null default false,
  is_limited boolean not null default false,
  published boolean not null default false,
  sold_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists product_colors (
  id int generated always as identity primary key,
  product_id int not null references products(id) on delete cascade,
  name text not null,
  hex text not null default '#111111',
  sort int not null default 0,
  unique (product_id, name)
);
create table if not exists product_images (
  id int generated always as identity primary key,
  product_id int not null references products(id) on delete cascade,
  color_id int references product_colors(id) on delete set null,
  url text not null,
  alt text not null default '',
  sort int not null default 0
);
create table if not exists variants (
  id int generated always as identity primary key,
  product_id int not null references products(id) on delete cascade,
  color_id int not null references product_colors(id) on delete cascade,
  size text not null,
  sku text not null unique,
  stock int not null default 0 check (stock >= 0),
  unique (color_id, size)
);
create index if not exists images_product on product_images(product_id, sort);
create index if not exists variants_product on variants(product_id);

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
create table if not exists discount_codes (
  id int generated always as identity primary key,
  code text not null unique,
  kind text not null check (kind in ('percent','fixed')),
  amount int not null check (amount > 0),
  min_subtotal int not null default 0,
  max_uses int,
  used int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists orders (
  id text primary key,
  access_token text not null,
  idempotency_key text not null unique,
  name text not null, phone text not null, email text not null,
  address text not null, landmark text not null default '',
  city text not null, state text not null, pin text not null,
  subtotal int not null, discount int not null default 0, discount_code text,
  shipping int not null default 0, total int not null,
  payment_method text not null check (payment_method in ('cod','razorpay')),
  payment_status text not null check (payment_status in ('Due on delivery','Awaiting payment','Paid','Failed','Refunded')),
  status text not null default 'Pending' check (status in ('Pending','Confirmed','Packed','Shipped','Delivered','Cancelled')),
  razorpay_order_id text unique, razorpay_payment_id text,
  courier text not null default '', tracking_number text not null default '', tracking_url text not null default '',
  internal_note text not null default '',
  stock_held boolean not null default true,
  created_at timestamptz not null default now(),
  placed_at timestamptz,
  rev int not null default 1,
  synced_rev int not null default 0,
  sheet_attempts int not null default 0,
  sheet_error text,
  sheet_synced_at timestamptz,
  sheet_next_at timestamptz not null default now(),
  sheet_lock_until timestamptz
);
create index if not exists orders_placed on orders(placed_at desc);
create table if not exists order_items (
  id int generated always as identity primary key,
  order_id text not null references orders(id) on delete cascade,
  product_id int references products(id) on delete set null,
  variant_id int references variants(id) on delete set null,
  name text not null, sku text not null, size text not null, color text not null,
  price int not null, qty int not null check (qty > 0), image text not null default ''
);
create index if not exists items_order on order_items(order_id);
create table if not exists order_events (
  id int generated always as identity primary key,
  order_id text not null references orders(id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now()
);
create table if not exists admin_users (
  id int generated always as identity primary key,
  username text not null unique,
  password_hash text not null,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists admin_sessions (
  token_hash text primary key,
  user_id int not null references admin_users(id) on delete cascade,
  expires_at timestamptz not null
);
create table if not exists rate_limits (
  key text primary key,
  count int not null,
  reset_at timestamptz not null
);
create table if not exists subscribers (
  id int generated always as identity primary key,
  email text not null,
  topic text not null default 'newsletter',
  created_at timestamptz not null default now(),
  unique (email, topic)
);
`;

// Supabase exposes the public schema over its REST API. RLS with no policies closes
// that door; this app connects as the table owner, which is not subject to RLS.
export const TABLES = [
  "categories", "products", "product_colors", "product_images", "variants", "settings", "discount_codes", "orders",
  "order_items", "order_events", "admin_users", "admin_sessions", "rate_limits", "subscribers",
];
export const LOCKDOWN = TABLES.map((t) => `alter table ${t} enable row level security;`).join("\n");

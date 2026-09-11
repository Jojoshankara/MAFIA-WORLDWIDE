-- ============================================================
-- MAFIA WORLDWIDE — core schema
--
-- What lives here is everything that must look the same to every
-- visitor: the catalogue, the carousel, the site's copy, and the
-- orders. What deliberately does NOT live here is the cart, the
-- wishlist, the theme and the recently-viewed list — those are
-- per-device by nature and belong in the browser.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- shared helpers ----------

-- Owner access is a row in a table rather than a claim baked into a token,
-- so granting or revoking it is a normal write and leaves an audit trail.
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  added_at   timestamptz not null default now(),
  note       text
);

comment on table public.admins is
  'Anyone listed here may write to the catalogue, the carousel and the settings.';

-- security definer so the policies below can consult the table without
-- every caller needing rights on it. Locked to an empty search_path so the
-- function cannot be tricked into resolving a different `admins`.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- catalogue ----------

create table if not exists public.products (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,
  name          text not null,
  brand         text not null default 'MAFIA WORLDWIDE',
  description   text not null default '',
  -- Money as integer minor units. A float would round in ways nobody can
  -- explain to a customer looking at a receipt.
  price_minor   integer not null check (price_minor >= 0),
  compare_at_minor integer check (compare_at_minor is null or compare_at_minor > price_minor),
  img           text,
  category      text not null check (category in ('apparel','headwear','accessories','archive')),
  sizes         text[] not null default '{}',
  graphic_text  text,
  silhouette    text check (silhouette is null or silhouette in
                  ('tee','crop','tank','hoodie','jersey','pants','cap','snapback','shirt')),
  highlights    text[] not null default '{}',
  details       text not null default '',
  tags          text[] not null default '{}',
  stock         integer not null default 0 check (stock >= 0),
  is_new        boolean not null default false,
  -- Lets the owner order the grid without renaming anything.
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_position_idx on public.products (position, created_at desc);

create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- A colourway is its own row rather than a JSON blob because each one owns
-- photographs, and photographs get uploaded, replaced and deleted one at a
-- time. `position` keeps the order the owner chose.
create table if not exists public.product_colourways (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  position    integer not null default 0,
  name        text not null,
  hex         text not null,
  ink         text not null,
  -- Front first, then back. Kept as an array: they are always read together
  -- and never queried individually.
  images      text[] not null default '{}',
  unique (product_id, position)
);

create index if not exists colourways_product_idx on public.product_colourways (product_id, position);

-- ---------- carousel ----------

create table if not exists public.slides (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.products (id) on delete set null,
  -- null on any of these means "follow the linked product", which is what
  -- lets a slide stay correct when the product is renamed or repriced.
  media_src     text,
  media_kind    text check (media_kind is null or media_kind in ('image','video','animation','model3d')),
  media_poster  text,
  media_alt     text,
  media_options jsonb not null default '{}'::jsonb,
  headline      text,
  description   text,
  cta_href      text,
  cta_label     text not null default 'Shop now',
  visible       boolean not null default true,
  position      integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists slides_position_idx on public.slides (position);

create trigger slides_touch before update on public.slides
  for each row execute function public.touch_updated_at();

-- ---------- site settings ----------

-- One row, enforced. Hero and carousel settings are configuration blobs whose
-- shape changes with the design; columns would mean a migration every time a
-- slider is added, so they are jsonb and validated in the client.
create table if not exists public.site_settings (
  id          boolean primary key default true check (id),
  branding    jsonb not null default '{}'::jsonb,
  hero        jsonb not null default '{}'::jsonb,
  carousel    jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create trigger site_settings_touch before update on public.site_settings
  for each row execute function public.touch_updated_at();

-- ---------- customers ----------

-- Supabase Auth owns the credentials. This holds only what the shop needs
-- to show, so nothing here is a secret.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text,
  created_at  timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- orders ----------

create table if not exists public.orders (
  id             uuid primary key default gen_random_uuid(),
  order_number   text not null unique,
  -- Null for a guest checkout. Never inferred from the email typed at
  -- checkout: without verification that would hand one person's order
  -- history to anyone who typed their address.
  user_id        uuid references auth.users (id) on delete set null,
  email          text not null,
  phone          text,
  first_name     text not null,
  last_name      text not null,
  ship_address   text not null,
  ship_city      text not null,
  ship_state     text,
  ship_postal    text,
  ship_country   text not null,
  payment_ref    text,
  payment_method text,
  status         text not null default 'pending'
                 check (status in ('pending','paid','packed','dispatched','delivered','cancelled','refunded')),
  subtotal_minor integer not null,
  shipping_minor integer not null default 0,
  discount_minor integer not null default 0,
  tax_minor      integer not null default 0,
  total_minor    integer not null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_created_idx on public.orders (created_at desc);

create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- Line items copy the name, price and image rather than pointing at the
-- product. A receipt has to keep saying what was bought for what, even
-- after the piece is renamed, repriced or deleted.
create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  name         text not null,
  slug         text,
  size         text not null,
  colour       text not null,
  img          text,
  unit_price_minor integer not null,
  quantity     integer not null check (quantity > 0)
);

create index if not exists order_items_order_idx on public.order_items (order_id);

-- ---------- journal ----------

create table if not exists public.journal_posts (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  category    text not null default 'notes',
  excerpt     text not null default '',
  body        text not null default '',
  cover       text,
  read_time   text,
  published   boolean not null default false,
  published_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists journal_published_idx on public.journal_posts (published, published_at desc);

create trigger journal_touch before update on public.journal_posts
  for each row execute function public.touch_updated_at();

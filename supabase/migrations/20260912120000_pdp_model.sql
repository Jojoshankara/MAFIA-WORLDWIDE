/* ============================================================
   THE PRODUCT DETAIL PAGE, AS DATA
   The page already had three columns; what it did not have was
   anywhere for the owner to say what goes in them. Fit notes,
   care, the size chart and the order of the photographs were all
   written into the component, so the only way to change a
   garment's copy was to change the code.

   Everything the page renders now lives here instead. The tables
   are deliberately separate rather than more jsonb on `products`:
   images, sizes and recommendations are lists the owner reorders,
   and a row with a position is honest about that in a way an
   array buried in a document is not.
   ============================================================ */

/* ---------- fields that belong to the product itself ---------- */
alter table public.products
  add column if not exists currency text not null default 'GHS',
  add column if not exists model_height text,
  add column if not exists sample_size text,
  add column if not exists back_link text,
  /* An ordered list of {label, value} rows. Small, always read as
     a whole, and never queried across products, so jsonb is right
     here where a table would not be. */
  add column if not exists specs jsonb not null default '[]'::jsonb,
  add column if not exists size_guide jsonb not null default '{}'::jsonb,
  add column if not exists care jsonb not null default '{}'::jsonb;

alter table public.products
  drop constraint if exists products_currency_check;
alter table public.products
  add constraint products_currency_check
  check (currency in ('GHS', 'USD', 'EUR', 'GBP'));

comment on column public.products.specs is
  'Ordered [{label, value}] shown as technical specifications.';
comment on column public.products.size_guide is
  '{notes, columns:[], rows:[{size, values:[]}]} for the size guide drawer.';
comment on column public.products.care is
  '{washing, drying, ironing, composition, other} for the care drawer.';

/* ---------- the image sequence ----------
   Photographs were reachable only through a colourway, so a shot
   of a cuff or a hem — which belongs to the garment rather than to
   one colour of it — had nowhere to live. */
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  alt text not null default '',
  /* Where the subject sits in the frame, 0..1 from the top left.
     Defaults to the middle, which is what `object-position: center`
     already did. */
  focal_x real not null default 0.5 check (focal_x between 0 and 1),
  focal_y real not null default 0.5 check (focal_y between 0 and 1),
  /* A per-image nudge, so one badly shot photograph can be fixed
     without re-shooting or re-cropping it. */
  scale real not null default 1 check (scale between 0.5 and 2),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists product_images_product_idx
  on public.product_images (product_id, position);

/* ---------- sizes as rows, not strings ----------
   `sizes text[]` could say a size existed but not whether it was
   in stock, so "sold out" was a property of the whole product and
   a customer could order a size that was gone. */
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  visible boolean not null default true,
  in_stock boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, size)
);
create index if not exists product_variants_product_idx
  on public.product_variants (product_id, position);

/* ---------- what to show underneath ----------
   Recommendations were derived from the category, so the owner
   could not put a hat next to a hoodie on purpose. */
create table if not exists public.product_recommendations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  recommended_id uuid not null references public.products(id) on delete cascade,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (product_id, recommended_id),
  /* A product recommending itself is always a mistake. */
  check (product_id <> recommended_id)
);
create index if not exists product_recommendations_product_idx
  on public.product_recommendations (product_id, position);

/* ---------- row level security ----------
   Same shape as the rest of the catalogue: the shop is public to
   read, and only an owner may change it. */
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_recommendations enable row level security;

do $$
declare t text;
begin
  foreach t in array array['product_images','product_variants','product_recommendations']
  loop
    execute format('drop policy if exists %I_public_read on public.%I', t, t);
    execute format(
      'create policy %I_public_read on public.%I for select using (true)', t, t);
    execute format('drop policy if exists %I_admin_write on public.%I', t, t);
    execute format(
      'create policy %I_admin_write on public.%I for all to authenticated
         using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

/* ---------- seed sizes from what the products already say ----------
   Every product keeps the sizes it has today, all visible and in
   stock, so nothing changes for a customer until the owner says so. */
insert into public.product_variants (product_id, size, position, visible, in_stock)
select p.id, s.size, s.ord - 1, true, p.stock > 0
from public.products p
cross join lateral unnest(p.sizes) with ordinality as s(size, ord)
on conflict (product_id, size) do nothing;

/* Likewise the photographs: whatever the colourways hold becomes the
   opening sequence, so no product loses its imagery in the move. */
insert into public.product_images (product_id, url, alt, position)
select c.product_id,
       img.url,
       p.name || ' in ' || c.name,
       row_number() over (partition by c.product_id order by c.position, img.ord) - 1
from public.product_colourways c
join public.products p on p.id = c.product_id
cross join lateral unnest(c.images) with ordinality as img(url, ord)
where c.images is not null and array_length(c.images, 1) > 0
on conflict do nothing;

-- ============================================================
-- MAFIA WORLDWIDE — row level security
--
-- Until now the only thing protecting the shop was that the admin
-- screen was hard to find, and a passcode compiled into the public
-- JavaScript. Neither is access control. From here the database
-- refuses writes it should not accept, whatever the client claims.
--
-- RLS is deny-by-default: with it enabled and no policy matching,
-- the row is invisible and the write fails. Every allowance below
-- is therefore deliberate.
-- ============================================================

alter table public.admins             enable row level security;
alter table public.products           enable row level security;
alter table public.product_colourways enable row level security;
alter table public.slides             enable row level security;
alter table public.site_settings      enable row level security;
alter table public.profiles           enable row level security;
alter table public.orders             enable row level security;
alter table public.order_items        enable row level security;
alter table public.journal_posts      enable row level security;

-- ---------- admins ----------
-- Readable only by admins, and writable by nobody through the API. Adding an
-- owner is a deliberate act performed with the service role, not something
-- the application can do to itself.
create policy admins_self_read on public.admins
  for select using ((select auth.uid()) = user_id or public.is_admin());

-- ---------- the shop front ----------
-- The catalogue is public reading: that is the point of a shop.

create policy products_public_read on public.products
  for select using (true);

create policy products_admin_write on public.products
  for all using (public.is_admin()) with check (public.is_admin());

create policy colourways_public_read on public.product_colourways
  for select using (true);

create policy colourways_admin_write on public.product_colourways
  for all using (public.is_admin()) with check (public.is_admin());

create policy slides_public_read on public.slides
  for select using (true);

create policy slides_admin_write on public.slides
  for all using (public.is_admin()) with check (public.is_admin());

create policy settings_public_read on public.site_settings
  for select using (true);

create policy settings_admin_write on public.site_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- Drafts stay out of sight until the owner publishes them.
create policy journal_public_read on public.journal_posts
  for select using (published or public.is_admin());

create policy journal_admin_write on public.journal_posts
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- customers ----------

create policy profiles_own_read on public.profiles
  for select using ((select auth.uid()) = id or public.is_admin());

create policy profiles_own_write on public.profiles
  for update using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------- orders ----------
-- Anyone may place one, including a guest who is not signed in. A signed-in
-- shopper may only attach an order to themselves, never to someone else.
create policy orders_insert on public.orders
  for insert with check (
    user_id is null or user_id = (select auth.uid())
  );

-- Reading is the half that leaked before. An order with no account belongs
-- to nobody, so it is returned to nobody; being the next person to sign up
-- on the same browser does not make it yours.
create policy orders_own_read on public.orders
  for select using (
    (user_id is not null and user_id = (select auth.uid()))
    or public.is_admin()
  );

-- Only the shop moves an order along. A customer cannot mark their own
-- order paid or dispatched.
create policy orders_admin_update on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

create policy order_items_insert on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id is null or o.user_id = (select auth.uid()))
    )
  );

create policy order_items_read on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and ((o.user_id is not null and o.user_id = (select auth.uid()))
             or public.is_admin())
    )
  );

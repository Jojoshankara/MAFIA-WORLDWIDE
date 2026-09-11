-- ============================================================
-- Tightening the two functions this project owns, after reading
-- the database's own security advisor.
-- ============================================================

-- 1. touch_updated_at ran with a mutable search_path. Every other function
--    here pins it; this one was missed. Without it, a caller who can set
--    search_path could shadow what the body resolves to.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. handle_new_user is a trigger, fired by auth when an account is created.
--    Nothing should ever call it directly, yet PostgREST was exposing it at
--    /rest/v1/rpc/handle_new_user to anon and authenticated alike. It is
--    SECURITY DEFINER and writes to profiles, so that is surface worth
--    closing rather than reasoning about.
revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;

-- is_admin() is deliberately left callable.
--
-- The RLS policies call it, and a policy's expression is evaluated with the
-- querying role's privileges — revoking EXECUTE would not harden anything,
-- it would break every admin write and the journal's draft filter. It also
-- leaks nothing: it answers only "is the caller an admin", about the caller,
-- and returns false for anon. The advisor flags the shape, not a hole.
comment on function public.is_admin() is
  'Answers only about the current caller. Must stay executable by anon and authenticated because the RLS policies evaluate it.';

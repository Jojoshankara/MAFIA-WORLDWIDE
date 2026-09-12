/* ============================================================
   UNPUBLISHED WORK IS STILL WORK
   The hero and carousel editors work on a draft, so the owner
   can change things and preview them before visitors see any of
   it. That draft was never written anywhere: not to the browser,
   not here. It lived in memory until Publish.

   So uploading a hero image and then reloading — or simply
   leaving the tab long enough for anything to re-read the
   settings — lost it, with no error, because from the code's
   point of view nothing had failed. The file went to storage and
   the reference to it was dropped on the floor.

   Drafts get columns of their own. NULL means no pending edits,
   which is the same thing it means in the app.
   ============================================================ */

alter table public.site_settings
  add column if not exists hero_draft jsonb,
  add column if not exists carousel_draft jsonb;

comment on column public.site_settings.hero_draft is
  'The owner''s unpublished hero. NULL when there are no pending edits.';
comment on column public.site_settings.carousel_draft is
  'The owner''s unapplied carousel settings. NULL when there are none.';

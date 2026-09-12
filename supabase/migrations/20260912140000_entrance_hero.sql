/* ============================================================
   THE ENTRANCE
   A second hero, shown once before the shop itself.

   It is the same shape as the main hero on purpose: the owner
   already knows those controls, and the renderer already takes
   the settings as a prop, so both experiences are one component
   configured twice rather than two components to keep in step.

   Its own columns, and its own draft, so editing the entrance
   can never publish a half-finished home page by accident.
   ============================================================ */

alter table public.site_settings
  add column if not exists entrance jsonb not null default '{}'::jsonb,
  add column if not exists entrance_draft jsonb;

comment on column public.site_settings.entrance is
  'The live entrance hero. Same shape as `hero`, plus showOncePerSession.';
comment on column public.site_settings.entrance_draft is
  'The owner''s unpublished entrance. NULL when there are no pending edits.';

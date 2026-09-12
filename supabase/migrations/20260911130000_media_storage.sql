/* ============================================================
   MEDIA STORAGE
   Until now every uploaded image, video and 3D model was turned
   into a base64 data URL and carried inside the row that
   referenced it. That was the cause of two separate problems:

   - the browser refused to save once a few megabytes of base64
     had accumulated, and the owner's work vanished;
   - every visitor downloaded the whole of every asset inline
     with the page, uncacheable, before anything could render.

   Files now go in a storage bucket and the row keeps a URL.
   ============================================================ */

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  -- Public: these are shop photographs, meant to be seen by
  -- everyone, and a signed URL per image would be pure overhead.
  true,
  52428800, -- 50 MB, comfortably above a hero video
  array[
    'image/jpeg','image/png','image/webp','image/avif','image/gif','image/svg+xml',
    'video/mp4','video/webm','video/quicktime',
    'model/gltf-binary','model/gltf+json','application/octet-stream',
    'application/json'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

/* ---------- who may do what ----------
   Reading is open, because the bucket is the shop's photography.
   Writing, replacing and deleting are the owner's alone — the same
   `is_admin()` the rest of the policies use, so there is one answer
   to "is this person an owner" and not two that can disagree. */

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects
  for select
  using (bucket_id = 'media');

drop policy if exists media_admin_insert on storage.objects;
create policy media_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists media_admin_update on storage.objects;
create policy media_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

drop policy if exists media_admin_delete on storage.objects;
create policy media_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

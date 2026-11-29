-- Banners for public homepage carousel. Managed by PSA admin.

create table if not exists public.banners (
  id text primary key,
  title text not null,
  description text not null default '',
  image_path text not null,
  alt_text text not null,
  link_url text not null,
  program_id text references public.programs(id) on delete set null,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  starts_at timestamp with time zone,
  ends_at timestamp with time zone,
  created_by text references public.users(id) on delete set null,
  created_at timestamp with time zone not null default timezone('utc'::text, now()),
  updated_at timestamp with time zone not null default timezone('utc'::text, now())
);

create index if not exists idx_banners_active_schedule on public.banners(is_active, starts_at, ends_at, sort_order, created_at desc);
create index if not exists idx_banners_program_id on public.banners(program_id);

alter table public.banners enable row level security;

-- Public homepage reads banners through a server route using service role.
-- No direct anon/authenticated table access is granted.
revoke all on public.banners from anon, authenticated;
grant select, insert, update, delete on public.banners to service_role;

-- Public banner images are served from a public bucket. Uploads happen server-side with service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banners', 'banners', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read banner media" on storage.objects;
create policy "Public can read banner media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'banners');

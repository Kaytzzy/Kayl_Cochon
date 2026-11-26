create table if not exists public.announcements (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(btrim(title)) between 1 and 200),
    content text not null check (char_length(btrim(content)) between 1 and 10000),
    created_by uuid references auth.users (id) on delete set null,
    published boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.church_events (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(btrim(title)) between 1 and 200),
    description text not null default '' check (char_length(description) <= 10000),
    starts_at timestamptz not null,
    ends_at timestamptz,
    location text not null default '' check (char_length(location) <= 300),
    image_path text,
    created_by uuid references auth.users (id) on delete set null,
    published boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint church_events_valid_time_range check (ends_at is null or ends_at >= starts_at)
);

alter table public.church_events
alter column created_by drop not null;

create index if not exists announcements_created_at_idx
on public.announcements (created_at desc);

create index if not exists church_events_published_start_idx
on public.church_events (published, starts_at);

alter table public.announcements enable row level security;
alter table public.church_events enable row level security;

revoke all on public.announcements from anon, authenticated;
revoke all on public.church_events from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant select on public.church_events to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
grant insert, update, delete on public.church_events to authenticated;

drop policy if exists "Published announcements are publicly readable" on public.announcements;
create policy "Published announcements are publicly readable"
on public.announcements
for select
to anon, authenticated
using (published = true);

drop policy if exists "Admins can read all announcements" on public.announcements;
create policy "Admins can read all announcements"
on public.announcements
for select
to authenticated
using ((select public.is_admin()));

drop policy if exists "Admins can create announcements" on public.announcements;
create policy "Admins can create announcements"
on public.announcements
for insert
to authenticated
with check (
    (select public.is_admin())
    and created_by = (select auth.uid())
);

drop policy if exists "Admins can update announcements" on public.announcements;
create policy "Admins can update announcements"
on public.announcements
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete announcements" on public.announcements;
create policy "Admins can delete announcements"
on public.announcements
for delete
to authenticated
using ((select public.is_admin()));

drop policy if exists "Published church events are publicly readable" on public.church_events;
create policy "Published church events are publicly readable"
on public.church_events
for select
to anon, authenticated
using (published = true);

drop policy if exists "Admins can read all church events" on public.church_events;
create policy "Admins can read all church events"
on public.church_events
for select
to authenticated
using ((select public.is_admin()));

drop policy if exists "Admins can create church events" on public.church_events;
create policy "Admins can create church events"
on public.church_events
for insert
to authenticated
with check (
    (select public.is_admin())
    and created_by = (select auth.uid())
);

drop policy if exists "Admins can update church events" on public.church_events;
create policy "Admins can update church events"
on public.church_events
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete church events" on public.church_events;
create policy "Admins can delete church events"
on public.church_events
for delete
to authenticated
using ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'church-event-images',
    'church-event-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Church event images are publicly readable" on storage.objects;
create policy "Church event images are publicly readable"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'church-event-images');

drop policy if exists "Admins can upload church event images" on storage.objects;
create policy "Admins can upload church event images"
on storage.objects
for insert
to authenticated
with check (
    bucket_id = 'church-event-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Admins can update church event images" on storage.objects;
create policy "Admins can update church event images"
on storage.objects
for update
to authenticated
using (
    bucket_id = 'church-event-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
    bucket_id = 'church-event-images'
    and (select public.is_admin())
    and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "Admins can delete church event images" on storage.objects;
create policy "Admins can delete church event images"
on storage.objects
for delete
to authenticated
using (
    bucket_id = 'church-event-images'
    and (select public.is_admin())
);

insert into public.church_events (
    id,
    title,
    description,
    starts_at,
    location,
    created_by,
    published
)
select
    event_sample.id,
    event_sample.title,
    event_sample.description,
    event_sample.starts_at,
    'Hills Of Glory Mabalacat',
    event_owner.id,
    true
from (
    values
        ('20000000-0000-4000-8000-000000000001'::uuid, 'Prayer Gathering', '', '2026-12-01 18:30:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000002'::uuid, 'Protege Service', '', '2026-12-03 18:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000003'::uuid, 'Sunday Celebration', '1st service: 8:00 AM. 2nd service: 10:45 AM.', '2026-12-06 08:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000004'::uuid, 'Prayer Gathering', '', '2026-12-08 18:30:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000005'::uuid, 'Protege Service', '', '2026-12-10 18:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000006'::uuid, 'Sunday Celebration', '1st service: 8:00 AM. 2nd service: 10:45 AM.', '2026-12-13 08:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000007'::uuid, 'Simbang Gabi', '', '2026-12-16 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000008'::uuid, 'Simbang Gabi', '', '2026-12-17 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000009'::uuid, 'Simbang Gabi', '', '2026-12-18 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000010'::uuid, 'Simbang Gabi', '', '2026-12-19 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000011'::uuid, 'Simbang Gabi', '', '2026-12-20 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000012'::uuid, 'Simbang Gabi', '', '2026-12-21 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000013'::uuid, 'Simbang Gabi', '', '2026-12-22 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000014'::uuid, 'Simbang Gabi', '', '2026-12-23 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000015'::uuid, 'Simbang Gabi', '', '2026-12-24 19:00:00+08'::timestamptz),
        ('20000000-0000-4000-8000-000000000016'::uuid, 'Sunday Celebration', '1st service: 8:00 AM. 2nd service: 10:45 AM.', '2026-12-27 08:00:00+08'::timestamptz)
) as event_sample(id, title, description, starts_at)
left join lateral (
    select id
    from auth.users
    order by created_at
    limit 1
) as event_owner on true
on conflict (id) do nothing;

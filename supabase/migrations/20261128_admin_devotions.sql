create table if not exists public.devotions (
    id uuid primary key default gen_random_uuid(),
    title text not null check (char_length(btrim(title)) between 1 and 200),
    content text not null check (char_length(btrim(content)) between 1 and 10000),
    created_by uuid not null references auth.users (id) on delete cascade,
    published boolean not null default true,
    created_at timestamptz not null default now()
);

alter table public.devotions
    add column if not exists published boolean not null default true;

create index if not exists devotions_created_at_idx
on public.devotions (created_at desc);

alter table public.devotions enable row level security;

revoke all on public.devotions from anon, authenticated;
grant select on public.devotions to anon, authenticated;
grant insert, update, delete on public.devotions to authenticated;

drop policy if exists "Published devotions are publicly readable" on public.devotions;
create policy "Published devotions are publicly readable"
on public.devotions
for select
to anon, authenticated
using (published = true);

drop policy if exists "Admins can read all devotions" on public.devotions;
create policy "Admins can read all devotions"
on public.devotions
for select
to authenticated
using ((select public.is_admin()));

drop policy if exists "Admins can publish devotions" on public.devotions;
create policy "Admins can publish devotions"
on public.devotions
for insert
to authenticated
with check (
    (select public.is_admin())
    and created_by = (select auth.uid())
);

drop policy if exists "Admins can update devotions" on public.devotions;
create policy "Admins can update devotions"
on public.devotions
for update
to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

drop policy if exists "Admins can delete devotions" on public.devotions;
create policy "Admins can delete devotions"
on public.devotions
for delete
to authenticated
using ((select public.is_admin()));

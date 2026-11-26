create table if not exists public.devotion_comments (
    id uuid primary key default gen_random_uuid(),
    devotion_id uuid not null references public.devotions (id) on delete cascade,
    user_id uuid references auth.users (id) on delete cascade,
    content text not null check (char_length(btrim(content)) between 1 and 2000),
    created_at timestamptz not null default now()
);

create index if not exists devotion_comments_post_created_idx
on public.devotion_comments (devotion_id, created_at);

alter table public.devotion_comments enable row level security;

revoke all on public.devotion_comments from anon, authenticated;
grant select on public.devotion_comments to anon, authenticated;
grant insert on public.devotion_comments to anon;
grant insert on public.devotion_comments to authenticated;
grant update (content) on public.devotion_comments to authenticated;
grant delete on public.devotion_comments to authenticated;

drop policy if exists "Comments are readable on published devotions" on public.devotion_comments;
create policy "Comments are readable on published devotions"
on public.devotion_comments
for select
to anon, authenticated
using (
    exists (
        select 1
        from public.devotions
        where devotions.id = devotion_comments.devotion_id
          and devotions.published = true
    )
);

drop policy if exists "Signed-in members can comment on published devotions" on public.devotion_comments;
create policy "Signed-in members can comment on published devotions"
on public.devotion_comments
for insert
to authenticated
with check (
    user_id = (select auth.uid())
    and exists (
        select 1
        from public.devotions
        where devotions.id = devotion_comments.devotion_id
          and devotions.published = true
    )
);

drop policy if exists "Anonymous visitors can comment on published devotions" on public.devotion_comments;
create policy "Anonymous visitors can comment on published devotions"
on public.devotion_comments
for insert
to anon
with check (
    user_id is null
    and exists (
        select 1
        from public.devotions
        where devotions.id = devotion_comments.devotion_id
          and devotions.published = true
    )
);

drop policy if exists "Members can edit own devotion comments" on public.devotion_comments;
create policy "Members can edit own devotion comments"
on public.devotion_comments
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Members can delete own devotion comments" on public.devotion_comments;
create policy "Members can delete own devotion comments"
on public.devotion_comments
for delete
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Admins can moderate devotion comments" on public.devotion_comments;
create policy "Admins can moderate devotion comments"
on public.devotion_comments
for delete
to authenticated
using ((select public.is_admin()));

drop policy if exists "Admins can delete devotion images" on storage.objects;
create policy "Admins can delete devotion images"
on storage.objects
for delete
to authenticated
using (
    bucket_id = 'devotion-images'
    and (select public.is_admin())
);

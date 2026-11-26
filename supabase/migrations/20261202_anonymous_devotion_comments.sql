alter table public.devotion_comments
    alter column user_id drop not null;

grant insert on public.devotion_comments to anon;

drop policy if exists "Anonymous visitors can comment on published devotions"
on public.devotion_comments;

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

notify pgrst, 'reload schema';

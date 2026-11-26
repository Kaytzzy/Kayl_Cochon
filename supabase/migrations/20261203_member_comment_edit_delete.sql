grant update (content) on public.devotion_comments to authenticated;

drop policy if exists "Members can edit own devotion comments"
on public.devotion_comments;

create policy "Members can edit own devotion comments"
on public.devotion_comments
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Members can delete own devotion comments"
on public.devotion_comments;

create policy "Members can delete own devotion comments"
on public.devotion_comments
for delete
to authenticated
using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';

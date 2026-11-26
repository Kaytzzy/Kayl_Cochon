create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (id, full_name)
    values (
        new.id,
        coalesce(
            new.raw_user_meta_data ->> 'full_name',
            new.raw_user_meta_data ->> 'name',
            ''
        )
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

insert into public.profiles (id, full_name)
select
    id,
    coalesce(
        raw_user_meta_data ->> 'full_name',
        raw_user_meta_data ->> 'name',
        ''
    )
from auth.users
on conflict (id) do update
set full_name = excluded.full_name
where public.profiles.full_name = '';

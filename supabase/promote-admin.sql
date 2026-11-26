do $$
declare
    target_user_id uuid;
begin
    select id
    into target_user_id
    from auth.users
    where lower(email) = lower('kaycochon.10@gmail.com')
      and email_confirmed_at is not null;

    if target_user_id is null then
        raise exception 'No confirmed Supabase account found for the requested admin email.';
    end if;

    update public.profiles
    set role = 'admin'
    where id = target_user_id;

    if not found then
        raise exception 'The account profile is missing. Run the profiles migration first.';
    end if;
end;
$$;

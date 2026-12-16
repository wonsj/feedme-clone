-- One profile per Auth user, readable and editable only by its owner.
-- Pattern: https://supabase.com/docs/guides/auth/managing-user-data

create table public.profiles (
  id uuid not null references auth.users on delete cascade,
  -- Copied once from auth.users at sign-up; not kept in sync afterwards.
  email text not null,
  display_name text check (char_length(display_name) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  primary key (id)
);

-- New public tables are not exposed to the Data API by default, so grant
-- explicitly. anon gets nothing; the trigger below creates rows and the
-- auth.users foreign key deletes them, so authenticated needs no insert or
-- delete. Only display_name is updatable from the client.
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert, update, delete on public.profiles to service_role;

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
on public.profiles for select
to authenticated
using ( (select auth.uid()) = id );

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using ( (select auth.uid()) = id )
with check ( (select auth.uid()) = id );

-- Create the profile when an Auth user is created.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

-- Trigger functions run without an EXECUTE check, so nobody needs to call it.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Let the database, not the app, move updated_at forward on every update.
create function public.set_profiles_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.set_profiles_updated_at() from public, anon, authenticated;

create trigger on_profiles_updated
  before update on public.profiles
  for each row execute procedure public.set_profiles_updated_at();

-- 저장한 글: a snapshot of one 변환 결과, owned by one Auth user.
-- One row per (user, url); saving the same url again replaces the content.
-- Decision: docs/decisions/saved-articles.md

create table public.saved_articles (
  id uuid not null default gen_random_uuid(),
  -- Filled from the caller's JWT so the client never chooses the owner.
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  url text not null check (url ~ '^https?://'),
  title text not null,
  -- Empty strings mean "not provided", as in the 변환 결과.
  author text not null default '',
  site text not null default '',
  domain text not null,
  published text not null default '',
  markdown text not null,
  created_at timestamptz not null default now(),
  saved_at timestamptz not null default now(),

  primary key (id),
  unique (user_id, url)
);

-- The list reads one user's rows, newest save first.
create index saved_articles_user_id_saved_at_idx
  on public.saved_articles (user_id, saved_at desc);

-- New public tables are not exposed to the Data API by default, so grant
-- explicitly. anon gets nothing. user_id, created_at and saved_at are never
-- written by the client: the default, the column default and the trigger
-- below own them. Upsert updates the content columns it inserts.
grant select, delete on public.saved_articles to authenticated;
grant insert (url, title, author, site, domain, published, markdown)
  on public.saved_articles to authenticated;
grant update (url, title, author, site, domain, published, markdown)
  on public.saved_articles to authenticated;
grant select, insert, update, delete on public.saved_articles to service_role;

alter table public.saved_articles enable row level security;

create policy "Users can view their own saved articles"
on public.saved_articles for select
to authenticated
using ( (select auth.uid()) = user_id );

create policy "Users can save articles for themselves"
on public.saved_articles for insert
to authenticated
with check ( (select auth.uid()) = user_id );

create policy "Users can update their own saved articles"
on public.saved_articles for update
to authenticated
using ( (select auth.uid()) = user_id )
with check ( (select auth.uid()) = user_id );

create policy "Users can delete their own saved articles"
on public.saved_articles for delete
to authenticated
using ( (select auth.uid()) = user_id );

-- Saving again moves saved_at forward; created_at keeps the first save, so
-- created_at < saved_at tells the app the url was already saved.
create function public.set_saved_articles_saved_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.saved_at := now();
  return new;
end;
$$;

revoke execute on function public.set_saved_articles_saved_at() from public, anon, authenticated;

create trigger on_saved_articles_updated
  before update on public.saved_articles
  for each row execute procedure public.set_saved_articles_saved_at();

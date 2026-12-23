-- Notes, PYQs and study guides that students upload. The PDF lives in
-- Cloudflare R2; this table holds what we know about it. Files are pooled by
-- course code across all five campuses, and each one is tagged with its campus.

create table public.resources (
  id uuid primary key default gen_random_uuid(),
  subject_code text not null check (subject_code ~ '^[A-Z]{2,3}[0-9]{5}$'),
  kind text not null check (kind in ('notes', 'pyq', 'guide')),
  title text not null check (char_length(title) between 3 and 120),
  campus text not null check (campus in ('mesra', 'deoghar', 'jaipur', 'noida', 'patna')),
  exam text check (exam in ('mid', 'end', 'quiz', 'other')),
  year smallint check (year between 2000 and 2100),
  -- Uploads stay up if the uploader deletes their account.
  uploader uuid references public.profiles (id) on delete set null,
  sha256 text not null unique check (sha256 ~ '^[0-9a-f]{64}$'),
  -- The object key is derived from the file's hash, so a row can only ever
  -- point at the file whose hash it carries.
  r2_key text not null unique,
  size_bytes integer not null check (size_bytes between 1 and 52428800),
  pages integer check (pages between 1 and 5000),
  status text not null default 'live' check (status in ('live', 'hidden')),
  upvotes integer not null default 0,
  reports integer not null default 0,
  created_at timestamptz not null default now(),
  constraint r2_key_matches_hash check (r2_key = kind || '/' || subject_code || '/' || sha256 || '.pdf'),
  constraint exam_only_for_pyq check (kind = 'pyq' or exam is null)
);

create index resources_listing on public.resources (subject_code, kind, upvotes desc, created_at desc)
  where status = 'live';
create index resources_uploader on public.resources (uploader, created_at desc);

alter table public.resources enable row level security;

create policy "Anyone can read live resources"
  on public.resources for select
  to anon, authenticated
  using (status = 'live' or (select auth.uid()) = uploader);

create policy "Signed-in users add their own resources"
  on public.resources for insert
  to authenticated
  with check ((select auth.uid()) = uploader);

create policy "Uploaders delete their own resources"
  on public.resources for delete
  to authenticated
  using ((select auth.uid()) = uploader);

-- No update policy: counts and status change only through the triggers below.

-- New rows always start live with zero counts, whatever the client sends,
-- and each user can add at most 20 files a day.
create or replace function public.prepare_resource()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.status := 'live';
  new.upvotes := 0;
  new.reports := 0;
  new.created_at := now();

  if (
    select count(*) from public.resources r
    where r.uploader = new.uploader and r.created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'Upload limit reached: 20 files a day'
      using errcode = 'P0001', hint = 'daily_upload_limit';
  end if;

  return new;
end;
$$;

revoke execute on function public.prepare_resource() from public, anon, authenticated;

create trigger prepare_resource
  before insert on public.resources
  for each row execute function public.prepare_resource();


-- One upvote per user per file.
create table public.resource_votes (
  resource_id uuid not null references public.resources (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (resource_id, user_id)
);

create index resource_votes_user on public.resource_votes (user_id);

alter table public.resource_votes enable row level security;

create policy "Users see their own votes"
  on public.resource_votes for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own votes"
  on public.resource_votes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users remove their own votes"
  on public.resource_votes for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- One report per user per file. Three reports hide a file until a maintainer looks.
create table public.resource_reports (
  resource_id uuid not null references public.resources (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reason text not null check (reason in ('wrong-subject', 'unreadable', 'spam', 'copyright', 'other')),
  created_at timestamptz not null default now(),
  primary key (resource_id, user_id)
);

create index resource_reports_user on public.resource_reports (user_id);

alter table public.resource_reports enable row level security;

create policy "Users see their own reports"
  on public.resource_reports for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users add their own reports"
  on public.resource_reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);


-- Keep the counts on resources in step with the vote and report tables.
create or replace function public.count_resource_votes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.resources set upvotes = upvotes + 1 where id = new.resource_id;
  else
    update public.resources set upvotes = greatest(upvotes - 1, 0) where id = old.resource_id;
  end if;
  return null;
end;
$$;

create or replace function public.count_resource_reports()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.resources
  set reports = reports + 1,
      status = case when reports + 1 >= 3 then 'hidden' else status end
  where id = new.resource_id;
  return null;
end;
$$;

revoke execute on function public.count_resource_votes() from public, anon, authenticated;
revoke execute on function public.count_resource_reports() from public, anon, authenticated;

create trigger count_resource_votes
  after insert or delete on public.resource_votes
  for each row execute function public.count_resource_votes();

create trigger count_resource_reports
  after insert on public.resource_reports
  for each row execute function public.count_resource_reports();

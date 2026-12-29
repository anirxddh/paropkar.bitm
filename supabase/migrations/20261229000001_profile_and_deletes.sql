-- Notes can name the professor, because the same subject is taught differently.
alter table public.resources add column professor text
  check (professor is null or char_length(professor) between 2 and 60);


-- A student's hostel. Kept out of profiles on purpose: every signed-in student
-- can read profiles, and nobody else needs to know where someone lives.
create table public.profile_private (
  id uuid primary key references public.profiles (id) on delete cascade,
  hostel text check (hostel ~ '^[a-z0-9-]{1,20}$')
);

alter table public.profile_private enable row level security;

create policy "Users read their own private details"
  on public.profile_private for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users add their own private details"
  on public.profile_private for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users change their own private details"
  on public.profile_private for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);


-- Deleting a file that reports have hidden must not let it be uploaded again.
create table public.removed_files (
  sha256 text primary key,
  removed_at timestamptz not null default now()
);

alter table public.removed_files enable row level security;
-- No policies: only the functions here use this table.

create or replace function public.remember_hidden_file()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'hidden' then
    insert into public.removed_files (sha256) values (old.sha256) on conflict do nothing;
  end if;
  return null;
end;
$$;

revoke execute on function public.remember_hidden_file() from public, anon, authenticated;

create trigger remember_hidden_file
  after delete on public.resources
  for each row execute function public.remember_hidden_file();

create or replace function public.check_upload(p_sha256 text, p_bytes bigint)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.resources r where r.sha256 = p_sha256)
      or exists (select 1 from public.removed_files f where f.sha256 = p_sha256) then 'taken'
    when (select coalesce(sum(r.size_bytes), 0) from public.resources r) + p_bytes > 9::bigint * 1024 * 1024 * 1024 then 'full'
    else 'ok'
  end;
$$;

-- The insert trigger checks again, so a direct API call can't skip it.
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

  case public.check_upload(new.sha256, new.size_bytes)
    when 'full' then
      raise exception 'Storage is full' using errcode = 'P0001', hint = 'storage_full';
    when 'taken' then
      raise exception 'File already shared or taken down' using errcode = '23505';
    else null;
  end case;

  return new;
end;
$$;


-- "Delete account" in Profile. The profile, votes and reports go with it; files
-- the student shared stay up without their name.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

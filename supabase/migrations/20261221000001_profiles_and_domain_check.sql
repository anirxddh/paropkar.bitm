-- Sign-in is limited to college email domains, enforced in the database so no
-- client (Google, magic link, or a direct API call) can get around it.

create table public.allowed_domains (
  domain text primary key check (domain = lower(domain))
);

insert into public.allowed_domains (domain) values ('bitmesra.ac.in');

alter table public.allowed_domains enable row level security;
-- No policies: only the database itself (the trigger below) reads this table.

create or replace function public.enforce_college_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null or not exists (
    select 1 from public.allowed_domains d
    where lower(split_part(new.email, '@', 2)) = d.domain
  ) then
    raise exception 'Only BIT Mesra email addresses can sign in'
      using errcode = 'P0001', hint = 'college_email_required';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_college_email() from public, anon, authenticated;

create trigger enforce_college_email
  before insert on auth.users
  for each row execute function public.enforce_college_email();


-- One profile per user, filled in on first sign-in at /welcome.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  campus text not null check (campus in ('mesra', 'deoghar', 'jaipur', 'noida', 'patna')),
  branch text not null check (branch in ('cse', 'ece', 'eee', 'mech', 'other')),
  batch_year smallint not null check (batch_year between 2015 and 2040),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Profiles are shown next to uploads (name, campus), so signed-in users can read them.
create policy "Signed-in users can read profiles"
  on public.profiles for select
  to authenticated
  using (true);

create policy "Users create their own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

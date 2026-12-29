-- Changes students make to the Semester Timeline, laid over the dates in
-- src/data/calendar.ts. Rows are never edited, so undoing one brings the earlier
-- date back. To check one, set its status to 'checked' or 'undone' in the
-- Supabase table editor.
create table public.date_changes (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('holiday', 'exam', 'term')),
  title text not null check (char_length(title) between 2 and 80),
  from_date date not null,
  to_date date not null,
  -- Null means all five campuses.
  campus text check (campus in ('mesra', 'deoghar', 'jaipur', 'noida', 'patna')),
  -- Only .ac.in sites, so the public list can't be used to spread other links.
  notice_url text not null check (char_length(notice_url) <= 500 and notice_url ~ '^https://([a-z0-9-]+\.)+ac\.in(/[^[:space:]]*)?$'),
  status text not null default 'new' check (status in ('new', 'checked', 'undone')),
  added_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint sensible_dates check (to_date between from_date and from_date + 60)
);

create index date_changes_added_by on public.date_changes (added_by, created_at desc);

alter table public.date_changes enable row level security;

-- Visitors can read the dates, but not who changed them.
revoke all on public.date_changes from anon, authenticated;
grant select (id, kind, title, from_date, to_date, campus, notice_url, status, created_at) on public.date_changes to anon;
grant select, delete on public.date_changes to authenticated;
grant insert (kind, title, from_date, to_date, campus, notice_url) on public.date_changes to authenticated;

create policy "Anyone can read dates that weren't undone"
  on public.date_changes for select
  to anon, authenticated
  using (status <> 'undone');

create policy "Students change dates for everyone or their own campus"
  on public.date_changes for insert
  to authenticated
  with check (
    (select auth.uid()) = added_by
    and (campus is null or campus = (select p.campus from public.profiles p where p.id = (select auth.uid())))
  );

create policy "Students take back their own unchecked changes"
  on public.date_changes for delete
  to authenticated
  using ((select auth.uid()) = added_by and status = 'new');

-- Each student can make at most 10 changes a day.
create or replace function public.limit_date_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.date_changes d
    where d.added_by = new.added_by and d.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'Limit reached: 10 date changes a day'
      using errcode = 'P0001', hint = 'daily_date_limit';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_date_changes() from public, anon, authenticated;

create trigger limit_date_changes
  before insert on public.date_changes
  for each row execute function public.limit_date_changes();

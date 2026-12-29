-- One timetable per student per semester. All its classes are saved together, so
-- undoing or copying is a single write. Shape of a class: src/lib/timetable.ts.
create table public.timetables (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- 1 January or 1 July: SEMESTER.from in src/data/calendar.ts.
  semester date not null check (extract(day from semester) = 1 and extract(month from semester) in (1, 7)),
  classes jsonb not null default '[]' check (
    case when jsonb_typeof(classes) = 'array'
      then jsonb_array_length(classes) <= 100 and char_length(classes::text) <= 40000
      else false end
  ),
  shared boolean not null default false,
  copied_from uuid references public.timetables (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (owner, semester)
);

create index timetables_copied_from on public.timetables (copied_from);
create index timetables_shared on public.timetables (semester) where shared;

alter table public.timetables enable row level security;

revoke all on public.timetables from anon, authenticated;
grant select on public.timetables to authenticated;
grant insert (semester, classes, shared, copied_from) on public.timetables to authenticated;
grant update (semester, classes, shared, copied_from) on public.timetables to authenticated;

create policy "Students read their own timetable"
  on public.timetables for select
  to authenticated
  using ((select auth.uid()) = owner);

create policy "Students add their own timetable"
  on public.timetables for insert
  to authenticated
  with check ((select auth.uid()) = owner);

create policy "Students change their own timetable"
  on public.timetables for update
  to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);

-- The shared timetable most used in the caller's class: same campus, branch and
-- joining year. Says nothing about who made it. One-week changes are left out.
create or replace function public.class_timetable(p_semester date)
returns table (id uuid, classes jsonb, students bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    (select jsonb_agg(c - 'skips') from jsonb_array_elements(t.classes) c where not c ? 'week'),
    1 + (select count(*) from public.timetables u where u.copied_from = t.id) as students
  from public.timetables t
  join public.profiles maker on maker.id = t.owner
  join public.profiles me on me.id = auth.uid()
  where t.shared
    and t.semester = p_semester
    and t.owner <> me.id
    and maker.campus = me.campus
    and maker.branch = me.branch
    and maker.batch_year = me.batch_year
    and me.branch <> 'other' -- "Other" is many branches, so not one class.
    and exists (select 1 from jsonb_array_elements(t.classes) c where not c ? 'week')
  order by students desc, t.created_at
  limit 1;
$$;

revoke execute on function public.class_timetable(date) from public, anon;
grant execute on function public.class_timetable(date) to authenticated;

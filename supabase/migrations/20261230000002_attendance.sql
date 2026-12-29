-- One row per student per semester, so a whole year of marks stays tiny.
-- marks: { "2027-02-03 <class id>": ["p" | "a" | "c", subject] }
-- fixes: { subject: [attended, held] }, added on top of the marks.
-- Read and written by src/lib/attendance.ts.
create table public.attendance (
  owner uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- 1 January or 1 July: SEMESTER.from in src/data/calendar.ts.
  semester date not null check (extract(day from semester) = 1 and extract(month from semester) in (1, 7)),
  marks jsonb not null default '{}' check (jsonb_typeof(marks) = 'object' and char_length(marks::text) <= 120000),
  fixes jsonb not null default '{}' check (jsonb_typeof(fixes) = 'object' and char_length(fixes::text) <= 10000),
  primary key (owner, semester)
);

alter table public.attendance enable row level security;

revoke all on public.attendance from anon, authenticated;
grant select on public.attendance to authenticated;
grant insert (semester, marks, fixes) on public.attendance to authenticated;
grant update (marks, fixes) on public.attendance to authenticated;

-- Only the student. There is no classmate or maintainer view, on purpose.
create policy "Students read their own attendance"
  on public.attendance for select
  to authenticated
  using ((select auth.uid()) = owner);

create policy "Students add their own attendance"
  on public.attendance for insert
  to authenticated
  with check ((select auth.uid()) = owner);

create policy "Students change their own attendance"
  on public.attendance for update
  to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);

-- Merges a change into the caller's row, so two devices can't overwrite each
-- other. A null value removes that mark or fix.
create or replace function public.save_attendance(p_semester date, p_marks jsonb default '{}', p_fixes jsonb default '{}')
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.attendance as a (semester, marks, fixes)
  values (p_semester, jsonb_strip_nulls(p_marks), jsonb_strip_nulls(p_fixes))
  on conflict (owner, semester) do update
    set marks = jsonb_strip_nulls(a.marks || p_marks),
        fixes = jsonb_strip_nulls(a.fixes || p_fixes);
$$;

revoke execute on function public.save_attendance(date, jsonb, jsonb) from public, anon;
grant execute on function public.save_attendance(date, jsonb, jsonb) to authenticated;

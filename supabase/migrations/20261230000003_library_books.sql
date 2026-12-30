-- Library books a student has out, typed in by them. Returning one deletes its row.
create table public.library_books (
  owner uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Made in the browser, so Undo can put the same book back.
  id text not null check (char_length(id) between 1 and 40),
  title text not null check (title = btrim(title) and char_length(title) between 1 and 120),
  due date not null check (due between '2020-01-01' and '2100-01-01'),
  primary key (owner, id)
);

alter table public.library_books enable row level security;

revoke all on public.library_books from anon, authenticated;
grant select, delete on public.library_books to authenticated;
grant insert (id, title, due) on public.library_books to authenticated;
grant update (due) on public.library_books to authenticated;

-- Only the student, like attendance.
create policy "Students read their own books"
  on public.library_books for select
  to authenticated
  using ((select auth.uid()) = owner);

create policy "Students add their own books"
  on public.library_books for insert
  to authenticated
  with check ((select auth.uid()) = owner);

create policy "Students renew their own books"
  on public.library_books for update
  to authenticated
  using ((select auth.uid()) = owner)
  with check ((select auth.uid()) = owner);

create policy "Students return their own books"
  on public.library_books for delete
  to authenticated
  using ((select auth.uid()) = owner);

-- Keeps one account from filling the free database. MAX_BOOKS in src/lib/library.ts.
create function public.limit_library_books()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.library_books where owner = new.owner) >= 30 then
    raise exception 'too many books';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_library_books() from public, anon, authenticated;

create trigger limit_library_books
  before insert on public.library_books
  for each row execute function public.limit_library_books();

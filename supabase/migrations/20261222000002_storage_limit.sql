-- Files moved from Cloudflare R2 to Backblaze B2, so name the column after what
-- it holds rather than who stores it.
alter table public.resources rename column r2_key to file_key;
alter table public.resources rename constraint r2_key_matches_hash to file_key_matches_hash;
alter table public.resources rename constraint resources_r2_key_key to resources_file_key_key;

-- Asked before an upload starts and again before it is listed:
--   'taken'  this exact file is already stored, even if it has been hidden
--   'full'   it would take us past 9 GB (the free storage is 10 GB)
--   'ok'     go ahead
-- Runs as definer because hidden files are invisible to other users.
create or replace function public.check_upload(p_sha256 text, p_bytes bigint)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (select 1 from public.resources r where r.sha256 = p_sha256) then 'taken'
    when (select coalesce(sum(r.size_bytes), 0) from public.resources r) + p_bytes > 9::bigint * 1024 * 1024 * 1024 then 'full'
    else 'ok'
  end;
$$;

revoke execute on function public.check_upload(text, bigint) from public, anon;
grant execute on function public.check_upload(text, bigint) to authenticated;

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

  if public.check_upload(new.sha256, new.size_bytes) = 'full' then
    raise exception 'Storage is full'
      using errcode = 'P0001', hint = 'storage_full';
  end if;

  return new;
end;
$$;

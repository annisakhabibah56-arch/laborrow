begin;
alter table notifications add column dedupe_key text unique;
create function public.notify_due_borrowings() returns integer language plpgsql security definer set search_path=public as $$declare n integer;begin
 insert into notifications(user_id,title,message,type,reference_id,dedupe_key)
 select user_id,case when expected_return_date<now() then 'Peminjaman terlambat' else 'Pengembalian segera jatuh tempo' end,
 borrowing_code||' · Batas kembali '||to_char(expected_return_date at time zone 'Asia/Jakarta','DD Mon YYYY HH24:MI')||' WIB','borrowing',id,
 id::text||case when expected_return_date<now() then ':overdue:' else ':due:' end||current_date::text
 from borrowings where status in ('Borrowed','Return Requested') and expected_return_date<now()+interval '24 hours'
 on conflict(dedupe_key) do nothing;
 get diagnostics n=row_count;return n;end$$;
revoke all on function public.notify_due_borrowings() from public,anon,authenticated;
-- Run as database administrator / Supabase Cron: select public.notify_due_borrowings();
commit;

begin;
-- Durable FIFO order. Existing records receive a deterministic order by creation/id.
alter table borrowings add column queue_order bigint;
with ordered as (select id,row_number() over(order by created_at,id) as n from borrowings)
update borrowings b set queue_order=o.n from ordered o where b.id=o.id;
create sequence borrowing_queue_sequence;
select setval('borrowing_queue_sequence',coalesce((select max(queue_order)+1 from borrowings),1),false);
alter table borrowings alter column queue_order set default nextval('borrowing_queue_sequence');
alter table borrowings alter column queue_order set not null;
create unique index borrowing_queue_order on borrowings(queue_order);
create index pending_lab_fifo on borrowings(laboratory_id,queue_order) where status='Pending';

alter function request_borrowing(uuid,integer,timestamptz,timestamptz,text,text,text) rename to request_borrowing_internal;
revoke all on function request_borrowing_internal(uuid,integer,timestamptz,timestamptz,text,text,text) from public,anon,authenticated;
create function request_borrowing(p_inventory uuid,p_quantity integer,p_start timestamptz,p_end timestamptz,p_purpose text,p_subject text default null,p_supervisor text default null)
returns uuid language plpgsql security definer set search_path=public as $$declare lab uuid;begin
 select laboratory_id into lab from inventory where id=p_inventory;
 if lab is null or app_role() is null then raise exception 'Tidak diizinkan';end if;
 -- Serialize enqueue and dequeue for each laboratory before locking inventory.
 perform 1 from laboratories where id=lab for update;
 if p_purpose is null or length(trim(p_purpose))<5 then raise exception 'Tujuan minimal 5 karakter';end if;
 return request_borrowing_internal(p_inventory,p_quantity,p_start,p_end,p_purpose,p_subject,p_supervisor);
end$$;

alter function transition_borrowing(uuid,text,text,text,text) rename to transition_borrowing_internal;
revoke all on function transition_borrowing_internal(uuid,text,text,text,text) from public,anon,authenticated;
create function transition_borrowing(p_id uuid,p_status text,p_note text default null,p_condition text default null,p_evidence text default null)
returns void language plpgsql security definer set search_path=public as $$declare lab uuid;first_id uuid;current_status text;begin
 select laboratory_id into lab from borrowings where id=p_id;
 if lab is null or app_role() is null then raise exception 'Tidak diizinkan';end if;
 perform 1 from laboratories where id=lab for update;
 select status into current_status from borrowings where id=p_id;
 if current_status='Pending' and p_status in ('Approved','Rejected') then
   if not manages(lab) then raise exception 'Memerlukan petugas berwenang';end if;
   select id into first_id from borrowings where laboratory_id=lab and status='Pending' order by queue_order limit 1;
   if first_id is distinct from p_id then raise exception 'Proses permintaan pertama dalam antrean laboratorium terlebih dahulu';end if;
 end if;
 perform transition_borrowing_internal(p_id,p_status,p_note,p_condition,p_evidence);
end$$;

-- Atomic submission of the Linked List draft: one traceable request per item.
create function request_borrowing_batch(p_items jsonb,p_start timestamptz,p_end timestamptz,p_purpose text,p_subject text default null,p_supervisor text default null)
returns uuid[] language plpgsql security definer set search_path=public as $$
declare entry jsonb;lab uuid;ids uuid[]:='{}';begin
 if app_role() is null then raise exception 'Tidak diizinkan';end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' then raise exception 'Daftar alat tidak valid';end if;
 if jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Isi 1 sampai 50 jenis alat';end if;
 if exists(select 1 from jsonb_array_elements(p_items) x where jsonb_typeof(x)<>'object' or x->>'inventory_id' is null or x->>'quantity' is null) then raise exception 'Data alat tidak lengkap';end if;
 if (select count(distinct (x->>'inventory_id')::uuid) from jsonb_array_elements(p_items) x)<>jsonb_array_length(p_items) then raise exception 'Inventaris ganda pada draf';end if;
 -- Global lab lock order avoids deadlocks between multi-lab submissions.
 for lab in select distinct i.laboratory_id from inventory i join jsonb_array_elements(p_items) x on i.id=(x->>'inventory_id')::uuid order by i.laboratory_id loop
   perform 1 from laboratories where id=lab for update;
 end loop;
 for entry in select value from jsonb_array_elements(p_items) order by value->>'inventory_id' loop
   ids:=array_append(ids,request_borrowing((entry->>'inventory_id')::uuid,(entry->>'quantity')::integer,p_start,p_end,p_purpose,p_subject,p_supervisor));
 end loop;
 return ids;
end$$;
revoke all on function request_borrowing(uuid,integer,timestamptz,timestamptz,text,text,text),transition_borrowing(uuid,text,text,text,text),request_borrowing_batch(jsonb,timestamptz,timestamptz,text,text,text) from public,anon,authenticated;
grant execute on function request_borrowing(uuid,integer,timestamptz,timestamptz,text,text,text),transition_borrowing(uuid,text,text,text,text),request_borrowing_batch(jsonb,timestamptz,timestamptz,text,text,text) to authenticated;
commit;

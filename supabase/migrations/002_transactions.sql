begin;
create function public.request_borrowing(p_inventory uuid,p_quantity integer,p_start timestamptz,p_end timestamptz,p_purpose text,p_subject text default null,p_supervisor text default null) returns uuid language plpgsql security definer set search_path=public as $$
declare i inventory; b uuid;begin
 if app_role() not in ('siswa','guru','admin','laboran') or app_role() is null then raise exception 'Tidak diizinkan';end if;
 select * into i from inventory where id=p_inventory for update;
 if not found or i.status<>'active' or i.condition_status not in ('Baik','Sangat Baik') or p_quantity is null or p_quantity<1 or p_quantity>i.available_stock then raise exception 'Stok tidak tersedia';end if;
 if not exists(select 1 from laboratories where id=i.laboratory_id and status='active') then raise exception 'Laboratorium tidak aktif';end if;
 if p_start is null or p_end is null or p_start<now()-interval '5 minutes' or p_end<=p_start or length(trim(p_purpose))<5 then raise exception 'Tanggal atau tujuan tidak valid';end if;
 if exists(select 1 from borrowings b join borrowing_details d on d.borrowing_id=b.id where b.user_id=auth.uid() and d.inventory_id=i.id and b.status not in ('Rejected','Completed','Cancelled') and tstzrange(b.borrowing_date,b.expected_return_date,'[)') && tstzrange(p_start,p_end,'[)')) then raise exception 'Permintaan aktif sudah ada';end if;
 insert into borrowings(user_id,laboratory_id,purpose,subject_name,supervisor_name,borrowing_date,expected_return_date) values(auth.uid(),i.laboratory_id,p_purpose,p_subject,p_supervisor,p_start,p_end) returning id into b;
 insert into borrowing_details(borrowing_id,inventory_id,quantity,condition_before) values(b,i.id,p_quantity,i.condition_status);
 insert into borrowing_logs(borrowing_id,status,activity_description,performed_by) values(b,'Pending','Permintaan diajukan. Menunggu verifikasi petugas.',auth.uid());
 insert into notifications(user_id,title,message,type,reference_id) select id,'Permintaan peminjaman baru',i.name,'borrowing',b from profiles where status='active' and (role='admin' or id=(select responsible_user_id from laboratories where id=i.laboratory_id) or id=auth.uid());
 return b;end$$;

create function public.transition_borrowing(p_id uuid,p_status text,p_note text default null,p_condition text default null,p_evidence text default null) returns void language plpgsql security definer set search_path=public as $$
declare b borrowings; d borrowing_details; i inventory; staff boolean;begin
 select * into b from borrowings where id=p_id for update;
 if not found or app_role() is null then raise exception 'Tidak diizinkan';end if;
 staff:=manages(b.laboratory_id);
 if p_status='Cancelled' then
   if b.user_id<>auth.uid() or b.status<>'Pending' then raise exception 'Tidak dapat dibatalkan';end if;
 elsif p_status='Return Requested' then
   if b.user_id<>auth.uid() or b.status<>'Borrowed' then raise exception 'Tidak dapat mengajukan pengembalian';end if;
 else
   if not staff or b.user_id=auth.uid() then raise exception 'Memerlukan petugas lain yang berwenang';end if;
   if not ((b.status='Pending' and p_status in ('Approved','Rejected')) or (b.status='Approved' and p_status='Ready for Pickup') or (b.status='Ready for Pickup' and p_status='Borrowed') or (b.status='Return Requested' and p_status='Returned') or (b.status='Returned' and p_status='Completed')) then raise exception 'Perubahan status tidak valid';end if;
 end if;
 if p_status='Rejected' and length(trim(coalesce(p_note,'')))<3 then raise exception 'Alasan wajib diisi';end if;
 if p_status='Completed' and (p_condition is null or p_condition not in ('Baik','Rusak Ringan','Rusak Berat','Hilang','Perlu Pemeriksaan')) then raise exception 'Hasil pemeriksaan wajib diisi';end if;
 for d in select * from borrowing_details where borrowing_id=b.id order by inventory_id loop
   select * into i from inventory where id=d.inventory_id for update;
   if p_status='Approved' then
     if i.available_stock<d.quantity or i.status<>'active' or i.condition_status not in ('Baik','Sangat Baik') then raise exception 'Stok tidak mencukupi';end if;
     update inventory set available_stock=available_stock-d.quantity,updated_at=now() where id=i.id;
   elsif p_status='Completed' then
     update borrowing_details set condition_after=p_condition,notes=p_note where id=d.id;
     if p_condition='Baik' then update inventory set available_stock=available_stock+d.quantity,updated_at=now() where id=i.id;
     else
       update inventory set unavailable_stock=unavailable_stock+d.quantity,updated_at=now() where id=i.id;
       insert into damage_reports(inventory_id,reporter_id,report_type,description,image) values(i.id,auth.uid(),case when p_condition='Hilang' then 'Kehilangan' else 'Kerusakan' end,concat('Pengembalian ',b.borrowing_code,': ',p_condition,'. ',p_note),p_evidence);
     end if;
   end if;
 end loop;
 if p_status='Completed' then insert into returns(borrowing_id,received_by,condition_status,notes,evidence_image) values(b.id,auth.uid(),p_condition,p_note,p_evidence);end if;
 update borrowings set status=p_status,approved_by=case when p_status='Approved' then auth.uid() else approved_by end,approved_at=case when p_status='Approved' then now() else approved_at end,rejection_reason=case when p_status='Rejected' then p_note else rejection_reason end,actual_return_date=case when p_status='Returned' then now() else actual_return_date end,updated_at=now() where id=b.id;
 insert into borrowing_logs(borrowing_id,status,activity_description,performed_by) values(b.id,p_status,coalesce(nullif(p_note,''),p_status),auth.uid());
 insert into activity_logs(user_id,activity,description) values(auth.uid(),'borrowing:'||p_status,b.borrowing_code);
 insert into notifications(user_id,title,message,type,reference_id) select id,'Status peminjaman: '||p_status,b.borrowing_code,'borrowing',b.id from profiles where status='active' and (id=b.user_id or role='admin' or id=(select responsible_user_id from laboratories where id=b.laboratory_id));
end$$;

create function public.save_inventory(p_id uuid,p_data jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare i inventory; lab uuid; total integer; delta integer;begin
 lab:=(p_data->>'laboratory_id')::uuid;total:=(p_data->>'total_stock')::integer;
 if not manages(lab) or total<0 or total is null or length(trim(p_data->>'name'))<2 then raise exception 'Data tidak valid';end if;
 if p_id is null then
 insert into inventory(inventory_code,name,category_id,laboratory_id,brand,model,description,image,total_stock,available_stock,condition_status,storage_location,procurement_date,status,created_by)
 values(p_data->>'inventory_code',p_data->>'name',(p_data->>'category_id')::uuid,lab,p_data->>'brand',p_data->>'model',p_data->>'description',p_data->>'image',total,total,p_data->>'condition_status',p_data->>'storage_location',nullif(p_data->>'procurement_date','')::date,p_data->>'status',auth.uid()) returning id into p_id;
 else
 select * into i from inventory where id=p_id for update;
 if not found or not manages(i.laboratory_id) then raise exception 'Tidak diizinkan';end if;
 if lab<>i.laboratory_id and exists(select 1 from borrowing_details d join borrowings b on b.id=d.borrowing_id where d.inventory_id=i.id and b.status not in ('Completed','Cancelled','Rejected')) then raise exception 'Barang memiliki transaksi aktif';end if;
 delta:=total-i.total_stock;
 if i.available_stock+delta<0 then raise exception 'Stok sedang dipinjam atau tidak tersedia';end if;
 update inventory set inventory_code=p_data->>'inventory_code',name=p_data->>'name',category_id=(p_data->>'category_id')::uuid,laboratory_id=lab,brand=p_data->>'brand',model=p_data->>'model',description=p_data->>'description',image=p_data->>'image',total_stock=total,available_stock=i.available_stock+delta,condition_status=p_data->>'condition_status',storage_location=p_data->>'storage_location',procurement_date=nullif(p_data->>'procurement_date','')::date,status=p_data->>'status',updated_at=now() where id=p_id;
 end if;return p_id;end$$;

create function public.record_maintenance(p_data jsonb) returns void language plpgsql security definer set search_path=public as $$declare i inventory;q integer;begin
 select * into i from inventory where id=(p_data->>'inventory_id')::uuid for update;
 q:=coalesce((p_data->>'recovered_quantity')::integer,0);
 if not found or not manages(i.laboratory_id) or q<0 or q>i.unavailable_stock then raise exception 'Data pemeliharaan tidak valid';end if;
 if q>0 and p_data->>'condition_after' not in ('Baik','Sangat Baik') then raise exception 'Barang belum layak pakai';end if;
 insert into maintenance_records(inventory_id,maintenance_type,condition_before,action_description,cost,handled_by,condition_after,maintenance_date,next_maintenance_date,notes,recovered_quantity) values(i.id,p_data->>'maintenance_type',i.condition_status,p_data->>'action_description',nullif(p_data->>'cost','')::numeric,auth.uid(),p_data->>'condition_after',(p_data->>'maintenance_date')::date,nullif(p_data->>'next_maintenance_date','')::date,p_data->>'notes',q);
 update inventory set available_stock=available_stock+q,unavailable_stock=unavailable_stock-q,condition_status=p_data->>'condition_after',status=case when p_data->>'condition_after' in ('Baik','Sangat Baik') then 'active' else 'repair' end,updated_at=now() where id=i.id;
end$$;
create function public.update_my_profile(p_name text,p_class text,p_phone text,p_image text default null) returns void language plpgsql security definer set search_path=public as $$begin
 if app_role() is null or length(trim(p_name))<2 then raise exception 'Tidak valid';end if;
 update profiles set name=left(p_name,100),class_name=left(p_class,50),phone=left(p_phone,20),profile_image=coalesce(p_image,profile_image),updated_at=now() where id=auth.uid();end$$;
create function public.read_notification(p_id uuid) returns void language sql security definer set search_path=public as $$update notifications set is_read=true where id=p_id and user_id=auth.uid()$$;
create function public.activate_map(p_path text,p_name text) returns void language plpgsql security definer set search_path=public as $$begin
 if app_role()<>'admin' or app_role() is null then raise exception 'Tidak diizinkan';end if;
 update school_maps set is_active=false where is_active;
 insert into school_maps(name,file_path,uploaded_by) values(p_name,p_path,auth.uid());
 update laboratories set map_x=null,map_y=null,map_updated_at=now();end$$;
create function public.schedule_notice() returns trigger language plpgsql security definer set search_path=public as $$begin
 insert into notifications(user_id,title,message,type,reference_id) values(new.user_id,'Jadwal laboratorium diperbarui',new.activity_name,'schedule',new.id);return new;end$$;
create trigger schedule_notify after insert or update on schedules for each row execute function schedule_notice();
-- Deny public execution of definer mutations; helpers are safe, read-only predicates.
revoke execute on all functions in schema public from public,anon,authenticated;
grant execute on function app_role(),manages(uuid),sees_borrowing(uuid) to authenticated,anon;
grant execute on function request_borrowing(uuid,integer,timestamptz,timestamptz,text,text,text),transition_borrowing(uuid,text,text,text,text),save_inventory(uuid,jsonb),record_maintenance(jsonb),update_my_profile(text,text,text,text),read_notification(uuid),activate_map(text,text) to authenticated;
commit;

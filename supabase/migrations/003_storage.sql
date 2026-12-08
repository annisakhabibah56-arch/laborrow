begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('inventory','inventory',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('laboratories','laboratories',true,5242880,array['image/jpeg','image/png','image/webp']),
 ('school-maps','school-maps',true,10485760,array['image/jpeg','image/png','image/webp']),
 ('profiles','profiles',false,5242880,array['image/jpeg','image/png','image/webp']),
 ('damage','damage',false,5242880,array['image/jpeg','image/png','image/webp']),
 ('returns','returns',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy public_images on storage.objects for select using(bucket_id in ('inventory','laboratories','school-maps'));
-- Paths: inventory/<lab UUID>/<random file>; private files: <user UUID>/<random file>.
create policy inventory_upload on storage.objects for insert to authenticated with check(bucket_id='inventory' and public.manages(((storage.foldername(name))[1])::uuid));
create policy admin_image_upload on storage.objects for insert to authenticated with check(bucket_id in ('laboratories','school-maps') and public.app_role()='admin');
create policy own_private_upload on storage.objects for insert to authenticated with check(bucket_id in ('profiles','damage','returns') and (storage.foldername(name))[1]=auth.uid()::text and public.app_role() is not null);
create policy private_image_read on storage.objects for select to authenticated using(
 (bucket_id in ('profiles','damage','returns') and (storage.foldername(name))[1]=auth.uid()::text)
 or (bucket_id='damage' and exists(select 1 from public.damage_reports d join public.inventory i on i.id=d.inventory_id where d.image=name and public.manages(i.laboratory_id)))
 or (bucket_id='returns' and exists(select 1 from public.returns r join public.borrowings b on b.id=r.borrowing_id where r.evidence_image=name and (b.user_id=auth.uid() or public.manages(b.laboratory_id))))
);
commit;

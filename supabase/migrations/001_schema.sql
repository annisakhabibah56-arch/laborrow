begin;
create extension if not exists pgcrypto;
create extension if not exists btree_gist;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete restrict, name varchar(100) not null,
 username varchar(50) unique, email text not null, role text not null default 'siswa' check(role in ('admin','laboran','guru','siswa')),
 class_name text, phone text, profile_image text, status text not null default 'active' check(status in ('active','inactive')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.laboratories (
 id uuid primary key default gen_random_uuid(), laboratory_code text not null unique, name text not null, type text not null,
 building text, floor text, room_number text, capacity integer check(capacity >= 0), description text, image text,
 responsible_user_id uuid references profiles(id) on delete restrict, status text not null default 'active' check(status in ('active','inactive')),
 map_x numeric(6,3) check(map_x between 0 and 100), map_y numeric(6,3) check(map_y between 0 and 100), map_label text,
 map_visible boolean not null default true, map_updated_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check((map_x is null)=(map_y is null))
);
create table public.school_maps (
 id uuid primary key default gen_random_uuid(), name text not null, file_path text not null, version_label text, source_description text,
 is_active boolean not null default true, uploaded_by uuid references profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index one_active_map on school_maps(is_active) where is_active;
create table public.categories(id uuid primary key default gen_random_uuid(),name text not null unique,description text,created_at timestamptz not null default now());
create table public.inventory (
 id uuid primary key default gen_random_uuid(), inventory_code text not null unique, name text not null,
 category_id uuid not null references categories(id) on delete restrict, laboratory_id uuid not null references laboratories(id) on delete restrict,
 brand text, model text, description text, image text, total_stock integer not null check(total_stock>=0), available_stock integer not null,
 unavailable_stock integer not null default 0 check(unavailable_stock>=0),
 condition_status text not null default 'Baik', storage_location text not null, procurement_date date,
 status text not null default 'active' check(status in ('active','inactive','repair')),
 created_by uuid references profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(available_stock>=0 and available_stock+unavailable_stock<=total_stock)
);
create index inventory_search on inventory using gin(to_tsvector('simple',name || ' ' || inventory_code));
create index inventory_lab on inventory(laboratory_id);
create table public.borrowings (
 id uuid primary key default gen_random_uuid(), borrowing_code text not null unique default ('LB-'||upper(substr(gen_random_uuid()::text,1,8))),
 user_id uuid not null references profiles(id) on delete restrict, laboratory_id uuid not null references laboratories(id),
 purpose text not null, subject_name text, supervisor_name text, borrowing_date timestamptz not null, expected_return_date timestamptz not null,
 actual_return_date timestamptz, status text not null default 'Pending' check(status in ('Pending','Approved','Rejected','Ready for Pickup','Borrowed','Return Requested','Returned','Completed','Cancelled')),
 approved_by uuid references profiles(id), approved_at timestamptz,rejection_reason text,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),check(expected_return_date>borrowing_date)
);
create index borrowing_user on borrowings(user_id); create index borrowing_status_date on borrowings(status,expected_return_date);
create table public.borrowing_details (
 id uuid primary key default gen_random_uuid(), borrowing_id uuid not null references borrowings(id) on delete restrict,
 inventory_id uuid not null references inventory(id) on delete restrict,quantity integer not null check(quantity>0),condition_before text not null,condition_after text,notes text,unique(borrowing_id,inventory_id)
);
create table public.borrowing_logs(id uuid primary key default gen_random_uuid(),borrowing_id uuid not null references borrowings(id),status text not null,activity_description text not null,performed_by uuid references profiles(id),created_at timestamptz not null default now());
create table public.returns(id uuid primary key default gen_random_uuid(),borrowing_id uuid not null unique references borrowings(id),received_by uuid not null references profiles(id),return_date timestamptz not null default now(),condition_status text not null,notes text,evidence_image text,created_at timestamptz not null default now());
create table public.schedules (
 id uuid primary key default gen_random_uuid(),laboratory_id uuid not null references laboratories(id),user_id uuid not null references profiles(id),
 activity_name text not null,subject_name text,class_name text,start_datetime timestamptz not null,end_datetime timestamptz not null,description text,
 status text not null default 'scheduled' check(status in ('scheduled','completed','cancelled')),created_at timestamptz not null default now(),
 check(end_datetime>start_datetime),exclude using gist(laboratory_id with =,tstzrange(start_datetime,end_datetime,'[)') with &&) where(status<>'cancelled')
);
create table public.damage_reports (
 id uuid primary key default gen_random_uuid(),inventory_id uuid not null references inventory(id),reporter_id uuid not null references profiles(id),
 report_type text not null,description text not null,image text,status text not null default 'Pending' check(status in ('Pending','Reviewing','In Repair','Resolved','Closed')),
 handled_by uuid references profiles(id),handling_notes text,created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table public.maintenance_records (
 id uuid primary key default gen_random_uuid(),inventory_id uuid not null references inventory(id),maintenance_type text not null,condition_before text not null,
 action_description text not null,cost numeric(12,2) check(cost>=0),handled_by uuid not null references profiles(id),condition_after text not null,
 maintenance_date date not null,next_maintenance_date date,notes text,recovered_quantity integer not null default 0 check(recovered_quantity>=0),created_at timestamptz not null default now()
);
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references profiles(id),title text not null,message text not null,type text not null,reference_id uuid,is_read boolean not null default false,created_at timestamptz not null default now());
create index notification_user on notifications(user_id,created_at desc);
create table public.activity_logs(id uuid primary key default gen_random_uuid(),user_id uuid references profiles(id),activity text not null,description text not null,created_at timestamptz not null default now());
create table public.settings(id boolean primary key default true check(id),school_name text not null default 'SMA Negeri 1 Lamongan',school_description text,updated_at timestamptz not null default now());
insert into settings(id) values(true);

create function public.app_role() returns text language sql stable security definer set search_path=public as $$select role from profiles where id=auth.uid() and status='active'$$;
create function public.manages(lab uuid) returns boolean language sql stable security definer set search_path=public as $$select coalesce(app_role()='admin' or (app_role()='laboran' and exists(select 1 from laboratories where id=lab and responsible_user_id=auth.uid())),false)$$;
create function public.sees_borrowing(b uuid) returns boolean language sql stable security definer set search_path=public as $$select exists(select 1 from borrowings where id=b and (user_id=auth.uid() or manages(laboratory_id)))$$;
create function public.on_signup() returns trigger language plpgsql security definer set search_path=public as $$begin
 insert into profiles(id,name,email) values(new.id,left(coalesce(nullif(new.raw_user_meta_data->>'name',''),'Pengguna'),100),new.email);return new;end$$;
create trigger auth_signup after insert on auth.users for each row execute function on_signup();
create function public.audit_row() returns trigger language plpgsql security definer set search_path=public as $$begin
 insert into activity_logs(user_id,activity,description) values(auth.uid(),tg_table_name||':'||tg_op,jsonb_build_object('id',new.id,'before',case when tg_op='UPDATE' then to_jsonb(old) else null end,'after',to_jsonb(new))::text);return new;end$$;
create trigger inventory_audit after insert or update on inventory for each row execute function audit_row();
create trigger laboratory_audit after insert or update on laboratories for each row execute function audit_row();
create trigger map_audit after insert or update on school_maps for each row execute function audit_row();
create trigger profile_audit after update on profiles for each row execute function audit_row();

do $$declare t text;begin foreach t in array array['profiles','laboratories','school_maps','categories','inventory','borrowings','borrowing_details','borrowing_logs','returns','schedules','damage_reports','maintenance_records','notifications','activity_logs','settings'] loop execute format('alter table public.%I enable row level security',t);end loop;end$$;
create policy profile_read on profiles for select to authenticated using(id=auth.uid() or app_role()='admin' or exists(select 1 from borrowings b where b.user_id=profiles.id and manages(b.laboratory_id)));
create policy profile_update on profiles for update to authenticated using(app_role()='admin') with check(app_role()='admin');
create policy lab_read on laboratories for select using(true);
create policy lab_write on laboratories for all to authenticated using(app_role()='admin') with check(app_role()='admin');
create policy maps_read on school_maps for select using(true);
create policy maps_write on school_maps for all to authenticated using(app_role()='admin') with check(app_role()='admin');
create policy category_read on categories for select using(true);
create policy category_write on categories for all to authenticated using(app_role()='admin') with check(app_role()='admin');
create policy inventory_read on inventory for select using(status='active' or manages(laboratory_id));
create policy inventory_insert on inventory for insert to authenticated with check(manages(laboratory_id));
-- Inventory updates occur only via RPC: arbitrary available_stock writes are forbidden.
create policy borrowing_read on borrowings for select to authenticated using(user_id=auth.uid() or manages(laboratory_id));
create policy details_read on borrowing_details for select to authenticated using(sees_borrowing(borrowing_id));
create policy log_read on borrowing_logs for select to authenticated using(sees_borrowing(borrowing_id));
create policy returns_read on returns for select to authenticated using(sees_borrowing(borrowing_id));
create policy schedule_read on schedules for select to authenticated using(app_role() is not null);
create policy schedule_write on schedules for all to authenticated using(manages(laboratory_id)) with check(manages(laboratory_id));
create policy damage_read on damage_reports for select to authenticated using(reporter_id=auth.uid() or exists(select 1 from inventory i where i.id=inventory_id and manages(i.laboratory_id)));
create policy damage_insert on damage_reports for insert to authenticated with check(reporter_id=auth.uid() and app_role() is not null);
create policy damage_update on damage_reports for update to authenticated using(exists(select 1 from inventory i where i.id=inventory_id and manages(i.laboratory_id))) with check(exists(select 1 from inventory i where i.id=inventory_id and manages(i.laboratory_id)));
create policy maintenance_read on maintenance_records for select to authenticated using(app_role() is not null);
create policy notification_read on notifications for select to authenticated using(user_id=auth.uid());
create policy activity_read on activity_logs for select to authenticated using(app_role()='admin');
create policy settings_read on settings for select using(true);
create policy settings_update on settings for update to authenticated using(app_role()='admin') with check(app_role()='admin');

revoke all on all tables in schema public from anon,authenticated;
grant select on laboratories,school_maps,categories,inventory,settings to anon,authenticated;
grant select on profiles,borrowings,borrowing_details,borrowing_logs,returns,schedules,damage_reports,maintenance_records,notifications,activity_logs to authenticated;
grant insert,update on laboratories,school_maps,categories,schedules,damage_reports to authenticated;
grant insert on inventory to authenticated;
grant update(name,username,role,class_name,phone,status,updated_at) on profiles to authenticated;
grant update(school_name,school_description,updated_at) on settings to authenticated;
commit;

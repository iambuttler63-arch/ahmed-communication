create table repair_requests(id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 80),
 mobile text not null check(mobile ~ '^[6-9][0-9]{9}$'), district text not null check(district in('Doda','Kishtwar')), town text not null,
 device text not null check(device in('Mobile','Laptop')), brand text, model text, problem text not null check(length(problem)<=1000),
 location text, status text not null default 'New', notes text default '', created_at timestamptz default now());
alter table repair_requests enable row level security;
create policy r1 on repair_requests for insert with check(status='New' and coalesce(notes,'')='');
create policy r2 on repair_requests for select using(is_admin());
create policy r3 on repair_requests for update using(is_admin());

create table inventory_movements(id bigint generated always as identity primary key, product_id uuid references products on delete cascade, change int not null, stock_after int not null, created_at timestamptz default now());
alter table inventory_movements enable row level security;
create policy m1 on inventory_movements for select using(is_admin());
create function log_stock() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into inventory_movements(product_id,change,stock_after) values(new.id,new.stock-old.stock,new.stock); return new; end$$;
create trigger stock_log after update of stock on products for each row when(old.stock<>new.stock) execute function log_stock();

-- Cancelling a paid order returns its stock (unpaid expiry is handled in place_order).
create function on_order_status() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if old.status='Cancelled' and new.status not in('Cancelled','Refund Initiated','Refunded') then raise exception 'Cancelled orders cannot be reopened'; end if;
 if new.status='Cancelled' and old.status not in('Cancelled','Payment Pending','Refund Initiated','Refunded') then
  update products p set stock=p.stock+i.qty from order_items i where i.order_id=new.id and p.id=i.product_id; end if;
 return new; end$$;
create trigger order_status before update of status on orders for each row execute function on_order_status();

alter table order_items drop constraint order_items_product_id_fkey,
 add constraint order_items_product_id_fkey foreign key(product_id) references products;
alter table settings add column about text default '', add column privacy text default '', add column terms text default '', add column refunds text default '';

insert into storage.buckets(id,name,public) values('products','products',true) on conflict do nothing;
create policy product_upload on storage.objects for insert with check(bucket_id='products' and public.is_admin());

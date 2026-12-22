create table profiles(id uuid primary key references auth.users, is_admin boolean not null default false);
create table products(id uuid primary key default gen_random_uuid(), name text not null, brand text, category text not null,
 kind text not null check(kind in('New','Second-Hand','Refurbished')), condition text check(condition in('Like New','Excellent','Good','Fair','Refurbished')),
 price int not null check(price>0), stock int not null check(stock>=0), details text, defects text, image_url text,
 active boolean default true, created_at timestamptz default now(),
 check(kind='New' or (stock<=1 and condition is not null)));
create table settings(id int primary key default 1 check(id=1), address text default '', phone text default '', hours text default '', fee_doda int default 0, fee_kishtwar int default 0);
insert into settings default values;
create table orders(id uuid primary key default gen_random_uuid(), code text unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
 name text not null, mobile text not null, district text not null check(district in('Doda','Kishtwar')),
 fulfilment text not null check(fulfilment in('delivery','pickup')), address text, pin text, total int not null default 0,
 status text not null default 'Payment Pending', rp_order text unique, rp_payment text unique, created_at timestamptz default now());
create table order_items(order_id uuid references orders, product_id uuid references products, name text, price int, qty int check(qty>0), primary key(order_id,product_id));

create function is_admin() returns boolean language sql security definer set search_path=public as
$$select exists(select 1 from profiles where id=auth.uid() and is_admin)$$;
alter table profiles enable row level security;
alter table products enable row level security;
alter table settings enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
create policy a on products for select using(active or is_admin());
create policy b on products for all using(is_admin()) with check(is_admin());
create policy c on settings for select using(true);
create policy d on settings for update using(is_admin());
create policy e on orders for select using(is_admin());
create policy f on orders for update using(is_admin());
create policy g on order_items for select using(is_admin());

-- Reserves stock atomically; unpaid orders release it after 20 minutes.
create function place_order(c jsonb, items jsonb) returns orders language plpgsql set search_path=public as $$
declare o orders; i record; p products; sum int:=0;
begin
 with x as (update orders set status='Cancelled' where status='Payment Pending' and created_at<now()-interval '20 minutes' returning id)
 update products pr set stock=pr.stock+t.q from (select product_id,sum(qty) q from order_items where order_id in(select id from x) group by 1) t where pr.id=t.product_id;
 insert into orders(name,mobile,district,fulfilment,address,pin) values(c->>'name',c->>'mobile',c->>'district',c->>'fulfilment',c->>'address',c->>'pin') returning * into o;
 for i in select (v->>'id')::uuid id,(v->>'qty')::int qty from jsonb_array_elements(items) v order by 1 loop
  select * into p from products where id=i.id and active for update;
  if p.id is null or i.qty<1 or p.stock<i.qty then raise exception 'An item is no longer available'; end if;
  update products set stock=stock-i.qty where id=p.id;
  insert into order_items values(o.id,p.id,p.name,p.price,i.qty); sum:=sum+p.price*i.qty;
 end loop;
 if sum=0 then raise exception 'Cart is empty'; end if;
 if o.fulfilment='delivery' then select sum+case o.district when 'Doda' then fee_doda else fee_kishtwar end into sum from settings; end if;
 update orders set total=sum where id=o.id returning * into o; return o;
end$$;
revoke execute on function place_order from public,anon,authenticated;
grant execute on function place_order to service_role;

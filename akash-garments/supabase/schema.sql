-- Akash Garments: optional Supabase schema (run in Supabase → SQL Editor)
-- Then set CONFIG.supabase + CONFIG.products.source / CONFIG.orders.store in js/config.js

create table if not exists products (
  id          text primary key,
  name        text not null,
  category    text not null check (category in ('men','women','kids','ethnic','winter')),
  price       integer not null check (price > 0),
  mrp         integer not null,
  sizes       text[] not null default '{}',
  colors      text[] not null default '{}',
  images      text[] not null default '{}',
  description text default '',
  in_stock    boolean not null default true,
  new_arrival boolean not null default false,
  best_seller boolean not null default false,
  added_on    date default current_date
);

-- Sequential order numbers: AG-1001, AG-1002, ...
create sequence if not exists order_no start 1001;

create table if not exists orders (
  id         text primary key default ('AG-' || nextval('order_no')),
  phone      text not null check (phone ~ '^[6-9][0-9]{9}$'),
  total      integer not null,
  status     text not null default 'New' check (status in ('New','Confirmed','Shipped','Delivered')),
  data       jsonb not null,          -- full order: customer, items, totals, payment, note
  created_at timestamptz not null default now()
);

alter table products enable row level security;
alter table orders   enable row level security;

-- Anyone can read products; only logged-in admins can change them
create policy "products are public" on products for select using (true);
create policy "admins manage products" on products for all to authenticated using (true) with check (true);

-- Customers (anon key) cannot read or write orders directly; they use place_order() below
create policy "admins manage orders" on orders for all to authenticated using (true) with check (true);

-- Customers place orders through this function so they get the new order ID back
-- without being allowed to read the orders table.
create or replace function place_order(p_phone text, p_total integer, p_data jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare new_id text;
begin
  insert into orders (phone, total, data) values (p_phone, p_total, p_data) returning id into new_id;
  update orders set data = jsonb_set(data, '{id}', to_jsonb(new_id)) where id = new_id;
  return new_id;
end $$;
grant execute on function place_order(text, integer, jsonb) to anon;

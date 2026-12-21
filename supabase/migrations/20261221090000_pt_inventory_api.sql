-- REVIEW AGAINST THE REAL SCHEMA; use staging first.
-- Assumes public.products(id, stock integer, price numeric)
-- and public.staff_members(user_id uuid, role, active boolean).
begin;

create table public.pt_inventory_suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150),
  contact text,
  phone text,
  city text,
  created_at timestamptz not null default now()
);

create table public.pt_inventory_movements (
  request_id uuid primary key,
  product_id text not null,
  actor uuid not null references auth.users(id),
  kind text not null check (kind in ('in', 'out', 'sale')),
  quantity integer not null check (quantity between 1 and 10000),
  resulting_stock integer not null check (resulting_stock >= 0),
  reason text not null check (length(trim(reason)) between 1 and 250),
  payment text check (payment in ('Cash', 'UPI', 'Card', 'Other')),
  unit_price numeric,
  total numeric,
  created_at timestamptz not null default now(),
  check ((kind = 'sale' and payment is not null and unit_price is not null and total is not null)
      or (kind <> 'sale' and payment is null and unit_price is null and total is null))
);

create index pt_inventory_movements_product_idx on public.pt_inventory_movements(product_id, created_at desc);

alter table public.pt_inventory_suppliers enable row level security;
alter table public.pt_inventory_movements enable row level security;
revoke all on public.pt_inventory_suppliers, public.pt_inventory_movements from public, anon, authenticated;
grant select, insert on public.pt_inventory_suppliers to service_role;
grant select, insert on public.pt_inventory_movements to service_role;

create function public.pt_inventory_move(
  p_request_id uuid,
  p_product_id text,
  p_quantity integer,
  p_kind text,
  p_actor uuid,
  p_reason text,
  p_payment text
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_existing public.pt_inventory_movements%rowtype;
  v_stock integer;
  v_price numeric;
  v_next integer;
  v_record public.pt_inventory_movements%rowtype;
begin
  if not exists (
    select 1 from public.staff_members
    where user_id = p_actor and active = true and role::text = 'owner'
  ) then raise exception 'STAFF_ACCESS_REQUIRED'; end if;

  if p_request_id is null or p_product_id is null
    or length(p_product_id) not between 1 and 128
    or p_quantity is null or p_quantity not between 1 and 10000
    or p_kind is null or p_kind not in ('in', 'out', 'sale')
    or p_reason is null or length(trim(p_reason)) not between 1 and 250
    or (p_kind = 'sale' and (p_payment is null or p_payment not in ('Cash', 'UPI', 'Card', 'Other')))
    or (p_kind <> 'sale' and p_payment is not null)
  then raise exception 'INVALID_MOVEMENT'; end if;

  -- Serialize retries sharing the same operation ID.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request_id::text, 0));
  select * into v_existing from public.pt_inventory_movements where request_id = p_request_id;

  if found then
    if v_existing.actor <> p_actor or v_existing.product_id <> p_product_id
      or v_existing.quantity <> p_quantity or v_existing.kind <> p_kind
      or v_existing.reason <> p_reason or v_existing.payment is distinct from p_payment
    then raise exception 'REQUEST_CONFLICT'; end if;
    return to_jsonb(v_existing);
  end if;

  -- Lock the actual existing product row; no duplicate stock table.
  select stock, price into v_stock, v_price
  from public.products where id::text = p_product_id for update;
  if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;
  if v_stock is null or v_stock < 0 then raise exception 'INVALID_MOVEMENT'; end if;
  if p_kind <> 'in' and v_stock < p_quantity then raise exception 'INSUFFICIENT_STOCK'; end if;
  if p_kind = 'sale' and (v_price is null or v_price < 0) then raise exception 'INVALID_MOVEMENT'; end if;

  v_next := case when p_kind = 'in' then v_stock + p_quantity else v_stock - p_quantity end;
  update public.products set stock = v_next where id::text = p_product_id;

  insert into public.pt_inventory_movements
    (request_id, product_id, actor, kind, quantity, resulting_stock, reason, payment, unit_price, total)
  values
    (p_request_id, p_product_id, p_actor, p_kind, p_quantity, v_next, p_reason, p_payment,
      case when p_kind = 'sale' then v_price end,
      case when p_kind = 'sale' then v_price * p_quantity end)
  returning * into v_record;
  return to_jsonb(v_record);
end;
$$;

revoke all on function public.pt_inventory_move(uuid,text,integer,text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.pt_inventory_move(uuid,text,integer,text,uuid,text,text) to service_role;

commit;

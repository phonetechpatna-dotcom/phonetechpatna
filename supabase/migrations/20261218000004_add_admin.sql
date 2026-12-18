begin;

create table public.staff_members (
  user_id uuid primary key references auth.users(id) on delete restrict,
  role text not null check (role in ('owner','catalog','fulfillment','support')),
  active boolean not null default true,
  display_name text check (char_length(display_name) <= 120)
);

create table public.admin_activity (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  entity text not null,
  entity_id text not null,
  action text not null,
  reason text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create table public.order_payments (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id),
  kind text not null check (kind in ('collection','refund')),
  amount bigint not null check (amount > 0),
  reference text not null check (length(trim(reference)) between 1 and 120),
  recorded_by uuid not null,
  paid_on date not null,
  note text,
  unique (order_id, kind, reference)
);

create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  delivery_pins text[],
  contact_address text,
  contact_url text check (contact_url is null or contact_url ~ '^https://[^[:space:]]+$'),
  terms_url text check (terms_url is null or terms_url ~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$'),
  privacy_url text check (privacy_url is null or privacy_url ~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$'),
  warranty_text text
);
insert into public.store_settings (id) values (1);

alter table public.products
  add column sku text,
  add column archived_at timestamptz,
  add column gallery_images text[] not null default '{}',
  add column low_stock_threshold integer not null default 2 check (low_stock_threshold >= 0),
  add column stock_level text generated always as (
    case when stock = 0 then 'out' when stock <= low_stock_threshold then 'low' else 'available' end
  ) stored,
  add constraint product_gallery_length check (cardinality(gallery_images) <= 12);
create unique index products_sku_unique on public.products(lower(sku)) where sku is not null;

alter table public.orders
  add column reference text generated always as (id::text) stored,
  add column payment_status text not null default 'pending',
  add column collected_total bigint not null default 0,
  add column refunded_total bigint not null default 0,
  add column courier text,
  add column tracking_number text,
  add column tracking_url text,
  add column expected_delivery date,
  add column stock_restored_at timestamptz;

alter table public.order_items add column product_snapshot jsonb;

create function public.capture_order_product() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select jsonb_build_object('name', name, 'sku', sku, 'storage', storage,
    'color', color, 'condition', condition, 'image', image) into new.product_snapshot
  from public.products where id = new.product_id;
  return new;
end;
$$;
revoke all on function public.capture_order_product() from public, anon, authenticated;
create trigger capture_order_product before insert on public.order_items
for each row execute function public.capture_order_product();

alter table public.sell_requests
  add column lead_status text not null default 'new' check (lead_status in ('new','contacted','quoted','accepted','declined','completed')),
  add column assigned_to uuid references public.staff_members(user_id),
  add column offer_amount integer check (offer_amount >= 0),
  add column internal_notes text;

-- Public submissions may only set customer-provided fields.
revoke all on public.sell_requests from public, anon, authenticated;
grant insert (name, phone, device, condition, condition_answers) on public.sell_requests to anon, authenticated;
grant select on public.sell_requests to authenticated;

alter table public.product_reviews add column verified_order_id uuid references public.orders(id);
-- Historical verification flags had no linked order. Require verification through the admin workflow again.
update public.product_reviews set verified_purchase = false where verified_purchase;

create function public.admin_role() returns text
language sql stable security definer set search_path = ''
as $$
  select role from public.staff_members where user_id = auth.uid() and active;
$$;
revoke all on function public.admin_role() from public, anon, authenticated;
grant execute on function public.admin_role() to authenticated;

alter table public.staff_members enable row level security;
alter table public.admin_activity enable row level security;
alter table public.order_payments enable row level security;
alter table public.store_settings enable row level security;

revoke all on public.staff_members, public.admin_activity, public.order_payments, public.store_settings from public, anon, authenticated;
grant select on public.staff_members, public.admin_activity, public.order_payments to authenticated;
grant select on public.store_settings to anon, authenticated;
create policy store_settings_read on public.store_settings for select to anon, authenticated using (true);

create policy staff_directory on public.staff_members for select to authenticated
using (user_id = auth.uid() or (active and public.admin_role() = 'support') or public.admin_role() = 'owner');
create policy owner_read_activity on public.admin_activity for select to authenticated
using (public.admin_role() = 'owner');
create policy fulfillment_read_activity on public.admin_activity for select to authenticated
using (public.admin_role() = 'fulfillment' and entity in ('order', 'payment'));
create policy staff_read_payments on public.order_payments for select to authenticated
using (public.admin_role() in ('owner', 'fulfillment'));
create policy staff_read_products on public.products for select to authenticated
using (public.admin_role() in ('owner', 'catalog'));
create policy staff_read_orders on public.orders for select to authenticated
using (public.admin_role() in ('owner', 'fulfillment'));
create policy staff_read_order_items on public.order_items for select to authenticated
using (public.admin_role() in ('owner', 'fulfillment'));
create policy staff_read_sell_requests on public.sell_requests for select to authenticated
using (public.admin_role() in ('owner', 'support'));

-- Keep order identifiers used for review verification out of public SELECTs.
revoke select on public.product_reviews from public, anon, authenticated;
grant select (id, product_id, rating, display_name, comment, published, created_at,
  pros, photo_urls, helpful_count, title, verified_purchase) on public.product_reviews to anon, authenticated;
create policy staff_read_reviews on public.product_reviews for select to authenticated
using (public.admin_role() in ('owner', 'support'));

-- Review RPCs must remain public-approved even when a staff member calls from the storefront.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do nothing;
create policy staff_upload_product_images on storage.objects for insert to authenticated
with check (bucket_id = 'product-images' and public.admin_role() in ('owner','catalog'));

revoke insert, update, delete, truncate on public.products, public.orders, public.order_items
from public, anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.orders, public.order_items to authenticated;

create function public.admin_write(
  operation text,
  record_id text default null,
  payload jsonb default '{}'::jsonb
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  staff_role text := public.admin_role();
  actor uuid := auth.uid();
  target_relation text;
  reason text := nullif(btrim(payload->>'reason'), '');
  old_data jsonb;
  new_data jsonb;
  product public.products%rowtype;
  current_order public.orders%rowtype;
  payment public.order_payments%rowtype;
  review public.product_reviews%rowtype;
  next_status text;
  image_list text[];
  amount bigint;
  adjustment integer;
  stock_update record;
  restored_quantity integer;
  restore_stock boolean := false;
begin
  if actor is null or staff_role is null then
    raise exception 'Staff access required' using errcode = '42501';
  end if;

  case operation
  when 'product.save', 'product.archive', 'stock.adjust' then
    if staff_role not in ('owner','catalog') then raise exception 'Catalog access required' using errcode = '42501'; end if;
    target_relation := 'product';
    if record_id is not null then
      select * into product from public.products where id = record_id::bigint for update;
      if not found then raise exception 'Product not found'; end if;
      old_data := to_jsonb(product);
      if product.archived_at is not null then raise exception 'This product is archived'; end if;
    end if;

    if operation = 'stock.adjust' then
      if record_id is null or reason is null then raise exception 'A product and reason are required'; end if;
      adjustment := (payload->>'adjustment')::integer;
      if adjustment is null or adjustment = 0 or product.stock + adjustment < 0 then raise exception 'Enter an adjustment that keeps stock nonnegative'; end if;
      update public.products set stock = stock + adjustment where id = product.id returning * into product;
    elsif operation = 'product.archive' then
      if record_id is null or reason is null then raise exception 'An archive reason is required'; end if;
      update public.products set active = false, featured = false, archived_at = now()
      where id = product.id returning * into product;
    else
      select coalesce(array_agg(value order by position), '{}') into image_list
      from jsonb_array_elements_text(coalesce(payload->'gallery_images','[]')) with ordinality as images(value,position);
      if length(btrim(coalesce(payload->>'name',''))) not between 1 and 160
        or length(btrim(coalesce(payload->>'brand',''))) not between 1 and 80
        or length(btrim(coalesce(payload->>'category',''))) not between 1 and 80
        or length(btrim(coalesce(payload->>'condition',''))) not between 1 and 80
        or coalesce(payload->>'image','') !~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$'
        or exists(select 1 from unnest(image_list) url where coalesce(url,'') !~ '^(https://[^[:space:]]+|/[^/[:space:]][^[:space:]]*)$')
        then raise exception 'Enter a name, brand, category, condition and valid image URLs'; end if;
      if record_id is null then
        if coalesce((payload->>'stock')::integer, 0) > 0 and reason is null then raise exception 'Enter a reason for the opening stock'; end if;
        insert into public.products (name,brand,category,condition,image,price,mrp,stock,active)
        values (btrim(payload->>'name'),btrim(payload->>'brand'),btrim(payload->>'category'),btrim(payload->>'condition'),
          payload->>'image',(payload->>'price')::integer,(payload->>'mrp')::integer,
          coalesce((payload->>'stock')::integer,0),false) returning * into product;
      end if;
      update public.products set name = btrim(payload->>'name'), brand = btrim(payload->>'brand'),
        category = btrim(payload->>'category'), condition = btrim(payload->>'condition'), image = payload->>'image',
        price = (payload->>'price')::integer, mrp = (payload->>'mrp')::integer,
        sku = nullif(btrim(payload->>'sku'),''), storage = nullif(btrim(payload->>'storage'),''),
        color = nullif(btrim(payload->>'color'),''), variant_group = nullif(btrim(payload->>'variant_group'),''),
        use_cases = array(select value from jsonb_array_elements_text(coalesce(payload->'use_cases','[]'))),
        gallery_images = image_list, low_stock_threshold = (payload->>'low_stock_threshold')::integer,
        active = coalesce((payload->>'active')::boolean,false), featured = coalesce((payload->>'featured')::boolean,false)
      where id = product.id returning * into product;
    end if;
    record_id := product.id::text;
    new_data := to_jsonb(product);

  when 'order.update', 'order.note', 'payment.record' then
    if staff_role not in ('owner','fulfillment') then raise exception 'Fulfillment access required' using errcode = '42501'; end if;
    select * into current_order from public.orders where id = record_id::uuid for update;
    if not found then raise exception 'Order not found'; end if;
    target_relation := 'order';
    old_data := to_jsonb(current_order) - array['customer_name','customer_phone','shipping_address','user_id'];

    if operation = 'order.note' then
      if reason is null then raise exception 'Enter a note'; end if;
    elsif operation = 'payment.record' then
      amount := (payload->>'amount')::bigint;
      next_status := payload->>'kind';
      if next_status not in ('collection','refund') or next_status is null or coalesce(amount,0) <= 0 then raise exception 'Enter a valid amount and payment type'; end if;
      select * into payment from public.order_payments
      where order_id = current_order.id and kind = next_status and reference = btrim(payload->>'reference');
      if found then
        if payment.amount = amount and payment.paid_on = (payload->>'paid_on')::date then return record_id; end if;
        raise exception 'That payment reference already has a different amount or date';
      end if;
      if next_status = 'refund' and (reason is null or amount > current_order.collected_total - current_order.refunded_total) then
        raise exception 'Enter a refund reason and an amount within the collected balance';
      end if;
      if next_status = 'collection' and (current_order.status in ('cancelled','returned')
        or amount > current_order.total - current_order.collected_total + current_order.refunded_total) then
        raise exception 'Collection exceeds the outstanding amount or the order is closed';
      end if;
      insert into public.order_payments(order_id,kind,amount,reference,recorded_by,paid_on,note)
      values(current_order.id,next_status,amount,btrim(payload->>'reference'),actor,(payload->>'paid_on')::date,reason) returning * into payment;
      update public.orders set
        collected_total = collected_total + case when next_status = 'collection' then amount else 0 end,
        refunded_total = refunded_total + case when next_status = 'refund' then amount else 0 end,
        payment_status = case
          when next_status = 'refund' and collected_total = refunded_total + amount then 'refunded'
          when next_status = 'refund' then 'partially_refunded'
          when collected_total + amount - refunded_total = total then 'paid'
          else 'partial' end
      where id = current_order.id returning * into current_order;
      new_data := jsonb_build_object('payment', to_jsonb(payment), 'status', current_order.payment_status);
    else
      next_status := coalesce(payload->>'status',current_order.status);
      if next_status <> current_order.status and not (
        case current_order.status
          when 'pending' then next_status in ('confirmed','cancelled')
          when 'confirmed' then next_status in ('packed','cancelled')
          when 'packed' then next_status in ('shipped','cancelled')
          when 'shipped' then next_status in ('out_for_delivery','failed_delivery','return_requested')
          when 'out_for_delivery' then next_status in ('delivered','failed_delivery')
          when 'failed_delivery' then next_status in ('out_for_delivery','return_requested')
          when 'delivered' then next_status = 'return_requested'
          when 'return_requested' then next_status = 'returned'
          else false end
      ) then raise exception 'Invalid fulfillment transition'; end if;

      if next_status <> current_order.status and next_status in ('cancelled','failed_delivery','return_requested','returned') and reason is null then
        raise exception 'Enter a reason for this status change';
      end if;
      if next_status = 'returned' and next_status <> current_order.status and (payload->>'return_received')::boolean is distinct from true then
        raise exception 'Confirm physical receipt of the return';
      end if;
      restore_stock := next_status <> current_order.status and (
        next_status = 'cancelled' or (next_status = 'returned' and (payload->>'resalable')::boolean is true));
      if restore_stock and current_order.stock_restored_at is null then
        for stock_update in
          select product_id, sum(quantity)::integer as quantity from public.order_items
          where order_id = current_order.id group by product_id order by product_id
        loop
          update public.products set stock = stock + stock_update.quantity where id = stock_update.product_id
          returning stock into restored_quantity;
          insert into public.admin_activity(actor_id,entity,entity_id,action,reason,before_data,after_data)
          values(actor,'product',stock_update.product_id::text,'stock.restore',reason,
            jsonb_build_object('stock',restored_quantity - stock_update.quantity,'order_id',current_order.id),
            jsonb_build_object('stock',restored_quantity,'order_id',current_order.id));
        end loop;
        current_order.stock_restored_at := now();
      end if;
      if nullif(payload->>'tracking_url','') is not null and payload->>'tracking_url' !~ '^https://[^[:space:]]+$' then
        raise exception 'Tracking link must be an HTTPS URL';
      end if;
      update public.orders set status = next_status, stock_restored_at = current_order.stock_restored_at,
        courier = nullif(btrim(payload->>'courier'),''),
        tracking_number = nullif(btrim(payload->>'tracking_number'),''),
        tracking_url = nullif(btrim(payload->>'tracking_url'),''),
        expected_delivery = nullif(payload->>'expected_delivery','')::date
      where id = current_order.id returning * into current_order;
      new_data := to_jsonb(current_order) - array['customer_name','customer_phone','shipping_address','user_id'];
    end if;

  when 'review.update', 'review.summary' then
    if staff_role not in ('owner','support') then raise exception 'Support access required' using errcode = '42501'; end if;
    target_relation := 'review';
    select * into review from public.product_reviews where id = record_id::bigint for update;
    if not found then raise exception 'Review not found'; end if;
    if operation = 'review.summary' then
      select jsonb_build_object('review_summary', review_summary) into old_data
      from public.products where id = review.product_id for update;
      update public.products set review_summary = nullif(btrim(payload->>'review_summary'),'') where id = review.product_id
      returning jsonb_build_object('review_summary', review_summary) into new_data;
    else
      old_data := to_jsonb(review);
      if nullif(payload->>'verified_order_id','') is not null and not exists(
        select 1 from public.orders o join public.order_items i on i.order_id = o.id
        where o.id = (payload->>'verified_order_id')::uuid and i.product_id = review.product_id
          and o.status in ('delivered','return_requested','returned')
      ) then raise exception 'The reference must be a delivered purchase of this product'; end if;
      if nullif(payload->>'verified_order_id','')::uuid is not null
        and nullif(payload->>'verified_order_id','')::uuid is distinct from review.verified_order_id
        and (payload->>'purchase_confirmed')::boolean is distinct from true
      then raise exception 'Confirm that the purchaser matches the reviewer'; end if;
      if exists(select 1 from jsonb_array_elements_text(coalesce(payload->'photo_urls','[]')) url where coalesce(url,'') !~ '^https://[^[:space:]]+$')
      then raise exception 'Review photos must use HTTPS URLs'; end if;
      update public.product_reviews set published = coalesce((payload->>'published')::boolean,false),
        pros = array(select value from jsonb_array_elements_text(coalesce(payload->'pros','[]'))),
        photo_urls = array(select value from jsonb_array_elements_text(coalesce(payload->'photo_urls','[]'))),
        verified_order_id = case when payload ? 'verified_order_id' then nullif(payload->>'verified_order_id','')::uuid else review.verified_order_id end,
        verified_purchase = case when payload ? 'verified_order_id' then nullif(payload->>'verified_order_id','') is not null else review.verified_purchase end
      where id = review.id returning to_jsonb(product_reviews) into new_data;
    end if;

  when 'sell.update' then
    if staff_role not in ('owner','support') then raise exception 'Support access required' using errcode = '42501'; end if;
    target_relation := 'sell_request';
    select to_jsonb(s) - array['name','phone'] into old_data from public.sell_requests s where id = record_id::uuid for update;
    if not found then raise exception 'Sell request not found'; end if;
    if nullif(payload->>'assigned_to','') is not null and not exists (
      select 1 from public.staff_members where user_id = (payload->>'assigned_to')::uuid and active and role in ('owner','support')
    ) then raise exception 'Choose an active support team member'; end if;
    update public.sell_requests set lead_status = payload->>'lead_status',
      assigned_to = nullif(payload->>'assigned_to','')::uuid,
      offer_amount = nullif(payload->>'offer_amount','')::integer,
      internal_notes = nullif(btrim(payload->>'internal_notes'),'')
    where id = record_id::uuid returning to_jsonb(sell_requests) - array['name','phone'] into new_data;

  when 'settings.save' then
    if staff_role <> 'owner' then raise exception 'Owner access required' using errcode = '42501'; end if;
    target_relation := 'settings';
    record_id := '1';
    select to_jsonb(s) into old_data from public.store_settings s where id = 1 for update;
    if exists(select 1 from jsonb_array_elements_text(coalesce(nullif(payload->'delivery_pins','null'::jsonb),'[]')) pin where coalesce(pin,'') !~ '^[1-9][0-9]{5}$') then
      raise exception 'Each delivery PIN must contain six digits';
    end if;
    update public.store_settings set
      delivery_pins = case when jsonb_typeof(payload->'delivery_pins') = 'array' then
        array(select value from jsonb_array_elements_text(payload->'delivery_pins')) else null end,
      contact_address = nullif(btrim(payload->>'contact_address'),''),
      contact_url = nullif(btrim(payload->>'contact_url'),''),
      terms_url = nullif(btrim(payload->>'terms_url'),''),
      privacy_url = nullif(btrim(payload->>'privacy_url'),''),
      warranty_text = nullif(btrim(payload->>'warranty_text'),'')
    where id = 1 returning to_jsonb(store_settings) into new_data;

  when 'staff.save' then
    if staff_role <> 'owner' then raise exception 'Owner access required' using errcode = '42501'; end if;
    perform pg_advisory_xact_lock(750841);
    if public.admin_role() is distinct from 'owner' then raise exception 'Owner access required' using errcode = '42501'; end if;
    target_relation := 'staff';
    record_id := coalesce(record_id, nullif(payload->>'user_id',''));
    if record_id is null then raise exception 'Enter a Supabase authentication user ID'; end if;
    select to_jsonb(s) into old_data from public.staff_members s where user_id = record_id::uuid for update;
    insert into public.staff_members (user_id,role,active,display_name)
    values (record_id::uuid,payload->>'role',coalesce((payload->>'active')::boolean,false),nullif(btrim(payload->>'display_name'),''))
    on conflict (user_id) do update set role = excluded.role, active = excluded.active, display_name = excluded.display_name
    returning to_jsonb(staff_members) into new_data;
    if not exists(select 1 from public.staff_members where role = 'owner' and active) then
      raise exception 'Keep at least one active owner';
    end if;
  else
    raise exception 'Unknown operation';
  end case;

  insert into public.admin_activity(actor_id,entity,entity_id,action,reason,before_data,after_data)
  values(actor,target_relation,record_id,operation,reason,old_data,new_data);
  return record_id;
end;
$$;
revoke all on function public.admin_write(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.admin_write(text,text,jsonb) to authenticated;

create function public.admin_order_totals() returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
begin
  if coalesce(public.admin_role(), '') not in ('owner','fulfillment') then
    raise exception 'Fulfillment access required' using errcode = '42501';
  end if;
  return (select jsonb_build_object(
    'ordered', coalesce(sum(total) filter (where status <> 'cancelled'), 0),
    'collected', coalesce(sum(collected_total - refunded_total), 0)
  ) from public.orders);
end;
$$;
revoke all on function public.admin_order_totals() from public, anon, authenticated;
grant execute on function public.admin_order_totals() to authenticated;

create function public.admin_review_product(review_id bigint) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if coalesce(public.admin_role(), '') not in ('owner','support') then
    raise exception 'Support access required' using errcode = '42501';
  end if;
  return (select jsonb_build_object('name', p.name, 'review_summary', p.review_summary,
    'verified_order_id', r.verified_order_id)
  from public.product_reviews r join public.products p on p.id = r.product_id where r.id = review_id);
end;
$$;
revoke all on function public.admin_review_product(bigint) from public, anon, authenticated;
grant execute on function public.admin_review_product(bigint) to authenticated;

commit;

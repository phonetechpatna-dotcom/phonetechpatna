begin;

-- =====================================================
-- PHONE TECH - ORDER TRACKING SYSTEM
-- =====================================================


-- =====================================================
-- 1. ADD ORDER TRACKING COLUMNS
-- =====================================================

alter table public.orders

add column if not exists payment_status
text not null default 'pending',

add column if not exists payment_method
text not null default 'offline',

add column if not exists courier
text,

add column if not exists tracking_number
text,

add column if not exists tracking_url
text,

add column if not exists expected_delivery
date,

add column if not exists current_location
text,

add column if not exists shipped_at
timestamptz,

add column if not exists delivered_at
timestamptz,

add column if not exists updated_at
timestamptz default now();


-- =====================================================
-- 2. PRODUCT SNAPSHOT
-- =====================================================

alter table public.order_items

add column if not exists product_snapshot
jsonb;


-- =====================================================
-- 3. CREATE ORDER TRACKING HISTORY TABLE
-- =====================================================

create table if not exists public.order_tracking_history (

    id bigint generated always as identity primary key,

    order_id uuid not null
    references public.orders(id)
    on delete cascade,

    status text not null,

    location text,

    description text,

    created_at timestamptz not null default now()

);


-- =====================================================
-- 4. CREATE DATABASE INDEXES
-- =====================================================

create index if not exists orders_user_created_idx

on public.orders (
    user_id,
    created_at desc
);


create index if not exists orders_status_idx

on public.orders(status);


create index if not exists orders_tracking_number_idx

on public.orders(tracking_number);


create index if not exists order_items_order_id_idx

on public.order_items(order_id);


create index if not exists tracking_history_order_idx

on public.order_tracking_history(
    order_id,
    created_at desc
);


-- =====================================================
-- 5. ENABLE ROW LEVEL SECURITY
-- =====================================================

alter table public.orders
enable row level security;

alter table public.order_items
enable row level security;

alter table public.order_tracking_history
enable row level security;


-- =====================================================
-- 6. CUSTOMER CAN ONLY READ OWN ORDERS
-- =====================================================

drop policy if exists own_orders
on public.orders;

create policy own_orders

on public.orders

for select

to authenticated

using (
    auth.uid() = user_id
);


-- =====================================================
-- 7. CUSTOMER CAN ONLY READ OWN ORDER ITEMS
-- =====================================================

drop policy if exists own_items
on public.order_items;

create policy own_items

on public.order_items

for select

to authenticated

using (

    exists (

        select 1

        from public.orders o

        where o.id = order_items.order_id

        and o.user_id = auth.uid()

    )

);


-- =====================================================
-- 8. CUSTOMER CAN ONLY READ OWN TRACKING HISTORY
-- =====================================================

drop policy if exists own_tracking_history

on public.order_tracking_history;


create policy own_tracking_history

on public.order_tracking_history

for select

to authenticated

using (

    exists (

        select 1

        from public.orders o

        where o.id = order_tracking_history.order_id

        and o.user_id = auth.uid()

    )

);


-- =====================================================
-- 9. TRACKING HISTORY PERMISSIONS
-- =====================================================

revoke all

on public.order_tracking_history

from public, anon, authenticated;


grant select

on public.order_tracking_history

to authenticated;


-- =====================================================
-- 10. AUTOMATIC ORDER UPDATE TIMESTAMP
-- =====================================================

create or replace function public.set_order_updated_at()

returns trigger

language plpgsql

set search_path = ''

as $$

begin

    new.updated_at := now();

    if new.status = 'shipped'
       and new.shipped_at is null then

        new.shipped_at := now();

    end if;


    if new.status = 'delivered'
       and new.delivered_at is null then

        new.delivered_at := now();

    end if;

    return new;

end;

$$;


drop trigger if exists order_updated_at_trigger

on public.orders;


create trigger order_updated_at_trigger

before update

on public.orders

for each row

execute function public.set_order_updated_at();


-- =====================================================
-- 11. AUTOMATIC TRACKING HISTORY
-- =====================================================

create or replace function public.record_order_tracking()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$

declare

    tracking_description text;

begin

    tracking_description := case new.status

        when 'pending'
            then 'Your order has been received.'

        when 'placed'
            then 'Your order has been placed.'

        when 'confirmed'
            then 'Your order has been confirmed.'

        when 'processing'
            then 'Your order is being processed.'

        when 'packed'
            then 'Your product has been packed.'

        when 'shipped'
            then 'Your product has been dispatched.'

        when 'out_for_delivery'
            then 'Your product is out for delivery.'

        when 'delivered'
            then 'Your product has been delivered.'

        when 'cancelled'
            then 'Your order has been cancelled.'

        when 'returned'
            then 'Your product has been returned.'

        else
            'Order tracking information updated.'

    end;


    if tg_op = 'INSERT' then

        insert into public.order_tracking_history (

            order_id,
            status,
            location,
            description

        )

        values (

            new.id,
            new.status,
            new.current_location,
            tracking_description

        );


    elsif

        old.status is distinct from new.status

        or old.current_location
           is distinct from new.current_location

        or old.tracking_number
           is distinct from new.tracking_number

        or old.courier
           is distinct from new.courier

    then

        insert into public.order_tracking_history (

            order_id,
            status,
            location,
            description

        )

        values (

            new.id,
            new.status,
            new.current_location,

            case

                when old.status
                     is distinct from new.status

                then tracking_description

                else 'Shipment information updated.'

            end

        );

    end if;

    return new;

end;

$$;


revoke all

on function public.record_order_tracking()

from public, anon, authenticated;


drop trigger if exists order_tracking_trigger

on public.orders;


create trigger order_tracking_trigger

after insert or update

on public.orders

for each row

execute function public.record_order_tracking();


-- =====================================================
-- 12. PRODUCT SNAPSHOT AUTOMATION
-- =====================================================

create or replace function public.save_order_product_snapshot()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$

begin

    if new.product_snapshot is null then

        select jsonb_build_object(

            'id', p.id,

            'name', p.name,

            'brand', p.brand,

            'category', p.category,

            'price', new.unit_price,

            'image', p.image,

            'condition', p.condition,

            'storage', p.storage,

            'color', p.color,

            'ram', to_jsonb(p)->'ram',

            'rom', to_jsonb(p)->'rom',

            'sku', to_jsonb(p)->'sku'

        )

        into new.product_snapshot

        from public.products p

        where p.id = new.product_id;

    end if;

    return new;

end;

$$;


revoke all

on function public.save_order_product_snapshot()

from public, anon, authenticated;


drop trigger if exists order_product_snapshot_trigger

on public.order_items;


create trigger order_product_snapshot_trigger

before insert

on public.order_items

for each row

execute function public.save_order_product_snapshot();


-- =====================================================
-- 13. RECONSTRUCT MISSING OLD PRODUCT SNAPSHOTS
-- =====================================================

update public.order_items oi

set product_snapshot = jsonb_build_object(

    'id', p.id,

    'name', p.name,

    'brand', p.brand,

    'category', p.category,

    'price', oi.unit_price,

    'image', p.image,

    'condition', p.condition,

    'storage', p.storage,

    'color', p.color,

    'ram', to_jsonb(p)->'ram',

    'rom', to_jsonb(p)->'rom',

    'sku', to_jsonb(p)->'sku',

    'reconstructed', true

)

from public.products p

where oi.product_id = p.id

and oi.product_snapshot is null;


-- =====================================================
-- 14. INITIALIZE EXISTING ORDER TRACKING
-- =====================================================

insert into public.order_tracking_history (

    order_id,
    status,
    location,
    description,
    created_at

)

select

    o.id,

    o.status,

    o.current_location,

    'Existing order status recorded during tracking setup.',

    now()

from public.orders o

where not exists (

    select 1

    from public.order_tracking_history h

    where h.order_id = o.id

);


-- =====================================================
-- 15. REFRESH SUPABASE SCHEMA CACHE
-- =====================================================

notify pgrst, 'reload schema';

commit;
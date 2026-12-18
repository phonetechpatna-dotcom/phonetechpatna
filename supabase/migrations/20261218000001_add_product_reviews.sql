create table public.product_reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  display_name text check (char_length(display_name) <= 80),
  comment text check (char_length(comment) <= 2000),
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create index product_reviews_published_idx
  on public.product_reviews(product_id, created_at desc, id desc)
  where published;

alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from public, anon, authenticated;
grant select on public.product_reviews to anon, authenticated;

create policy product_reviews_public_read on public.product_reviews
  for select to anon, authenticated
  using (published and exists (
    select 1 from public.products
    where products.id = product_reviews.product_id and products.active
  ));

create function public.get_product_review_summary(requested_product_id bigint)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with ratings as (
    select rating, count(*) as rating_count,
      count(*) filter (where nullif(btrim(comment), '') is not null) as review_count
    from public.product_reviews
    where product_id = requested_product_id and published
    group by rating
  ),
  recent as (
    select id, rating, display_name, comment, created_at
    from public.product_reviews
    where product_id = requested_product_id and published
      and nullif(btrim(comment), '') is not null
    order by created_at desc, id desc
    limit 5
  )
  select jsonb_build_object(
    'breakdown', coalesce((select jsonb_object_agg(rating, rating_count) from ratings), '{}'::jsonb),
    'review_count', coalesce((select sum(review_count) from ratings), 0),
    'reviews', coalesce((select jsonb_agg(to_jsonb(recent) order by created_at desc, id desc) from recent), '[]'::jsonb)
  );
$$;

revoke all on function public.get_product_review_summary(bigint) from public, anon, authenticated;
grant execute on function public.get_product_review_summary(bigint) to anon, authenticated;
